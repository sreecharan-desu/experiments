import { NextResponse } from "next/server";
import { DynamoService } from "@/server/aws/dynamoService";
import { DynamoUserRepository } from "@/server/repository/DynamoUserRepository";
import { onlineVisitors, pingVisitor } from "@/server/lobbyPresence";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { createTtlCache } from "@/server/ttlCache";
import type { UserProfile } from "@/server/types/User";
import { httpsPhotoURL } from "@/lib/displayName";

const USERS_TABLE = process.env.DDB_USERS_TABLE || "Users";
const memberCountCache = createTtlCache<number>(45_000);
const facesCache = createTtlCache<LobbyFace[]>(60_000);
const users = new DynamoUserRepository();

export type LobbyFace = {
  name: string;
  username: string;
  photoURL?: string;
};

function publicFace(user: UserProfile): LobbyFace | null {
  if (user.isBot) return null;
  const username = user.username?.trim();
  if (!username) return null;
  const name = (user.name || username).trim();
  if (!name) return null;
  const photo = httpsPhotoURL(user.photoURL);
  return { name, username, ...(photo ? { photoURL: photo } : {}) };
}

async function lobbyFaces(): Promise<LobbyFace[]> {
  const cached = facesCache.get("faces");
  if (cached) return cached;
  const all = await users.listAll().catch(() => []);
  const faces = all
    .filter((user) => !user.isBot)
    .sort((a, b) => {
      const ap = a.photoURL?.startsWith("https://") ? 1 : 0;
      const bp = b.photoURL?.startsWith("https://") ? 1 : 0;
      if (ap !== bp) return bp - ap;
      return (b.lastActiveAt ?? "").localeCompare(a.lastActiveAt ?? "");
    })
    .map(publicFace)
    .filter((face): face is LobbyFace => Boolean(face?.photoURL))
    .slice(0, 4);
  facesCache.set("faces", faces);
  return faces;
}

async function liveServer() {
  const base = process.env.WS_INTERNAL_URL || process.env.NEXT_PUBLIC_WS_URL || "http://127.0.0.1:3001";
  const url = `${base.replace(/\/$/, "")}/health`;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 800);
    const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
    clearTimeout(timer);
    if (!res.ok) return { games: 0, sockets: 0 };
    const data = (await res.json()) as { rooms?: number; players?: number };
    return {
      games: Number(data.rooms) || 0,
      sockets: Number(data.players) || 0,
    };
  } catch {
    return { games: 0, sockets: 0 };
  }
}

async function registeredCount() {
  const cached = memberCountCache.get("users");
  if (cached !== undefined) return cached;
  const members = await DynamoService.count(USERS_TABLE).catch(() => 0);
  memberCountCache.set("users", members);
  return members;
}

export async function GET() {
  const [live, members, faces] = await Promise.all([
    liveServer(),
    registeredCount(),
    Promise.race([
      lobbyFaces(),
      new Promise<LobbyFace[]>((resolve) => setTimeout(() => resolve([]), 1200)),
    ]),
  ]);
  const watching = onlineVisitors();
  const players = watching + live.sockets;

  return NextResponse.json({
    players,
    games: live.games,
    members,
    faces,
  });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`lobby:${ip}`, { maxRequests: 40, windowMs: 60_000 });
  if (!rate.success) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  try {
    const body = (await req.json()) as { visitorId?: string };
    if (typeof body.visitorId === "string") pingVisitor(body.visitorId);
  } catch {
    /* ignore empty body */
  }

  return NextResponse.json({ ok: true, players: onlineVisitors() });
}
