from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, Field, ConfigDict


class BookingCreate(BaseModel):
    ticket_count: int = Field(ge=1)


class BookingResponse(BaseModel):
    id: int
    user_id: int
    event_id: int
    ticket_count: int
    price_at_booking: Decimal
    booking_time: datetime
    status: str

    model_config = ConfigDict(from_attributes=True)