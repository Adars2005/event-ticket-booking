import { Router } from 'express';
import type { Database } from '../../db/database';
import { asyncHandler } from '../../middleware/async-handler';
import { authenticate } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { bookTicketsSchema } from './bookings.schemas';
import { BookingsService } from './bookings.service';

/** Mounted at /api/events — handles POST /:id/book. */
export function eventBookingsRouter(db: Database): Router {
  const router = Router();
  const service = new BookingsService(db);

  router.use(authenticate(db));

  router.post(
    '/:id/book',
    validate(bookTicketsSchema, 'body', 'INVALID_TICKET_COUNT'),
    asyncHandler((req, res) => {
      res.status(201).json(service.book(req.params.id, req.auth!.sub, req.body.tickets));
    }),
  );

  return router;
}

/** Mounted at /api/bookings — handles the current user's bookings. */
export function bookingsRouter(db: Database): Router {
  const router = Router();
  const service = new BookingsService(db);

  router.use(authenticate(db));

  router.get(
    '/me',
    asyncHandler((req, res) => {
      res.json(service.listForUser(req.auth!.sub));
    }),
  );

  router.post(
    '/:id/cancel',
    asyncHandler((req, res) => {
      res.json(service.cancel(req.params.id, req.auth!.sub));
    }),
  );

  return router;
}
