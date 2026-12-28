"""Test fixtures: an isolated SQLite database, no network or Postgres needed."""

import os
import secrets
import tempfile
from pathlib import Path

_tmp = Path(tempfile.mkdtemp(prefix="transitops-tests-"))
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp / 'test.db'}"
os.environ["SECRET_KEY"] = secrets.token_hex(16)

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.security import hash_password  # noqa: E402
from app.db.session import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models.user import User  # noqa: E402

PASSWORD = secrets.token_urlsafe(12)


@pytest.fixture(autouse=True)
def _fresh_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


def make_user(role: str, email: str | None = None) -> str:
    email = email or f"{role.replace('_', '-')}@example.com"
    with SessionLocal() as db:
        db.add(User(email=email, name=role, password_hash=hash_password(PASSWORD), role=role))
        db.commit()
    return email


@pytest.fixture
def auth(client):
    """Return a function that logs in as a role and gives auth headers."""

    def _auth(role: str = "fleet_manager") -> dict:
        email = make_user(role)
        res = client.post("/api/auth/login", json={"email": email, "password": PASSWORD})
        assert res.status_code == 200, res.text
        return {"Authorization": f"Bearer {res.json()['access_token']}"}

    return _auth
