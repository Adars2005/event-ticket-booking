import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { forbidden, unauthorized } from '../errors/app-error';
import type { Role } from '../modules/users/users.repository';

export interface AuthPayload {
  sub: string;
  email: string;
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

export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.header('Authorization');
  if (!header?.startsWith('Bearer ')) {
    next(unauthorized('UNAUTHORIZED', 'Authentication required'));
    return;
  }

  try {
    req.auth = jwt.verify(header.slice('Bearer '.length), config.jwtSecret) as AuthPayload;
    next();
  } catch {
    next(unauthorized('UNAUTHORIZED', 'Invalid or expired token'));
  }
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.auth?.role !== 'ADMIN') {
    next(forbidden('FORBIDDEN', 'Admin access required'));
    return;
  }
  next();
};
