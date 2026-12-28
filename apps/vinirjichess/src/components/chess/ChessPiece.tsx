import { cn } from "@/lib/cn";

export type PieceType = "p" | "n" | "b" | "r" | "q" | "k";
export type PieceColor = "w" | "b";

export function ChessPiece({
  type,
  color,
  className,
}: {
  type: PieceType;
  color: PieceColor;
  className?: string;
}) {
  return (
    // Local SVG asset; next/image is unnecessary for these tiny icons.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/pieces/${color}${type}.svg?v=staunton`}
      alt=""
      draggable={false}
      className={cn("select-none object-contain", className)}
    />
  );
}
