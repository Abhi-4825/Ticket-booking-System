
import os
from pathlib import Path

import pytest
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import sessionmaker

from app.db.base import base
from app.models.user import User
from app.models.event import Event
from app.models.booking import Booking



load_dotenv()

# Build the test database URL using environment variables
test_db_url = URL.create(
      drivername=os.getenv("DRIVERNAME"),
      username=os.getenv("DB_USERNAME"),
      password=os.getenv("DB_PASSWORD"),
      host=os.getenv("DB_HOST"),
      port=int(os.getenv("DB_PORT")),
      database=os.getenv("TEST_DB_NAME")
)

engine = create_engine(test_db_url)

TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
    join_transaction_mode="create_savepoint"
)


@pytest.fixture(scope="session", autouse=True)
def create_test_tables():
    base.metadata.create_all(bind=engine)
    yield
    base.metadata.drop_all(bind=engine)


@pytest.fixture
def db_session():
    connection = engine.connect()
    transaction = connection.begin()

    session = TestingSessionLocal(bind=connection)

    yield session

    session.close()
    transaction.rollback()
    connection.close()
