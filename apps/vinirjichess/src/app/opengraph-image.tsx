import { ImageResponse } from "next/og";
import { ogFonts } from "@/lib/og/assets";
import { OgBrandMark, OgFooter, OgShell, OgStatRow, OgTitle } from "@/lib/og/template";

export const alt = "Vinirji Chess — Chess for students and coaches";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const runtime = "nodejs";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <OgShell>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <OgBrandMark />
            <OgTitle
              kicker="CHESS FOR CLASS & TEAMS"
              title="Chess for students and coaches."
              subtitle="Play the computer. Sit a tactic. Keep a rating."
              titleSize={58}
            />
            <OgStatRow
              items={[
                { label: "Play", value: "Rated" },
                { label: "Train", value: "Puzzles" },
                { label: "Compete", value: "Swiss" },
              ]}
            />
          </div>
          <OgFooter text="vinirjichess.org" />
        </div>
      </OgShell>
    ),
    { ...size, fonts: ogFonts() },
  );
}
