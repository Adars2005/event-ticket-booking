import { DatabaseSync } from 'node:sqlite';
import { schemaSql } from './schema';

export type Database = DatabaseSync;

/**
 * Opens (or creates) a SQLite database and applies the schema.
 * Pass ':memory:' in tests to get a fully isolated database per test.
 */
export function createDatabase(filename: string): Database {
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(schemaSql);
  return db;
}
