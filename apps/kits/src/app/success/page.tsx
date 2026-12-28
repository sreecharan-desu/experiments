import Link from "next/link";
import { ArrowRight, CheckCircle2, FileText, Library } from "lucide-react";
import { ShareBar } from "@/components/share-bar";
import { PRODUCTS } from "@/lib/constants";
import { getPurchaseByPaymentId } from "@/lib/db";
import { getProductSuccessPath } from "@/lib/product-access";
import { SHELL } from "@/lib/layout";
import { LAUNCH_SHARE } from "@/lib/launch-posts";
import type { ProductSlug } from "@/lib/constants";

type Props = {
  searchParams: Promise<{ payment_id?: string }>;
};

export default async function SuccessPage({ searchParams }: Props) {
  const { payment_id } = await searchParams;
  const purchase = payment_id
    ? await getPurchaseByPaymentId(payment_id)
    : undefined;

  const productSlug = (purchase?.product_slug ?? "builder-os-v1") as ProductSlug;
  const product = PRODUCTS[productSlug] ?? PRODUCTS["builder-os-v1"];
  const isResume = productSlug === "resume-builder";
  const accessPath = payment_id
    ? getProductSuccessPath(productSlug, payment_id)
    : null;

  return (
    <section className="flex min-h-[70vh] items-center border-b border-line py-20">
      <div className={`${SHELL} mx-auto max-w-lg text-center`}>
        <div className="gp-fade-up mx-auto mb-6 flex size-16 items-center justify-center rounded-full border border-line bg-positive-bg">
          <CheckCircle2
            className="h-8 w-8 text-positive"
            strokeWidth={1.75}
          />
        </div>
        <h1 className="gp-fade-up text-[clamp(1.75rem,3vw,2.25rem)] font-extrabold tracking-[-0.03em] text-ink">
          You&apos;re in.
        </h1>
        <p className="gp-fade-up mt-3 text-[15px] leading-relaxed text-muted">
          {isResume
            ? `${product.name} is unlocked. Head back to the editor — unlimited edits and prints.`
            : `Your ${product.name} library is ready. Open it anytime from your Kits account.`}
        </p>
        {purchase && (
          <p className="gp-fade-up mt-2 text-[12px] text-muted-2">
            Receipt sent to {purchase.email}
          </p>
        )}
        {payment_id && accessPath ? (
          <div className="gp-fade-up mt-8 space-y-3">
            <Link
              href={accessPath}
              className="btn-primary btn-lg inline-flex w-full rounded-xl px-6 sm:w-auto"
            >
              {isResume ? (
                <FileText className="h-4 w-4" />
              ) : (
                <Library className="h-4 w-4" />
              )}
              {isResume ? "Open resume builder" : "Open your library"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            {!isResume && (
              <div className="pt-4 text-left">
                <ShareBar
                  url={LAUNCH_SHARE.tweetUrl}
                  title="Builder OS"
                  tweetText="Just grabbed Builder OS — freelance, product, X growth & AI templates in a private library. Worth it:"
                  compact
                />
              </div>
            )}
          </div>
        ) : (
          <p className="gp-fade-up mt-6 text-[13px] text-muted">
            Missing payment reference. Check your email for the access link.
          </p>
        )}
      </div>
    </section>
  );
}
