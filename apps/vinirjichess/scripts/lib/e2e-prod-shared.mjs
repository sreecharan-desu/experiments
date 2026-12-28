/**
 * Shared helpers for production E2E seed + API tests.
 * Covers main-branch features only (no coach-referral / billing PR surfaces).
 */
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const CHECKPOINT = "main-checkpoint";
export const CREDENTIALS_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  ".e2e-prod-credentials.json",
);

export const SEED_USERS = [
  {
    key: "admin",
    email: `e2e.admin.${CHECKPOINT}@vinirjichess.org`,
    username: "e2eadmincp",
    name: "E2E Admin",
    role: "admin",
  },
  {
    key: "coach",
    email: `e2e.coach.${CHECKPOINT}@vinirjichess.org`,
    username: "e2ecoachcp",
    name: "E2E Coach",
    role: "coach",
  },
  {
    key: "player1",
    email: `e2e.player1.${CHECKPOINT}@vinirjichess.org`,
    username: "e2eplay1cp",
    name: "E2E Player One",
    role: "student",
  },
  {
    key: "player2",
    email: `e2e.player2.${CHECKPOINT}@vinirjichess.org`,
    username: "e2eplay2cp",
    name: "E2E Player Two",
    role: "student",
  },
];

export const LESSON_IDS = [
  "rook",
  "bishop",
  "queen",
  "knight",
  "pawn",
  "castling",
  "promotion",
  "en-passant",
  "back-rank",
  "queen-mate-4",
  "queen-mate",
  "queen-mate-8",
  "fork",
  "pin",
];

/** PR / unreleased on main checkpoint — skipped by e2e. */
export const EXCLUDED_API_PREFIXES = [
  "/api/coach/apply",
  "/api/coach/earnings",
  "/api/coach/prescriptions",
  "/api/referral/",
  "/api/billing/",
  "/api/admin/coach-applications",
  "/api/admin/referral-rewards",
  "/api/cron/referral-rewards",
];

export function configureProdTarget() {
  if (process.env.E2E_TARGET === "prod") {
    delete process.env.DDB_ENDPOINT;
    process.env.AWS_REGION = process.env.AWS_REGION_PROD || "ap-south-1";
  }
}

export function loadServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT?.trim()) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  }
  const path =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "./firebase-service-account.json";
  if (existsSync(path)) {
    return JSON.parse(readFileSync(path, "utf8"));
  }
  throw new Error(
    "Firebase admin credentials missing (FIREBASE_SERVICE_ACCOUNT or firebase-service-account.json)",
  );
}

export function wsBase() {
  if (process.env.E2E_TARGET === "prod") {
    return "https://ws.vinirjichess.org";
  }
  return (process.env.NEXT_PUBLIC_WS_URL || "https://ws.vinirjichess.org").replace(/\/$/, "");
}

export function appBase() {
  if (process.env.E2E_TARGET === "prod") {
    return "https://www.vinirjichess.org";
  }
  return (process.env.NEXT_PUBLIC_APP_URL || "https://www.vinirjichess.org").replace(/\/$/, "");
}

export function firebaseApiKey() {
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (!key) throw new Error("NEXT_PUBLIC_FIREBASE_API_KEY is not set");
  return key;
}

export async function firebaseSignIn(email, password) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseApiKey()}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  );
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = body?.error?.message || res.status;
    throw new Error(`Firebase sign-in failed for ${email}: ${msg}`);
  }
  return {
    idToken: body.idToken,
    uid: body.localId,
    email: body.email,
  };
}

export async function api(
  path,
  { token, method = "GET", body, timeoutMs = 30_000, base = appBase() } = {},
) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${base}${path}`, {
      method,
      signal: ctrl.signal,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text.slice(0, 300) };
    }
    return { ok: res.ok, status: res.status, json, path, method };
  } finally {
    clearTimeout(timer);
  }
}

export function loadCredentials() {
  if (!existsSync(CREDENTIALS_PATH)) {
    throw new Error(
      `Missing ${CREDENTIALS_PATH}. Run: ALLOW_PROD_E2E_SEED=1 npm run e2e:prod:seed`,
    );
  }
  return JSON.parse(readFileSync(CREDENTIALS_PATH, "utf8"));
}

export function scholarMateMoves() {
  return ["e4", "e5", "Qh5", "Nc6", "Bc4", "Nf6", "Qxf7#"].map((san) => ({ san }));
}

export function stubGameAnalysis() {
  return {
    moves: [
      {
        moveNumber: 1,
        san: "e4",
        fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
        evaluation: 30,
        evalChange: 30,
        classification: "good",
      },
    ],
    summary: { brilliant: 0, good: 1, inaccuracy: 0, mistake: 0, blunder: 0 },
    accuracy: 92,
  };
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
