import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BadgeCheck, Heart, MessageCircle, Repeat2 } from "lucide-react";
import type { TwitterFeaturedContent } from "@/lib/twitter";
import { formatCount, formatTweetDate } from "@/lib/twitter";
import { TWITTER_HANDLE, TWITTER_URL } from "@/lib/constants";
import { cn } from "@/lib/utils";

type TwitterTweetCardProps = {
  content: TwitterFeaturedContent;
  className?: string;
};

function XLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={cn("size-4 fill-current", className)}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function AuthorAvatar({
  src,
  name,
}: {
  src: string;
  name: string;
}) {
  if (src) {
    return (
      <Image
        src={src}
        alt=""
        width={44}
        height={44}
        className="size-11 rounded-full border border-line/80 bg-surface object-cover"
        unoptimized
      />
    );
  }

  return (
    <div
      className="flex size-11 items-center justify-center rounded-full border border-line bg-surface text-sm font-semibold text-ink"
      aria-hidden
    >
      {name.charAt(0)}
    </div>
  );
}

export function TwitterTweetCard({ content, className }: TwitterTweetCardProps) {
  const { profile, tweet } = content;
  const followUrl = `https://x.com/intent/follow?screen_name=${profile.handle}`;

  return (
    <div className={cn("twitter-card", className)}>
      <div className="twitter-card-header">
        <div className="twitter-card-author">
          <AuthorAvatar src={profile.avatarUrl} name={profile.name} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-[15px] font-semibold text-ink">
                {profile.name}
              </p>
              {profile.verified && (
                <BadgeCheck
                  className="size-4 shrink-0 text-razorpay"
                  strokeWidth={2}
                  aria-label="Verified"
                />
              )}
            </div>
            <p className="truncate text-[13px] text-muted">@{profile.handle}</p>
          </div>
        </div>
        <XLogo className="text-ink/70" />
      </div>

      {tweet ? (
        <>
          <p className="twitter-card-text">{tweet.text}</p>

          {tweet.media?.[0]?.url && (
            <div className="twitter-card-media">
              <Image
                src={tweet.media[0].url}
                alt=""
                width={640}
                height={360}
                className="h-auto w-full object-cover"
                unoptimized
              />
            </div>
          )}

          <div className="twitter-card-meta">
            <time dateTime={tweet.createdAt}>{formatTweetDate(tweet.createdAt)}</time>
            <span aria-hidden>·</span>
            <span>{formatCount(tweet.likes)} likes</span>
          </div>

          <div className="twitter-card-stats">
            <span className="twitter-card-stat">
              <Heart className="size-3.5" strokeWidth={2} />
              {formatCount(tweet.likes)}
            </span>
            <span className="twitter-card-stat">
              <Repeat2 className="size-3.5" strokeWidth={2} />
              {formatCount(tweet.retweets)}
            </span>
            <span className="twitter-card-stat">
              <MessageCircle className="size-3.5" strokeWidth={2} />
              {formatCount(tweet.replies)}
            </span>
          </div>

          <div className="twitter-card-actions">
            <Link
              href={followUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary btn-md twitter-card-follow"
            >
              Follow on X
              <ArrowUpRight className="size-3.5" />
            </Link>
            <Link
              href={tweet.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary btn-md twitter-card-view"
            >
              View post
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="twitter-card-text">{profile.bio}</p>
          <div className="twitter-card-profile-stats">
            <span>
              <strong>{formatCount(profile.followers)}</strong> followers
            </span>
            <span>
              <strong>{formatCount(profile.tweetCount)}</strong> posts
            </span>
          </div>
          <div className="twitter-card-actions">
            <Link
              href={followUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary btn-md twitter-card-follow"
            >
              Follow @{TWITTER_HANDLE}
              <ArrowUpRight className="size-3.5" />
            </Link>
            <Link
              href={TWITTER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary btn-md twitter-card-view"
            >
              View profile
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
