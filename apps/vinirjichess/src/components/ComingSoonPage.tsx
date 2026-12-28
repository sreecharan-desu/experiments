"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft } from "lucide-react";
import { ReplayBoard } from "@/components/landing/ReplayBoard";
import { Container } from "@/components/PageShell";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody } from "@/components/ui/Card";

const TEASER = ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6"];

export function ComingSoonPage({
  eyebrow,
  title,
  description,
  icon: Icon,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <Container size="md" className="py-8 sm:py-12">
      <Card>
        <CardBody className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="w-full shrink-0 sm:w-44">
            <ReplayBoard moves={TEASER} interval={800} holdEnd={1600} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Icon className="h-4 w-4 text-muted" aria-hidden />
              <Badge tone="brand">Coming</Badge>
            </div>
            <p className="mt-3 text-eyebrow text-muted">{eyebrow}</p>
            <h1 className="mt-1.5 text-display text-3xl sm:text-4xl">{title}</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">{description}</p>
            <p className="mt-4 text-sm text-muted">This room opens in the next review.</p>
            <div className="mt-6">
              <Button asChild variant="secondary">
                <Link href="/">
                  <ArrowLeft className="h-4 w-4" aria-hidden />
                  Back to home
                </Link>
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>
    </Container>
  );
}
