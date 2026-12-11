import { Router } from 'express';
import type { Database } from '../../db/database';
import { asyncHandler } from '../../middleware/async-handler';
import { validate } from '../../middleware/validate';
import { UsersRepository } from '../users/users.repository';
import { loginSchema, registerSchema } from './auth.schemas';
import { AuthService } from './auth.service';

export function authRouter(db: Database): Router {
  const router = Router();
  const service = new AuthService(new UsersRepository(db));

  router.post(
    '/register',
    validate(registerSchema),
    asyncHandler((req, res) => {
      res.status(201).json(service.register(req.body));
    }),
  );

  router.post(
    '/login',
    validate(loginSchema),
    asyncHandler((req, res) => {
      res.json(service.login(req.body));
    }),
  );

  return router;
}
