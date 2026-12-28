import { Test } from '@nestjs/testing';
import { ValidationPipe } from '@nestjs/common';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { randomBytes } from 'node:crypto';
import * as bcrypt from 'bcryptjs';

// HTTP-level tests over the real module graph (guards, pipes, filters, JWT)
// with Prisma replaced by an in-memory mock, so no database is needed.

const password = randomBytes(12).toString('hex');
process.env.JWT_SECRET = randomBytes(32).toString('hex');
process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/unused';
process.env.NODE_ENV = 'test';

import { AppModule } from './app.module';
import { PrismaService } from './prisma/prisma.service';

const ANNOUNCEMENT_ID = '3f2b8f0e-6d0e-4a52-9a53-0c7d1b0f2a11';

describe('HTTP API (mocked database)', () => {
  let app: NestFastifyApplication;
  const student = {
    id: 'student-1',
    email: 'kid@example.test',
    fullName: 'Test Student',
    passwordHash: bcrypt.hashSync(password, 4),
    avatarUrl: null,
    classLevel: 8,
    board: 'AP',
    medium: 'English',
    academicYear: '2026-2027',
    isActive: true,
  };
  const prismaMock = {
    student: {
      findUnique: jest.fn(async ({ where }: any) =>
        where.email === student.email || where.id === student.id ? student : null,
      ),
    },
    announcement: { findUnique: jest.fn() },
    announcementRead: { upsert: jest.fn() },
    $connect: jest.fn(),
    $disconnect: jest.fn(),
  };

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
  });

  const login = (body: object) =>
    app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: body });

  async function token() {
    const res = await login({ email: student.email, password });
    return JSON.parse(res.body).accessToken as string;
  }

  it('rejects protected routes without a token', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/auth/me' });
    expect(res.statusCode).toBe(401);
  });

  it('rejects a malformed token', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: 'Bearer not.a.jwt' },
    });
    expect(res.statusCode).toBe(401);
  });

  it('logs in and returns a profile without the password hash', async () => {
    const res = await login({ email: student.email, password });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.accessToken).toEqual(expect.any(String));
    expect(body.student.passwordHash).toBeUndefined();
    expect(res.body).not.toContain(student.passwordHash);
  });

  it('returns a generic 401 for a wrong password', async () => {
    const res = await login({ email: student.email, password: `${password}x` });
    expect(res.statusCode).toBe(401);
    expect(JSON.parse(res.body).message).toBe('Invalid email or password');
  });

  it('returns 400 for an invalid email or unknown fields', async () => {
    expect((await login({ email: 'nope', password })).statusCode).toBe(400);
    expect((await login({ email: student.email, password, extra: 1 })).statusCode).toBe(400);
  });

  it('serves /auth/me for a valid token', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: `Bearer ${await token()}` },
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).id).toBe(student.id);
    expect(JSON.parse(res.body).isActive).toBeUndefined();
  });

  it('rejects a valid token once the student is deactivated', async () => {
    const t = await token();
    prismaMock.student.findUnique.mockResolvedValueOnce({ ...student, isActive: false });
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: `Bearer ${t}` },
    });
    expect(res.statusCode).toBe(401);
  });

  it('returns 400 (not 500) for a non-UUID announcement id', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/v1/announcements/not-a-uuid/read',
      headers: { authorization: `Bearer ${await token()}` },
    });
    expect(res.statusCode).toBe(400);
    expect(prismaMock.announcement.findUnique).not.toHaveBeenCalled();
  });

  it('returns 404 for an unknown announcement', async () => {
    prismaMock.announcement.findUnique.mockResolvedValueOnce(null);
    const res = await app.inject({
      method: 'PATCH',
      url: `/api/v1/announcements/${ANNOUNCEMENT_ID}/read`,
      headers: { authorization: `Bearer ${await token()}` },
    });
    expect(res.statusCode).toBe(404);
  });
});
