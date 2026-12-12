
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.db.database import get_db


@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


def test_register_user_successfully(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Test User",
            "email": "newuser@example.com",
            "password": "StrongPassword123"
        }
    )

    assert response.status_code == 201
    assert response.json()["email"] == "newuser@example.com"
    assert "password" not in response.json()
    assert "password_hash" not in response.json()


def test_register_user_with_existing_email(client):
    client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "First User",
            "email": "duplicate@example.com",
            "password": "StrongPassword123"
        }
    )

    response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Second User",
            "email": "duplicate@example.com",
            "password": "AnotherPassword123"
        }
    )

    assert response.status_code == 409


def test_register_user_with_invalid_email(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Test User",
            "email": "invalid-email",
            "password": "StrongPassword123"
        }
    )

    assert response.status_code == 422


def test_password_is_stored_as_hash(client, db_session):
    from app.models.user import User

    client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Security Test",
            "email": "security@example.com",
            "password": "StrongPassword123"
        }
    )

    saved_user = db_session.query(User).filter_by(
        email="security@example.com"
    ).first()

    assert saved_user is not None
    assert saved_user.password_hash != "StrongPassword123"
    assert len(saved_user.password_hash) > 20


from app.models.user import User
from app.core.security import hash_password


def test_login_successfully(client, db_session):
    user = User(
        full_name="Login User",
        email="login@example.com",
        password_hash=hash_password("StrongPassword123"),
        role="user"
    )

    db_session.add(user)
    db_session.commit()

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "login@example.com",
            "password": "StrongPassword123"
        }
    )

    assert response.status_code == 200
    assert "access_token" in response.json()
    assert response.json()["token_type"] == "bearer"


def test_login_with_incorrect_password(client, db_session):
    user = User(
        full_name="Login User",
        email="wrongpass@example.com",
        password_hash=hash_password("StrongPassword123"),
        role="user"
    )

    db_session.add(user)
    db_session.commit()

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "wrongpass@example.com",
            "password": "WrongPassword123"
        }
    )

    assert response.status_code == 401


def test_login_with_unregistered_email(client):
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "unknown@example.com",
            "password": "StrongPassword123"
        }
    )

    assert response.status_code == 401



def test_get_current_user_with_valid_token(client):
    registration = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Protected User",
            "email": "protected@example.com",
            "password": "StrongPassword123"
        }
    )

    login = client.post(
        "/api/v1/auth/login",
        json={
            "email": "protected@example.com",
            "password": "StrongPassword123"
        }
    )

    token = login.json()["access_token"]

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert response.json()["email"] == "protected@example.com"
    assert response.json()["full_name"] == "Protected User"


def test_get_current_user_without_token(client):
    response = client.get("/api/v1/auth/me")

    assert response.status_code == 401


def test_get_current_user_with_invalid_token(client):
    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer invalid-token"}
    )

    assert response.status_code == 401
