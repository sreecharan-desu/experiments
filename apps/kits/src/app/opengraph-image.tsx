import { ImageResponse } from "next/og";
import {
  OgCanvas,
  OG_CONTENT_TYPE,
  OG_SIZE,
  productOgContent,
} from "@/lib/og-image";
import { getProductPricing, LAUNCH_PRODUCT } from "@/lib/launch";
import { CREATOR_NAME, PRODUCTS, SITE_NAME } from "@/lib/constants";

export const alt = `${PRODUCTS[LAUNCH_PRODUCT].name} — ${SITE_NAME} by ${CREATOR_NAME}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const dynamic = "force-dynamic";

export default async function Image() {
  const pricing = await getProductPricing(LAUNCH_PRODUCT);
  const content = productOgContent(LAUNCH_PRODUCT, pricing);

  return new ImageResponse(
    <OgCanvas {...content} />,
    { ...OG_SIZE }
  );
}
