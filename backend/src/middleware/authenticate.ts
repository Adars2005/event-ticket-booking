import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import type { Database } from '../db/database';
import { forbidden, unauthorized } from '../errors/app-error';
import { UsersRepository, type Role } from '../modules/users/users.repository';

export interface AuthPayload {
  sub: string;
  email: string;
  name?: string;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

/**
 * Vercel functions have an ephemeral filesystem: a cold start wipes the
 * SQLite file, so a valid JWT can point at a user row that no longer exists.
 * On Vercel we recreate that user from the token to keep sessions working.
 */
export function authenticate(db: Database): RequestHandler {
  return (req, _res, next) => {
    const header = req.header('Authorization');
    if (!header?.startsWith('Bearer ')) {
      next(unauthorized('UNAUTHORIZED', 'Authentication required'));
      return;
    }

    try {
      const payload = jwt.verify(header.slice('Bearer '.length), config.jwtSecret) as AuthPayload;
      req.auth = payload;

      if (process.env.VERCEL) {
        const users = new UsersRepository(db);
        if (!users.findById(payload.sub)) {
          users.createFromToken({
            id: payload.sub,
            name: payload.name ?? 'Demo User',
            email: payload.email,
            role: payload.role,
          });
        }
      }
      next();
    } catch {
      next(unauthorized('UNAUTHORIZED', 'Invalid or expired token'));
    }
  };
}

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.auth?.role !== 'ADMIN') {
    next(forbidden('FORBIDDEN', 'Admin access required'));
    return;
  }
  next();
};
