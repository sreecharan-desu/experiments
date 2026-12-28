import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { SITE_NAME } from "@/lib/constants";
import { SHELL } from "@/lib/layout";

export default function LoginVerifyPage() {
  return (
    <section className="login-shell min-h-[calc(100dvh-3.5rem)]">
      <div className="login-bg" aria-hidden>
        <div className="login-bg-mesh" />
        <div className="login-bg-grid" />
      </div>

      <div className={`${SHELL} login-page py-10 sm:py-14`}>
        <Link href="/login" className="login-back mb-8 inline-flex">
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Back to sign in
        </Link>

        <div className="login-card login-card--center">
          <div className="login-sent-icon mx-auto">
            <Sparkles className="h-5 w-5 text-razorpay" strokeWidth={1.75} />
          </div>
          <h1 className="login-sent-title mt-4">Check your email</h1>
          <p className="login-sent-text mt-2">
            A secure sign-in link is on its way. Open it on this device to access{" "}
            {SITE_NAME}.
          </p>
          <p className="login-sent-spam mt-3">
            Don&apos;t see it within a minute? Check your{" "}
            <strong className="font-semibold text-ink">spam or promotions</strong>{" "}
            folder for an email from <strong className="font-semibold text-ink">{SITE_NAME}</strong>.
          </p>
          <Link href="/login" className="login-submit mt-6 inline-flex w-full sm:w-auto">
            Back to sign in
          </Link>
        </div>
      </div>
    </section>
  );
}
