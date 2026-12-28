import type { Metadata } from "next";
import { RecallCalculator } from "./calculator";

export const metadata: Metadata = {
  title: "Recall Backlog Value Calculator",
  description:
    "Estimate what a practice's overdue recall list is worth by how long each patient has been overdue, and how many calls per week it takes to work it.",
};

export default function RecallBacklogPage() {
  return <RecallCalculator />;
}
