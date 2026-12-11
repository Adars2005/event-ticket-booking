import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { makeTestApp } from '../helpers/test-app';

describe('POST /api/auth/register', () => {
  it('creates a user, stores a hashed password, and returns a JWT', async () => {
    const { app, db } = makeTestApp();

    const res = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'correct-horse',
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'USER',
    });
    expect(res.body.user.id).toEqual(expect.any(String));
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.token).toEqual(expect.any(String));

    const row = db
      .prepare('SELECT password_hash FROM users WHERE email = ?')
      .get('ada@example.com') as { password_hash: string } | undefined;
    expect(row?.password_hash).toBeTruthy();
    expect(row?.password_hash).not.toBe('correct-horse');
    expect(row!.password_hash.length).toBeGreaterThan(20);
  });

  it('rejects an invalid email with 400 VALIDATION_ERROR', async () => {
    const { app } = makeTestApp();

    const res = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'not-an-email',
      password: 'correct-horse',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a password shorter than 8 characters', async () => {
    const { app } = makeTestApp();

    const res = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'short',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a duplicate email with 409 EMAIL_TAKEN', async () => {
    const { app } = makeTestApp();
    const payload = {
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'correct-horse',
    };

    await request(app).post('/api/auth/register').send(payload);
    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });
});

describe('POST /api/auth/login', () => {
  async function registerUser() {
    const { app } = makeTestApp();
    await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'correct-horse',
    });
    return app;
  }

  it('returns a JWT and the user for valid credentials', async () => {
    const app = await registerUser();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'correct-horse' });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: 'ada@example.com', role: 'USER' });
  });

  it('rejects a wrong password with 401 INVALID_CREDENTIALS', async () => {
    const app = await registerUser();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('does not reveal whether an email is registered', async () => {
    const { app } = makeTestApp();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'whatever123' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects a malformed body with 400 VALIDATION_ERROR', async () => {
    const { app } = makeTestApp();

    const res = await request(app).post('/api/auth/login').send({ email: 'ada@example.com' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
