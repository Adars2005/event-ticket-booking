import cors from 'cors';
import express from 'express';
import type { Database } from './db/database';
import { errorHandler } from './middleware/error-handler';

/** Builds the Express app with an injected database so tests can use their own DB. */
export function createApp(db: Database) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Injected database is used by the feature routers added in later phases.
  void db;

  app.use(errorHandler);
  return app;
}
