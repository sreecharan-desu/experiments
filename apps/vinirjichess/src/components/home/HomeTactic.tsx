"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import Board from "@/components/chess/Board";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { ArrowRight } from "lucide-react";
import type { DailyTactic } from "@/lib/puzzles/lichess";

export function HomeTactic() {
  const [tactic, setTactic] = useState<DailyTactic | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/puzzles/daily", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: DailyTactic | null) => {
        if (!cancelled && data?.fen) setTactic(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const game = useMemo(() => {
    const chess = new Chess();
    if (tactic?.fen) {
      try {
        chess.load(tactic.fen);
      } catch {
        /* keep start */
      }
    }
    return chess;
  }, [tactic]);

  return (
    <Card elevation="lifted" className="h-full">
      <CardHeader title="Today’s tactic" />
      <CardBody className="flex flex-col items-center">
        <div className="w-full max-w-[240px]">
          <Board game={game} disabled showCoordinates={false} playerColor="both" />
        </div>
        <p className="mt-3 text-center text-[13px] font-bold text-muted">
          {tactic ? `${tactic.side} to play · ${tactic.theme}` : "Loading today’s puzzle…"}
        </p>
        <Button asChild className="mt-4">
          <Link href="/puzzles/daily">
            Solve tactic
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Button>
      </CardBody>
    </Card>
  );
}
