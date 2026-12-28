import type { Metadata } from "next";
import { AgentView } from "@/components/agent-page";
import { followUpPage } from "@/lib/content/agents";

export const metadata: Metadata = {
  title: followUpPage.title,
  description: followUpPage.meta,
};

export default function Page() {
  return <AgentView data={followUpPage} />;
}
