
from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Numeric,
    ForeignKey,
    CheckConstraint
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.base import base


class Booking(base):
    __tablename__ = "bookings"

    __table_args__ = (
        CheckConstraint(
            "ticket_count >= 1",
            name="check_ticket_count_positive"
        ),
        CheckConstraint(
            "price_at_booking >= 0",
            name="check_booking_price_non_negative"
        ),
        CheckConstraint(
            "status IN ('CONFIRMED', 'CANCELLED')",
            name="check_booking_status"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False
    )

    event_id = Column(
        Integer,
        ForeignKey("events.id", ondelete="RESTRICT"),
        nullable=False
    )

    ticket_count = Column(Integer, nullable=False)

    price_at_booking = Column(Numeric(10, 2), nullable=False)

    user = relationship("User", back_populates="bookings")

    event = relationship("Event", back_populates="bookings")

    booking_time = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )

    status = Column(
        String(20),
        nullable=False,
        default="CONFIRMED",
        server_default="CONFIRMED"
    )
