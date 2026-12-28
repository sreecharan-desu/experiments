import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mate storm",
};

export default function VinirjiStormLayout({ children }: { children: React.ReactNode }) {
  return children;
}
