
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.db.database import get_db
from app.core.security import create_access_token
from app.models.user import User
from datetime import datetime, timedelta, timezone
from app.models.event import Event
from app.models.booking import Booking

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


def create_event(db_session, event_code, event_date):
    event = Event(
        event_code=event_code,
        name="Test Event",
        venue="Delhi",
        category="Technology",
        event_date=event_date,
        ticket_price=499.00,
        total_seats=100,
        available_seats=100
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event

def test_list_upcoming_events(client, db_session):
    future_date = datetime.now(timezone.utc) + timedelta(days=10)

    create_event(db_session, "UPCOMING01", future_date)

    response = client.get("/api/v1/events")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["event_code"] == "UPCOMING01"


def test_past_events_are_not_listed(client, db_session):
    past_date = datetime.now(timezone.utc) - timedelta(days=10)

    create_event(db_session, "PAST001", past_date)

    response = client.get("/api/v1/events")

    assert response.status_code == 200
    assert response.json() == []

def test_events_are_ordered_by_date(client, db_session):
    later_date = datetime.now(timezone.utc) + timedelta(days=20)
    earlier_date = datetime.now(timezone.utc) + timedelta(days=5)

    create_event(db_session, "LATER001", later_date)
    create_event(db_session, "EARLIER001", earlier_date)

    response = client.get("/api/v1/events")

    assert response.status_code == 200

    event_codes = [
        event["event_code"] for event in response.json()
    ]

    assert event_codes == ["EARLIER001", "LATER001"]

def test_list_events_when_no_events_exist(client):
    response = client.get("/api/v1/events")

    assert response.status_code == 200
    assert response.json() == []        

def test_search_events_by_name(client, db_session):
    future_date = datetime.now(timezone.utc) + timedelta(days=10)

    matching_event = create_event(
        db_session, "SEARCH01", future_date
    )
    matching_event.name = "Python Conference"

    non_matching_event = create_event(
        db_session, "SEARCH02", future_date
    )
    non_matching_event.name = "Music Festival"

    db_session.commit()

    response = client.get(
        "/api/v1/events",
        params={"name": "Python"}
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["event_code"] == "SEARCH01"

def test_filter_events_by_category(client, db_session):
    future_date = datetime.now(timezone.utc) + timedelta(days=10)

    matching_event = create_event(
        db_session, "CATEGORY01", future_date
    )
    matching_event.category = "Music"

    non_matching_event = create_event(
        db_session, "CATEGORY02", future_date
    )
    non_matching_event.category = "Technology"

    db_session.commit()

    response = client.get(
        "/api/v1/events",
        params={"category": "Music"}
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["event_code"] == "CATEGORY01"

def test_filter_events_by_price_range(client, db_session):
    future_date = datetime.now(timezone.utc) + timedelta(days=10)

    cheap_event = create_event(
        db_session, "PRICE01", future_date
    )
    cheap_event.ticket_price = 100

    expensive_event = create_event(
        db_session, "PRICE02", future_date
    )
    expensive_event.ticket_price = 2000

    db_session.commit()

    response = client.get(
        "/api/v1/events",
        params={"min_price": 200, "max_price": 1000}
    )

    assert response.status_code == 200
    assert len(response.json()) == 0


def test_search_events_with_no_matching_results(client):
    response = client.get(
        "/api/v1/events",
        params={"name": "Nonexistent Event"}
    )

    assert response.status_code == 200
    assert response.json() == []        

def test_admin_can_update_event(client, db_session):
    admin = create_user(db_session, "admin")
    future_date = datetime.now(timezone.utc) + timedelta(days=20)

    event = create_event(db_session, "UPDATE01", future_date)

    update_data = {
        "event_code": "UPDATE01",
        "name": "Updated Tech Conference",
        "venue": "Mumbai",
        "category": "Technology",
        "event_date": "2027-08-15T10:00:00+05:30",
        "ticket_price": 799.00,
        "total_seats": 150,
        "available_seats": 150
    }

    response = client.put(
        f"/api/v1/events/{event.id}",
        json=update_data,
        headers=get_auth_headers(admin)
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Tech Conference"
    assert response.json()["venue"] == "Mumbai"
    assert float(response.json()["ticket_price"]) == 799.00

def test_regular_user_cannot_update_event(client, db_session):
    user = create_user(db_session, "user")
    future_date = datetime.now(timezone.utc) + timedelta(days=20)

    event = create_event(db_session, "UPDATE02", future_date)

    update_data = {
        "event_code": "UPDATE02",
        "name": "Updated Event",
        "venue": "Mumbai",
        "category": "Technology",
        "event_date": "2027-08-15T10:00:00+05:30",
        "ticket_price": 799.00,
        "total_seats": 150,
        "available_seats": 150
    }

    response = client.put(
        f"/api/v1/events/{event.id}",
        json=update_data,
        headers=get_auth_headers(user)
    )

    assert response.status_code == 403

def test_unauthenticated_user_cannot_update_event(client, db_session):
    future_date = datetime.now(timezone.utc) + timedelta(days=20)
    event = create_event(db_session, "UPDATE03", future_date)

    response = client.put(
        f"/api/v1/events/{event.id}",
        json={}
    )

    assert response.status_code == 401

def test_update_nonexistent_event(client, db_session):
    admin = create_user(db_session, "admin")

    update_data = {
        "event_code": "UPDATE04",
        "name": "Updated Event",
        "venue": "Mumbai",
        "category": "Technology",
        "event_date": "2027-08-15T10:00:00+05:30",
        "ticket_price": 799.00,
        "total_seats": 150,
        "available_seats": 150
    }

    response = client.put(
        "/api/v1/events/99999",
        json=update_data,
        headers=get_auth_headers(admin)
    )

    assert response.status_code == 404

def test_update_event_with_duplicate_code(client, db_session):
    admin = create_user(db_session, "admin")
    future_date = datetime.now(timezone.utc) + timedelta(days=20)

    event1 = create_event(db_session, "DUPLICATE10", future_date)
    create_event(db_session, "DUPLICATE20", future_date)

    update_data = {
        "event_code": "DUPLICATE20",
        "name": "Updated Event",
        "venue": "Mumbai",
        "category": "Technology",
        "event_date": "2027-08-15T10:00:00+05:30",
        "ticket_price": 799.00,
        "total_seats": 150,
        "available_seats": 150
    }

    response = client.put(
        f"/api/v1/events/{event1.id}",
        json=update_data,
        headers=get_auth_headers(admin)
    )

    assert response.status_code == 409


def test_update_event_with_invalid_data(client, db_session):
    admin = create_user(db_session, "admin")
    future_date = datetime.now(timezone.utc) + timedelta(days=20)

    event = create_event(db_session, "INVALIDUPDATE01", future_date)

    update_data = {
        "event_code": "INVALIDUPDATE01",
        "name": "Updated Event",
        "venue": "Mumbai",
        "category": "Technology",
        "event_date": "2027-08-15T10:00:00+05:30",
        "ticket_price": -100,
        "total_seats": 150,
        "available_seats": 150
    }

    response = client.put(
        f"/api/v1/events/{event.id}",
        json=update_data,
        headers=get_auth_headers(admin)
    )

    assert response.status_code == 422

def test_admin_can_delete_event(client, db_session):
    admin = create_user(db_session, "admin")
    future_date = datetime.now(timezone.utc) + timedelta(days=20)
    event = create_event(db_session, "DELETE01", future_date)

    response = client.delete(
        f"/api/v1/events/{event.id}",
        headers=get_auth_headers(admin)
    )

    assert response.status_code == 204
    assert db_session.query(Event).filter(
        Event.id == event.id
    ).first() is None

def test_regular_user_cannot_delete_event(client, db_session):
    user = create_user(db_session, "user")
    future_date = datetime.now(timezone.utc) + timedelta(days=20)
    event = create_event(db_session, "DELETE02", future_date)

    response = client.delete(
        f"/api/v1/events/{event.id}",
        headers=get_auth_headers(user)
    )

    assert response.status_code == 403


def test_unauthenticated_user_cannot_delete_event(client, db_session):
    future_date = datetime.now(timezone.utc) + timedelta(days=20)
    event = create_event(db_session, "DELETE03", future_date)

    response = client.delete(f"/api/v1/events/{event.id}")

    assert response.status_code == 401


def test_cannot_delete_event_with_existing_bookings(client, db_session):
    admin = create_user(db_session, "admin")
    user = create_user(db_session, "user")
    future_date = datetime.now(timezone.utc) + timedelta(days=20)

    event = create_event(db_session, "DELETE04", future_date)

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        ticket_count=2,
        price_at_booking=event.ticket_price,
        status="CONFIRMED"
    )

    db_session.add(booking)
    db_session.commit()

    response = client.delete(
        f"/api/v1/events/{event.id}",
        headers=get_auth_headers(admin)
    )

    assert response.status_code == 409


def test_delete_nonexistent_event(client, db_session):
    admin = create_user(db_session, "admin")

    response = client.delete(
        "/api/v1/events/99999",
        headers=get_auth_headers(admin)
    )

    assert response.status_code == 404

def test_admin_can_add_seats(client, db_session):
    admin = create_user(db_session, "admin")
    future_date = datetime.now(timezone.utc) + timedelta(days=20)
    event = create_event(db_session, "SEATS01", future_date)

    response = client.post(
        f"/api/v1/events/{event.id}/seats",
        json={"seats": 50},
        headers=get_auth_headers(admin)
    )

    assert response.status_code == 200
    assert response.json()["total_seats"] == 150
    assert response.json()["available_seats"] == 150


def test_regular_user_cannot_add_seats(client, db_session):
    user = create_user(db_session, "user")
    future_date = datetime.now(timezone.utc) + timedelta(days=20)
    event = create_event(db_session, "SEATS02", future_date)

    response = client.post(
        f"/api/v1/events/{event.id}/seats",
        json={"seats": 50},
        headers=get_auth_headers(user)
    )

    assert response.status_code == 403


def test_unauthenticated_user_cannot_add_seats(client, db_session):
    future_date = datetime.now(timezone.utc) + timedelta(days=20)
    event = create_event(db_session, "SEATS03", future_date)

    response = client.post(
        f"/api/v1/events/{event.id}/seats",
        json={"seats": 50}
    )

    assert response.status_code == 401

@pytest.mark.parametrize("seat_count", [0, -5])
def test_invalid_seat_count_is_rejected(
    client, db_session, seat_count
):
    admin = create_user(db_session, "admin")
    future_date = datetime.now(timezone.utc) + timedelta(days=20)
    event = create_event(db_session, "SEATS04", future_date)

    response = client.post(
        f"/api/v1/events/{event.id}/seats",
        json={"seats": seat_count},
        headers=get_auth_headers(admin)
    )

    assert response.status_code == 422

def test_add_seats_to_nonexistent_event(client, db_session):
    admin = create_user(db_session, "admin")

    response = client.post(
        "/api/v1/events/99999/seats",
        json={"seats": 50},
        headers=get_auth_headers(admin)
    )

    assert response.status_code == 404

def test_user_can_book_event(client, db_session):
    user = create_user(db_session, role="user")
    event = create_event(
        db_session,
        "BOOK001",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    response = client.post(
        f"/api/v1/events/{event.id}/book",
        json={"ticket_count": 2},
        headers=get_auth_headers(user)
    )

    assert response.status_code == 201

    data = response.json()

    assert data["ticket_count"] == 2
    assert data["status"] == "CONFIRMED"
    assert float(data["price_at_booking"]) == 499.00
    assert data["event_id"] == event.id
    assert data["user_id"] == user.id

    db_session.refresh(event)
    assert event.available_seats == 98

def test_booking_requires_authentication(client, db_session):
    event = create_event(
        db_session,
        "BOOK002",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    response = client.post(
        f"/api/v1/events/{event.id}/book",
        json={"ticket_count": 2}
    )

    assert response.status_code == 401

def test_booking_fails_when_insufficient_seats(client, db_session):
    user = create_user(db_session, role="user")
    event = create_event(
        db_session,
        "BOOK003",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    event.available_seats = 1
    db_session.commit()

    response = client.post(
        f"/api/v1/events/{event.id}/book",
        json={"ticket_count": 2},
        headers=get_auth_headers(user)
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Not enough seats available"

def test_booking_fails_for_past_event(client, db_session):
    user = create_user(db_session, role="user")
    event = create_event(
        db_session,
        "BOOK004",
        datetime.now(timezone.utc) - timedelta(days=1)
    )

    response = client.post(
        f"/api/v1/events/{event.id}/book",
        json={"ticket_count": 1},
        headers=get_auth_headers(user)
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Cannot book a past event"

def test_booking_fails_for_nonexistent_event(client, db_session):
    user = create_user(db_session, role="user")

    response = client.post(
        "/api/v1/events/99999/book",
        json={"ticket_count": 1},
        headers=get_auth_headers(user)
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"

@pytest.mark.parametrize("ticket_count", [0, -1])
def test_booking_rejects_invalid_ticket_count(client, db_session, ticket_count):
    user = create_user(db_session, role="user")
    event = create_event(
        db_session,
        "BOOK005",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    response = client.post(
        f"/api/v1/events/{event.id}/book",
        json={"ticket_count": ticket_count},
        headers=get_auth_headers(user)
    )

    assert response.status_code == 422

def test_booking_preserves_price_at_booking_time(client, db_session):
    user = create_user(db_session, role="user")
    event = create_event(
        db_session,
        "BOOK006",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    response = client.post(
        f"/api/v1/events/{event.id}/book",
        json={"ticket_count": 2},
        headers=get_auth_headers(user)
    )

    assert response.status_code == 201

    booking_id = response.json()["id"]

    event.ticket_price = 799.00
    db_session.commit()

    booking = db_session.query(Booking).filter(
        Booking.id == booking_id
    ).first()

    assert float(booking.price_at_booking) == 499.00

def test_user_can_view_own_bookings(client, db_session):
    user = create_user(db_session, role="user")

    event = create_event(
        db_session,
        "MYBOOK001",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        ticket_count=2,
        price_at_booking=499.00,
        status="CONFIRMED"
    )

    db_session.add(booking)
    db_session.commit()

    response = client.get(
        "/api/v1/bookings/me",
        headers=get_auth_headers(user)
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 1
    assert data[0]["event_id"] == event.id
    assert data[0]["ticket_count"] == 2
    assert data[0]["status"] == "CONFIRMED"
    assert float(data[0]["price_at_booking"]) == 499.00

def test_my_bookings_requires_authentication(client):
    response = client.get("/api/v1/bookings/me")

    assert response.status_code == 401

def test_user_cannot_view_another_users_bookings(client, db_session):
    user1 = create_user(db_session, role="user")
    user2 = User(
        full_name="Another User",
        email="another@example.com",
        password_hash="dummy_hash",
        role="user"
    )
    db_session.add(user2)
    db_session.commit()
    db_session.refresh(user2)

    event = create_event(
        db_session,
        "MYBOOK002",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    booking = Booking(
        user_id=user2.id,
        event_id=event.id,
        ticket_count=2,
        price_at_booking=499.00,
        status="CONFIRMED"
    )
    db_session.add(booking)
    db_session.commit()

    response = client.get(
        "/api/v1/bookings/me",
        headers=get_auth_headers(user1)
    )

    assert response.status_code == 200
    assert response.json() == []


def test_user_can_view_multiple_bookings(client, db_session):
    user = create_user(db_session, role="user")

    event1 = create_event(
        db_session,
        "MYBOOK003",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    event2 = create_event(
        db_session,
        "MYBOOK004",
        datetime.now(timezone.utc) + timedelta(days=15)
    )

    booking1 = Booking(
        user_id=user.id,
        event_id=event1.id,
        ticket_count=2,
        price_at_booking=499.00,
        status="CONFIRMED"
    )

    booking2 = Booking(
        user_id=user.id,
        event_id=event2.id,
        ticket_count=3,
        price_at_booking=799.00,
        status="CONFIRMED"
    )

    db_session.add_all([booking1, booking2])
    db_session.commit()

    response = client.get(
        "/api/v1/bookings/me",
        headers=get_auth_headers(user)
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 2
    assert {item["event_id"] for item in data} == {
        event1.id,
        event2.id
    }

def test_user_can_cancel_own_booking(client, db_session):
    user = create_user(db_session, role="user")

    event = create_event(
        db_session,
        "CANCEL001",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    event.available_seats = 98
    db_session.commit()

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        ticket_count=2,
        price_at_booking=499.00,
        status="CONFIRMED"
    )

    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)

    response = client.post(
        f"/api/v1/bookings/{booking.id}/cancel",
        headers=get_auth_headers(user)
    )

    assert response.status_code == 200
    assert response.json()["status"] == "CANCELLED"

    db_session.refresh(event)
    assert event.available_seats == 100

def test_cancellation_requires_authentication(client, db_session):
    user = create_user(db_session, role="user")

    event = create_event(
        db_session,
        "CANCEL002",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        ticket_count=1,
        price_at_booking=499.00,
        status="CONFIRMED"
    )

    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)

    response = client.post(
        f"/api/v1/bookings/{booking.id}/cancel"
    )

    assert response.status_code == 401

def test_user_cannot_cancel_another_users_booking(client, db_session):
    user1 = create_user(db_session, role="user")

    user2 = User(
        full_name="Another User",
        email="another_cancel@example.com",
        password_hash="dummy_hash",
        role="user"
    )
    db_session.add(user2)
    db_session.commit()
    db_session.refresh(user2)

    event = create_event(
        db_session,
        "CANCEL003",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    booking = Booking(
        user_id=user2.id,
        event_id=event.id,
        ticket_count=2,
        price_at_booking=499.00,
        status="CONFIRMED"
    )

    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)

    response = client.post(
        f"/api/v1/bookings/{booking.id}/cancel",
        headers=get_auth_headers(user1)
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "You can only cancel your own bookings"

def test_cannot_cancel_booking_after_event_starts(client, db_session):
    user = create_user(db_session, role="user")

    event = create_event(
        db_session,
        "CANCEL004",
        datetime.now(timezone.utc) - timedelta(days=1)
    )

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        ticket_count=2,
        price_at_booking=499.00,
        status="CONFIRMED"
    )

    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)

    response = client.post(
        f"/api/v1/bookings/{booking.id}/cancel",
        headers=get_auth_headers(user)
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Cannot cancel booking after event starts"

def test_cannot_cancel_booking_twice(client, db_session):
    user = create_user(db_session, role="user")

    event = create_event(
        db_session,
        "CANCEL005",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        ticket_count=2,
        price_at_booking=499.00,
        status="CANCELLED"
    )

    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)

    response = client.post(
        f"/api/v1/bookings/{booking.id}/cancel",
        headers=get_auth_headers(user)
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Booking is already cancelled"


def test_cannot_cancel_nonexistent_booking(client, db_session):
    user = create_user(db_session, role="user")

    response = client.post(
        "/api/v1/bookings/99999/cancel",
        headers=get_auth_headers(user)
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Booking not found"


def test_cancelled_booking_does_not_restore_seats_twice(client, db_session):
    user = create_user(db_session, role="user")

    event = create_event(
        db_session,
        "CANCEL007",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    event.available_seats = 98

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        ticket_count=2,
        price_at_booking=499.00,
        status="CONFIRMED"
    )

    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)

    first_response = client.post(
        f"/api/v1/bookings/{booking.id}/cancel",
        headers=get_auth_headers(user)
    )

    second_response = client.post(
        f"/api/v1/bookings/{booking.id}/cancel",
        headers=get_auth_headers(user)
    )

    assert first_response.status_code == 200
    assert second_response.status_code == 400

    db_session.refresh(event)
    assert event.available_seats == 100

def test_cancelled_booking_remains_in_booking_history(client, db_session):
    user = create_user(db_session, role="user")

    event = create_event(
        db_session,
        "CANCEL008",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        ticket_count=2,
        price_at_booking=499.00,
        status="CANCELLED"
    )

    db_session.add(booking)
    db_session.commit()

    response = client.get(
        "/api/v1/bookings/me",
        headers=get_auth_headers(user)
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["status"] == "CANCELLED"

def test_cancelled_seats_can_be_booked_again(client, db_session):
    user1 = create_user(db_session, role="user")

    user2 = User(
        full_name="Second User",
        email="second_booking@example.com",
        password_hash="dummy_hash",
        role="user"
    )
    db_session.add(user2)
    db_session.commit()
    db_session.refresh(user2)

    event = create_event(
        db_session,
        "CANCEL009",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    event.available_seats = 98

    booking = Booking(
        user_id=user1.id,
        event_id=event.id,
        ticket_count=2,
        price_at_booking=499.00,
        status="CONFIRMED"
    )
    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)

    cancel_response = client.post(
        f"/api/v1/bookings/{booking.id}/cancel",
        headers=get_auth_headers(user1)
    )

    assert cancel_response.status_code == 200

    book_response = client.post(
        f"/api/v1/events/{event.id}/book",
        json={"ticket_count": 2},
        headers=get_auth_headers(user2)
    )

    assert book_response.status_code == 201

    db_session.refresh(event)
    assert event.available_seats == 98


def test_cancellation_updates_booking_only_once(client, db_session):
    user = create_user(db_session, role="user")

    event = create_event(
        db_session,
        "CANCEL010",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    event.available_seats = 98

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        ticket_count=2,
        price_at_booking=499.00,
        status="CONFIRMED"
    )

    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)

    response1 = client.post(
        f"/api/v1/bookings/{booking.id}/cancel",
        headers=get_auth_headers(user)
    )

    response2 = client.post(
        f"/api/v1/bookings/{booking.id}/cancel",
        headers=get_auth_headers(user)
    )

    assert response1.status_code == 200
    assert response2.status_code == 400

    db_session.refresh(booking)
    db_session.refresh(event)

    assert booking.status == "CANCELLED"
    assert event.available_seats == 100

def test_booking_rejects_fractional_ticket_count(client, db_session):
    user = create_user(db_session, role="user")

    event = create_event(
        db_session,
        "FRACTION001",
        datetime.now(timezone.utc) + timedelta(days=10)
    )

    response = client.post(
        f"/api/v1/events/{event.id}/book",
        json={"ticket_count": 1.5},
        headers=get_auth_headers(user)
    )

    assert response.status_code == 422




























