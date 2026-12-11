
import pytest
from sqlalchemy.exc import IntegrityError

from app.models.user import User


def test_create_user_in_database(db_session):
    user = User(
        full_name="Test User",
        email="test@example.com",
        password_hash="hashed_password",
        role="user"
    )

    db_session.add(user)
    db_session.commit()

    saved_user = db_session.query(User).filter_by(
        email="test@example.com"
    ).first()

    assert saved_user is not None
    assert saved_user.full_name == "Test User"
    assert saved_user.email == "test@example.com"


def test_duplicate_email_is_not_allowed(db_session):
    user1 = User(
        full_name="User One",
        email="duplicate@example.com",
        password_hash="hashed_password",
        role="user"
    )

    user2 = User(
        full_name="User Two",
        email="duplicate@example.com",
        password_hash="hashed_password",
        role="user"
    )

    db_session.add(user1)
    db_session.commit()

    db_session.add(user2)

    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()
