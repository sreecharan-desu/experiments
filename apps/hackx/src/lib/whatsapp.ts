import { ensureSchema, sql } from "@/lib/db";
import { isCourseId, type CourseId } from "@/lib/courses";
import { canAccessCourse } from "@/lib/entitlements";
import { memoTtl } from "@/lib/memo";

export type CommunityLink = {
  courseId: CourseId;
  url: string;
  enabled: boolean;
};

function normalizeWhatsAppUrl(raw: string) {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error("Enter a WhatsApp invite link.");
  }
  if (url.protocol !== "https:") {
    throw new Error("WhatsApp links must start with https://");
  }
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  const path = url.pathname;
  const chat = host === "chat.whatsapp.com" && path.length > 1;
  const waMe = host === "wa.me" && path.length > 1;
  const channel = host === "whatsapp.com" && path.startsWith("/channel/");
  if (!chat && !waMe && !channel) {
    throw new Error("Use a chat.whatsapp.com, wa.me, or whatsapp.com/channel link.");
  }
  return url.toString();
}

const communityMemo = memoTtl<Record<CourseId, CommunityLink>>(60_000);

export async function listCommunity(): Promise<Record<CourseId, CommunityLink>> {
  return communityMemo.get("all", async () => {
    await ensureSchema();
    const query = sql();
    const rows = await query`SELECT course_id, whatsapp_url, whatsapp_enabled FROM course_prices`;
    const next: Record<CourseId, CommunityLink> = {
      "dsa-dev": { courseId: "dsa-dev", url: "", enabled: true },
      "aiml-dsa": { courseId: "aiml-dsa", url: "", enabled: true },
    };
    for (const row of rows) {
      if (!isCourseId(row.course_id)) continue;
      next[row.course_id] = {
        courseId: row.course_id,
        url: typeof row.whatsapp_url === "string" ? row.whatsapp_url : "",
        enabled: row.whatsapp_enabled !== false,
      };
    }
    return next;
  });
}

export async function saveCommunity(items: { courseId: string; whatsappUrl?: unknown; whatsappEnabled?: unknown }[]) {
  await ensureSchema();
  const query = sql();
  for (const item of items) {
    if (!isCourseId(item.courseId)) throw new Error("Unknown course.");
    const url = typeof item.whatsappUrl === "string" ? normalizeWhatsAppUrl(item.whatsappUrl) : undefined;
    const enabled = typeof item.whatsappEnabled === "boolean" ? item.whatsappEnabled : undefined;
    if (url === undefined && enabled === undefined) continue;
    if (url !== undefined && enabled !== undefined) {
      await query`
        UPDATE course_prices
        SET whatsapp_url = ${url}, whatsapp_enabled = ${enabled}, updated_at = now()
        WHERE course_id = ${item.courseId}
      `;
    } else if (url !== undefined) {
      await query`
        UPDATE course_prices
        SET whatsapp_url = ${url}, updated_at = now()
        WHERE course_id = ${item.courseId}
      `;
    } else if (enabled !== undefined) {
      await query`
        UPDATE course_prices
        SET whatsapp_enabled = ${enabled}, updated_at = now()
        WHERE course_id = ${item.courseId}
      `;
    }
  }
  communityMemo.clear();
  return listCommunity();
}

export async function getWhatsAppInvite(
  email: string | null | undefined,
  courseId: CourseId,
  trusted = false,
) {
  if (!email) return null;
  if (!trusted && !(await canAccessCourse(email, courseId))) return null;
  const community = await listCommunity();
  const item = community[courseId];
  if (!item.enabled || !item.url) return null;
  return item.url;
}
