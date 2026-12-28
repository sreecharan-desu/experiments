import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { ensureSchema, sql } from "@/lib/db";
import { sanitizeEnv } from "@/lib/log";
import { memoTtl } from "@/lib/memo";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function envAdminEmails() {
  return sanitizeEnv(process.env.ADMIN_EMAILS)
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

async function storedAdminEmails() {
  await ensureSchema();
  const query = sql();
  const rows = await query`SELECT email FROM admins ORDER BY created_at ASC`;
  return rows
    .map((row) => (typeof row.email === "string" ? row.email : ""))
    .filter(Boolean);
}

const adminMemo = memoTtl<boolean>(60_000);

export async function isAdmin(email?: string | null) {
  if (!email) return false;
  const normalized = normalizeEmail(email);
  if (envAdminEmails().includes(normalized)) return true;
  return adminMemo.get(normalized, async () => {
    try {
      await ensureSchema();
      const query = sql();
      const rows = await query`SELECT 1 FROM admins WHERE email = ${normalized} LIMIT 1`;
      return rows.length > 0;
    } catch {
      return false;
    }
  });
}

export async function listAdmins() {
  const env = envAdminEmails().map((email) => ({ email, source: "env" as const }));
  let stored: { email: string; source: "added" }[] = [];
  try {
    stored = (await storedAdminEmails())
      .filter((email) => !envAdminEmails().includes(email))
      .map((email) => ({ email, source: "added" as const }));
  } catch {
    stored = [];
  }
  return [...env, ...stored];
}

export async function addAdmin(email: string, addedBy: string) {
  const normalized = normalizeEmail(email);
  if (!normalized.includes("@") || normalized.length > 254) {
    throw new Error("Enter a valid email.");
  }
  if (await isAdmin(normalized)) {
    throw new Error("That email is already an admin.");
  }
  await ensureSchema();
  const query = sql();
  await query`
    INSERT INTO admins (email, added_by)
    VALUES (${normalized}, ${normalizeEmail(addedBy)})
    ON CONFLICT (email) DO NOTHING
  `;
  adminMemo.clear(normalized);
}

export async function removeAdmin(email: string, actorEmail: string) {
  const normalized = normalizeEmail(email);
  if (normalizeEmail(actorEmail) === normalized) {
    throw new Error("You cannot remove yourself.");
  }
  if (envAdminEmails().includes(normalized)) {
    throw new Error("That admin is set in ADMIN_EMAILS and cannot be removed here.");
  }
  await ensureSchema();
  const query = sql();
  await query`DELETE FROM admins WHERE email = ${normalized}`;
  adminMemo.clear(normalized);
}

export async function requireAdmin() {
  const session = await auth();
  const email = session?.user?.email?.trim() ?? "";
  if (!(await isAdmin(email))) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Not found." }, { status: 404 }),
    };
  }
  return { ok: true as const, email };
}
