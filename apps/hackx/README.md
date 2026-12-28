# hackx

course site for [hackx.wtf](https://hackx.wtf) with razorpay checkout and a launch coupon.

## stack

next.js 16 · react 19 · next-auth · razorpay · tailwind css 4 · typescript · node worker for video transcoding (`worker/`)

## run locally

```bash
npm install
cp .env.example .env.local
npm run dev
npm run worker          # optional transcode worker
```

## env

copy `.env.example` to `.env.local`.
