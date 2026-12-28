import { Pool, neonConfig } from "@neondatabase/serverless";

let pool: Pool | undefined;

export function getNeonAuthPool(connectionString: string): Pool {
  // HTTP fetch mode — no `ws` package needed on Vercel/serverless.
  neonConfig.poolQueryViaFetch = true;
  pool ??= new Pool({ connectionString });
  return pool;
}
