
from app.models.event import Event


def test_event_table_name():
    assert Event.__tablename__ == "events"


def test_event_has_required_columns():
    columns = Event.__table__.columns

    expected_columns = {
        "id",
        "event_code",
        "name",
        "venue",
        "category",
        "event_date",
        "ticket_price",
        "total_seats",
        "available_seats",
        "created_at"
    }

    assert expected_columns.issubset(set(columns.keys()))


def test_event_code_is_unique():
    event_code_column = Event.__table__.columns["event_code"]

    assert event_code_column.unique is True
    assert event_code_column.nullable is False


def test_event_required_fields_are_not_nullable():
    columns = Event.__table__.columns

    required_fields = [
        "name",
        "venue",
        "category",
        "event_date",
        "ticket_price",
        "total_seats",
        "available_seats"
    ]

    for field in required_fields:
        assert columns[field].nullable is False
