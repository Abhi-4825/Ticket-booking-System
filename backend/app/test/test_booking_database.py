
import pytest
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from sqlalchemy.exc import IntegrityError

from app.models.user import User
from app.models.event import Event
from app.models.booking import Booking


def create_user():
    return User(
        full_name="Test User",
        email="booking_test@example.com",
        password_hash="hashed_password",
        role="user"
    )


def create_event():
    return Event(
        event_code="BOOKING_EVT001",
        name="Python Conference",
        venue="Delhi",
        category="Technology",
        event_date=datetime.now(timezone.utc) + timedelta(days=30),
        ticket_price=Decimal("500.00"),
        total_seats=100,
        available_seats=100
    )


def test_create_booking_in_database(db_session):
    user = create_user()
    event = create_event()

    db_session.add_all([user, event])
    db_session.flush()

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        ticket_count=2,
        price_at_booking=Decimal("500.00"),
        status="CONFIRMED"
    )

    db_session.add(booking)
    db_session.commit()

    saved_booking = db_session.query(Booking).first()

    assert saved_booking is not None
    assert saved_booking.user_id == user.id
    assert saved_booking.event_id == event.id
    assert saved_booking.ticket_count == 2


def test_booking_requires_existing_user(db_session):
    event = create_event()
    db_session.add(event)
    db_session.flush()

    booking = Booking(
        user_id=99999,
        event_id=event.id,
        ticket_count=1,
        price_at_booking=Decimal("500.00")
    )

    db_session.add(booking)

    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()


def test_booking_requires_existing_event(db_session):
    user = create_user()
    db_session.add(user)
    db_session.flush()

    booking = Booking(
        user_id=user.id,
        event_id=99999,
        ticket_count=1,
        price_at_booking=Decimal("500.00")
    )

    db_session.add(booking)

    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()


def test_booking_ticket_count_must_be_positive(db_session):
    user = create_user()
    event = create_event()

    db_session.add_all([user, event])
    db_session.flush()

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        ticket_count=0,
        price_at_booking=Decimal("500.00")
    )

    db_session.add(booking)

    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()
