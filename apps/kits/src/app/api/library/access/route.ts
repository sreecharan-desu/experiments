import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { resolveLibraryPaymentId } from "@/lib/library-access";

export async function GET() {
  try {
    const session = await auth();
    const paymentId = await resolveLibraryPaymentId(null);

    return NextResponse.json({
      hasAccess: Boolean(paymentId),
      paymentId,
      user: session?.user
        ? {
            name: session.user.name,
            email: session.user.email,
            image: session.user.image,
          }
        : null,
    });
  } catch (error) {
    console.error("Library access error:", error);
    return NextResponse.json({ hasAccess: false, paymentId: null }, { status: 500 });
  }
}
