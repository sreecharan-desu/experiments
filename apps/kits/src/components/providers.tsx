"use client";

import type { Session } from "next-auth";
import { SessionProvider } from "next-auth/react";
import { AuthToastHandler } from "@/components/auth-toast-handler";

type ProvidersProps = {
  children: React.ReactNode;
  session: Session | null;
};

export function Providers({ children, session }: ProvidersProps) {
  return (
    <SessionProvider session={session}>
      {children}
      <AuthToastHandler />
    </SessionProvider>
  );
}
