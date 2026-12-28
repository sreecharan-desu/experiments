"use client";

import { notFound } from "next/navigation";
import { MiniGameView } from "@/components/play/MiniGameView";
import { playLevel } from "@/lib/play/learningPath";

export default function PawnRacePage() {
  const level = playLevel("pawn-race");
  if (!level?.mini) notFound();
  return <MiniGameView level={level} />;
}
