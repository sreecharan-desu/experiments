import { NextResponse } from "next/server";
import { DynamoService } from "@/server/aws/dynamoService";
import { LessonRepository } from "@/server/repository/LessonRepository";
import { PuzzleRepository } from "@/server/repository/PuzzleRepository";
import { handleRouteError, requireRole } from "@/server/auth";
import { ALL_LESSONS } from "@/lib/lessons/curriculum";
import type { UserProfile } from "@/server/types/User";

const USERS_TABLE = process.env.DDB_USERS_TABLE || "Users";
const GAMES_TABLE = process.env.DDB_GAMES_TABLE || "Games";

export async function GET(req: Request) {
  try {
    await requireRole(req, "admin");

    const [users, runs, games] = await Promise.all([
      DynamoService.scan<UserProfile>(USERS_TABLE),
      PuzzleRepository.allRuns(),
      DynamoService.scan<{ userId: string; createdAt: string; result?: { result: string } }>(
        GAMES_TABLE,
      ),
    ]);

    const students = users.filter((u) => (u.role ?? "student") === "student");

    const rows = await Promise.all(
      students.map(async (student) => {
        const lessons = await LessonRepository.listForUser(student.uid).catch(() => []);
        const myRuns = runs.filter((r) => r.userId === student.uid);
        const myGames = games.filter((g) => g.userId === student.uid);

        const lastActivity = [
          ...lessons.map((l) => l.completedAt),
          ...myRuns.map((r) => r.createdAt),
          ...myGames.map((g) => g.createdAt),
        ]
          .filter(Boolean)
          .sort()
          .at(-1);

        return {
          uid: student.uid,
          username: student.username,
          name: student.name,
          ratings: student.ratings,
          puzzleRating: student.puzzleRating ?? null,
          lessonsCompleted: lessons.length,
          lessonsTotal: ALL_LESSONS.length,
          puzzleRuns: myRuns.length,
          bestPuzzleScore: myRuns.reduce((max, r) => Math.max(max, r.score), 0),
          gamesPlayed: myGames.length,
          lastActivity: lastActivity ?? null,
        };
      }),
    );

    rows.sort((a, b) => (b.lastActivity ?? "").localeCompare(a.lastActivity ?? ""));

    return NextResponse.json({ students: rows });
  } catch (err) {
    return handleRouteError(err, "coach/students");
  }
}
