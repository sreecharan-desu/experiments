export const SITE_NAME = "Kits";
export const SITE_URL = "https://github.com/sreecharan-desu/experiments/tree/main/apps/kits";
export const CREATOR_NAME = "Sreecharan Desu";
export const CREATOR_URL = "https://sreecharandesu.in";

export const TWITTER_HANDLE = "charantwts";
export const TWITTER_URL = `https://x.com/${TWITTER_HANDLE}`;

/** Tweet IDs to compare — syndication picks highest engagement. Override via TWITTER_CANDIDATE_IDS env. */
export const TWITTER_CANDIDATE_TWEET_IDS: string[] = [];

export const SITE_TAGLINE =
  "Digital playbooks for builders — templates, systems, and tools by Sreecharan.";

export const PAYMENT_CURRENCY = "USD" as const;

export type ProductStatus = "live" | "coming-soon";

export type CatalogProduct = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  status: ProductStatus;
  displayPrice?: string;
  highlights?: string[];
  eta?: string;
  /** Kept out of public listings — owners still see and open it. */
  hidden?: boolean;
};

/** Purchasable products — add new entries here when you ship. */
export const PRODUCTS = {
  "builder-os-v1": {
    slug: "builder-os-v1",
    name: "Builder OS v1",
    tagline: "Everything I wish I had when I started building online.",
    description:
      "Freelance systems, product frameworks, X growth playbooks, and AI prompts — the full starter kit for building online.",
    category: "Operating Systems",
    priceUsd: 1000,
    displayPrice: "$10",
    zipName: "BuilderOS-v1.zip",
  },
  "resume-builder": {
    slug: "resume-builder",
    name: "ResumeKit",
    tagline: "ATS-friendly resume — fill in, preview live on A4, print a PDF recruiters actually read.",
    description:
      "Premium one-page resume editor with live A4 preview. Pay once for unlimited edits and prints.",
    category: "Tools",
    priceUsd: 500,
    displayPrice: "$5",
    zipName: "Resume-Builder.zip",
  },
} as const;

export type ProductSlug = keyof typeof PRODUCTS;

/** Primary checkout URL for Builder OS — opens payment when signed in. */
export const BUILDER_OS_CHECKOUT = "/checkout?product=builder-os-v1&auto=1";

/** Full storefront catalog — live + upcoming. */
export const CATALOG: CatalogProduct[] = [
  {
    slug: "builder-os-v1",
    name: "Builder OS v1",
    tagline: "Everything I wish I had when I started building online.",
    description:
      "Freelance OS, Product OS, X Growth OS, and AI OS in one private library. Ship faster with systems that actually work.",
    category: "Operating Systems",
    status: "live",
    displayPrice: "$10",
    highlights: ["Private web library", "725+ AI prompts", "Copy & use instantly"],
    hidden: true,
  },
  {
    slug: "resume-builder",
    name: "ResumeKit",
    tagline: "ATS-friendly resume — fill in, preview live on A4, print a PDF recruiters actually read.",
    description:
      "Premium one-page resume editor with live A4 preview. Edit every section, pay once, print unlimited PDFs.",
    category: "Tools",
    status: "live",
    displayPrice: "$5",
    highlights: ["Live A4 preview", "Exact proven template", "Unlimited edits & prints"],
  },
  {
    slug: "builder-os-v2",
    name: "Builder OS v2",
    tagline: "Protected downloads, versioned updates, and expanded playbooks.",
    description:
      "The next evolution — member area, update notifications, and deeper frameworks for freelancers and founders.",
    category: "Operating Systems",
    status: "coming-soon",
    eta: "Coming soon",
    highlights: ["Lifetime updates", "Protected portal", "Expanded templates"],
    hidden: true,
  },
  {
    slug: "freelance-pack",
    name: "Freelance Pack",
    tagline: "Land clients and get paid — outreach to invoice.",
    description:
      "A focused kit for freelancers: cold outreach, proposals, contracts, and invoicing — extracted for specialists.",
    category: "Freelance",
    status: "coming-soon",
    eta: "In development",
    highlights: ["Outreach scripts", "Proposal templates", "Client contracts"],
  },
  {
    slug: "ai-builder-kit",
    name: "AI Builder Kit",
    tagline: "Prompts and workflows for shipping with Cursor, Claude, and GPT.",
    description:
      "The AI OS, expanded — debugging, UI generation, product brainstorm, and code review prompts for daily use.",
    category: "AI",
    status: "coming-soon",
    eta: "Planned",
    highlights: ["Cursor prompts", "UI generation", "Debug workflows"],
  },
];

export function getLiveCatalog() {
  return CATALOG.filter((p) => p.status === "live" && !p.hidden);
}

/** Live kits including hidden ones — use for what a buyer already owns. */
export function getOwnableCatalog() {
  return CATALOG.filter((p) => p.status === "live");
}

export function getUpcomingCatalog() {
  return CATALOG.filter((p) => p.status === "coming-soon" && !p.hidden);
}

export function getCatalogItem(slug: string) {
  return CATALOG.find((p) => p.slug === slug);
}
