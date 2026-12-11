import type { NextFunction, Request, RequestHandler, Response } from 'express';

/** Forwards rejected promises to Express's centralized error handler. */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => unknown | Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
