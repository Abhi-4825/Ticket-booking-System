from fastapi import FastAPI, APIRouter
from app.routers.auth import router as auth_router
from app.routers.events import router as events_router
from app.routers.bookings import router as bookings_router


app = FastAPI(
    title="Event Ticket Booking System",
    description="REST API for Event Ticket Booking",
    version="1.0.0"
)


router = APIRouter(prefix="/api/v1")



@router.get("/health")
def health_check():
    return {"status": "ok"}


app.include_router(router)
app.include_router(auth_router, prefix="/api/v1")
app.include_router(events_router, prefix="/api/v1")
app.include_router(bookings_router, prefix="/api/v1")
