import type { Metadata } from "next";
import { AgentView } from "@/components/agent-page";
import { insurancePage } from "@/lib/content/agents";

export const metadata: Metadata = {
  title: insurancePage.title,
  description: insurancePage.meta,
};

export default function Page() {
  return <AgentView data={insurancePage} />;
}
