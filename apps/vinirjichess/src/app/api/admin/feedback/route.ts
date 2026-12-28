import { NextResponse } from "next/server";
import { handleRouteError, requireRole } from "@/server/auth";
import { FeedbackService } from "@/server/services/FeedbackService";

export async function GET(req: Request) {
  try {
    await requireRole(req, "admin");
    const url = new URL(req.url);
    const limitRaw = Number(url.searchParams.get("limit") ?? "100");
    const limit = Number.isFinite(limitRaw) ? limitRaw : 100;
    const reports = await FeedbackService.listForAdmin(limit);
    return NextResponse.json({ reports });
  } catch (err) {
    return handleRouteError(err, "admin/feedback");
  }
}
