"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Crown, Grid3x3, Sparkles, SquareDashedMousePointer, Swords, Zap } from "lucide-react";
import { Container, PageHeader } from "@/components/PageShell";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

const CARDS = [
  {
    href: "/puzzles/storm",
    title: "Vinirji Storm",
    description: "A three-minute set. Build a streak before the clock runs out.",
    well: "bg-well-blue",
    icon: Zap,
    badge: "Puzzles",
  },
  {
    href: "/learn",
    title: "Lessons",
    description: "Tiny lessons. Each visit deals a new board.",
    well: "bg-well-purple",
    icon: BookOpen,
    badge: "Learn",
  },
  {
    href: "/play/analysis",
    title: "Analysis board",
    description: "Set up any position and try the best moves.",
    well: "bg-well-orange",
    icon: SquareDashedMousePointer,
    badge: "Play",
  },
  {
    href: "/lab/coordinates",
    title: "Coordinates",
    description: "Find squares by name, or name the square that lights up.",
    well: "bg-well-green",
    icon: Grid3x3,
    badge: "Lab",
  },
  {
    href: "/lab/mate-in-one",
    title: "Mate in one",
    description: "Easy to hard, a mixed set, or a three-minute mate-in-one storm.",
    well: "bg-well-rose",
    icon: Crown,
    badge: "Lab",
  },
  {
    href: "/lab/mate-in-two",
    title: "Mate in two",
    description: "Learn the set in order, or a three-minute mate-in-two storm.",
    well: "bg-well-gold",
    icon: Swords,
    badge: "Lab",
  },
  {
    href: "/lab/vinirji-storm",
    title: "Vinirji Puzzle Storm",
    description: "Three minutes. A mix of every mate in one and mate in two.",
    well: "bg-well-orange",
    icon: Sparkles,
    badge: "Lab",
  },
] as const;

export default function LabPage() {
  return (
    <Container size="md">
      <PageHeader
        eyebrow="Train"
        title="Training Lab"
        description="Short paths into puzzles, lessons, analysis, coordinates, and mates."
      />
      <ul className="grid gap-3 pb-12 sm:grid-cols-2">
        {CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <li key={card.href}>
              <Link href={card.href} className="group block h-full">
                <Card interactive className="h-full">
                  <CardBody className="flex h-full flex-col">
                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-full ${card.well}`}
                      aria-hidden
                    >
                      <Icon className="h-6 w-6" />
                    </span>
                    <Badge tone="brand" className="mt-3 w-fit">
                      {card.badge}
                    </Badge>
                    <p className="mt-2 text-lg font-semibold text-ink">{card.title}</p>
                    <p className="mt-1 flex-1 text-sm text-muted">{card.description}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-ink">
                      Open
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </CardBody>
                </Card>
              </Link>
            </li>
          );
        })}
      </ul>
    </Container>
  );
}
