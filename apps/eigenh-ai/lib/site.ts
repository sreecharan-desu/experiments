export const site = {
  name: "EigenH AI",
  legalName: "EigenH AI, Inc.",
  url: "https://eigenh-ai.vercel.app",
  tagline: "The healthcare AI agent operating system.",
  footerDek:
    "EigenH AI runs the patient front desk with AI agents that answer calls, schedule appointments, verify coverage, and work recall — then show care teams where front-desk revenue is leaking.",
  footerMeta:
    "AI agents for patient calls, appointments, coverage checks, and recall follow-ups.",
  email: "support@eigenh.ai",
  phone: "+1 (512) 883-3657",
  phoneHref: "tel:+15128833657",
  address:
    "131 Continental Dr, Suite 305, Newark, Delaware 19713, United States",
  addressNote:
    "Corporate identification only — not a support or operating office.",
  calendly: "https://calendly.com/eigenh/product-demo-eigenh",
  calendlyEmbed:
    "https://calendly.com/eigenh/product-demo-eigenh?primary_color=185FA5&text_color=444441&background_color=ffffff",
  social: [
    { label: "LinkedIn", href: "https://www.linkedin.com/company/eigenh" },
    { label: "X", href: "https://x.com/EigenH_AI" },
    { label: "Instagram", href: "https://www.instagram.com/eigenh.ai/" },
    { label: "Facebook", href: "https://www.facebook.com/share/1J4PdXybq7/" },
  ],
} as const;

export type AgentStatus = "live" | "planned";

export type Agent = {
  slug: string;
  name: string;
  tagline: string;
  dek: string;
  status: AgentStatus;
  href: string;
  analyticsHref?: string;
  mock: { title: string; lines: string[] };
};

export const agents: Agent[] = [
  {
    slug: "appointment-agent",
    name: "AI Appointment Agent",
    tagline: "Keep every chair full",
    dek: "Answers patient calls and handles appointment requests within the scheduling rules your office approves.",
    status: "live",
    href: "/agents/appointment-agent",
    analyticsHref: "/agents/appointment-agent/analytics",
    mock: { title: "Incoming call", lines: ["0:12", "Tue 10:30 AM booked"] },
  },
  {
    slug: "follow-up-agent",
    name: "AI Follow-up Agent",
    tagline: "Bring patients back",
    dek: "Works missed calls, recall, and approved follow-up, then shows staff which patients still need attention.",
    status: "live",
    href: "/agents/follow-up-agent",
    analyticsHref: "/agents/follow-up-agent/analytics",
    mock: { title: "Recall queue", lines: ["Sent", "Replied", "Queued"] },
  },
  {
    slug: "insurance-agent",
    name: "AI Insurance Agent",
    tagline: "Verify coverage before the visit",
    dek: "Prepares eligibility work and sends missing or uncertain coverage details to staff.",
    status: "live",
    href: "/agents/insurance-agent",
    analyticsHref: "/agents/insurance-agent/analytics",
    mock: { title: "Eligibility check", lines: ["Coverage active"] },
  },
  {
    slug: "reputation-agent",
    name: "AI Reputation Agent",
    tagline: "Turn great care into reviews",
    dek: "Will ask for feedback after care and route patient concerns to the practice.",
    status: "planned",
    href: "/agents/reputation-agent",
    mock: { title: "Feedback request", lines: ["Review posted"] },
  },
  {
    slug: "payment-agent",
    name: "AI Payment Agent",
    tagline: "Collect payments without chasing",
    dek: "Will send approved balance reminders and hand questions or disputes to staff.",
    status: "planned",
    href: "/agents/payment-agent",
    mock: { title: "Outstanding balance", lines: ["$240.00", "Reminder sent · link secure"] },
  },
];

export const pmsSystems = [
  "Open Dental",
  "Dentrix",
  "Dentrix Ascend",
  "Eaglesoft",
  "Curve Dental",
  "Denticon",
  "CareStack",
  "Patterson Fuse",
  "tab32",
  "Oryx",
] as const;

export const blogPosts = [
  {
    slug: "how-to-evaluate-ai-front-desk-dental",
    title: "How to Evaluate an AI Front Desk: 20 Questions Dental Practices Should Ask a Vendor",
    dek: "A practical evaluation checklist for practice owners comparing AI front desk products: call handling, scheduling rules, escalation, HIPAA readiness, PMS integration, reporting, and how to structure a pilot.",
    date: "2026-07-31",
    dateLabel: "July 31, 2026",
    category: "Healthcare AI",
    readTime: "4 min read",
    featured: true,
  },
  {
    slug: "ai-front-desk-rollout-playbook",
    title: "A 30-Day AI Front Desk Rollout Playbook for 1–3 Location Dental Practices",
    dek: "A week-by-week plan for introducing an AI front desk in an independent dental practice: baseline first, after-hours scope, staff escalation review, then overflow and recall, with a decision framework at day 30.",
    date: "2026-07-31",
    dateLabel: "Jul 31, 2026",
    category: "Healthcare AI",
    readTime: "4 min read",
    featured: false,
  },
  {
    slug: "cost-of-a-missed-call-dental-practice",
    title: "What a Missed Call Actually Costs a Dental Practice: A Worked Example",
    dek: "Missed calls never show up as a line item in your PMS. Here is a simple model, with every assumption stated, for estimating what unanswered phones cost a 1–3 location dental practice.",
    date: "2026-07-31",
    dateLabel: "Jul 31, 2026",
    category: "Dental Operations",
    readTime: "4 min read",
    featured: false,
  },
  {
    slug: "unworked-recall-list-cost-dental",
    title: "The Unworked Recall List: Where Dental Practice Revenue Quietly Leaks",
    dek: "Overdue hygiene patients are the easiest appointments a dental practice can recover, and the first task dropped when the front desk gets busy. Here is how to size your recall backlog and work it consistently.",
    date: "2026-07-31",
    dateLabel: "Jul 31, 2026",
    category: "Dental Operations",
    readTime: "3 min read",
    featured: false,
  },
  {
    slug: "ai-answering-service-vs-front-desk-staff",
    title: "AI Answering Service vs. Front Desk Staff: A Coverage & Cost Comparison for Dental Offices",
    dek: "How an AI answering service compares to hiring more front desk staff or a traditional call center — on coverage, cost, consistency, and patient experience — for dental practices.",
    date: "2026-06-19",
    dateLabel: "Jun 19, 2026",
    category: "Dental Operations",
    readTime: "3 min read",
    featured: false,
  },
  {
    slug: "ai-dental-appointment-scheduling-and-recall",
    title: "How AI Handles Dental Appointment Scheduling, Rescheduling, and Recall",
    dek: "A practical look at how an AI voice agent books, reschedules, and follows up on dental appointments within your rules — and how it fills the schedule with recall outreach.",
    date: "2026-06-19",
    dateLabel: "Jun 19, 2026",
    category: "Dental Operations",
    readTime: "2 min read",
    featured: false,
  },
  {
    slug: "ai-voice-agents-for-dental-offices",
    title: "AI Voice Agents for Dental Offices: The Complete Guide",
    dek: "What an AI voice agent is, how it works for dental offices, what it can and can't do, and how to evaluate one — a practical guide for practice owners and managers.",
    date: "2026-06-19",
    dateLabel: "Jun 19, 2026",
    category: "Healthcare AI",
    readTime: "3 min read",
    featured: false,
  },
  {
    slug: "ai-front-desk-dental-clinics",
    title: "Your Dental Front Desk Is Losing Patients Before They Walk In — Here's How AI Fixes It",
    dek: "Discover how AI front desk technology helps dental practices answer every call, schedule more appointments, reduce voicemail losses, and support busy teams 24/7.",
    date: "2026-06-03",
    dateLabel: "Jun 3, 2026",
    category: "Patient Experience",
    readTime: "5 min read",
    featured: false,
  },
] as const;

export const blogCategories = [
  { id: "all", label: "All topics", count: 8 },
  { id: "Dental Operations", label: "Dental Operations", count: 4 },
  { id: "Patient Experience", label: "Patient Experience", count: 1 },
  { id: "Healthcare AI", label: "Healthcare AI", count: 3 },
] as const;
