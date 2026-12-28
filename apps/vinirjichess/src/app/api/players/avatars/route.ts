import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, RATE_LIMITS } from "@/lib/rateLimit";
import { handleRouteError, requireUid } from "@/server/auth";
import { resolvePlayerPhoto } from "@/server/playerPhotos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_KEYS = 8;

function parseList(raw: string | null) {
  if (!raw) return [];
  return [...new Set(raw.split(",").map((part) => part.trim()).filter(Boolean))].slice(0, MAX_KEYS);
}

export async function GET(req: Request) {
  try {
    const ip = getClientIp(req);
    const limited = checkRateLimit(`player-avatars:${ip}`, RATE_LIMITS.PLAYER_AVATARS);
    if (!limited.success) {
      return NextResponse.json({ error: "Too many requests." }, { status: 429 });
    }

    await requireUid(req);

    const url = new URL(req.url);
    const uids = parseList(url.searchParams.get("uids"));
    const usernames = parseList(url.searchParams.get("usernames"));
    if (uids.length === 0 && usernames.length === 0) {
      return NextResponse.json({ photos: {} });
    }

    const photos: Record<string, string> = {};
    await Promise.all([
      ...uids.map(async (uid) => {
        const photo = await resolvePlayerPhoto({ uid });
        if (photo) photos[uid] = photo;
      }),
      ...usernames.map(async (username) => {
        const photo = await resolvePlayerPhoto({ username });
        if (photo) {
          photos[username] = photo;
          photos[username.toLowerCase()] = photo;
        }
      }),
    ]);

    return NextResponse.json({ photos });
  } catch (err) {
    return handleRouteError(err, "players/avatars");
  }
}
