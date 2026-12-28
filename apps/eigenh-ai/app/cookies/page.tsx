import type { Metadata } from "next";
import { cookiePolicy } from "@/lib/content/legal";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: cookiePolicy.title,
  description: cookiePolicy.description,
};

export default function CookiesPage() {
  return <LegalPage doc={cookiePolicy} />;
}
