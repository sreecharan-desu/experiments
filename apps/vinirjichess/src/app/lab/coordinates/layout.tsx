import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Coordinates",
  description: "Find squares by name, or name a highlighted square. Thirty seconds, as many as you can.",
};

export default function CoordinatesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
