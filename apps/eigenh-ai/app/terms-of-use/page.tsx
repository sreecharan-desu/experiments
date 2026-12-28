import type { Metadata } from "next";
import { termsOfUse } from "@/lib/content/legal";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: termsOfUse.title,
  description: termsOfUse.description,
};

export default function TermsOfUsePage() {
  return <LegalPage doc={termsOfUse} />;
}
