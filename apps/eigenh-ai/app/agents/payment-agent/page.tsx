import type { Metadata } from "next";
import { AgentView } from "@/components/agent-page";
import { paymentPage } from "@/lib/content/agents";

export const metadata: Metadata = {
  title: paymentPage.title,
  description: paymentPage.meta,
};

export default function Page() {
  return <AgentView data={paymentPage} />;
}
