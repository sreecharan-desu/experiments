import type { Metadata } from "next";
import { blogPosts } from "@/lib/site";
import { ClosingCta, GhostPill, PageHero } from "@/components/ui";
import { BlogListing } from "./listing";

export const metadata: Metadata = {
  title: "Dental Front-Desk AI and Operations Blog",
  description:
    "Read practical guidance on dental patient calls, appointment scheduling, recall, follow-up, and evaluating front-desk AI.",
};

export default function BlogPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-8 pt-14 sm:px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <PageHero
            eyebrow="EigenH AI Blog"
            title="Practical guidance for the dental front desk"
            dek="Useful before you buy anything. Clear articles on patient calls, appointment workflows, recall, follow-up, and the decisions dental practices should make before using AI."
          />
          <GhostPill href="/blog/feed.xml">RSS feed</GhostPill>
        </div>
        <h2 className="sr-only">Latest articles</h2>
        <BlogListing posts={blogPosts} />
      </section>
      <ClosingCta
        eyebrow="EigenH AI"
        title="Ready to answer more patient calls?"
        dek="See how EigenH AI can help your practice answer more calls and schedule more patients."
        primary={{ href: "/book-demo", label: "Book a Demo" }}
        secondary={{ href: "/blog/feed.xml", label: "RSS feed" }}
      />
    </>
  );
}
