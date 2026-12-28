import type { Metadata } from "next";
import { refundPolicy } from "@/lib/content/legal";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: refundPolicy.title,
  description: refundPolicy.description,
};

export default function RefundPolicyPage() {
  return <LegalPage doc={refundPolicy} />;
}
