import { ImageResponse } from "next/og";
import { TeamRepository } from "@/server/repository/TeamRepository";
import { TournamentRepository } from "@/server/repository/TournamentRepository";
import { isApprovedMember } from "@/server/types/Team";
import {
  clipText,
  ogFonts,
} from "@/lib/og/assets";
import { OgBrandMark, OgFooter, OgShell, OgStatRow, OgTitle } from "@/lib/og/template";

export const alt = "Chess team on Vinirji Chess";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const runtime = "nodejs";
export const revalidate = 300;

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  const team = await TeamRepository.get(teamId);

  if (!team) {
    return new ImageResponse(
      (
        <OgShell>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
            <div>
              <OgBrandMark eyebrow="TEAM" />
              <OgTitle kicker="NOT FOUND" title="Team unavailable" />
            </div>
            <OgFooter text="vinirjichess.org" />
          </div>
        </OgShell>
      ),
      { ...size, fonts: ogFonts() },
    );
  }

  const members = await TeamRepository.listMembers(teamId);
  const tournaments = await TournamentRepository.listForTeam(teamId);
  const memberCount = members.filter(isApprovedMember).length;

  return new ImageResponse(
    (
      <OgShell>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <OgBrandMark eyebrow="TEAM" />
            <OgTitle
              kicker={`COACH @${clipText(team.leaderUsername, 18).toUpperCase()}`}
              title={clipText(team.name, 42)}
              subtitle={team.description ? clipText(team.description, 88) : "Train together. Play tournaments. Track progress."}
              titleSize={team.name.length > 24 ? 48 : 56}
            />
            <OgStatRow
              items={[
                { label: "Members", value: String(memberCount) },
                { label: "Events", value: String(tournaments.length) },
                { label: "Coach", value: `@${clipText(team.leaderUsername, 12)}` },
              ]}
            />
          </div>
          <OgFooter text={`vinirjichess.org/teams/${teamId}`} />
        </div>
      </OgShell>
    ),
    { ...size, fonts: ogFonts() },
  );
}
