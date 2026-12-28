import { NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import { execFile } from "child_process";
import { promisify } from "util";
import { hasValidPurchase } from "@/lib/db";
import { resolveLibraryPaymentId } from "@/lib/library-access";
import { PRODUCTS } from "@/lib/constants";

const execFileAsync = promisify(execFile);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const paymentId = await resolveLibraryPaymentId(searchParams.get("payment_id"));

  if (!paymentId) {
    return NextResponse.json(
      { error: "Access denied" },
      { status: 401 }
    );
  }

  const productSlug = "builder-os-v1";
  if (!(await hasValidPurchase(paymentId, productSlug))) {
    return NextResponse.json(
      { error: "Invalid or expired purchase" },
      { status: 403 }
    );
  }

  const contentDir = path.join(process.cwd(), "content", "builder-os");
  if (!fs.existsSync(contentDir)) {
    return NextResponse.json(
      { error: "Content not found" },
      { status: 500 }
    );
  }

  const product = PRODUCTS[productSlug];
  const zipPath = path.join(process.cwd(), "data", `download-${paymentId}.zip`);

  fs.mkdirSync(path.dirname(zipPath), { recursive: true });

  if (fs.existsSync(zipPath)) {
    fs.unlinkSync(zipPath);
  }

  try {
    await execFileAsync("zip", ["-r", zipPath, "."], { cwd: contentDir });
  } catch {
    return NextResponse.json(
      { error: "Failed to create download archive" },
      { status: 500 }
    );
  }

  const zipBuffer = fs.readFileSync(zipPath);
  fs.unlinkSync(zipPath);

  return new NextResponse(zipBuffer, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${product.zipName}"`,
      "Content-Length": String(zipBuffer.length),
    },
  });
}
