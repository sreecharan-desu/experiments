import { ensureSchema, sql } from "@/lib/db";
import { logError } from "@/lib/log";
import { memoTtl } from "@/lib/memo";

const sessionMemo = memoTtl<boolean>(15_000);

export async function setCurrentSession(userId: string, sid: string) {
  await ensureSchema();
  const query = sql();
  await query`
    INSERT INTO user_sessions (user_id, sid, updated_at)
    VALUES (${userId}, ${sid}, now())
    ON CONFLICT (user_id)
    DO UPDATE SET sid = excluded.sid, updated_at = now()
  `;
  sessionMemo.clear();
}

export async function getCurrentSession(userId: string) {
  await ensureSchema();
  const query = sql();
  const rows = await query`
    SELECT sid FROM user_sessions WHERE user_id = ${userId} LIMIT 1
  `;
  const sid = rows[0]?.sid;
  return typeof sid === "string" ? sid : null;
}

export async function isCurrentSession(userId: string, sid: string) {
  return sessionMemo.get(`${userId}:${sid}`, async () => {
    try {
      const current = await getCurrentSession(userId);
      return current === sid;
    } catch (error) {
      logError("session.check", error);
      return true;
    }
  });
}

export async function revokeSession(userId: string, sid: string) {
  try {
    await ensureSchema();
    const query = sql();
    await query`
      DELETE FROM user_sessions
      WHERE user_id = ${userId} AND sid = ${sid}
    `;
  } catch (error) {
    logError("session.revoke", error);
  }
}
