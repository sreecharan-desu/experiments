import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TeamPlayRequestService } from "@/server/services/TeamPlayRequestService";
import type { ColorPreference, TeamPlayRequestKind } from "@/server/types/TeamPlayRequest";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ teamId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { teamId } = await params;
    const requests = await TeamPlayRequestService.list(teamId, profile);
    return NextResponse.json({ requests });
  } catch (err) {
    return handleRouteError(err, "teams/play-requests/list");
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ teamId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { teamId } = await params;
    const body = await req.json().catch(() => ({}));
    const kind = String(body.kind ?? "") as TeamPlayRequestKind;
    if (kind !== "direct" && kind !== "open") {
      return NextResponse.json({ error: "kind must be direct or open." }, { status: 400 });
    }
    const initialMs = Number(body.initialMs ?? body.initial);
    const incrementMs = Number(body.incrementMs ?? body.increment ?? 0);
    if (!Number.isFinite(initialMs) || initialMs <= 0) {
      return NextResponse.json({ error: "Pick a valid time control." }, { status: 400 });
    }
    const colorPreference = String(body.colorPreference ?? "random") as ColorPreference;
    if (!["white", "black", "random"].includes(colorPreference)) {
      return NextResponse.json({ error: "Invalid color preference." }, { status: 400 });
    }

    const request = await TeamPlayRequestService.create(teamId, profile, {
      kind,
      toUserId: body.toUserId ? String(body.toUserId) : undefined,
      timeControl: { initialMs, incrementMs },
      colorPreference,
    });
    return NextResponse.json({ request });
  } catch (err) {
    return handleRouteError(err, "teams/play-requests/create");
  }
}
