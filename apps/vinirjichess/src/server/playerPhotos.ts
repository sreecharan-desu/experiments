import { httpsPhotoURL } from "@/lib/displayName";
import { firebaseAdmin } from "./firebaseAdmin";
import { DynamoUserRepository } from "./repository/DynamoUserRepository";
import type { UserProfile } from "./types/User";

const users = new DynamoUserRepository();
const SKIP = new Set(["computer", ""]);
const CACHE_MS = 60_000;

type Seat = { id?: string; name?: string; photoURL?: string } | null | undefined;
type CacheEntry = { value: string | undefined; until: number };

const cache = new Map<string, CacheEntry>();

function cached(key: string, load: () => Promise<string | undefined>) {
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return Promise.resolve(hit.value);
  return load().then((value) => {
    if (value) cache.set(key, { value, until: Date.now() + CACHE_MS });
    return value;
  });
}

async function firebasePhoto(uid: string): Promise<string | undefined> {
  try {
    const rec = await firebaseAdmin.auth().getUser(uid);
    return httpsPhotoURL(rec.photoURL);
  } catch {
    return undefined;
  }
}

async function persistAuthPhoto(user: UserProfile | null, fromAuth: string | undefined) {
  if (!user || user.isBot || !fromAuth || fromAuth === user.photoURL) return;
  void users.updateUser({ ...user, photoURL: fromAuth }).catch(() => undefined);
}

/** Dynamo profile photo, then the Google/OAuth photo on the Auth account. Auth wins. */
export async function resolvePlayerPhoto(opts: {
  uid?: string | null;
  username?: string | null;
  stored?: string | null;
}): Promise<string | undefined> {
  const stored = httpsPhotoURL(opts.stored);
  const uid = opts.uid?.trim();
  if (uid && !SKIP.has(uid.toLowerCase())) {
    const resolved = await cached(`uid:${uid}`, async () => {
      let dynamoUser: UserProfile | null = null;
      try {
        dynamoUser = await users.getUserByUid(uid);
      } catch {
        /* try Auth next */
      }
      if (dynamoUser?.isBot) {
        return httpsPhotoURL(dynamoUser.photoURL);
      }
      const fromUser = httpsPhotoURL(dynamoUser?.photoURL);
      const fromAuth = await firebasePhoto(uid);
      await persistAuthPhoto(dynamoUser, fromAuth);
      return fromAuth ?? fromUser;
    });
    return resolved ?? stored;
  }

  if (stored) return stored;

  const username = opts.username?.trim();
  if (username && username.toLowerCase() !== "computer") {
    return cached(`user:${username.toLowerCase()}`, async () => {
      try {
        const user = await users.getUserByUsername(username);
        if (!user) return undefined;
        return resolvePlayerPhoto({
          uid: user.uid,
          username: user.username,
          stored: user.photoURL,
        });
      } catch {
        return undefined;
      }
    });
  }

  return undefined;
}

async function withPhoto(seat: Seat): Promise<Seat> {
  if (!seat) return seat ?? null;
  const photo = await resolvePlayerPhoto({
    uid: seat.id,
    username: seat.name,
    stored: seat.photoURL,
  });
  return photo ? { ...seat, photoURL: photo } : seat;
}

/** Attach current https profile photos to the two game seats. */
export async function attachPlayerPhotos<T extends { white?: Seat; black?: Seat }>(
  game: T,
): Promise<T> {
  const [white, black] = await Promise.all([withPhoto(game.white), withPhoto(game.black)]);
  return { ...game, white: white ?? game.white, black: black ?? game.black };
}
