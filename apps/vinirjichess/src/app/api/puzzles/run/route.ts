import { NextResponse } from "next/server";
import { PuzzleService } from "@/server/services/PuzzleService";
import { UserService } from "@/server/services/UserService";
import { DynamoUserRepository } from "@/server/repository/DynamoUserRepository";
import { handleRouteError, requireProfile } from "@/server/auth";

const userService = new UserService(new DynamoUserRepository());

export async function GET(req: Request) {
  try {
    const profile = await requireProfile(req);
    const runs = await PuzzleService.history(profile.uid);
    return NextResponse.json({ runs });
  } catch (err) {
    return handleRouteError(err, "puzzles/history");
  }
}

export async function POST(req: Request) {
  try {
    const profile = await requireProfile(req);
    const body = await req.json().catch(() => ({}));

    const run = await PuzzleService.recordRun(profile, body);
    await userService.updateUser({ ...profile, puzzleRating: run.ratingAfter });

    return NextResponse.json({ run }, { status: 201 });
  } catch (err) {
    return handleRouteError(err, "puzzles/run");
  }
}
