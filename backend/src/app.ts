import cors from 'cors';
import express from 'express';
import type { Database } from './db/database';
import { errorHandler } from './middleware/error-handler';
import { authRouter } from './modules/auth/auth.routes';
import { bookingsRouter, eventBookingsRouter } from './modules/bookings/bookings.routes';
import { eventsRouter } from './modules/events/events.routes';

/** Builds the Express app with an injected database so tests can use their own DB. */
export function createApp(db: Database) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter(db));
  app.use('/api/events', eventsRouter(db));
  app.use('/api/events', eventBookingsRouter(db));
  app.use('/api/bookings', bookingsRouter(db));

  app.use(errorHandler);
  return app;
}
