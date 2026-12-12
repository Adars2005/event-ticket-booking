import { badRequest, conflict, forbidden, notFound } from '../../errors/app-error';
import { transaction } from '../../db/transaction';
import type { Database } from '../../db/database';
import { EventsRepository } from '../events/events.repository';
import { BookingsRepository, toBookingDto, type BookingDto } from './bookings.repository';

/** Booking business rules. Seat changes and booking writes share one transaction. */
export class BookingsService {
  private readonly bookings: BookingsRepository;
  private readonly events: EventsRepository;

  constructor(private readonly db: Database) {
    this.bookings = new BookingsRepository(db);
    this.events = new EventsRepository(db);
  }

  book(eventId: string, userId: string, tickets: number): BookingDto {
    return transaction(this.db, () => {
      const event = this.events.findById(eventId);
      if (!event) throw notFound('NOT_FOUND', 'Event not found.');
      if (new Date(event.starts_at).getTime() <= Date.now()) {
        throw badRequest('EVENT_STARTED', 'This event has already started.');
      }
      if (tickets > event.seats_available) {
        throw badRequest('NOT_ENOUGH_SEATS', `Only ${event.seats_available} seats are available.`);
      }

      this.events.decrementSeats(eventId, tickets);
      return toBookingDto(
        this.bookings.create({
          userId,
          eventId,
          tickets,
          totalPriceCents: event.price_cents * tickets,
        }),
      );
    });
  }

  listForUser(userId: string): BookingDto[] {
    return this.bookings.findByUser(userId).map(toBookingDto);
  }

  cancel(bookingId: string, userId: string): BookingDto {
    return transaction(this.db, () => {
      const booking = this.bookings.findById(bookingId);
      if (!booking) throw notFound('NOT_FOUND', 'Booking not found.');
      if (booking.user_id !== userId) {
        throw forbidden('FORBIDDEN', 'You can only cancel your own bookings.');
      }
      if (booking.status === 'CANCELLED') {
        throw conflict('ALREADY_CANCELLED', 'This booking has already been cancelled.');
      }

      const event = this.events.findById(booking.event_id);
      if (!event) throw notFound('NOT_FOUND', 'Event not found.');
      if (new Date(event.starts_at).getTime() <= Date.now()) {
        throw conflict('EVENT_STARTED', 'A booking cannot be cancelled after the event starts.');
      }

      this.events.returnSeats(booking.event_id, booking.tickets);
      const cancelled = this.bookings.cancel(bookingId);
      if (!cancelled) throw notFound('NOT_FOUND', 'Booking not found.');
      return toBookingDto(cancelled);
    });
  }
}
