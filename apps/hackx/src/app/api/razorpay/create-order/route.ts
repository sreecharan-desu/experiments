import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { COURSES, inPaise, isCourseId } from "@/lib/courses";
import { CatalogChangedError, quoteOrder } from "@/lib/catalog";
import { canAccessCourse } from "@/lib/entitlements";
import { logError, logInfo } from "@/lib/log";
import { getRazorpay, publicKeyId, readRazorpayConfig } from "@/lib/razorpay";
import { reserveCredit } from "@/lib/referrals";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "create-order"), 12)) {
    return NextResponse.json({ error: "Too many attempts. Wait a minute." }, { status: 429 });
  }
  try {
    const body = (await request.json()) as {
      courseId?: string;
      coupon?: string;
      referral?: string;
      applyCredit?: boolean;
      revision?: number;
      referralRevision?: number;
      amountInr?: number;
    };

    const session = await auth();
    const email = session?.user?.email?.trim() ?? "";
    if (!email) {
      return NextResponse.json({ error: "Sign in before you pay." }, { status: 401 });
    }

    logInfo("checkout.create-order", { courseId: body.courseId ?? null, hasCoupon: Boolean(body.coupon) });

    if (!isCourseId(body.courseId)) {
      return NextResponse.json({ error: "Unknown course." }, { status: 400 });
    }

    if (await canAccessCourse(email, body.courseId)) {
      return NextResponse.json({ error: "You already have this course.", alreadyOwned: true }, { status: 409 });
    }

    const config = readRazorpayConfig();
    if (!config.ok) {
      return NextResponse.json({ error: config.error }, { status: 503 });
    }

    const quoted = await quoteOrder({
      courseId: body.courseId,
      coupon: body.coupon,
      referral: body.referral,
      applyCredit: body.applyCredit,
      buyerEmail: email,
      revision: body.revision,
      referralRevision: body.referralRevision,
      amountInr: body.amountInr,
    });
    const course = COURSES[body.courseId];
    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: inPaise(quoted.amountInr),
      currency: "INR",
      receipt: `hx_${course.id}_${Date.now()}`.slice(0, 40),
      notes: {
        product: "hackx-course",
        courseId: course.id,
        courseName: course.name,
        coupon: quoted.coupon?.code ?? "",
        referral: quoted.referral?.code ?? "",
        referrerEmail: quoted.referral?.referrerEmail ?? "",
        refereeDiscountInr: String(quoted.referral?.discountInr ?? 0),
        creditInr: String(quoted.creditInr),
        revision: String(quoted.catalog.revision),
        email,
      },
    });

    if (quoted.creditInr > 0) {
      await reserveCredit(email, order.id, quoted.creditInr);
    }

    const keyId = publicKeyId();
    if (!keyId.startsWith("rzp_")) {
      logError("checkout.create-order", new Error("Public Razorpay key is missing or invalid"));
      return NextResponse.json({ error: "Payments aren't available right now. Try again in a few minutes." }, { status: 503 });
    }

    logInfo("checkout.create-order.ok", {
      orderId: order.id,
      courseId: course.id,
      couponApplied: Boolean(quoted.coupon),
      referralApplied: Boolean(quoted.referral),
      creditInr: quoted.creditInr,
      amountInr: quoted.amountInr,
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      couponApplied: Boolean(quoted.coupon),
      couponCode: quoted.coupon?.code ?? null,
      amountInr: quoted.amountInr,
      revision: quoted.catalog.revision,
      catalog: quoted.catalog,
      name: SITE.name,
    });
  } catch (error) {
    if (error instanceof CatalogChangedError) {
      return NextResponse.json(
        { error: error.message, priceChanged: true, catalog: error.catalog },
        { status: 409 },
      );
    }
    if (error instanceof Error && error.message.startsWith("Credit changed")) {
      return NextResponse.json({ error: error.message, priceChanged: true }, { status: 409 });
    }
    logError("checkout.create-order", error);
    return NextResponse.json(
      { error: "We couldn't start checkout. Please try again in a few minutes." },
      { status: 500 },
    );
  }
}
