import type { Metadata } from "next";
import { getProductPricing } from "@/lib/launch";
import { LaunchKitClient } from "./launch-kit-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Launch kit",
  robots: { index: false, follow: false },
};

export default async function LaunchKitPage() {
  const pricing = await getProductPricing("builder-os-v1");
  return <LaunchKitClient pricing={pricing} />;
}
