import { ImageResponse } from "next/og";
import { H_PATH, HX_VIEWBOX, X_BOTTOM_PATH, X_TOP_PATH } from "@/lib/logo-mark";
import { BRAND } from "@/lib/brand";
import { loadOgFonts, OG_SIZE } from "@/lib/og/fonts";

export { OG_SIZE };

const NAVY = BRAND.navy;
const MUTED = "rgba(16,24,48,0.48)";
const LINE = "rgba(16,24,48,0.10)";

export type OgCourseLine = {
  n: string;
  name: string;
  line: string;
};

type OgInput = {
  eyebrow?: string;
  title: string;
  accentWord?: string;
  subtitle?: string;
  note?: string;
  footer?: string;
  courses?: OgCourseLine[];
};

const DEFAULT_COURSES: OgCourseLine[] = [
  { n: "01", name: "dsa + dev", line: "A constraint, then the structure, then the code." },
  { n: "02", name: "ai/ml + dsa", line: "The same loop. Recordings upload as they ship." },
];

function Title({ title, accentWord }: { title: string; accentWord?: string }) {
  if (accentWord === "build" && title.includes("build")) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 54,
          lineHeight: 1.02,
          letterSpacing: "-1.6px",
          fontWeight: 500,
          color: NAVY,
          maxWidth: 620,
        }}
      >
        <div style={{ display: "flex" }}>learn the stuff you</div>
        <div style={{ display: "flex" }}>
          actually need to{" "}
          <span
            style={{
              backgroundImage: `linear-gradient(180deg, ${BRAND.coral}, ${BRAND.purple})`,
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            build
          </span>
          .
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        fontSize: 56,
        lineHeight: 1.02,
        letterSpacing: "-1.6px",
        fontWeight: 500,
        color: NAVY,
        maxWidth: 620,
      }}
    >
      {title}
    </div>
  );
}

export async function renderOgImage(input: OgInput) {
  const fonts = await loadOgFonts();
  const courses = input.courses ?? DEFAULT_COURSES;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: BRAND.white,
          color: NAVY,
          fontFamily: "Sans",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: 680,
            height: "100%",
            padding: "52px 48px 52px 56px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center" }}>
            <svg width="32" height="30" viewBox={HX_VIEWBOX}>
              <path fill={NAVY} d={H_PATH} />
              <path fill={BRAND.coral} d={X_TOP_PATH} />
              <path fill={BRAND.purple} d={X_BOTTOM_PATH} />
            </svg>
            <div style={{ display: "flex", marginLeft: 12, fontSize: 24, fontWeight: 500, color: NAVY }}>
              hack
              <span
                style={{
                  backgroundImage: `linear-gradient(180deg, ${BRAND.coral}, ${BRAND.purple})`,
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                x
              </span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <Title title={input.title} accentWord={input.accentWord} />
            {input.subtitle ? (
              <div
                style={{
                  display: "flex",
                  marginTop: 22,
                  fontSize: 22,
                  lineHeight: 1.45,
                  color: MUTED,
                  maxWidth: 520,
                }}
              >
                {input.subtitle}
              </div>
            ) : null}
            {input.note ? (
              <div style={{ display: "flex", marginTop: 16, fontSize: 22, lineHeight: 1.45, color: MUTED, maxWidth: 520 }}>
                {input.note}
              </div>
            ) : null}
          </div>

          <div style={{ display: "flex", fontSize: 18, color: MUTED }}>
            {input.footer ?? "lifetime access on the email you pay with"}
          </div>
        </div>

        <div style={{ display: "flex", width: 1, background: LINE, marginTop: 72, marginBottom: 72 }} />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            flex: 1,
            height: "100%",
            padding: "52px 56px 52px 48px",
          }}
        >
          <div style={{ display: "flex", fontFamily: "Telugu", fontSize: 64, lineHeight: 0.95, color: NAVY }}>
            తెలుగు
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 6,
              fontFamily: "Serif",
              fontSize: 64,
              lineHeight: 0.95,
              color: "rgba(16,24,48,0.32)",
              fontStyle: "italic",
            }}
          >
            English
          </div>
          <div style={{ display: "flex", marginTop: 20, fontSize: 18, color: MUTED, maxWidth: 320 }}>
            One class. Tinglish — Telugu and English together.
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 40 }}>
            {courses.map((course) => (
              <div key={course.n} style={{ display: "flex", flexDirection: "column", marginBottom: 28 }}>
                <div
                  style={{
                    display: "flex",
                    fontFamily: "Sans",
                    fontSize: 13,
                    letterSpacing: "0.16em",
                    color: "rgba(16,24,48,0.32)",
                  }}
                >
                  {course.n}
                </div>
                <div style={{ display: "flex", marginTop: 6, fontSize: 22, fontWeight: 500, color: NAVY }}>
                  {course.name}
                </div>
                <div style={{ display: "flex", marginTop: 4, fontSize: 16, color: MUTED }}>
                  {course.line}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: fonts
        ? [
            { name: "Sans", data: fonts.sans, style: "normal" as const, weight: 400 as const },
            { name: "Sans", data: fonts.medium, style: "normal" as const, weight: 500 as const },
            { name: "Serif", data: fonts.serif, style: "italic" as const, weight: 400 as const },
            { name: "Telugu", data: fonts.telugu, style: "normal" as const, weight: 400 as const },
          ]
        : undefined,
    },
  );
}
