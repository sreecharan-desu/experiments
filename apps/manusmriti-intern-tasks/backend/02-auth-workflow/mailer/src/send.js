import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import nodemailer from "nodemailer";

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  for (const raw of readFileSync(path, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const cut = line.indexOf("=");
    const key = line.slice(0, cut).replace(/^export\s+/, "").trim();
    let value = line.slice(cut + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key && value && process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile(join(dirname(fileURLToPath(import.meta.url)), "..", ".env"));

const PLACEHOLDERS = new Set(["", "CHANGE_ME", "replace-me", "placeholder"]);

function secret(name) {
  const value = (process.env[name] || "").trim();
  return PLACEHOLDERS.has(value) ? "" : value;
}

export function mailConfigured() {
  const user = secret("EMAIL_USER");
  const pass = secret("EMAIL_PASS");
  return Boolean(user && pass && user.includes("@"));
}

function transporter() {
  const user = secret("EMAIL_USER");
  const pass = secret("EMAIL_PASS");
  if (!user || !user.includes("@") || !pass) {
    throw new Error("EMAIL_USER and EMAIL_PASS are required");
  }
  const host = secret("SMTP_HOST") || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const auth = { user, pass };
  if (host.includes("gmail.com")) {
    return nodemailer.createTransport({ service: "gmail", auth });
  }
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth,
  });
}

export async function sendMail({ to, subject, text, html }) {
  if (!to || !subject || !text) {
    throw new Error("to, subject, and text are required");
  }
  const from = secret("EMAIL_FROM") || secret("EMAIL_USER");
  const info = await transporter().sendMail({
    from,
    to,
    subject,
    text,
    html: html || undefined,
  });
  return { ok: true, provider: "nodemailer", id: info.messageId || "" };
}
