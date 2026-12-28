import type { Metadata } from "next";
import { COURSE_LIST, COURSES, type Course, type CourseId } from "@/lib/courses";
import { formatINR } from "@/lib/format";
import { quotedAmount, type PublicCatalog } from "@/lib/offer";
import { SITE } from "@/lib/site";

export const SEO = {
  title: `${SITE.name} — learn the stuff you actually need to build`,
  description: SITE.description,
} as const;

export function absoluteUrl(path = "/") {
  const base = SITE.url.replace(/\/$/, "");
  if (!path || path === "/") return base;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function twitterHandle() {
  try {
    return `@${new URL(SITE.twitter).pathname.replace("/", "")}`;
  } catch {
    return undefined;
  }
}

export function coursePath(id: CourseId) {
  return `/courses/${id}`;
}

export function courseSeo(course: Course, catalog?: PublicCatalog) {
  const launch = catalog?.prices[course.id] ?? course.launchPriceInr;
  const coupon = catalog?.primary && catalog.primary.remaining > 0 ? catalog.primary : null;
  const sale = catalog ? quotedAmount(catalog, course.id, coupon?.code) : course.couponPriceInr;
  const title =
    coupon && sale !== launch
      ? `${course.name} — ${formatINR(sale)} with ${coupon.code} · ${SITE.name}`
      : `${course.name} — ${formatINR(launch)} · ${SITE.name}`;
  const description =
    coupon && sale !== launch
      ? `${course.tagline} ${course.tracks.join(" and ")} taught from first principles. Launch price ${formatINR(launch)}, ${coupon.code} is ${formatINR(sale)}.`
      : `${course.tagline} ${course.tracks.join(" and ")} taught from first principles. ${formatINR(launch)} lifetime access.`;
  return { title, description };
}

export function pageMetadata({
  title,
  description,
  path,
  image,
  noIndex = false,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  noIndex?: boolean;
}): Metadata {
  const url = absoluteUrl(path);
  const ogImage = image ? [{ url: image, width: 1200, height: 630, alt: title }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE.name,
      locale: "en_IN",
      type: "website",
      images: ogImage,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      creator: twitterHandle(),
      images: image ? [image] : undefined,
    },
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.name,
    url: absoluteUrl("/"),
    email: SITE.email,
    sameAs: [SITE.twitter, SITE.github],
    logo: absoluteUrl("/logo.svg"),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: absoluteUrl("/"),
    description: SITE.description,
    inLanguage: "en-IN",
    publisher: { "@type": "Organization", name: SITE.name, url: absoluteUrl("/") },
  };
}

export function courseJsonLd(course: Course, catalog?: PublicCatalog) {
  const coupon = catalog?.primary && catalog.primary.remaining > 0 ? catalog.primary : null;
  const price = catalog ? quotedAmount(catalog, course.id, coupon?.code) : course.couponPriceInr;
  const launch = catalog?.prices[course.id] ?? course.launchPriceInr;
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.name,
    description: courseSeo(course, catalog).description,
    url: absoluteUrl(coursePath(course.id)),
    image: absoluteUrl(course.thumbnail),
    inLanguage: "en-IN",
    provider: {
      "@type": "Organization",
      name: SITE.name,
      url: absoluteUrl("/"),
    },
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/checkout?course=${course.id}`),
      price,
      priceCurrency: "INR",
      availability: price === launch ? "https://schema.org/InStock" : "https://schema.org/LimitedAvailability",
      category: "lifetime access",
    },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
    },
  };
}

export function itemListJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "hackx.wtf courses",
    itemListElement: COURSE_LIST.map((course, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteUrl(coursePath(course.id)),
      name: course.name,
    })),
  };
}

export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export { COURSES };
