import { SignJWT, jwtVerify } from "jose";

// Single-user auth. Credentials + secrets come from env.
export const AUTH_EMAIL = (process.env.AUTH_EMAIL ?? "sreecharan309@gmail.com")
  .trim()
  .toLowerCase();
const AUTH_PASSWORD = process.env.AUTH_PASSWORD ?? "";
const SESSION_SECRET = process.env.SESSION_SECRET ?? "";

export const SESSION_COOKIE = "nebula_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function secretKey(): Uint8Array {
  if (!SESSION_SECRET) {
    throw new Error("SESSION_SECRET is not set");
  }
  return new TextEncoder().encode(SESSION_SECRET);
}

// Constant-time string comparison to avoid trivial timing leaks.
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function checkCredentials(email: string, password: string): boolean {
  if (!AUTH_PASSWORD) return false;
  const emailOk = safeEqual(email.trim().toLowerCase(), AUTH_EMAIL);
  const passOk = safeEqual(password, AUTH_PASSWORD);
  return emailOk && passOk;
}

export async function createSessionToken(): Promise<string> {
  return new SignJWT({ sub: AUTH_EMAIL })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secretKey());
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return payload.sub === AUTH_EMAIL;
  } catch {
    return false;
  }
}

export const sessionMaxAge = SESSION_TTL_SECONDS;
