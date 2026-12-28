import { NextResponse } from "next/server";
import { UserService } from "@/server/services/UserService";
import { DynamoUserRepository } from "@/server/repository/DynamoUserRepository";
import { handleRouteError, HttpError, requireUid } from "@/server/auth";
import { sanitizePhotoURL } from "@/lib/displayName";
import {
  sanitizeString,
  validateName,
  validateOrganization,
  validateUsername,
} from "@/lib/validation";
import { MAX_NAME_LENGTH } from "@/lib/constants";
import type { ProfileUpdates } from "@/server/services/UserService";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rateLimit";

const userService = new UserService(new DynamoUserRepository());

export async function POST(req: Request) {
  try {
    const uid = await requireUid(req);
    const body = await req.json().catch(() => ({}));

    const updates: ProfileUpdates = {};

    if (body.name !== undefined) {
      const result = validateName(body.name);
      if (!result.isValid) throw new HttpError(result.error!, 400);
      updates.name = result.sanitized;
    }

    if (body.organisation !== undefined) {
      const result = validateOrganization(body.organisation);
      if (!result.isValid) throw new HttpError(result.error!, 400);
      updates.organisation = result.sanitized;
    }

    if (body.coach !== undefined) {
      updates.coach = sanitizeString(String(body.coach), MAX_NAME_LENGTH);
    }

    if (body.gender !== undefined) {
      updates.gender = sanitizeString(String(body.gender), 20);
    }

    if (body.age !== undefined) {
      if (body.age === "" || body.age === null) {
        updates.age = 0;
      } else {
        const age = Number(body.age);
        if (!Number.isFinite(age) || age < 5 || age > 120) {
          throw new HttpError("Age must be between 5 and 120.", 400);
        }
        updates.age = Math.round(age);
      }
    }

    if (body.username !== undefined) {
      const result = validateUsername(String(body.username));
      if (!result.isValid) throw new HttpError(result.error!, 400);
      const limited = checkRateLimit(`username:${uid}`, RATE_LIMITS.USERNAME_CHANGE);
      if (!limited.success) {
        throw new HttpError("You can change your username again later.", 429);
      }
      updates.username = result.sanitized;
    }

    if (body.photoURL !== undefined) {
      if (body.photoURL === null || body.photoURL === "") {
        updates.photoURL = "";
      } else {
        const photo = sanitizePhotoURL(String(body.photoURL));
        if (!photo) throw new HttpError("Pick a valid avatar or photo URL.", 400);
        updates.photoURL = photo;
      }
    }

    if (body.notify && typeof body.notify === "object") {
      const raw = body.notify as Record<string, unknown>;
      const notify: NonNullable<ProfileUpdates["notify"]> = {};
      for (const key of ["tournaments", "games", "reengage"] as const) {
        if (typeof raw[key] === "boolean") notify[key] = raw[key];
      }
      if (Object.keys(notify).length) updates.notify = notify;
    }

    const profile = await userService.updateProfile(uid, updates);

    const changed = (
      [
        ["name", "name"],
        ["username", "username"],
        ["age", "age"],
        ["gender", "gender"],
        ["organisation", "chess academy"],
        ["coach", "coach"],
      ] as const
    )
      .filter(([key]) => updates[key] !== undefined)
      .map(([, label]) => label);
    if (changed.length) {
      const limited = checkRateLimit(`account-push:${uid}`, RATE_LIMITS.ACCOUNT_PUSH);
      if (limited.success) {
        void import("@/server/services/PushService")
          .then(({ PushService }) =>
            PushService.notifyAccountChange(
              uid,
              `Updated ${changed.join(", ")}.`,
            ),
          )
          .catch((err) => console.error("[push] account change", err));
      }
    }

    return NextResponse.json({ profile });
  } catch (err) {
    return handleRouteError(err, "profile/update");
  }
}
