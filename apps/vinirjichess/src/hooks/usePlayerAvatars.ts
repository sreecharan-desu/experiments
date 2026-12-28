"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase/config";
import { httpsPhotoURL } from "@/lib/displayName";

const SKIP = new Set(["computer", ""]);

function uniqueKeys(values: Array<string | undefined>, extraSkip: string[] = []) {
  const skip = new Set([...SKIP, ...extraSkip.map((s) => s.toLowerCase())]);
  return [
    ...new Set(
      values
        .map((v) => v?.trim())
        .filter((v): v is string => Boolean(v && !skip.has(v.toLowerCase()))),
    ),
  ];
}

/**
 * Loads hosted photos for game seats so opponent avatars do not depend on
 * the live socket snapshot (or a missing Dynamo photoURL).
 */
export function usePlayerAvatars(
  people: Array<{ uid?: string; username?: string } | null | undefined>,
) {
  const uids = uniqueKeys(people.map((p) => p?.uid)).join(",");
  const usernames = uniqueKeys(
    people.map((p) => p?.username?.replace(/\s·\sbot$/i, "")),
    ["computer"],
  ).join(",");
  const key = `${uids}|${usernames}`;
  const [photos, setPhotos] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!uids && !usernames) {
      setPhotos({});
      return;
    }
    let cancelled = false;

    const load = async () => {
      const token = await auth.currentUser?.getIdToken();
      if (!token || cancelled) return;
      const params = new URLSearchParams();
      if (uids) params.set("uids", uids);
      if (usernames) params.set("usernames", usernames);
      const res = await fetch(`/api/players/avatars?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok || cancelled) return;
      const data = (await res.json()) as { photos?: Record<string, string> };
      if (!cancelled) setPhotos(data.photos ?? {});
    };

    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) void load();
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [key, uids, usernames]);

  return photos;
}

export function avatarFromMap(
  photos: Record<string, string>,
  person?: { uid?: string; username?: string } | null,
) {
  if (!person) return undefined;
  const handle = person.username?.replace(/\s·\sbot$/i, "");
  return (
    (person.uid && photos[person.uid]) ||
    (handle && (photos[handle] || photos[handle.toLowerCase()])) ||
    undefined
  );
}

/** Resolved Auth/API photo first, then a stored URL, then the signed-in viewer's photo. */
export function pickSeatPhoto(
  person: { uid?: string; username?: string; photoURL?: string } | undefined,
  photos: Record<string, string>,
  viewer?: { uid?: string; username?: string; photoURL?: string },
) {
  if (!person) return undefined;
  const handle = person.username?.replace(/\s·\sbot$/i, "");
  const samePerson =
    Boolean(viewer?.uid && person.uid && person.uid === viewer.uid) ||
    Boolean(
      viewer?.username &&
        handle &&
        handle.toLowerCase() === viewer.username.toLowerCase(),
    );
  return (
    avatarFromMap(photos, person) ??
    httpsPhotoURL(person.photoURL) ??
    (samePerson ? httpsPhotoURL(viewer?.photoURL) : undefined)
  );
}
