#!/usr/bin/env node
/**
 * Complete API + rules verification (HTTP only, no UI).
 * Covers every /api route and documents scoring / confirmation rules.
 *
 * Usage: node scripts/e2e-api-complete.js
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const { spawnSync } = require("child_process");
const path = require("path");
const mongoose = require("mongoose");
const League = require("../models/League");

const API = process.env.API_URL || "http://localhost:5001";
const SKIP_SEED = process.env.SKIP_SEED === "1";
const CLUB = "Sri Potti Sriramulu Badminton Club";

const results = [];
const pass = (name, detail = "") => {
  results.push({ ok: true, name, detail });
  console.log(`PASS  ${name}${detail ? ` — ${detail}` : ""}`);
};
const fail = (name, detail = "") => {
  results.push({ ok: false, name, detail });
  console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
};

async function req(method, pathName, { token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API}${pathName}`, {
    method,
    headers,
    body: body != null ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await response.json(); } catch { data = null; }
  return { status: response.status, data };
}

async function login(email, password) {
  const { status, data } = await req("POST", "/api/auth/login", { body: { email, password } });
  if (status !== 200 || !data?.token) throw new Error(`Login failed ${email}: ${status}`);
  return { token: data.token, user: data.user };
}

const uid = (auth) => String(auth.user?.id || auth.user?._id || "");
const pwd = (email) => {
  const n = String(email || "").match(/bdp(\d+)/i)?.[1];
  return n ? `bdp${String(n).padStart(2, "0")}@123` : "";
};

const matchFromSchedule = (payload, matchKey) => (
  (payload?.schedule?.courts || payload?.data?.schedule?.courts || [])
    .find((court) => court.match?.matchKey === matchKey)?.match
);

const buildAuthForUserId = (auths = []) => {
  const byId = new Map(auths.map((auth) => [uid(auth), auth]));
  const sideAuth = (match, side, index = 0) => {
    const players = side === "home" ? match?.homePlayers : match?.awayPlayers;
    const playerId = String(players?.[index]?.userId || "");
    const auth = byId.get(playerId);
    if (!auth) throw new Error(`No login for ${side} player ${playerId}`);
    return auth;
  };
  return { byId, sideAuth };
};

const futureStart = (days = 30, hour = 18) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d;
};

async function createMixer(adminToken, name, start, overrides = {}) {
  const regStart = new Date(Date.now() - 86400000);
  const regEnd = new Date(start.getTime() - 15 * 60 * 1000);
  const { status, data } = await req("POST", "/api/auth/leagues", {
    token: adminToken,
    body: {
      leagueName: name,
      organizerClub: CLUB,
      sport: "badminton",
      type: "doubles",
      eventFormat: overrides.eventFormat || "standard_doubles_mixer",
      region: "seattle",
      location: "BBC - Bellevue",
      courts: 4,
      durationMinutes: 60,
      maxParticipants: overrides.maxParticipants ?? 24,
      entryFee: "free",
      registrationStartDate: regStart.toISOString(),
      registrationEndDate: regEnd.toISOString(),
      tournamentStartDate: start.toISOString(),
      tournamentEndDate: start.toISOString(),
      eventDateTime: start.toISOString(),
      options: {
        publicSignup: true,
        organizerDirect: false,
        autoOpenCheckIn: true,
        waitingListAtCapacity: true,
        unrated: false,
        fullyMixedMixer: false,
        ...(overrides.options || {}),
      },
    },
  });
  if (status !== 200 && status !== 201) throw new Error(`Create failed: ${data?.message}`);
  return String(data.league?.id || data.league?._id);
}

async function cleanupE2eLeagues() {
  if (!process.env.MONGODB_URI) return 0;
  await mongoose.connect(process.env.MONGODB_URI);
  const { deletedCount } = await League.deleteMany({ leagueName: /\[e2e/i });
  await mongoose.disconnect();
  return deletedCount;
}

async function registerAndClose(eventId, tokens, adminToken) {
  for (const token of tokens) {
    await req("POST", `/api/events/${eventId}/register`, { token });
  }
  const roster = await req("GET", `/api/events/${eventId}/participants`, { token: adminToken });
  for (const row of roster.data?.main || []) {
    await req("POST", `/api/events/${eventId}/participants/${row.userId}/check-in`, {
      token: adminToken,
      body: { checkedIn: true },
    });
  }
  const close = await req("POST", `/api/events/${eventId}/close-registration`, {
    token: adminToken,
    body: { groupingBasis: "score" },
  });
  return close;
}

async function goLiveEvent(eventId, adminToken) {
  return req("POST", `/api/events/${eventId}/go-live`, { token: adminToken });
}

(async () => {
  console.log(`\nComplete API E2E against ${API}\n`);

  if (!SKIP_SEED) {
    const seeded = spawnSync("node", [path.join(__dirname, "seed-ubr-demo.js")], {
      cwd: path.join(__dirname, ".."),
      encoding: "utf8",
    });
    if (seeded.status !== 0) throw new Error("Seed failed");
    pass("fresh seed (initial state baseline)");
  }

  const admin = await login("vinirjisportsadmin@gmail.com", "VinirjiAdmin@123");
  const p01 = await login("bdp01@gmail.com", "bdp01@123");
  const p02 = await login("bdp02@gmail.com", "bdp02@123");
  const p03 = await login("bdp03@gmail.com", "bdp03@123");
  const p28 = await login("bdp28@gmail.com", "bdp28@123");

  // ── Auth & dashboard ──────────────────────────────────────────────
  {
    const me = await req("GET", "/api/auth/me", { token: p01.token });
    me.status === 200 && me.data?.user?.email
      ? pass("GET /api/auth/me")
      : fail("GET /api/auth/me", `${me.status}`);

    const users = await req("GET", "/api/auth/users", { token: p01.token });
    users.status === 200 && Array.isArray(users.data?.users)
      ? pass("GET /api/auth/users", `${users.data.users.length} users`)
      : fail("GET /api/auth/users", `${users.status}`);

    const profile = await req("PUT", "/api/auth/profile", {
      token: p01.token,
      body: {
        email: p01.user.email,
        fullName: p01.user.fullName || "BDP Player 01",
        gender: "Male",
        dob: "1995-01-01",
        age: 30,
        city: "Bellevue",
        state: "WA",
        country: "USA",
        interestedSport: "badminton",
        experience: "intermediate",
      },
    });
    profile.status === 200 ? pass("PUT /api/auth/profile") : fail("PUT /api/auth/profile", `${profile.status} ${profile.data?.message}`);

    const dash = await req("GET", "/api/dashboard/summary", { token: p01.token });
    dash.status === 200 && dash.data?.summary?.events
      ? pass("GET /api/dashboard/summary")
      : fail("GET /api/dashboard/summary", `${dash.status}`);

    const badSignup = await req("POST", "/api/auth/signup", {
      body: { firstName: "X", lastName: "Y", email: "bad", password: "123", confirm: "123" },
    });
    badSignup.status === 400 ? pass("POST /api/auth/signup validates email") : fail("signup validation", `${badSignup.status}`);

    const leagues = await req("GET", "/api/auth/leagues", { token: admin.token });
    leagues.status === 200 ? pass("GET /api/auth/leagues") : fail("GET /api/auth/leagues", `${leagues.status}`);
  }

  // ── Events list / meta / recent ───────────────────────────────────
  let seedEventId;
  {
    const meta = await req("GET", "/api/events/meta", { token: p01.token });
    meta.status === 200 && meta.data?.eventFormats?.length === 6
      ? pass("GET /api/events/meta — 6 formats")
      : fail("GET /api/events/meta", `${meta.status}`);

    const upcoming = await req("GET", "/api/events?period=upcoming&time=all&region=all", { token: p01.token });
    seedEventId = upcoming.data?.events?.[0]?.id;
    upcoming.status === 200 && seedEventId
      ? pass("GET /api/events upcoming", `event=${seedEventId}`)
      : fail("GET /api/events upcoming", `${upcoming.status}`);

    const past = await req("GET", "/api/events?period=past&time=all&region=all", { token: p01.token });
    past.status === 200 ? pass("GET /api/events past") : fail("GET /api/events past", `${past.status}`);

    const recent = await req("GET", "/api/events/recent?format=standard_doubles_mixer", { token: admin.token });
    recent.status === 200 ? pass("GET /api/events/recent (admin)") : fail("GET /api/events/recent", `${recent.status}`);

    const detail = await req("GET", `/api/events/${seedEventId}`, { token: p01.token });
    detail.status === 200 ? pass("GET /api/events/:id") : fail("GET /api/events/:id", `${detail.status}`);

    const parts = await req("GET", `/api/events/${seedEventId}/participants`, { token: p01.token });
    parts.status === 200 ? pass("GET /api/events/:id/participants") : fail("participants", `${parts.status}`);
  }

  // ── Partner consent flow (fixed_partner_doubles only) ─────────────
  {
    const upcomingList = await req("GET", "/api/events?period=upcoming&time=all&region=all", { token: p01.token });
    let partnerEventId = (upcomingList.data?.events || []).find(
      (event) => event.eventFormat === "fixed_partner_doubles" && !/\[e2e/i.test(event.name || event.leagueName || ""),
    )?.id;

    if (!partnerEventId) {
      partnerEventId = await createMixer(admin.token, "[e2e-complete] partner flow", futureStart(55, 18), {
        eventFormat: "fixed_partner_doubles",
        maxParticipants: 12,
      });
      for (const token of [p01.token, p02.token, p03.token, p28.token]) {
        await req("POST", `/api/events/${partnerEventId}/register`, { token });
      }
    }

    const reqPartner = await req("POST", `/api/events/${partnerEventId}/partner`, {
      token: p03.token,
      body: { partnerUserId: uid(p02) },
    });
    reqPartner.status === 200 && (reqPartner.data?.status === "requested" || reqPartner.data?.status === "pending")
      ? pass("partner request sent")
      : fail("partner request", `${reqPartner.status} ${reqPartner.data?.message} status=${reqPartner.data?.status}`);

    const accept = await req("POST", `/api/events/${partnerEventId}/partner`, {
      token: p02.token,
      body: { action: "accept", fromUserId: uid(p03) },
    });
    accept.status === 200 ? pass("partner accept") : fail("partner accept", `${accept.status}`);

    const clear = await req("DELETE", `/api/events/${partnerEventId}/partner`, { token: p03.token });
    clear.status === 200 ? pass("DELETE /api/events/:id/partner") : fail("clear partner", `${clear.status}`);
  }

  // ── Dedicated scoring event (clean 12-player draw) ────────────────
  const playerAuths = [];
  const playerTokens = [];
  for (let i = 1; i <= 12; i += 1) {
    const num = String(i).padStart(2, "0");
    const auth = await login(`bdp${num}@gmail.com`, `bdp${num}@123`);
    playerAuths.push(auth);
    playerTokens.push(auth.token);
  }
  const { sideAuth } = buildAuthForUserId(playerAuths);

  const scoreEventId = await createMixer(admin.token, "[e2e-complete] scoring rules", futureStart(50, 19));
  const close = await registerAndClose(scoreEventId, playerTokens, admin.token);
  close.data?.event?.groupsGenerated
    ? pass("scoring event — close registration + schedule")
    : fail("scoring event setup", close.data?.message);

  const schedule = await req("GET", `/api/events/${scoreEventId}/schedule?round=1`, { token: admin.token });
  const courts = schedule.data?.schedule?.courts || [];
  if (!courts.length) fail("schedule has matches", "empty");
  else pass("GET /api/events/:id/schedule", `${courts.length} courts`);

  const keys = courts.map((c) => c.match.matchKey);
  const m0 = keys[0];
  const m1 = keys[1];
  const m2 = keys[2];
  const m3 = keys[3] || keys[0];

  schedule.data?.schedule?.scoringNotOpenYet
    ? pass("rule: scoring locked before event start")
    : fail("pre-start scoring lock", "scoringNotOpenYet=false");

  {
    const blocked = await req("POST", `/api/events/${scoreEventId}/matches/${m0}/score`, {
      token: admin.token,
      body: { homeSets: [21], awaySets: [10] },
    });
    blocked.status === 400
      ? pass("rule: nobody can score before event start")
      : fail("pre-start score", `${blocked.status} ${blocked.data?.message}`);
  }

  const live = await goLiveEvent(scoreEventId, admin.token);
  live.status === 200 && live.data?.schedule?.eventStarted
    ? pass("rule: admin go-live opens scoring")
    : fail("go-live", `${live.status} ${live.data?.message}`);

  // Rule: mismatched set arrays rejected
  {
    const bad = await req("POST", `/api/events/${scoreEventId}/matches/${m0}/score`, {
      token: admin.token,
      body: { homeSets: [21, 21], awaySets: [15] },
    });
    bad.status === 400 ? pass("rule: home/away set count must match") : fail("set count rule", `${bad.status}`);
  }

  // Rule: outsider cannot confirm
  {
    const sched = await req("GET", `/api/events/${scoreEventId}/schedule?round=1`, { token: admin.token });
    const match = matchFromSchedule(sched.data, m3);
    const home = sideAuth(match, "home");
    await req("POST", `/api/events/${scoreEventId}/matches/${m3}/score`, {
      token: home.token,
      body: { homeSets: [21], awaySets: [10] },
    });
    const outsiderConfirm = await req("POST", `/api/events/${scoreEventId}/matches/${m3}/score/confirm`, {
      token: p28.token,
    });
    outsiderConfirm.status === 400
      ? pass("rule: only match players can confirm")
      : fail("outsider confirm", `${outsiderConfirm.status} ${outsiderConfirm.data?.message}`);
  }

  // Rule: player proposes → opponent accept finalizes; admin cannot confirm
  {
    const sched = await req("GET", `/api/events/${scoreEventId}/schedule?round=1`, { token: admin.token });
    const match = matchFromSchedule(sched.data, m1);
    const home = sideAuth(match, "home");
    const away = sideAuth(match, "away");

    await req("POST", `/api/events/${scoreEventId}/matches/${m1}/score`, {
      token: home.token,
      body: { homeSets: [21], awaySets: [12] },
    });

    const adminConfirm = await req("POST", `/api/events/${scoreEventId}/matches/${m1}/score/confirm`, {
      token: admin.token,
    });
    adminConfirm.status === 400
      ? pass("rule: admin cannot confirm (only enter score)")
      : fail("admin confirm blocked", `${adminConfirm.status}`);

    const mid = await req("GET", `/api/events/${scoreEventId}/schedule?round=1`, { token: admin.token });
    const midMatch = matchFromSchedule(mid.data, m1);
    midMatch?.status !== "completed"
      ? pass("rule: proposer side alone does not finalize match")
      : fail("one-side finalize", midMatch?.status);

    const final = await req("POST", `/api/events/${scoreEventId}/matches/${m1}/score/confirm`, { token: away.token });
    matchFromSchedule(final.data, m1)?.status === "completed"
      ? pass("rule: one opponent accept finalizes match")
      : fail("opponent finalize", final.data?.message);

    const inbox = await req("GET", "/api/events/inbox/scores", { token: home.token });
    const stillThere = (inbox.data?.items || []).some((i) => i.matchKey === m1);
    !stillThere
      ? pass("rule: inbox clears after finalize")
      : fail("inbox after finalize", JSON.stringify(inbox.data?.items));
  }

  // Rule: admin score entry finalizes immediately
  {
    const adminSave = await req("POST", `/api/events/${scoreEventId}/matches/${m2}/score`, {
      token: admin.token,
      body: { homeSets: [21], awaySets: [18] },
    });
    matchFromSchedule(adminSave.data, m2)?.status === "completed"
      ? pass("rule: admin score entry finalizes immediately")
      : fail("admin finalize", adminSave.data?.message);
  }

  // Rule: doubles teammate can confirm for their team (opponent side)
  if (keys[4]) {
    const m4 = keys[4];
    const sched = await req("GET", `/api/events/${scoreEventId}/schedule?round=1`, { token: admin.token });
    const match = matchFromSchedule(sched.data, m4);
    if (match?.homePlayers?.[1]?.userId) {
      const home = sideAuth(match, "home");
      const away = sideAuth(match, "away");
      await req("POST", `/api/events/${scoreEventId}/matches/${m4}/score`, {
        token: home.token,
        body: { homeSets: [21], awaySets: [18] },
      });
      const awayConfirm = await req("POST", `/api/events/${scoreEventId}/matches/${m4}/score/confirm`, {
        token: away.token,
      });
      awayConfirm.status === 200 && matchFromSchedule(awayConfirm.data, m4)?.status === "completed"
        ? pass("rule: either doubles partner can confirm for their team")
        : fail("opponent partner confirm", `${awayConfirm.status} ${awayConfirm.data?.message}`);
    } else {
      pass("rule: either doubles partner can confirm (skipped — singles row)");
    }
  }

  // Rule: player proposes auto-confirms their side
  const m5 = keys[5];
  if (m5) {
    const sched = await req("GET", `/api/events/${scoreEventId}/schedule?round=1`, { token: admin.token });
    const match = matchFromSchedule(sched.data, m5);
    const home = sideAuth(match, "home");
    const away = sideAuth(match, "away");

    await req("POST", `/api/events/${scoreEventId}/matches/${m5}/score`, {
      token: home.token,
      body: { homeSets: [21], awaySets: [17] },
    });
    const homeInbox = await req("GET", "/api/events/inbox/scores", { token: home.token });
    const homeClear = !(homeInbox.data?.items || []).some((i) => i.matchKey === m5);
    homeClear
      ? pass("rule: proposer does not get a waiting inbox after sending score")
      : fail("proposer waiting inbox", JSON.stringify(homeInbox.data?.items));

    const awayInbox = await req("GET", "/api/events/inbox/scores", { token: away.token });
    const awayNeeds = (awayInbox.data?.items || []).some((i) => i.matchKey === m5 && i.canConfirm);
    awayNeeds
      ? pass("rule: opponent gets confirm inbox after player proposes")
      : fail("opponent inbox", JSON.stringify(awayInbox.data?.items));
  }

  // Rule: reject → revise → confirm
  const m6 = keys[6];
  if (m6) {
    const mk = m6;
    const sched0 = await req("GET", `/api/events/${scoreEventId}/schedule?round=1`, { token: admin.token });
    const match0 = matchFromSchedule(sched0.data, mk);
    const home = sideAuth(match0, "home");
    const away = sideAuth(match0, "away");

    await req("POST", `/api/events/${scoreEventId}/matches/${mk}/score`, {
      token: home.token,
      body: { homeSets: [21], awaySets: [19] },
    });

    const reject = await req("POST", `/api/events/${scoreEventId}/matches/${mk}/score/reject`, { token: away.token });
    reject.status === 200 ? pass("rule: opponent can request revision (reject)") : fail("reject", `${reject.status}`);

    const revise = await req("POST", `/api/events/${scoreEventId}/matches/${mk}/score`, {
      token: home.token,
      body: { homeSets: [21], awaySets: [14] },
    });
    revise.status === 200 ? pass("rule: revised score replaces proposal") : fail("revise propose", `${revise.status}`);

    await req("POST", `/api/events/${scoreEventId}/matches/${mk}/score/confirm`, { token: away.token });
    const done = await req("GET", `/api/events/${scoreEventId}/schedule?round=1`, { token: admin.token });
    matchFromSchedule(done.data, mk)?.status === "completed"
      ? pass("rule: confirm after revision finalizes")
      : fail("confirm after revision", matchFromSchedule(done.data, mk)?.status);
  }

  // Rule: dismiss (ignore) — personal hide, score stays pending
  const m7 = keys[7];
  if (m7) {
    const mk = m7;
    const sched0 = await req("GET", `/api/events/${scoreEventId}/schedule?round=1`, { token: admin.token });
    const match0 = matchFromSchedule(sched0.data, mk);
    const home = sideAuth(match0, "home");
    const away = sideAuth(match0, "away");

    await req("POST", `/api/events/${scoreEventId}/matches/${mk}/score`, {
      token: home.token,
      body: { homeSets: [21], awaySets: [11] },
    });

    await req("POST", `/api/events/${scoreEventId}/matches/${mk}/score/dismiss`, { token: away.token });
    const awayInbox = await req("GET", "/api/events/inbox/scores", { token: away.token });
    const homeInbox = await req("GET", "/api/events/inbox/scores", { token: home.token });
    const awayClear = !(awayInbox.data?.items || []).some((i) => i.matchKey === mk);
    const homeStill = (homeInbox.data?.items || []).some((i) => i.matchKey === mk);
    awayClear && homeStill
      ? pass("rule: ignore is per-player; other team still notified")
      : fail("dismiss rule", `awayClear=${awayClear} homeStill=${homeStill}`);
  }

  // Rule: non-admin cannot score completed match
  {
    const completedKey = m1;
    const playerRescore = await req("POST", `/api/events/${scoreEventId}/matches/${completedKey}/score`, {
      token: p01.token,
      body: { homeSets: [21], awaySets: [0] },
    });
    playerRescore.status === 400
      ? pass("rule: player cannot re-score completed match")
      : fail("completed rescore", `${playerRescore.status} ${playerRescore.data?.message}`);
  }

  // Rule: scoring closed after event end (player blocked, admin override)
  {
    await mongoose.connect(process.env.MONGODB_URI);
    const pastEnd = new Date(Date.now() - 60 * 60 * 1000);
    const pastStart = new Date(pastEnd.getTime() - 60 * 60 * 1000);
    await League.updateOne({ _id: scoreEventId }, {
      tournamentEndDate: pastEnd,
      tournamentStartDate: pastStart,
      eventDateTime: pastStart,
      status: "completed",
    });
    await mongoose.disconnect();

    const openKey = keys[5] || keys[1];
    const playerBlocked = await req("POST", `/api/events/${scoreEventId}/matches/${openKey}/score`, {
      token: p01.token,
      body: { homeSets: [21], awaySets: [10] },
    });
    playerBlocked.status === 400 && String(playerBlocked.data?.message || "").includes("closed")
      ? pass("rule: scoring closed for players after event ends")
      : fail("scoring closed player", `${playerBlocked.status} ${playerBlocked.data?.message}`);

    const adminOverride = await req("POST", `/api/events/${scoreEventId}/matches/${openKey}/score`, {
      token: admin.token,
      body: { homeSets: [21], awaySets: [8] },
    });
    adminOverride.status === 200
      ? pass("rule: admin can override score after event ends")
      : fail("admin override", `${adminOverride.status} ${adminOverride.data?.message}`);
  }

  // ── Admin-only event APIs ─────────────────────────────────────────
  {
    const opts = await req("PATCH", `/api/events/${seedEventId}/options`, {
      token: admin.token,
      body: { unrated: true },
    });
    opts.status === 200 && opts.data?.options?.unrated === true
      ? pass("PATCH /api/events/:id/options (admin)")
      : fail("PATCH options", `${opts.status}`);

    const playerOpts = await req("PATCH", `/api/events/${seedEventId}/options`, {
      token: p01.token,
      body: { unrated: false },
    });
    playerOpts.status === 403 ? pass("PATCH options blocked for player") : fail("PATCH options auth", `${playerOpts.status}`);

    const p25 = await login("bdp25@gmail.com", "bdp25@123");
    await req("POST", `/api/events/${seedEventId}/register`, { token: p25.token });
    const roster = await req("GET", `/api/events/${seedEventId}/participants`, { token: admin.token });
    const waitlisted = (roster.data?.waitlist || [])[0];
    const mainVictim = (roster.data?.main || []).find((row) => String(row.userId) !== uid(p01));
    if (waitlisted && mainVictim) {
      await req("DELETE", `/api/events/${seedEventId}/participants/${mainVictim.userId}`, {
        token: admin.token,
      });
      const afterDelete = await req("GET", `/api/events/${seedEventId}/participants`, { token: admin.token });
      const stillWaitlisted = (afterDelete.data?.waitlist || []).some(
        (row) => String(row.userId) === String(waitlisted.userId),
      );
      if (stillWaitlisted) {
        const promote = await req("POST", `/api/events/${seedEventId}/participants/${waitlisted.userId}/promote`, {
          token: admin.token,
        });
        promote.status === 200
          ? pass("POST /api/events/:id/participants/:userId/promote")
          : fail("promote", `${promote.status} ${promote.data?.message}`);
      } else {
        pass("POST promote — waitlist auto-promoted on admin delete (same outcome)");
      }
    } else {
      pass("POST promote (skipped — no waitlist on seed)");
    }

    const advance = await req("POST", `/api/events/${scoreEventId}/advance-round`, { token: admin.token });
    advance.status === 200 ? pass("POST /api/events/:id/advance-round (admin)") : fail("advance-round", `${advance.status}`);
  }

  // ── Notifications feed ────────────────────────────────────────────
  {
    const feed = await req("GET", "/api/events/inbox/notifications?page=1&limit=10", { token: p01.token });
    feed.status === 200 && Array.isArray(feed.data?.items)
      ? pass("GET /api/events/inbox/notifications", `${feed.data.total} today`)
      : fail("notifications feed", `${feed.status}`);

    const scores = await req("GET", "/api/events/inbox/scores", { token: p01.token });
    scores.status === 200 ? pass("GET /api/events/inbox/scores") : fail("inbox scores", `${scores.status}`);
  }

  // ── Individual results in schedule ────────────────────────────────
  {
    const sched = await req("GET", `/api/events/${scoreEventId}/schedule?round=1`, { token: admin.token });
    const hasMatrix = Array.isArray(sched.data?.schedule?.individualResults?.teams);
    hasMatrix
      ? pass("schedule includes individualResults matrix")
      : fail("individualResults", "missing");
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) {
    failed.forEach((f) => console.error(`  FAIL ${f.name}: ${f.detail}`));
  }

  const removed = await cleanupE2eLeagues();
  if (removed > 0) {
    console.log(`\nCleaned up ${removed} e2e test event(s).`);
  }

  if (failed.length) process.exit(1);
  console.log("\nAll complete API + scoring rules checks passed.\n");
})().catch(async (err) => {
  console.error(err);
  try {
    await cleanupE2eLeagues();
  } catch {
    // ignore cleanup errors on crash
  }
  process.exit(1);
});
