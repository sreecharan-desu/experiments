import { ImageResponse } from "next/og";
import { loadPublicProfileCard } from "@/server/services/PublicProfileService";
import {
  clipText,
  ogFonts,
} from "@/lib/og/assets";
import { OgBrandMark, OgFooter, OgShell, OgStatRow, OgTitle } from "@/lib/og/template";

export const alt = "Player on Vinirji Chess";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const runtime = "nodejs";
export const revalidate = 300;

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username: raw } = await params;
  const handle = decodeURIComponent(raw);
  const profile = await loadPublicProfileCard(handle);

  if (!profile) {
    return new ImageResponse(
      (
        <OgShell>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
            <div>
              <OgBrandMark eyebrow="PLAYER" />
              <OgTitle kicker="NOT FOUND" title="Player unavailable" subtitle={`@${clipText(handle, 24)}`} />
            </div>
            <OgFooter text="vinirjichess.org" />
          </div>
        </OgShell>
      ),
      { ...size, fonts: ogFonts() },
    );
  }

  const display = clipText(profile.name, 28);
  const ratings = [
    { label: "Rapid", value: String(profile.ratings.rapid) },
    { label: "Blitz", value: String(profile.ratings.blitz) },
    { label: "Puzzle", value: String(profile.puzzleRating) },
  ];

  return new ImageResponse(
    (
      <OgShell>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <OgBrandMark eyebrow={profile.isBot ? "BOT PLAYER" : "PLAYER"} />
            <OgTitle
              kicker={`@${clipText(profile.username, 20).toUpperCase()}`}
              title={display}
              subtitle={
                profile.organisation
                  ? clipText(profile.organisation, 48)
                  : `Puzzle rating ${profile.puzzleRating} on Vinirji Chess`
              }
              titleSize={display.length > 18 ? 48 : 56}
            />
            <OgStatRow items={ratings} />
          </div>
          <OgFooter text={`vinirjichess.org/${profile.username}`} />
        </div>
      </OgShell>
    ),
    { ...size, fonts: ogFonts() },
  );
}
