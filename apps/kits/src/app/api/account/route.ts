import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  getUserByEmail,
  getLinkedProviders,
  getPurchasesByEmail,
} from "@/lib/db";
import { PRODUCTS, type ProductSlug } from "@/lib/constants";
import { getProductSuccessPath } from "@/lib/product-access";

export const runtime = "nodejs";

export async function GET() {
  const session = await auth();
  const email = session?.user?.email;

  if (!email) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const user = await getUserByEmail(email);
    const providers = user ? await getLinkedProviders(user.id) : [];
    const purchases = await getPurchasesByEmail(email);

    const hasGithub = providers.includes("github");
    const hasGoogle = providers.includes("google");
    // Email/magic-link users have a verified user row but no OAuth account.
    const hasEmail = Boolean(user?.emailVerified) || providers.length === 0;

    const purchaseItems = purchases.map((p) => {
      const slug = p.product_slug as ProductSlug;
      const product = PRODUCTS[slug];
      return {
        paymentId: p.razorpay_payment_id,
        productSlug: p.product_slug,
        productName: product?.name ?? p.product_slug,
        displayPrice: product?.displayPrice ?? `$${(p.amount / 100).toFixed(0)}`,
        date: p.created_at,
        accessUrl: getProductSuccessPath(slug, p.razorpay_payment_id),
      };
    });

    return NextResponse.json({
      profile: {
        name: user?.name ?? null,
        email,
        image: user?.image ?? null,
        memberSince:
          user?.createdAt ??
          (purchases.length
            ? purchases[purchases.length - 1].created_at
            : null),
      },
      authMethods: {
        email: hasEmail,
        google: hasGoogle,
        github: hasGithub,
      },
      purchases: purchaseItems,
    });
  } catch (error) {
    console.error("[account] lookup failed:", error);
    return NextResponse.json({ error: "Lookup failed" }, { status: 500 });
  }
}
