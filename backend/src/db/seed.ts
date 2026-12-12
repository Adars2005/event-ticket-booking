import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { config } from '../config/env';
import { createDatabase } from './database';

/** Creates the single admin account used for admin-only endpoints. */
export function seedAdmin(db: ReturnType<typeof createDatabase>, email = process.env.ADMIN_EMAIL ?? 'admin@events.test', password = process.env.ADMIN_PASSWORD ?? 'admin12345'): void {
  const normalizedEmail = email.toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    console.log(`Admin ${normalizedEmail} already exists — nothing to do.`);
    return;
  }
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, created_at)
     VALUES (?, ?, ?, ?, 'ADMIN', ?)`,
  ).run(randomUUID(), 'Administrator', normalizedEmail, bcrypt.hashSync(password, 10), new Date().toISOString());
  console.log(`Created admin ${normalizedEmail}`);
}

if (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module) {
  fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
  const db = createDatabase(config.dbFile);
  try {
    seedAdmin(db);
  } finally {
    db.close();
  }
}
