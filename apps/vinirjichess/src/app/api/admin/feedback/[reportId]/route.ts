import { NextResponse } from "next/server";
import { handleRouteError, HttpError, requireRole } from "@/server/auth";
import { FeedbackService } from "@/server/services/FeedbackService";
import type { FeedbackStatus } from "@/server/types/Feedback";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ reportId: string }> },
) {
  try {
    await requireRole(req, "admin");
    const { reportId } = await params;
    if (!reportId) throw new HttpError("Missing report id.", 400);

    const body = await req.json().catch(() => ({}));
    const status = body.status as FeedbackStatus;
    const result = await FeedbackService.setStatus(reportId, status);
    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err, "admin/feedback/status");
  }
}
