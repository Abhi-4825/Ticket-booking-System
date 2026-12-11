
import pytest
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from sqlalchemy.exc import IntegrityError

from app.models.event import Event


def create_event(event_code="EVT001", **overrides):
    event_data = {
        "event_code": event_code,
        "name": "Tech Conference",
        "venue": "New Delhi",
        "category": "Technology",
        "event_date": datetime.now(timezone.utc) + timedelta(days=30),
        "ticket_price": Decimal("499.00"),
        "total_seats": 100,
        "available_seats": 100
    }
    event_data.update(overrides)
    return Event(**event_data)


def test_create_event_in_database(db_session):
    event = create_event()

    db_session.add(event)
    db_session.commit()

    saved_event = db_session.query(Event).filter_by(
        event_code="EVT001"
    ).first()

    assert saved_event is not None
    assert saved_event.name == "Tech Conference"
    assert saved_event.total_seats == 100


def test_duplicate_event_code_is_not_allowed(db_session):
    event1 = create_event()
    event2 = create_event(name="Another Conference")

    db_session.add(event1)
    db_session.commit()

    db_session.add(event2)

    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()


def test_negative_ticket_price_is_not_allowed(db_session):
    event = create_event(
        ticket_price=Decimal("-100.00")
    )

    db_session.add(event)

    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()


def test_available_seats_cannot_exceed_total_seats(db_session):
    event = create_event(
        available_seats=150
    )

    db_session.add(event)

    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()
