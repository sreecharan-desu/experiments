import type { Metadata } from "next";
import { AnalyticsView } from "@/components/analytics-page";
import { insuranceAnalytics } from "@/lib/content/analytics";

export const metadata: Metadata = {
  title: insuranceAnalytics.title,
  description: insuranceAnalytics.meta,
};

export default function Page() {
  return <AnalyticsView data={insuranceAnalytics} />;
}
