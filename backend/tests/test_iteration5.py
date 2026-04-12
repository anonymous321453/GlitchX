"""
Iteration 5 tests: Order Tracking, Social Sharing, Wishlist-to-Cart
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

TEST_USER = {"email": "testuser@glitch.com", "password": "Test@1234"}
ADMIN_USER = {"email": "admin@glitch.com", "password": "admin@glitch123"}

@pytest.fixture(scope="module")
def user_session():
    session = requests.Session()
    r = session.post(f"{BASE_URL}/api/auth/login", json=TEST_USER)
    if r.status_code != 200:
        pytest.skip(f"Login failed: {r.text}")
    return session

@pytest.fixture(scope="module")
def admin_session():
    session = requests.Session()
    r = session.post(f"{BASE_URL}/api/auth/login", json=ADMIN_USER)
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.text}")
    return session


class TestShareDesignEndpoint:
    """GET /api/designs/share/{design_id} - public, no auth"""

    def test_share_fake_design_404(self):
        r = requests.get(f"{BASE_URL}/api/designs/share/fake_design_xyz")
        assert r.status_code == 404
        data = r.json()
        assert "detail" in data

    def test_share_real_design_no_auth(self, user_session):
        # Get user's designs to find a real design_id
        r = user_session.get(f"{BASE_URL}/api/designs/")
        if r.status_code != 200 or not r.json():
            pytest.skip("No designs available for test user")
        design_id = r.json()[0]["design_id"]

        # Now test without auth (plain requests, no cookies)
        r2 = requests.get(f"{BASE_URL}/api/designs/share/{design_id}")
        assert r2.status_code == 200
        data = r2.json()
        assert "design_id" in data
        assert "creator_name" in data
        # Should not expose user_id or remixed_prompt
        assert "user_id" not in data
        assert "remixed_prompt" not in data


class TestOrderEndpoint:
    """GET /api/orders/{order_id}"""

    def test_get_order_invalid_id_404(self, user_session):
        r = user_session.get(f"{BASE_URL}/api/orders/fake_order_xyz")
        assert r.status_code == 404

    def test_get_orders_list(self, user_session):
        r = user_session.get(f"{BASE_URL}/api/orders")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_get_order_valid_id(self, user_session):
        # Get order list first
        r = user_session.get(f"{BASE_URL}/api/orders")
        orders = r.json()
        if not orders:
            pytest.skip("No orders available for test user")
        order_id = orders[0]["order_id"]
        r2 = user_session.get(f"{BASE_URL}/api/orders/{order_id}")
        assert r2.status_code == 200
        data = r2.json()
        assert data["order_id"] == order_id
        assert "status" in data
        assert "items" in data


class TestWishlistMoveToCart:
    """POST /api/wishlist/move-to-cart/{item_id}"""

    def test_move_wishlist_to_cart(self, user_session):
        # Add item to wishlist first
        add_r = user_session.post(f"{BASE_URL}/api/wishlist/add", json={
            "product_type": "tshirt",
            "base_color": "obsidian",
        })
        assert add_r.status_code == 200
        item_id = add_r.json()["item"]["item_id"]

        # Get initial cart count
        cart_r = user_session.get(f"{BASE_URL}/api/cart")
        initial_cart_count = len(cart_r.json().get("items", []))

        # Move to cart
        move_r = user_session.post(
            f"{BASE_URL}/api/wishlist/move-to-cart/{item_id}",
            json={"size": "M"}
        )
        assert move_r.status_code == 200
        data = move_r.json()
        assert data["message"] == "Moved to cart"
        assert "cart_item" in data
        assert data["cart_item"]["size"] == "M"

        # Verify removed from wishlist
        wl_r = user_session.get(f"{BASE_URL}/api/wishlist")
        wl_items = wl_r.json().get("items", [])
        item_ids = [i["item_id"] for i in wl_items]
        assert item_id not in item_ids

        # Verify added to cart
        cart_r2 = user_session.get(f"{BASE_URL}/api/cart")
        new_cart_count = len(cart_r2.json().get("items", []))
        assert new_cart_count == initial_cart_count + 1

        # Cleanup: remove the cart item we added
        cart_item_id = data["cart_item"]["item_id"]
        user_session.delete(f"{BASE_URL}/api/cart/{cart_item_id}")

    def test_move_nonexistent_wishlist_item_404(self, user_session):
        r = user_session.post(
            f"{BASE_URL}/api/wishlist/move-to-cart/fake_item_xyz",
            json={"size": "M"}
        )
        # Should fail because wishlist item doesn't exist
        assert r.status_code in [404, 400]

    def test_wishlist_size_types(self, user_session):
        # Test that sneakers get shoe sizes
        add_r = user_session.post(f"{BASE_URL}/api/wishlist/add", json={
            "product_type": "sneakers",
            "base_color": "chalk",
        })
        assert add_r.status_code == 200
        item_id = add_r.json()["item"]["item_id"]

        # Move with shoe size
        move_r = user_session.post(
            f"{BASE_URL}/api/wishlist/move-to-cart/{item_id}",
            json={"size": "10"}
        )
        assert move_r.status_code == 200
        assert move_r.json()["cart_item"]["size"] == "10"

        # Cleanup
        cart_item_id = move_r.json()["cart_item"]["item_id"]
        user_session.delete(f"{BASE_URL}/api/cart/{cart_item_id}")


class TestSeedOrderForTracking:
    """Create a test order for order tracking UI testing"""

    def test_seed_order_for_test_user(self, user_session, admin_session):
        """Seed a test order so order tracking UI can be tested"""
        from pymongo import MongoClient
        import uuid
        from datetime import datetime, timezone

        mongo_url = os.environ.get('MONGO_URL')
        db_name = os.environ.get('DB_NAME')
        if not mongo_url:
            pytest.skip("No MONGO_URL available")

        client = MongoClient(mongo_url)
        db = client[db_name]

        # Get test user id
        user_r = user_session.get(f"{BASE_URL}/api/auth/me")
        if user_r.status_code != 200:
            pytest.skip("Can't get user info")
        user_id = user_r.json().get("user_id")

        order_id = f"order_test_{uuid.uuid4().hex[:8]}"
        order_doc = {
            "order_id": order_id,
            "user_id": user_id,
            "user_email": TEST_USER["email"],
            "items": [
                {
                    "item_id": f"item_{uuid.uuid4().hex[:8]}",
                    "product_type": "tshirt",
                    "name": "TEST Obsidian Custom T-Shirt",
                    "base_color": "obsidian",
                    "color_hex": "#0a0a0a",
                    "size": "M",
                    "quantity": 1,
                    "price": 49.99,
                    "design_id": None,
                }
            ],
            "total": 49.99,
            "status": "processing",
            "payment_status": "paid",
            "shipping_address": {
                "name": "Test User",
                "line1": "123 Test St",
                "city": "NYC",
                "state": "NY",
                "postal_code": "10001",
                "country": "US"
            },
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        db.orders.insert_one(order_doc)
        client.close()

        # Verify order is retrievable
        r = user_session.get(f"{BASE_URL}/api/orders/{order_id}")
        assert r.status_code == 200
        data = r.json()
        assert data["order_id"] == order_id
        assert data["status"] == "processing"
        print(f"\n✅ Seeded test order: {order_id}")
        # Store in file for UI testing
        with open("/tmp/test_order_id.txt", "w") as f:
            f.write(order_id)
