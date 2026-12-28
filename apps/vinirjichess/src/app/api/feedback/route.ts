import { NextResponse } from "next/server";
import { handleRouteError, HttpError, requireProfile } from "@/server/auth";
import { FeedbackService } from "@/server/services/FeedbackService";
import { checkRateLimit, getClientIp, RATE_LIMITS } from "@/lib/rateLimit";

export async function POST(req: Request) {
  try {
    const profile = await requireProfile(req);
    const ip = getClientIp(req);
    const limited = checkRateLimit(`feedback:${profile.uid}:${ip}`, RATE_LIMITS.FEEDBACK);
    if (!limited.success) {
      throw new HttpError("Too many reports. Try again in a few minutes.", 429);
    }

    const body = await req.json().catch(() => ({}));
    const report = await FeedbackService.submit(profile, {
      kind: body.kind,
      message: body.message,
      pagePath: body.pagePath,
      userAgent: body.userAgent ?? req.headers.get("user-agent") ?? undefined,
    });

    return NextResponse.json({ ok: true, reportId: report.reportId });
  } catch (err) {
    return handleRouteError(err, "feedback");
  }
}
