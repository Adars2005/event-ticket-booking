import { randomUUID } from 'node:crypto';
import type { Database } from '../../db/database';
import type { CreateEventInput, SearchEventsInput } from './events.schemas';

export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre';

export interface EventRow {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  starts_at: string;
  price_cents: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export interface EventDto {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  priceCents: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export function toEventDto(row: EventRow): EventDto {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    startsAt: row.starts_at,
    priceCents: row.price_cents,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface EventWrite {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  priceCents: number;
  seatsAvailable: number;
}

export class EventsRepository {
  constructor(private readonly db: Database) {}

  findAllUpcoming(now = new Date()): EventRow[] {
    return this.db
      .prepare('SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at ASC')
      .all(now.toISOString()) as unknown as EventRow[];
  }

  findById(id: string): EventRow | undefined {
    return this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as unknown as EventRow | undefined;
  }

  findByCode(code: string): EventRow | undefined {
    return this.db.prepare('SELECT * FROM events WHERE code = ?').get(code) as unknown as EventRow | undefined;
  }

  /** All filters are optional; past events are always excluded. */
  search(filters: SearchEventsInput): EventRow[] {
    const clauses = ['starts_at > ?'];
    const params: unknown[] = [new Date().toISOString()];

    if (filters.name) {
      clauses.push('LOWER(name) LIKE LOWER(?)');
      params.push(`%${filters.name}%`);
    }
    if (filters.venue) {
      clauses.push('LOWER(venue) LIKE LOWER(?)');
      params.push(`%${filters.venue}%`);
    }
    if (filters.category) {
      clauses.push('category = ?');
      params.push(filters.category);
    }
    if (filters.from) {
      clauses.push('starts_at >= ?');
      params.push(filters.from);
    }
    if (filters.to) {
      clauses.push('starts_at <= ?');
      params.push(filters.to);
    }
    if (filters.minPrice !== undefined) {
      clauses.push('price_cents >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      clauses.push('price_cents <= ?');
      params.push(filters.maxPrice);
    }

    const sql = `SELECT * FROM events WHERE ${clauses.join(' AND ')} ORDER BY starts_at ASC`;
    return this.db.prepare(sql).all(...(params as never[])) as unknown as EventRow[];
  }

  create(input: EventWrite): EventRow {
    const now = new Date().toISOString();
    const row: EventRow = {
      id: randomUUID(),
      code: input.code,
      name: input.name,
      venue: input.venue,
      category: input.category,
      starts_at: input.startsAt,
      price_cents: input.priceCents,
      seats_available: input.seatsAvailable,
      created_at: now,
      updated_at: now,
    };

    this.db
      .prepare(
        `INSERT INTO events
          (id, code, name, venue, category, starts_at, price_cents, seats_available, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        row.id,
        row.code,
        row.name,
        row.venue,
        row.category,
        row.starts_at,
        row.price_cents,
        row.seats_available,
        row.created_at,
        row.updated_at,
      );

    return row;
  }

  update(id: string, input: EventWrite): EventRow | undefined {
    this.db
      .prepare(
        `UPDATE events SET code = ?, name = ?, venue = ?, category = ?, starts_at = ?,
           price_cents = ?, seats_available = ?, updated_at = ?
         WHERE id = ?`,
      )
      .run(
        input.code,
        input.name,
        input.venue,
        input.category,
        input.startsAt,
        input.priceCents,
        input.seatsAvailable,
        new Date().toISOString(),
        id,
      );
    return this.findById(id);
  }

  delete(id: string): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  }

  addSeats(id: string, seats: number): EventRow | undefined {
    this.db
      .prepare('UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?')
      .run(seats, new Date().toISOString(), id);
    return this.findById(id);
  }

  /** Conditional update: fails if another booking already took the seats. */
  decrementSeats(id: string, tickets: number): void {
    const result = this.db
      .prepare(
        `UPDATE events SET seats_available = seats_available - ?, updated_at = ?
         WHERE id = ? AND seats_available >= ?`,
      )
      .run(tickets, new Date().toISOString(), id, tickets);
    if (Number(result.changes) === 0) {
      throw new Error('Seat decrement failed — insufficient seats or missing event.');
    }
  }

  returnSeats(id: string, tickets: number): void {
    this.db
      .prepare('UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?')
      .run(tickets, new Date().toISOString(), id);
  }
}
