# Test Report

**Date:** 2026-12-12
**Project:** Event Ticket Booking System (Incubyte assessment)
**Run from:** `backend/`

## Commands

```bash
npm test
npm run test:coverage
npm run typecheck:test
```

## Results

| Metric | Result |
| --- | --- |
| Test files | 5 passed, 0 failed |
| Tests | **54 passed, 0 failed** |
| Lines | 710 / 798 — **88.97%** |
| Statements | 710 / 798 — **88.97%** |
| Functions | 63 / 65 — **96.92%** |
| Branches | 148 / 160 — **92.50%** |

### Test suites

| File | Tests | Coverage focus |
| --- | --- | --- |
| `tests/e2e/auth.test.ts` | 8 | Registration validation, password hashing, duplicate email, login, invalid credentials, non-enumeration |
| `tests/e2e/events.test.ts` | 25 | Admin guards, unique codes, CRUD, upcoming-only list, all search filters, add-seats |
| `tests/e2e/bookings.test.ts` | 17 | Ticket validation, seat rules, price snapshot, past events, race safety, ownership, cancellation |
| `tests/e2e/session-restore.test.ts` | 2 | Restores a token user lost to a Vercel cold start; clear session error when missing locally |
| `tests/unit/middleware.test.ts` | 2 | Invalid token rejection; generic 500 error handler |

## Coverage by source file

| File | Lines | Branches | Functions |
| --- | --- | --- | --- |
| `app.ts` | 95.00% | 100.00% | 100.00% |
| `db/database.ts` | 100.00% | 100.00% | 100.00% |
| `db/schema.ts` | 100.00% | 100.00% | 100.00% |
| `db/transaction.ts` | 100.00% | 100.00% | 100.00% |
| `errors/app-error.ts` | 100.00% | 100.00% | 100.00% |
| `middleware/async-handler.ts` | 100.00% | 100.00% | 100.00% |
| `middleware/authenticate.ts` | 100.00% | 100.00% | 100.00% |
| `middleware/error-handler.ts` | 80.64% | 83.33% | 100.00% |
| `middleware/validate.ts` | 100.00% | 83.33% | 100.00% |
| `modules/auth/auth.routes.ts` | 100.00% | 100.00% | 100.00% |
| `modules/auth/auth.schemas.ts` | 100.00% | 100.00% | 100.00% |
| `modules/auth/auth.service.ts` | 88.37% | 91.66% | 100.00% |
| `modules/bookings/bookings.repository.ts` | 100.00% | 100.00% | 100.00% |
| `modules/bookings/bookings.routes.ts` | 100.00% | 100.00% | 100.00% |
| `modules/bookings/bookings.schemas.ts` | 100.00% | 100.00% | 100.00% |
| `modules/bookings/bookings.service.ts` | 100.00% | 91.66% | 100.00% |
| `modules/events/events.repository.ts` | 98.55% | 95.23% | 100.00% |
| `modules/events/events.routes.ts` | 100.00% | 100.00% | 100.00% |
| `modules/events/events.schemas.ts` | 100.00% | 100.00% | 100.00% |
| `modules/events/events.service.ts` | 87.50% | 85.18% | 90.00% |
| `modules/users/users.repository.ts` | 100.00% | 100.00% | 100.00% |

`error-handler.ts` has lower coverage because the fallback branches (unexpected errors
and raw SQLite constraint errors) are defensive paths not reached by the happy-path API
tests.

## TDD evidence in git history

Each feature has a separate failing-test commit followed by an implementation commit:

```
9feb0c4 test(auth): add failing E2E tests for register and login (RED)
445d091 feat(auth): implement register and login endpoints (GREEN)
e666e22 test(events): add failing E2E tests for event management (RED)
e65a704 feat(events): implement event management endpoints (GREEN)
fd50914 test(bookings): add failing E2E tests for booking rules (RED)
37b7089 feat(bookings): implement booking and cancellation endpoints (GREEN)
```

## Manual end-to-end verification

Against the running API and SPA:

1. Admin login → `200`, role `ADMIN`
2. Create event → `201`, event stored with 5 seats
3. User registration → `201`, role `USER`
4. Book 2 tickets at 1999 cents → `201`, total `3998`, status `CONFIRMED`
5. `GET /api/bookings/me` → `200`, one booking
6. Cancel booking → `200`, status `CANCELLED`
7. Event seats after cancellation → `5` (correctly restored)

The SPA was driven in headless Chrome through registration, booking, My Bookings and the
admin screen; screenshots are in `screenshots/`.

## Live deployment verification (Vercel)

Against `https://event-ticket-booking-umber.vercel.app`:

1. Admin login → `200`, role `ADMIN`
2. `GET /api/events` → `200`, ten demo events
3. Search `?category=concert` → `200`, three matching events
4. User registration → `201`
5. Book 2 tickets at 2500 cents → `201`, total `5000`
6. `GET /api/bookings/me` → `200`, one booking
7. Cancel → `200`, status `CANCELLED`
8. Event seats after cancellation → restored to the original value
