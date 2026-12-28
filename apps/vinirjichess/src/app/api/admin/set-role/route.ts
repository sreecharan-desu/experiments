import { NextResponse } from "next/server";
import { handleRouteError, requireRole } from "@/server/auth";
import { UserService } from "@/server/services/UserService";
import { DynamoUserRepository } from "@/server/repository/DynamoUserRepository";
import type { UserRole } from "@/server/types/User";

const userService = new UserService(new DynamoUserRepository());
const ROLES: UserRole[] = ["student", "coach", "admin"];

export async function POST(req: Request) {
  try {
    await requireRole(req, "admin");
    const body = await req.json();
    const who = String(body.username ?? body.email ?? "").trim();
    const role = body.role as UserRole;

    if (!who) {
      return NextResponse.json({ error: "Username or email is required." }, { status: 400 });
    }
    if (!ROLES.includes(role)) {
      return NextResponse.json({ error: "Invalid role." }, { status: 400 });
    }

    const user = await userService.setRole(who, role);
    return NextResponse.json({
      success: true,
      user: { uid: user.uid, email: user.email, username: user.username, role: user.role },
    });
  } catch (err) {
    return handleRouteError(err, "admin/set-role");
  }
}
