import type { DataSource } from 'typeorm';
import { hashPassword } from './password';

/** Local demo sign-in. The password is public on purpose so the UI can be opened immediately. */
export const DEMO_USERNAME = 'vendor';
export const DEMO_PASSWORD = 'catalog-demo';

export async function upsertDemoUser(dataSource: DataSource): Promise<void> {
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  await dataSource.query(
    `INSERT INTO users (username, password_hash)
     VALUES ($1, $2)
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    [DEMO_USERNAME, passwordHash],
  );
}
