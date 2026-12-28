import { ImageResponse } from "next/og";
import { TeamRepository } from "@/server/repository/TeamRepository";
import { TournamentRepository } from "@/server/repository/TournamentRepository";
import { timeControlLabel } from "@/server/types/Tournament";
import {
  clipText,
  ogFonts,
} from "@/lib/og/assets";
import { OgBrandMark, OgFooter, OgShell, OgStatRow, OgTitle } from "@/lib/og/template";

export const alt = "Chess tournament on Vinirji Chess";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const runtime = "nodejs";
export const revalidate = 300;

function formatStartsShort(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ tournamentId: string }>;
}) {
  const { tournamentId } = await params;
  const tournament = await TournamentRepository.get(tournamentId);

  if (!tournament) {
    return new ImageResponse(
      (
        <OgShell>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
            <div>
              <OgBrandMark eyebrow="TOURNAMENT" />
              <OgTitle kicker="NOT FOUND" title="Tournament unavailable" />
            </div>
            <OgFooter text="vinirjichess.org" />
          </div>
        </OgShell>
      ),
      { ...size, fonts: ogFonts() },
    );
  }

  const [team, entries] = await Promise.all([
    TeamRepository.get(tournament.teamId),
    TournamentRepository.listEntries(tournamentId),
  ]);
  const joined = entries.filter((e) => e.status === "joined").length;
  const statusLabel = tournament.status.replace("_", " ").toUpperCase();

  return new ImageResponse(
    (
      <OgShell>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <OgBrandMark eyebrow="TOURNAMENT" />
            <OgTitle
              kicker={clipText(team?.name ?? "Team event", 28).toUpperCase()}
              title={clipText(tournament.name, 42)}
              subtitle={`Swiss · ${tournament.totalRounds} rounds · ${timeControlLabel(tournament.timeControl)}`}
              titleSize={tournament.name.length > 24 ? 48 : 56}
            />
            <OgStatRow
              items={[
                { label: "Status", value: statusLabel },
                { label: "Players", value: String(joined) },
                { label: "Starts", value: formatStartsShort(tournament.startsAt) },
              ]}
            />
          </div>
          <OgFooter text={`vinirjichess.org/tournaments/${tournamentId}`} />
        </div>
      </OgShell>
    ),
    { ...size, fonts: ogFonts() },
  );
}
