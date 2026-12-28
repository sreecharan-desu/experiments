/** Built-in choosable profile avatars (served from /avatars). */
export const AVATAR_PACK = [
  {
    "id": "pawn-01",
    "src": "/avatars/pawn-01.svg"
  },
  {
    "id": "knight-02",
    "src": "/avatars/knight-02.svg"
  },
  {
    "id": "bishop-03",
    "src": "/avatars/bishop-03.svg"
  },
  {
    "id": "rook-04",
    "src": "/avatars/rook-04.svg"
  },
  {
    "id": "queen-05",
    "src": "/avatars/queen-05.svg"
  },
  {
    "id": "king-06",
    "src": "/avatars/king-06.svg"
  },
  {
    "id": "pawn-07",
    "src": "/avatars/pawn-07.svg"
  },
  {
    "id": "knight-08",
    "src": "/avatars/knight-08.svg"
  },
  {
    "id": "bishop-09",
    "src": "/avatars/bishop-09.svg"
  },
  {
    "id": "rook-10",
    "src": "/avatars/rook-10.svg"
  },
  {
    "id": "queen-11",
    "src": "/avatars/queen-11.svg"
  },
  {
    "id": "king-12",
    "src": "/avatars/king-12.svg"
  },
  {
    "id": "pawn-13",
    "src": "/avatars/pawn-13.svg"
  },
  {
    "id": "knight-14",
    "src": "/avatars/knight-14.svg"
  },
  {
    "id": "bishop-15",
    "src": "/avatars/bishop-15.svg"
  },
  {
    "id": "rook-16",
    "src": "/avatars/rook-16.svg"
  },
  {
    "id": "queen-17",
    "src": "/avatars/queen-17.svg"
  },
  {
    "id": "king-18",
    "src": "/avatars/king-18.svg"
  },
  {
    "id": "pawn-19",
    "src": "/avatars/pawn-19.svg"
  },
  {
    "id": "knight-20",
    "src": "/avatars/knight-20.svg"
  },
  {
    "id": "bishop-21",
    "src": "/avatars/bishop-21.svg"
  },
  {
    "id": "rook-22",
    "src": "/avatars/rook-22.svg"
  },
  {
    "id": "queen-23",
    "src": "/avatars/queen-23.svg"
  },
  {
    "id": "king-24",
    "src": "/avatars/king-24.svg"
  },
  {
    "id": "pawn-25",
    "src": "/avatars/pawn-25.svg"
  },
  {
    "id": "knight-26",
    "src": "/avatars/knight-26.svg"
  },
  {
    "id": "bishop-27",
    "src": "/avatars/bishop-27.svg"
  },
  {
    "id": "rook-28",
    "src": "/avatars/rook-28.svg"
  },
  {
    "id": "queen-29",
    "src": "/avatars/queen-29.svg"
  },
  {
    "id": "king-30",
    "src": "/avatars/king-30.svg"
  },
  {
    "id": "pawn-31",
    "src": "/avatars/pawn-31.svg"
  },
  {
    "id": "knight-32",
    "src": "/avatars/knight-32.svg"
  },
  {
    "id": "bishop-33",
    "src": "/avatars/bishop-33.svg"
  },
  {
    "id": "rook-34",
    "src": "/avatars/rook-34.svg"
  },
  {
    "id": "queen-35",
    "src": "/avatars/queen-35.svg"
  },
  {
    "id": "king-36",
    "src": "/avatars/king-36.svg"
  }
] as const;

export type AvatarPackId = (typeof AVATAR_PACK)[number]["id"];

export function isAvatarPackSrc(url?: string | null): boolean {
  if (typeof url !== "string") return false;
  return /^\/avatars\/[a-z0-9-]+\.svg$/i.test(url.trim());
}

export function avatarSrcForId(id: string) {
  const hit = AVATAR_PACK.find((a) => a.id === id);
  return hit?.src;
}
