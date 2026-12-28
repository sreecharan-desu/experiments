import { createHash, randomBytes } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { Session, User } from '../database/entities';
import { verifyPassword } from './password';

const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

export interface AuthSession {
  token: string;
  username: string;
  expiresAt: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Session) private readonly sessions: Repository<Session>,
  ) {}

  async login(username: string, password: string): Promise<AuthSession> {
    const normalized = username.trim().toLowerCase();
    const user = await this.users.findOne({ where: { username: normalized } });
    const valid = user ? await verifyPassword(password, user.passwordHash) : false;
    if (!user || !valid) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_MS);
    await this.sessions.save(
      this.sessions.create({
        tokenHash: hashToken(token),
        userId: user.id,
        expiresAt,
      }),
    );

    return {
      token,
      username: user.username,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async authenticate(token: string): Promise<User | null> {
    if (!token) return null;
    const session = await this.sessions.findOne({
      where: { tokenHash: hashToken(token), expiresAt: MoreThan(new Date()) },
    });
    if (!session) return null;
    return this.users.findOne({ where: { id: session.userId } });
  }

  async logout(token: string): Promise<void> {
    if (!token) return;
    await this.sessions.delete({ tokenHash: hashToken(token) });
  }
}

export function bearerToken(header: string | string[] | undefined): string {
  const value = Array.isArray(header) ? header[0] : header;
  if (!value) return '';
  const match = /^Bearer\s+(.+)$/i.exec(value.trim());
  return match?.[1]?.trim() ?? '';
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
