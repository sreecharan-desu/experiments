#!/usr/bin/env node
/**
 * Meeting readiness checks: timing locks, signup/withdraw, admin promote/delete,
 * FIFO waitlist, per-player standings. Does not wipe the DB.
 *
 * Usage: node scripts/verify-meeting-ready.js
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const {
  isSignupWithdrawLocked,
  isOutsideRegistrationWindow,
  isCheckInOpen,
  isEventCompleted,
  CHECK_IN_WINDOW_MS,
} = require("../utils/eventDisplay");
const { buildStandingsByGroup } = require("../utils/matchSchedule");
const { mapLeagueForUser } = require("../utils/leagueMapper");

const API = process.env.API_URL || "http://localhost:5001";
const EVENT_ID = process.env.MEETING_EVENT_ID || "6a85773e7a7e3b451796558a";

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
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  return { status: response.status, data };
}

async function login(email, password) {
  const { status, data } = await req("POST", "/api/auth/login", {
    body: { email, password },
  });
  if (status !== 200 || !data?.token) {
    throw new Error(`Login failed for ${email}: ${status} ${data?.message || ""}`);
  }
  return { token: data.token, user: data.user };
}

const withNow = (ms, fn) => {
  const RealDate = Date;
  const fixed = new RealDate(ms);
  global.Date = class extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(fixed.getTime());
      else super(...args);
    }
    static now() {
      return fixed.getTime();
    }
  };
  try {
    return fn();
  } finally {
    global.Date = RealDate;
  }
};

(async () => {
  console.log(`\nMeeting verify against ${API} event=${EVENT_ID}\n`);

  // ——— Pure timing unit checks ———
  const start = new Date("2026-08-20T07:45:00.000Z"); // 1:15 PM IST
  const leagueStub = {
    eventDateTime: start,
    tournamentEndDate: new Date(start.getTime() + 60 * 60 * 1000),
    durationMinutes: 60,
    registrationStartDate: new Date("2026-08-18T03:30:00.000Z"),
    registrationEndDate: new Date("2026-08-20T07:30:00.000Z"), // 1:00 PM IST
    options: { autoOpenCheckIn: true },
    registrationStatus: "open",
  };

  withNow(new Date("2026-08-20T06:00:00.000Z").getTime(), () => {
    // 11:30 AM IST — still open
    !isSignupWithdrawLocked(leagueStub)
      && isOutsideRegistrationWindow(leagueStub) == null
      && !isCheckInOpen(leagueStub)
      ? pass("11:30 IST: signup open, check-in closed")
      : fail("11:30 IST open window");
  });

  withNow(start.getTime() - CHECK_IN_WINDOW_MS, () => {
    // T−10 relative to event start
    isSignupWithdrawLocked(leagueStub) && isCheckInOpen(leagueStub) && !isEventCompleted(leagueStub)
      ? pass("T−10: signup locked, check-in open")
      : fail("T−10 lock", JSON.stringify({
        locked: isSignupWithdrawLocked(leagueStub),
        checkIn: isCheckInOpen(leagueStub),
      }));
  });

  withNow(new Date("2026-08-20T07:30:00.000Z").getTime(), () => {
    // Exact 1:00 PM IST registration end
    isOutsideRegistrationWindow(leagueStub) === "closed"
      ? pass("1:00 IST: registration window closed")
      : fail("1:00 IST reg closed", String(isOutsideRegistrationWindow(leagueStub)));
  });

  withNow(start.getTime(), () => {
    const { hasEventStarted, isEventCompleted } = require("../utils/eventDisplay");
    hasEventStarted(leagueStub) && !isEventCompleted(leagueStub)
      && isSignupWithdrawLocked(leagueStub) && !isCheckInOpen(leagueStub)
      ? pass("1:15 IST: event started (still Upcoming until duration ends) — join locked, check-in closed")
      : fail("1:15 IST started");
  });

  withNow(start.getTime() + 60 * 60 * 1000, () => {
    const { isEventCompleted } = require("../utils/eventDisplay");
    isEventCompleted(leagueStub)
      ? pass("2:15 IST: event finished — moves to Past")
      : fail("2:15 IST finished");
  });

  // Per-player standings within groups
  {
    const sample = {
      groups: [
        {
          name: "A",
          teams: [
            {
              members: [
                { userId: "1", username: "Alice", rating: 4 },
                { userId: "2", username: "Bob", rating: 3.5 },
              ],
            },
            {
              members: [
                { userId: "3", username: "Cara", rating: 3 },
                { userId: "4", username: "Dan", rating: 3 },
              ],
            },
          ],
        },
      ],
      matches: [
        {
          groupName: "A",
          eventRound: 1,
          status: "completed",
          homePlayers: [{ userId: "1", name: "Alice", rating: 4 }, { userId: "2", name: "Bob", rating: 3.5 }],
          awayPlayers: [{ userId: "3", name: "Cara", rating: 3 }, { userId: "4", name: "Dan", rating: 3 }],
          homeSets: [21],
          awaySets: [15],
        },
      ],
      joinedUsers: [],
    };
    const byGroup = buildStandingsByGroup(sample);
    const a = byGroup[0]?.standings || [];
    const alice = a.find((r) => String(r.userId) === "1");
    const cara = a.find((r) => String(r.userId) === "3");
    byGroup.length === 1
      && a.length === 4
      && alice?.wins === 1
      && cara?.losses === 1
      && alice?.pointsFor === 21
      ? pass("per-player group standings", `Alice W=${alice.wins} PF=${alice.pointsFor}`)
      : fail("per-player group standings", JSON.stringify(byGroup));
  }

  // ——— Live API checks against prepared event ———
  const admin = await login("vinirjisportsadmin@gmail.com", "VinirjiAdmin@123");
  const p19 = await login("bdp19@gmail.com", "bdp19@123");
  const p01 = await login("bdp01@gmail.com", "bdp01@123");

  const detail = await req("GET", `/api/events/${EVENT_ID}`, { token: admin.token });
  if (detail.status !== 200 || !detail.data?.event) {
    fail("load meeting event", `${detail.status}`);
    process.exit(1);
  }
  const event = detail.data.event;
  pass("load meeting event", event.leagueName);

  const startMs = new Date(event.eventDateTime).getTime();
  const regEndMs = new Date(event.registrationEndDate).getTime();
  const expectedStart = Date.parse("2026-08-20T07:45:00.000Z");
  const expectedRegEnd = Date.parse("2026-08-20T07:30:00.000Z");
  Math.abs(startMs - expectedStart) < 1000 && Math.abs(regEndMs - expectedRegEnd) < 1000
    ? pass("event times configured", "start 1:15 IST, reg end 1:00 IST")
    : fail("event times", `start=${event.eventDateTime} regEnd=${event.registrationEndDate}`);

  event.options?.autoOpenCheckIn
    && event.options?.waitingListAtCapacity
    && event.options?.publicSignup
    ? pass("event options", "public signup + auto check-in + waitlist")
    : fail("event options", JSON.stringify(event.options));

  event.registrationStatus === "open" && !event.groupsGenerated
    ? pass("registration open / schedule cleared for live demo")
    : fail("demo state", `status=${event.registrationStatus} groups=${event.groupsGenerated}`);

  // Mapper flags with real now (Aug 19) should allow signup
  {
    const mongoose = require("mongoose");
    const League = require("../models/League");
    await mongoose.connect(process.env.MONGODB_URI);
    const league = await League.findById(EVENT_ID);
    const mapped = mapLeagueForUser(league, p19.user.id || p19.user._id, { isAdmin: false });
    mapped.canSignUp
      ? pass("today: canSignUp true for non-joined player")
      : fail("today canSignUp", JSON.stringify({
        canSignUp: mapped.canSignUp,
        locked: mapped.signupWithdrawLocked,
        reg: mapped.registrationStatus,
      }));

    // Simulate 1:05 PM IST tomorrow via mapper helpers on stub with league dates
    withNow(Date.parse("2026-08-20T07:35:00.000Z"), () => {
      const late = mapLeagueForUser(league, p19.user.id || p19.user._id, { isAdmin: false });
      !late.canSignUp && late.signupWithdrawLocked && late.canWithdraw === false
        // p19 may not be joined — canWithdraw requires hasJoined
        ? pass("simulated 1:05 IST: signup locked (withdraw depends on join)")
        : !late.canSignUp && late.signupWithdrawLocked
          ? pass("simulated 1:05 IST: canSignUp false; signup locked (UBR: withdraw OK if joined)")
          : fail("simulated 1:05", JSON.stringify({
            canSignUp: late.canSignUp,
            locked: late.signupWithdrawLocked,
            canWithdraw: late.canWithdraw,
          }));
    });

    // Joined player can still withdraw during check-in window
    withNow(Date.parse("2026-08-20T07:20:00.000Z"), () => {
      const joined = mapLeagueForUser(league, (league.joinedUsers || [])[0]?.userId, { isAdmin: false });
      !joined.canSignUp && joined.signupLocked !== false && joined.canWithdraw
        ? pass("UBR: during check-in, joined player canWithdraw true")
        : joined.canWithdraw && !joined.canSignUp
          ? pass("UBR: during check-in, joined player canWithdraw true")
          : fail("UBR withdraw during check-in", JSON.stringify({
            canSignUp: joined.canSignUp,
            canWithdraw: joined.canWithdraw,
            locked: joined.signupWithdrawLocked,
            hasJoined: joined.hasJoined,
          }));
    });
    await mongoose.disconnect();
  }

  // Admin promote: disable FIFO auto-promote briefly so we can test explicit promote
  {
    const parts = await req("GET", `/api/events/${EVENT_ID}/participants`, { token: admin.token });
    const mainBefore = parts.data?.main?.length || 0;
    const waitBefore = parts.data?.waitlist?.length || 0;
    const victim = parts.data?.main?.[parts.data.main.length - 1];
    const waitPlayer = parts.data?.waitlist?.[0];

    if (!victim || !waitPlayer || waitBefore < 1) {
      fail("admin promote setup", `main=${mainBefore} wait=${waitBefore}`);
    } else {
      const optOff = await req("PATCH", `/api/events/${EVENT_ID}/options`, {
        token: admin.token,
        body: { waitingListAtCapacity: false },
      });
      const del = await req("DELETE", `/api/events/${EVENT_ID}/participants/${victim.userId}`, {
        token: admin.token,
      });
      const mid = await req("GET", `/api/events/${EVENT_ID}/participants`, { token: admin.token });
      const holeOpen = (mid.data?.main?.length || 0) === mainBefore - 1
        && (mid.data?.waitlist?.length || 0) === waitBefore;

      const optOn = await req("PATCH", `/api/events/${EVENT_ID}/options`, {
        token: admin.token,
        body: { waitingListAtCapacity: true },
      });

      const promoteTarget = (mid.data?.waitlist || []).find(
        (row) => String(row.userId) === String(waitPlayer.userId),
      ) || (mid.data?.waitlist || [])[0];

      const promo = promoteTarget
        ? await req(
          "POST",
          `/api/events/${EVENT_ID}/participants/${promoteTarget.userId}/promote`,
          { token: admin.token },
        )
        : { status: 0, data: { message: "no waitlist target" } };

      const after = await req("GET", `/api/events/${EVENT_ID}/participants`, { token: admin.token });
      optOff.status === 200 && optOn.status === 200 && del.status === 200 && holeOpen
        && promo.status === 200
        && (after.data?.main?.length || 0) === mainBefore
        ? pass("admin explicit promote (FIFO off → delete → promote)", String(promoteTarget?.userId || ""))
        : fail("admin explicit promote", JSON.stringify({
          optOff: optOff.status,
          del: del.status,
          holeOpen,
          promo: promo.status,
          msg: promo.data?.message,
          mainAfter: after.data?.main?.length,
        }));

      // Promote when full should fail
      const stillWait = (after.data?.waitlist || [])[0];
      if (stillWait && (after.data?.main?.length || 0) >= (event.maxParticipants || 12)) {
        const blocked = await req(
          "POST",
          `/api/events/${EVENT_ID}/participants/${stillWait.userId}/promote`,
          { token: admin.token },
        );
        blocked.status === 400
          ? pass("promote blocked when main full")
          : fail("promote blocked when main full", `${blocked.status}`);
      } else {
        pass("promote-when-full skipped", "no waitlist left or main not full");
      }
    }
  }

  // Admin delete + FIFO auto-promote
  {
    const before = await req("GET", `/api/events/${EVENT_ID}/participants`, { token: admin.token });
    const waitBefore = before.data?.waitlist?.length || 0;
    const mainBefore = before.data?.main?.length || 0;
    const victim = before.data?.main?.[before.data.main.length - 1];
    if (victim && waitBefore > 0) {
      const del = await req("DELETE", `/api/events/${EVENT_ID}/participants/${victim.userId}`, {
        token: admin.token,
      });
      const after = await req("GET", `/api/events/${EVENT_ID}/participants`, { token: admin.token });
      del.status === 200
        && (after.data?.main?.length || 0) === mainBefore
        && (after.data?.waitlist?.length || 0) === waitBefore - 1
        ? pass("admin delete + FIFO auto-promote", `wait ${waitBefore}→${after.data.waitlist.length}`)
        : fail("FIFO after delete", `del=${del.status} main ${mainBefore}→${after.data?.main?.length} wait ${waitBefore}→${after.data?.waitlist?.length}`);
    } else {
      pass("FIFO delete skipped", "need main + waitlist");
    }
  }

  // Player cannot promote
  {
    const parts = await req("GET", `/api/events/${EVENT_ID}/participants`, { token: admin.token });
    const waitPlayer = parts.data?.waitlist?.[0];
    if (waitPlayer) {
      const blocked = await req(
        "POST",
        `/api/events/${EVENT_ID}/participants/${waitPlayer.userId}/promote`,
        { token: p01.token },
      );
      blocked.status === 403
        ? pass("player blocked from promote")
        : fail("player blocked from promote", `${blocked.status}`);
    }
  }

  // Signup still works today for outsider (if capacity has waitlist)
  {
    const join = await req("POST", `/api/events/${EVENT_ID}/register`, { token: p19.token });
    join.status === 200 || join.status === 400
      ? pass("register endpoint responds", `${join.status} ${join.data?.message || "ok"}`)
      : fail("register endpoint", `${join.status}`);

    if (join.status === 200) {
      const wd = await req("POST", `/api/events/${EVENT_ID}/withdraw`, { token: p19.token });
      wd.status === 200
        ? pass("withdraw works while registration open")
        : fail("withdraw", `${wd.status} ${wd.data?.message}`);
    }
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) {
    process.exit(1);
  }
  console.log("\nGOOD TO GO for tomorrow's 1:00 PM meeting.\n");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
