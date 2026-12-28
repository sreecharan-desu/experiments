"use client";

import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";

export const CLASS_CLOCKS = [
  { tc: "1+0", face: "1+0", kind: "Bullet" },
  { tc: "3+2", face: "3+2", kind: "Blitz" },
  { tc: "5+0", face: "5+0", kind: "Blitz" },
  { tc: "10+0", face: "10+0", kind: "Rapid" },
  { tc: "15+10", face: "15+10", kind: "Rapid" },
  { tc: "30+0", face: "30+0", kind: "Classical" },
] as const;

export function HomeClocks() {
  return (
    <Card elevation="lifted" className="h-full">
      <CardHeader title="Clocks we use in class" />
      <CardBody>
        <p className="mb-4 text-sm text-muted">
          Pick a clock and play the computer. Team tournaments use the same kinds of times.
        </p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {CLASS_CLOCKS.map((clock) => (
            <li key={clock.tc}>
              <Link
                href={`/play/computer?tc=${encodeURIComponent(clock.tc)}`}
                className="flex h-full flex-col items-center justify-center rounded-[1.15rem] border border-ink/10 bg-surface px-2 py-3 text-center hover:border-brand hover:bg-brand/30"
              >
                <span className="text-lg font-semibold tabular-nums text-ink">{clock.face}</span>
                <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
                  {clock.kind}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}
