import type { NextRequest } from "next/server";
import { handlers } from "@/auth";
import { ensureDatabaseReady } from "@/lib/db";

export const runtime = "nodejs";

type AuthContext = { params: Promise<{ nextauth: string[] }> };

function withReady(
  handler: (req: NextRequest, ctx: AuthContext) => Promise<Response> | Response
) {
  return async (req: NextRequest, ctx: AuthContext) => {
    try {
      await ensureDatabaseReady();
    } catch (error) {
      console.error("[auth] Database not ready:", error);
      return Response.json(
        { error: "Authentication database unavailable" },
        { status: 503 }
      );
    }
    return handler(req, ctx);
  };
}

export const GET = withReady(handlers.GET);
export const POST = withReady(handlers.POST);
