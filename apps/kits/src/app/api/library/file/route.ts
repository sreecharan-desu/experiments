import { NextResponse } from "next/server";
import { getLibraryFile } from "@/lib/library";
import { resolveLibraryPaymentId } from "@/lib/library-access";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const filePath = searchParams.get("path");
  const paymentId = await resolveLibraryPaymentId(searchParams.get("payment_id"));

  if (!paymentId) {
    return NextResponse.json({ error: "Access denied" }, { status: 401 });
  }
  if (!filePath) {
    return NextResponse.json({ error: "Path required" }, { status: 400 });
  }

  try {
    const file = await getLibraryFile(paymentId, filePath);
    return NextResponse.json(file);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Access denied";
    const status =
      message === "Unauthorized"
        ? 403
        : message === "File not found"
          ? 404
          : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
