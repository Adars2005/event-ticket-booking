import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../../config/env';
import { conflict, unauthorized } from '../../errors/app-error';
import { toPublicUser, UsersRepository, type PublicUser, type UserRow } from '../users/users.repository';
import type { LoginInput, RegisterInput } from './auth.schemas';

export interface AuthResult {
  user: PublicUser;
  token: string;
}

/** Authentication business rules, independent of HTTP. */
export class AuthService {
  constructor(private readonly users: UsersRepository) {}

  register(input: RegisterInput): AuthResult {
    if (this.users.findByEmail(input.email)) {
      throw conflict('EMAIL_TAKEN', 'An account with this email already exists.');
    }

    const passwordHash = bcrypt.hashSync(input.password, 10);
    let row: UserRow;
    try {
      row = this.users.create({
        name: input.name,
        email: input.email,
        passwordHash,
        role: 'USER',
      });
    } catch (error) {
      if (String((error as { code?: string }).code ?? '').startsWith('SQLITE_CONSTRAINT')) {
        throw conflict('EMAIL_TAKEN', 'An account with this email already exists.');
      }
      throw error;
    }

    return { user: toPublicUser(row), token: this.signToken(row) };
  }

  login(input: LoginInput): AuthResult {
    const row = this.users.findByEmail(input.email);

    // Same error whether the email exists or not — no account enumeration.
    if (!row || !bcrypt.compareSync(input.password, row.password_hash)) {
      throw unauthorized('INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    return { user: toPublicUser(row), token: this.signToken(row) };
  }

  private signToken(row: UserRow): string {
    return jwt.sign(
      { sub: row.id, name: row.name, email: row.email, role: row.role },
      config.jwtSecret,
      { expiresIn: '7d' },
    );
  }
}
