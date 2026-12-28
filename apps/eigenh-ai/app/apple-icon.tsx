import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#042C53",
        }}
      >
        <svg width="120" height="120" viewBox="0 0 44 44" fill="none">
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
      </div>
    ),
    { ...size },
  );
}
