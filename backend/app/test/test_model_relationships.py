
from app.models.user import User
from app.models.event import Event
from app.models.booking import Booking


def test_user_booking_relationship():
    assert User.bookings.property.back_populates == "user"
    assert Booking.user.property.back_populates == "bookings"


def test_event_booking_relationship():
    assert Event.bookings.property.back_populates == "event"
    assert Booking.event.property.back_populates == "bookings"
