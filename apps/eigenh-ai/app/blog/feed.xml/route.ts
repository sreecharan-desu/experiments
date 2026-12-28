import type { Metadata } from "next";
import { blogPosts, site } from "@/lib/site";
import { blogBodies } from "@/lib/content/blog-bodies";

function xmlEscape(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const items = blogPosts
    .map((post) => {
      const link = `${origin}/blog/${post.slug}/`;
      const description = blogBodies[post.slug]?.description ?? post.dek;
      return `    <item>
      <title>${xmlEscape(post.title)}</title>
      <link>${xmlEscape(link)}</link>
      <guid isPermaLink="true">${xmlEscape(link)}</guid>
      <pubDate>${new Date(`${post.date}T00:00:00.000Z`).toUTCString()}</pubDate>
      <category>${xmlEscape(post.category)}</category>
      <description>${xmlEscape(description)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${xmlEscape(`${site.name} Blog`)}</title>
    <link>${xmlEscape(`${origin}/blog/`)}</link>
    <description>${xmlEscape("Practical guidance for the dental front desk.")}</description>
    <language>en-us</language>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "s-maxage=3600, stale-while-revalidate",
    },
  });
}
