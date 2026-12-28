#!/usr/bin/env node
/**
 * Hits the local (or APP_URL) push cron once. The Next.js app must be running.
 *
 *   npm run push:tick
 */
const base = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const secret = process.env.CRON_SECRET?.trim();
const url = new URL("/api/cron/push", base);
if (secret) url.searchParams.set("secret", secret);

const res = await fetch(url, {
  method: "POST",
  headers: {
    ...(secret ? { Authorization: `Bearer ${secret}` } : {}),
  },
});

const text = await res.text();
let body = text;
try {
  body = JSON.stringify(JSON.parse(text), null, 2);
} catch {
  /* keep raw */
}

if (!res.ok) {
  console.error(`push tick failed (${res.status})\n${body}`);
  process.exit(1);
}

console.log(body);
