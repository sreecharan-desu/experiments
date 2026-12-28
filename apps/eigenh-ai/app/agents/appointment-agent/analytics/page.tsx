import type { Metadata } from "next";
import { AnalyticsView } from "@/components/analytics-page";
import { appointmentAnalytics } from "@/lib/content/analytics";

export const metadata: Metadata = {
  title: appointmentAnalytics.title,
  description: appointmentAnalytics.meta,
};

export default function Page() {
  return <AnalyticsView data={appointmentAnalytics} />;
}
