import { createApp } from '../../src/app';
import { createDatabase } from '../../src/db/database';

/** A fresh app backed by an isolated in-memory database for each test. */
export function makeTestApp() {
  const db = createDatabase(':memory:');
  const app = createApp(db);
  return { app, db };
}
