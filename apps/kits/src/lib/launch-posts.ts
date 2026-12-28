import { SITE_URL } from "./constants";

export const LAUNCH_SHARE = {
  productUrl: `${SITE_URL}/builder-os-v1`,
  checkoutUrl: `${SITE_URL}/checkout?product=builder-os-v1`,
  tweetUrl: `${SITE_URL}/builder-os-v1?utm_source=x&utm_medium=social&utm_campaign=launch`,
} as const;

export const launchPosts = [
  {
    id: "launch-thread-hook",
    channel: "X",
    label: "Launch thread — hook",
    text: `I spent months freelancing, shipping side projects, and posting on X without real systems.

So I packaged everything into Builder OS v1:

→ Freelance OS (outreach → invoice)
→ Product OS (PRD → launch)
→ X Growth OS (threads, hooks, calendar)
→ AI OS (Cursor + Claude prompts)

Launch week: $5 (normally $9)
Private library — not a zip dump.

${LAUNCH_SHARE.tweetUrl}`,
  },
  {
    id: "launch-single-tweet",
    channel: "X",
    label: "Single tweet — direct",
    text: `Builder OS v1 is live.

725+ AI prompts for freelancers & indie hackers who actually ship.

$5 launch price · first 50 only → ${LAUNCH_SHARE.checkoutUrl}`,
  },
  {
    id: "launch-build-in-public",
    channel: "X",
    label: "Build in public angle",
    text: `Shipping my first digital product today.

Builder OS — the systems I use to freelance, ship products, grow on X, and code with AI.

Not theory. Copy-paste templates in a private library.

$5 for launch week: ${LAUNCH_SHARE.checkoutUrl}`,
  },
  {
    id: "launch-linkedin",
    channel: "LinkedIn",
    label: "LinkedIn post",
    text: `I just launched Builder OS v1 — a digital kit for builders, freelancers, and indie hackers.

What's inside:
• Freelance OS — outreach, proposals, contracts, invoices
• Product OS — PRD, MVP checklist, launch framework
• X Growth OS — threads, hooks, content calendar
• AI OS — Cursor & Claude prompts for shipping faster

It's a private web library (not a zip file). Browse, copy, use.

Launch week pricing: $5 instead of $9 for the first 50 buyers.

Link in comments 👇`,
  },
  {
    id: "launch-dm",
    channel: "DM",
    label: "DM / personal outreach",
    text: `Hey — I just launched Builder OS, a kit with freelance + product + X growth + AI templates I've been using myself.

Launch week it's $5 (usually $9). Thought it might be useful for [specific thing they're working on].

${LAUNCH_SHARE.productUrl}

No pressure — happy to send a preview of what's inside if you want.`,
  },
  {
    id: "launch-reddit",
    channel: "Reddit / communities",
    label: "Indie hacker communities",
    text: `Title: [Launch] Builder OS v1 — freelance, product, X growth & AI templates ($5 launch week)

I packaged the systems I actually use into a private web library:

- Cold outreach + proposals + contracts (Freelance OS)
- PRD, MVP checklist, launch playbook (Product OS)  
- Thread templates, hooks, content calendar (X Growth OS)
- Cursor/Claude prompts (AI OS)

$5 for first 50 buyers (then $9). One-time purchase, lifetime library access.

${LAUNCH_SHARE.productUrl}

Happy to answer questions about what's inside.`,
  },
] as const;

export const launchChecklist = [
  "Post the launch thread on X (pin it)",
  "Reply to your own thread with checkout link + what's inside screenshot",
  "DM 10 people who'd actually use this (freelancers, students, indie hackers)",
  "Share in 2 communities you already participate in (not spam — add context)",
  "Post on LinkedIn with the product link in first comment",
  "Update X bio link to kits.sreecharandesu.in",
  "End of day: quote-tweet with 'X spots left' urgency",
] as const;
