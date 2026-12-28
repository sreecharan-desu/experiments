import { NextResponse } from "next/server";
import { firebaseAdmin } from "@/server/firebaseAdmin";
import { deliverPasswordResetEmail } from "@/server/email/authEmails";
import { handleRouteError, HttpError } from "@/server/auth";
import { checkRateLimit, getClientIp, RATE_LIMITS } from "@/lib/rateLimit";
import { sanitizeString } from "@/lib/validation";

function appOrigin(req: Request) {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (configured) return configured;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") || "https";
  if (host) return `${proto}://${host}`;
  return "https://www.vinirjichess.org";
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limited = checkRateLimit(`password-reset:${ip}`, RATE_LIMITS.PASSWORD_RESET);
    if (!limited.success) {
      throw new HttpError("Too many reset requests. Try again in a few minutes.", 429);
    }

    const body = await req.json().catch(() => ({}));
    const email = sanitizeString(String(body.email ?? ""), 320).trim().toLowerCase();
    if (!email || !email.includes("@")) {
      throw new HttpError("Enter a valid email address.", 400);
    }

    const perEmail = checkRateLimit(`password-reset:${email}`, RATE_LIMITS.PASSWORD_RESET);
    if (!perEmail.success) {
      throw new HttpError("Too many reset requests. Try again in a few minutes.", 429);
    }

    const continueUrlRaw =
      typeof body.continueUrl === "string" ? sanitizeString(body.continueUrl, 500) : "";
    const continueUrl = continueUrlRaw.startsWith(appOrigin(req))
      ? continueUrlRaw
      : `${appOrigin(req)}/login`;

    try {
      const link = await firebaseAdmin.auth().generatePasswordResetLink(email, {
        url: continueUrl,
        handleCodeInApp: false,
      });
      await deliverPasswordResetEmail(email, link);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      // Do not reveal whether the account exists.
      if (code !== "auth/user-not-found") throw err;
    }

    return NextResponse.json({
      ok: true,
      message: "If an account exists for that email, a reset link was sent.",
    });
  } catch (err) {
    return handleRouteError(err, "auth/password-reset");
  }
}
