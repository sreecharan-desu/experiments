import { HttpError } from "@/server/httpError";
import { FeedbackRepository } from "@/server/repository/FeedbackRepository";
import { PushService } from "@/server/services/PushService";
import { sanitizeString } from "@/lib/validation";
import type { FeedbackKind, FeedbackReport, FeedbackStatus } from "@/server/types/Feedback";
import type { UserProfile } from "@/server/types/User";

const MAX_MESSAGE = 2000;
const MAX_PATH = 300;

const KINDS = new Set<FeedbackKind>(["bug", "feedback"]);

export const FeedbackService = {
  async submit(
    profile: UserProfile,
    input: { kind?: unknown; message?: unknown; pagePath?: unknown; userAgent?: unknown },
  ): Promise<FeedbackReport> {
    const kindRaw = typeof input.kind === "string" ? input.kind.trim() : "";
    if (!KINDS.has(kindRaw as FeedbackKind)) {
      throw new HttpError("Choose bug or feedback.", 400);
    }
    const kind = kindRaw as FeedbackKind;

    const message =
      typeof input.message === "string" ? sanitizeString(input.message, MAX_MESSAGE) : "";
    if (message.length < 10) {
      throw new HttpError("Please write at least a short note (10+ characters).", 400);
    }

    const pagePathRaw =
      typeof input.pagePath === "string" ? sanitizeString(input.pagePath, MAX_PATH) : "/";
    const pagePath = pagePathRaw.startsWith("/") ? pagePathRaw : `/${pagePathRaw}`;

    const userAgent =
      typeof input.userAgent === "string"
        ? sanitizeString(input.userAgent, 400) || undefined
        : undefined;

    return FeedbackRepository.create({
      kind,
      message,
      pagePath,
      userId: profile.uid,
      username: profile.username,
      name: profile.name || profile.username,
      email: profile.email || undefined,
      userAgent,
    });
  },

  async listForAdmin(limit?: number): Promise<FeedbackReport[]> {
    return FeedbackRepository.list(limit);
  },

  async setStatus(
    reportId: string,
    status: FeedbackStatus,
  ): Promise<{ report: FeedbackReport; notified: boolean }> {
    if (status !== "open" && status !== "done") {
      throw new HttpError("Status must be open or done.", 400);
    }
    const existing = await FeedbackRepository.get(reportId);
    if (!existing) throw new HttpError("Report not found.", 404);
    await FeedbackRepository.setStatus(reportId, status);
    const updated: FeedbackReport = {
      ...existing,
      status,
      updatedAt: new Date().toISOString(),
    };

    let notified = false;
    if (status === "done" && existing.status !== "done") {
      try {
        const stats = await PushService.notifyFeedbackResolved(updated);
        notified = stats.sent > 0;
      } catch (err) {
        console.error("[push] notifyFeedbackResolved error", err);
      }
    }

    return { report: updated, notified };
  },
};
