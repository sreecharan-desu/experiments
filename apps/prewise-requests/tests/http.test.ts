import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as health } from "@/app/api/health/route";
import { GET as users } from "@/app/api/users/route";
import { AppError } from "@/lib/domain/errors";
import { errorResponse, requireActor } from "@/lib/http";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("http helpers", () => {
  it("maps AppError to its status and hides unexpected errors", async () => {
    const known = errorResponse(new AppError("NOT_FOUND", "gone"));
    expect(known.status).toBe(404);
    expect((await known.json()).error).toMatchObject({ code: "NOT_FOUND", message: "gone" });

    vi.spyOn(console, "error").mockImplementation(() => {});
    const unknown = errorResponse(new Error("db password leaked"));
    expect(unknown.status).toBe(500);
    const body = await unknown.json();
    expect(body.error.code).toBe("INTERNAL_ERROR");
    expect(JSON.stringify(body)).not.toContain("leaked");
  });

  it("requires a known x-user-id", () => {
    const req = (headers: Record<string, string>) => new Request("http://test/", { headers });
    expect(() => requireActor(req({}))).toThrow(/Missing/);
    expect(() => requireActor(req({ "x-user-id": "nobody" }))).toThrow(/Unknown/);
    expect(requireActor(req({ "x-user-id": "u-reviewer-1" })).role).toBe("Reviewer");
  });
});

describe("simple routes", () => {
  it("reports memory storage when DATABASE_URL is empty", async () => {
    vi.stubEnv("DATABASE_URL", "");
    expect((await health().json()).data).toEqual({ ok: true, storage: "memory" });
  });

  it("lists the seeded users", async () => {
    const body = await users().json();
    expect(body.data.map((u: { role: string }) => u.role)).toEqual(["Creator", "Creator", "Reviewer"]);
  });
});
