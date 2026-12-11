import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { eventPayload, makeTestApp, makeUser } from '../helpers/test-app';

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

async function seeded(seats = 10, priceCents = 2500) {
  const { app, db } = makeTestApp();
  const admin = makeUser(db, { role: 'ADMIN' });
  const created = await request(app)
    .post('/api/events')
    .set(bearer(admin.token))
    .send(eventPayload({ seatsAvailable: seats, priceCents }));
  return { app, db, admin, eventId: created.body.id as string, priceCents };
}

describe('POST /api/events/:id/book', () => {
  it('books tickets, snapshots the price, and decreases seats', async () => {
    const { app, db, eventId, priceCents } = await seeded(10, 2500);
    const user = makeUser(db);

    const res = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set(bearer(user.token))
      .send({ tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      eventId,
      userId: user.id,
      tickets: 3,
      totalPriceCents: priceCents * 3,
      status: 'CONFIRMED',
    });
    expect(res.body.id).toEqual(expect.any(String));
    expect(res.body.bookedAt).toEqual(expect.any(String));

    const event = db.prepare('SELECT seats_available FROM events WHERE id = ?').get(eventId) as {
      seats_available: number;
    };
    expect(event.seats_available).toBe(7);
  });

  it('rejects zero tickets without changing seats', async () => {
    const { app, db, eventId } = await seeded();
    const user = makeUser(db);

    const res = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set(bearer(user.token))
      .send({ tickets: 0 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_TICKET_COUNT');
    const event = db.prepare('SELECT seats_available FROM events WHERE id = ?').get(eventId) as {
      seats_available: number;
    };
    expect(event.seats_available).toBe(10);
  });

  it('rejects negative and fractional ticket counts', async () => {
    const { app, db, eventId } = await seeded();
    const user = makeUser(db);

    const negative = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set(bearer(user.token))
      .send({ tickets: -2 });
    const fractional = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set(bearer(user.token))
      .send({ tickets: 1.5 });

    expect(negative.status).toBe(400);
    expect(fractional.status).toBe(400);
  });

  it('rejects more tickets than seats available without changing seats', async () => {
    const { app, db, eventId } = await seeded(2);
    const user = makeUser(db);

    const res = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set(bearer(user.token))
      .send({ tickets: 5 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('NOT_ENOUGH_SEATS');
    const event = db.prepare('SELECT seats_available FROM events WHERE id = ?').get(eventId) as {
      seats_available: number;
    };
    expect(event.seats_available).toBe(2);
  });

  it('rejects booking an event that has already started', async () => {
    const { app, db, admin, eventId } = await seeded();
    const user = makeUser(db);
    await request(app)
      .put(`/api/events/${eventId}`)
      .set(bearer(admin.token))
      .send({ startsAt: daysFromNow(-1) });

    const res = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set(bearer(user.token))
      .send({ tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('EVENT_STARTED');
  });

  it('returns 404 for an unknown event', async () => {
    const { app, db } = await seeded();
    const user = makeUser(db);

    const res = await request(app)
      .post('/api/events/does-not-exist/book')
      .set(bearer(user.token))
      .send({ tickets: 1 });

    expect(res.status).toBe(404);
  });

  it('requires authentication', async () => {
    const { app, eventId } = await seeded();

    const res = await request(app).post(`/api/events/${eventId}/book`).send({ tickets: 1 });

    expect(res.status).toBe(401);
  });

  it('does not oversell when two bookings race', async () => {
    const { app, db, eventId } = await seeded(5);
    const user = makeUser(db);

    const results = await Promise.all([
      request(app).post(`/api/events/${eventId}/book`).set(bearer(user.token)).send({ tickets: 3 }),
      request(app).post(`/api/events/${eventId}/book`).set(bearer(user.token)).send({ tickets: 3 }),
    ]);

    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(results.filter((r) => r.status === 400)).toHaveLength(1);
    const event = db.prepare('SELECT seats_available FROM events WHERE id = ?').get(eventId) as {
      seats_available: number;
    };
    expect(event.seats_available).toBe(2);
  });
});

describe('GET /api/bookings/me', () => {
  it('returns only the logged-in user bookings', async () => {
    const { app, db, eventId } = await seeded();
    const alice = makeUser(db, { email: 'alice@example.com' });
    const bob = makeUser(db, { email: 'bob@example.com' });

    await request(app).post(`/api/events/${eventId}/book`).set(bearer(alice.token)).send({ tickets: 1 });
    await request(app).post(`/api/events/${eventId}/book`).set(bearer(bob.token)).send({ tickets: 2 });

    const res = await request(app).get('/api/bookings/me').set(bearer(alice.token));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ userId: alice.id, eventId, tickets: 1 });
  });

  it('includes cancelled bookings with their status', async () => {
    const { app, db, eventId } = await seeded();
    const user = makeUser(db);
    const booking = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set(bearer(user.token))
      .send({ tickets: 1 });
    await request(app).post(`/api/bookings/${booking.body.id}/cancel`).set(bearer(user.token));

    const res = await request(app).get('/api/bookings/me').set(bearer(user.token));

    expect(res.body[0].status).toBe('CANCELLED');
  });

  it('requires authentication', async () => {
    const { app } = await seeded();

    const res = await request(app).get('/api/bookings/me');

    expect(res.status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  async function makeBooking() {
    const seededApp = await seeded();
    const user = makeUser(seededApp.db);
    const created = await request(seededApp.app)
      .post(`/api/events/${seededApp.eventId}/book`)
      .set(bearer(user.token))
      .send({ tickets: 4 });
    return { ...seededApp, user, bookingId: created.body.id as string };
  }

  it('cancels the booking and returns its tickets', async () => {
    const { app, db, eventId, bookingId, user } = await makeBooking();

    const res = await request(app).post(`/api/bookings/${bookingId}/cancel`).set(bearer(user.token));

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('CANCELLED');
    expect(res.body.cancelledAt).toEqual(expect.any(String));
    const event = db.prepare('SELECT seats_available FROM events WHERE id = ?').get(eventId) as {
      seats_available: number;
    };
    expect(event.seats_available).toBe(10);
  });

  it('rejects cancelling somebody else’s booking', async () => {
    const { app, db, bookingId } = await makeBooking();
    const stranger = makeUser(db, { email: 'stranger@example.com' });

    const res = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set(bearer(stranger.token));

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('rejects cancelling twice without returning seats twice', async () => {
    const { app, db, eventId, bookingId, user } = await makeBooking();

    await request(app).post(`/api/bookings/${bookingId}/cancel`).set(bearer(user.token));
    const res = await request(app).post(`/api/bookings/${bookingId}/cancel`).set(bearer(user.token));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_CANCELLED');
    const event = db.prepare('SELECT seats_available FROM events WHERE id = ?').get(eventId) as {
      seats_available: number;
    };
    expect(event.seats_available).toBe(10);
  });

  it('rejects cancellation after the event has started', async () => {
    const { app, db, admin, eventId, bookingId, user } = await makeBooking();
    await request(app)
      .put(`/api/events/${eventId}`)
      .set(bearer(admin.token))
      .send({ startsAt: daysFromNow(-1) });

    const res = await request(app).post(`/api/bookings/${bookingId}/cancel`).set(bearer(user.token));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    const booking = db.prepare('SELECT status FROM bookings WHERE id = ?').get(bookingId) as {
      status: string;
    };
    expect(booking.status).toBe('CONFIRMED');
  });

  it('returns 404 for an unknown booking', async () => {
    const { app, user } = await makeBooking();

    const res = await request(app)
      .post('/api/bookings/does-not-exist/cancel')
      .set(bearer(user.token));

    expect(res.status).toBe(404);
  });

  it('requires authentication', async () => {
    const { app, bookingId } = await makeBooking();

    const res = await request(app).post(`/api/bookings/${bookingId}/cancel`);

    expect(res.status).toBe(401);
  });
});
