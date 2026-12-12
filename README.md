# Verve — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built for the Incubyte TDD Kata using **FastAPI**, **PostgreSQL**, **SQLAlchemy**, **React**, **TypeScript**, and **Tailwind CSS**.

---

## Project Overview

**Verve** enables attendees to discover upcoming events, reserve tickets with real-time seat inventory protection, view booking confirmations, and manage or cancel their reservations. For event organizers (administrators), it provides a dedicated Admin Console to monitor upcoming inventory, create and update events, expand seat capacity, and remove unbooked listings.

### Problem It Solves
Ticket booking systems must prevent overselling under concurrent requests, preserve historical ticket pricing at the time of purchase, and enforce strict role-based boundaries between attendees and administrators. Verve addresses this with atomic SQL seat updates, database-level check constraints, JWT-based authentication, and a responsive web interface.

### Main Workflows
- **Attendee Workflow:** Register (`role="user"`) → Sign in → Browse/filter upcoming events → View event details & select quantity → Book tickets → View booking confirmation → Manage or cancel bookings in **My Bookings**.
- **Admin Workflow:** Sign in (`role="admin"`) → View **Admin Overview** (upcoming inventory & low-capacity alerts) → Create or edit events → Add seats or delete unbooked events in **Manage Events** → Switch to Attendee Storefront when needed.

---

## Key Features

### Attendee (User) Capabilities
- **Registration & Login:** Account creation (`POST /api/v1/auth/register`) and JWT authentication (`POST /api/v1/auth/login`) with Argon2 password hashing (`pwdlib`).
- **Explore Events:** Browse upcoming events with debounced backend search and filtering by name, venue, category, date, and min/max price.
- **Event Details & Booking:** Dynamic ticket quantity selector constrained by `available_seats`, atomic ticket booking, and immediate transition to a persistent Booking Confirmation receipt.
- **My Bookings & Cancellation:** Filter bookings by **All**, **Confirmed**, and **Cancelled**; cancel confirmed bookings before the event starts with automatic seat restoration.

### Administrator Capabilities
- **Admin Overview:** Displays real-time upcoming event count, total available seats, and low-capacity alerts (`available_seats <= 10`). *(Platform-wide revenue and admin-wide booking tables are honestly marked unavailable because the backend does not expose those endpoints.)*
- **Manage Events:** Search events by name or venue, expand seat capacity (`+ Add Seats`), navigate to edit an event, or delete events with no existing bookings.
- **Create & Edit Events:** Shared form supporting creation (`POST /api/v1/events`) and editing (`PUT /api/v1/events/{event_id}`) with full client and server validation.

---

## Technology Stack

| Layer | Technologies & Verified Versions |
| --- | --- |
| **Backend** | Python 3.13, FastAPI `0.167.0`, Uvicorn `0.56.0`, Pydantic `2.14.4` |
| **Database & ORM** | PostgreSQL, SQLAlchemy `2.1.10`, psycopg `3.3.10`, Alembic `1.20.1` |
| **Authentication** | PyJWT `2.15.1` (HS256 Bearer tokens), `pwdlib` `0.4.2` with `argon2-cffi` `25.1.0` |
| **Frontend** | React `19.0.0`, TypeScript `~5.7.2`, Vite `6.0.11`, React Router DOM `7.1.5` |
| **Styling & UI** | Tailwind CSS `3.4.17`, PostCSS `8.4.49`, Inter & Spline Sans Mono fonts, Material Symbols Outlined |
| **Testing** | `pytest` `9.2.0`, `httpx` `0.29.0` (FastAPI `TestClient`), `tsc -b` + `vite build` |

---

## Architecture

The React SPA communicates with the FastAPI REST API over `/api/v1`. In local development, Vite's dev server proxies `/api` requests to `http://127.0.0.1:8000` so frontend and API calls share the same origin without requiring backend CORS changes.

```mermaid
flowchart LR
    Browser["React + TypeScript SPA<br/>(Vite :5173)"] -->|"/api/v1/* (Vite Proxy)"| API["FastAPI REST API<br/>(Uvicorn :8000)"]
    API -->|"JWT Auth & RBAC<br/>(PyJWT + Argon2)"| Routers["Routers<br/>/auth, /events, /bookings"]
    Routers -->|"SQLAlchemy ORM"| DB[("PostgreSQL Database")]
```

---

## Project Structure

```text
D:\ticket booking\
├── backend/
│   ├── alembic.ini                 # Alembic migration configuration
│   ├── requirements.txt            # Python dependencies
│   ├── migrations/
│   │   ├── env.py                  # Alembic environment setup
│   │   └── versions/               # Database migration scripts
│   └── app/
│       ├── main.py                 # FastAPI app & /api/v1/health route
│       ├── core/
│       │   ├── dependencies.py     # OAuth2 Bearer & admin role guards
│       │   └── security.py         # Password hashing & JWT creation
│       ├── db/
│       │   ├── base.py             # SQLAlchemy declarative base
│       │   └── database.py         # Engine, SessionLocal, get_db
│       ├── models/                 # User, Event, Booking SQLAlchemy models
│       ├── routers/                # auth.py, events.py, bookings.py
│       ├── schemas/                # Pydantic request/response schemas
│       └── test/                   # pytest suite (91 tests) & conftest.py
├── frontend/
│   ├── index.html                  # HTML entry with Inter & Material Symbols
│   ├── package.json                # Node dependencies & scripts
│   ├── tailwind.config.js          # Verve/Stitch design tokens
│   ├── vite.config.ts              # Vite config with /api -> :8000 proxy
│   └── src/
│       ├── api/                    # client.ts, auth.ts, events.ts, bookings.ts
│       ├── components/             # AppShell, AdminShell, ProtectedRoute, modals, inputs
│       ├── context/                # AuthContext.tsx (JWT persistence & /auth/me)
│       ├── pages/                  # Login, Register, Explore, Details, Confirmation, MyBookings, Admin pages
│       └── types/                  # TypeScript API interfaces
├── docs/
│   └── TEST_REPORT.md              # Detailed backend & frontend verification report
├── screenshots/                    # Directory reserved for UI screenshots
└── README.md                       # Project documentation
```

---

## Environment Configuration

Actual `.env` files are excluded from Git by `.gitignore` to protect local database credentials and JWT secrets. Use the provided `.env.example` templates to configure your environment before starting the servers.

1. **Copy the backend environment template** from the project root in Windows PowerShell:
   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```

2. **Edit `backend/.env`** and replace the placeholder values with your local PostgreSQL credentials and a newly generated `JWT_SECRET_KEY`. You can generate a random secret in PowerShell using Python:
   ```powershell
   python -c "import secrets; print(secrets.token_hex(32))"
   ```

3. **Create the PostgreSQL databases** (`ticket_booking` and `ticket_booking_test` by default) if they do not already exist:
   ```powershell
   psql -U postgres -c "CREATE DATABASE ticket_booking;"
   psql -U postgres -c "CREATE DATABASE ticket_booking_test;"
   ```

4. **Frontend environment (optional):** The frontend defaults to `/api/v1` and routes requests through Vite's `/api` proxy (`http://127.0.0.1:8000`). Only copy `frontend/.env.example` if you need to point `VITE_API_BASE_URL` at a different backend origin:
   ```powershell
   Copy-Item frontend/.env.example frontend/.env
   ```

5. **Never commit actual `.env` files:** `.gitignore` ignores `.env`, `backend/.env`, and `.env.*`, while allowing `.env.example` templates to remain tracked.

---

## Backend Setup (Windows PowerShell)

1. **Navigate to `backend/` and create a virtual environment:**
   ```powershell
   cd backend
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   ```

2. **Install Python dependencies:**
   ```powershell
   pip install -r requirements.txt
   ```

3. **Create a `.env` file inside `backend/`** with the following variables:
   ```env
   DRIVERNAME=postgresql+psycopg
   DB_USERNAME=postgres
   DB_PASSWORD=your_postgres_password
   DB_HOST=127.0.0.1
   DB_PORT=5432
   DB_NAME=ticket_booking
   TEST_DB_NAME=ticket_booking_test
   JWT_SECRET_KEY=replace_with_a_strong_random_secret
   JWT_ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=30
   ```

4. **Create the PostgreSQL databases** (`ticket_booking` and `ticket_booking_test`) in PostgreSQL, then run Alembic migrations:
   ```powershell
   alembic upgrade head
   ```

5. **Start the FastAPI development server:**
   ```powershell
   uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```

6. **Access interactive API documentation:**
   - Swagger UI: `http://127.0.0.1:8000/docs`
   - ReDoc: `http://127.0.0.1:8000/redoc`

---

## Frontend Setup (Windows PowerShell)

1. **Prerequisites:** Node.js `v20+` (verified on `v22.18.0`) and npm `10+`.

2. **Navigate to `frontend/` and install dependencies:**
   ```powershell
   cd frontend
   npm install
   ```

3. **API Base URL Configuration:**
   - By default, `frontend/src/api/client.ts` uses `/api/v1`, and `frontend/vite.config.ts` proxies `/api` to `http://127.0.0.1:8000`.
   - To target a different backend URL, create `frontend/.env` with:
     ```env
     VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
     ```

4. **Start the Vite development server:**
   ```powershell
   npm run dev
   ```

5. **Access the application:**
   - Open `http://localhost:5173` in your browser (ensure the FastAPI backend is running on port `8000`).

---

## API Documentation

All routes are prefixed with `/api/v1`.

### Health
| Method | Route | Auth | Role | Purpose | Notes |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | — | Health check | Returns `{"status": "ok"}` |

### Authentication (`/api/v1/auth`)
| Method | Route | Auth | Role | Purpose | Request / Response / Errors |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | — | Register a new user (`role="user"`) | Body: `{ full_name, email, password (min 8) }`. Returns `201 UserResponse`; `409` if email exists. |
| `POST` | `/api/v1/auth/login` | Public | — | Authenticate & issue JWT | Body: `{ email, password }`. Returns `200 { access_token, token_type: "bearer" }`; `401` on invalid credentials. |
| `GET` | `/api/v1/auth/me` | Bearer JWT | Any | Fetch current user profile | Returns `200 UserResponse` (`id, full_name, email, role`); `401` if invalid/missing token. |

### Events (`/api/v1/events`)
| Method | Route | Auth | Role | Purpose | Request / Query / Errors |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/v1/events` | Public | — | List upcoming events (`event_date > now`) | Query params: `name`, `venue`, `category`, `event_date` (ISO datetime), `min_price`, `max_price`. Ordered by `event_date` asc. |
| `POST` | `/api/v1/events` | Bearer JWT | `admin` | Create a new event | Body (`EventCreate`, `extra="forbid"`): `event_code, name, venue, category, event_date, ticket_price, total_seats, available_seats`. `201` created; `409` duplicate `event_code`; `403` non-admin. |
| `PUT` | `/api/v1/events/{event_id}` | Bearer JWT | `admin` | Update an existing event | Body: `EventCreate`. `200` updated; `404` not found; `409` duplicate `event_code`. |
| `DELETE` | `/api/v1/events/{event_id}` | Bearer JWT | `admin` | Delete an event | `204` deleted; `404` not found; `409` if event has existing bookings. |
| `POST` | `/api/v1/events/{event_id}/seats` | Bearer JWT | `admin` | Increase event seat inventory | Body: `{ seats }` (`> 0`). Increments both `total_seats` and `available_seats`. |
| `POST` | `/api/v1/events/{event_id}/book` | Bearer JWT | Any | Book tickets for an upcoming event | Body: `{ ticket_count }` (`>= 1`). `201 BookingResponse`; `400` if past event or insufficient seats; `404` if not found. |

### Bookings (`/api/v1/bookings`)
| Method | Route | Auth | Role | Purpose | Request / Response / Errors |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/v1/bookings/me` | Bearer JWT | Any | List current user's bookings | Returns `200 list[BookingResponse]` ordered by `booking_time` desc. |
| `POST` | `/api/v1/bookings/{booking_id}/cancel` | Bearer JWT | Owner | Cancel a confirmed booking | `200 BookingResponse`; `403` if not owner; `400` if event started or already cancelled; restores `available_seats`. |

---

## Business Rules

Verified in backend models, routers, and `pytest` tests:
- **Unique Event Codes:** `events.event_code` is unique (`409 Conflict` on duplicate).
- **Ticket Quantity Validation:** `ticket_count` must be a positive integer (`>= 1`); fractional or non-positive values are rejected (`422`).
- **Available Seat Validation & Atomicity:** `available_seats` must satisfy `0 <= available_seats <= total_seats`. Booking atomically decrements `available_seats` only if `available_seats >= ticket_count`.
- **Past Event Protection:** Events with `event_date <= now()` cannot be booked (`400 Bad Request`).
- **Booking Price Snapshot:** `bookings.price_at_booking` records `event.ticket_price` at purchase time so later price edits do not alter past receipts.
- **Cancellation Ownership & Timing:** Only the booking owner (`booking.user_id == current_user.id`) can cancel, and only before `event.event_date`.
- **Atomic Seat Restoration & Idempotency:** Cancelling updates `status` from `CONFIRMED` to `CANCELLED` atomically and restores `available_seats` exactly once; repeated cancellation returns `400 Bad Request`.
- **Event Deletion Guard:** Events with existing bookings cannot be deleted (`409 Conflict`).

---

## Testing

### Backend Tests (`pytest`)
Run from `backend/`:
```powershell
.\venv\Scripts\python.exe -m pytest -v
```
- Latest verified run: **91 passed, 0 failed** (covers unit/model tests, PostgreSQL constraint tests, auth, RBAC, event CRUD, atomic booking, and cancellation edge cases).

### Frontend Verification
Run from `frontend/`:
```powershell
npm run build
```
- Latest verified run: **`tsc -b && vite build` passed with 0 TypeScript errors** (`64` modules bundled).
- Automated frontend unit/E2E tests (e.g., Vitest/Playwright) are not configured yet. See [docs/TEST_REPORT.md](file:///d:/ticket%20booking/docs/TEST_REPORT.md) for the full report.

---

## Screenshots

The `screenshots/` directory has been created, and no screenshot image files have been captured yet. Capture and save the following screenshots into `screenshots/` before publishing:

- [ ] `screenshots/login-and-registration.png` — Login and Registration pages
- [ ] `screenshots/explore-events.png` — Explore Events Bento grid and filters
- [ ] `screenshots/event-details.png` — Event Details and ticket quantity card
- [ ] `screenshots/booking-confirmation.png` — Booking Confirmation receipt
- [ ] `screenshots/my-bookings.png` — My Bookings table and cancellation modal
- [ ] `screenshots/admin-overview.png` — Admin Overview KPI cards and capacity alerts
- [ ] `screenshots/admin-manage-events.png` — Admin Manage Events table, Add Seats, and Delete modals
- [ ] `screenshots/admin-create-edit-event.png` — Admin Create & Edit Event form

---

## My AI Usage

During the development of this project, AI tools were used as collaborative assistants alongside manual review, backend-first TDD verification, and integration testing:

- **ChatGPT:** Used for initial brainstorming, architecture discussions, clarifying REST API design patterns, and reviewing database schema/constraint trade-offs.
- **Google Stitch:** Used to generate the initial HTML/Tailwind UI designs and design system tokens (colors, typography scale, spacing, and Bento layouts) for the Login, Registration, Explore Events, Event Details, Booking Confirmation, My Bookings, and Admin pages.
- **Google Antigravity:** Used for backend debugging assistance, test case review, translating Stitch HTML designs into modular React + TypeScript components integrated with the existing FastAPI endpoints, diagnosing authentication/401 session handling, and drafting project documentation.

### Reflection
Using AI tools accelerated UI prototyping (via Stitch) and frontend-backend integration (via Antigravity) while keeping the backend API contracts as the single source of truth. Every AI-assisted change was reviewed against the actual FastAPI schemas and routes—catching subtle mismatches such as `EventCreate` forbidding extra fields (`description`), the absence of admin-wide booking endpoints, and JWT expiration handling—and verified by running the `pytest` suite (`91 passed`) and TypeScript/Vite production builds (`tsc -b && vite build`).
