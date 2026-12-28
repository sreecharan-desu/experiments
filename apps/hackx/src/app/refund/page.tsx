import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "refunds",
  description: "Refund policy for hackx.wtf launch courses.",
  path: "/refund",
});

export default function RefundPage() {
  return (
    <article className="mx-auto w-full max-w-[680px] px-4 py-24 sm:px-6">
      <p className="text-sm text-secondary">Last updated August 2026</p>
      <h1 className="font-display mt-3 text-4xl tracking-tight text-primary">Refunds</h1>
      <div className="mt-10 space-y-6 text-base leading-6 text-secondary">
        <p>
          Course purchases are generally not refundable once access has been sent. Prices are launch pricing, and
          the HACK25 cohort coupon is limited to the first 50 paid enrollments.
        </p>
        <p>
          If checkout charged you twice, or access never arrived, write in with your Razorpay payment id and we will
          fix the charge or the access.
        </p>
      </div>
    </article>
  );
}
