import type { Metadata } from "next";
import { AgentView } from "@/components/agent-page";
import { appointmentPage } from "@/lib/content/agents";

export const metadata: Metadata = {
  title: appointmentPage.title,
  description: appointmentPage.meta,
};

export default function Page() {
  return <AgentView data={appointmentPage} />;
}
