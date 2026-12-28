import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "./domain/errors";
import type { User } from "./domain/types";
import { RequestService } from "./services/requests";
import { getStore } from "./store";
import { findUser } from "./users";

export interface ErrorBody {
  error: { code: string; message: string; details?: unknown };
}

export function json<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function errorResponse(err: unknown) {
  if (err instanceof AppError) {
    const body: ErrorBody = { error: { code: err.code, message: err.message, details: err.details } };
    return NextResponse.json(body, { status: err.httpStatus });
  }
  console.error(err);
  const body: ErrorBody = { error: { code: "INTERNAL_ERROR", message: "Something went wrong on our side." } };
  return NextResponse.json(body, { status: 500 });
}

/** Resolves the acting user from the `x-user-id` header. */
export function requireActor(req: Request): User {
  const id = req.headers.get("x-user-id");
  if (!id) throw new AppError("UNAUTHENTICATED", "Missing x-user-id header.");
  const user = findUser(id);
  if (!user) throw new AppError("UNAUTHENTICATED", `Unknown user "${id}".`);
  return user;
}

/** Parses with Zod and turns failures into a VALIDATION_ERROR with field details. */
export function parse<S extends z.ZodType>(schema: S, value: unknown): z.infer<S> {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Invalid input.",
      result.error.issues.map((i) => ({ path: i.path.join(".") || "(root)", message: i.message })),
    );
  }
  return result.data;
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new AppError("VALIDATION_ERROR", "Request body must be valid JSON.");
  }
}

export function service(): RequestService {
  return new RequestService(getStore());
}
