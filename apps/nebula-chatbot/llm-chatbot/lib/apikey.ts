// Stateless API keys. A key carries a random id plus an HMAC signature over
// that id, so validation needs no database — any key we mint stays valid until
// API_KEY_SECRET is rotated. Format: sk-nebula-<idB64url>.<sigB64url>

import { createHmac, randomBytes, timingSafeEqual } from "crypto";

const API_KEY_SECRET = process.env.API_KEY_SECRET ?? "";
const PREFIX = "sk-nebula-";

function b64url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function sign(id: string): string {
  return b64url(createHmac("sha256", API_KEY_SECRET).update(id).digest()).slice(0, 32);
}

export function generateApiKey(): string {
  if (!API_KEY_SECRET) throw new Error("API_KEY_SECRET is not set");
  const id = b64url(randomBytes(18));
  return `${PREFIX}${id}.${sign(id)}`;
}

export function verifyApiKey(key: string | undefined | null): boolean {
  if (!key || !API_KEY_SECRET) return false;
  const raw = key.startsWith("Bearer ") ? key.slice(7).trim() : key.trim();
  if (!raw.startsWith(PREFIX)) return false;
  const body = raw.slice(PREFIX.length);
  const dot = body.lastIndexOf(".");
  if (dot <= 0) return false;
  const id = body.slice(0, dot);
  const sig = body.slice(dot + 1);
  const expected = sign(id);
  if (sig.length !== expected.length) return false;
  try {
    return timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

// Mask a key for display: sk-nebula-abcd…wxyz
export function maskApiKey(key: string): string {
  if (key.length < 16) return key;
  return `${key.slice(0, PREFIX.length + 4)}…${key.slice(-4)}`;
}
