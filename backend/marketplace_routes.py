from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
import uuid, os, logging

logger = logging.getLogger(__name__)
marketplace_router = APIRouter(tags=["marketplace"])

ROYALTY_PERCENTAGE = 15.0


class PublishRequest(BaseModel):
    price: float
    name: Optional[str] = None


class BuyDesignRequest(BaseModel):
    origin_url: str


# ──── MARKETPLACE ─────────────────────────────────────────

@marketplace_router.get("/marketplace")
async def get_marketplace(product_type: Optional[str] = None, skip: int = 0, limit: int = 20):
    from server import db
    query = {"is_active": True}
    if product_type:
        query["product_type"] = product_type
    listings = await db.marketplace.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    enriched = []
    for listing in listings:
        design = await db.designs.find_one(
            {"design_id": listing["design_id"]},
            {"_id": 0, "image_data": 0, "remixed_prompt": 0}
        )
        if design:
            listing["design"] = design
        enriched.append(listing)
    return enriched


@marketplace_router.get("/marketplace/image/{design_id}")
async def get_design_image(design_id: str):
    from server import db
    design = await db.designs.find_one(
        {"design_id": design_id, "is_published": True}, {"_id": 0, "image_data": 1}
    )
    if not design:
        raise HTTPException(status_code=404, detail="Design not found")
    return {"image_data": design.get("image_data")}


@marketplace_router.get("/marketplace/{listing_id}")
async def get_marketplace_listing(listing_id: str):
    from server import db
    listing = await db.marketplace.find_one({"listing_id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    design = await db.designs.find_one({"design_id": listing["design_id"]}, {"_id": 0})
    if design:
        listing["design"] = design
    return listing


@marketplace_router.post("/marketplace/publish/{design_id}")
async def publish_design(design_id: str, data: PublishRequest, request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    design = await db.designs.find_one(
        {"design_id": design_id, "user_id": user["user_id"]}, {"_id": 0}
    )
    if not design:
        raise HTTPException(status_code=404, detail="Design not found")
    if not design.get("is_purchased") and user.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Proof of Drip required: Purchase this design first before publishing."
        )
    if design.get("is_published"):
        raise HTTPException(status_code=400, detail="Design already published")

    listing_id = f"listing_{uuid.uuid4().hex[:12]}"
    listing_doc = {
        "listing_id": listing_id,
        "design_id": design_id,
        "creator_user_id": user["user_id"],
        "creator_name": user.get("name", "Anonymous"),
        "product_type": design["product_type"],
        "base_color": design["base_color"],
        "name": data.name or design.get("name", "Untitled Design"),
        "price": data.price,
        "sales_count": 0,
        "is_active": True,
        "royalty_percentage": ROYALTY_PERCENTAGE,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.marketplace.insert_one(listing_doc)
    listing_doc.pop("_id", None)
    await db.designs.update_one(
        {"design_id": design_id},
        {"$set": {"is_published": True, "listing_id": listing_id}}
    )
    return listing_doc


@marketplace_router.post("/marketplace/buy/{listing_id}")
async def buy_marketplace_design(listing_id: str, data: BuyDesignRequest, request: Request):
    from server import get_current_user, db
    from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest

    user = await get_current_user(request)
    listing = await db.marketplace.find_one({"listing_id": listing_id}, {"_id": 0})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    if not listing.get("is_active"):
        raise HTTPException(status_code=400, detail="Listing is not active")
    if listing["creator_user_id"] == user["user_id"]:
        raise HTTPException(status_code=400, detail="Cannot buy your own design")

    stripe_api_key = os.environ.get("STRIPE_API_KEY", "sk_test_emergent")
    host_url = str(request.base_url)
    webhook_url = f"{host_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=stripe_api_key, webhook_url=webhook_url)

    success_url = f"{data.origin_url}/marketplace?success=1&session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{data.origin_url}/marketplace"

    checkout_req = CheckoutSessionRequest(
        amount=float(listing["price"]),
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "listing_id": listing_id,
            "buyer_user_id": user["user_id"],
            "creator_user_id": listing["creator_user_id"],
            "type": "marketplace_purchase",
        },
    )
    session = await stripe_checkout.create_checkout_session(checkout_req)

    await db.payment_transactions.insert_one({
        "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
        "listing_id": listing_id,
        "user_id": user["user_id"],
        "amount": float(listing["price"]),
        "currency": "usd",
        "session_id": session.session_id,
        "payment_status": "initiated",
        "status": "pending",
        "metadata": {"listing_id": listing_id, "type": "marketplace_purchase"},
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"url": session.url, "session_id": session.session_id}


@marketplace_router.get("/marketplace/buy-status/{session_id}")
async def buy_marketplace_status(session_id: str, request: Request):
    from server import get_current_user, db
    from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest

    user = await get_current_user(request)
    txn = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if txn and txn.get("payment_status") == "paid":
        return {"payment_status": "paid", "status": "complete"}

    stripe_api_key = os.environ.get("STRIPE_API_KEY", "sk_test_emergent")
    host_url = str(request.base_url)
    webhook_url = f"{host_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=stripe_api_key, webhook_url=webhook_url)

    try:
        status = await stripe_checkout.get_checkout_status(session_id)
        if status.payment_status == "paid":
            meta = status.metadata or {}
            listing_id = meta.get("listing_id") or (txn.get("listing_id") if txn else None)
            creator_user_id = meta.get("creator_user_id")
            listing = await db.marketplace.find_one({"listing_id": listing_id}, {"_id": 0}) if listing_id else None

            if listing and creator_user_id:
                royalty_points = int(listing["price"] * ROYALTY_PERCENTAGE)
                await db.users.update_one({"user_id": creator_user_id}, {"$inc": {"glitch_points": royalty_points}})
                await db.marketplace.update_one({"listing_id": listing_id}, {"$inc": {"sales_count": 1}})
                await db.point_transactions.insert_one({
                    "txn_id": f"pts_{uuid.uuid4().hex[:8]}",
                    "user_id": creator_user_id,
                    "amount": royalty_points,
                    "type": "royalty",
                    "description": f"Royalty from design sale — {listing.get('name', 'Design')}",
                    "created_at": datetime.now(timezone.utc).isoformat(),
                })

            await db.payment_transactions.update_one(
                {"session_id": session_id},
                {"$set": {"payment_status": "paid", "status": "complete"}}
            )

        return {"payment_status": status.payment_status, "status": status.status}
    except Exception as e:
        logger.error(f"Marketplace payment status error: {e}")
        raise HTTPException(status_code=500, detail="Status check failed")


# ──── WALLET & TOKENOMICS ─────────────────────────────────

@marketplace_router.get("/wallet")
async def get_wallet(request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    user_data = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0})
    transactions = await db.point_transactions.find(
        {"user_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", -1).limit(20).to_list(20)
    return {
        "glitch_tokens": user_data.get("glitch_tokens", 10),
        "glitch_points": user_data.get("glitch_points", 0),
        "tokens_reset_at": user_data.get("tokens_reset_at"),
        "transactions": transactions,
    }


@marketplace_router.get("/referral")
async def get_referral(request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    referral_code = user.get("referral_code", "")
    referred_count = await db.users.count_documents({"referred_by": user["user_id"]})
    frontend_url = os.environ.get("FRONTEND_URL", "")
    return {
        "referral_code": referral_code,
        "referral_link": f"{frontend_url}/signup?ref={referral_code}",
        "referred_users_count": referred_count,
        "points_per_referral": 50,
    }
