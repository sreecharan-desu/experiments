import type { Metadata } from "next";
import { TeamRepository } from "@/server/repository/TeamRepository";
import { TournamentRepository } from "@/server/repository/TournamentRepository";
import { isApprovedMember } from "@/server/types/Team";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ teamId: string }> };

async function loadTeamCard(teamId: string) {
  const team = await TeamRepository.get(teamId);
  if (!team) return null;
  const members = await TeamRepository.listMembers(teamId);
  const tournaments = await TournamentRepository.listForTeam(teamId);
  const memberCount = members.filter(isApprovedMember).length;
  return { team, memberCount, tournamentCount: tournaments.length };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { teamId } = await params;
  const card = await loadTeamCard(teamId);
  if (!card) {
    return { title: "Team not found" };
  }
  const { team, memberCount, tournamentCount } = card;
  const title = team.name;
  const description =
    team.description?.trim() ||
    `${memberCount} member${memberCount === 1 ? "" : "s"} · ${tournamentCount} tournament${tournamentCount === 1 ? "" : "s"} on Vinirji Chess`;
  const path = `/teams/${teamId}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: "vinirjichess",
      title,
      description,
      url: path,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return children;
}
