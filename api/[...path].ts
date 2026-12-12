import fs from 'node:fs';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createApp } from '../backend/src/app';
import { config } from '../backend/src/config/env';
import { createDatabase } from '../backend/src/db/database';
import { seedAdmin } from '../backend/src/db/seed';
import { seedDemo } from '../backend/src/db/seed-demo';

let app: ReturnType<typeof createApp> | undefined;

/**
 * Vercel functions get an ephemeral filesystem, so the database lives in /tmp
 * and is re-seeded on a cold start. That keeps the live demo populated; for
 * durable data, point createDatabase at a hosted SQLite/Postgres instance.
 */
function getApp() {
  if (!app) {
    const directory = process.env.VERCEL ? '/tmp/evently' : config.dbFile.replace(/\/[^/]+$/, '');
    fs.mkdirSync(directory, { recursive: true });
    const db = createDatabase(`${directory}/booking.db`);
    seedAdmin(db);
    seedDemo(db);
    app = createApp(db);
  }
  return app;
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  return getApp()(req as never, res as never);
}
