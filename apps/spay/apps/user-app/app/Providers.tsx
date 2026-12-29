// apps/web/app/providers.tsx
"use client"

import type { ReactNode } from "react"

interface ProvidersProps {
  children: ReactNode
}

// No component here reads a session, and this app ships without the NextAuth
// backend, so SessionProvider is not mounted (it would poll /api/auth/session).
export function Providers({ children }: ProvidersProps) {
  return <>{children}</>
}
