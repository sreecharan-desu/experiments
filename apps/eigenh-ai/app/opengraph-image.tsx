import { ImageResponse } from "next/og";

export const alt = "EigenH AI — The Healthcare AI Agent Operating System";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#042C53",
          padding: "64px 72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
            <line x1="10" y1="14" x2="34" y2="14" stroke="#85B7EB" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="10" y1="22" x2="34" y2="22" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="10" y1="30" x2="34" y2="30" stroke="#85B7EB" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="22" y1="10" x2="22" y2="34" stroke="#378ADD" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="22" cy="22" r="4" fill="#ffffff" />
            <circle cx="22" cy="14" r="2.5" fill="#85B7EB" />
            <circle cx="22" cy="30" r="2.5" fill="#85B7EB" />
            <circle cx="10" cy="22" r="2.5" fill="#85B7EB" />
            <circle cx="34" cy="22" r="2.5" fill="#85B7EB" />
          </svg>
          <div style={{ display: "flex", color: "#ffffff", fontSize: 28, fontWeight: 500, letterSpacing: -0.4 }}>
            EigenH AI
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              background: "#4FD1A5",
              color: "#042C53",
              fontSize: 14,
              fontWeight: 600,
              letterSpacing: 0.8,
              padding: "6px 14px",
              borderRadius: 999,
              width: "auto",
            }}
          >
            LIVE
          </div>
          <div
            style={{
              display: "flex",
              color: "#ffffff",
              fontSize: 58,
              fontWeight: 500,
              lineHeight: 1.08,
              letterSpacing: -1.4,
              maxWidth: 980,
            }}
          >
            The Healthcare AI Agent Operating System.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            color: "#85B7EB",
            fontSize: 22,
            lineHeight: 1.45,
            maxWidth: 860,
          }}
        >
          AI agents that answer patient calls around the clock, schedule into your
          practice-management system, and hand the complex cases to your team.
        </div>
      </div>
    ),
    { ...size },
  );
}
