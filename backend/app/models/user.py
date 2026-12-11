from sqlalchemy import Column,DateTime,Integer,String
from app.db.base import base
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship


class User(base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    full_name = Column(String(100), nullable=False)

    email = Column(String(255), unique=True, index=True, nullable=False)

    password_hash = Column(String(255), nullable=False)

    role = Column(String(20), nullable=False, default="user")
    bookings=relationship("Booking",back_populates="user")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
   
