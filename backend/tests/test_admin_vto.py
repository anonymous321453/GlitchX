"""Backend tests for Admin API endpoints - iteration 3"""
import pytest
import requests
import os

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")

# Credentials
ADMIN_EMAIL = "admin@glitch.com"
ADMIN_PASS = "admin@glitch123"
USER_EMAIL = "testuser@glitch.com"
USER_PASS = "Test@1234"


@pytest.fixture(scope="module")
def admin_session():
    session = requests.Session()
    r = session.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASS})
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.status_code} {r.text}")
    return session


@pytest.fixture(scope="module")
def user_session():
    session = requests.Session()
    r = session.post(f"{BASE_URL}/api/auth/login", json={"email": USER_EMAIL, "password": USER_PASS})
    if r.status_code != 200:
        pytest.skip(f"User login failed: {r.status_code} {r.text}")
    return session


# ── AUTH CONTROL ─────────────────────────────────────────────

class TestAdminAccessControl:
    """Test that unauthenticated and non-admin users get rejected"""

    def test_stats_unauthenticated_returns_401(self):
        r = requests.get(f"{BASE_URL}/api/admin/stats")
        assert r.status_code == 401, f"Expected 401, got {r.status_code}"

    def test_stats_non_admin_returns_403(self, user_session):
        r = user_session.get(f"{BASE_URL}/api/admin/stats")
        assert r.status_code == 403, f"Expected 403, got {r.status_code}"

    def test_users_unauthenticated_returns_401(self):
        r = requests.get(f"{BASE_URL}/api/admin/users")
        assert r.status_code == 401, f"Expected 401, got {r.status_code}"

    def test_orders_unauthenticated_returns_401(self):
        r = requests.get(f"{BASE_URL}/api/admin/orders")
        assert r.status_code == 401, f"Expected 401, got {r.status_code}"

    def test_listings_unauthenticated_returns_401(self):
        r = requests.get(f"{BASE_URL}/api/admin/listings")
        assert r.status_code == 401, f"Expected 401, got {r.status_code}"


# ── STATS ─────────────────────────────────────────────────────

class TestAdminStats:
    """Test GET /api/admin/stats"""

    def test_stats_returns_200(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/stats")
        assert r.status_code == 200, f"Got {r.status_code}: {r.text}"

    def test_stats_has_required_fields(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/stats")
        data = r.json()
        for field in ["total_users", "total_orders", "total_revenue", "pending_orders", "active_listings", "total_designs"]:
            assert field in data, f"Missing field: {field}"

    def test_stats_numeric_values(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/stats")
        data = r.json()
        assert isinstance(data["total_users"], int)
        assert isinstance(data["total_revenue"], (int, float))
        assert data["total_users"] >= 0


# ── USERS ─────────────────────────────────────────────────────

class TestAdminUsers:
    """Test GET /api/admin/users"""

    def test_list_users_returns_200(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/users")
        assert r.status_code == 200

    def test_list_users_response_structure(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/users")
        data = r.json()
        assert "users" in data
        assert "total" in data
        assert isinstance(data["users"], list)
        assert isinstance(data["total"], int)

    def test_list_users_no_password_hash(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/users")
        data = r.json()
        for user in data["users"]:
            assert "password_hash" not in user, "password_hash exposed!"

    def test_list_users_search(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/users", params={"search": "admin"})
        assert r.status_code == 200
        data = r.json()
        assert "users" in data

    def test_list_users_pagination(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/users", params={"skip": 0, "limit": 5})
        assert r.status_code == 200
        data = r.json()
        assert len(data["users"]) <= 5


# ── ORDERS ────────────────────────────────────────────────────

class TestAdminOrders:
    """Test GET /api/admin/orders"""

    def test_list_orders_returns_200(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/orders")
        assert r.status_code == 200

    def test_list_orders_structure(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/orders")
        data = r.json()
        assert "orders" in data
        assert "total" in data
        assert isinstance(data["orders"], list)

    def test_list_orders_status_filter(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/orders", params={"status": "pending"})
        assert r.status_code == 200
        data = r.json()
        for order in data["orders"]:
            assert order.get("status") == "pending"


# ── LISTINGS ──────────────────────────────────────────────────

class TestAdminListings:
    """Test GET /api/admin/listings"""

    def test_list_listings_returns_200(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/listings")
        assert r.status_code == 200

    def test_list_listings_structure(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/listings")
        data = r.json()
        assert "listings" in data
        assert "total" in data
        assert isinstance(data["listings"], list)


# ── DESIGNS (for VTO) ─────────────────────────────────────────

class TestDesignsForVTO:
    """Test that /api/designs/ works for VTO page"""

    def test_list_designs_authenticated(self, user_session):
        r = user_session.get(f"{BASE_URL}/api/designs/")
        assert r.status_code == 200
        assert isinstance(r.json(), list)
