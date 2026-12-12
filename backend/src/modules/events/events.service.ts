import { conflict, notFound } from '../../errors/app-error';
import { EventsRepository, toEventDto, type EventDto, type EventRow, type EventWrite } from './events.repository';
import type { CreateEventInput, SearchEventsInput, UpdateEventInput } from './events.schemas';

/** Event business rules, kept independent of HTTP. */
export class EventsService {
  constructor(private readonly events: EventsRepository) {}

  create(input: CreateEventInput): EventDto {
    this.assertCodeFree(input.code);
    try {
      return toEventDto(this.events.create({
        code: input.code,
        name: input.name,
        venue: input.venue,
        category: input.category,
        startsAt: input.startsAt,
        priceCents: input.priceCents,
        seatsAvailable: input.seatsAvailable,
      }));
    } catch (error) {
      if (String((error as { code?: string }).code ?? '').startsWith('SQLITE_CONSTRAINT')) {
        throw conflict('CODE_TAKEN', `Event code "${input.code}" is already in use.`);
      }
      throw error;
    }
  }

  listUpcoming(): EventDto[] {
    return this.events.findAllUpcoming().map(toEventDto);
  }

  search(filters: SearchEventsInput): EventDto[] {
    return this.events.search(filters).map(toEventDto);
  }

  update(id: string, input: UpdateEventInput): EventDto {
    const existing = this.events.findById(id);
    if (!existing) throw notFound('NOT_FOUND', 'Event not found.');

    const merged: EventWrite = {
      code: input.code ?? existing.code,
      name: input.name ?? existing.name,
      venue: input.venue ?? existing.venue,
      category: input.category ?? existing.category,
      startsAt: input.startsAt ?? existing.starts_at,
      priceCents: input.priceCents ?? existing.price_cents,
      seatsAvailable: input.seatsAvailable ?? existing.seats_available,
    };

    if (merged.code !== existing.code) this.assertCodeFree(merged.code, id);

    const updated = this.events.update(id, merged);
    if (!updated) throw notFound('NOT_FOUND', 'Event not found.');
    return toEventDto(updated);
  }

  remove(id: string): void {
    if (!this.events.delete(id)) throw notFound('NOT_FOUND', 'Event not found.');
  }

  addSeats(id: string, seats: number): EventDto {
    const updated = this.events.addSeats(id, seats);
    if (!updated) throw notFound('NOT_FOUND', 'Event not found.');
    return toEventDto(updated);
  }

  /** Used by bookings to read an event without exposing the DB layer. */
  findById(id: string): EventRow | undefined {
    return this.events.findById(id);
  }

  private assertCodeFree(code: string, exceptId?: string): void {
    const clash = this.events.findByCode(code);
    if (clash && clash.id !== exceptId) {
      throw conflict('CODE_TAKEN', `Event code "${code}" is already in use.`);
    }
  }
}
