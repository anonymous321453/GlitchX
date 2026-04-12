from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
import logging

logger = logging.getLogger(__name__)
admin_router = APIRouter(prefix="/admin", tags=["admin"])


async def require_admin(request: Request):
    from server import get_current_user
    user = await get_current_user(request)
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


class UpdateUserRole(BaseModel):
    role: str


class UpdateOrderStatus(BaseModel):
    status: str


class UpdateListingStatus(BaseModel):
    is_active: bool


# ──── STATS ───────────────────────────────────────────────

@admin_router.get("/stats")
async def get_admin_stats(request: Request):
    from server import db
    await require_admin(request)

    total_users = await db.users.count_documents({})
    total_orders = await db.orders.count_documents({})
    total_listings = await db.marketplace.count_documents({})
    active_listings = await db.marketplace.count_documents({"is_active": True})
    pending_orders = await db.orders.count_documents({"status": "pending"})
    total_designs = await db.designs.count_documents({})

    paid_orders = await db.orders.find(
        {"payment_status": "paid"}, {"_id": 0, "total": 1}
    ).to_list(None)
    total_revenue = sum(o.get("total", 0) for o in paid_orders)

    return {
        "total_users": total_users,
        "total_orders": total_orders,
        "total_listings": total_listings,
        "active_listings": active_listings,
        "pending_orders": pending_orders,
        "total_designs": total_designs,
        "total_revenue": round(total_revenue, 2),
    }


# ──── USERS ───────────────────────────────────────────────

@admin_router.get("/users")
async def list_users(
    request: Request,
    skip: int = 0,
    limit: int = 20,
    search: Optional[str] = None,
):
    from server import db
    await require_admin(request)

    query = {}
    if search:
        query["$or"] = [
            {"email": {"$regex": search, "$options": "i"}},
            {"name": {"$regex": search, "$options": "i"}},
        ]
    users = (
        await db.users.find(query, {"_id": 0, "password_hash": 0})
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
        .to_list(limit)
    )
    total = await db.users.count_documents(query)
    return {"users": users, "total": total, "skip": skip, "limit": limit}


@admin_router.patch("/users/{user_id}")
async def update_user_role(user_id: str, data: UpdateUserRole, request: Request):
    from server import db
    await require_admin(request)

    if data.role not in ["user", "admin"]:
        raise HTTPException(status_code=400, detail="Role must be 'user' or 'admin'")

    result = await db.users.update_one(
        {"user_id": user_id}, {"$set": {"role": data.role}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User role updated"}


@admin_router.delete("/users/{user_id}")
async def delete_user(user_id: str, request: Request):
    from server import db
    admin = await require_admin(request)

    if user_id == admin["user_id"]:
        raise HTTPException(status_code=400, detail="Cannot delete your own admin account")

    result = await db.users.delete_one({"user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted"}


# ──── ORDERS ──────────────────────────────────────────────

@admin_router.get("/orders")
async def list_orders(
    request: Request,
    skip: int = 0,
    limit: int = 20,
    status: Optional[str] = None,
):
    from server import db
    await require_admin(request)

    query = {}
    if status:
        query["status"] = status

    orders = (
        await db.orders.find(query, {"_id": 0})
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
        .to_list(limit)
    )
    total = await db.orders.count_documents(query)
    return {"orders": orders, "total": total, "skip": skip, "limit": limit}


@admin_router.patch("/orders/{order_id}")
async def update_order_status(order_id: str, data: UpdateOrderStatus, request: Request):
    from server import db
    await require_admin(request)

    valid_statuses = ["pending", "processing", "shipped", "delivered", "cancelled"]
    if data.status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status. Must be one of: {valid_statuses}",
        )

    result = await db.orders.update_one(
        {"order_id": order_id},
        {
            "$set": {
                "status": data.status,
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }
        },
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    return {"message": "Order status updated"}


# ──── LISTINGS ────────────────────────────────────────────

@admin_router.get("/listings")
async def list_all_listings(request: Request, skip: int = 0, limit: int = 20):
    from server import db
    await require_admin(request)

    listings = (
        await db.marketplace.find({}, {"_id": 0})
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
        .to_list(limit)
    )
    total = await db.marketplace.count_documents({})
    return {"listings": listings, "total": total, "skip": skip, "limit": limit}


@admin_router.patch("/listings/{listing_id}")
async def update_listing_status(
    listing_id: str, data: UpdateListingStatus, request: Request
):
    from server import db
    await require_admin(request)

    result = await db.marketplace.update_one(
        {"listing_id": listing_id}, {"$set": {"is_active": data.is_active}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Listing not found")
    return {"message": "Listing status updated"}


@admin_router.delete("/listings/{listing_id}")
async def delete_listing(listing_id: str, request: Request):
    from server import db
    await require_admin(request)

    result = await db.marketplace.delete_one({"listing_id": listing_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Listing not found")
    return {"message": "Listing deleted"}
