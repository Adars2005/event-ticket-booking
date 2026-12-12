import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { errorHandler } from '../../src/middleware/error-handler';
import { makeTestApp } from '../helpers/test-app';

function fakeResponse() {
  const res = {
    status: vi.fn(),
    json: vi.fn(),
  };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
}

describe('errorHandler', () => {
  it('returns a generic 500 for an unexpected error', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = fakeResponse();

    errorHandler(
      new Error('boom'),
      {} as Request,
      res as unknown as Response,
      (() => undefined) as NextFunction,
    );

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong.' },
    });
    consoleSpy.mockRestore();
  });
});

describe('authenticate', () => {
  it('rejects an invalid token with 401', async () => {
    const { app } = makeTestApp();

    const res = await request(app).get('/api/events').set('Authorization', 'Bearer garbage');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
