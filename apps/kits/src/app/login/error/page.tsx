import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Link2Off, ShieldAlert, ServerCrash } from "lucide-react";
import { SITE_NAME } from "@/lib/constants";
import { SHELL } from "@/lib/layout";

export const metadata: Metadata = {
  title: "Sign-in problem",
  robots: { index: false, follow: false },
};

type AuthErrorCode =
  | "Configuration"
  | "AccessDenied"
  | "Verification"
  | "Default";

type ErrorContent = {
  icon: typeof Link2Off;
  title: string;
  description: string;
};

const ERROR_CONTENT: Record<AuthErrorCode, ErrorContent> = {
  Verification: {
    icon: Link2Off,
    title: "This sign-in link expired",
    description:
      "The link may have already been used or it's been too long since it was sent. Request a fresh one — it only takes a second.",
  },
  AccessDenied: {
    icon: ShieldAlert,
    title: "Access denied",
    description:
      "You don't have permission to sign in with that account. Try a different email or provider.",
  },
  Configuration: {
    icon: ServerCrash,
    title: "Something's misconfigured",
    description: `Sign-in is temporarily unavailable on ${SITE_NAME}. Please try again in a moment.`,
  },
  Default: {
    icon: ShieldAlert,
    title: "Unable to sign in",
    description:
      "Something went wrong while signing you in. Please try again.",
  },
};

function resolveContent(error?: string): ErrorContent {
  if (error && error in ERROR_CONTENT) {
    return ERROR_CONTENT[error as AuthErrorCode];
  }
  return ERROR_CONTENT.Default;
}

export default async function LoginErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const content = resolveContent(error);
  const Icon = content.icon;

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
          <div className="login-sent-icon login-error-icon mx-auto">
            <Icon className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <h1 className="login-sent-title mt-4">{content.title}</h1>
          <p className="login-sent-text mt-2">{content.description}</p>
          <Link
            href="/login"
            className="login-submit mt-6 inline-flex w-full sm:w-auto"
          >
            Sign in again
          </Link>
        </div>
      </div>
    </section>
  );
}
