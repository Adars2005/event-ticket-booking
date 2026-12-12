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

/** Vercel passes the catch-all segments in req.query.path, not req.url. */
function restoreExpressUrl(req: VercelRequest): void {
  const segments = req.query?.path;
  const path = Array.isArray(segments)
    ? segments.join('/')
    : typeof segments === 'string'
      ? segments
      : '';
  if (!path) return;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(req.query ?? {})) {
    if (key === 'path' || value == null) continue;
    if (Array.isArray(value)) value.forEach((item) => params.append(key, String(item)));
    else params.set(key, String(value));
  }
  const query = params.toString();
  req.url = `/api/${path}${query ? `?${query}` : ''}`;
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  restoreExpressUrl(req);
  return getApp()(req as never, res as never);
}
