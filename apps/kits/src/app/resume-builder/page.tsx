import type { Metadata } from "next";
import { Suspense } from "react";
import { PRODUCTS, SITE_NAME, SITE_URL } from "@/lib/constants";
import ResumeBuilderClient from "./resume-builder-client";
import "./resume-builder.css";

export const metadata: Metadata = {
  title: `Resume Builder — ${PRODUCTS["resume-builder"].displayPrice}`,
  description: PRODUCTS["resume-builder"].description,
  openGraph: {
    title: `Resume Builder · ${SITE_NAME}`,
    description: PRODUCTS["resume-builder"].tagline,
    url: `${SITE_URL}/resume-builder`,
    siteName: SITE_NAME,
    type: "website",
  },
};

export default function ResumeBuilderPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-0 flex-1 items-center justify-center bg-zinc-50 text-zinc-500">
          Loading resume builder…
        </div>
      }
    >
      <ResumeBuilderClient />
    </Suspense>
  );
}
