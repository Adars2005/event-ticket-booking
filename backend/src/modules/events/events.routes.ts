import { Router } from 'express';
import type { Database } from '../../db/database';
import { asyncHandler } from '../../middleware/async-handler';
import { authenticate, requireAdmin } from '../../middleware/authenticate';
import { validate } from '../../middleware/validate';
import { EventsRepository } from './events.repository';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from './events.schemas';
import { EventsService } from './events.service';

export function eventsRouter(db: Database): Router {
  const router = Router();
  const service = new EventsService(new EventsRepository(db));

  // Every events endpoint requires a valid token.
  router.use(authenticate(db));

  router.post(
    '/',
    requireAdmin,
    validate(createEventSchema),
    asyncHandler((req, res) => {
      res.status(201).json(service.create(req.body));
    }),
  );

  router.get(
    '/',
    asyncHandler((_req, res) => {
      res.json(service.listUpcoming());
    }),
  );

  router.get(
    '/search',
    validate(searchEventsSchema, 'query'),
    asyncHandler((req, res) => {
      res.json(service.search(req.query));
    }),
  );

  router.put(
    '/:id',
    requireAdmin,
    validate(updateEventSchema),
    asyncHandler((req, res) => {
      res.json(service.update(req.params.id, req.body));
    }),
  );

  router.delete(
    '/:id',
    requireAdmin,
    asyncHandler((req, res) => {
      service.remove(req.params.id);
      res.status(204).end();
    }),
  );

  router.post(
    '/:id/add-seats',
    requireAdmin,
    validate(addSeatsSchema),
    asyncHandler((req, res) => {
      res.json(service.addSeats(req.params.id, req.body.seats));
    }),
  );

  return router;
}
