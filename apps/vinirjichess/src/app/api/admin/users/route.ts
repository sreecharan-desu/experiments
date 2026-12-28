import { NextResponse } from "next/server";
import { handleRouteError, requireRole } from "@/server/auth";
import { UserService } from "@/server/services/UserService";
import { DynamoUserRepository } from "@/server/repository/DynamoUserRepository";
import type { UserRole } from "@/server/types/User";
import {
  ADMIN_USERS_PAGE_SIZE,
  pageMeta,
  parsePageParams,
  slicePage,
} from "@/lib/pagination";

const userService = new UserService(new DynamoUserRepository());

export async function GET(req: Request) {
  try {
    await requireRole(req, "admin");
    const url = new URL(req.url);
    const q = url.searchParams.get("q")?.trim().toLowerCase() ?? "";
    const { limit, offset } = parsePageParams(url.searchParams, {
      limit: ADMIN_USERS_PAGE_SIZE,
      maxLimit: 100,
    });

    const users = await userService.listAll();
    const rows = users
      .map((user) => ({
        ...user,
        role: (user.role ?? "student") as UserRole,
        lastActiveAt: user.lastActiveAt ?? null,
      }))
      .filter((user) => {
        if (!q) return true;
        return [user.username, user.name, user.email, user.role].some((value) =>
          value?.toLowerCase().includes(q),
        );
      })
      .sort((a, b) => a.username.localeCompare(b.username));

    const pagination = pageMeta(rows.length, limit, offset);

    return NextResponse.json({
      users: slicePage(rows, limit, offset),
      pagination,
    });
  } catch (err) {
    return handleRouteError(err, "admin/users");
  }
}
