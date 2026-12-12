import { randomUUID } from 'node:crypto';
import type { Database } from '../../db/database';

export type Role = 'USER' | 'ADMIN';

export interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  created_at: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

/** Never let a hash (or any other private field) escape through the API. */
export function toPublicUser(row: UserRow): PublicUser {
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}

export class UsersRepository {
  constructor(private readonly db: Database) {}

  findByEmail(email: string): UserRow | undefined {
    return this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as unknown as UserRow | undefined;
  }

  create(input: { name: string; email: string; passwordHash: string; role: Role }): UserRow {
    const row: UserRow = {
      id: randomUUID(),
      name: input.name,
      email: input.email,
      password_hash: input.passwordHash,
      role: input.role,
      created_at: new Date().toISOString(),
    };

    this.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(row.id, row.name, row.email, row.password_hash, row.role, row.created_at);

    return row;
  }
}
