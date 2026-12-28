import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { blogPosts } from "@/lib/site";
import { blogBodies } from "@/lib/content/blog-bodies";
import { DocBlocks } from "@/components/doc-blocks";
import { ClosingCta } from "@/components/ui";

export const dynamicParams = false;

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const body = blogBodies[slug];
  const post = blogPosts.find((item) => item.slug === slug);
  if (!body || !post) return {};
  return {
    title: body.titleTag,
    description: body.description,
  };
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = blogPosts.find((item) => item.slug === slug);
  const body = blogBodies[slug];
  if (!post || !body) notFound();

  const articleBlocks = body.blocks.filter((block) => block.type !== "faq");
  const faqBlock = body.blocks.find((block) => block.type === "faq");

  return (
    <>
      <article className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <Link
          href="/blog"
          className="text-sm text-secondary transition-colors hover:text-primary"
        >
          ← Back to Blog
        </Link>
        <div className="mt-8 max-w-3xl">
          <p className="text-sm text-secondary">
            {post.dateLabel} · {post.readTime}
          </p>
          <p className="mt-3 text-[11px] font-medium uppercase tracking-wider text-secondary">
            {post.category}
          </p>
          <h1 className="font-display mt-4 text-4xl leading-[1.08] tracking-tight text-primary text-balance sm:text-5xl">
            {post.title}
          </h1>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-secondary">{post.dek}</p>
        </div>
        <div className="mt-12 max-w-3xl">
          <DocBlocks blocks={articleBlocks} />
          {faqBlock && faqBlock.type === "faq" ? (
            <DocBlocks blocks={[faqBlock]} />
          ) : null}
        </div>
      </article>
      <ClosingCta
        eyebrow="EigenH AI"
        title="Ready to answer more patient calls?"
        dek="See how EigenH AI can help your practice answer more calls and schedule more patients."
        primary={{ href: "/book-demo", label: "Book a Demo" }}
        secondary={{ href: "/blog", label: "Back to Blog" }}
      />
    </>
  );
}
