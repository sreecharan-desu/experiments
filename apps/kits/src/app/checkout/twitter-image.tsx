import { ImageResponse } from "next/og";
import {
  checkoutOgContent,
  OgCanvas,
  OG_CONTENT_TYPE,
  OG_SIZE,
} from "@/lib/og-image";
import { getProductPricing, LAUNCH_PRODUCT } from "@/lib/launch";
import { CREATOR_NAME, SITE_NAME } from "@/lib/constants";

export const alt = `Checkout — ${SITE_NAME} by ${CREATOR_NAME}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const dynamic = "force-dynamic";

export default async function Image() {
  const pricing = await getProductPricing(LAUNCH_PRODUCT);

  return new ImageResponse(
    <OgCanvas {...checkoutOgContent(pricing)} />,
    { ...OG_SIZE }
  );
}
