"use client";

import Link from "next/link";
import { ArrowRight, Bot, SquareDashedMousePointer } from "lucide-react";
import { Container, PageHeader } from "@/components/PageShell";
import { SignInCta } from "@/components/SignInCta";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/context/AuthContext";
import { PLAY_LEVELS } from "@/lib/play/learningPath";
import { computerOpponent } from "@/lib/computerOpponents";

const TOOLS = [
  {
    href: "/play/computer",
    icon: Bot,
    title: "Play the computer",
    description:
      "Six named opponents at Level 1–6, with clocks, hints and a full report afterwards.",
    badge: "Rated",
    tone: "brand" as const,
  },
  {
    href: "/play/analysis",
    icon: SquareDashedMousePointer,
    title: "Analysis board",
    description:
      "Explore any position, load a FEN, then play it against the computer from there.",
    badge: "Tools",
    tone: "success" as const,
  },
];

export default function PlayPage() {
  const { user, loading } = useAuth();

  return (
    <Container size="md">
      <PageHeader
        eyebrow="Play"
        title="Choose a game"
        description="Start with mini-games that teach one skill at a time, then graduate to full chess."
      />
      {!loading && !user ? (
        <div className="mb-5 rounded-card border border-dashed border-ink/15 bg-surface/70 px-5 py-4 text-center">
          <p className="text-sm font-semibold text-ink">Sign in to save your games</p>
          <p className="mt-1 text-sm text-muted">
            You can still try a game now, or keep a rating on your account.
          </p>
          <SignInCta next="/play" className="mt-3" />
        </div>
      ) : null}

      <section className="mb-8">
        <h2 className="text-eyebrow mb-3 text-muted">Learning path</h2>
        <div className="grid gap-3">
          {PLAY_LEVELS.map((level) => (
            <Link key={level.id} href={level.href} className="group block">
              <Card interactive>
                <CardBody className="flex items-start gap-4">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-well-gold font-mono text-sm font-semibold"
                    aria-hidden
                  >
                    {level.level}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold tracking-tight">{level.title}</h3>
                      <Badge tone="brand">{level.tagline}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted">{level.description}</p>
                    <p className="mt-2 text-xs font-bold text-ink/80">{level.objective}</p>
                    <p className="mt-1 text-xs text-muted">
                      vs {computerOpponent(level.level).name}
                    </p>
                  </div>
                  <ArrowRight
                    className="mt-2 h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1"
                    aria-hidden
                  />
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-eyebrow mb-3 text-muted">More ways to play</h2>
        <div className="grid gap-4 pb-10">
          {TOOLS.map(({ href, icon: Icon, title, description, badge, tone }) => (
            <Link key={href} href={href} className="group block">
              <Card interactive>
                <CardBody className="flex items-start gap-4">
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-well-gold"
                    aria-hidden
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
                      <Badge tone={tone}>{badge}</Badge>
                    </div>
                    <p className="mt-1.5 text-sm text-muted">{description}</p>
                  </div>
                  <ArrowRight
                    className="mt-2 h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1"
                    aria-hidden
                  />
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </Container>
  );
}
