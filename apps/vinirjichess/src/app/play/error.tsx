"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusScreen } from "@/components/PageShell";

export default function PlayError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Play section error:", error);
  }, [error]);

  return (
    <StatusScreen
      eyebrow="Play"
      title="Something went wrong loading this game."
      description="We couldn't display this board. Try again, or return to the play hub."
    >
      <Button onClick={reset} className="h-11 w-full min-w-0 sm:w-auto sm:min-w-[9.5rem]">
        <RotateCcw className="h-4 w-4" aria-hidden />
        Try again
      </Button>
      <Button variant="secondary" asChild className="h-11 w-full min-w-0 sm:w-auto sm:min-w-[9.5rem]">
        <Link href="/play">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to games
        </Link>
      </Button>
      {error.digest ? (
        <p className="basis-full pt-2 font-mono text-[11px] text-faint">Reference {error.digest}</p>
      ) : null}
    </StatusScreen>
  );
}
