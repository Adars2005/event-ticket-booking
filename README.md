# Event Ticket Booking System

A full-stack, test-driven event ticket booking application built for the Incubyte assessment.
Users can browse upcoming events, search and filter them, book tickets and manage their
bookings. Administrators can create, update and delete events and add seats.

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Local setup](#local-setup)
- [Running the tests](#running-the-tests)
- [API endpoints](#api-endpoints)
- [Business rules](#business-rules)
- [Screenshots](#screenshots)
- [TDD and git history](#tdd-and-git-history)
- [My AI Usage](#my-ai-usage)
- [Test report](#test-report)
- [Submission](#submission)

## Features

- JWT-based registration and login; passwords stored as bcrypt hashes
- Admin-only event creation, updates, deletion and seat top-ups
- Upcoming-event listing and search by name, venue, category, date range and price range
- Ticket booking with integer validation, seat decrement and a price snapshot on the booking
- Per-user booking history with owner-only cancellation that returns seats
- Race-safe seat updates using SQLite transactions and conditional updates
- Responsive React SPA with Tailwind CSS: auth pages, dashboard, search, booking modal,
  My Bookings and an admin management screen

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | Node.js 24 + TypeScript + Express 4 |
| Database | SQLite (persistent file, using Node's built-in `node:sqlite`) |
| Auth | JSON Web Tokens + bcryptjs |
| Validation | Zod |
| Testing | Vitest 3 + Supertest (E2E-style API tests), V8 coverage |
| Frontend | React 18 + TypeScript + Vite 6 + Tailwind CSS 3 + React Router 6 |

## Project structure

```
.
├── backend/
│   ├── src/
│   │   ├── config/          # environment configuration
│   │   ├── db/              # database, schema, seed, transaction helper
│   │   ├── errors/          # AppError and error codes
│   │   ├── middleware/      # auth, admin guard, validation, error handler
│   │   └── modules/
│   │       ├── auth/        # register / login
│   │       ├── users/       # user repository
│   │       ├── events/      # event CRUD, search, add-seats
│   │       └── bookings/    # booking and cancellation
│   ├── tests/e2e/           # API tests (auth, events, bookings)
│   └── tests/helpers/       # isolated in-memory test app
├── frontend/
│   └── src/
│       ├── components/      # navbar, cards, modals, search bar, route guard
│       ├── context/         # auth context
│       ├── pages/           # login, register, events, bookings, admin
│       ├── services/        # typed API client
│       └── utils/           # formatting helpers
├── screenshots/             # captures of the finished application
├── prompts/                 # raw AI chat session exports (unmodified)
└── docs/test-report.md      # full test and coverage report
```

## Local setup

**Prerequisites:** Node.js 24+ and npm 11+ (Node's `node:sqlite` module requires Node 22.5+;
Node 24 is recommended).

> **Windows PowerShell note:** if `npm` fails with "npm.ps1 cannot be loaded because running
> scripts is disabled", use the `.cmd` shim instead:
> `& "C:\Program Files\nodejs\npm.cmd" <command>`. Alternatively, enable local scripts once
> with `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`. Also remember
> to `cd ..` from `backend/` before entering `frontend/`.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env          # optional; sensible defaults are provided
npm run db:seed               # creates the admin account
npm run db:seed:demo          # adds 10 demo events (only when the events table is empty)
npm run dev                   # http://localhost:4000
```

The demo seed adds ten upcoming events across all four categories. One (`DEMO-009`)
has zero seats so the disabled "Sold out" button can be seen immediately. The seed is
idempotent — it does nothing if events already exist.

Default seeded admin credentials (override with `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`):

```
email:    admin@events.test
password: admin12345
```

The database is a real, persistent SQLite file at `backend/data/booking.db`, created
automatically on first run.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

Vite proxies `/api` calls to `http://localhost:4000`, so no CORS configuration is needed
for local development.

### 3. Production build

```bash
cd backend && npm run build && npm start
cd frontend && npm run build && npm run preview
```

## Running the tests

```bash
cd backend
npm test                # 54 tests across auth, events, bookings and middleware
npm run test:coverage   # V8 coverage report in backend/coverage/
npm run typecheck:test  # type-check source + tests
```

Each test gets a fresh in-memory SQLite database, so tests are fully isolated and
repeatable. The application itself uses the persistent file database.

## API endpoints

All `/api/events` and `/api/bookings` routes require `Authorization: Bearer <token>`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public | Create an account |
| POST | `/api/auth/login` | public | Obtain a JWT |
| POST | `/api/events` | admin | Create an event |
| GET | `/api/events` | user | List upcoming events |
| GET | `/api/events/search?name=&venue=&category=&from=&to=&minPrice=&maxPrice=` | user | Search upcoming events |
| PUT | `/api/events/:id` | admin | Update an event |
| DELETE | `/api/events/:id` | admin | Delete an event |
| POST | `/api/events/:id/book` | user | Book tickets (`{ "tickets": 2 }`) |
| POST | `/api/events/:id/add-seats` | admin | Add seats (`{ "seats": 50 }`) |
| GET | `/api/bookings/me` | user | Current user's bookings |
| POST | `/api/bookings/:id/cancel` | user | Cancel own booking |

Errors use a consistent shape: `{ "error": { "code": "CODE_TAKEN", "message": "..." } }`.

## Business rules

- Event codes are unique; create/update with a duplicate code returns `409 CODE_TAKEN`.
- Ticket counts must be whole numbers ≥ 1 and ≤ seats available; failures return `400` and
  leave seats unchanged.
- Events that have already started cannot be booked.
- Bookings store the ticket price at booking time; later price changes do not affect them.
- Only the booking owner can cancel, only before the event starts, and only once.
- Cancelling marks the booking `CANCELLED` and returns its tickets to the event.

## Screenshots

| Screen | Image |
| --- | --- |
| Login | ![Login](screenshots/01-login.png) |
| Registration | ![Registration](screenshots/02-register.png) |
| Event dashboard | ![Event dashboard](screenshots/03-events-dashboard.png) |
| Booking confirmation | ![Booking](screenshots/04-booked.png) |
| My bookings | ![My bookings](screenshots/05-my-bookings.png) |
| Admin event management | ![Admin](screenshots/06-admin-events.png) |
| Admin new-event form | ![New event](screenshots/07-admin-new-event.png) |

## TDD and git history

Development followed Red → Green → Refactor in separate commits for each feature:

```
88b2702 chore: scaffold full-stack project for the TDD kata
9feb0c4 test(auth): ... (RED)
445d091 feat(auth): ... (GREEN)
e666e22 test(events): ... (RED)
e65a704 feat(events): ... (GREEN)
fd50914 test(bookings): ... (RED)
37b7089 feat(bookings): ... (GREEN)
...     feat(frontend): ...
```

Every commit created with AI assistance carries a `Co-authored-by: OpenCode
<AI@users.noreply.github.com>` trailer after two blank lines.

## My AI Usage

**Tools used:** OpenCode (desktop application and its bundled `opencode-cli`, v2.0.29),
with the Hy4 flash Free model. A headless Chrome script was used to capture screenshots.

**How I used them:**

- I asked OpenCode to read and interpret the assignment PDF, then produce an end-to-end
  architecture and build plan before any code was written.
- It generated the initial Express/TypeScript and React/Vite scaffolds, the test harness,
  and the RED test suites for auth, events and bookings directly from the assignment's
  endpoint list and business rules.
- It implemented the GREEN code to satisfy those tests, helped debug TypeScript casting
  issues with `node:sqlite` results, and produced the Tailwind components for the SPA.
- I used it to run the test suite and coverage, exercise the full API flow against the
  running server, and capture the screenshots with a scripted headless browser.
- I asked it to research how OpenCode exports sessions, so the raw chat history could be
  stored in `prompts/` exactly as the tool emitted it.

**Reflection:** AI removed most of the boilerplate and typing overhead, which let me focus
on the business rules and on keeping the tests meaningful. The Red/Green commit separation
was deliberate: tests were committed while failing, and implementation was committed only
after they passed. I reviewed all generated code, corrected issues such as test-helper
mistakes and TypeScript casts, and verified behaviour through both automated tests and a
manual end-to-end run. The main lesson was that AI is excellent at producing a first draft
quickly but still needs human judgement for architecture, correctness and assessment
compliance.

## Test report

See [`docs/test-report.md`](docs/test-report.md) for the full report. Summary: **54 tests
passed, 0 failed**; line coverage **88.97%**, functions **96.92%**, branches **92.5%**.

## Deployment

The app is deployed on Vercel at **[https://event-ticket-booking-umber.vercel.app](https://event-ticket-booking-umber.vercel.app)**.

The Vercel project builds the React SPA from `frontend/` and routes `/api/*` to the serverless
Express handler in `api/[...path].ts`. Because Vercel functions have an ephemeral filesystem,
the SQLite database lives in `/tmp` and is re-seeded with the admin account and the ten demo
events on a cold start. This keeps the live demo populated; for durable data, point
`createDatabase` at a hosted database.

The deployment is connected to this GitHub repository, so every push to `main` triggers a new build.

## Submission

This repository is submitted as a public GitHub repository. The first commit was created
after the assessment was received, and the repository was started fresh for this kata.
The complete, unedited AI chat session export is in `prompts/`.
