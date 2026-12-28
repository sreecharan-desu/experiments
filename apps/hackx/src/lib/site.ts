export const SITE = {
  name: "hackx.wtf",
  domain: "hackx.wtf",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://hackx.wtf",
  tagline: "learn the stuff you actually need to build",
  description:
    "we teach the best of dsa, development, and ai/ml — what actually needs to be taught. learn the stuff you actually need to build.",
  twitter: "https://x.com/sreecharandesu",
  github: "https://github.com/sreecharan-desu",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hello@hackx.wtf",
} as const;

export const COUPON = {
  code: "HACK25",
  percent: 25,
  limit: 50,
} as const;
