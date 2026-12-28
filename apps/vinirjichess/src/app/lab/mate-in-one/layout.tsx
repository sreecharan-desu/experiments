import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mate in one",
  description: "Find the mate in one move. Learn easy to hard, play a mixed set, or storm the mix.",
};

export default function MateInOneLayout({ children }: { children: React.ReactNode }) {
  return children;
}
