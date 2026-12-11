import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app';
import { config } from '../../src/config/env';
import { createDatabase, type Database } from '../../src/db/database';
import type { Role } from '../../src/modules/users/users.repository';

/** A fresh app backed by an isolated in-memory database for each test. */
export function makeTestApp() {
  const db = createDatabase(':memory:');
  const app = createApp(db);
  return { app, db };
}

/** Inserts a user directly and returns a signed token for it. */
export function makeUser(db: Database, options: { email?: string; role?: Role } = {}) {
  const id = randomUUID();
  const email = options.email ?? `${id}@example.com`;
  const role = options.role ?? 'USER';

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, 'Test User', email, bcrypt.hashSync('password123', 4), role, new Date().toISOString());

  const token = jwt.sign({ sub: id, email, role }, config.jwtSecret, { expiresIn: '7d' });
  return { id, email, token };
}

/** A valid event payload with a start date one week in the future. */
export function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    code: 'EVT-001',
    name: 'Rock Concert',
    venue: 'City Hall',
    category: 'concert',
    startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    priceCents: 2500,
    seatsAvailable: 100,
    ...overrides,
  };
}
