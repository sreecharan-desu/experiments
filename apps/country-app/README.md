# country-app

shows your country and its cctld from your ip, with optional email verification by otp.

## features

- country from vercel's `x-vercel-ip-country` header, no third-party geo api (`api/geo.js`)
- email otp through nodemailer (`api/otp.js`)
- light and dark theme

## stack

html · vercel serverless functions · nodemailer

## run locally

```bash
npm install
vercel dev
```

## env

copy `.env.example` to `.env`: `EMAIL_USER`, `EMAIL_PASSWORD`, `OTP_SECRET`.
