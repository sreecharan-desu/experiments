import crypto from "crypto";
import nodemailer from "nodemailer";

const transporter = () =>
  nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD?.replace(/\s/g, ""),
    },
  });

const sign = (data) =>
  crypto.createHmac("sha256", process.env.OTP_SECRET).update(data).digest("hex");

// Keyed hash of the code, bound to the email and expiry. A plain SHA-256 of a
// 6-digit code can be brute-forced from the token in milliseconds.
const codeHash = (email, exp, code) => sign(`code:${email}:${exp}:${code}`);

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const { action, email, token, otp } = req.body || {};

  if (action === "send") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || ""))
      return res.status(400).json({ error: "Invalid email" });

    const code = String(crypto.randomInt(100000, 1000000));
    const exp = Date.now() + 10 * 60 * 1000;
    const hash = codeHash(email, exp, code);
    const payload = `${email}:${exp}:${hash}`;
    const sig = sign(payload);

    try {
      await transporter().sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: "Your verification code",
        text: `Your code is ${code}. It expires in 10 minutes.`,
      });
    } catch {
      return res.status(502).json({ error: "Could not send the code" });
    }

    return res.json({
      token: Buffer.from(`${payload}:${sig}`).toString("base64url"),
    });
  }

  if (action === "verify") {
    try {
      const raw = Buffer.from(token, "base64url").toString();
      // The email itself may contain ":", so read the fixed fields from the end.
      const parts = raw.split(":");
      const sig = parts.pop();
      const hash = parts.pop();
      const exp = parts.pop();
      const addr = parts.join(":");
      const payload = `${addr}:${exp}:${hash}`;
      if (sig !== sign(payload) || Date.now() > Number(exp))
        return res.status(400).json({ error: "Code expired" });
      if (codeHash(addr, exp, String(otp)) !== hash)
        return res.status(400).json({ error: "Wrong code" });
      return res.json({ ok: true });
    } catch {
      return res.status(400).json({ error: "Invalid request" });
    }
  }

  res.status(400).json({ error: "Unknown action" });
}
