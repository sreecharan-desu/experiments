import type { Metadata } from "next";
import { privacyPolicy } from "@/lib/content/legal";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: privacyPolicy.title,
  description: privacyPolicy.description,
};

export default function PrivacyPolicyPage() {
  return <LegalPage doc={privacyPolicy} />;
}
