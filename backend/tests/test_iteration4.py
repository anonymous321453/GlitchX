"""
Iteration 4 tests: Proof of Drip publish gate, Tokenomics (wallet, points), referral point transactions
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")

@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    # Login as test user
    resp = s.post(f"{BASE_URL}/api/auth/login", json={"email": "testuser@glitch.com", "password": "Test@1234"})
    if resp.status_code != 200:
        pytest.skip("Login failed")
    return s

@pytest.fixture(scope="module")
def admin_session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    resp = s.post(f"{BASE_URL}/api/auth/login", json={"email": "admin@glitch.com", "password": "admin@glitch123"})
    if resp.status_code != 200:
        pytest.skip("Admin login failed")
    return s


class TestWallet:
    """Wallet and tokenomics endpoint tests"""

    def test_get_wallet_returns_200(self, session):
        resp = session.get(f"{BASE_URL}/api/wallet")
        assert resp.status_code == 200

    def test_wallet_has_glitch_tokens(self, session):
        resp = session.get(f"{BASE_URL}/api/wallet")
        data = resp.json()
        assert "glitch_tokens" in data
        assert isinstance(data["glitch_tokens"], (int, float))

    def test_wallet_has_glitch_points(self, session):
        resp = session.get(f"{BASE_URL}/api/wallet")
        data = resp.json()
        assert "glitch_points" in data
        assert isinstance(data["glitch_points"], (int, float))

    def test_wallet_has_transactions(self, session):
        resp = session.get(f"{BASE_URL}/api/wallet")
        data = resp.json()
        assert "transactions" in data
        assert isinstance(data["transactions"], list)

    def test_wallet_has_tokens_reset_at(self, session):
        resp = session.get(f"{BASE_URL}/api/wallet")
        data = resp.json()
        assert "tokens_reset_at" in data


class TestProofOfDripGate:
    """Publish endpoint gate tests"""

    def test_publish_nonexistent_design_returns_404(self, session):
        fake_id = f"design_{uuid.uuid4().hex[:12]}"
        resp = session.post(
            f"{BASE_URL}/api/marketplace/publish/{fake_id}",
            json={"price": 50, "name": "Test"}
        )
        assert resp.status_code == 404

    def test_publish_unpurchased_design_returns_403(self, session):
        # First create a design via the designs endpoint (or use existing)
        # Get designs
        designs_resp = session.get(f"{BASE_URL}/api/designs/")
        assert designs_resp.status_code == 200
        designs = designs_resp.json()
        
        # Find an unpurchased, unpublished design
        unpurchased = [d for d in designs if not d.get("is_purchased") and not d.get("is_published")]
        if not unpurchased:
            pytest.skip("No unpurchased designs available to test gate")
        
        design_id = unpurchased[0]["design_id"]
        resp = session.post(
            f"{BASE_URL}/api/marketplace/publish/{design_id}",
            json={"price": 50, "name": "Test"}
        )
        assert resp.status_code == 403
        data = resp.json()
        assert "Proof of Drip" in data.get("detail", "") or "purchased" in data.get("detail", "").lower()

    def test_publish_requires_auth(self):
        s = requests.Session()
        fake_id = f"design_{uuid.uuid4().hex[:12]}"
        resp = s.post(
            f"{BASE_URL}/api/marketplace/publish/{fake_id}",
            json={"price": 50, "name": "Test"}
        )
        assert resp.status_code in [401, 403]


class TestReferralPointTransactions:
    """Referral code registration creates point transactions for both sides"""

    def test_referral_endpoint_exists(self, session):
        resp = session.get(f"{BASE_URL}/api/referral")
        assert resp.status_code == 200
        data = resp.json()
        assert "referral_code" in data
        assert "points_per_referral" in data
        assert data["points_per_referral"] == 50

    def test_register_with_referral_code_gives_both_sides_points(self, session):
        # Get referral code for testuser
        ref_resp = session.get(f"{BASE_URL}/api/referral")
        assert ref_resp.status_code == 200
        referral_code = ref_resp.json()["referral_code"]

        # Get current wallet for referrer
        wallet_before = session.get(f"{BASE_URL}/api/wallet").json()
        points_before = wallet_before.get("glitch_points", 0)
        txn_count_before = len(wallet_before.get("transactions", []))

        # Register new user with referral code
        new_email = f"TEST_ref_{uuid.uuid4().hex[:6]}@test.com"
        new_s = requests.Session()
        new_s.headers.update({"Content-Type": "application/json"})
        reg_resp = new_s.post(f"{BASE_URL}/api/auth/register", json={
            "email": new_email,
            "name": "TEST Referred User",
            "password": "Test@1234",
            "referral_code": referral_code
        })
        assert reg_resp.status_code == 200

        # Verify referrer got +50 points
        wallet_after = session.get(f"{BASE_URL}/api/wallet").json()
        points_after = wallet_after.get("glitch_points", 0)
        assert points_after == points_before + 50, f"Referrer should get +50 pts, got {points_after - points_before}"

        # Verify referrer has a new transaction
        txns_after = wallet_after.get("transactions", [])
        assert len(txns_after) > txn_count_before, "Referrer should have new transaction logged"

        # Verify new user (referee) also got 50 points
        new_wallet = new_s.get(f"{BASE_URL}/api/wallet").json()
        assert new_wallet.get("glitch_points", 0) == 50, f"Referee should have 50 pts, got {new_wallet.get('glitch_points')}"

        # Verify new user also has transaction log
        assert len(new_wallet.get("transactions", [])) >= 1, "Referee should have at least 1 transaction"
