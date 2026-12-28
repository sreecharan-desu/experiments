import { ImageResponse } from "next/og";
import {
  OgCanvas,
  OG_CONTENT_TYPE,
  OG_SIZE,
  productOgContent,
} from "@/lib/og-image";
import { getProductPricing } from "@/lib/launch";
import { CREATOR_NAME, SITE_NAME } from "@/lib/constants";

export const alt = `Builder OS v1 — ${SITE_NAME} by ${CREATOR_NAME}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const dynamic = "force-dynamic";

export default async function Image() {
  const pricing = await getProductPricing("builder-os-v1");

  return new ImageResponse(
    <OgCanvas {...productOgContent("builder-os-v1", pricing)} />,
    { ...OG_SIZE }
  );
}
