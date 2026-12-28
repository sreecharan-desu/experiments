import secrets

from app.core.security import create_access_token

from .conftest import PASSWORD, make_user


def test_health(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok", "service": "transitops-api"}


def test_register_forces_driver_role(client):
    res = client.post(
        "/api/auth/register",
        json={"email": "new@example.com", "name": "New", "password": PASSWORD, "role": "fleet_manager"},
    )
    assert res.status_code == 200
    assert res.json()["role"] == "driver"


def test_register_duplicate_email_is_case_insensitive(client):
    body = {"email": "dup@example.com", "name": "Dup", "password": PASSWORD}
    assert client.post("/api/auth/register", json=body).status_code == 200
    res = client.post("/api/auth/register", json={**body, "email": "DUP@Example.Com"})
    assert res.status_code == 409


def test_register_rejects_short_password(client):
    res = client.post("/api/auth/register", json={"email": "a@example.com", "name": "A", "password": "short"})
    assert res.status_code == 422
    assert res.json()["code"] == "validation_error"


def test_login_ok_and_me(client):
    email = make_user("fleet_manager", "Mixed@Example.Com".lower())
    res = client.post("/api/auth/login", json={"email": email.upper(), "password": PASSWORD})
    assert res.status_code == 200
    token = res.json()["access_token"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == email


def test_login_wrong_password(client):
    email = make_user("driver")
    res = client.post("/api/auth/login", json={"email": email, "password": secrets.token_urlsafe(12)})
    assert res.status_code == 401
    assert res.json()["detail"] == "Invalid email or password"


def test_me_requires_valid_token(client):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer garbage"}).status_code == 401


def test_token_for_deleted_user_rejected(client):
    token = create_access_token(subject="ghost@example.com", role="driver")
    res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 401
