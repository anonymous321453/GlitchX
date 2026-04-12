from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import Optional, Dict, Any
from datetime import datetime, timezone
import uuid
import os
import logging

logger = logging.getLogger(__name__)
commerce_router = APIRouter(tags=["commerce"])

PRODUCT_PRICES = {
    "sneakers": 149.99,
    "tshirt": 49.99,
    "hoodie": 89.99,
    "sweatshirt": 79.99,
    "cap": 39.99,
}

PRODUCT_NAMES = {
    "sneakers": "Custom Sneakers",
    "tshirt": "Custom T-Shirt",
    "hoodie": "Custom Hoodie",
    "sweatshirt": "Custom Sweatshirt",
    "cap": "Custom Cap",
}

BASE_COLORS_CATALOG = {
    "obsidian": {"hex": "#0a0a0a", "name": "Obsidian"},
    "chalk": {"hex": "#f5f5f5", "name": "Chalk"},
    "cobalt": {"hex": "#2563eb", "name": "Cobalt"},
    "crimson": {"hex": "#dc2626", "name": "Crimson"},
    "forest": {"hex": "#16a34a", "name": "Forest"},
    "marigold": {"hex": "#f59e0b", "name": "Marigold"},
    "slate": {"hex": "#64748b", "name": "Slate"},
    "navy": {"hex": "#1e40af", "name": "Navy"},
    "sand": {"hex": "#d4a574", "name": "Sand"},
    "rose": {"hex": "#f43f5e", "name": "Rose"},
}

SIZES = {
    "sneakers": ["6", "7", "8", "9", "10", "11", "12"],
    "tshirt": ["XS", "S", "M", "L", "XL", "2XL"],
    "hoodie": ["XS", "S", "M", "L", "XL", "2XL"],
    "sweatshirt": ["XS", "S", "M", "L", "XL", "2XL"],
    "cap": ["One Size"],
}


class CartAddItem(BaseModel):
    product_type: str
    base_color: str
    design_id: Optional[str] = None
    size: str
    quantity: int = 1


class WishlistAddItem(BaseModel):
    product_type: str
    base_color: str
    design_id: Optional[str] = None


class CheckoutRequest(BaseModel):
    origin_url: str
    shipping_address: Dict[str, Any]


# ──── PRODUCTS ────────────────────────────────────────────

@commerce_router.get("/products")
async def get_products(product_type: Optional[str] = None):
    products = []
    for ptype, price in PRODUCT_PRICES.items():
        if product_type and ptype != product_type:
            continue
        for color_key, color_info in BASE_COLORS_CATALOG.items():
            products.append({
                "product_id": f"{ptype}_{color_key}",
                "product_type": ptype,
                "name": f"{color_info['name']} {PRODUCT_NAMES[ptype]}",
                "base_color": color_key,
                "color_name": color_info["name"],
                "color_hex": color_info["hex"],
                "price": price,
                "sizes": SIZES.get(ptype, ["One Size"]),
            })
    return products


@commerce_router.get("/products/{product_id}")
async def get_product(product_id: str):
    parts = product_id.split("_", 1)
    if len(parts) != 2:
        raise HTTPException(status_code=404, detail="Product not found")
    ptype, color_key = parts
    if ptype not in PRODUCT_PRICES or color_key not in BASE_COLORS_CATALOG:
        raise HTTPException(status_code=404, detail="Product not found")
    ci = BASE_COLORS_CATALOG[color_key]
    return {
        "product_id": product_id,
        "product_type": ptype,
        "name": f"{ci['name']} {PRODUCT_NAMES[ptype]}",
        "base_color": color_key,
        "color_name": ci["name"],
        "color_hex": ci["hex"],
        "price": PRODUCT_PRICES[ptype],
        "sizes": SIZES.get(ptype, ["One Size"]),
    }


# ──── CART ────────────────────────────────────────────────

@commerce_router.get("/cart")
async def get_cart(request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    cart = await db.carts.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if not cart:
        return {"items": [], "total": 0.0}
    items = cart.get("items", [])
    total = sum(i["price"] * i["quantity"] for i in items)
    return {"items": items, "total": round(total, 2)}


@commerce_router.post("/cart/add")
async def add_to_cart(data: CartAddItem, request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    if data.product_type not in PRODUCT_PRICES:
        raise HTTPException(status_code=400, detail="Invalid product type")
    if data.base_color not in BASE_COLORS_CATALOG:
        raise HTTPException(status_code=400, detail="Invalid base color")

    ci = BASE_COLORS_CATALOG[data.base_color]
    item = {
        "item_id": f"item_{uuid.uuid4().hex[:8]}",
        "product_type": data.product_type,
        "base_color": data.base_color,
        "color_name": ci["name"],
        "color_hex": ci["hex"],
        "design_id": data.design_id,
        "size": data.size,
        "quantity": data.quantity,
        "price": PRODUCT_PRICES[data.product_type],
        "name": f"{ci['name']} {PRODUCT_NAMES[data.product_type]}",
    }
    await db.carts.update_one(
        {"user_id": user["user_id"]},
        {"$push": {"items": item}},
        upsert=True
    )
    return {"message": "Added to cart", "item": item}


@commerce_router.put("/cart/{item_id}")
async def update_cart_item(item_id: str, request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    body = await request.json()
    qty = body.get("quantity", 1)
    if qty <= 0:
        await db.carts.update_one(
            {"user_id": user["user_id"]},
            {"$pull": {"items": {"item_id": item_id}}}
        )
        return {"message": "Item removed"}
    await db.carts.update_one(
        {"user_id": user["user_id"], "items.item_id": item_id},
        {"$set": {"items.$.quantity": qty}}
    )
    return {"message": "Cart updated"}


@commerce_router.delete("/cart/{item_id}")
async def remove_from_cart(item_id: str, request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    await db.carts.update_one(
        {"user_id": user["user_id"]},
        {"$pull": {"items": {"item_id": item_id}}}
    )
    return {"message": "Removed from cart"}


@commerce_router.delete("/cart")
async def clear_cart(request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    await db.carts.update_one({"user_id": user["user_id"]}, {"$set": {"items": []}})
    return {"message": "Cart cleared"}


# ──── WISHLIST ────────────────────────────────────────────

@commerce_router.get("/wishlist")
async def get_wishlist(request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    wl = await db.wishlists.find_one({"user_id": user["user_id"]}, {"_id": 0})
    return {"items": wl.get("items", []) if wl else []}


@commerce_router.post("/wishlist/add")
async def add_to_wishlist(data: WishlistAddItem, request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    if data.product_type not in PRODUCT_PRICES:
        raise HTTPException(status_code=400, detail="Invalid product type")
    ci = BASE_COLORS_CATALOG.get(data.base_color, {"name": data.base_color, "hex": "#000"})
    item = {
        "item_id": f"wish_{uuid.uuid4().hex[:8]}",
        "product_type": data.product_type,
        "base_color": data.base_color,
        "color_name": ci["name"],
        "color_hex": ci["hex"],
        "design_id": data.design_id,
        "price": PRODUCT_PRICES[data.product_type],
        "name": f"{ci['name']} {PRODUCT_NAMES.get(data.product_type, 'Item')}",
        "added_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.wishlists.update_one(
        {"user_id": user["user_id"]},
        {"$push": {"items": item}},
        upsert=True
    )
    return {"message": "Added to wishlist", "item": item}


@commerce_router.delete("/wishlist/{item_id}")
async def remove_from_wishlist(item_id: str, request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    await db.wishlists.update_one(
        {"user_id": user["user_id"]},
        {"$pull": {"items": {"item_id": item_id}}}
    )
    return {"message": "Removed from wishlist"}


@commerce_router.get("/orders/{order_id}")
async def get_order_detail(order_id: str, request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    order = await db.orders.find_one(
        {"order_id": order_id, "user_id": user["user_id"]}, {"_id": 0}
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@commerce_router.post("/wishlist/move-to-cart/{item_id}")
async def move_wishlist_to_cart(item_id: str, request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)

    body = await request.json()
    size = body.get("size", "M")

    wl = await db.wishlists.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if not wl:
        raise HTTPException(status_code=404, detail="Wishlist empty")

    item = next((i for i in wl.get("items", []) if i["item_id"] == item_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Wishlist item not found")

    # Add to cart
    cart_item = {
        "item_id": f"cart_{uuid.uuid4().hex[:8]}",
        "product_type": item["product_type"],
        "base_color": item["base_color"],
        "color_name": item["color_name"],
        "color_hex": item["color_hex"],
        "design_id": item.get("design_id"),
        "size": size,
        "quantity": 1,
        "price": item["price"],
        "name": item["name"],
        "added_at": datetime.now(timezone.utc).isoformat(),
    }
    cart = await db.carts.find_one({"user_id": user["user_id"]}, {"_id": 0})
    items = cart.get("items", []) if cart else []
    items.append(cart_item)
    total = sum(i["price"] * i["quantity"] for i in items)
    await db.carts.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"items": items, "total": round(total, 2)}},
        upsert=True,
    )

    # Remove from wishlist
    await db.wishlists.update_one(
        {"user_id": user["user_id"]},
        {"$pull": {"items": {"item_id": item_id}}},
    )
    return {"message": "Moved to cart", "cart_item": cart_item}


# ──── ORDERS ─────────────────────────────────────────────

@commerce_router.get("/orders")
async def get_orders(request: Request):
    from server import get_current_user, db
    user = await get_current_user(request)
    orders = await db.orders.find(
        {"user_id": user["user_id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    return orders


@commerce_router.post("/checkout/create")
async def create_checkout(data: CheckoutRequest, request: Request):
    from server import get_current_user, db
    from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
    from notifications import send_order_confirmation_email, send_order_sms

    user = await get_current_user(request)
    cart = await db.carts.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if not cart or not cart.get("items"):
        raise HTTPException(status_code=400, detail="Cart is empty")

    items = cart["items"]
    total = round(sum(i["price"] * i["quantity"] for i in items), 2)

    order_id = f"order_{uuid.uuid4().hex[:12]}"
    order_doc = {
        "order_id": order_id,
        "user_id": user["user_id"],
        "user_email": user.get("email"),
        "items": items,
        "total": total,
        "status": "pending",
        "payment_status": "pending",
        "shipping_address": data.shipping_address,
        "stripe_session_id": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.orders.insert_one(order_doc)

    stripe_api_key = os.environ.get("STRIPE_API_KEY", "sk_test_emergent")
    host_url = str(request.base_url)
    webhook_url = f"{host_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=stripe_api_key, webhook_url=webhook_url)

    success_url = f"{data.origin_url}/order-success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{data.origin_url}/checkout"

    checkout_req = CheckoutSessionRequest(
        amount=float(total),
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={"order_id": order_id, "user_id": user["user_id"]},
    )
    session = await stripe_checkout.create_checkout_session(checkout_req)

    await db.orders.update_one({"order_id": order_id}, {"$set": {"stripe_session_id": session.session_id}})

    await db.payment_transactions.insert_one({
        "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
        "order_id": order_id,
        "user_id": user["user_id"],
        "amount": float(total),
        "currency": "usd",
        "session_id": session.session_id,
        "payment_status": "initiated",
        "status": "pending",
        "metadata": {"order_id": order_id},
        "created_at": datetime.now(timezone.utc).isoformat(),
    })

    return {"url": session.url, "session_id": session.session_id, "order_id": order_id}


@commerce_router.get("/checkout/status/{session_id}")
async def check_payment_status(session_id: str, request: Request):
    from server import get_current_user, db
    from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
    from notifications import send_order_confirmation_email, send_order_sms

    user = await get_current_user(request)

    txn = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if txn and txn.get("payment_status") == "paid":
        return {"payment_status": "paid", "status": "complete", "order_id": txn.get("order_id")}

    stripe_api_key = os.environ.get("STRIPE_API_KEY", "sk_test_emergent")
    host_url = str(request.base_url)
    webhook_url = f"{host_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=stripe_api_key, webhook_url=webhook_url)

    try:
        status = await stripe_checkout.get_checkout_status(session_id)
        order_id = (status.metadata or {}).get("order_id") or (txn.get("order_id") if txn else None)

        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {"status": status.status, "payment_status": status.payment_status}},
            upsert=True
        )

        if status.payment_status == "paid":
            if order_id:
                await db.orders.update_one(
                    {"order_id": order_id},
                    {"$set": {"status": "confirmed", "payment_status": "paid"}}
                )
                order = await db.orders.find_one({"order_id": order_id}, {"_id": 0})
                if order:
                    for item in order.get("items", []):
                        if item.get("design_id"):
                            await db.designs.update_one(
                                {"design_id": item["design_id"]},
                                {"$set": {"is_purchased": True}}
                            )
                    # Send confirmation email
                    if order.get("user_email"):
                        import asyncio
                        asyncio.create_task(send_order_confirmation_email(
                            order["user_email"], order_id,
                            order.get("total", 0), order.get("items", [])
                        ))
                    if order.get("shipping_address", {}).get("phone"):
                        import asyncio
                        asyncio.create_task(send_order_sms(
                            order["shipping_address"]["phone"], order_id
                        ))

            await db.carts.update_one({"user_id": user["user_id"]}, {"$set": {"items": []}})
            await db.payment_transactions.update_one(
                {"session_id": session_id},
                {"$set": {"payment_status": "paid", "status": "complete"}}
            )

        return {
            "payment_status": status.payment_status,
            "status": status.status,
            "order_id": order_id,
        }
    except Exception as e:
        logger.error(f"Payment status check error: {e}")
        raise HTTPException(status_code=500, detail="Payment status check failed")


@commerce_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    from server import db
    from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
    stripe_api_key = os.environ.get("STRIPE_API_KEY", "sk_test_emergent")
    host_url = str(request.base_url)
    webhook_url = f"{host_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=stripe_api_key, webhook_url=webhook_url)
    try:
        body = await request.body()
        sig = request.headers.get("Stripe-Signature", "")
        resp = await stripe_checkout.handle_webhook(body, sig)
        if resp.payment_status == "paid":
            order_id = (resp.metadata or {}).get("order_id")
            if order_id:
                await db.orders.update_one(
                    {"order_id": order_id},
                    {"$set": {"status": "confirmed", "payment_status": "paid"}}
                )
                await db.payment_transactions.update_one(
                    {"session_id": resp.session_id},
                    {"$set": {"payment_status": "paid", "status": "complete"}}
                )
        return {"status": "ok"}
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return {"status": "error"}
