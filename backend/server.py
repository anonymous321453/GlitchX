from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr
from typing import Optional
import os, uuid, secrets, logging
import jwt
import bcrypt
import httpx
from datetime import datetime, timezone, timedelta

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

# ──── DATABASE ────────────────────────────────────────────
mongo_url = os.environ["MONGO_URL"]
_client = AsyncIOMotorClient(mongo_url)
db = _client[os.environ["DB_NAME"]]

# ──── APP & ROUTERS ───────────────────────────────────────
app = FastAPI(title="GLITCH API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("FRONTEND_URL", "http://localhost:3000")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_router = APIRouter(prefix="/api")
auth_router = APIRouter(prefix="/auth", tags=["auth"])
user_router = APIRouter(prefix="/user", tags=["user"])

JWT_SECRET = os.environ.get("JWT_SECRET", "fallback_dev_secret")
JWT_ALGORITHM = "HS256"

# ──── HELPERS ─────────────────────────────────────────────

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode(), hashed.encode())


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id, "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=1),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "refresh",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def get_next_sunday() -> datetime:
    today = datetime.now(timezone.utc)
    days_ahead = 6 - today.weekday()
    if days_ahead <= 0:
        days_ahead += 7
    return (today + timedelta(days=days_ahead)).replace(hour=0, minute=0, second=0, microsecond=0)


def generate_referral_code() -> str:
    return f"GLITCH{secrets.token_hex(3).upper()}"


def set_auth_cookies(response: Response, access_token: str, refresh_token: str):
    response.set_cookie("access_token", access_token, httponly=True, secure=True, samesite="none", max_age=3600, path="/")
    response.set_cookie("refresh_token", refresh_token, httponly=True, secure=True, samesite="none", max_age=604800, path="/")


async def maybe_reset_tokens(user_id: str):
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0, "tokens_reset_at": 1})
    if not user:
        return
    reset_at = user.get("tokens_reset_at")
    if not reset_at:
        return
    if isinstance(reset_at, str):
        reset_at = datetime.fromisoformat(reset_at)
    if reset_at.tzinfo is None:
        reset_at = reset_at.replace(tzinfo=timezone.utc)
    if datetime.now(timezone.utc) >= reset_at:
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"glitch_tokens": 10, "tokens_reset_at": get_next_sunday().isoformat()}}
        )


async def get_current_user(request: Request):
    # Try JWT access token
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]

    if token:
        try:
            payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            if payload.get("type") == "access":
                user = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0})
                if user:
                    user.pop("password_hash", None)
                    await maybe_reset_tokens(user["user_id"])
                    fresh = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0})
                    if fresh:
                        fresh.pop("password_hash", None)
                        return fresh
                    return user
        except jwt.ExpiredSignatureError:
            raise HTTPException(status_code=401, detail="Token expired")
        except jwt.InvalidTokenError:
            pass

    # Try Google OAuth session token
    session_token = request.cookies.get("session_token")
    if session_token:
        session = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
        if session:
            expires_at = session.get("expires_at")
            if isinstance(expires_at, str):
                expires_at = datetime.fromisoformat(expires_at)
            if expires_at:
                if expires_at.tzinfo is None:
                    expires_at = expires_at.replace(tzinfo=timezone.utc)
                if expires_at >= datetime.now(timezone.utc):
                    user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
                    if user:
                        user.pop("password_hash", None)
                        await maybe_reset_tokens(user["user_id"])
                        fresh = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
                        if fresh:
                            fresh.pop("password_hash", None)
                            return fresh
                        return user

    raise HTTPException(status_code=401, detail="Not authenticated")


# ──── MODELS ─────────────────────────────────────────────

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: Optional[str] = None
    referral_code: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class GoogleSessionRequest(BaseModel):
    session_id: str


class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    avatar: Optional[str] = None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


# ──── AUTH ROUTES ─────────────────────────────────────────

@auth_router.post("/register")
async def register(data: UserCreate, response: Response, background_tasks: BackgroundTasks):
    from notifications import send_welcome_email
    email = data.email.lower().strip()
    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user_id = f"user_{uuid.uuid4().hex[:12]}"
    password_hash = hash_password(data.password)
    referral_code = generate_referral_code()
    initial_points = 0
    referred_by = None

    if data.referral_code:
        referrer = await db.users.find_one({"referral_code": data.referral_code}, {"_id": 0})
        if referrer:
            referred_by = referrer["user_id"]
            await db.users.update_one({"user_id": referred_by}, {"$inc": {"glitch_points": 50}})
            initial_points = 50
            # Log point transactions for both sides
            now_iso = datetime.now(timezone.utc).isoformat()
            await db.point_transactions.insert_many([
                {
                    "txn_id": f"pts_{uuid.uuid4().hex[:8]}",
                    "user_id": referred_by,
                    "amount": 50,
                    "type": "referral",
                    "description": f"Referral bonus — {data.name} joined with your code",
                    "created_at": now_iso,
                },
                {
                    "txn_id": f"pts_{uuid.uuid4().hex[:8]}",
                    "user_id": user_id,
                    "amount": 50,
                    "type": "referral_signup",
                    "description": "Welcome bonus — signed up with a referral code",
                    "created_at": now_iso,
                },
            ])

    user_doc = {
        "user_id": user_id,
        "email": email,
        "name": data.name,
        "password_hash": password_hash,
        "phone": data.phone,
        "avatar": None,
        "role": "user",
        "auth_provider": "email",
        "glitch_tokens": 10,
        "glitch_points": initial_points,
        "tokens_reset_at": get_next_sunday().isoformat(),
        "referral_code": referral_code,
        "referred_by": referred_by,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user_doc)

    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    set_auth_cookies(response, access_token, refresh_token)
    background_tasks.add_task(send_welcome_email, email, data.name)

    return_user = {k: v for k, v in user_doc.items() if k not in ("_id", "password_hash")}
    return return_user


@auth_router.post("/login")
async def login(data: UserLogin, response: Response):
    email = data.email.lower().strip()
    identifier = email
    attempt = await db.login_attempts.find_one({"identifier": identifier}, {"_id": 0})
    if attempt and attempt.get("locked_until"):
        locked_until = attempt["locked_until"]
        if isinstance(locked_until, str):
            locked_until = datetime.fromisoformat(locked_until)
        if locked_until.tzinfo is None:
            locked_until = locked_until.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) < locked_until:
            raise HTTPException(status_code=429, detail="Too many failed attempts. Try again in 15 minutes.")

    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user or not user.get("password_hash") or not verify_password(data.password, user["password_hash"]):
        failed = (attempt.get("failed_count", 0) + 1) if attempt else 1
        locked_until = None
        if failed >= 5:
            locked_until = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$set": {"failed_count": failed, "locked_until": locked_until, "last_attempt": datetime.now(timezone.utc).isoformat()}},
            upsert=True
        )
        raise HTTPException(status_code=401, detail="Invalid email or password")

    await db.login_attempts.delete_one({"identifier": identifier})
    access_token = create_access_token(user["user_id"], email)
    refresh_token = create_refresh_token(user["user_id"])
    set_auth_cookies(response, access_token, refresh_token)
    user.pop("password_hash", None)
    return user


@auth_router.post("/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    response.delete_cookie("session_token", path="/")
    return {"message": "Logged out"}


@auth_router.get("/me")
async def get_me(request: Request):
    return await get_current_user(request)


@auth_router.post("/refresh")
async def refresh_token_endpoint(request: Request, response: Response):
    refresh_tok = request.cookies.get("refresh_token")
    if not refresh_tok:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(refresh_tok, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        access_token = create_access_token(user["user_id"], user["email"])
        response.set_cookie("access_token", access_token, httponly=True, secure=True, samesite="none", max_age=3600, path="/")
        return {"message": "Token refreshed"}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


@auth_router.post("/google-session")
async def google_session(data: GoogleSessionRequest, response: Response):
    async with httpx.AsyncClient() as http_client:
        auth_resp = await http_client.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": data.session_id},
            timeout=10.0,
        )
    if auth_resp.status_code != 200:
        raise HTTPException(status_code=400, detail="Failed to exchange Google session")

    session_data = auth_resp.json()
    email = session_data.get("email", "").lower()
    name = session_data.get("name", "")
    picture = session_data.get("picture", "")
    session_token = session_data.get("session_token", "")

    if not email:
        raise HTTPException(status_code=400, detail="No email in session data")

    existing_user = await db.users.find_one({"email": email}, {"_id": 0})
    if existing_user:
        user_id = existing_user["user_id"]
        update_fields = {}
        if picture:
            update_fields["avatar"] = picture
        if name and not existing_user.get("name"):
            update_fields["name"] = name
        if update_fields:
            await db.users.update_one({"user_id": user_id}, {"$set": update_fields})
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        referral_code = generate_referral_code()
        await db.users.insert_one({
            "user_id": user_id, "email": email, "name": name,
            "password_hash": None, "phone": None, "avatar": picture,
            "role": "user", "auth_provider": "google",
            "glitch_tokens": 10, "glitch_points": 0,
            "tokens_reset_at": get_next_sunday().isoformat(),
            "referral_code": referral_code, "referred_by": None,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user_id, "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })

    response.set_cookie("session_token", session_token, httponly=True, secure=True, samesite="none", max_age=604800, path="/")
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    user.pop("password_hash", None)
    return user


@auth_router.post("/forgot-password")
async def forgot_password(data: ForgotPasswordRequest, background_tasks: BackgroundTasks):
    from notifications import send_email
    email = data.email.lower().strip()
    user = await db.users.find_one({"email": email}, {"_id": 0})
    # Always return same message to prevent email enumeration
    if user and user.get("auth_provider") != "google":
        reset_token = secrets.token_urlsafe(32)
        expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
        # Invalidate old tokens for this email
        await db.password_reset_tokens.delete_many({"email": email})
        await db.password_reset_tokens.insert_one({
            "token": reset_token,
            "email": email,
            "user_id": user["user_id"],
            "expires_at": expires_at.isoformat(),
            "used": False,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        frontend_url = os.environ.get("FRONTEND_URL", "")
        reset_link = f"{frontend_url}/reset-password?token={reset_token}"
        logger.info(f"[PASSWORD RESET LINK] {email}: {reset_link}")
        html = f"""
        <div style="background:#050505;color:#fff;padding:40px;font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
          <div style="border-bottom:2px solid #FF0055;padding-bottom:20px;margin-bottom:30px">
            <h1 style="color:#FF0055;font-size:32px;margin:0;letter-spacing:4px">GLITCH</h1>
          </div>
          <h2 style="color:#fff">Reset Your Password</h2>
          <p style="color:#A3A3A3;line-height:1.6">Click the button below to reset your password. This link expires in <strong style="color:#FFEA00">1 hour</strong>.</p>
          <a href="{reset_link}" style="display:inline-block;background:#FF0055;color:#fff;padding:14px 32px;text-decoration:none;font-weight:bold;letter-spacing:2px;text-transform:uppercase;margin:20px 0">RESET PASSWORD</a>
          <p style="color:#737373;font-size:12px;margin-top:20px">If you didn't request this, you can safely ignore this email.</p>
        </div>"""
        background_tasks.add_task(send_email, email, "GLITCH — Reset Your Password", html)
    return {"message": "If this email is registered, a password reset link has been sent."}


@auth_router.post("/reset-password")
async def reset_password(data: ResetPasswordRequest):
    if len(data.new_password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    token_doc = await db.password_reset_tokens.find_one({"token": data.token, "used": False}, {"_id": 0})
    if not token_doc:
        raise HTTPException(status_code=400, detail="Invalid or expired reset link")
    expires_at = token_doc.get("expires_at")
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="Reset link has expired. Please request a new one.")
    await db.users.update_one(
        {"user_id": token_doc["user_id"]},
        {"$set": {"password_hash": hash_password(data.new_password)}}
    )
    await db.password_reset_tokens.update_one({"token": data.token}, {"$set": {"used": True}})
    return {"message": "Password reset successfully. You can now sign in."}


# ──── USER ROUTES ─────────────────────────────────────────

@user_router.get("/profile")
async def get_profile(request: Request):
    return await get_current_user(request)


@user_router.put("/profile")
async def update_profile(data: ProfileUpdate, request: Request):
    user = await get_current_user(request)
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if update_data:
        await db.users.update_one({"user_id": user["user_id"]}, {"$set": update_data})
    updated = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0})
    updated.pop("password_hash", None)
    return updated


# ──── GENERAL ROUTES ──────────────────────────────────────

@api_router.get("/")
async def root():
    return {"message": "GLITCH API v1.0"}


@api_router.get("/health")
async def health():
    return {"status": "ok"}


# ──── STARTUP ─────────────────────────────────────────────

@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("user_id", unique=True)
    await db.users.create_index("referral_code")
    await db.user_sessions.create_index("session_token")
    await db.user_sessions.create_index("user_id")
    await db.login_attempts.create_index("identifier")
    await db.designs.create_index("user_id")
    await db.orders.create_index("user_id")
    await db.marketplace.create_index("creator_user_id")
    await db.marketplace.create_index("is_active")
    await db.point_transactions.create_index("user_id")
    await db.password_reset_tokens.create_index("token")
    await db.password_reset_tokens.create_index("expires_at")
    await seed_admin()


async def seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@glitch.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin@glitch123")
    existing = await db.users.find_one({"email": admin_email}, {"_id": 0})
    if not existing:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id, "email": admin_email, "name": "GLITCH Admin",
            "password_hash": hash_password(admin_password),
            "phone": None, "avatar": None, "role": "admin", "auth_provider": "email",
            "glitch_tokens": 999, "glitch_points": 0,
            "tokens_reset_at": get_next_sunday().isoformat(),
            "referral_code": generate_referral_code(), "referred_by": None,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info(f"Admin seeded: {admin_email}")
    elif not verify_password(admin_password, existing.get("password_hash") or ""):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})

    os.makedirs("/app/memory", exist_ok=True)
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write(f"""# GLITCH Test Credentials

## Admin Account
- Email: {admin_email}
- Password: {admin_password}
- Role: admin

## Test User
- Email: testuser@glitch.com
- Password: Test@1234
- Role: user

## Auth Endpoints
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET  /api/auth/me
- POST /api/auth/refresh
- POST /api/auth/google-session
""")


# ──── INCLUDE ROUTERS ─────────────────────────────────────

api_router.include_router(auth_router)
api_router.include_router(user_router)

from design_routes import design_router
from commerce_routes import commerce_router
from marketplace_routes import marketplace_router
from admin_routes import admin_router

api_router.include_router(design_router)
api_router.include_router(commerce_router)
api_router.include_router(marketplace_router)
api_router.include_router(admin_router)

app.include_router(api_router)


@app.on_event("shutdown")
async def shutdown():
    _client.close()
