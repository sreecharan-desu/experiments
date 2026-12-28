"use client";

export { parseUciMove } from "@/lib/chessMoves";

function squareCenter(square: string, orientation: "white" | "black", size: number) {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const col = orientation === "white" ? file : size - 1 - file;
  const row = orientation === "white" ? size - 1 - rank : rank;
  return { x: col + 0.5, y: row + 0.5 };
}

function arrowPoints(from: { x: number; y: number }, to: { x: number; y: number }) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.05) return "";

  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;

  const startInset = Math.min(0.28, len * 0.16);
  const tipInset = 0.1;
  const headLen = Math.min(0.48, Math.max(0.32, len * 0.28));
  const headWidth = 0.4;
  const shaftWidth = 0.2;

  const x1 = from.x + ux * startInset;
  const y1 = from.y + uy * startInset;
  const tipX = to.x - ux * tipInset;
  const tipY = to.y - uy * tipInset;
  const remaining = Math.hypot(tipX - x1, tipY - y1);
  const actualHead = Math.min(headLen, remaining * 0.58);
  const bx = tipX - ux * actualHead;
  const by = tipY - uy * actualHead;
  const hw = shaftWidth / 2;
  const hh = headWidth / 2;

  return [
    [x1 + px * hw, y1 + py * hw],
    [bx + px * hw, by + py * hw],
    [bx + px * hh, by + py * hh],
    [tipX, tipY],
    [bx - px * hh, by - py * hh],
    [bx - px * hw, by - py * hw],
    [x1 - px * hw, y1 - py * hw],
  ]
    .map(([x, y]) => `${x},${y}`)
    .join(" ");
}

export function BestMoveArrow({
  from,
  to,
  orientation = "white",
  size = 8,
}: {
  from: string;
  to: string;
  orientation?: "white" | "black";
  size?: number;
}) {
  const points = arrowPoints(
    squareCenter(from, orientation, size),
    squareCenter(to, orientation, size),
  );
  if (!points) return null;

  return (
    <svg
      className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden
    >
      <polygon
        points={points}
        fill="#1baca6"
        fillOpacity={0.92}
        stroke="#fff"
        strokeWidth={0.075}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
