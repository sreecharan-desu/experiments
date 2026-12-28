import { CREATOR_NAME, SITE_NAME } from "./constants";

export const launchOutcomes = [
  {
    title: "Land your first client",
    description:
      "Cold outreach for LinkedIn, X, and email — copy, personalize, send. Proposals and contracts included.",
  },
  {
    title: "Ship with clarity",
    description:
      "PRD template, MVP checklist, and launch playbook so you stop guessing and start shipping.",
  },
  {
    title: "Grow while you build",
    description:
      "Thread templates, hook library, and a content calendar — post consistently without the blank page.",
  },
];

export const resumeLaunchOutcomes = [
  {
    title: "ATS-friendly layout",
    description:
      "One proven one-page template — clean hierarchy, readable type, and spacing recruiters and parsers expect.",
  },
  {
    title: "Live A4 preview",
    description:
      "Edit every section and see the exact print layout update in real time — no guessing before you export.",
  },
  {
    title: "Pay once, print forever",
    description:
      "Unlock with one purchase on your Kits account — unlimited edits and PDF prints, no subscription.",
  },
];

export const landingFaq = [
  {
    q: `What is ${SITE_NAME}?`,
    a: `${SITE_NAME} is ${CREATOR_NAME}'s store for digital playbooks — templates, systems, and tools for builders. ResumeKit is live now; more focused kits ship here over time.`,
  },
  {
    q: "Do I need an account to buy?",
    a: `Yes. Every purchase requires a free ${SITE_NAME} account. Sign in with Google, GitHub, or a magic link sent to your email — then checkout opens. Guest checkout isn't available.`,
  },
  {
    q: "How do I sign in?",
    a: "Use Google, GitHub, or enter your email for a one-time magic link. No password to remember. If you're new, your account is created automatically the first time you sign in.",
  },
  {
    q: "Is this a subscription?",
    a: "No. Every kit is a one-time purchase. Pay once, keep access. No monthly fees unless a future product explicitly says otherwise.",
  },
  {
    q: "What kits can I buy today?",
    a: "ResumeKit — a live resume editor with unlimited edits and PDF prints after a one-time purchase. More kits land in the catalog as I ship them.",
  },
  {
    q: "How does checkout work?",
    a: "Pick a kit → sign in → pay once through Razorpay → land on your kit instantly. Your purchase is tied to the email on your account.",
  },
  {
    q: "I already own a kit — will I be charged again?",
    a: "No. Sign in with the same account and open checkout again — if you already own that kit, we skip payment and send you straight in.",
  },
  {
    q: "How do I access my kits later?",
    a: `Sign in at ${SITE_NAME} anytime. Your account shows what you own — open your library, resume editor, or downloads from there. We also email a receipt after each purchase.`,
  },
  {
    q: "What's launch pricing?",
    a: "When a new kit launches, it often has a limited-time price for early buyers. The homepage shows the active launch; after spots run out, standard pricing applies.",
  },
  {
    q: "Will more kits be added?",
    a: "Yes. Kits grows as I ship — focused packs, expanded systems, and new tools land in the catalog over time.",
  },
  {
    q: "Do kits include updates?",
    a: "Live kits include updates at no extra cost unless noted on the product page. Check each kit's details in the catalog.",
  },
];

/** Builder OS v1 — shown on launch homepage + product context */
export const productFaq = [
  {
    q: "What is Builder OS v1?",
    a: "A private web library with four operating systems — Freelance, Product, X Growth, and AI — plus 725+ prompts, templates, and frameworks you can copy and use instantly.",
  },
  {
    q: "Is Builder OS a subscription?",
    a: "No. It's a one-time purchase. Pay once, get lifetime access to your private library.",
  },
  {
    q: "What's inside?",
    a: "Freelance OS (outreach, proposals, contracts), Product OS (PRDs, MVP checklists), X Growth OS (threads, hooks, calendar), and AI OS (Cursor, Claude, and GPT prompt libraries).",
  },
  {
    q: "Who is Builder OS for?",
    a: "Students, freelancers, indie hackers, and early founders who want practical systems to ship — not another Notion dump.",
  },
  {
    q: "Are updates included?",
    a: "Yes. Builder OS v1 updates are included at no extra cost.",
  },
  {
    q: "How do inline variables work?",
    a: "Set your name, links, and details once in the library — templates fill in automatically so you copy ready-to-send content.",
  },
];

/** ResumeKit — for future product page / catalog */
export const resumeKitFaq = [
  {
    q: "What is ResumeKit?",
    a: "A one-page, ATS-friendly resume editor with live A4 preview. Fill every section, pay once, then edit and print unlimited PDFs.",
  },
  {
    q: "Do I need an account?",
    a: `Yes — same as every kit on ${SITE_NAME}. Sign in, pay once, and your unlock stays on your account.`,
  },
  {
    q: "Can I edit after paying?",
    a: "Yes. One payment unlocks unlimited edits and prints forever.",
  },
];

/** Launch homepage — Builder OS launch + platform FAQs without duplicates */
export const launchPageFaq = [
  ...productFaq,
  {
    q: "Do I need an account before checkout?",
    a: `Yes. Sign in with Google, GitHub, or a magic link first — then payment opens. Your ${SITE_NAME} account ties the purchase to your email.`,
  },
  {
    q: "What happens after I pay?",
    a: "You're taken straight to your private Builder OS library. Sign in anytime later to pick up where you left off.",
  },
  {
    q: "I already own a kit — will I be charged again?",
    a: "No. Sign in with the same account and open checkout again — if you already own Builder OS v1, we skip payment and send you straight in.",
  },
  {
    q: "What's launch pricing?",
    a: "When a new kit launches, it often has a limited-time price for early buyers. The homepage shows the active launch; after spots run out, standard pricing applies.",
  },
];

/** Launch homepage when ResumeKit is the active launch */
export const resumeLaunchPageFaq = [
  ...resumeKitFaq,
  {
    q: "Do I need an account before checkout?",
    a: `Yes. Sign in with Google, GitHub, or a magic link first — then payment opens. Your ${SITE_NAME} account ties the purchase to your email.`,
  },
  {
    q: "What happens after I pay?",
    a: "You're taken straight to the resume editor. Sign in anytime later to edit and print again.",
  },
  {
    q: "I already own ResumeKit — will I be charged again?",
    a: "No. Sign in with the same account and open checkout again — if you already own ResumeKit, we skip payment and send you straight in.",
  },
  {
    q: "What's launch pricing?",
    a: "Early buyers get a limited launch price on the homepage. After launch spots run out, standard pricing applies.",
  },
];

export const storePillars = [
  {
    title: "Built by a builder",
    description:
      "Every kit comes from real freelancing, shipping products, and learning in public — not recycled Notion templates.",
  },
  {
    title: "Pay once, keep forever",
    description:
      "One-time purchases. No subscriptions. Access your private library anytime.",
  },
  {
    title: "More drops incoming",
    description:
      "This is just the start. Focused packs and deeper systems are already in the works.",
  },
];

export const roadmap = [
  {
    phase: "Now",
    title: "Builder OS v1",
    description: "Private library · templates & systems · launch $5",
  },
  {
    phase: "Next",
    title: "Builder OS v2",
    description: "Protected downloads · versioned updates · expanded playbooks",
  },
  {
    phase: "Later",
    title: "Focused packs & community",
    description: "Freelance pack · AI kit · courses & cohorts",
  },
];

export const builderOsPreview = {
  label: "Private library",
  resourceCount: "725+ AI prompts",
  tree: [
    {
      name: "Builder OS",
      children: [
        {
          name: "Freelance OS",
          files: [
            "Cold Outreach · LinkedIn, X, Email",
            "Proposals · Landing, SaaS, MVP",
            "Discovery Questions · PRD Template",
            "Freelance Agreement",
            "Invoice Template",
          ],
        },
        {
          name: "Product OS",
          files: [
            "PRD Template",
            "MVP Checklist",
            "Launch Checklist",
            "Pricing Framework",
          ],
        },
        {
          name: "X Growth OS",
          files: [
            "Thread Templates",
            "Hook Library",
            "Content Calendar",
            "100 Tweet Ideas",
          ],
        },
        {
          name: "AI OS",
          files: [
            "Cursor Prompts · 120",
            "Claude Prompts · 125",
            "GPT Prompts · 115",
            "Debugging · 120",
            "UI Generation · 125",
            "Product Brainstorm · 120",
          ],
        },
        { name: "README.md", files: [] },
      ],
    },
  ],
} as const;

export const freelanceOsCards = [
  {
    title: "Cold Outreach",
    description: "LinkedIn, X, and email templates that get replies.",
    items: ["LinkedIn DM", "X DM", "Email Outreach"],
  },
  {
    title: "Proposals",
    description: "Win clients with polished, ready-to-send proposals.",
    items: ["Landing Page", "SaaS", "MVP"],
  },
  {
    title: "Requirement Docs",
    description: "Gather scope fast and avoid scope creep.",
    items: ["Discovery Questions", "PRD Template"],
  },
  {
    title: "Contracts",
    description: "Protect your work with a solid freelance agreement.",
    items: ["Freelance Agreement"],
  },
  {
    title: "Invoices",
    description: "Get paid on time with a clean invoice template.",
    items: ["Invoice Template"],
  },
];

export const productOsCards = [
  { title: "PRD", description: "Ship features with clarity." },
  { title: "MVP Checklist", description: "Launch faster, cut the noise." },
  { title: "Launch Checklist", description: "Nothing falls through the cracks." },
  { title: "Pricing Framework", description: "Price your SaaS with confidence." },
];

export const xGrowthCards = [
  { title: "Thread Templates", description: "Structured threads that perform." },
  { title: "Hooks", description: "100+ hooks to stop the scroll." },
  { title: "Articles", description: "Long-form templates for builders." },
  { title: "Content Calendar", description: "Plan a month of content in an hour." },
];

export const aiOsCards = [
  { title: "Cursor Prompts", description: "120 prompts — scaffold, debug, review, ship." },
  { title: "Claude Prompts", description: "125 prompts — strategy, writing, analysis." },
  { title: "GPT Prompts", description: "115 prompts — email, content, quick tasks." },
  { title: "Debugging Prompts", description: "120 prompts — frontend to production." },
  { title: "UI Generation", description: "125 prompts — landing pages to dashboards." },
  { title: "Product Brainstorm", description: "120 prompts — ideas, MVP, growth." },
];

export const whatsInside = [
  {
    title: "Freelance OS",
    description: "Outreach, proposals, contracts, and invoices.",
  },
  {
    title: "Product OS",
    description: "PRDs, MVP checklists, and launch frameworks.",
  },
  {
    title: "X Growth OS",
    description: "Threads, hooks, and a content calendar.",
  },
  {
    title: "AI OS",
    description: "Cursor, Claude, and GPT prompts for builders.",
  },
];

export const creatorStory = [
  `${SITE_NAME} is where I sell the systems I actually use — freelancing, shipping products, and building in public. No fluff.`,
  `Builder OS v1 is the first drop. More focused packs land here as I build them.`,
  `— ${CREATOR_NAME}`,
];
