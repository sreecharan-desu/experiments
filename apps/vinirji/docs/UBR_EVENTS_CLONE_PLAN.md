# Vinisport Events Clone Plan

**Reference:** `ubr-inspiration/UBR_UI_Inspiration_Reference.docx` (generated from `ubr-inspiration/generate_doc.py`)  
**Live reference:** my.universalbadmintonrating.com (UBR player events flow)  
**Product:** Vinisport — same layout and flows, **original wording only** (no UBR copy)  
**Scope:** Through **event registration** (browse → join → check-in → withdraw → view participants → admin create event)  
**Out of scope:** Round matchups, score entry, awards, full UBR player dashboard, notifications, profile editor parity

**Last updated:** 10 Aug 2026

---

## 1. Goal

Deliver a pixel-close clone of UBR’s **logged-in events experience** (screenshots 01–05, 09, 12, 20 in the reference doc) using Vinisport branding and unique copy. All list/detail data must come from the API — no hardcoded events, players, or stats.

---

## 2. Scope boundary

### In scope

| # | Screen (doc) | Route | Core behavior |
|---|--------------|-------|---------------|
| 1 | Upcoming events list | `/badminton_events` | Table, time + region radio filters, register / check-in / withdraw on row |
| 2 | Past events list | `/badminton_events/past` | Same table layout, past time filters, read-only |
| 3 | Check-in / withdraw | (row actions) | Actions on registered upcoming rows; over-capacity count styling |
| 4 | Event detail | `/badminton_events/:id` | Title, registration status, link to participants |
| 5 | Participants (empty) | `/badminton_events/:id/participants` | Back link, empty state |
| 6 | Participants (live) | same | Name + rating, arrived column, green check for checked-in |
| 7 | Add event — format | `/badminton_events/new` | Six format cards, admin only |
| 8 | Add event — form | same step 2 | Clone from recent, all fields from API / user input |
| 9 | Sign-in redirect | `/signin` → events | Success banner after login |

### Out of scope (later phases)

- Round matchups, court cards, standings (screenshot 19)
- Results, awards, batch score grid (screenshot 21)
- Record Score — singles/doubles (screenshots 07–08)
- Rating calculation modal (screenshot 22)
- Full UBR dashboard: ratings chart, my events tab, recent games, adjustments (02, 11, 15–17)
- Notifications bell / admin messages (screenshot 13)
- Full edit-profile parity (screenshot 14)

---

## 3. UBR visual spec (layout only — not copy)

Use these patterns from the reference doc; replace all labels with Vinisport copy from `frontend/src/components/vinisport/copy.js`.

| Element | UBR pattern | Vinisport implementation |
|---------|-------------|---------------------------|
| Top nav | Dark bar `#1a1a1a`, uppercase links | `AppShell` — brand left, nav center-right |
| Nav items | Dashboard, Record a Score, **Events**, Players, Learn More | Home, Log match (stub), **Tournaments**, Members (stub), Help (stub) |
| User line | Welcome + player ID + bell | `Welcome, {name} · Player #{id}` + bell placeholder |
| Sub-nav | Add New Event ▾, Events, Past Events | Schedule Event, Upcoming Events, Past Events |
| Page title | Georgia serif, large | `.vs-title` — serif, black |
| Body | White background, Arial | White content area (not slate cards on events pages) |
| Filters | Inline **radio** buttons (time row, region row) | `EventsFilters` — radio chips, not card panels |
| Events list | **HTML table** with gray header | `EventsTable` — 7 columns upcoming, 6 past |
| Links | Blue `#2563eb`, underline on hover | `.vs-link` |
| Join button | Blue compact | `.vs-btn-join` |
| Check-in button | Gray | `.vs-btn-arrival` |
| Withdraw button | Red | `.vs-btn-cancel` |
| Over-capacity | Red bold on `joined / max` | `.vs-over-capacity` |
| Success banner | Green bar after sign-in | `.vs-success-banner` |
| Empty / error | N/A in UBR | Vinisport: `DataUnavailable` / `EmptyState` cards |

### Table columns (upcoming)

| Date | Event | Venue | Host club | Courts | Registered | Actions |

### Table columns (past)

Same minus **Actions**.

### Participants table

| Name (with rating) | Arrived? |

---

## 4. Vinisport copy map (no UBR wording)

| UBR-style concept | Vinisport copy (in `copy.js`) |
|-------------------|----------------------------------|
| UBR | VINISPORT |
| Signed in successfully | Welcome back — you are signed in. |
| Events | Tournament schedule / Upcoming Events |
| Past Events | Past Events |
| Add New Event | Schedule Event |
| SIGN UP | Join event |
| CHECK IN | Confirm arrival |
| WITHDRAW | Cancel registration |
| UBR {id} | Player #{id} |
| Please sign up with organizer directly.. | Reach out to the host club to join this session. |
| Who's Signed Up / Checked In? | Registered players |
| In? | Arrived? |
| Registrations Below: | Registration status |
| Event Participants | View registered players |

Extend `copy.js` as new UI strings are added; never paste UBR strings into components.

---

## 5. Current state (as of this plan)

### Already built — backend

| Capability | Endpoint / module | Status |
|------------|-------------------|--------|
| List upcoming/past + filters | `GET /api/events` | Done |
| Event detail | `GET /api/events/:id` | Done |
| Participants (all signed-in users) | `GET /api/events/:id/participants` | Done |
| Register / withdraw / check-in | `POST /api/events/:id/{register,withdraw,check-in}` | Done |
| Admin create league/event | `POST /api/auth/leagues` | Done |
| Clone prefill | `GET /api/events/recent?format=` | Done |
| UI metadata (formats, regions, filters) | `GET /api/events/meta` | Done |
| Dashboard summary | `GET /api/dashboard/summary` | Done |
| League model | `joinedUsers.rating`, `checkedIn`, `playerId` | Done |

### Already built — frontend

| Page | Route | Status |
|------|-------|--------|
| BadmintonEvents | `/badminton_events` | Functional — **wrong layout** (cards not table) |
| PastEvents | `/badminton_events/past` | Functional — **wrong layout** |
| EventDetail | `/badminton_events/:id` | Functional — **too much chrome** vs UBR |
| EventParticipants | `.../participants` | Functional — **missing rating column** |
| CreateEvent | `/badminton_events/new` | Functional — needs UBR grid styling |
| AppShell | shared | Functional — **simplified nav** vs UBR |
| Sign-in → events | `/signin` | Done |

### Main gaps

1. **Layout:** Card list (`EventsList`) instead of UBR table.  
2. **Chrome:** Slate/modern dashboard styling instead of white + serif + table.  
3. **Nav:** Missing UBR top-nav structure and bell.  
4. **Filters:** Chip panel instead of inline radio rows.  
5. **Participants:** Rating not shown next to name.  
6. **Event detail:** Info grid/badges instead of minimal UBR page.  
7. **Check-in window:** UBR shows message 30 min before; backend allows anytime (optional enforce).  
8. **Screenshots:** `ubr-inspiration/screenshots/` not in repo — regenerate for QA.

---

## 6. Architecture

```
frontend/src/
  components/vinisport/
    AppShell.jsx          # UBR chrome (nav + sub-nav)
    EventsTable.jsx       # NEW — replace EventsList for events routes
    EventsFilters.jsx     # Radio filters (restyle)
    EventInfoGrid.jsx     # Optional — simplify or remove from detail
    DataState.jsx         # Loading / empty / unavailable
    copy.js               # All user-facing strings
    constants.js          # formatEventDateTime, displayValue only
  hooks/
    useEventMeta.js       # GET /api/events/meta
  pages/
    BadmintonEvents.jsx
    PastEvents.jsx
    EventDetail.jsx
    EventParticipants.jsx
    CreateEvent.jsx

backend/
  routes/events.js        # Events CRUD + registration actions
  routes/auth.js          # Leagues create, users, me
  routes/dashboard.js     # Dashboard summary
  utils/leagueMapper.js   # mapEventSummary, displayTitle
  constants/eventFormats.js
  constants/regions.js
  constants/timeFilters.js
```

**Data rule:** Components fetch from API only. Use `displayValue()` / `DataUnavailable` when fields are null. No seed data rendered in UI.

---

## 7. Build phases

### Phase 0 — Visual baseline (prep)

**Deliverables**

- [ ] Regenerate or restore screenshots in `ubr-inspiration/screenshots/` (run `generate_doc.py` against live UBR or use archived PNGs).
- [ ] Side-by-side checklist: one row per screenshot 01, 03, 04, 05, 09, 12, 20.
- [ ] Freeze `copy.js` strings for all in-scope screens.
- [ ] Decide open questions (section 8).

**Estimate:** 2–3 hours

---

### Phase 1 — App shell parity

**Goal:** Top nav + sub-nav match UBR structure; white content column.

**Tasks**

- [ ] Rebuild `AppShell.jsx`:
  - Dark nav with 5 items (2 stubs OK).
  - User welcome line + bell icon (non-functional).
  - Sub-nav: Schedule Event (admin), Upcoming, Past.
- [ ] Update `index.css` tokens to UBR palette (dark nav, white body, serif title, blue links).
- [ ] Remove slate card wrapper from events route main content.

**Files:** `AppShell.jsx`, `index.css`

**Acceptance:** Nav matches doc layout; events pages sit on white background.

**Estimate:** 3–4 hours

---

### Phase 2 — Events table (upcoming + past)

**Goal:** Replace card list with UBR-style table.

**Tasks**

- [ ] Create `EventsTable.jsx` (or restore table component):
  - Columns per spec above.
  - Loading row / empty state via `DataState`.
  - `formatEventDateTime` from API date field.
- [ ] Restyle `EventsFilters.jsx` as inline radio rows (time + region).
- [ ] Wire `BadmintonEvents.jsx` and `PastEvents.jsx` to table.
- [ ] Past mode: hide Actions column.
- [ ] Red styling when `joinedCount > maxParticipants`.

**Files:** `EventsTable.jsx`, `EventsFilters.jsx`, `BadmintonEvents.jsx`, `PastEvents.jsx`  
**Delete or deprecate:** `EventsList.jsx` once migrated.

**Acceptance:** Screenshot 01/03 parity (structure, not UBR text).

**Estimate:** 4–5 hours

---

### Phase 3 — Registration row actions

**Goal:** Join, confirm arrival, cancel registration behave like UBR on the table row.

**Tasks**

- [ ] **Not joined + registration open:** show host message + Join button.
- [ ] **Joined:** Confirm arrival (disabled if already arrived) + Cancel registration (if registration open).
- [ ] **Registration closed:** hide join/withdraw; show closed message.
- [ ] Optimistic UI / disable button while `actionId` pending.
- [ ] Optional: backend check-in window — reject check-in earlier than 30 min before `eventDateTime`; show message on detail page.

**Files:** `EventsTable.jsx`, `backend/routes/events.js` (if window enforced), `copy.js`

**Acceptance:** Screenshot 12 parity for registered and over-capacity rows.

**Estimate:** 2–3 hours

---

### Phase 4 — Event detail + participants

**Goal:** Minimal detail page; participants table with ratings.

**Tasks**

- [ ] **EventDetail.jsx** — simplify to UBR layout:
  - Serif title (`displayTitle` or `leagueName` + formatted date).
  - Link: View registered players.
  - Single registration status paragraph (open vs closed).
  - Remove heavy info grid/badges unless needed for missing data.
- [ ] **EventParticipants.jsx**:
  - Back link to event.
  - Table: Name (show rating in parentheses), Arrived? column.
  - Green check + “Yes” for checked-in players.
  - Empty state when `participants.length === 0`.
- [ ] Ensure API returns `rating` on each participant (already mapped).

**Files:** `EventDetail.jsx`, `EventParticipants.jsx`, `copy.js`

**Acceptance:** Screenshots 04, 05, 20 parity.

**Estimate:** 3–4 hours

---

### Phase 5 — Admin create event

**Goal:** Format picker + form match UBR screenshot 09.

**Tasks**

- [ ] Step 1: 6 cards from `GET /api/events/meta` → `eventFormats`.
- [ ] Step 2: Form fields; clone checkbox calls `GET /api/events/recent?format=`.
- [ ] No hardcoded `organizerClub`, region, courts, or dates.
- [ ] Submit → `POST /api/auth/leagues` → redirect to `/badminton_events`.
- [ ] Card grid styling: bordered, hover highlight, simple typography.

**Files:** `CreateEvent.jsx`, `copy.js`

**Acceptance:** Admin can create event; form empty until clone or manual entry.

**Estimate:** 2–3 hours

---

### Phase 6 — Dashboard events embed

**Goal:** Dashboard “Events” sidebar uses the **same** table UI as `/badminton_events` (no second design).

**Tasks**

- [ ] Refactor `DashboardEventsSection.jsx` to reuse `EventsTable` + `EventsFilters` + `AppShell` patterns (or navigate to full page only).
- [ ] Remove duplicate card-based embed.

**Files:** `DashboardEventsSection.jsx`, `Dashboard.jsx`

**Estimate:** 2 hours

---

### Phase 7 — QA & sign-off

**Manual test matrix**

| # | Scenario | Expected |
|---|----------|----------|
| 1 | Guest hits `/badminton_events` | Redirect to sign-in |
| 2 | Sign in | Lands on events + welcome banner |
| 3 | Filter this week + Seattle | API filter; empty card if none |
| 4 | Join open event | Row updates to joined state |
| 5 | Confirm arrival | Arrived state; participants shows Yes |
| 6 | Cancel registration | Row returns to not joined |
| 7 | Past event | Table without actions; detail + participants work |
| 8 | Non-admin | No Schedule Event in sub-nav |
| 9 | Admin create | Format → form → event in list |
| 10 | All copy | No UBR strings in UI |
| 11 | Network error | Data unavailable card, no fake data |

**Estimate:** 2–3 hours

---

## 8. Open decisions (confirm before Phase 1)

| # | Question | Options | Recommendation |
|---|----------|---------|----------------|
| 1 | Participants visibility | A) Anyone signed in (current) B) Only joined + admin (UBR) | **A** — per prior product request |
| 2 | Display title format | A) `Venue · Name · Date` B) UBR duplicate venue style | **A** — cleaner, still unique |
| 3 | Nav stubs | A) Show disabled B) Hide | **A** — closer visual clone |
| 4 | Check-in window | A) Message only B) Enforce 30 min on API | **B** — matches UBR behavior |

---

## 9. Effort summary

| Phase | Hours |
|-------|-------|
| 0 Visual baseline | 2–3 |
| 1 App shell | 3–4 |
| 2 Events table | 4–5 |
| 3 Registration actions | 2–3 |
| 4 Detail + participants | 3–4 |
| 5 Create event | 2–3 |
| 6 Dashboard embed | 2 |
| 7 QA | 2–3 |
| **Total** | **20–27** |

---

## 10. Success criteria

1. A UBR user recognizes the events flow immediately (table, filters, nav, sub-nav, actions).  
2. No UBR trademarked copy appears in the UI.  
3. Every row and field is loaded from MongoDB via existing APIs.  
4. Empty and error states use placeholders / “Data not available” — never fake teams or stats.  
5. Scope stops at registration; no score or round UI shipped in this phase.

---

## 11. References

- Doc generator: `ubr-inspiration/generate_doc.py`
- App entry: `frontend/src/App.jsx`
- Events API: `backend/routes/events.js`
- Copy source of truth: `frontend/src/components/vinisport/copy.js`
- Seed for local testing: `backend/scripts/seed-ubr-demo.js` (data only — not UI)
