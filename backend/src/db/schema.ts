/**
 * Database schema. Kept as a single idempotent script so both the real
 * database and each test database are created from the exact same source.
 */
export const schemaSql = `
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('USER', 'ADMIN')),
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id              TEXT PRIMARY KEY,
  code            TEXT NOT NULL UNIQUE,
  name            TEXT NOT NULL,
  venue           TEXT NOT NULL,
  category        TEXT NOT NULL CHECK (category IN ('concert', 'conference', 'sports', 'theatre')),
  starts_at       TEXT NOT NULL,
  price_cents     INTEGER NOT NULL CHECK (price_cents >= 0),
  seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id                TEXT PRIMARY KEY,
  user_id           TEXT NOT NULL REFERENCES users(id),
  event_id          TEXT NOT NULL REFERENCES events(id),
  tickets           INTEGER NOT NULL CHECK (tickets >= 1),
  total_price_cents INTEGER NOT NULL,
  booked_at         TEXT NOT NULL,
  status            TEXT NOT NULL CHECK (status IN ('CONFIRMED', 'CANCELLED')),
  cancelled_at      TEXT
);

CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events(starts_at);
CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_event_id ON bookings(event_id);
`;
