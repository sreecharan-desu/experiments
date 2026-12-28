import fs from "fs";
import path from "path";

const OUT = path.join(process.cwd(), "content/builder-os/AI OS");

function formatPrompt(index, text) {
  const trimmed = text.trim();
  if (!trimmed.includes("\n")) {
    return `${index}. ${trimmed}`;
  }
  const lines = trimmed.split("\n").map((line) => `> ${line}`).join("\n");
  return `${index}.\n\n${lines}`;
}

function section(title, prompts) {
  return `## ${title}\n\n${prompts
    .map((p, i) => formatPrompt(i + 1, p))
    .join("\n")}\n`;
}

function writeFile(name, intro, sections) {
  const total = sections.reduce((n, s) => n + s.prompts.length, 0);
  const body = sections
    .map((s) => section(s.title, s.prompts))
    .join("\n");
  const content = `# ${name.replace(".md", "")}\n\n${intro}\n\n**${total} prompts** · copy, paste, ship.\n\n---\n\n${body}`;
  fs.writeFileSync(path.join(OUT, name), content);
  console.log(`${name}: ${total} prompts`);
}

// ─── CURSOR ───────────────────────────────────────────────
const cursorSections = [
  {
    title: "Feature scaffolding (1–20)",
    prompts: [
      "Add a {{feature}} to this Next.js app. Match existing patterns. Requirements: {{list}}. Minimal diff.",
      "Scaffold a new API route for {{resource}}. Include validation, error handling, and types.",
      "Create a reusable {{component}} component. Props: {{list}}. Match design system in {{reference file}}.",
      "Add {{feature}} behind a feature flag. Default off. Include env var check.",
      "Implement {{feature}} using Server Actions. Validate input with zod. Return typed errors.",
      "Add infinite scroll to {{list}} using existing data-fetch pattern in the codebase.",
      "Create a settings page for {{section}}. Form with save/cancel. Optimistic UI optional.",
      "Add search to {{page}}. Debounce 300ms. Filter client-side if dataset is small.",
      "Implement dark mode toggle using CSS variables already in globals.css.",
      "Add export to CSV for {{table}}. Client-side generation. Filename includes date.",
      "Create a modal for {{action}}. Focus trap, escape to close, match existing dialog pattern.",
      "Add pagination to {{list}}. URL search params for page. Preserve filters.",
      "Implement file upload for {{type}}. Max size {{size}}. Show progress and errors.",
      "Add toast notifications for {{actions}} using existing notification pattern if any.",
      "Create a dashboard widget showing {{metric}}. Fetch from {{api}}. Loading and empty states.",
      "Add keyboard shortcut {{key}} for {{action}}. Document in component comment.",
      "Implement drag-and-drop reorder for {{list}}. Persist order to {{storage}}.",
      "Add multi-step wizard for {{flow}}. Steps: {{list}}. Back/next validation.",
      "Create admin-only route {{path}}. Check auth in middleware or layout.",
      "Add webhook handler for {{provider}}. Verify signature. Idempotent processing.",
    ],
  },
  {
    title: "Refactoring (21–35)",
    prompts: [
      "Refactor {{file}} for readability. No behavior change. Smaller functions only where obvious.",
      "Extract duplicated logic from {{files}} into a shared util. Update all call sites.",
      "Replace prop drilling in {{component tree}} with context. Minimal scope.",
      "Convert {{component}} from client to server component where possible. Move interactivity down.",
      "Split {{large file}} into focused modules. Same public API.",
      "Rename {{old}} to {{new}} across codebase. Update imports and tests.",
      "Remove dead code in {{directory}}. List what you removed and why it's safe.",
      "Replace any types with proper TypeScript types in {{file}}.",
      "Consolidate {{n}} similar components into one with variants prop.",
      "Migrate {{feature}} from fetch to React Query / SWR. Match project conventions.",
      "Replace inline styles with Tailwind using existing design tokens.",
      "Extract magic strings in {{file}} to constants.ts.",
      "Simplify nested ternaries in {{component}}. Early returns preferred.",
      "Refactor {{api route}} to use shared error handler pattern.",
      "Move business logic from {{component}} to {{service/lib file}}.",
    ],
  },
  {
    title: "Debugging & fixes (36–55)",
    prompts: [
      "Error when {{action}}: {{message}}\nStack: {{stack}}\nCode: {{paste}}\nFix with minimal diff. Explain root cause.",
      "This works locally but fails in production. Symptom: {{symptom}}. Env: Vercel. Diagnose.",
      "Hydration mismatch on {{page}}. Find server/client divergence. Fix.",
      "Race condition when {{action}}. Reproduce mentally, then fix with proper async handling.",
      "Memory leak suspected in {{component}}. Review effects and subscriptions.",
      "CORS error calling {{endpoint}}. Fix server headers or proxy config.",
      "SQLite/Postgres query returns wrong data. Query: {{paste}}. Expected vs actual.",
      "Auth redirect loop on {{route}}. Trace middleware and session logic.",
      "Image not loading from {{source}}. Check Next.js Image config and domains.",
      "Build fails with: {{error}}. Fix TypeScript/ESLint issue without disabling rules.",
      "API returns 500 on {{endpoint}}. Add logging, find cause, fix.",
      "Form submits but data not saved. Trace client → API → DB.",
      "Stale data after mutation. Fix cache invalidation or revalidation.",
      "Mobile layout broken on {{page}}. Fix responsive classes only.",
      "Safari-specific bug: {{symptom}}. WebKit workaround if needed.",
      "Infinite re-render in {{component}}. Find dependency issue.",
      "Webhook signature verification fails for {{provider}}. Fix raw body parsing.",
      "Env var undefined in production but set in Vercel. Debug loading.",
      "PDF/download corrupted. Check headers and buffer handling.",
      "Test flaky: {{test name}}. Stabilize without weakening assertions.",
    ],
  },
  {
    title: "Code review (56–70)",
    prompts: [
      "Review this diff for bugs, security issues, and edge cases. Be specific.\n\n{{paste diff}}",
      "Does this PR match our codebase conventions? List inconsistencies.",
      "Security review: {{feature}}. Check auth, input validation, secrets exposure.",
      "Performance review of {{change}}. Any N+1 queries or unnecessary re-renders?",
      "Accessibility review of {{component}}. WCAG basics: labels, focus, contrast.",
      "Suggest simplifications for this PR without losing functionality.",
      "What tests are missing for {{feature}}? List cases, don't write all of them.",
      "Review error handling in {{api route}}. Are all failure paths covered?",
      "Is this abstraction worth it? {{describe change}}. Honest take.",
      "Review database migration {{file}}. Safe for production? Rollback plan?",
      "Check for PII logging or exposure in {{change}}.",
      "Review rate limiting and abuse prevention for {{endpoint}}.",
      "Compare this implementation to industry best practice for {{pattern}}.",
      "What would break at 10x traffic? Review {{feature}}.",
      "Final pass: anything that would embarrass us in production?",
    ],
  },
  {
    title: "Testing (71–85)",
    prompts: [
      "Write unit tests for {{function}}. Cover happy path and edge cases.",
      "Add integration test for {{api route}}. Mock DB if needed.",
      "E2E test for {{user flow}} using Playwright. Keep it stable.",
      "Fix failing test: {{output}}. Determine if test or code is wrong.",
      "Add test fixtures for {{entity}}. Realistic but anonymized data.",
      "Test error states for {{component}}. Loading, empty, error UI.",
      "Snapshot test worth it for {{component}}? If yes, write one. If no, explain.",
      "Add contract test for {{external api}} response shape.",
      "Property-based or fuzz ideas for {{parser/validator}}.",
      "Test auth guards: unauthenticated, wrong role, expired session.",
      "Mock {{service}} consistently across test suite.",
      "Add regression test for bug: {{description}}.",
      "Coverage gap analysis for {{module}}. Prioritize critical paths.",
      "Test timezone handling for {{feature}}.",
      "Load test plan for {{endpoint}}. Don't run it, just document approach.",
    ],
  },
  {
    title: "Next.js & full-stack (86–105)",
    prompts: [
      "Add metadata and OG tags to {{page}}. Use Next.js App Router metadata API.",
      "Implement ISR/revalidation strategy for {{page}}. Explain cache choice.",
      "Add middleware auth for {{routes}}. Public vs protected paths.",
      "Optimize {{page}} LCP. Image, font, and bundle suggestions.",
      "Create parallel route or intercepting route for {{modal pattern}} if appropriate.",
      "Add rate limiting to {{api}} using Upstash or in-memory for dev.",
      "Implement Stripe/Razorpay checkout flow for {{product}}. Webhook verify included.",
      "Add email via Resend for {{trigger}}. Template + error handling.",
      "Cron job / scheduled task for {{job}}. Vercel cron or alternative.",
      "Migrate page from Pages Router pattern to App Router. {{path}}",
      "Add i18n for {{locales}}. Minimal setup.",
      "Generate sitemap and robots.txt for marketing pages.",
      "Implement CSP headers for {{app}}. Balance security and dev experience.",
      "Add structured data JSON-LD for {{product page}}.",
      "Server Component data fetch vs client — recommend for {{page}} and implement.",
      "Streaming SSR for slow {{section}}. Suspense boundaries.",
      "Edge runtime for {{route}}? Evaluate and implement if beneficial.",
      "Add health check endpoint for monitoring.",
      "Document env vars needed for {{feature}} in .env.example comments.",
      "Production checklist for shipping {{feature}}.",
    ],
  },
  {
    title: "Docs & workflow (106–120)",
    prompts: [
      "Write a concise README section for {{feature}}. Setup and usage.",
      "Generate JSDoc for public functions in {{file}}.",
      "Create ADR (Architecture Decision Record) for choosing {{tech}} over {{alternative}}.",
      "Write PR description for {{change}}. Summary, test plan, screenshots note.",
      "Suggest commit message for these changes: {{summary}}.",
      "Create runbook for deploying {{service}} and rolling back.",
      "Document API {{endpoint}} for frontend consumers. Request/response examples.",
      "Add inline comment only where logic is non-obvious in {{file}}.",
      "Generate changelog entry for {{release}} from git commits style.",
      "Onboarding steps for new dev on {{module}}.",
      "Create troubleshooting guide for common {{feature}} errors.",
      "Suggest folder structure for new {{module}} matching this repo.",
      "Lint/format fix only in {{files}}. No logic changes.",
      "Find and update outdated dependencies related to {{feature}}. Safe bumps only.",
      "Prepare demo script for showing {{feature}} to stakeholders.",
    ],
  },
];

// ─── CLAUDE ───────────────────────────────────────────────
const claudeSections = [
  {
    title: "Strategy & decisions (1–20)",
    prompts: Array.from({ length: 20 }, (_, i) => {
      const topics = [
        "I'm choosing between {{option A}} and {{option B}} for {{context}}. Constraints: {{list}}. Compare tradeoffs. Recommend one. Challenge my assumptions.",
        "Should I build {{feature}} or buy/use {{tool}}? Time budget: {{time}}. Be ruthless.",
        "I'm at {{stage}} with {{product}}. What are the only 3 things that matter this month?",
        "Pivot or persevere? Metrics: {{data}}. Honest assessment.",
        "Competitor launched {{feature}}. How should I respond without panic-building?",
        "Pricing: ${{low}} vs ${{high}} for {{product}}. Pros/cons for my audience: {{who}}.",
        "Freelance vs product focus — I have {{hours}}/week. Optimal split?",
        "Hire, outsource, or automate {{task}}? Budget: {{budget}}.",
        "Enter {{market}} or double down on {{current}}? Evidence-based recommendation.",
        "Kill feature {{feature}} or invest more? Usage: {{metrics}}.",
        "Build for India first or global from day one? Product: {{description}}.",
        "Open source {{component}} or keep proprietary? Long-term tradeoffs.",
        "Raise prices or add tier? Current: {{pricing}}. Customer feedback: {{summary}}.",
        "Partner with {{company}} or compete? Draft decision framework.",
        "Technical debt in {{area}} — fix now or ship feature {{feature}} first?",
        "Go niche ({{niche}}) or horizontal? Positioning implications.",
        "Bootstrap vs raise for {{goal}}. What would you do at my traction?",
        "Sunset {{product line}} or merge into {{main product}}?",
        "Expand to {{channel}} (LinkedIn, YouTube, etc.) or focus X only?",
        "My unfair advantage for {{idea}} — help me articulate it in one paragraph.",
      ];
      return topics[i];
    }),
  },
  {
    title: "Writing & communication (21–45)",
    prompts: [
      "Rewrite for clarity. Audience: {{who}}. Tone: direct, builder-friendly. Max {{words}} words.\n\n{{paste}}",
      "Turn these bullet notes into a polished {{doc type}}.\n\n{{paste}}",
      "Write executive summary for {{project}}. Non-technical stakeholder audience.",
      "Improve this cold email. Goal: get a reply. Keep under 120 words.\n\n{{paste}}",
      "Make this proposal section more persuasive without hype.\n\n{{paste}}",
      "Write rejection email to client that's firm but preserves relationship.",
      "Turn meeting notes into action items with owners and dates.\n\n{{paste}}",
      "Write changelog for users (not devs) for {{release}}.",
      "Create FAQ answers for {{product}}. 10 questions buyers actually ask.",
      "Write onboarding email sequence (3 emails) for {{product}} buyers.",
      "Polish my LinkedIn post about {{topic}}. Authentic, not cringe.\n\n{{paste}}",
      "Write case study outline from project: {{client}}, {{result}}.",
      "Simplify legal-ish contract language for freelance {{agreement type}}. Not legal advice — clarity only.",
      "Write README intro that explains value in 3 sentences.\n\n{{paste draft}}",
      "Create talk outline: '{{title}}' for {{audience}}, 20 minutes.",
      "Write testimonial request message to happy client {{name}}.",
      "Turn feature list into benefits-focused landing copy.\n\n{{features}}",
      "Write apology + fix communication for {{incident}} to users.",
      "Newsletter edition about {{topic}} for builder audience. 400 words.",
      "Rewrite thread hook options (5 variants) for: {{topic}}",
      "Documentation page for {{feature}}. Scannable headers, examples.",
      "Press/media one-pager for {{product launch}}.",
      "Write job/SOW scope for contractor doing {{work}}.",
      "Improve slide speaker notes for {{presentation topic}}.",
      "Bio variants: one-liner, 50 words, 150 words for {{platform}}.",
    ],
  },
  {
    title: "Product & UX thinking (46–70)",
    prompts: Array.from({ length: 25 }, (_, i) => {
      const qs = [
        "Critique this user flow for friction: {{describe flow}}",
        "Generate 10 user interview questions for validating {{hypothesis}}.",
        "Jobs-to-be-done analysis for {{product}} and user {{persona}}.",
        "What's the riskiest assumption in {{idea}}? How to test cheaply in 48h?",
        "Feature prioritization: {{list features}}. RICE or similar. Top 3 only.",
        "Onboarding flow for {{app}} — step by step, minimize time-to-value.",
        "Empty states needed for {{feature list}}. Copy suggestions.",
        "Error messages rewrite for {{flows}} — human, actionable.",
        "Accessibility improvements for {{screen}} without full redesign.",
        "Mobile-first rethink of {{page}} — what to cut or reorder?",
        "Activation metric for {{product}} — define and how to improve it.",
        "Churn reasons brainstorm for {{saas product}}. Prevention tactics.",
        "Referral loop design for {{product}}. Keep it simple.",
        "Compare UX of {{our flow}} vs {{competitor}}. Steal 2 ideas.",
        "Wizard vs single page for {{complex form}} — recommend.",
        "Notification strategy — what to push, email, in-app for {{app}}.",
        "Power user vs beginner modes for {{tool}} — worth it?",
        "Search UX for {{library/catalog}} with {{n}} items.",
        "Trust signals missing on {{checkout page}} — list and copy.",
        "Post-purchase experience for {{digital product}} beyond download.",
        "Gamification for {{app}} — yes/no and minimal ethical implementation.",
        "Persona refinement: {{draft persona}} — what's missing?",
        "Story map for {{epic}} release in {{timeframe}}.",
        "Define 'done' for {{feature}} including edge cases.",
        "User story format for {{list}} — INVEST compliant.",
      ];
      return qs[i];
    }),
  },
  {
    title: "Learning & research (71–90)",
    prompts: Array.from({ length: 20 }, (_, i) => {
      const qs = [
        "Explain {{concept}} for a developer new to {{domain}}. Examples > theory.",
        "Compare {{tech A}} vs {{tech B}} for {{use case}}. When to pick each?",
        "Reading list order for learning {{skill}} in 30 days. 1h/day.",
        "Summarize key ideas from {{book/article topic}} — actionable for builders.",
        "What am I missing about {{topic}}? Quiz me with 5 questions.",
        "ELI5 then technical depth for {{concept}}.",
        "Common mistakes when implementing {{pattern}} and how to avoid.",
        "History/context of {{technology}} — why it exists, when not to use.",
        "Cheatsheet outline for {{framework}} I use daily.",
        "Debate: {{controversial take}} — steelman both sides.",
        "Research brief: {{market}} tools landscape 2025. Categories + leaders.",
        "Regulatory/privacy basics for {{feature handling user data}} — overview only.",
        "Math/intuition behind {{algorithm/concept}} for product decisions.",
        "Interview prep: explain {{system design topic}} in 5 minutes.",
        "Translate business requirement to technical requirements: {{paste}}",
        "Glossary of {{domain}} terms for my landing page audience.",
        "Analogy to explain {{product}} to {{non-tech person}}.",
        "What would a senior {{role}} ask about my approach to {{problem}}?",
        "Post-mortem template walkthrough for {{incident type}}.",
        "Learning project idea to practice {{skill}} in one weekend.",
      ];
      return qs[i];
    }),
  },
  {
    title: "Analysis & frameworks (91–110)",
    prompts: Array.from({ length: 20 }, (_, i) => {
      const qs = [
        "SWOT for {{product/business}} — brutally honest.",
        "Porter's five forces applied to {{market}}.",
        "Pre-mortem: imagine {{launch}} failed in 6 months. Why?",
        "Second-order effects of {{decision}}.",
        "ICE score these ideas: {{list}}.",
        "North star metric for {{product}} and 3 supporting metrics.",
        "Cohort analysis questions for {{retention problem}}.",
        "Unit economics sanity check: {{numbers}}.",
        "Build vs buy matrix for {{components}}.",
        "Risk register for {{project}} — top 10 risks + mitigations.",
        "Stakeholder map for {{initiative}} and communication plan.",
        "OKRs for Q{{n}} focusing on {{goal}}.",
        "Decision log entry for {{decision}} — context, options, rationale.",
        "Force field analysis for adopting {{change}}.",
        "Scenario planning: best/base/worst for {{strategy}}.",
        "Value proposition canvas for {{product}} / {{segment}}.",
        "Blue ocean angles for {{crowded market}}.",
        "Moat analysis — what defensibility exists in {{business}}?",
        "Cost breakdown estimate for {{project scope}}.",
        "Timeline realism check: {{plan}} in {{deadline}}.",
      ];
      return qs[i];
    }),
  },
  {
    title: "Creative & brainstorming (111–125)",
    prompts: Array.from({ length: 15 }, (_, i) => {
      const qs = [
        "20 analogies to explain {{product}} memorably.",
        "Naming brainstorm: 30 names for {{description}}. Group by style.",
        "Tagline options (10) for {{brand}} — short, not generic.",
        "Visual metaphor ideas for {{landing page hero}}.",
        "Content series ideas (12 weeks) for {{topic}} on X.",
        "Lead magnet ideas for {{audience}} that I can ship in a weekend.",
        "Partnership/collab ideas with {{type of creator/business}}.",
        "Unexpected distribution channels for {{product}} beyond obvious.",
        "Story angles for launch narrative of {{product}}.",
        "Community building ideas for {{niche}} without a Discord graveyard.",
        "Merch/swag that's actually useful for {{brand}} — 10 ideas.",
        "Conference talk titles that would get accepted on {{topic}}.",
        "Side project ideas adjacent to {{main product}} for SEO/leads.",
        "Reframe {{ boring feature }} as exciting benefit — 5 angles.",
        "What would {{ admired company }} do if launching {{product}}?",
      ];
      return qs[i];
    }),
  },
];

// ─── GPT ───────────────────────────────────────────────
const gptSections = [
  {
    title: "Quick tasks (1–25)",
    prompts: Array.from({ length: 25 }, (_, i) => {
      const tasks = [
        "Summarize in 5 bullets with actionable takeaways:\n\n{{paste}}",
        "Extract action items with owners from:\n\n{{paste meeting notes}}",
        "Rewrite shorter, same meaning, max {{n}} words:\n\n{{paste}}",
        "Convert to table format: {{data description}}\n\n{{paste}}",
        "Generate 10 alternative subject lines for: {{email purpose}}",
        "Pros and cons list for {{decision}} — equal weight both sides.",
        "TL;DR at top + full explanation below for: {{topic}}",
        "Translate to simple English (grade 8 level): {{paste}}",
        "Format as JSON matching schema: {{schema}}\n\n{{paste}}",
        "Remove fluff and redundancy:\n\n{{paste}}",
        "Expand bullet outline into full draft:\n\n{{outline}}",
        "Create checklist for {{process}} — nothing missed.",
        "Sort and group these items logically:\n\n{{list}}",
        "Generate 5 hashtags for {{topic}} (X/LinkedIn appropriate).",
        "Turn Q&A into FAQ page:\n\n{{questions and rough answers}}",
        "Standardize tone across these snippets:\n\n{{paste}}",
        "Create comparison table: {{A}} vs {{B}} vs {{C}}",
        "Weekly review template prompts for indie builder.",
        "Morning planning: given goals {{list}}, prioritize today.",
        "End-of-day reflection questions for shipping {{project}}.",
        "Convert technical notes to client-friendly update:\n\n{{paste}}",
        "Generate synonyms/alternatives for overused word '{{word}}' in:\n\n{{paste}}",
        "Create mnemonic or acronym to remember {{concept}}.",
        "Batch rename pattern for files: {{pattern}} — list results.",
        "Estimate time breakdown for tasks: {{list}}.",
      ];
      return tasks[i];
    }),
  },
  {
    title: "Email & outreach (26–50)",
    prompts: Array.from({ length: 25 }, (_, i) => {
      const templates = [
        "Cold email to {{role}} at {{company type}} about {{offer}}. Under 100 words. Soft CTA.",
        "Follow-up #1 — no reply after 5 days. Add value, not guilt.",
        "Follow-up #2 — final bump. Ultra short.",
        "Intro email connecting {{person A}} and {{person B}} — double opt-in style.",
        "Proposal sent confirmation email with next steps.",
        "Invoice sent — polite, clear due date {{date}}, payment methods.",
        "Thank you after closing deal with {{client}}.",
        "Request testimonial from {{client}} — make it easy (3 prompt questions).",
        "Decline project professionally: {{reason short}}.",
        "Scope change request response for {{client}} — firm boundaries.",
        "Delay notification for {{project}} — honest timeline.",
        "Re-engagement email to past client {{name}}.",
        "Partnership pitch to {{company}} for {{collab idea}}.",
        "Affiliate/collab ask to {{creator}} — mutual benefit angle.",
        "Support response template for {{common issue}} — empathetic, solution-first.",
        "Refund request response policy-aligned for {{situation}}.",
        "Waitlist launch email for {{product}}.",
        "Product update email highlighting {{feature}} only.",
        "Survey request to users — 2 questions max.",
        "Event/workshop invite for {{topic}} to email list.",
        "Guest post pitch to {{publication}} about {{angle}}.",
        "Recruiting outreach to {{candidate type}} for {{role}}.",
        "Investor update email skeleton — metrics {{list}}.",
        "Apology for {{ mistake }} to {{audience}} — no corporate speak.",
        "Break-up email ending freelance relationship professionally.",
      ];
      return templates[i];
    }),
  },
  {
    title: "Content creation (51–80)",
    prompts: Array.from({ length: 30 }, (_, i) => {
      const content = [
        "X thread (8 tweets) about {{topic}} for builders. Hook first.",
        "LinkedIn post about {{lesson learned}} — story format.",
        "Blog intro paragraph that hooks for: {{title}}",
        "Outline H2/H3 structure for article: {{topic}}",
        "5 tweet variants same idea different hooks: {{idea}}",
        "Carousel slide copy (10 slides) for {{topic}}.",
        "YouTube title + description for {{video topic}}.",
        "Newsletter subject lines (10) for edition about {{topic}}.",
        "Comment reply templates for common objections about {{product}}.",
        "Community post for Indie Hackers about {{milestone}}.",
        "Reddit post draft for {{subreddit}} — value first, not spam.",
        "Product Hunt tagline + maker comment draft.",
        "Case study headline options (5) for {{client result}}.",
        "Pull quotes from this text for social:\n\n{{paste}}",
        "Controversial but defensible take on {{topic}} for engagement.",
        "Beginner guide outline: {{topic}} for {{audience}}.",
        "Myth-busting thread: 5 myths about {{topic}}.",
        "Before/after narrative for {{transformation}}.",
        "Tool stack reveal post for {{project type}}.",
        "Year in review outline template for builder.",
        "Hot take response to trending {{topic}} — add nuance.",
        "Interview questions for podcast guest expert in {{domain}}.",
        "Script for 60-second demo video of {{product}}.",
        "Caption for screenshot showing {{feature}}.",
        "Meme text ideas (5) safe for professional account about {{topic}}.",
        "Story arc for launch week content calendar.",
        "Evergreen vs timely content mix for {{niche}} account.",
        "Repurpose blog into thread outline:\n\n{{blog summary}}",
        "SEO meta title + description for page about {{keyword}}.",
        "Call-to-action variants (5) for {{landing page goal}}.",
      ];
      return content[i];
    }),
  },
  {
    title: "Roleplay & feedback (81–100)",
    prompts: Array.from({ length: 20 }, (_, i) => {
      const roles = [
        "Act as skeptical buyer for {{product}}. What objections would stop you buying?",
        "Act as senior dev reviewing my architecture: {{describe}}. Roast kindly.",
        "Act as {{client type}} on discovery call. I'll practice questions.",
        "Act as investor — 3 hard questions about {{startup pitch}}.",
        "Act as UX researcher — critique my prototype flow: {{describe}}.",
        "Act as copyeditor — line edit:\n\n{{paste}}",
        "Act as security auditor — quick pass on {{feature description}}.",
        "Act as pricing consultant for {{offer}} in {{market}}.",
        "Act as busy executive — would you read this email? {{paste}}",
        "Act as support tier-2 — escalate-worthy issues in {{ticket}}.",
        "Act as mentor — what would you tell past-you about {{situation}}?",
        "Act as competitor — how would you attack {{our weakness}}?",
        "Act as legal-minded friend (not lawyer) — flags in {{contract summary}}.",
        "Act as accessibility user with {{disability context}} — test {{flow}}.",
        "Act as hiring manager — feedback on portfolio piece {{describe}}.",
        "Act as churned user — why you left {{product}}.",
        "Act as power user — feature requests you'd expect in {{tool category}}.",
        "Act as journalist — angle for story about {{company milestone}}.",
        "Act as teacher — quiz me on {{topic}} after I explain my understanding.",
        "Act as devil's advocate for decision: {{decision}}.",
      ];
      return roles[i];
    }),
  },
  {
    title: "Data & formatting (101–115)",
    prompts: Array.from({ length: 15 }, (_, i) => {
      const data = [
        "Parse unstructured text into CSV columns: name, email, company\n\n{{paste}}",
        "Clean this dataset description and suggest schema:\n\n{{paste}}",
        "Generate sample data (20 rows) for {{entity}} testing.",
        "Regex to extract {{pattern}} from {{example text}}.",
        "SQL query for {{question}} on tables: {{schema}}.",
        "Explain this chart insight in plain language: {{describe data}}.",
        "Spreadsheet formula for {{task}} in Google Sheets.",
        "Pivot table approach for {{analysis goal}}.",
        "A/B test hypothesis and success metric for {{change}}.",
        "Dashboard KPI definitions for {{saas product}}.",
        "Categorize these items into {{categories}}:\n\n{{list}}",
        "Deduplicate strategy for {{list type}}.",
        "Merge two lists by {{key}} — describe approach.",
        "Anonymize PII in sample text:\n\n{{paste}}",
        "Estimate {{metric}} from assumptions: {{assumptions}}.",
      ];
      return data[i];
    }),
  },
];

// ─── DEBUGGING ───────────────────────────────────────────────
const debugSections = [
  {
    title: "JavaScript & TypeScript (1–25)",
    prompts: Array.from({ length: 25 }, (_, i) => {
      const p = [
        "TypeError: {{message}} at {{location}}\nCode:\n{{paste}}\nFix and explain.",
        "Undefined is not a function — trace call stack:\n{{stack}}",
        "Promise rejection unhandled: {{reason}}. Find missing catch.",
        "Async race — {{symptom}}. Fix with proper await/ordering.",
        "Closure bug — loop variable wrong value. Classic fix.",
        "this binding issue in {{context}}. Modern fix preferred.",
        "JSON.parse fails on {{data source}}. Validate and safe parse.",
        "Date/timezone off by {{hours}}. Fix with {{library or native}}.",
        "Floating point comparison bug: {{example}}.",
        "Deep clone / reference mutation in {{object}}.",
        "Optional chaining needed? Review {{file}} for null access.",
        "Type narrowing issue — TS error: {{error}}.",
        "Generic type constraint error: {{paste types}}.",
        "Module not found / wrong import path after refactor.",
        "Circular dependency causing {{symptom}}.",
        "Event listener memory leak in {{component}}.",
        "Debounce/throttle needed for {{handler}}?",
        "Strict mode double invoke exposing bug: {{describe}}.",
        "Symbol/key collision in {{map/object}}.",
        "BigInt/Number mixup in {{calculation}}.",
        "RegExp catastrophic backtracking on {{input pattern}}.",
        "Prototype pollution risk in {{merge function}}?",
        "Worker/thread message serialization issue.",
        "Dynamic import fails in {{environment}}.",
        "Source map points wrong — debug built code issue.",
      ];
      return p[i];
    }),
  },
  {
    title: "React & Next.js (26–50)",
    prompts: Array.from({ length: 25 }, (_, i) => {
      const p = [
        "Hydration error: Text content does not match. Component: {{name}}.",
        "Too many re-renders — find setState loop in {{component}}.",
        "useEffect running too often — dependency array fix.",
        "Stale closure in useEffect fetching {{data}}.",
        "Key prop warning / list reorder bug in {{list}}.",
        "Context value causing full tree re-render.",
        "Ref null on first render — pattern fix for {{use case}}.",
        "Suspense boundary never resolves for {{component}}.",
        "Server Component importing client-only module.",
        "Client Component async — not allowed. Restructure {{page}}.",
        "next/image wrong sizes/layout shift on {{page}}.",
        "Dynamic route param undefined in {{route}}.",
        "Middleware blocking legitimate request to {{path}}.",
        "cookies() / headers() used wrong in App Router.",
        "fetch cache unexpected — debug cache option for {{request}}.",
        "revalidatePath not updating {{page}}.",
        "Parallel routes modal not closing — intercepting route bug.",
        "Link prefetch causing {{issue}}.",
        "Font flash FOIT/FOUT on {{site}}.",
        "Script third-party blocking render — strategy fix.",
        "React 19 / Next 15 migration error: {{message}}.",
        "Form action vs onSubmit confusion in {{form}}.",
        "useSearchParams suspend boundary missing.",
        "Error boundary not catching {{error type}}.",
        "Portal/modal z-index stacking context issue.",
      ];
      return p[i];
    }),
  },
  {
    title: "Backend & database (51–75)",
    prompts: Array.from({ length: 25 }, (_, i) => {
      const p = [
        "SQL query slow — EXPLAIN mindset for:\n{{query}}",
        "N+1 query in {{endpoint}} — fix with join/batch.",
        "Transaction deadlock on {{operation}}.",
        "Migration failed mid-deploy — recovery steps.",
        "Unique constraint violation — upsert pattern for {{table}}.",
        "Connection pool exhausted under load.",
        "ORM returns wrong relation count — debug {{orm}} query.",
        "SQLite locked — WAL mode and concurrent writes.",
        "Postgres JSONB query not using index.",
        "Null vs empty string mismatch in {{column}}.",
        "Timezone stored wrong in {{timestamp column}}.",
        "Soft delete breaking unique index — pattern fix.",
        "Webhook processed twice — idempotency key design.",
        "API 413 payload too large for {{upload}}.",
        "CORS preflight fails on {{method}} request.",
        "JWT expired/invalid — refresh flow debug.",
        "Session not persisting across deploys.",
        "Rate limit false positives for {{ip/user}}.",
        "Background job stuck in {{queue}}.",
        "File path traversal risk in {{upload handler}}?",
        "Env var type coercion bug (string 'false' is truthy).",
        "Redis/cache stale data after {{update}}.",
        "GraphQL overfetching causing {{performance issue}}.",
        "REST status code wrong for {{error case}}.",
        "Pagination cursor skips/duplicates items.",
      ];
      return p[i];
    }),
  },
  {
    title: "Production & DevOps (76–100)",
    prompts: Array.from({ length: 25 }, (_, i) => {
      const p = [
        "Works locally, 500 on Vercel. Logs: {{paste}}. Environment diff checklist.",
        "Build OOM on CI — reduce memory or split build.",
        "Edge vs Node runtime incompatibility: {{api route}}.",
        "Cold start timeout on {{serverless function}}.",
        "SSL/certificate error on {{domain}}.",
        "DNS propagation / wrong CNAME for {{subdomain}}.",
        "CDN caching stale HTML for {{path}}.",
        "Source maps exposed in production — risk?",
        "Secret leaked in client bundle — find with {{tool/approach}}.",
        "Docker container exits immediately — logs: {{paste}}.",
        "Health check failing but app works — probe fix.",
        "Log noise drowning signal — what to log for {{feature}}.",
        "Alert fatigue — which alerts matter for {{service}}.",
        "Rollback procedure after bad deploy of {{version}}.",
        "Feature flag stuck on for subset of users.",
        "A/B test contamination between variants.",
        "Analytics undercounting — tracking bug on {{event}}.",
        "Sentry error grouped wrong — fingerprint fix.",
        "502 bad gateway from upstream {{service}}.",
        "Timeout between services — retry/backoff config.",
        "Disk full on {{server}} — find large files approach.",
        "Permission denied on deploy user for {{resource}}.",
        "GitHub Action failing step: {{log paste}}.",
        "Preview deployment env vars missing.",
        "Production data leak in preview/staging — isolation check.",
      ];
      return p[i];
    }),
  },
  {
    title: "Systematic debug process (101–120)",
    prompts: Array.from({ length: 20 }, (_, i) => {
      const p = [
        "Bug: {{symptom}}. Help me write reproduction steps.",
        "Binary search which commit introduced {{bug}} — git strategy.",
        "Minimal repro extraction from large codebase for {{issue}}.",
        "Hypothesis list ranked by likelihood for {{intermittent bug}}.",
        "Logging strategy to capture next occurrence of {{rare bug}}.",
        "Divide and conquer — isolate frontend vs backend for {{symptom}}.",
        "Rubber duck template — explain problem structure for {{issue}}.",
        "Compare working vs broken environment diff checklist.",
        "Post-fix regression test description for {{bug}}.",
        "When to stop debugging and rewrite {{module}} instead.",
        "Performance profiling plan before guessing optimizations.",
        "User report vague ('it broke') — questions to ask.",
        "Heisenbug only in production — debug without console.",
        "Bisect dependencies for conflict after npm update.",
        "Capture HAR/network timeline analysis for {{request failure}}.",
        "Memory profiling steps for Node {{service}}.",
        "CPU flame graph interpretation help for {{slow endpoint}}.",
        "Document root cause analysis template fill for {{incident}}.",
        "Prevent recurrence checklist after fixing {{bug class}}.",
        "Debug partner mode — ask me one question at a time about {{issue}}.",
      ];
      return p[i];
    }),
  },
];

// ─── UI GENERATION ───────────────────────────────────────────────
const uiSections = [
  {
    title: "Landing pages (1–25)",
    prompts: Array.from({ length: 25 }, (_, i) => {
      const p = [
        "Hero section for {{product}} — headline, subhead, CTA, social proof. Tailwind. Linear/Vercel aesthetic.",
        "Features grid (3x2) for {{saas}} with icons and short copy.",
        "Pricing table — 3 tiers, highlight middle, monthly toggle.",
        "Testimonials section — 3 cards, avatar, quote, name/role.",
        "FAQ accordion for {{product category}} — 8 items.",
        "Footer with links columns, newsletter, social.",
        "Navbar sticky blur — logo, links, CTA button.",
        "Logo cloud / trusted by section.",
        "How it works — 3 steps with numbers.",
        "Comparison section us vs {{alternative}}.",
        "CTA banner mid-page — strong headline + button.",
        "Stats strip — 4 metrics with labels.",
        "Video/demo embed section with caption.",
        "Mobile menu drawer for marketing site.",
        "Blog preview grid — 3 cards.",
        "Contact section with form + info.",
        "Team section for solo founder + advisors optional.",
        "Timeline/roadmap section for product.",
        "Integration logos grid for {{tool type}}.",
        "Security/trust section — badges copy.",
        "Use case tabs for {{audience segments}}.",
        "Before/after split visual section.",
        "Newsletter signup inline form minimal.",
        "Announcement bar for {{launch promo}}.",
        "404 page friendly with search/link home.",
      ];
      return p[i];
    }),
  },
  {
    title: "Dashboard & app UI (26–55)",
    prompts: Array.from({ length: 30 }, (_, i) => {
      const p = [
        "Dashboard layout — sidebar nav, header, main content area.",
        "Stats cards row — 4 KPIs with trend arrows.",
        "Data table with sort, filter, pagination for {{entity}}.",
        "Empty state for no {{items}} yet — CTA to create.",
        "Settings page tabs: Profile, Billing, Notifications.",
        "User avatar dropdown menu — account, settings, logout.",
        "Command palette (⌘K) stub for {{app}}.",
        "Notification dropdown list with read/unread.",
        "Breadcrumb + page title header pattern.",
        "Sidebar collapsible for mobile.",
        "Chart card — line chart placeholder for {{metric}}.",
        "Activity feed list with timestamps.",
        "File upload dropzone with preview.",
        "Multi-select tag input component.",
        "Date range picker for filters.",
        "Bulk actions toolbar when rows selected.",
        "Inline edit row in table for {{field}}.",
        "Detail drawer for {{record}} view.",
        "Wizard progress stepper UI.",
        "Toast stack position and styling.",
        "Modal confirm destructive action.",
        "Skeleton loaders for {{page}}.",
        "Error state full page with retry.",
        "Permission denied state UI.",
        "Onboarding checklist widget in dashboard.",
        "Search results page layout.",
        "Profile settings form sections.",
        "Billing plan current + upgrade cards.",
        "API keys management table with copy/regenerate.",
        "Dark mode compatible card styles using CSS variables.",
      ];
      return p[i];
    }),
  },
  {
    title: "Forms & inputs (56–80)",
    prompts: Array.from({ length: 25 }, (_, i) => {
      const p = [
        "Login form — email, password, remember, forgot link.",
        "Signup form with validation messages inline.",
        "Checkout form — email, card placeholder, summary sidebar.",
        "Multi-step checkout — cart, details, payment, confirm.",
        "Address form with country/state dependency.",
        "Rich text editor toolbar minimal for {{use case}}.",
        "Password strength indicator component.",
        "OTP 6-digit input boxes.",
        "Slider input for {{range setting}}.",
        "Toggle switch with label and description.",
        "Radio card group for plan selection.",
        "Checkbox list with select all.",
        "Autocomplete search input with dropdown.",
        "Phone input with country code.",
        "Currency input formatting.",
        "Form error summary at top on submit fail.",
        "Disabled state styling consistent across inputs.",
        "Read-only form view mode for {{entity}}.",
        "Inline field help tooltips.",
        "Character counter for textarea {{limit}}.",
        "Drag reorder list UI for {{items}}.",
        "Color picker simple for theme accent.",
        "Image crop upload for avatar.",
        "Signature pad area placeholder.",
        "Accessible form — aria labels audit for {{form}}.",
      ];
      return p[i];
    }),
  },
  {
    title: "Components & patterns (81–110)",
    prompts: Array.from({ length: 30 }, (_, i) => {
      const p = [
        "Button variants — primary, secondary, ghost, destructive.",
        "Badge component for status: active, pending, error.",
        "Card with header, content, footer slots.",
        "Tabs underline style responsive.",
        "Tooltip on icon button.",
        "Popover menu for row actions.",
        "Progress bar determinate/indeterminate.",
        "Avatar group stacked (+N).",
        "Divider with optional label.",
        "Kbd shortcut display component.",
        "Code block with copy button for docs.",
        "Alert banners — info, success, warning, error.",
        "Breadcrumb component.",
        "Pagination numbered + prev/next.",
        "Star rating display/input.",
        "Timeline vertical for activity/history.",
        "Tree view collapsible for {{hierarchy}}.",
        "Kanban column stub (3 columns).",
        "Calendar month view cell grid stub.",
        "Map pin location card stub.",
        "Chat bubble UI me vs them.",
        "Comment thread nested one level.",
        "Reaction picker stub.",
        "Share sheet modal mobile-style.",
        "Cookie consent bar minimal GDPR-friendly.",
        "Theme switch sun/moon icon toggle.",
        "Loading spinner + text combo.",
        "Responsive grid gallery for {{images}}.",
        "Print-friendly stylesheet hints for {{invoice page}}.",
        "shadcn/ui style component using Tailwind only — {{component name}}.",
      ];
      return p[i];
    }),
  },
  {
    title: "Mobile & polish (111–125)",
    prompts: Array.from({ length: 15 }, (_, i) => {
      const p = [
        "Mobile bottom nav for {{app}} — 4 items.",
        "Pull to refresh indicator stub.",
        "Swipeable list item actions.",
        "Safe area padding for iOS notch.",
        "Touch target size audit fixes for {{page}}.",
        "Landscape layout adjustment for {{component}}.",
        "Haptic-worthy button press feedback CSS.",
        "Reduced motion prefers support.",
        "High contrast mode friendly colors.",
        "Focus visible styles keyboard nav.",
        "Micro-interaction hover on cards subtle.",
        "Page transition fade simple.",
        "Sticky mobile CTA bar for {{conversion goal}}.",
        "App store style screenshot frame mockup CSS.",
        "PWA install prompt UI stub.",
      ];
      return p[i];
    }),
  },
];

// ─── PRODUCT BRAINSTORM ───────────────────────────────────────────────
const productSections = [
  {
    title: "Idea generation (1–30)",
    prompts: Array.from({ length: 30 }, (_, i) => {
      const p = [
        "10 micro-SaaS ideas for {{skill}} freelancer. B2B, solo-buildable.",
        "10 products combining {{skill A}} + {{skill B}}.",
        "Pain points on Reddit/HN for {{niche}} — product ideas from threads.",
        "Unbundling {{big platform}} — standalone tool ideas.",
        "AI wrapper ideas that aren't generic — specific workflow for {{role}}.",
        "Marketplace ideas connecting {{supply}} and {{demand}}.",
        "Developer tools for {{framework}} ecosystem gaps.",
        "No-code impossible, code easy — ideas for dev audience.",
        "Products for Indian market specifically — {{category}}.",
        "Recurrent revenue templates for {{audience}}.",
        "White label opportunities for agencies serving {{clients}}.",
        "Info product → SaaS evolution ideas from {{topic}}.",
        "Chrome extension ideas for {{workflow}}.",
        "Slack/Discord bot ideas for {{community type}}.",
        "API-first business ideas sellable to developers.",
        "Vertical SaaS for {{industry}} ignored by horizontal tools.",
        "Compliance/regulation driven product for {{region}}.",
        "Sustainability angle products — not greenwashing, real utility.",
        "Remote work pain products still unsolved in 2025.",
        "Creator economy tools for {{platform}} creators.",
        "Education products for {{skill}} — cohort vs self-serve.",
        "Internal tool you'd sell externally — {{describe internal hack}}.",
        "Physical + digital hybrid product ideas {{category}}.",
        "Subscription box digital equivalent for {{niche}}.",
        "Community-paid access model for {{topic}}.",
        "Affiliate-driven content site → product pivot ideas.",
        "Open source monetization paths for {{project type}}.",
        "Second-order products from AI trend — durable not fad.",
        "Products for students building {{goal}}.",
        "Retirement side-income product ideas for {{expertise}}.",
      ];
      return p[i];
    }),
  },
  {
    title: "Validation (31–55)",
    prompts: Array.from({ length: 25 }, (_, i) => {
      const p = [
        "Validate {{idea}} in 48 hours — step-by-step no-code tests.",
        "5 smoke test landing page angles for {{product}}.",
        "Interview script for problem validation — {{audience}}.",
        "Fake door test design for {{feature}}.",
        "Pre-sale strategy ethical for {{offer}}.",
        "Survey questions to quantify pain for {{problem}}.",
        "Competitor review mining — what users hate about {{tools}}.",
        "Keyword demand signal check approach for {{idea}}.",
        "Minimum audience size needed for {{niche product}}.",
        "Red flags this idea is a vitamin not painkiller: {{idea}}.",
        "Willingness to pay test without building.",
        "Concierge MVP plan for {{service}} manually first.",
        "Landing page copy test variants for value prop.",
        "Channel test — where to find {{audience}} cheapest.",
        "Founder-market fit honest check for {{idea}}.",
        "Technical feasibility spike tasks for {{concept}}.",
        "Legal/regulatory blockers scan for {{product type}}.",
        "Seasonality risk for {{business}}.",
        "Platform risk if built on {{api/platform}}.",
        "Copycat speed — defensibility honest take.",
        "Customer discovery email outreach template for validation.",
        "Metrics that validate demand vs vanity for {{test}}.",
        "When to kill idea — decision criteria after {{tests}}.",
        "Pivot directions if core hypothesis fails for {{idea}}.",
        "Build in public validation post outline for {{idea}}.",
      ];
      return p[i];
    }),
  },
  {
    title: "MVP & scope (56–80)",
    prompts: Array.from({ length: 25 }, (_, i) => {
      const p = [
        "Cut scope to 2-week MVP: {{full vision}}.",
        "Must-have vs nice-to-have for {{product}} launch.",
        "Single-feature MVP that still delivers value — {{domain}}.",
        "Manual ops behind MVP for {{automation idea}}.",
        "Tech stack minimal for solo dev shipping {{product}} in {{time}}.",
        "User stories for MVP only — max 10.",
        "Launch checklist {{product type}} — nothing fancy.",
        "Beta user criteria — who to invite first 20.",
        "Feedback collection method during beta.",
        "MVP pricing: free, paid, or paid from day one for {{product}}.",
        "Onboarding MVP — 3 steps max for {{app}}.",
        "Analytics events minimum viable for {{saas}}.",
        "Support burden estimate for MVP users.",
        "Infrastructure cost estimate at 100 users.",
        "Migration path if MVP stack is 'wrong' later.",
        "Feature flags for gradual rollout plan.",
        "Dogfooding plan — using own product daily for {{type}}.",
        "Demo data strategy for empty first login.",
        "Admin tools needed day one vs later.",
        "Integration priorities for MVP: {{list candidates}}.",
        "Mobile web vs native for MVP — decision.",
        "Accessibility MVP bar — what's non-negotiable.",
        "Security MVP bar for {{data type}}.",
        "Documentation MVP — what docs exist at launch.",
        "Post-MVP v1.1 roadmap based on {{assumed feedback}}.",
      ];
      return p[i];
    }),
  },
  {
    title: "Growth & monetization (81–105)",
    prompts: Array.from({ length: 25 }, (_, i) => {
      const p = [
        "Pricing tiers for {{product}} — good/better/best structure.",
        "Freemium vs free trial vs demo — pick for {{saas}}.",
        "Annual discount strategy and cash flow impact.",
        "Upsell path from {{low tier}} to {{high tier}}.",
        "Launch sequence 7 days for {{product}} on X.",
        "First 100 customers playbook for {{niche}}.",
        "SEO content pillars for {{product}} long-term.",
        "Partnership distribution ideas for {{b2b product}}.",
        "Referral incentive design that doesn't attract freeloaders.",
        "Product Hunt launch day hour-by-hour plan.",
        "Cold outreach angle for {{b2b saas}}.",
        "Community-led growth for {{audience}} without forum fatigue.",
        "Affiliate program structure for {{digital product}}.",
        "Enterprise tier when to add for {{product}}.",
        "Usage-based pricing dimensions for {{api product}}.",
        "Churn reduction tactics for {{stage}} SaaS.",
        "Expansion revenue ideas existing user base.",
        "Bundle strategy with {{complementary products}}.",
        "Geographic pricing PPP approach for {{global product}}.",
        "Lifetime deal — when worth it vs harmful.",
        "Grant/credit programs for startups using {{product}}.",
        "Case study driven sales for {{high touch product}}.",
        "Webinar funnel outline for {{topic product}}.",
        "Retargeting audience segments for {{launch}}.",
        "North star + growth loop sketch for {{product}}.",
      ];
      return p[i];
    }),
  },
  {
    title: "Positioning & naming (106–120)",
    prompts: Array.from({ length: 15 }, (_, i) => {
      const p = [
        "One-liner positioning for {{product}} vs {{competitor}}.",
        "Elevator pitch 30 seconds for {{audience}}.",
        "Category name — create or join existing for {{product}}.",
        "30 name ideas: literal, metaphor, coined for {{description}}.",
        "Domain-friendly name constraints checklist.",
        "Tagline options emphasizing {{key benefit}}.",
        "Anti-positioning — who is NOT our customer.",
        "Brand voice guidelines adjectives for {{founder brand}}.",
        "Visual mood board words for designer brief.",
        "StoryBrand style framework fill for {{product}}.",
        "Comparison page narrative vs {{alternatives list}}.",
        "Mission statement not cringe for {{startup}}.",
        "Vision statement 3-year for {{product}}.",
        "Press kit bullet facts for launch.",
        "Investor one-pager section outline for {{startup}}.",
      ];
      return p[i];
    }),
  },
];

writeFile(
  "Cursor Prompts.md",
  "Copy-paste prompts optimized for Cursor — scaffold features, debug, review, and ship in your codebase.",
  cursorSections
);

writeFile(
  "Claude Prompts.md",
  "Deep thinking, writing, strategy, and analysis prompts for Claude.",
  claudeSections
);

writeFile(
  "GPT Prompts.md",
  "Fast execution prompts for ChatGPT — email, content, formatting, and roleplay.",
  gptSections
);

writeFile(
  "Debugging Prompts.md",
  "Systematic debug prompts for frontend, backend, and production issues.",
  debugSections
);

writeFile(
  "UI Generation Prompts.md",
  "Prompts to generate landing pages, dashboards, forms, and components with Tailwind.",
  uiSections
);

writeFile(
  "Product Brainstorm Prompts.md",
  "Ideas, validation, MVP scope, and growth prompts for indie products.",
  productSections
);

console.log("Done.");
