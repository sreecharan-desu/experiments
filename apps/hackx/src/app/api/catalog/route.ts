import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { logError } from "@/lib/log";

export async function GET() {
  try {
    return NextResponse.json(await getCatalog(), {
      headers: {
        "Cache-Control": "public, max-age=15, s-maxage=15, stale-while-revalidate=30",
      },
    });
  } catch (error) {
    logError("catalog.public", error);
    return NextResponse.json({ error: "Catalog unavailable." }, { status: 500 });
  }
}
