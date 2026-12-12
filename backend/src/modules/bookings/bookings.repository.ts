import { randomUUID } from 'node:crypto';
import type { Database } from '../../db/database';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price_cents: number;
  booked_at: string;
  status: BookingStatus;
  cancelled_at: string | null;
}

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPriceCents: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt: string | null;
}

export function toBookingDto(row: BookingRow): BookingDto {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPriceCents: row.total_price_cents,
    bookedAt: row.booked_at,
    status: row.status,
    cancelledAt: row.cancelled_at,
  };
}

export interface BookingWrite {
  userId: string;
  eventId: string;
  tickets: number;
  totalPriceCents: number;
}

export class BookingsRepository {
  constructor(private readonly db: Database) {}

  create(input: BookingWrite): BookingRow {
    const row: BookingRow = {
      id: randomUUID(),
      user_id: input.userId,
      event_id: input.eventId,
      tickets: input.tickets,
      total_price_cents: input.totalPriceCents,
      booked_at: new Date().toISOString(),
      status: 'CONFIRMED',
      cancelled_at: null,
    };

    this.db
      .prepare(
        `INSERT INTO bookings
          (id, user_id, event_id, tickets, total_price_cents, booked_at, status, cancelled_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        row.id,
        row.user_id,
        row.event_id,
        row.tickets,
        row.total_price_cents,
        row.booked_at,
        row.status,
        row.cancelled_at,
      );

    return row;
  }

  findById(id: string): BookingRow | undefined {
    return this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as unknown as BookingRow | undefined;
  }

  findByUser(userId: string): BookingRow[] {
    return this.db
      .prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY booked_at DESC')
      .all(userId) as unknown as BookingRow[];
  }

  cancel(id: string): BookingRow | undefined {
    this.db
      .prepare("UPDATE bookings SET status = 'CANCELLED', cancelled_at = ? WHERE id = ?")
      .run(new Date().toISOString(), id);
    return this.findById(id);
  }
}
