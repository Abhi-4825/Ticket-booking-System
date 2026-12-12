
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
