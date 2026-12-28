import type { Metadata } from "next";
import { DemoSimulator } from "./simulator";

export const metadata: Metadata = {
  title: "Interactive Live Voice Demo | EigenH AI Front Desk",
  description:
    "Experience how EigenH AI handles a real patient call end-to-end: appointment scheduling, insurance verification, rescheduling, and staff escalation.",
  robots: { index: false, follow: true },
};

export default function DemoPage() {
  return <DemoSimulator />;
}
