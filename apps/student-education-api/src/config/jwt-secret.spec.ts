import { ConfigService } from '@nestjs/config';
import { requireJwtSecret } from './jwt-secret';

describe('requireJwtSecret', () => {
  const cfg = (value?: string) => ({ get: () => value }) as unknown as ConfigService;

  it('returns the configured secret', () => {
    expect(requireJwtSecret(cfg('s3cret-value'))).toBe('s3cret-value');
  });

  it('throws when the secret is missing or empty', () => {
    expect(() => requireJwtSecret(cfg(undefined))).toThrow(/JWT_SECRET/);
    expect(() => requireJwtSecret(cfg(''))).toThrow(/JWT_SECRET/);
  });
});
