import type { MetadataRoute } from "next";
import { blogPosts, site } from "@/lib/site";

const pages = [
  "",
  "/agents",
  "/agents/appointment-agent",
  "/agents/appointment-agent/analytics",
  "/agents/follow-up-agent",
  "/agents/follow-up-agent/analytics",
  "/agents/insurance-agent",
  "/agents/insurance-agent/analytics",
  "/agents/reputation-agent",
  "/agents/payment-agent",
  "/specialties",
  "/specialties/dental",
  "/features",
  "/features/communications",
  "/features/schedules",
  "/features/forms",
  "/schedule",
  "/analytics",
  "/pricing",
  "/blog",
  "/tools",
  "/tools/recall-backlog",
  "/company",
  "/company/values",
  "/company/careers",
  "/company/trust",
  "/contact",
  "/book-demo",
  "/faq",
  "/privacy-policy",
  "/terms-of-use",
  "/cookies",
  "/refund-policy",
  "/sitemap",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    ...pages.map((path) => ({
      url: `${site.url}${path || "/"}`,
      lastModified,
      changeFrequency: path === "" ? ("weekly" as const) : ("monthly" as const),
      priority: path === "" ? 1 : path.startsWith("/blog") ? 0.6 : 0.7,
    })),
    ...blogPosts.map((post) => ({
      url: `${site.url}/blog/${post.slug}`,
      lastModified: new Date(post.date),
      changeFrequency: "yearly" as const,
      priority: post.featured ? 0.6 : 0.5,
    })),
  ];
}
