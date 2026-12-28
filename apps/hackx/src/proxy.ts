import { NextResponse } from "next/server";
import { auth } from "@/auth";

function hasSessionCookie(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  return cookie.includes("authjs.session-token");
}

export const proxy = auth((req) => {
  const path = req.nextUrl.pathname;
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-pathname", path);
  const dest = NextResponse.next({ request: { headers: requestHeaders } });

  const kicked = !req.auth && hasSessionCookie(req);
  if (kicked && !path.startsWith("/api/")) {
    dest.cookies.set("hx-session-kicked", "1", { path: "/", maxAge: 60, sameSite: "lax" });
  }

  const ref = req.nextUrl.searchParams.get("ref")?.trim().toUpperCase() ?? "";
  if (/^[A-Z0-9]{6,12}$/.test(ref)) {
    dest.cookies.set("hx_ref", ref, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
  }

  return dest;
});

export const config = {
  matcher: [
    "/",
    "/courses/:path*",
    "/learn",
    "/learn/:path*",
    "/admin",
    "/admin/:path*",
    "/checkout",
    "/checkout/:path*",
  ],
};
