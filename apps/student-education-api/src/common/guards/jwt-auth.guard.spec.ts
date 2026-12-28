import { UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  const ctx: any = { getHandler: () => null, getClass: () => null };

  it('lets @Public() routes through without a token', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(true) } as unknown as Reflector;
    expect(new JwtAuthGuard(reflector).canActivate(ctx)).toBe(true);
  });

  it('rejects when no user was resolved', () => {
    const guard = new JwtAuthGuard({} as Reflector);
    expect(() => guard.handleRequest(null, false, undefined)).toThrow(UnauthorizedException);
  });

  it('rethrows the underlying error from the strategy', () => {
    const guard = new JwtAuthGuard({} as Reflector);
    const err = new Error('boom');
    expect(() => guard.handleRequest(err, null, undefined)).toThrow(err);
  });

  it('returns the user when authentication succeeded', () => {
    const guard = new JwtAuthGuard({} as Reflector);
    const user = { id: 'u1' };
    expect(guard.handleRequest(null, user, undefined)).toBe(user);
  });
});
