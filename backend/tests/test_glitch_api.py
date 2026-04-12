"""Backend API tests for GLITCH app - auth, products, wallet, health"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def auth_session(session):
    resp = session.post(f"{BASE_URL}/api/auth/login", json={"email": "admin@glitch.com", "password": "admin@glitch123"})
    assert resp.status_code == 200, f"Login failed: {resp.text}"
    return session


# ──── Health ────────────────────────────────────────────────
class TestHealth:
    def test_health(self, session):
        r = session.get(f"{BASE_URL}/api/health")
        assert r.status_code == 200
        assert r.json().get("status") == "ok"


# ──── Auth ──────────────────────────────────────────────────
class TestAuth:
    def test_register_new_user(self, session):
        uid = uuid.uuid4().hex[:6]
        r = session.post(f"{BASE_URL}/api/auth/register", json={
            "email": f"TEST_{uid}@glitch.com",
            "password": "TestPass@123",
            "name": f"Test User {uid}"
        })
        assert r.status_code == 200
        data = r.json()
        assert "user_id" in data
        assert data["glitch_tokens"] == 10
        assert "password_hash" not in data

    def test_register_duplicate_email(self, session):
        r = session.post(f"{BASE_URL}/api/auth/register", json={
            "email": "admin@glitch.com",
            "password": "something",
            "name": "Dup"
        })
        assert r.status_code == 400

    def test_login_admin(self, session):
        r = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@glitch.com",
            "password": "admin@glitch123"
        })
        assert r.status_code == 200
        data = r.json()
        assert "user_id" in data
        assert "glitch_tokens" in data
        assert data["email"] == "admin@glitch.com"
        assert "password_hash" not in data

    def test_login_invalid(self, session):
        r = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@glitch.com",
            "password": "wrongpassword"
        })
        assert r.status_code == 401

    def test_get_me_authenticated(self, auth_session):
        r = auth_session.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 200
        data = r.json()
        assert data["email"] == "admin@glitch.com"

    def test_get_me_unauthenticated(self, session):
        s = requests.Session()
        r = s.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401


# ──── Products ──────────────────────────────────────────────
class TestProducts:
    def test_get_products(self, session):
        r = session.get(f"{BASE_URL}/api/products")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) == 50, f"Expected 50 products, got {len(data)}"

    def test_products_have_required_fields(self, session):
        r = session.get(f"{BASE_URL}/api/products")
        data = r.json()
        product = data[0]
        for field in ["product_id", "name", "product_type", "base_color", "price"]:
            assert field in product, f"Missing field: {field}"


# ──── Wallet ────────────────────────────────────────────────
class TestWallet:
    def test_get_wallet_authenticated(self, auth_session):
        r = auth_session.get(f"{BASE_URL}/api/wallet")
        assert r.status_code == 200
        data = r.json()
        assert "glitch_tokens" in data
        assert "glitch_points" in data

    def test_get_wallet_unauthenticated(self):
        s = requests.Session()
        r = s.get(f"{BASE_URL}/api/wallet")
        assert r.status_code == 401


# ──── Cart ──────────────────────────────────────────────────
class TestCart:
    def test_get_cart_authenticated(self, auth_session):
        r = auth_session.get(f"{BASE_URL}/api/cart")
        assert r.status_code == 200

    def test_get_cart_unauthenticated(self):
        s = requests.Session()
        r = s.get(f"{BASE_URL}/api/cart")
        assert r.status_code == 401


# ──── Marketplace ────────────────────────────────────────────
class TestMarketplace:
    def test_get_marketplace(self, session):
        r = session.get(f"{BASE_URL}/api/marketplace")
        assert r.status_code == 200
