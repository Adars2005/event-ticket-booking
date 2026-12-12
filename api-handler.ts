import fs from 'node:fs';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createApp } from './backend/src/app';
import { config } from './backend/src/config/env';
import { createDatabase } from './backend/src/db/database';
import { seedAdmin } from './backend/src/db/seed';
import { seedDemo } from './backend/src/db/seed-demo';

let app: ReturnType<typeof createApp> | undefined;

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

/**
 * Vercel hands each endpoint its own function, so restore the Express path
 * and rebuild the query string before passing the request to the app.
 */
export function makeHandler(route: (req: VercelRequest) => string) {
  return (req: VercelRequest, res: VercelResponse) => {
    console.log('[vercel-debug]', req.url, JSON.stringify(req.query));
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(req.query ?? {})) {
      if (key === 'id' || value == null) continue;
      if (Array.isArray(value)) value.forEach((item) => params.append(key, String(item)));
      else params.set(key, String(value));
    }
    const query = params.toString();
    req.url = `${route(req)}${query ? `?${query}` : ''}`;
    return getApp()(req as never, res as never);
  };
}
