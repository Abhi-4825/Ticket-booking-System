
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.db.database import get_db
from app.models.event import Event
from app.schemas.event import EventCreate, EventResponse
from app.core.dependencies import get_current_admin
from datetime import datetime, timezone,timedelta
from app.models.booking import Booking
from app.schemas.seat import AddSeatsRequest
from app.schemas.booking import BookingResponse,BookingCreate

from app.core.dependencies import get_current_user


router = APIRouter(prefix="/events", tags=["Events"])


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED
)
def create_event(
    event_data: EventCreate,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):
    existing_event = db.query(Event).filter(
        Event.event_code == event_data.event_code
    ).first()

    if existing_event:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Event code already exists"
        )

    new_event = Event(**event_data.model_dump())

    try:
        db.add(new_event)
        db.commit()
        db.refresh(new_event)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Event code already exists"
        )

    return new_event




@router.get("", response_model=list[EventResponse])
def list_upcoming_events(
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    event_date: datetime | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    db: Session = Depends(get_db)
):
    current_time = datetime.now(timezone.utc)

    query = db.query(Event).filter(
        Event.event_date > current_time
    )

    if name:
        query = query.filter(Event.name.ilike(f"%{name}%"))

    if venue:
        query = query.filter(Event.venue.ilike(f"%{venue}%"))

    if category:
        query = query.filter(Event.category.ilike(f"%{category}%"))

    if event_date:
        query = query.filter(
            Event.event_date >= event_date.replace(
                hour=0, minute=0, second=0, microsecond=0
            ),
            Event.event_date < event_date.replace(
                hour=0, minute=0, second=0, microsecond=0
            ) + timedelta(days=1)
        )

    if min_price is not None:
        query = query.filter(Event.ticket_price >= min_price)

    if max_price is not None:
        query = query.filter(Event.ticket_price <= max_price)

    return query.order_by(Event.event_date.asc()).all()


@router.put(
    "/{event_id}",
    response_model=EventResponse,
    status_code=status.HTTP_200_OK
)
def update_event(
    event_id: int,
    event_data: EventCreate,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):
    event = db.query(Event).filter(Event.id == event_id).first()

    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    existing_event = db.query(Event).filter(
        Event.event_code == event_data.event_code,
        Event.id != event_id
    ).first()

    if existing_event:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Event code already exists"
        )

    for field, value in event_data.model_dump().items():
        setattr(event, field, value)

    try:
        db.commit()
        db.refresh(event)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Event code already exists"
        )

    return event


@router.delete(
    "/{event_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):
    event = db.query(Event).filter(Event.id == event_id).first()

    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    existing_booking = db.query(Booking).filter(
        Booking.event_id == event_id,
        Booking.status == "CONFIRMED"
    ).first()

    if existing_booking:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete an event with active bookings"
        )

    # Remove cancelled bookings before deleting the event.
    db.query(Booking).filter(
        Booking.event_id == event_id,
        Booking.status == "CANCELLED"
    ).delete(synchronize_session=False)

    db.delete(event)
    db.commit()

    return None

@router.post("/{event_id}/seats", response_model=EventResponse)
def add_event_seats(
    event_id: int,
    seat_data: AddSeatsRequest,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):
    event = db.query(Event).filter(Event.id == event_id).first()

    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    event.total_seats += seat_data.seats
    event.available_seats += seat_data.seats

    db.commit()
    db.refresh(event)

    return event

@router.post(
    "/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED
)
def book_event(
    event_id: int,
    booking_data: BookingCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    event = db.query(Event).filter(Event.id == event_id).first()

    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    if event.event_date <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot book a past event"
        )

    updated_rows = db.query(Event).filter(
        Event.id == event_id,
        Event.available_seats >= booking_data.ticket_count
    ).update(
        {
            Event.available_seats:
                Event.available_seats - booking_data.ticket_count
        },
        synchronize_session=False
    )

    if updated_rows == 0:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Not enough seats available"
        )

    booking = Booking(
        user_id=current_user.id,
        event_id=event.id,
        ticket_count=booking_data.ticket_count,
        price_at_booking=event.ticket_price,
        status="CONFIRMED"
    )

    db.add(booking)

    try:
        db.commit()
        db.refresh(booking)
    except Exception:
        db.rollback()
        raise

    return booking

