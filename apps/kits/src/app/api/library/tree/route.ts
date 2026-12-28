import { NextResponse } from "next/server";
import { getLibraryTree } from "@/lib/library";
import { resolveLibraryPaymentId } from "@/lib/library-access";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const paymentId = await resolveLibraryPaymentId(searchParams.get("payment_id"));

  if (!paymentId) {
    return NextResponse.json({ error: "Access denied" }, { status: 401 });
  }

  try {
    const tree = await getLibraryTree(paymentId);
    return NextResponse.json({ tree, paymentId });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Access denied";
    const status = message === "Unauthorized" ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
