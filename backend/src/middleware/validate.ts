import type { RequestHandler } from 'express';
import type { ZodSchema } from 'zod';
import { badRequest } from '../errors/app-error';

/** Validates a request part with Zod and replaces it with the parsed values. */
export function validate<T extends ZodSchema>(
  schema: T,
  source: 'body' | 'query' | 'params' = 'body',
): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues
        .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
        .join('; ');
      next(badRequest('VALIDATION_ERROR', `Invalid request — ${details}`));
      return;
    }
    (req as unknown as Record<string, unknown>)[source] = result.data;
    next();
  };
}
