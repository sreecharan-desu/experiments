#!/usr/bin/env node
/**
 * One-command demo for Vinirji Chess module (no auth).
 *
 *   npm run demo
 */
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const port = process.env.DEMO_PORT || "3000";

writeFileSync(
  join(root, ".env.demo"),
  `NEXT_PUBLIC_DEMO_NO_AUTH=1\nDEMO_NO_AUTH=1\nNEXT_PUBLIC_APP_URL=http://localhost:${port}\n`,
);

console.log("\n  Vinirji Chess demo (no auth · blue/white)");
console.log(`  → http://localhost:${port}`);
console.log("  Guest session is automatic. Ctrl+C to stop.\n");

const child = spawn("npx", ["next", "dev", "-p", port], {
  cwd: root,
  stdio: "inherit",
  env: {
    ...process.env,
    NEXT_PUBLIC_DEMO_NO_AUTH: "1",
    DEMO_NO_AUTH: "1",
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || `http://localhost:${port}`,
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "demo",
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "demo.local",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "demo",
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "demo",
  },
});

child.on("exit", (code) => process.exit(code ?? 0));
process.on("SIGINT", () => child.kill("SIGINT"));
process.on("SIGTERM", () => child.kill("SIGTERM"));
