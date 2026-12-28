import 'dotenv/config';
import { Client } from 'pg';
import { loadConfig } from '../src/shared/config';

/**
 * Destructive local helper: drops and recreates the public schema so the
 * migration can run against an empty database. Never use on production data.
 */
async function main(): Promise<void> {
  const config = loadConfig();
  const client = new Client({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password || undefined,
    database: config.db.name,
  });

  await client.connect();
  try {
    await client.query('DROP SCHEMA public CASCADE');
    await client.query('CREATE SCHEMA public');
    console.log(`Reset schema in database "${config.db.name}".`);
    console.log('Next: npm run seed');
  } finally {
    await client.end();
  }
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
