import nodemailer from "nodemailer";
import * as sesv2 from "@aws-sdk/client-sesv2";
import { CREATOR_NAME, SITE_NAME, SITE_URL, type ProductSlug } from "@/lib/constants";
import { getProductAccessUrl } from "@/lib/product-access";

const isProduction = process.env.DOCKER_ENV === "true";
const forceGmail = process.env.FORCE_GMAIL === "true";

let sesTransporter: nodemailer.Transporter | null = null;

if (isProduction && !forceGmail) {
  const accessKeyId =
    process.env.PROD_AWS_ACCESS_KEY_NEWONE_AFTER_LEAK ||
    process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey =
    process.env.PROD_AWS_ACCESS_KEY_SECRET_NEWONE_AFTER_LEAK ||
    process.env.AWS_SECRET_ACCESS_KEY;
  const region = process.env.AWS_REGION || "ap-south-1";

  if (accessKeyId && secretAccessKey) {
    const sesClient = new sesv2.SESv2Client({
      region,
      credentials: { accessKeyId, secretAccessKey },
    });

    sesTransporter = nodemailer.createTransport({
      SES: {
        sesClient,
        SendEmailCommand: sesv2.SendEmailCommand,
      },
    } as nodemailer.TransportOptions);
  }
}

function getGmailTransporter() {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS?.replace(/\s/g, "");
  if (!user || !pass) return null;
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
}

function getTransporter() {
  return sesTransporter ?? getGmailTransporter();
}

function getFromAddress() {
  return (
    process.env.EMAIL_FROM ||
    (process.env.SES_FROM_EMAIL
      ? `"${SITE_NAME}" <${process.env.SES_FROM_EMAIL}>`
      : `"${SITE_NAME}" <noreply@localhost>`)
  );
}

/** A real, monitored Reply-To improves trust signals vs. a bare no-reply. */
function getReplyToAddress() {
  return (
    process.env.EMAIL_REPLY_TO ||
    process.env.SES_FROM_EMAIL ||
    undefined
  );
}

function emailShell(title: string, body: string, preheader = "") {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#fafaf9;font-family:system-ui,-apple-system,sans-serif;color:#1c1917;">
  ${
    preheader
      ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${preheader}&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;</div>`
      : ""
  }
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#fafaf9;padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:480px;background:#ffffff;border:1px solid #e7e5e4;border-radius:16px;padding:32px 28px;">
        <tr><td>
          <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#78716c;letter-spacing:0.04em;text-transform:uppercase;">${SITE_NAME}</p>
          <h1 style="margin:0 0 16px;font-size:22px;font-weight:800;letter-spacing:-0.03em;line-height:1.2;">${title}</h1>
          ${body}
          <p style="margin:24px 0 0;font-size:12px;color:#a8a29e;line-height:1.5;">${SITE_NAME} by ${CREATOR_NAME} · <a href="${SITE_URL}" style="color:#78716c;">${SITE_URL.replace(/^https?:\/\//, "")}</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

async function sendMail(options: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn("[mail] No transporter configured — email not sent:", options.subject);
    return false;
  }

  try {
    await transporter.sendMail({
      from: getFromAddress(),
      replyTo: getReplyToAddress(),
      to: options.to,
      subject: options.subject,
      // A matching plain-text part is one of the strongest deliverability
      // signals — HTML-only emails are heavily penalised by spam filters.
      text: options.text,
      html: options.html,
      headers: {
        "X-Entity-Ref-ID": `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      },
    });
    return true;
  } catch (err) {
    console.error("[mail] Send failed:", err);
    return false;
  }
}

export async function sendMagicLinkEmail(email: string, url: string) {
  const html = emailShell(
    "Sign in to your library",
    `<p style="margin:0 0 20px;font-size:15px;line-height:1.55;color:#44403c;">Click below to sign in. This link expires in 24 hours.</p>
     <a href="${url}" style="display:inline-block;background:#171717;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 22px;border-radius:10px;">Sign in to ${SITE_NAME}</a>
     <p style="margin:20px 0 0;font-size:13px;line-height:1.55;color:#78716c;word-break:break-all;">Or paste this link into your browser:<br><a href="${url}" style="color:#78716c;">${url}</a></p>
     <p style="margin:16px 0 0;font-size:12px;color:#a8a29e;line-height:1.5;">If you didn't request this, you can safely ignore this email.</p>`,
    `Your ${SITE_NAME} sign-in link (expires in 24 hours).`
  );

  const text = `Sign in to ${SITE_NAME}

Click the link below to sign in. It expires in 24 hours.

${url}

If you didn't request this, you can safely ignore this email.

— ${SITE_NAME} by ${CREATOR_NAME}
${SITE_URL}`;

  return sendMail({
    to: email,
    subject: `Sign in to ${SITE_NAME}`,
    html,
    text,
  });
}

export async function sendPurchaseReceiptEmail(options: {
  email: string;
  paymentId: string;
  productName: string;
  productSlug?: ProductSlug;
}) {
  const slug = options.productSlug ?? "builder-os-v1";
  const accessUrl = getProductAccessUrl(slug, options.paymentId);
  const loginUrl = `${SITE_URL}/login?callbackUrl=${encodeURIComponent(
    slug === "resume-builder" ? "/resume-builder" : "/builder-os"
  )}`;

  const isResume = slug === "resume-builder";
  const title = isResume ? "Your resume builder is ready" : "Your library is ready";
  const lead = isResume
    ? `<p style="margin:0 0 8px;font-size:15px;line-height:1.55;color:#44403c;">Thanks for grabbing <strong>${options.productName}</strong>. Open the editor anytime to print your resume.</p>`
    : `<p style="margin:0 0 8px;font-size:15px;line-height:1.55;color:#44403c;">Thanks for grabbing <strong>${options.productName}</strong>. Your private library is live.</p>`;
  const cta = isResume ? "Open resume builder" : "Open library";

  const html = emailShell(
    title,
    `${lead}
     <p style="margin:0 0 20px;font-size:14px;line-height:1.55;color:#78716c;">Bookmark the link or sign in with this email to access without the URL.</p>
     <a href="${accessUrl}" style="display:inline-block;background:#171717;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 22px;border-radius:10px;margin-right:8px;">${cta}</a>
     <a href="${loginUrl}" style="display:inline-block;background:#f5f5f4;color:#1c1917;text-decoration:none;font-size:14px;font-weight:600;padding:12px 22px;border-radius:10px;border:1px solid #e7e5e4;">Sign in to save access</a>
     <p style="margin:20px 0 0;font-size:12px;color:#a8a29e;word-break:break-all;">Direct link: ${accessUrl}</p>`,
    `Your ${options.productName} access link is ready.`
  );

  const text = `${title}

Thanks for grabbing ${options.productName}.

${isResume ? "Open the editor anytime to print your resume:" : "Your private library is live:"}
${accessUrl}

Prefer to sign in? Use this email at:
${loginUrl}

Payment ID: ${options.paymentId}

— ${SITE_NAME} by ${CREATOR_NAME}
${SITE_URL}`;

  return sendMail({
    to: options.email,
    subject: `${options.productName} — your access link`,
    html,
    text,
  });
}
