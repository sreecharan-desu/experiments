import type { ReactNode } from "react";
import { OG_GOLD, OG_INK, OG_MUTED, OG_PAPER, heroImageSrc, logoSrc } from "./assets";

export function OgShell({
  children,
  footer,
}: {
  children: ReactNode;
  footer?: ReactNode;
}) {
  const hero = heroImageSrc();
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: OG_GOLD,
        color: OG_INK,
        padding: 12,
      }}
    >
      <div style={{ display: "flex", flexDirection: "row", flex: 1 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 640,
            height: "100%",
            padding: "44px 44px 36px 52px",
            justifyContent: "space-between",
            backgroundColor: OG_PAPER,
          }}
        >
          {children}
        </div>
        <div
          style={{
            display: "flex",
            width: 536,
            height: "100%",
            backgroundColor: OG_INK,
            position: "relative",
            overflow: "hidden",
          }}
        >
          <img
            src={hero}
            alt=""
            width={536}
            height={606}
            style={{
              objectFit: "cover",
              objectPosition: "center 20%",
              width: "100%",
              height: "100%",
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(90deg, rgba(23,23,23,0.55) 0%, rgba(23,23,23,0.08) 42%, rgba(23,23,23,0) 68%)",
            }}
          />
        </div>
      </div>
      {footer ? (
        <div style={{ display: "flex", paddingTop: 10, paddingLeft: 8 }}>{footer}</div>
      ) : null}
    </div>
  );
}

export function OgBrandMark({ eyebrow = "VINIRJI CHESS" }: { eyebrow?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "row", alignItems: "center" }}>
      <img src={logoSrc()} width={48} height={48} alt="" />
      <div style={{ display: "flex", flexDirection: "column", marginLeft: 14 }}>
        <div
          style={{
            display: "flex",
            fontFamily: "DM Sans",
            fontSize: 28,
            fontWeight: 400,
            letterSpacing: -0.5,
            lineHeight: 1,
          }}
        >
          vinirjichess
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 6,
            fontFamily: "DM Sans",
            fontSize: 12,
            fontWeight: 500,
            letterSpacing: 2.4,
            color: OG_MUTED,
          }}
        >
          {eyebrow}
        </div>
      </div>
    </div>
  );
}

export function OgTitle({
  kicker,
  title,
  subtitle,
  titleSize = 56,
}: {
  kicker: string;
  title: string;
  subtitle?: string;
  titleSize?: number;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", marginTop: 28 }}>
      <div
        style={{
          display: "flex",
          fontFamily: "DM Sans",
          fontSize: 13,
          fontWeight: 500,
          letterSpacing: 2.6,
          color: OG_MUTED,
        }}
      >
        {kicker}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 14,
          width: 40,
          height: 3,
          backgroundColor: OG_GOLD,
        }}
      />
      <div
        style={{
          display: "flex",
          marginTop: 22,
          fontFamily: "Newsreader",
          fontSize: titleSize,
          fontWeight: 500,
          letterSpacing: -1.4,
          lineHeight: 1.06,
        }}
      >
        {title}
      </div>
      {subtitle ? (
        <div
          style={{
            display: "flex",
            marginTop: 16,
            fontFamily: "Newsreader",
            fontSize: 24,
            fontWeight: 400,
            fontStyle: "italic",
            color: OG_MUTED,
            lineHeight: 1.35,
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  );
}

export function OgStatRow({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "row", marginTop: 24 }}>
      {items.map((item, index) => (
        <div
          key={item.label}
          style={{
            display: "flex",
            flexDirection: "column",
            marginLeft: index === 0 ? 0 : 14,
            padding: "14px 16px",
            borderRadius: 10,
            backgroundColor: "rgba(255,252,232,0.72)",
            minWidth: 112,
          }}
        >
          <div
            style={{
              display: "flex",
              fontFamily: "DM Sans",
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: 1.8,
              color: OG_MUTED,
            }}
          >
            {item.label.toUpperCase()}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 8,
              fontFamily: "DM Sans",
              fontSize: 28,
              fontWeight: 400,
              letterSpacing: -0.8,
            }}
          >
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}

export function OgFooter({ text }: { text: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        fontFamily: "DM Sans",
        fontSize: 17,
        fontWeight: 500,
        color: OG_MUTED,
      }}
    >
      <div
        style={{
          display: "flex",
          width: 7,
          height: 7,
          backgroundColor: OG_GOLD,
          marginRight: 10,
        }}
      />
      {text}
    </div>
  );
}
