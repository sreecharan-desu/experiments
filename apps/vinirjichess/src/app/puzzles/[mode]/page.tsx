import { PUZZLE_MODES } from "@/server/types/Puzzle";
import { PuzzleModePage } from "./PuzzleModePage";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(PUZZLE_MODES).map((mode) => ({ mode }));
}

export default function Page() {
  return <PuzzleModePage />;
}
