import { ImageResponse } from "next/og";

export const alt = "you're invited — sreecharan's party";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#09070a",
          color: "#f4e8d4",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            letterSpacing: "0.42em",
            textTransform: "uppercase",
            fontSize: 18,
            color: "#d4b36a",
            marginBottom: 24,
          }}
        >
          TONIGHT · PRIVATE LIST
        </div>
        <div style={{ fontSize: 88, lineHeight: 0.95, textAlign: "center" }}>
          you&apos;re invited.
        </div>
        <div style={{ marginTop: 28, fontSize: 28, opacity: 0.7 }}>
          Sreecharan left the door unlocked.
        </div>
      </div>
    ),
    { ...size },
  );
}
