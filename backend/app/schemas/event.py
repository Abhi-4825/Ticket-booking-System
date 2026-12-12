
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field, ConfigDict, model_validator


class EventCreate(BaseModel):
    event_code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=150)
    venue: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=100)
    event_date: datetime
    ticket_price: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    total_seats: int = Field(ge=1)
    available_seats: int = Field(ge=0)

    model_config = ConfigDict(extra="forbid")
    
    @model_validator(mode="after")
    def validate_available_seats(self):
     if self.available_seats > self.total_seats:
        raise ValueError("Available seats cannot exceed total seats")
     return self


class EventResponse(BaseModel):
    id: int
    event_code: str
    name: str
    venue: str
    category: str
    event_date: datetime
    ticket_price: Decimal
    total_seats: int
    available_seats: int

    model_config = ConfigDict(from_attributes=True)
