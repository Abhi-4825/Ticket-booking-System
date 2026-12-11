from fastapi import FastAPI, APIRouter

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