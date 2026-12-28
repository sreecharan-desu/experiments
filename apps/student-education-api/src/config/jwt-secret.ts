import { ConfigService } from '@nestjs/config';

/** Returns JWT_SECRET or fails fast; there is deliberately no built-in fallback. */
export function requireJwtSecret(config: ConfigService): string {
  const secret = config.get<string>('JWT_SECRET');
  if (!secret) {
    throw new Error('JWT_SECRET is not set. Define it in the environment (see .env.example).');
  }
  return secret;
}
