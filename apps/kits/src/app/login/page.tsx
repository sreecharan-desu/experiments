import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginPageClient } from "@/components/auth/login-page-client";
import { auth } from "@/auth";
import { ensureDatabaseReady } from "@/lib/db";
import { PRODUCTS } from "@/lib/constants";
import {
  DEFAULT_SIGN_IN_CALLBACK,
  parseCheckoutProductFromCallback,
} from "@/lib/product-access";
import { getProductPricing } from "@/lib/launch";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function safeCallbackUrl(raw?: string) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return DEFAULT_SIGN_IN_CALLBACK;
  }
  return raw;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  try {
    await ensureDatabaseReady();
  } catch {
    // Schema initializes on first successful DB connection.
  }

  const params = await searchParams;
  const callbackUrl = safeCallbackUrl(params.callbackUrl);
  const session = await auth();

  if (session?.user) {
    redirect(callbackUrl);
  }

  const checkoutProductSlug = parseCheckoutProductFromCallback(callbackUrl);
  const checkoutPricing = checkoutProductSlug
    ? await getProductPricing(checkoutProductSlug)
    : null;

  if (checkoutProductSlug && !(checkoutProductSlug in PRODUCTS)) {
    redirect(DEFAULT_SIGN_IN_CALLBACK);
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center text-muted">
          Loading…
        </div>
      }
    >
      <LoginPageClient
        callbackUrl={callbackUrl}
        checkoutProductSlug={checkoutProductSlug}
        checkoutPricing={checkoutPricing}
      />
    </Suspense>
  );
}
