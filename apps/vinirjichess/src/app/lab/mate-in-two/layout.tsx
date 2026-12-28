import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mate in two",
  description: "Find the mate in two moves. Learn the set in order, or storm a random three-minute run.",
};

export default function MateInTwoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
