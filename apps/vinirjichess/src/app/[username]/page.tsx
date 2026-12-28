import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicProfileView } from "@/components/PublicProfileView";
import { loadPublicProfileCached } from "@/server/services/PublicProfileService";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { username } = await params;
  const profile = await loadPublicProfileCached(decodeURIComponent(username));
  if (!profile) {
    return { title: "Player not found" };
  }
  const title = `@${profile.username}`;
  const description = `${profile.name} · puzzle rating ${profile.puzzleRating} · ${profile.puzzles.solved} puzzles solved`;
  const path = `/${profile.username}`;
  const ogTitle = `${profile.name} (@${profile.username})`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "profile",
      locale: "en_IN",
      siteName: "vinirjichess",
      title: ogTitle,
      description,
      url: path,
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
    },
  };
}

export default async function PublicProfilePage({ params }: Params) {
  const { username } = await params;
  const profile = await loadPublicProfileCached(decodeURIComponent(username));
  if (!profile) notFound();
  return <PublicProfileView data={profile} />;
}
