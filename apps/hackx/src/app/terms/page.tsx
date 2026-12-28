import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "terms",
  description: "Terms for buying hackx.wtf courses, including launch pricing and the HACK25 coupon.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <article className="mx-auto w-full max-w-[680px] px-4 py-24 sm:px-6">
      <p className="text-sm text-secondary">Last updated August 2026</p>
      <h1 className="font-display mt-3 text-4xl tracking-tight text-primary">Terms</h1>
      <div className="mt-10 space-y-6 text-base leading-6 text-secondary">
        <p>
          hackx.wtf sells access to recorded teaching. Buying a course gives you a personal license to watch the
          material. It does not transfer copyright, let you redistribute videos, or enroll other people on your
          payment.
        </p>
        <p>
          Launch pricing and the HACK25 coupon are limited as described on the site. Once the first 50 paid HACK25
          orders are collected, the coupon closes.
        </p>
        <p>Access is delivered to the email collected by Razorpay at checkout. Keep your payment id.</p>
      </div>
    </article>
  );
}
