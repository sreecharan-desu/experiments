import type { Metadata } from "next";
import { AnalyticsView } from "@/components/analytics-page";
import { followUpAnalytics } from "@/lib/content/analytics";

export const metadata: Metadata = {
  title: followUpAnalytics.title,
  description: followUpAnalytics.meta,
};

export default function Page() {
  return <AnalyticsView data={followUpAnalytics} />;
}
