from app.models.user import User


def test_user_table_name():
    assert User.__tablename__ == "users"


def test_user_has_required_columns():
    columns = User.__table__.columns

    expected_columns = {
        "id",
        "full_name",
        "email",
        "password_hash",
        "role",
        "created_at"
    }

    assert expected_columns.issubset(set(columns.keys()))


def test_user_email_is_unique():
    email_column = User.__table__.columns["email"]

    assert email_column.unique is True
    assert email_column.nullable is False


def test_user_role_defaults_to_user():
    role_column = User.__table__.columns["role"]

    assert role_column.default.arg == "user"