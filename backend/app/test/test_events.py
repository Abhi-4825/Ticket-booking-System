
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.db.database import get_db
from app.core.security import create_access_token
from app.models.user import User


@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


def create_user(db_session, role="admin"):
    user = User(
        full_name="Test User",
        email=f"{role}@example.com",
        password_hash="dummy_hash",
        role=role
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def get_auth_headers(user):
    token = create_access_token({"sub": str(user.id)})
    return {"Authorization": f"Bearer {token}"}



def test_admin_can_create_event(client, db_session):
    admin = create_user(db_session, "admin")

    event_data = {
        "event_code": "TECH2027",
        "name": "Tech Conference",
        "venue": "Delhi Convention Centre",
        "category": "Technology",
        "event_date": "2027-06-15T10:00:00+05:30",
        "ticket_price": 499.00,
        "total_seats": 100,
        "available_seats": 100
    }

    response = client.post(
        "/api/v1/events",
        json=event_data,
        headers=get_auth_headers(admin)
    )

    assert response.status_code == 201
    assert response.json()["event_code"] == "TECH2027"
    assert response.json()["available_seats"] == 100

def test_regular_user_cannot_create_event(client, db_session):
    user = create_user(db_session, "user")

    event_data = {
        "event_code": "TECH2028",
        "name": "Tech Conference",
        "venue": "Delhi",
        "category": "Technology",
        "event_date": "2027-06-15T10:00:00+05:30",
        "ticket_price": 499.00,
        "total_seats": 100,
        "available_seats": 100
    }

    response = client.post(
        "/api/v1/events",
        json=event_data,
        headers=get_auth_headers(user)
    )

    assert response.status_code == 403


def test_unauthenticated_user_cannot_create_event(client):
    event_data = {
        "event_code": "TECH2029",
        "name": "Tech Conference",
        "venue": "Delhi",
        "category": "Technology",
        "event_date": "2027-06-15T10:00:00+05:30",
        "ticket_price": 499.00,
        "total_seats": 100,
        "available_seats": 100
    }

    response = client.post("/api/v1/events", json=event_data)

    assert response.status_code == 401    


def test_duplicate_event_code_is_rejected(client, db_session):
    admin = create_user(db_session, "admin")

    event_data = {
        "event_code": "DUPLICATE01",
        "name": "Tech Conference",
        "venue": "Delhi",
        "category": "Technology",
        "event_date": "2027-06-15T10:00:00+05:30",
        "ticket_price": 499.00,
        "total_seats": 100,
        "available_seats": 100
    }

    headers = get_auth_headers(admin)

    first_response = client.post(
        "/api/v1/events", json=event_data, headers=headers
    )
    second_response = client.post(
        "/api/v1/events", json=event_data, headers=headers
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 409    


def test_event_with_invalid_data_is_rejected(client, db_session):
    admin = create_user(db_session, "admin")

    event_data = {
        "event_code": "INVALID01",
        "name": "Tech Conference",
        "venue": "Delhi",
        "category": "Technology",
        "event_date": "2027-06-15T10:00:00+05:30",
        "ticket_price": -100,
        "total_seats": 100,
        "available_seats": 100
    }

    response = client.post(
        "/api/v1/events",
        json=event_data,
        headers=get_auth_headers(admin)
    )

    assert response.status_code == 422