import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config/env';
import { createDatabase } from './database';

interface DemoEvent {
  code: string;
  name: string;
  venue: string;
  category: 'concert' | 'conference' | 'sports' | 'theatre';
  daysFromNow: number;
  priceCents: number;
  seatsAvailable: number;
}

/** Ten varied upcoming events for local demos and screenshots. */
export const demoEvents: DemoEvent[] = [
  { code: 'DEMO-001', name: 'Midnight Jazz Night', venue: 'Blue Note Arena', category: 'concert', daysFromNow: 3, priceCents: 2500, seatsAvailable: 60 },
  { code: 'DEMO-002', name: 'React & TypeScript Conference', venue: 'Tech Convention Centre', category: 'conference', daysFromNow: 10, priceCents: 9900, seatsAvailable: 120 },
  { code: 'DEMO-003', name: 'City Marathon', venue: 'Riverside Stadium', category: 'sports', daysFromNow: 17, priceCents: 3500, seatsAvailable: 200 },
  { code: 'DEMO-004', name: 'Hamlet in the Park', venue: 'Central Amphitheatre', category: 'theatre', daysFromNow: 5, priceCents: 4000, seatsAvailable: 80 },
  { code: 'DEMO-005', name: 'Indie Rock Fest', venue: 'Harbor Grounds', category: 'concert', daysFromNow: 21, priceCents: 6500, seatsAvailable: 150 },
  { code: 'DEMO-006', name: 'AI Product Summit', venue: 'Innovation Hub', category: 'conference', daysFromNow: 30, priceCents: 15000, seatsAvailable: 90 },
  { code: 'DEMO-007', name: 'Basketball Finals', venue: 'Metro Arena', category: 'sports', daysFromNow: 14, priceCents: 8000, seatsAvailable: 180 },
  { code: 'DEMO-008', name: 'The Nutcracker Ballet', venue: 'Grand Theatre', category: 'theatre', daysFromNow: 25, priceCents: 7500, seatsAvailable: 110 },
  { code: 'DEMO-009', name: 'Sunset Acoustic Session', venue: 'Rooftop Gardens', category: 'concert', daysFromNow: 2, priceCents: 1800, seatsAvailable: 0 },
  { code: 'DEMO-010', name: 'Design Systems Workshop', venue: 'Creative Loft', category: 'conference', daysFromNow: 45, priceCents: 12000, seatsAvailable: 35 },
];

/** Inserts the demo events only when the events table is empty. */
export function seedDemo(db: ReturnType<typeof createDatabase>, events: DemoEvent[] = demoEvents): number {
  const count = (db.prepare('SELECT COUNT(*) AS count FROM events').get() as unknown as { count: number }).count;
  if (count > 0) return 0;

  const now = new Date().toISOString();
  const insert = db.prepare(
    `INSERT INTO events
      (id, code, name, venue, category, starts_at, price_cents, seats_available, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  for (const event of events) {
    const startsAt = new Date(Date.now() + event.daysFromNow * 24 * 60 * 60 * 1000).toISOString();
    insert.run(
      randomUUID(),
      event.code,
      event.name,
      event.venue,
      event.category,
      startsAt,
      event.priceCents,
      event.seatsAvailable,
      now,
      now,
    );
  }
  return events.length;
}

if (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module) {
  fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
  const db = createDatabase(config.dbFile);
  try {
    console.log(`Seeded ${seedDemo(db)} demo events.`);
  } finally {
    db.close();
  }
}
