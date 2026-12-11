import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { eventPayload, makeTestApp, makeUser } from '../helpers/test-app';

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

function makeAdminApp() {
  const { app, db } = makeTestApp();
  const admin = makeUser(db, { role: 'ADMIN' });
  return { app, db, admin };
}

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const { app, admin } = makeAdminApp();

    const res = await request(app)
      .post('/api/events')
      .set(bearer(admin.token))
      .send(eventPayload());

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      code: 'EVT-001',
      name: 'Rock Concert',
      venue: 'City Hall',
      category: 'concert',
      priceCents: 2500,
      seatsAvailable: 100,
    });
    expect(res.body.id).toEqual(expect.any(String));
  });

  it('rejects an unauthenticated request with 401', async () => {
    const { app } = makeAdminApp();

    const res = await request(app).post('/api/events').send(eventPayload());

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects a normal user with 403', async () => {
    const { app, db } = makeTestApp();
    const user = makeUser(db);

    const res = await request(app).post('/api/events').set(bearer(user.token)).send(eventPayload());

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('rejects a duplicate event code with 409 CODE_TAKEN', async () => {
    const { app, admin } = makeAdminApp();

    await request(app).post('/api/events').set(bearer(admin.token)).send(eventPayload());
    const res = await request(app)
      .post('/api/events')
      .set(bearer(admin.token))
      .send(eventPayload({ name: 'Another Show' }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CODE_TAKEN');
    expect(res.body.error.message).toMatch(/code/i);
  });

  it('rejects an unknown category with 400 VALIDATION_ERROR', async () => {
    const { app, admin } = makeAdminApp();

    const res = await request(app)
      .post('/api/events')
      .set(bearer(admin.token))
      .send(eventPayload({ category: 'festival' }));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects negative price or seats with 400 VALIDATION_ERROR', async () => {
    const { app, admin } = makeAdminApp();

    const res = await request(app)
      .post('/api/events')
      .set(bearer(admin.token))
      .send(eventPayload({ priceCents: -10, seatsAvailable: -5 }));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/events', () => {
  it('returns only upcoming events', async () => {
    const { app, admin } = makeAdminApp();

    await request(app)
      .post('/api/events')
      .set(bearer(admin.token))
      .send(eventPayload({ code: 'FUTURE', startsAt: daysFromNow(5) }));
    await request(app)
      .post('/api/events')
      .set(bearer(admin.token))
      .send(eventPayload({ code: 'PAST', startsAt: daysFromNow(-5) }));

    const res = await request(app).get('/api/events').set(bearer(admin.token));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].code).toBe('FUTURE');
  });

  it('requires authentication', async () => {
    const { app } = makeAdminApp();

    const res = await request(app).get('/api/events');

    expect(res.status).toBe(401);
  });
});

describe('GET /api/events/search', () => {
  async function seeded() {
    const { app, admin } = makeAdminApp();
    await request(app)
      .post('/api/events')
      .set(bearer(admin.token))
      .send(eventPayload({ code: 'JAZZ-1', name: 'Midnight Jazz', venue: 'Blue Note', category: 'concert', priceCents: 3000, startsAt: daysFromNow(3) }));
    await request(app)
      .post('/api/events')
      .set(bearer(admin.token))
      .send(eventPayload({ code: 'DEV-1', name: 'Dev Conference', venue: 'Expo Centre', category: 'conference', priceCents: 9000, startsAt: daysFromNow(30) }));
    await request(app)
      .post('/api/events')
      .set(bearer(admin.token))
      .send(eventPayload({ code: 'OLD-1', name: 'Old Jazz Night', venue: 'Blue Note', category: 'concert', priceCents: 2000, startsAt: daysFromNow(-3) }));
    return { app, admin };
  }

  it('filters by name case-insensitively', async () => {
    const { app, admin } = await seeded();

    const res = await request(app).get('/api/events/search?name=jazz').set(bearer(admin.token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['JAZZ-1']);
  });

  it('filters by venue', async () => {
    const { app, admin } = await seeded();

    const res = await request(app).get('/api/events/search?venue=expo').set(bearer(admin.token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['DEV-1']);
  });

  it('filters by category', async () => {
    const { app, admin } = await seeded();

    const res = await request(app).get('/api/events/search?category=conference').set(bearer(admin.token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['DEV-1']);
  });

  it('filters by date range', async () => {
    const { app, admin } = await seeded();

    const res = await request(app)
      .get(`/api/events/search?from=${daysFromNow(1)}&to=${daysFromNow(10)}`)
      .set(bearer(admin.token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['JAZZ-1']);
  });

  it('filters by price range in cents', async () => {
    const { app, admin } = await seeded();

    const res = await request(app)
      .get('/api/events/search?minPrice=8000&maxPrice=10000')
      .set(bearer(admin.token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['DEV-1']);
  });

  it('never returns past events', async () => {
    const { app, admin } = await seeded();

    const res = await request(app).get('/api/events/search').set(bearer(admin.token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).not.toContain('OLD-1');
  });
});

describe('PUT /api/events/:id', () => {
  async function createEvent() {
    const { app, db, admin } = makeAdminApp();
    const created = await request(app).post('/api/events').set(bearer(admin.token)).send(eventPayload());
    return { app, db, admin, id: created.body.id as string };
  }

  it('lets an admin update an event', async () => {
    const { app, admin, id } = await createEvent();

    const res = await request(app)
      .put(`/api/events/${id}`)
      .set(bearer(admin.token))
      .send(eventPayload({ name: 'New Name', venue: 'New Venue', priceCents: 4200 }));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'New Name', venue: 'New Venue', priceCents: 4200 });
  });

  it('allows updating an event with its own code', async () => {
    const { app, admin, id } = await createEvent();

    const res = await request(app)
      .put(`/api/events/${id}`)
      .set(bearer(admin.token))
      .send(eventPayload({ name: 'Renamed' }));

    expect(res.status).toBe(200);
  });

  it('rejects changing to a code used by another event', async () => {
    const { app, admin, id } = await createEvent();
    await request(app)
      .post('/api/events')
      .set(bearer(admin.token))
      .send(eventPayload({ code: 'TAKEN' }));

    const res = await request(app)
      .put(`/api/events/${id}`)
      .set(bearer(admin.token))
      .send(eventPayload({ code: 'TAKEN' }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CODE_TAKEN');
  });

  it('rejects a non-admin update with 403', async () => {
    const { app, db, id } = await createEvent();
    const user = makeUser(db);

    const res = await request(app).put(`/api/events/${id}`).set(bearer(user.token)).send(eventPayload());

    expect(res.status).toBe(403);
  });

  it('returns 404 for an unknown event', async () => {
    const { app, admin } = makeAdminApp();

    const res = await request(app)
      .put('/api/events/does-not-exist')
      .set(bearer(admin.token))
      .send(eventPayload());

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const { app, admin } = makeAdminApp();
    const created = await request(app).post('/api/events').set(bearer(admin.token)).send(eventPayload());

    const res = await request(app).delete(`/api/events/${created.body.id}`).set(bearer(admin.token));

    expect(res.status).toBe(204);
    const list = await request(app).get('/api/events').set(bearer(admin.token));
    expect(list.body).toHaveLength(0);
  });

  it('rejects a non-admin delete with 403', async () => {
    const { app, db, admin } = makeAdminApp();
    const user = makeUser(db);
    const created = await request(app).post('/api/events').set(bearer(admin.token)).send(eventPayload());

    const res = await request(app).delete(`/api/events/${created.body.id}`).set(bearer(user.token));

    expect(res.status).toBe(403);
  });

  it('returns 404 for an unknown event', async () => {
    const { app, admin } = makeAdminApp();

    const res = await request(app).delete('/api/events/does-not-exist').set(bearer(admin.token));

    expect(res.status).toBe(404);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats to an event', async () => {
    const { app, admin } = makeAdminApp();
    const created = await request(app).post('/api/events').set(bearer(admin.token)).send(eventPayload({ seatsAvailable: 10 }));

    const res = await request(app)
      .post(`/api/events/${created.body.id}/add-seats`)
      .set(bearer(admin.token))
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(60);
  });

  it('rejects zero or negative seats', async () => {
    const { app, admin } = makeAdminApp();
    const created = await request(app).post('/api/events').set(bearer(admin.token)).send(eventPayload());

    const res = await request(app)
      .post(`/api/events/${created.body.id}/add-seats`)
      .set(bearer(admin.token))
      .send({ seats: 0 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a non-admin request with 403', async () => {
    const { app, db, admin } = makeAdminApp();
    const user = makeUser(db);
    const created = await request(app).post('/api/events').set(bearer(admin.token)).send(eventPayload());

    const res = await request(app)
      .post(`/api/events/${created.body.id}/add-seats`)
      .set(bearer(user.token))
      .send({ seats: 5 });

    expect(res.status).toBe(403);
  });
});
