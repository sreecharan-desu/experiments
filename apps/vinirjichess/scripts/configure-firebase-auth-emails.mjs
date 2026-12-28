/**
 * Update Firebase Auth email templates (password reset + verify email).
 *
 *   node --env-file=.env.local scripts/configure-firebase-auth-emails.mjs
 *
 * Requires firebase-service-account.json (or FIREBASE_SERVICE_ACCOUNT) with
 * permission to edit Identity Platform config.
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { GoogleAuth } from "google-auth-library";

const APP = "vinirjichess";

const RESET_SUBJECT = `Reset your ${APP} password`;
const RESET_BODY = `<p>Hello,</p>
<p>We received a request to reset the password for <strong>%EMAIL%</strong>.</p>
<p><a href="%LINK%">Click here to reset your password</a></p>
<p>If you didn't ask for a reset, you can ignore this email.</p>
<p>Thanks,<br>The ${APP} team</p>`;

const VERIFY_SUBJECT = `Verify your ${APP} email`;
const VERIFY_BODY = `<p>Hello %DISPLAY_NAME%,</p>
<p>Thanks for signing up. Confirm your email to finish creating your account.</p>
<p><a href="%LINK%">Click here to verify your email</a></p>
<p>If you didn't create an account, you can ignore this email.</p>
<p>Thanks,<br>The ${APP} team</p>`;

function loadServiceAccount() {
  const json = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (json) return JSON.parse(json);
  const path = join(process.cwd(), "firebase-service-account.json");
  if (!existsSync(path)) {
    throw new Error("Missing firebase-service-account.json or FIREBASE_SERVICE_ACCOUNT");
  }
  return JSON.parse(readFileSync(path, "utf8"));
}

async function accessToken(credentials) {
  const auth = new GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/cloud-platform"],
  });
  const client = await auth.getClient();
  const token = await client.getAccessToken();
  if (!token.token) throw new Error("Could not obtain Google access token");
  return token.token;
}

async function patchConfig(projectId, token, updateMask, payload) {
  const url = new URL(
    `https://identitytoolkit.googleapis.com/admin/v2/projects/${projectId}/config`,
  );
  url.searchParams.set("updateMask", updateMask);

  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`PATCH failed (${res.status}): ${text.slice(0, 400)}`);
  }
  return JSON.parse(text);
}

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
if (!projectId) throw new Error("NEXT_PUBLIC_FIREBASE_PROJECT_ID is not set");

const credentials = loadServiceAccount();
const token = await accessToken(credentials);

console.log(`Updating Firebase Auth email templates for ${projectId}…`);

try {
  const updateMask = [
    "notification.sendEmail.resetPasswordTemplate.subject",
    "notification.sendEmail.resetPasswordTemplate.body",
    "notification.sendEmail.resetPasswordTemplate.bodyFormat",
    "notification.sendEmail.verifyEmailTemplate.subject",
    "notification.sendEmail.verifyEmailTemplate.body",
    "notification.sendEmail.verifyEmailTemplate.bodyFormat",
  ].join(",");

  const config = await patchConfig(projectId, token, updateMask, {
    notification: {
      sendEmail: {
        resetPasswordTemplate: {
          subject: RESET_SUBJECT,
          body: RESET_BODY,
          bodyFormat: "HTML",
        },
        verifyEmailTemplate: {
          subject: VERIFY_SUBJECT,
          body: VERIFY_BODY,
          bodyFormat: "HTML",
        },
      },
    },
  });

  const reset = config.notification?.sendEmail?.resetPasswordTemplate;
  const verify = config.notification?.sendEmail?.verifyEmailTemplate;

  console.log("✓ Password reset subject:", reset?.subject);
  console.log("✓ Verify email subject:", verify?.subject);
  console.log("Done.");
} catch (err) {
  console.warn(String(err));
  console.log("");
  console.log("Firebase blocked API template edits for this project.");
  console.log("Password reset now uses SES via POST /api/auth/password-reset instead.");
  console.log("");
  console.log("Optional — paste this in Firebase Console → Authentication → Templates → Password reset:");
  console.log("Subject:", RESET_SUBJECT);
  console.log("Body (HTML):");
  console.log(RESET_BODY);
}
