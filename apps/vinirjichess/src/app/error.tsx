"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusScreen } from "@/components/PageShell";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusScreen
      eyebrow="Interrupted"
      title="This board hit a snag."
      description="The page stopped mid-move. Try again, or go home and pick up from the lobby."
    >
      <Button onClick={reset} className="h-11 w-full min-w-0 sm:w-auto sm:min-w-[9.5rem]">
        <RotateCcw className="h-4 w-4" aria-hidden />
        Try again
      </Button>
      <Button variant="secondary" asChild className="h-11 w-full min-w-0 sm:w-auto sm:min-w-[9.5rem]">
        <Link href="/">
          <Home className="h-4 w-4" aria-hidden />
          Go home
        </Link>
      </Button>
      {error.digest ? (
        <p className="basis-full pt-2 font-mono text-[11px] text-faint">Reference {error.digest}</p>
      ) : null}
    </StatusScreen>
  );
}
