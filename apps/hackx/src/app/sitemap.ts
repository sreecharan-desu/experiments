import type { MetadataRoute } from "next";
import { COURSE_LIST } from "@/lib/courses";
import { absoluteUrl, coursePath } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: absoluteUrl("/checkout"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: absoluteUrl("/terms"),
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: absoluteUrl("/privacy"),
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: absoluteUrl("/refund"),
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  for (const course of COURSE_LIST) {
    pages.push({
      url: absoluteUrl(coursePath(course.id)),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
      images: [absoluteUrl(course.thumbnail)],
    });
  }

  return pages;
}
