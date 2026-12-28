import { NextResponse } from "next/server";
import { handleRouteError, requireProfile } from "@/server/auth";
import { TournamentService } from "@/server/services/TournamentService";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ tournamentId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { tournamentId } = await params;
    const entry = await TournamentService.join(profile, tournamentId);
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    return handleRouteError(err, "tournaments/join");
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ tournamentId: string }> },
) {
  try {
    const profile = await requireProfile(req);
    const { tournamentId } = await params;
    const entry = await TournamentService.withdraw(profile, tournamentId);
    return NextResponse.json({ entry });
  } catch (err) {
    return handleRouteError(err, "tournaments/withdraw");
  }
}
