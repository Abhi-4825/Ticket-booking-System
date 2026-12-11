
from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Numeric,
    CheckConstraint
)
from sqlalchemy.sql import func

from app.db.base import base
from sqlalchemy.orm import relationship


class Event(base):
    __tablename__ = "events"

    __table_args__ = (
        CheckConstraint(
            "ticket_price >= 0",
            name="check_ticket_price_non_negative"
        ),
        CheckConstraint(
            "total_seats >= 1",
            name="check_total_seats_positive"
        ),
        CheckConstraint(
            "available_seats >= 0 AND available_seats <= total_seats",
            name="check_available_seats"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    event_code = Column(
        String(50),
        unique=True,
        nullable=False,
        index=True
    )

    name = Column(String(150), nullable=False)

    venue = Column(String(200), nullable=False)

    category = Column(String(100), nullable=False)

    event_date = Column(DateTime(timezone=True), nullable=False)

    ticket_price = Column(Numeric(10, 2), nullable=False)

    total_seats = Column(Integer, nullable=False)

    available_seats = Column(Integer, nullable=False)

    bookings = relationship("Booking", back_populates="event")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
    
