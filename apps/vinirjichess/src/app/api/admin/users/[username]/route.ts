import { NextResponse } from "next/server";
import { handleRouteError, requireRole } from "@/server/auth";
import { UserService } from "@/server/services/UserService";
import { DynamoUserRepository } from "@/server/repository/DynamoUserRepository";
import type { UserRole } from "@/server/types/User";

const userService = new UserService(new DynamoUserRepository());

export async function GET(
  req: Request,
  { params }: { params: Promise<{ username: string }> },
) {
  try {
    await requireRole(req, "admin");
    const { username } = await params;
    const profile = await userService.getUserByUsername(decodeURIComponent(username));
    if (!profile) {
      return NextResponse.json({ error: "Player not found." }, { status: 404 });
    }

    return NextResponse.json({
      user: {
        username: profile.username,
        email: profile.email,
        name: profile.name,
        age: profile.age,
        gender: profile.gender,
        organisation: profile.organisation,
        coach: profile.coach,
        ratings: profile.ratings,
        puzzleRating: profile.puzzleRating,
        photoURL: profile.photoURL,
        notify: profile.notify,
        createdAt: profile.createdAt,
        lastActiveAt: profile.lastActiveAt ?? null,
        isBot: profile.isBot,
        role: (profile.role ?? "student") as UserRole,
      },
    });
  } catch (err) {
    return handleRouteError(err, "admin/users/get");
  }
}
