/** Demo / embed mode: no Firebase auth. Parent app can later pass identity. */
export function isDemoNoAuth(): boolean {
  return (
    process.env.NEXT_PUBLIC_DEMO_NO_AUTH === "1" ||
    process.env.DEMO_NO_AUTH === "1"
  );
}

export const DEMO_UID = "demo-guest";
export const DEMO_TOKEN = "demo";

export const DEMO_PROFILE = {
  uid: DEMO_UID,
  username: "guest",
  email: "guest@vinirji.local",
  name: "Guest Player",
  age: 16,
  gender: "prefer-not-to-say" as const,
  organisation: "Vinirji",
  role: "student" as const,
  ratings: { bullet: 1200, blitz: 1200, rapid: 1200, classical: 1200 },
  puzzleRating: 1200,
  createdAt: new Date(0).toISOString(),
};
