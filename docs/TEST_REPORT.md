# Test Report — Event Ticket Booking System (Verve)

**Date:** December 12, 2026  
**Project Root:** `D:\ticket booking`

---

## 1. Overview

This report documents the actual automated test execution and build verification results for the **Event Ticket Booking System (Verve)** across its FastAPI backend and React + TypeScript + Vite frontend.

- **Backend tests:** Executed using `pytest` against a dedicated PostgreSQL test database (`TEST_DB_NAME` configured in `backend/.env`), with per-test transaction rollbacks managed in [conftest.py](file:///d:/ticket%20booking/backend/app/test/conftest.py).
- **Frontend verification:** Executed using TypeScript type-checking (`tsc -b`) and Vite production bundling (`vite build`), plus API proxy verification against the running FastAPI server. Automated frontend unit/E2E test suites (e.g., Vitest or Playwright) are not configured in `frontend/package.json`.

---

## 2. Backend Test Execution

### Command

Run from `backend\` in Windows PowerShell (using `python -m pytest` so `backend\` is on `sys.path`):

```powershell
cd backend
.\venv\Scripts\python.exe -m pytest -q
```

### Results Summary

- **Total tests collected:** 91
- **Passed:** 91
- **Failed:** 0
- **Skipped:** 0
- **Warnings:** 1 (`StarletteDeprecationWarning` from `fastapi/testclient.py` regarding `httpx` / `httpx2`)
- **Duration:** 7.75s

### Test Suite Breakdown

| Test File | Tests | Scope Covered |
| --- | ---: | --- |
| `app/test/test_events.py` | 51 | Upcoming event listing, search/filtering (`name`, `venue`, `category`, `event_date`, `min_price`, `max_price`), admin event CRUD, seat expansion, atomic ticket booking, `GET /bookings/me`, and booking cancellation |
| `app/test/test_auth.py` | 10 | User registration, duplicate email `409` handling, login JWT issuance, invalid credentials `401`, and `GET /auth/me` |
| `app/test/test_authorization.py` | 3 | Role-based access control (`403` for non-admin users on admin routes, `401` when unauthenticated) |
| `app/test/test_booking_database.py` | 4 | Database-level booking persistence and check constraints (`ticket_count >= 1`, `price_at_booking >= 0`, valid `status`) |
| `app/test/test_booking_model.py` | 4 | SQLAlchemy `Booking` model defaults and attributes |
| `app/test/test_event_database.py` | 4 | Database-level event constraints (`event_code` uniqueness, seat bounds, non-negative price) |
| `app/test/test_event_model.py` | 4 | SQLAlchemy `Event` model attributes and constraints |
| `app/test/test_user_database.py` | 2 | Database-level user email uniqueness and constraints |
| `app/test/test_user_model.py` | 4 | SQLAlchemy `User` model defaults (`role="user"`) and fields |
| `app/test/test_model_relationships.py` | 2 | ORM relationships (`User.bookings`, `Event.bookings`) |
| `app/test/test_db.py` | 2 | PostgreSQL connection and session lifecycle |
| `app/test/test_main.py` | 1 | `GET /api/v1/health` health check endpoint |

---

## 3. Business Rules Verified by Backend Tests

The backend test suite verifies the following implemented business rules:

1. **Unique Event Codes:** Creating or updating an event with an existing `event_code` returns `409 Conflict`.
2. **Role-Based Authorization:** Admin endpoints (`POST /api/v1/events`, `PUT /api/v1/events/{id}`, `DELETE /api/v1/events/{id}`, `POST /api/v1/events/{id}/seats`) reject unauthenticated requests with `401 Unauthorized` and non-admin users with `403 Forbidden`.
3. **Ticket Quantity & Input Validation:** Fractional, zero, or negative ticket counts are rejected with `422 Unprocessable Content`.
4. **Atomic Seat Reservation:** `POST /api/v1/events/{id}/book` atomically decrements `available_seats` only when `available_seats >= ticket_count`, returning `400 Bad Request` (`"Not enough seats available"`) otherwise.
5. **Past Event Booking Prevention:** Booking an event with `event_date <= now()` is rejected with `400 Bad Request` (`"Cannot book a past event"`).
6. **Booking Price Snapshot:** Each `Booking` stores `price_at_booking` from `event.ticket_price` at booking time.
7. **Cancellation Ownership & Timing:** Only the booking owner can cancel (`403 Forbidden` otherwise), and cancellation is blocked once the event starts (`400 Bad Request`).
8. **Atomic Cancellation & Single Seat Restoration:** Cancelling a `CONFIRMED` booking atomically transitions `status` to `CANCELLED` and restores `available_seats` once; repeated cancellation returns `400 Bad Request` (`"Booking is already cancelled"`).
9. **Deletion Protection:** Events with existing bookings cannot be deleted (`409 Conflict`).

---

## 4. Frontend Build & Integration Verification

### Command

Run from `frontend\` in Windows PowerShell:

```powershell
cd frontend
npm run build
```

### Results Summary

- **TypeScript check (`tsc -b`):** Passed with 0 errors.
- **Vite production build (`vite build`):** Passed in 9.84s (`64 modules transformed`, outputting `dist/index.html`, `dist/assets/index-U65P0WIC.css`, and `dist/assets/index-DE-QZQGw.js`).
- **Vite Dev Proxy & Live API Verification:**
  - Verified `/login`, `/register`, `/events`, `/events/:eventId`, `/booking-confirmation/:bookingId`, `/my-bookings`, `/admin`, `/admin/events`, `/admin/events/new`, and `/admin/events/:eventId/edit` return `200` from the Vite server.
  - Verified `/api` proxy forwards `GET /api/v1/health`, `POST /api/v1/auth/login`, `POST /api/v1/auth/register`, `GET /api/v1/auth/me`, `GET /api/v1/events`, `POST /api/v1/events`, `PUT /api/v1/events/{id}`, `DELETE /api/v1/events/{id}`, `GET /api/v1/bookings/me`, `POST /api/v1/events/{id}/book`, and `POST /api/v1/bookings/{id}/cancel` to FastAPI on `http://127.0.0.1:8000`.

---

## 5. Limitations & Notes

- **Frontend automated test suite:** No unit or end-to-end test framework (such as Vitest or Playwright) is currently installed in `frontend/`. Frontend verification relies on strict TypeScript compilation (`tsc -b`), Vite production builds, and live API/proxy checks.
- **Note on `pytest` invocation on Windows:** Running `.\venv\Scripts\pytest.exe` directly without `python -m pytest` fails collection with `ModuleNotFoundError: No module named 'app'` because `backend\` is not added to `sys.path`. Always run `.\venv\Scripts\python.exe -m pytest`.
