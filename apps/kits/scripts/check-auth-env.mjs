#!/usr/bin/env node
/**
 * Prints which auth env vars are set. Run: node scripts/check-auth-env.mjs
 */

const required = [
  ["AUTH_SECRET", "Session encryption — run: openssl rand -base64 32"],
  ["AUTH_URL", "Production: https://kits.sreecharandesu.in"],
  ["DATABASE_URL", "Neon — required for sign-in sessions"],
];

const github = [
  ["GITHUB_ID", "GitHub OAuth App → Client ID"],
  ["GITHUB_SECRET", "GitHub OAuth App → Client secret"],
];

const google = [
  ["GOOGLE_CLIENT_ID", "Google Cloud → OAuth client ID"],
  ["GOOGLE_CLIENT_SECRET", "Google Cloud → OAuth client secret"],
];

const mail = [
  ["SES_FROM_EMAIL or EMAIL_FROM", "Verified SES sender (e.g. no-reply-ems@rguktong.in)"],
  ["AWS_ACCESS_KEY_ID", "SES (or FORCE_GMAIL=true + EMAIL_USER/PASS locally)"],
];

function check(group, label) {
  console.log(`\n${label}`);
  for (const [key, hint] of group) {
    const alt = key.includes(" or ") ? key.split(" or ") : [key];
    const set = alt.some((k) => process.env[k.trim()]?.length > 0);
    console.log(`  ${set ? "✓" : "✗"} ${key}`);
    if (!set) console.log(`      → ${hint}`);
  }
}

console.log("Kits auth environment check\n");

for (const [k, v] of required) {
  if (!process.env[k]) {
    console.log(`Load .env first: export $(grep -v '^#' .env | xargs)  OR  use Vercel env\n`);
    break;
  }
}

check(required, "Core");
check(github, "GitHub login (optional but recommended)");
check(google, "Google login (optional)");
check(mail, "Magic link + purchase emails");

const ghReady = process.env.GITHUB_ID && process.env.GITHUB_SECRET;
const googleReady = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET;
console.log("\nLogin buttons on /login:");
console.log(`  GitHub: ${ghReady ? "will show" : "hidden until GITHUB_ID + GITHUB_SECRET set"}`);
console.log(`  Google: ${googleReady ? "will show" : "hidden until GOOGLE_CLIENT_* set"}`);
console.log("  Email magic link: always on (needs mail config)\n");

console.log("Callback URLs to register:");
console.log("  GitHub: https://kits.sreecharandesu.in/api/auth/callback/github");
console.log("  Google: https://kits.sreecharandesu.in/api/auth/callback/google");
console.log("  Local:  http://localhost:3000/api/auth/callback/{github|google}\n");
