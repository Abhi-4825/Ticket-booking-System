from pydantic import BaseModel, Field


class AddSeatsRequest(BaseModel):
    seats: int = Field(gt=0)