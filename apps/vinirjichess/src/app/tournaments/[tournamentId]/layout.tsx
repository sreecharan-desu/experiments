import type { Metadata } from "next";
import { TeamRepository } from "@/server/repository/TeamRepository";
import { TournamentRepository } from "@/server/repository/TournamentRepository";
import { timeControlLabel } from "@/server/types/Tournament";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ tournamentId: string }> };

async function loadTournamentCard(tournamentId: string) {
  const tournament = await TournamentRepository.get(tournamentId);
  if (!tournament) return null;
  const [team, entries] = await Promise.all([
    TeamRepository.get(tournament.teamId),
    TournamentRepository.listEntries(tournamentId),
  ]);
  const joined = entries.filter((e) => e.status === "joined").length;
  return { tournament, team, joined };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { tournamentId } = await params;
  const card = await loadTournamentCard(tournamentId);
  if (!card) {
    return { title: "Tournament not found" };
  }
  const { tournament, team, joined } = card;
  const title = tournament.name;
  const starts = new Date(tournament.startsAt).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
  const description = `${team?.name ?? "Team"} · ${timeControlLabel(tournament.timeControl)} · ${tournament.totalRounds} rounds · ${joined} players · starts ${starts}`;
  const path = `/tournaments/${tournamentId}`;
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

export default function TournamentLayout({ children }: { children: React.ReactNode }) {
  return children;
}
