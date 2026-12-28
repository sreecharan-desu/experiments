import { neon } from "@neondatabase/serverless";
import { v4 as uuidv4 } from "uuid";

export type Purchase = {
  id: string;
  email: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  amount: number;
  product_slug: string;
  created_at: string;
};

let sqlClient: ReturnType<typeof neon> | null = null;
let schemaReady: Promise<void> | null = null;

function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (!sqlClient) {
    sqlClient = neon(url);
  }
  return sqlClient;
}

function firstRow<T>(rows: unknown): T | undefined {
  if (!Array.isArray(rows) || rows.length === 0) return undefined;
  return rows[0] as T;
}

function launchSpotsSoldFallback(): number {
  const n = Number(process.env.LAUNCH_SPOTS_SOLD ?? 0);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

async function ensureSchema() {
  const sql = getSql();
  await sql`CREATE EXTENSION IF NOT EXISTS pgcrypto`;
  await sql`
    CREATE TABLE IF NOT EXISTS purchases (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      razorpay_order_id TEXT NOT NULL UNIQUE,
      razorpay_payment_id TEXT NOT NULL UNIQUE,
      amount INTEGER NOT NULL,
      product_slug TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS library_variables (
      payment_id TEXT PRIMARY KEY,
      variables JSONB NOT NULL DEFAULT '{}',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS verification_token (
      identifier TEXT NOT NULL,
      expires TIMESTAMPTZ NOT NULL,
      token TEXT NOT NULL,
      PRIMARY KEY (identifier, token)
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(255),
      email VARCHAR(255) UNIQUE,
      "emailVerified" TIMESTAMPTZ,
      image TEXT,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  // Migrate older tables that predate the createdAt column, and backfill it
  // from the verification timestamp so existing members keep a sensible join date.
  await sql`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
  `;
  await sql`
    UPDATE users
    SET "createdAt" = "emailVerified"
    WHERE "emailVerified" IS NOT NULL AND "createdAt" > "emailVerified"
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS accounts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      "userId" UUID NOT NULL,
      type VARCHAR(255) NOT NULL,
      provider VARCHAR(255) NOT NULL,
      "providerAccountId" VARCHAR(255) NOT NULL,
      refresh_token TEXT,
      access_token TEXT,
      expires_at BIGINT,
      id_token TEXT,
      scope TEXT,
      session_state TEXT,
      token_type TEXT
    )
  `;
  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS accounts_provider_account_idx
    ON accounts (provider, "providerAccountId")
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS sessions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      "userId" UUID NOT NULL,
      expires TIMESTAMPTZ NOT NULL,
      "sessionToken" VARCHAR(255) NOT NULL UNIQUE
    )
  `;
}

async function withDb<T>(fn: () => Promise<T>): Promise<T> {
  if (!schemaReady) {
    schemaReady = ensureSchema();
  }
  await schemaReady;
  return fn();
}

export async function ensureDatabaseReady(): Promise<void> {
  if (!schemaReady) {
    schemaReady = ensureSchema();
  }
  await schemaReady;
}

export async function createPurchase(
  data: Omit<Purchase, "id" | "created_at">
): Promise<string> {
  return withDb(async () => {
    const sql = getSql();
    const id = uuidv4();
    await sql`
      INSERT INTO purchases (
        id,
        email,
        razorpay_order_id,
        razorpay_payment_id,
        amount,
        product_slug
      )
      VALUES (
        ${id},
        ${data.email},
        ${data.razorpay_order_id},
        ${data.razorpay_payment_id},
        ${data.amount},
        ${data.product_slug}
      )
    `;
    return id;
  });
}

export async function getPurchaseByPaymentId(
  paymentId: string
): Promise<Purchase | undefined> {
  return withDb(async () => {
    const sql = getSql();
    const rows = await sql`
      SELECT
        id,
        email,
        razorpay_order_id,
        razorpay_payment_id,
        amount,
        product_slug,
        created_at::text AS created_at
      FROM purchases
      WHERE razorpay_payment_id = ${paymentId}
      LIMIT 1
    `;
    return firstRow<Purchase>(rows);
  });
}

export async function getPurchaseByOrderId(
  orderId: string
): Promise<Purchase | undefined> {
  return withDb(async () => {
    const sql = getSql();
    const rows = await sql`
      SELECT
        id,
        email,
        razorpay_order_id,
        razorpay_payment_id,
        amount,
        product_slug,
        created_at::text AS created_at
      FROM purchases
      WHERE razorpay_order_id = ${orderId}
      LIMIT 1
    `;
    return firstRow<Purchase>(rows);
  });
}

export async function getLatestPurchaseByEmailAndProduct(
  email: string,
  productSlug: string
): Promise<Purchase | undefined> {
  return withDb(async () => {
    const sql = getSql();
    const normalized = email.trim().toLowerCase();
    const rows = await sql`
      SELECT
        id,
        email,
        razorpay_order_id,
        razorpay_payment_id,
        amount,
        product_slug,
        created_at::text AS created_at
      FROM purchases
      WHERE lower(email) = ${normalized}
        AND product_slug = ${productSlug}
      ORDER BY created_at DESC
      LIMIT 1
    `;
    return firstRow<Purchase>(rows);
  });
}

export async function hasValidPurchase(
  paymentId: string,
  productSlug: string
): Promise<boolean> {
  const purchase = await getPurchaseByPaymentId(paymentId);
  return purchase?.product_slug === productSlug;
}

export async function countPurchasesForProduct(
  productSlug: string
): Promise<number> {
  if (!process.env.DATABASE_URL) {
    return launchSpotsSoldFallback();
  }
  try {
    const sql = getSql();
    const rows = await sql`
      SELECT COUNT(*)::int AS count
      FROM purchases
      WHERE product_slug = ${productSlug}
    `;
    return Number(firstRow<{ count: number }>(rows)?.count ?? 0);
  } catch {
    return launchSpotsSoldFallback();
  }
}

export type AccountUser = {
  id: number;
  name: string | null;
  email: string | null;
  emailVerified: string | null;
  image: string | null;
  createdAt: string | null;
};

export async function getUserByEmail(
  email: string
): Promise<AccountUser | undefined> {
  return withDb(async () => {
    const sql = getSql();
    const normalized = email.trim().toLowerCase();
    const rows = await sql`
      SELECT
        id,
        name,
        email,
        "emailVerified"::text AS "emailVerified",
        image,
        "createdAt"::text AS "createdAt"
      FROM users
      WHERE lower(email) = ${normalized}
      LIMIT 1
    `;
    return firstRow<AccountUser>(rows);
  });
}

/** OAuth providers linked to a user (e.g. "github", "google"). */
export async function getLinkedProviders(userId: number): Promise<string[]> {
  return withDb(async () => {
    const sql = getSql();
    const rows = await sql`
      SELECT DISTINCT provider
      FROM accounts
      WHERE "userId" = ${userId}
    `;
    if (!Array.isArray(rows)) return [];
    return rows.map((r) => String((r as { provider: string }).provider));
  });
}

export async function getPurchasesByEmail(email: string): Promise<Purchase[]> {
  return withDb(async () => {
    const sql = getSql();
    const normalized = email.trim().toLowerCase();
    const rows = await sql`
      SELECT
        id,
        email,
        razorpay_order_id,
        razorpay_payment_id,
        amount,
        product_slug,
        created_at::text AS created_at
      FROM purchases
      WHERE lower(email) = ${normalized}
      ORDER BY created_at DESC
    `;
    return Array.isArray(rows) ? (rows as Purchase[]) : [];
  });
}

export async function getLibraryVariables(
  paymentId: string
): Promise<unknown> {
  return withDb(async () => {
    const sql = getSql();
    const rows = await sql`
      SELECT variables
      FROM library_variables
      WHERE payment_id = ${paymentId}
      LIMIT 1
    `;
    const raw = firstRow<{ variables: unknown }>(rows)?.variables;
    if (!raw || typeof raw !== "object") return {};
    return raw;
  });
}

export async function saveLibraryVariables(
  paymentId: string,
  variables: unknown
): Promise<void> {
  return withDb(async () => {
    const sql = getSql();
    await sql`
      INSERT INTO library_variables (payment_id, variables, updated_at)
      VALUES (${paymentId}, ${JSON.stringify(variables)}, NOW())
      ON CONFLICT (payment_id)
      DO UPDATE SET
        variables = EXCLUDED.variables,
        updated_at = NOW()
    `;
  });
}
