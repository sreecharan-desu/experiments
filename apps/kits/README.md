# kits

digital products store: templates, systems and playbooks for builders. source and demo: [experiments/apps/kits](https://github.com/sreecharan-desu/experiments/tree/main/apps/kits).

## features

- home (`/`), catalog (`/products`) and product pages (`/[slug]`)
- razorpay checkout in usd with protected downloads
- add a product: add it to `CATALOG` in `src/lib/constants.ts`, then to `PRODUCTS` with pricing and zip name when it's ready to sell

## stack

next.js 16 · typescript · tailwind css 4 · next-auth · razorpay · nodemailer · neon postgres

## run locally

```bash
npm ci
cp .env.example .env.local
npm run dev
```

## env

copy `.env.example` to `.env.local`.

| variable | description |
|---|---|
| `RAZORPAY_KEY_ID` | razorpay api key |
| `RAZORPAY_KEY_SECRET` | razorpay secret |
| `DEV_MODE` | `true` skips razorpay and auto-succeeds (local only). `false` in production |
| `NEXT_PUBLIC_SITE_URL` | site url |

## checks

```bash
npm run lint
npm run typecheck
npm run build
```

there is no automated test suite yet. ci (`.github/workflows/ci.yml`) runs the same three checks. see `.env.example` for all variables (`DATABASE_URL` and `AUTH_SECRET` are required for auth).
