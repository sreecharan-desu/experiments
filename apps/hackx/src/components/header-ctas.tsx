"use client";

import { SIGNED_IN_HOME } from "@/lib/paths";
import { LiquidButton } from "@/components/ui/liquid-glass-button";

export function HeaderCtas({ signedIn }: { signedIn: boolean | null }) {
  if (signedIn === null) return null;

  if (signedIn) {
    return (
      <LiquidButton
        href={SIGNED_IN_HOME}
        variant="outline"
        size="default"
        className="hidden lg:inline-flex"
      >
        Library
      </LiquidButton>
    );
  }

  return (
    <LiquidButton
      href="/checkout"
      variant="primary"
      size="default"
      className="px-3.5 sm:px-4"
    >
      Enroll
    </LiquidButton>
  );
}
