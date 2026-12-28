import Link from "next/link";
import { Home, Swords } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusScreen } from "@/components/PageShell";

export default function NotFound() {
  return (
    <StatusScreen
      eyebrow="Missing square"
      title="Nothing lives on this file."
      description="This page is not on the board. It may have moved, or the link is a leftover from an old game."
    >
      <Button asChild className="h-11 w-full min-w-0 sm:w-auto sm:min-w-[9.5rem]">
        <Link href="/">
          <Home className="h-4 w-4" aria-hidden />
          Go home
        </Link>
      </Button>
      <Button variant="secondary" asChild className="h-11 w-full min-w-0 sm:w-auto sm:min-w-[9.5rem]">
        <Link href="/play">
          <Swords className="h-4 w-4" aria-hidden />
          Play a game
        </Link>
      </Button>
    </StatusScreen>
  );
}
