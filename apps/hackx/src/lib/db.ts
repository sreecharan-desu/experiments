import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { sanitizeEnv } from "@/lib/log";

function neonUrl() {
  const raw = sanitizeEnv(process.env.NEON) || sanitizeEnv(process.env.DATABASE_URL);
  if (!raw) throw new Error("NEON is not set");
  const url = new URL(raw);
  url.searchParams.delete("channel_binding");
  return url.toString();
}

let client: NeonQueryFunction<false, false> | null = null;
let schemaReady: Promise<void> | null = null;

/** Bump when adding tables or columns so warm instances skip the DDL pass. */
const SCHEMA_VERSION = 1;

export function sql() {
  if (!client) client = neon(neonUrl());
  return client;
}

export async function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const query = sql();
      try {
        const rows = await query`SELECT version FROM schema_meta WHERE id = 'hackx' LIMIT 1`;
        if (Number((rows[0] as { version?: number } | undefined)?.version) >= SCHEMA_VERSION) return;
      } catch {
        // First boot, or schema_meta is not there yet.
      }
      await query`
        CREATE TABLE IF NOT EXISTS user_sessions (
          user_id TEXT PRIMARY KEY,
          sid TEXT NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await query`
        CREATE TABLE IF NOT EXISTS purchases (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL,
          course_id TEXT NOT NULL,
          payment_id TEXT,
          order_id TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          UNIQUE (email, course_id)
        )
      `;
      await query`
        CREATE TABLE IF NOT EXISTS videos (
          id TEXT PRIMARY KEY,
          course_id TEXT NOT NULL,
          title TEXT NOT NULL,
          slug TEXT NOT NULL,
          is_free BOOLEAN NOT NULL DEFAULT false,
          status TEXT NOT NULL,
          source_key TEXT,
          hls_prefix TEXT,
          error TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          UNIQUE (course_id, slug)
        )
      `;
      await query`
        CREATE TABLE IF NOT EXISTS video_jobs (
          id TEXT PRIMARY KEY,
          video_id TEXT NOT NULL,
          status TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          started_at TIMESTAMPTZ,
          finished_at TIMESTAMPTZ,
          error TEXT
        )
      `;
      await query`
        CREATE TABLE IF NOT EXISTS admins (
          email TEXT PRIMARY KEY,
          added_by TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await query`ALTER TABLE purchases ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ`;
      await query`ALTER TABLE purchases ADD COLUMN IF NOT EXISTS refund_id TEXT`;
      await query`ALTER TABLE purchases ADD COLUMN IF NOT EXISTS keep_access BOOLEAN NOT NULL DEFAULT false`;
      await query`
        CREATE UNIQUE INDEX IF NOT EXISTS purchases_payment_id_key
        ON purchases (payment_id)
        WHERE payment_id IS NOT NULL
      `;
      await query`ALTER TABLE videos ADD COLUMN IF NOT EXISTS thumb_key TEXT`;
      await query`ALTER TABLE videos ADD COLUMN IF NOT EXISTS duration_sec INTEGER`;
      await query`ALTER TABLE videos ADD COLUMN IF NOT EXISTS sort_order INTEGER`;
      await query`ALTER TABLE videos ADD COLUMN IF NOT EXISTS progress_pct INTEGER`;
      await query`ALTER TABLE videos ADD COLUMN IF NOT EXISTS progress_label TEXT`;
      await query`ALTER TABLE videos ADD COLUMN IF NOT EXISTS week INTEGER`;
      await query`
        UPDATE videos
        SET week = 1
        WHERE week IS NULL OR week < 1
      `;
      await query`
        CREATE TABLE IF NOT EXISTS course_weeks (
          course_id TEXT NOT NULL,
          week INTEGER NOT NULL,
          title TEXT NOT NULL DEFAULT '',
          PRIMARY KEY (course_id, week)
        )
      `;
      await query`
        INSERT INTO course_weeks (course_id, week, title)
        SELECT DISTINCT course_id, week, ''
        FROM videos
        WHERE week IS NOT NULL
        ON CONFLICT (course_id, week) DO NOTHING
      `;
      await query`
        UPDATE videos
        SET sort_order = EXTRACT(EPOCH FROM created_at)::int
        WHERE sort_order IS NULL
      `;
      await query`
        CREATE TABLE IF NOT EXISTS lesson_progress (
          email TEXT NOT NULL,
          video_id TEXT NOT NULL,
          course_id TEXT NOT NULL,
          position_sec INTEGER NOT NULL DEFAULT 0,
          completed_at TIMESTAMPTZ,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          PRIMARY KEY (email, video_id)
        )
      `;
      await query`
        CREATE TABLE IF NOT EXISTS catalog_meta (
          id TEXT PRIMARY KEY,
          revision INTEGER NOT NULL DEFAULT 1,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await query`
        CREATE TABLE IF NOT EXISTS course_prices (
          course_id TEXT PRIMARY KEY,
          launch_price_inr INTEGER NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await query`
        CREATE TABLE IF NOT EXISTS coupons (
          code TEXT PRIMARY KEY,
          percent INTEGER NOT NULL,
          usage_limit INTEGER NOT NULL,
          active BOOLEAN NOT NULL DEFAULT true,
          featured BOOLEAN NOT NULL DEFAULT false,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await query`
        CREATE TABLE IF NOT EXISTS syllabi (
          track TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          note TEXT NOT NULL DEFAULT '',
          topics TEXT NOT NULL DEFAULT '[]',
          projects TEXT NOT NULL DEFAULT '[]',
          resources TEXT NOT NULL DEFAULT '[]',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await query`ALTER TABLE course_prices ADD COLUMN IF NOT EXISTS whatsapp_url TEXT NOT NULL DEFAULT ''`;
      await query`ALTER TABLE course_prices ADD COLUMN IF NOT EXISTS whatsapp_enabled BOOLEAN NOT NULL DEFAULT true`;
      await query`
        CREATE TABLE IF NOT EXISTS referral_settings (
          id TEXT PRIMARY KEY,
          enabled BOOLEAN NOT NULL DEFAULT false,
          referee_enabled BOOLEAN NOT NULL DEFAULT true,
          referrer_enabled BOOLEAN NOT NULL DEFAULT true,
          credit_spend_enabled BOOLEAN NOT NULL DEFAULT true,
          referee_kind TEXT NOT NULL DEFAULT 'percent',
          referee_value INTEGER NOT NULL DEFAULT 10,
          referrer_kind TEXT NOT NULL DEFAULT 'percent',
          referrer_value INTEGER NOT NULL DEFAULT 10,
          stack_with_coupon BOOLEAN NOT NULL DEFAULT false,
          cookie_days INTEGER NOT NULL DEFAULT 30,
          max_uses_per_code INTEGER,
          max_credit_inr INTEGER,
          first_purchase_only BOOLEAN NOT NULL DEFAULT false,
          min_paid_inr INTEGER NOT NULL DEFAULT 1,
          allow_self BOOLEAN NOT NULL DEFAULT false,
          revision INTEGER NOT NULL DEFAULT 1,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await query`
        INSERT INTO referral_settings (id)
        VALUES ('default')
        ON CONFLICT (id) DO NOTHING
      `;
      await query`
        CREATE TABLE IF NOT EXISTS referral_codes (
          code TEXT PRIMARY KEY,
          email TEXT NOT NULL,
          active BOOLEAN NOT NULL DEFAULT true,
          note TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await query`CREATE INDEX IF NOT EXISTS referral_codes_email_idx ON referral_codes (email)`;
      await query`
        CREATE TABLE IF NOT EXISTS referral_conversions (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL UNIQUE,
          payment_id TEXT,
          referee_email TEXT NOT NULL,
          referrer_email TEXT NOT NULL,
          code TEXT NOT NULL,
          course_id TEXT NOT NULL,
          paid_inr INTEGER NOT NULL,
          referee_discount_inr INTEGER NOT NULL DEFAULT 0,
          referrer_credit_inr INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'credited',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await query`
        CREATE INDEX IF NOT EXISTS referral_conversions_referrer_idx
        ON referral_conversions (referrer_email, created_at DESC)
      `;
      await query`
        CREATE TABLE IF NOT EXISTS credit_ledger (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL,
          amount_inr INTEGER NOT NULL,
          kind TEXT NOT NULL,
          order_id TEXT,
          note TEXT NOT NULL DEFAULT '',
          admin_email TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await query`CREATE INDEX IF NOT EXISTS credit_ledger_email_idx ON credit_ledger (email, created_at DESC)`;
      await query`
        CREATE UNIQUE INDEX IF NOT EXISTS credit_ledger_kind_order_email_key
        ON credit_ledger (kind, order_id, email)
        WHERE order_id IS NOT NULL
      `;
      await query`
        CREATE TABLE IF NOT EXISTS lesson_comments (
          id TEXT PRIMARY KEY,
          video_id TEXT NOT NULL,
          course_id TEXT NOT NULL,
          parent_id TEXT REFERENCES lesson_comments (id) ON DELETE CASCADE,
          depth INTEGER NOT NULL DEFAULT 0,
          email TEXT NOT NULL,
          author_name TEXT NOT NULL DEFAULT '',
          author_image TEXT,
          author_is_admin BOOLEAN NOT NULL DEFAULT false,
          body TEXT NOT NULL,
          edited_at TIMESTAMPTZ,
          deleted_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await query`
        CREATE INDEX IF NOT EXISTS lesson_comments_video_idx
        ON lesson_comments (video_id, created_at)
      `;
      await query`CREATE INDEX IF NOT EXISTS lesson_comments_parent_idx ON lesson_comments (parent_id)`;
      await query`
        CREATE TABLE IF NOT EXISTS comment_likes (
          comment_id TEXT NOT NULL REFERENCES lesson_comments (id) ON DELETE CASCADE,
          email TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          PRIMARY KEY (comment_id, email)
        )
      `;
      await query`CREATE INDEX IF NOT EXISTS comment_likes_comment_idx ON comment_likes (comment_id)`;
      await query`
        CREATE TABLE IF NOT EXISTS schema_meta (
          id TEXT PRIMARY KEY,
          version INTEGER NOT NULL
        )
      `;
      await query`
        INSERT INTO schema_meta (id, version)
        VALUES ('hackx', ${SCHEMA_VERSION})
        ON CONFLICT (id) DO UPDATE SET version = EXCLUDED.version
      `;
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
}
