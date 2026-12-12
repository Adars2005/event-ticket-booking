import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { eventPayload, makeTestApp, makeUser } from '../helpers/test-app';

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

afterEach(() => {
  delete process.env.VERCEL;
});

describe('Vercel cold-start session', () => {
  it('restores a token user whose row was lost, so booking still works', async () => {
    process.env.VERCEL = '1';
    const { app, db } = makeTestApp();
    const admin = makeUser(db, { role: 'ADMIN' });
    const user = makeUser(db, { email: 'lost@example.com' });

    const created = await request(app)
      .post('/api/events')
      .set(bearer(admin.token))
      .send(eventPayload());

    db.prepare('DELETE FROM users WHERE id = ?').run(user.id);

    const res = await request(app)
      .post(`/api/events/${created.body.id}/book`)
      .set(bearer(user.token))
      .send({ tickets: 1 });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('CONFIRMED');
    const restored = db.prepare('SELECT id, email FROM users WHERE id = ?').get(user.id) as {
      id: string;
      email: string;
    } | undefined;
    expect(restored?.email).toBe('lost@example.com');
  });

  it('returns a clear session error when the token user is missing locally', async () => {
    const { app, db } = makeTestApp();
    const admin = makeUser(db, { role: 'ADMIN' });
    const user = makeUser(db, { email: 'gone@example.com' });

    const created = await request(app)
      .post('/api/events')
      .set(bearer(admin.token))
      .send(eventPayload());

    db.prepare('DELETE FROM users WHERE id = ?').run(user.id);

    const res = await request(app)
      .post(`/api/events/${created.body.id}/book`)
      .set(bearer(user.token))
      .send({ tickets: 1 });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('SESSION_EXPIRED');
  });
});
