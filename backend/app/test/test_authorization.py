
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_admin
from app.core.security import create_access_token
from app.db.database import get_db
from app.models.user import User


def create_test_app(db_session):
    test_app = FastAPI()

    def override_get_db():
        yield db_session

    test_app.dependency_overrides[get_db] = override_get_db

    @test_app.get("/admin-check")
    def admin_check(current_admin: User = Depends(get_current_admin)):
        return {"message": "Welcome admin"}

    return test_app


def create_user(db_session, role):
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


def test_admin_can_access_admin_endpoint(db_session):
    user = create_user(db_session, "admin")
    token = create_access_token({"sub": str(user.id)})

    test_app = create_test_app(db_session)

    with TestClient(test_app) as client:
        response = client.get(
            "/admin-check",
            headers={"Authorization": f"Bearer {token}"}
        )

    assert response.status_code == 200
    assert response.json()["message"] == "Welcome admin"


def test_regular_user_cannot_access_admin_endpoint(db_session):
    user = create_user(db_session, "user")
    token = create_access_token({"sub": str(user.id)})

    test_app = create_test_app(db_session)

    with TestClient(test_app) as client:
        response = client.get(
            "/admin-check",
            headers={"Authorization": f"Bearer {token}"}
        )

    assert response.status_code == 403


def test_unauthenticated_user_cannot_access_admin_endpoint(db_session):
    test_app = create_test_app(db_session)

    with TestClient(test_app) as client:
        response = client.get("/admin-check")

    assert response.status_code == 401
