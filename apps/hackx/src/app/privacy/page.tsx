import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "privacy",
  description: "How hackx.wtf uses email and payment identifiers to deliver course access.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <article className="mx-auto w-full max-w-[680px] px-4 py-24 sm:px-6">
      <p className="text-sm text-secondary">Last updated August 2026</p>
      <h1 className="font-display mt-3 text-4xl tracking-tight text-primary">Privacy</h1>
      <div className="mt-10 space-y-6 text-base leading-6 text-secondary">
        <p>
          You sign in with Google or GitHub before you pay. We receive your name, email, and profile image from that
          provider. We use the email to attach course access. We do not post to your account.
        </p>
        <p>
          Razorpay processes the payment. We collect payment identifiers so we can help if access does not arrive. We
          do not store card numbers. We do not sell personal data.
        </p>
      </div>
    </article>
  );
}
