

from fastapi import APIRouter, Depends,HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.booking import Booking
from app.schemas.booking import BookingResponse
from datetime import datetime, timezone
from app.models.event import Event

router = APIRouter(prefix="/bookings", tags=["Bookings"])


@router.get("/me", response_model=list[BookingResponse])
def get_my_bookings(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    bookings = (
        db.query(Booking)
        .filter(Booking.user_id == current_user.id)
        .order_by(Booking.booking_time.desc())
        .all()
    )

    return bookings


@router.post("/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    booking = db.query(Booking).filter(
        Booking.id == booking_id
    ).first()

    if not booking:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found"
        )

    if booking.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only cancel your own bookings"
        )

    event = db.query(Event).filter(
        Event.id == booking.event_id
    ).first()

    if event.event_date <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot cancel booking after event starts"
        )

    updated_rows = db.query(Booking).filter(
        Booking.id == booking_id,
        Booking.user_id == current_user.id,
        Booking.status == "CONFIRMED"
    ).update(
        {"status": "CANCELLED"},
        synchronize_session=False
    )

    if updated_rows == 0:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Booking is already cancelled"
        )

    db.query(Event).filter(
        Event.id == booking.event_id
    ).update(
        {
            Event.available_seats:
                Event.available_seats + booking.ticket_count
        },
        synchronize_session=False
    )

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise

    db.refresh(booking)
    return booking

