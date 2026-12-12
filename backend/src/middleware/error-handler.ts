import type { ErrorRequestHandler } from 'express';
import { AppError } from '../errors/app-error';

/** Turns every error into the same JSON shape: { error: { code, message } }. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
    return;
  }

  if (
    err &&
    typeof err === 'object' &&
    'errcode' in err &&
    Number((err as { errcode: unknown }).errcode) === 787
  ) {
    res.status(401).json({
      error: { code: 'SESSION_EXPIRED', message: 'Your session is no longer valid — please log in again.' },
    });
    return;
  }

  if (
    err &&
    typeof err === 'object' &&
    'code' in err &&
    String((err as { code: unknown }).code).startsWith('SQLITE_CONSTRAINT')
  ) {
    res.status(409).json({
      error: { code: 'CONFLICT', message: 'A record with these values already exists.' },
    });
    return;
  }

  console.error(err);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong.' } });
};
