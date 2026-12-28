"use client";

import { notFound } from "next/navigation";
import { MiniGameView } from "@/components/play/MiniGameView";
import { playLevel } from "@/lib/play/learningPath";

export default function Mini5x8Page() {
  const level = playLevel("mini-5x8");
  if (!level?.mini) notFound();
  return <MiniGameView level={level} />;
}
