import { sendHtmlEmail } from "@/server/email/sesClient";

const APP = "vinirjichess";

export async function deliverPasswordResetEmail(to: string, resetLink: string) {
  const subject = `Reset your ${APP} password`;
  const html = `<!DOCTYPE html>
<html lang="en">
  <body style="font-family: system-ui, -apple-system, Segoe UI, sans-serif; line-height: 1.5; color: #1a1a1a;">
    <p>Hello,</p>
    <p>We received a request to reset the password for <strong>${escapeHtml(to)}</strong>.</p>
    <p><a href="${resetLink}" style="font-weight: 700;">Click here to reset your password</a></p>
    <p>If you didn't ask for a reset, you can ignore this email.</p>
    <p>Thanks,<br>The ${APP} team</p>
  </body>
</html>`;
  const text = [
    "Hello,",
    "",
    `We received a request to reset the password for ${to}.`,
    "",
    `Reset your password: ${resetLink}`,
    "",
    "If you didn't ask for a reset, you can ignore this email.",
    "",
    `Thanks,`,
    `The ${APP} team`,
  ].join("\n");

  await sendHtmlEmail({ to, subject, html, text });
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
