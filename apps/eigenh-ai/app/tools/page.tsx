import type { Metadata } from "next";
import { ToolsCalculator } from "./calculator";

export const metadata: Metadata = {
  title: "Missed-Call and Follow-up Calculator",
  description:
    "Model missed-call and follow-up opportunity for a practice using editable inputs and visible planning assumptions.",
};

export default function ToolsPage() {
  return <ToolsCalculator />;
}
