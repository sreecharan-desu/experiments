import type { Metadata } from "next";
import { AgentView } from "@/components/agent-page";
import { reputationPage } from "@/lib/content/agents";

export const metadata: Metadata = {
  title: reputationPage.title,
  description: reputationPage.meta,
};

export default function Page() {
  return <AgentView data={reputationPage} />;
}
