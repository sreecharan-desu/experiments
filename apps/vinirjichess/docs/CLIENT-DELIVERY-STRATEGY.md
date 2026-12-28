# Client delivery strategy (internal) — through 10 Sep

**Contract end:** 10 Sep  
**Full local review target:** ~5 Sep  
**Today:** 14 Aug  

**Principle:** Ship real progress in phases. Never invent fake blockers. Never show unfinished-looking UI on purpose after a feature is ready — instead, **gate demos by milestone** and keep `main` as the full product while you only **demo the next agreed slice**.

---

## Branch usage (your machine)

| Branch | Purpose | Show client? |
|--------|---------|--------------|
| `initial-client` | Baseline / “where we started” | Only as a 30s “before” clip if they ask for progress vs start |
| `main` | Full product (teams, tournaments, live play, etc.) | Demo **only the milestone slice** for that call |

Rule: always develop and demo from `main`. Use `initial-client` only for contrast, never as the working build for a client call.

---

## What “straightforward” means here

Say truthfully:

- Work is underway against the report scope.
- You stabilize local DB / env so demos are reliable (this was real — DynamoDB Local / `npm run up`).
- You present **reviewable slices** on a calendar, then freeze feedback ~5 Sep, then hand over 10 Sep.

Do **not** say:

- “Still building X” if X is fully done and you just don’t want to show it yet → say instead: “X is scheduled for the [date] review; this call is Y.”
- Endless “DB issue” with no date → convert it into a **fixed next meeting**.

---

## Timeline (keep this)

| When | External story | What you actually show (from `main`) | Your load |
|------|----------------|--------------------------------------|-----------|
| **14–16 Aug** | Env fixed; next sync booked | Optional: short written update only (no live demo) | Low |
| **~20–22 Aug** | Milestone A review | Auth + profile + computer play + polish vs baseline | Medium (1 call) |
| **~28–30 Aug** | Milestone B review | **Teams** create/join/invite + coach view | Medium |
| **~3–5 Sep** | Milestone C / full local review | **Tournaments inside teams** + live play + coach watch | Higher (main demo) |
| **5–7 Sep** | Feedback window | Capture change requests; classify must/should/later | Low–med |
| **8–10 Sep** | Final polish + delivery | Only agreed must-fixes; handover notes | Controlled |

If they push for earlier: move Milestone B earlier, **not** the full tournament+live stack before 3 Sep.

---

## Milestone demo scripts (what to open / hide)

### Milestone A (~20–22 Aug) — “Foundation solid”

**Show**

1. Login (email + Google if stable)
2. Profile setup once, then returns correctly
3. Play vs computer + rating feel
4. Nav / UI polish vs old zip look

**Do not open**

- Teams pages (or say “next review”)
- Tournament create
- Live multiplayer

**Line:** “This closes the auth/profile/play foundation from the report. Teams + tournaments are next on [date].”

### Milestone B (~28–30 Aug) — “Teams as requested”

**Show**

1. Coach creates team
2. Invite link / join code
3. Members list
4. Two players join same team

**Do not open** (or only mention)

- Full Swiss tournament run
- Live game room (unless they insist — then 2-min teaser only)

**Line:** “Team creation and joining is ready for review. Tournament-inside-team is scheduled for the early-September full review ([date]).”

### Milestone C (~3–5 Sep) — “Full local as agreed”

**Show end-to-end**

1. Team → create tournament → join → rounds/pairings as implemented
2. Live: two players + coach watch
3. Puzzles/learn if in report and ready
4. Lightsail / deploy status if already checked (policy OK — don’t overpromise live prod)

**Line:** “This is the full local build against the Sep 10 scope. Please list changes by [7 Sep]. After freeze we only do must-fix for handover.”

---

## Client communication cadence

**Weekly (Fridays preferred)** — 4–6 lines max:

1. What landed this week (1–2 bullets)
2. What’s next (1 bullet + date)
3. Blockers (only real ones, with ETA)
4. Ask: confirm next call slot

No walls of text. No screenshots of half-broken screens.

---

## Message templates

### Today (14 Aug) — replace endless “DB issue”

```
Hi — quick update.

Local DB/env for demos is sorted on my side. I don’t want to waste your time on a flaky session, so I’d rather lock a short review call.

Proposal:
• ~20–22 Aug — Auth / profile / play polish (foundation)
• ~28–30 Aug — Teams (create, join, invite) — the piece you called out
• ~3–5 Sep — Full local review: tournaments inside teams + live play
• 5–7 Sep — your feedback list
• 10 Sep — delivery per agreement

If 20–22 Aug works, send a 30–45 min slot and I’ll share a short agenda before the call.
```

### After Milestone A

```
Thanks for the call. Captured: [bullets].

Next up: Teams (create / join / invite) on [date]. I’ll stick to that scope so we can review cleanly, then tournaments+live in the early-Sep full review.
```

### Soft pushback if they ask for everything now

```
Happy to go deeper earlier if useful — we can pull the Teams review forward.

For tournaments + live I’d still keep the early-Sep slot so we review a stable end-to-end flow once, then freeze feedback before the 10 Sep handover. That keeps change control clean for both of us.
```

### Scope creep after 5 Sep

```
Noted. For 10 Sep handover I’ll treat that as:
• Must — if it’s a bug or blocks the agreed report flow
• Should — if time remains after musts
• Later — post-handover / next phase

I’ll confirm which bucket before changing the build.
```

---

## Keeping him engaged (without over-delivering early)

1. **Fixed calendar** — dates beat “soon.”
2. **Named milestones** that match his words (“teams”, “tournament in team”).
3. **Ask him for something small each call** (test accounts, sample team names, preferred time controls) so he stays involved.
4. **Written notes after every call** — makes you look organized and creates a paper trail.
5. **One teaser max** if anxious (e.g. “teams screen exists — full flow next call”) — never a half-broken tournament.

---

## Risks

| Risk | Mitigation |
|------|------------|
| He demands full demo now | Offer Teams early; keep full E2E on 3–5 Sep |
| DB story wears thin | Already convert to scheduled reviews (today’s message) |
| You show too much early → endless tweaks | Always end with “feedback freeze date” |
| You show too little → trust drop | Hit every milestone date with a real slice from `main` |
| Payment / leaving | Calendar + visible milestones + short updates; delivery date never slips past 10 Sep without his ask |

---

## Your personal ops (low load)

- Work only on **must-bugs** and **demo reliability** until each call.
- Night before a call: `git checkout main` → `npm run up` → run that milestone script once.
- After 5 Sep: change log only; no new features unless “must.”
- Keep `initial-client` untouched as baseline.

---

## Success = 10 Sep

Client saw three clear progress reviews, gave feedback once on a full build (~5 Sep), and receives a stable handover on 10 Sep — without you living in daily fire drills.
