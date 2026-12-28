import { type ReactNode } from "react";
import { cn } from "@/lib/cn";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

export function filesAndRanksFor(orientation: "white" | "black" = "white") {
  const files = orientation === "black" ? [...FILES].reverse() : [...FILES];
  const ranks =
    orientation === "black"
      ? [1, 2, 3, 4, 5, 6, 7, 8]
      : [8, 7, 6, 5, 4, 3, 2, 1];
  return { files, ranks };
}

/** File/rank labels sit beside the board, never on the squares. */
export function BoardCoordShell({
  show,
  files,
  ranks,
  className,
  children,
}: {
  show: boolean;
  files: readonly string[];
  ranks: readonly (string | number)[];
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("abc-board-shell", show && "abc-board-shell-coords", className)}>
      {show ? (
        <div className="abc-board-ranks" aria-hidden>
          {ranks.map((rank) => (
            <span key={rank}>{rank}</span>
          ))}
        </div>
      ) : null}
      {children}
      {show ? (
        <div className="abc-board-files" aria-hidden>
          {files.map((file) => (
            <span key={file}>{file}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
