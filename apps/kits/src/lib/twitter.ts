import { unstable_cache } from "next/cache";
import { TWITTER_CANDIDATE_TWEET_IDS, TWITTER_HANDLE } from "@/lib/constants";

const SYNDICATION_URL = "https://cdn.syndication.twimg.com/tweet-result";
const FXTWITTER_PROFILE_URL = `https://api.fxtwitter.com/${TWITTER_HANDLE}`;

export type TwitterProfile = {
  handle: string;
  name: string;
  avatarUrl: string;
  bio: string;
  followers: number;
  following: number;
  tweetCount: number;
  verified: boolean;
  url: string;
};

export type TwitterFeaturedTweet = {
  id: string;
  text: string;
  createdAt: string;
  url: string;
  likes: number;
  retweets: number;
  replies: number;
  author: {
    name: string;
    handle: string;
    avatarUrl: string;
    verified: boolean;
  };
  media?: { url: string; alt?: string }[];
};

export type TwitterFeaturedContent = {
  profile: TwitterProfile;
  tweet: TwitterFeaturedTweet | null;
};

type SyndicationEntity = {
  display_url?: string;
  expanded_url?: string;
  url?: string;
};

type SyndicationTweet = {
  __typename?: string;
  id_str?: string;
  text?: string;
  created_at?: string;
  favorite_count?: number;
  retweet_count?: number;
  conversation_count?: number;
  entities?: {
    urls?: SyndicationEntity[];
    media?: { media_url_https?: string; url?: string; display_url?: string }[];
  };
  photos?: { url?: string }[];
  user?: {
    name?: string;
    screen_name?: string;
    profile_image_url_https?: string;
    is_blue_verified?: boolean;
  };
};

type FxTwitterProfileResponse = {
  code?: number;
  user?: {
    screen_name?: string;
    name?: string;
    avatar_url?: string;
    description?: string;
    followers?: number;
    following?: number;
    tweets?: number;
    url?: string;
    verification?: { verified?: boolean };
  };
};

function syndicationToken(tweetId: string): string {
  return ((Number(tweetId) / 1e15) * Math.PI)
    .toString(36)
    .replace(/(0+|\.)/g, "");
}

function parseCandidateIds(): string[] {
  const fromEnv = process.env.TWITTER_CANDIDATE_IDS?.split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  if (fromEnv?.length) return fromEnv;

  return TWITTER_CANDIDATE_TWEET_IDS.filter(Boolean);
}

function expandTweetText(tweet: SyndicationTweet): string {
  let text = tweet.text ?? "";
  const urls = tweet.entities?.urls ?? [];

  for (const entity of urls) {
    if (!entity.url || !entity.display_url) continue;
    text = text.replace(entity.url, entity.display_url);
  }

  return text.replace(/\s*https:\/\/t\.co\/\w+/g, "").trim();
}

function normalizeSyndicationTweet(tweet: SyndicationTweet): TwitterFeaturedTweet | null {
  if (tweet.__typename === "TweetTombstone" || !tweet.id_str || !tweet.text) {
    return null;
  }

  const handle = tweet.user?.screen_name ?? TWITTER_HANDLE;
  const media = [
    ...(tweet.photos?.map((photo) => ({ url: photo.url ?? "" })) ?? []),
    ...(tweet.entities?.media?.map((item) => ({
      url: item.media_url_https ?? item.url ?? "",
    })) ?? []),
  ].filter((item) => item.url);

  return {
    id: tweet.id_str,
    text: expandTweetText(tweet),
    createdAt: tweet.created_at ?? new Date().toISOString(),
    url: `https://x.com/${handle}/status/${tweet.id_str}`,
    likes: tweet.favorite_count ?? 0,
    retweets: tweet.retweet_count ?? 0,
    replies: tweet.conversation_count ?? 0,
    author: {
      name: tweet.user?.name ?? handle,
      handle,
      avatarUrl:
        tweet.user?.profile_image_url_https?.replace("_normal", "_400x400") ??
        "",
      verified: Boolean(tweet.user?.is_blue_verified),
    },
    media: media.length ? media : undefined,
  };
}

function engagementScore(tweet: TwitterFeaturedTweet): number {
  return tweet.likes + tweet.retweets * 2 + tweet.replies;
}

export async function fetchTweetById(
  tweetId: string
): Promise<TwitterFeaturedTweet | null> {
  const url = new URL(SYNDICATION_URL);
  url.searchParams.set("id", tweetId);
  url.searchParams.set("token", syndicationToken(tweetId));
  url.searchParams.set("lang", "en");

  const response = await fetch(url, {
    next: { revalidate: 3600 },
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; KitsBot/1.0)",
    },
  });

  if (!response.ok) return null;

  const data = (await response.json()) as SyndicationTweet;
  return normalizeSyndicationTweet(data);
}

export async function fetchTwitterProfile(): Promise<TwitterProfile> {
  const response = await fetch(FXTWITTER_PROFILE_URL, {
    next: { revalidate: 3600 },
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; KitsBot/1.0)",
    },
  });

  if (!response.ok) {
    return fallbackProfile();
  }

  const data = (await response.json()) as FxTwitterProfileResponse;
  const user = data.user;

  if (!user?.screen_name) {
    return fallbackProfile();
  }

  return {
    handle: user.screen_name,
    name: user.name ?? user.screen_name,
    avatarUrl: user.avatar_url?.replace("_normal", "_400x400") ?? "",
    bio: user.description ?? "",
    followers: user.followers ?? 0,
    following: user.following ?? 0,
    tweetCount: user.tweets ?? 0,
    verified: Boolean(user.verification?.verified),
    url: user.url ?? `https://x.com/${user.screen_name}`,
  };
}

function fallbackProfile(): TwitterProfile {
  return {
    handle: TWITTER_HANDLE,
    name: "Sreecharan",
    avatarUrl: "",
    bio: "Building SaaS, freelancing, and sharing lessons in public.",
    followers: 0,
    following: 0,
    tweetCount: 0,
    verified: false,
    url: `https://x.com/${TWITTER_HANDLE}`,
  };
}

async function fetchFeaturedTweetUncached(): Promise<TwitterFeaturedContent> {
  const profile = await fetchTwitterProfile();
  const candidateIds = parseCandidateIds();

  if (!candidateIds.length) {
    return { profile, tweet: null };
  }

  const tweets = (
    await Promise.all(candidateIds.map((id) => fetchTweetById(id)))
  ).filter((tweet): tweet is TwitterFeaturedTweet => tweet !== null);

  if (!tweets.length) {
    return { profile, tweet: null };
  }

  const tweet = tweets.reduce((best, current) =>
    engagementScore(current) > engagementScore(best) ? current : best
  );

  return {
    profile: {
      ...profile,
      name: tweet.author.name || profile.name,
      avatarUrl: tweet.author.avatarUrl || profile.avatarUrl,
      verified: tweet.author.verified || profile.verified,
    },
    tweet,
  };
}

export const getFeaturedTweet = unstable_cache(
  fetchFeaturedTweetUncached,
  ["twitter-featured", TWITTER_HANDLE, process.env.TWITTER_CANDIDATE_IDS ?? ""],
  { revalidate: 3600 }
);

export function formatTweetDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
}
