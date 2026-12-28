import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Join a team",
  description: "You’ve been invited to a team on Vinirji Chess.",
  openGraph: {
    title: "Join a team on Vinirji Chess",
    description: "You’ve been invited to a team on Vinirji Chess.",
  },
};

export default function JoinLayout({ children }: { children: React.ReactNode }) {
  return children;
}
