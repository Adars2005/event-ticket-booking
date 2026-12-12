import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { config } from '../config/env';
import { createDatabase } from './database';

/** Creates the single admin account used for admin-only endpoints. */
fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });

const db = createDatabase(config.dbFile);
const email = (process.env.ADMIN_EMAIL ?? 'admin@events.test').toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? 'admin12345';

try {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    console.log(`Admin ${email} already exists — nothing to do.`);
  } else {
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, 'ADMIN', ?)`,
    ).run(randomUUID(), 'Administrator', email, bcrypt.hashSync(password, 10), new Date().toISOString());
    console.log(`Created admin ${email}`);
  }
} finally {
  db.close();
}
