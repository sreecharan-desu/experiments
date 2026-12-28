import { Section } from "@/components/section";
import { TwitterTweetCard } from "@/components/twitter-tweet-card";
import { TWITTER_HANDLE } from "@/lib/constants";
import { getFeaturedTweet } from "@/lib/twitter";

export async function TwitterFollowSection() {
  const content = await getFeaturedTweet();

  return (
    <Section
      eyebrow="Build in public"
      title={`Follow @${TWITTER_HANDLE} on X`}
      subtitle="Systems, SaaS lessons, freelancing notes, and what I'm shipping — straight from the timeline."
      className="bg-paper"
    >
      <div className="mx-auto max-w-xl">
        <TwitterTweetCard content={content} />
      </div>
    </Section>
  );
}
