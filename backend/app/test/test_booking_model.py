
from app.models.booking import Booking


def test_booking_table_name():
    assert Booking.__tablename__ == "bookings"


def test_booking_has_required_columns():
    columns = Booking.__table__.columns

    expected_columns = {
        "id",
        "user_id",
        "event_id",
        "ticket_count",
        "price_at_booking",
        "booking_time",
        "status"
    }

    assert expected_columns.issubset(set(columns.keys()))


def test_booking_has_user_and_event_foreign_keys():
    columns = Booking.__table__.columns

    assert len(columns["user_id"].foreign_keys) == 1
    assert len(columns["event_id"].foreign_keys) == 1


def test_booking_required_fields_are_not_nullable():
    columns = Booking.__table__.columns

    required_fields = [
        "user_id",
        "event_id",
        "ticket_count",
        "price_at_booking",
        "booking_time",
        "status"
    ]

    for field in required_fields:
        assert columns[field].nullable is False
