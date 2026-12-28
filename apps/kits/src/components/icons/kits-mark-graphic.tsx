type KitsMarkGraphicProps = {
  variant?: "light" | "dark";
};

/** Core stacked-layers + star graphic (no frame/badge). */
export function KitsMarkGraphic({ variant = "light" }: KitsMarkGraphicProps) {
  const isLight = variant === "light";

  const layers = isLight
    ? [
        { y: 34, w: 44, x: 10, h: 10, fill: "rgba(28,25,23,0.06)", stroke: "rgba(28,25,23,0.1)" },
        { y: 26, w: 36, x: 14, h: 9, fill: "rgba(28,25,23,0.12)", stroke: "rgba(28,25,23,0.16)" },
        { y: 18, w: 28, x: 18, h: 9, fill: "rgba(28,25,23,0.22)", stroke: "rgba(28,25,23,0.28)" },
        { y: 10, w: 20, x: 22, h: 9, fill: "#1c1917", stroke: "#292524" },
      ]
    : [
        { y: 34, w: 44, x: 10, h: 10, fill: "rgba(255,255,255,0.2)", stroke: "rgba(255,255,255,0.35)" },
        { y: 26, w: 36, x: 14, h: 9, fill: "rgba(255,255,255,0.35)", stroke: "rgba(255,255,255,0.45)" },
        { y: 18, w: 28, x: 18, h: 9, fill: "rgba(255,255,255,0.55)", stroke: "rgba(255,255,255,0.6)" },
        { y: 10, w: 20, x: 22, h: 9, fill: "#ffffff", stroke: "#ffffff" },
      ];

  const starFill = isLight ? "#ffffff" : "#1c1917";

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className="h-full w-full"
      xmlns="http://www.w3.org/2000/svg"
    >
      {layers.map((layer, i) => (
        <rect
          key={i}
          x={layer.x}
          y={layer.y}
          width={layer.w}
          height={layer.h}
          rx={i === 0 ? 3 : 2.5}
          fill={layer.fill}
          stroke={layer.stroke}
          strokeWidth="1"
        />
      ))}
      <path
        d="M32 5.5 L34.8 11.8 L41.5 12.6 L36.4 17 L37.8 23.5 L32 20.2 L26.2 23.5 L27.6 17 L22.5 12.6 L29.2 11.8 Z"
        fill={starFill}
      />
    </svg>
  );
}
