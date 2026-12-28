"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { blogCategories, blogPosts } from "@/lib/site";
import { cn } from "@/lib/cn";

type Post = (typeof blogPosts)[number];

export function BlogListing({ posts }: { posts: readonly Post[] }) {
  const [topic, setTopic] = useState<string>("all");

  const filtered = useMemo(() => {
    if (topic === "all") return [...posts];
    return posts.filter((post) => post.category === topic);
  }, [posts, topic]);

  const featured = filtered.find((post) => post.featured);
  const rest = featured
    ? filtered.filter((post) => post.slug !== featured.slug)
    : filtered;

  return (
    <>
      <div className="mt-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter articles by topic">
          {blogCategories.map((category) => {
            const selected = topic === category.id;
            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTopic(category.id)}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors",
                  selected
                    ? "bg-primary text-background"
                    : "text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)] hover:bg-primary/[0.04]",
                )}
              >
                {category.label}
                <span className={cn("text-xs", selected ? "text-background/70" : "text-secondary")}>
                  {category.count}
                </span>
              </button>
            );
          })}
        </div>
        <p className="shrink-0 text-sm text-secondary">
          Showing {filtered.length} of {posts.length} articles
        </p>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-16 text-secondary">
          Nothing in this topic yet. Try another, or{" "}
          <button type="button" className="text-primary underline" onClick={() => setTopic("all")}>
            browse all articles
          </button>
          .
        </p>
      ) : (
        <div className="mt-12 space-y-6">
          {featured ? <FeaturedCard post={featured} /> : null}
          <ul className="grid gap-4">
            {rest.map((post) => (
              <li key={post.slug}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="block rounded-2xl border border-primary/[0.06] bg-card p-6 transition-colors hover:border-primary/20"
                >
                  <p className="text-[11px] font-medium uppercase tracking-wider text-secondary">
                    {post.category}
                  </p>
                  <h3 className="font-display mt-2 text-2xl tracking-tight text-primary text-balance">
                    {post.title}
                  </h3>
                  <p className="mt-3 max-w-3xl text-pretty text-sm leading-relaxed text-secondary">
                    {post.dek}
                  </p>
                  <p className="mt-4 text-sm text-secondary">
                    {post.dateLabel} · {post.readTime}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

function FeaturedCard({ post }: { post: Post }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="block rounded-2xl border border-primary/[0.08] bg-card p-8 transition-colors hover:border-primary/20"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-secondary">
          {post.category}
        </span>
        <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium tracking-wide text-background">
          Featured
        </span>
      </div>
      <h2 className="font-display mt-4 text-3xl tracking-tight text-primary text-balance sm:text-4xl">
        {post.title}
      </h2>
      <p className="mt-4 max-w-3xl text-pretty leading-relaxed text-secondary">{post.dek}</p>
      <p className="mt-5 text-sm text-secondary">
        {post.dateLabel} · EigenH AI Team · {post.readTime}
      </p>
      <p className="mt-6 text-sm font-medium text-primary">Read article</p>
    </Link>
  );
}
