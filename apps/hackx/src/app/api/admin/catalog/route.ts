import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { addCoupon, listCoupons, removeCoupon, savePrices, updateCoupon } from "@/lib/catalog";
import { saveCommunity } from "@/lib/whatsapp";
import { logError } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fail(error: unknown, scope: string) {
  const message = error instanceof Error ? error.message : "Could not save.";
  if (
    message.startsWith("Price") ||
    message.startsWith("Percent") ||
    message.startsWith("Limit") ||
    message.startsWith("Use 3") ||
    message === "Unknown course." ||
    message === "That coupon already exists." ||
    message === "Coupon not found." ||
    message.startsWith("Enter a WhatsApp") ||
    message.startsWith("WhatsApp links") ||
    message.startsWith("Use a chat.whatsapp")
  ) {
    return NextResponse.json({ error: message }, { status: 400 });
  }
  logError(scope, error);
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  return NextResponse.json({ coupons: await listCoupons() });
}

export async function PUT(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  try {
    const body = (await request.json()) as {
      prices?: { courseId: string; launchPriceInr: number }[];
      community?: { courseId: string; whatsappUrl?: string; whatsappEnabled?: boolean }[];
    };
    if (!Array.isArray(body.prices)) {
      return NextResponse.json({ error: "Missing prices." }, { status: 400 });
    }
    const catalog = await savePrices(body.prices);
    const community = Array.isArray(body.community) ? await saveCommunity(body.community) : undefined;
    return NextResponse.json({ ok: true, catalog, community });
  } catch (error) {
    return fail(error, "admin.prices");
  }
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  try {
    const body = (await request.json()) as {
      code?: string;
      percent?: number;
      limit?: number;
      featured?: boolean;
    };
    const coupons = await addCoupon({
      code: body.code ?? "",
      percent: body.percent,
      limit: body.limit,
      featured: body.featured,
    });
    return NextResponse.json({ ok: true, coupons });
  } catch (error) {
    return fail(error, "admin.coupons.add");
  }
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  try {
    const body = (await request.json()) as {
      code?: string;
      percent?: number;
      limit?: number;
      active?: boolean;
      featured?: boolean;
    };
    const coupons = await updateCoupon({
      code: body.code ?? "",
      percent: body.percent,
      limit: body.limit,
      active: body.active,
      featured: body.featured,
    });
    return NextResponse.json({ ok: true, coupons });
  } catch (error) {
    return fail(error, "admin.coupons.update");
  }
}

export async function DELETE(request: Request) {
  const admin = await requireAdmin();
  if (!admin.ok) return admin.response;
  try {
    const body = (await request.json()) as { code?: string };
    const coupons = await removeCoupon(body.code ?? "");
    return NextResponse.json({ ok: true, coupons });
  } catch (error) {
    return fail(error, "admin.coupons.remove");
  }
}
