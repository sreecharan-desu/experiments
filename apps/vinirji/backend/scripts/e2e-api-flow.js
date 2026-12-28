#!/usr/bin/env node
/**
 * End-to-end API flow + security checks for Vinisport events.
 * Usage: node scripts/e2e-api-flow.js
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const { spawnSync } = require("child_process");
const path = require("path");

const API = process.env.API_URL || "http://localhost:5001";
const SKIP_SEED = process.env.SKIP_SEED === "1";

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

const uid = (auth) => String(auth.user?.id || auth.user?._id || "");

const passwordForEmail = (email) => {
  const n = String(email || "").match(/bdp(\d+)/i)?.[1];
  return n ? `bdp${n}@123` : "";
};

const matchFromSchedule = (payload, matchKey) => (
  (payload?.schedule?.courts || []).find((court) => court.match?.matchKey === matchKey)?.match
);

const inboxHasMatch = (inbox, matchKey) => (
  (inbox?.data?.items || []).some((item) => item.matchKey === matchKey)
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

(async () => {
  console.log(`\nE2E against ${API}\n`);

  if (!SKIP_SEED) {
    console.log("Seeding fresh demo DB...");
    const seeded = spawnSync("node", [path.join(__dirname, "seed-ubr-demo.js")], {
      cwd: path.join(__dirname, ".."),
      encoding: "utf8",
    });
    if (seeded.status !== 0) {
      console.error(seeded.stdout);
      console.error(seeded.stderr);
      throw new Error("Seed failed");
    }
    pass("fresh seed");
  }

  {
    const { status, data } = await req("GET", "/api/health");
    status === 200 && data?.success ? pass("health") : fail("health", `${status}`);
  }

  {
    const { status } = await req("GET", "/api/events");
    status === 401 ? pass("events require auth") : fail("events require auth", `status ${status}`);
  }

  const admin = await login("vinirjisportsadmin@gmail.com", "VinirjiAdmin@123");
  const p01 = await login("bdp01@gmail.com", "bdp01@123");
  const p02 = await login("bdp02@gmail.com", "bdp02@123");
  const p25 = await login("bdp25@gmail.com", "bdp25@123");
  const p26 = await login("bdp26@gmail.com", "bdp26@123");
  pass("admin + player logins");

  const list = await req("GET", "/api/events?period=upcoming&time=all&region=all", {
    token: p01.token,
  });
  if (!list.data?.events?.length) {
    fail("list events", "no events");
    process.exit(1);
  }
  const eventId = list.data.events[0].id;
  pass("list events", `eventId=${eventId}`);

  {
    const detail = await req("GET", `/api/events/${eventId}`, { token: p01.token });
    const listed = list.data.events[0];
    const event = detail.data?.event || {};
    const sameStatus = listed.registrationStatus === event.registrationStatus;
    const sameWindow = listed.registrationWindow === event.registrationWindow;
    const sameSignUp = listed.canSignUp === event.canSignUp;
    sameStatus && sameWindow && sameSignUp && detail.status === 200
      ? pass("list and detail registration flags match", `status=${event.registrationStatus} window=${event.registrationWindow} canSignUp=${event.canSignUp}`)
      : fail("list and detail registration flags match", JSON.stringify({
        list: {
          status: listed.registrationStatus,
          window: listed.registrationWindow,
          canSignUp: listed.canSignUp,
        },
        detail: {
          status: event.registrationStatus,
          window: event.registrationWindow,
          canSignUp: event.canSignUp,
        },
      }));
  }

  // Partner selection while registration open / before groups
  {
    const set = await req("POST", `/api/events/${eventId}/partner`, {
      token: p01.token,
      body: { partnerUserId: uid(p02) },
    });
    set.status === 200
      ? pass("main roster partner save")
      : fail("main roster partner save", `${set.status} ${set.data?.message}`);

    const self = await req("POST", `/api/events/${eventId}/partner`, {
      token: p01.token,
      body: { partnerUserId: uid(p01) },
    });
    self.status === 400
      ? pass("cannot partner with self")
      : fail("cannot partner with self", `status ${self.status}`);
  }

  // Waitlist signup at capacity
  {
    const reg = await req("POST", `/api/events/${eventId}/register`, { token: p25.token });
    reg.status === 200 && reg.data?.waitlisted === true
      ? pass("full event signup goes to waitlist")
      : fail("waitlist signup", `${reg.status} waitlisted=${reg.data?.waitlisted} ${reg.data?.message}`);

    const dup = await req("POST", `/api/events/${eventId}/register`, { token: p25.token });
    dup.status === 200 && String(dup.data?.message || "").toLowerCase().includes("already")
      ? pass("duplicate register is safe")
      : fail("duplicate register", `${dup.status} ${dup.data?.message}`);
  }

  // Second waitlisted player can partner with first waitlisted
  {
    await req("POST", `/api/events/${eventId}/register`, { token: p26.token });
    const set = await req("POST", `/api/events/${eventId}/partner`, {
      token: p25.token,
      body: { partnerUserId: uid(p26) },
    });
    set.status === 200
      ? pass("waitlisted players can partner together")
      : fail("waitlisted partner", `${set.status} ${set.data?.message}`);

    // Cannot partner waitlist → main
    const cross = await req("POST", `/api/events/${eventId}/partner`, {
      token: p25.token,
      body: { partnerUserId: uid(p01) },
    });
    cross.status === 400
      ? pass("waitlist cannot partner with main roster")
      : fail("waitlist/main partner guard", `${cross.status} ${cross.data?.message}`);
  }

  // Unregistered cannot partner
  {
    const p27 = await login("bdp27@gmail.com", "bdp27@123");
    const set = await req("POST", `/api/events/${eventId}/partner`, {
      token: p27.token,
      body: { partnerUserId: uid(p01) },
    });
    set.status === 400
      ? pass("unregistered cannot set partner")
      : fail("unregistered cannot set partner", `${set.status} ${set.data?.message}`);
  }

  // Roster visible without joining
  {
    const p28 = await login("bdp28@gmail.com", "bdp28@123");
    const { status, data } = await req("GET", `/api/events/${eventId}/participants`, {
      token: p28.token,
    });
    status === 200 && data?.main?.length > 0
      ? pass("roster visible to non-joined player", `${data.main.length} main`)
      : fail("roster visible", `${status}`);
  }

  // Authz guards
  {
    const reopen = await req("POST", `/api/events/${eventId}/reopen-registration`, {
      token: p01.token,
    });
    reopen.status === 403
      ? pass("player blocked from reopen")
      : fail("player blocked from reopen", `status ${reopen.status}`);

    const close = await req("POST", `/api/events/${eventId}/close-registration`, {
      token: p01.token,
      body: { groupingBasis: "score" },
    });
    close.status === 403
      ? pass("player blocked from close-registration")
      : fail("player blocked from close-registration", `status ${close.status}`);

    const parts = await req("GET", `/api/events/${eventId}/participants`, { token: admin.token });
    const victim = (parts.data?.main || [])[0];
    const del = await req("DELETE", `/api/events/${eventId}/participants/${victim.userId}`, {
      token: p01.token,
    });
    del.status === 403
      ? pass("player blocked from admin delete")
      : fail("player blocked from admin delete", `status ${del.status}`);
  }

  // Admin delete + waitlist promote (before groups)
  {
    const before = await req("GET", `/api/events/${eventId}/participants`, { token: admin.token });
    const waitBefore = before.data?.waitlist?.length || 0;
    const mainBefore = before.data?.main?.length || 0;
    const victim = (before.data?.main || []).find((row) => String(row.userId) !== uid(p01))
      || (before.data?.main || [])[0];

    const del = await req("DELETE", `/api/events/${eventId}/participants/${victim.userId}`, {
      token: admin.token,
    });
    const after = await req("GET", `/api/events/${eventId}/participants`, { token: admin.token });
    const waitAfter = after.data?.waitlist?.length || 0;
    const mainAfter = after.data?.main?.length || 0;
    const promoted = waitBefore > 0
      ? waitAfter === waitBefore - 1 && mainAfter === mainBefore
      : del.status === 200;
    del.status === 200 && promoted
      ? pass("admin delete promotes waitlist", `main ${mainBefore}→${mainAfter}, wait ${waitBefore}→${waitAfter}`)
      : fail("admin delete promotes waitlist", `del=${del.status} main ${mainBefore}→${mainAfter} wait ${waitBefore}→${waitAfter}`);
  }

  // Close registration / generate groups (only checked-in players enter the draw)
  {
    const earlyCheckIn = await req("POST", `/api/events/${eventId}/check-in`, { token: p01.token });
    earlyCheckIn.status === 400
      ? pass("player self check-in blocked before window")
      : fail("player self check-in blocked before window", `${earlyCheckIn.status} ${earlyCheckIn.data?.message}`);

    const roster = await req("GET", `/api/events/${eventId}/participants`, { token: admin.token });
    const mainIds = (roster.data?.main || []).map((row) => row.userId).filter(Boolean);
    let checked = 0;
    for (const userId of mainIds) {
      const mark = await req("POST", `/api/events/${eventId}/participants/${userId}/check-in`, {
        token: admin.token,
        body: { checkedIn: true },
      });
      if (mark.status === 200) checked += 1;
    }
    checked === mainIds.length && mainIds.length > 0
      ? pass("admin check-in main roster", `${checked} players`)
      : fail("admin check-in main roster", `checked ${checked}/${mainIds.length}`);

    const close = await req("POST", `/api/events/${eventId}/close-registration`, {
      token: admin.token,
      body: { groupingBasis: "score" },
    });
    close.status === 200 && close.data?.event?.groupsGenerated
      ? pass("close registration generates schedule")
      : fail("close registration", `${close.status} generated=${close.data?.event?.groupsGenerated} ${close.data?.message}`);
  }

  // Partners locked after groups
  {
    const set = await req("POST", `/api/events/${eventId}/partner`, {
      token: p01.token,
      body: { partnerUserId: uid(p02) },
    });
    set.status === 400
      ? pass("partners locked after groups generated")
      : fail("partners locked after groups", `${set.status} ${set.data?.message}`);
  }

  // Reopen for waitlist-only signups
  {
    const reopen = await req("POST", `/api/events/${eventId}/reopen-registration`, {
      token: admin.token,
    });
    reopen.status === 200
      ? pass("admin reopen registration")
      : fail("admin reopen", `${reopen.status} ${reopen.data?.message}`);

    const p27 = await login("bdp27@gmail.com", "bdp27@123");
    const reg = await req("POST", `/api/events/${eventId}/register`, { token: p27.token });
    reg.status === 200 && reg.data?.waitlisted === true
      ? pass("post-groups signup forced to waitlist")
      : fail("post-groups waitlist", `${reg.status} waitlisted=${reg.data?.waitlisted}`);

    // Waitlisted can withdraw after groups; main roster cannot (draw already generated)
    const wdWait = await req("POST", `/api/events/${eventId}/withdraw`, { token: p27.token });
    wdWait.status === 200
      ? pass("waitlisted can withdraw after groups")
      : fail("waitlisted withdraw after groups", `${wdWait.status} ${wdWait.data?.message}`);

    const wdMain = await req("POST", `/api/events/${eventId}/withdraw`, { token: p01.token });
    wdMain.status === 400
      ? pass("main roster blocked from withdraw after groups")
      : fail("main withdraw after groups", `${wdMain.status} ${wdMain.data?.message}`);
  }

  // Score security + inbox notifications (confirm / ignore / revise)
  {
    const schedule = await req("GET", `/api/events/${eventId}/schedule?round=1`, {
      token: p01.token,
    });
    if (schedule.status !== 200 || !schedule.data?.schedule?.courts?.length) {
      fail("load schedule", `${schedule.status} ${schedule.data?.message}`);
    } else {
      const courts = schedule.data.schedule.courts;
      const matchKey = courts[0].match.matchKey;
      const ignoreMatchKey = courts[1]?.match?.matchKey;
      const adminMatchKey = courts[2]?.match?.matchKey;
      const confirmMatch = courts[0].match;
      const playerAuths = [];
      for (let i = 1; i <= 28; i += 1) {
        const num = String(i).padStart(2, "0");
        playerAuths.push(await login(`bdp${num}@gmail.com`, `bdp${num}@123`));
      }
      const { sideAuth } = buildAuthForUserId(playerAuths);
      const homeAuth = sideAuth(confirmMatch, "home");
      const awayAuth = sideAuth(confirmMatch, "away");

      const goLive = await req("POST", `/api/events/${eventId}/go-live`, { token: admin.token });
      goLive.status === 200 && goLive.data?.schedule?.eventStarted
        ? pass("admin go-live opens scoring")
        : fail("admin go-live opens scoring", `${goLive.status} ${goLive.data?.message}`);

      const playerScore = await req("POST", `/api/events/${eventId}/matches/${matchKey}/score`, {
        token: homeAuth.token,
        body: { homeSets: [21, 21], awaySets: [10, 12] },
      });
      playerScore.status === 200
        ? pass("player can propose a score")
        : fail("player can propose a score", `status ${playerScore.status} ${playerScore.data?.message}`);

      const noAuth = await req("POST", `/api/events/${eventId}/matches/${matchKey}/score`, {
        body: { homeSets: [21], awaySets: [10] },
      });
      noAuth.status === 401
        ? pass("score requires auth")
        : fail("score requires auth", `status ${noAuth.status}`);

      const inboxAnon = await req("GET", "/api/events/inbox/scores");
      inboxAnon.status === 401
        ? pass("score inbox requires auth")
        : fail("score inbox requires auth", `status ${inboxAnon.status}`);

      if (adminMatchKey) {
        const bad = await req("POST", `/api/events/${eventId}/matches/${adminMatchKey}/score`, {
          token: admin.token,
          body: { homeSets: [-1], awaySets: [21] },
        });
        bad.status === 400
          ? pass("negative scores rejected")
          : fail("negative scores rejected", `${bad.status} ${bad.data?.message}`);

        const adminSave = await req("POST", `/api/events/${eventId}/matches/${adminMatchKey}/score`, {
          token: admin.token,
          body: { homeSets: [21, 19], awaySets: [15, 21] },
        });
        const adminSavedMatch = matchFromSchedule(adminSave.data, adminMatchKey);
        adminSave.status === 200 && adminSavedMatch?.status === "completed"
          ? pass("admin score entry finalizes immediately")
          : fail("admin score entry finalizes immediately", `${adminSave.status} ${adminSave.data?.message} status=${adminSavedMatch?.status}`);

        const adminConfirm = await req("POST", `/api/events/${eventId}/matches/${adminMatchKey}/score/confirm`, {
          token: admin.token,
        });
        adminConfirm.status === 400
          ? pass("admin cannot finalize confirmation")
          : fail("admin cannot finalize confirmation", `${adminConfirm.status} ${adminConfirm.data?.message}`);
      } else {
        fail("admin score entry finalizes immediately", "need a third match on schedule");
        fail("admin cannot finalize confirmation", "need a third match on schedule");
        fail("negative scores rejected", "need a third match on schedule");
      }

      const homeInbox = await req("GET", "/api/events/inbox/scores", { token: homeAuth.token });
      const awayInbox = await req("GET", "/api/events/inbox/scores", { token: awayAuth.token });
      const homeClear = !(homeInbox.data?.items || []).some((item) => item.matchKey === matchKey);
      const awayNeedsConfirm = (awayInbox.data?.items || []).some((item) => item.matchKey === matchKey && item.canConfirm);
      homeClear
        ? pass("proposer does not get a waiting inbox after sending score")
        : fail("proposer waiting inbox", JSON.stringify(homeInbox.data?.items || []));
      awayNeedsConfirm
        ? pass("opponent is notified of proposed score")
        : fail("opponent is notified of proposed score", JSON.stringify(awayInbox.data?.items || []));

      const outsider = playerAuths[27];
      const outsiderInbox = await req("GET", "/api/events/inbox/scores", { token: outsider.token });
      !inboxHasMatch(outsiderInbox, matchKey)
        ? pass("unrelated player is not notified")
        : fail("unrelated player is not notified", JSON.stringify(outsiderInbox.data?.items || []));

      const midSchedule = await req("GET", `/api/events/${eventId}/schedule?round=1`, { token: homeAuth.token });
      matchFromSchedule(midSchedule.data, matchKey)?.status !== "completed"
        ? pass("proposer side alone does not finalize match")
        : fail("proposer side alone does not finalize match", matchFromSchedule(midSchedule.data, matchKey)?.status);

      const awayConfirm = await req("POST", `/api/events/${eventId}/matches/${matchKey}/score/confirm`, {
        token: awayAuth.token,
      });
      const saved = awayConfirm.status === 200
        && matchFromSchedule(awayConfirm.data, matchKey)?.status === "completed";
      saved
        ? pass("one opponent accept finalizes match")
        : fail("one opponent accept finalizes match", `away=${awayConfirm.status} ${awayConfirm.data?.message}`);

      const awayInboxAfter = await req("GET", "/api/events/inbox/scores", { token: awayAuth.token });
      !inboxHasMatch(awayInboxAfter, matchKey)
        ? pass("inbox clears after match is finalized")
        : fail("inbox clears after match is finalized", JSON.stringify(awayInboxAfter.data?.items || []));

      if (!ignoreMatchKey) {
        fail("ignore score notification", "need a second match");
        fail("revision request stays in inbox", "need a second match");
      } else {
        const ignoreMatch = courts[1].match;
        const ignoreHome = sideAuth(ignoreMatch, "home");
        const ignoreAway = sideAuth(ignoreMatch, "away");

        const ignorePropose = await req("POST", `/api/events/${eventId}/matches/${ignoreMatchKey}/score`, {
          token: ignoreHome.token,
          body: { homeSets: [21], awaySets: [18] },
        });
        ignorePropose.status === 200
          ? pass("player can propose on second match")
          : fail("player can propose on second match", `${ignorePropose.status} ${ignorePropose.data?.message}`);

        const beforeIgnore = await req("GET", "/api/events/inbox/scores", { token: ignoreAway.token });
        inboxHasMatch(beforeIgnore, ignoreMatchKey)
          ? pass("opponent is notified of proposed score on second match")
          : fail("opponent is notified of proposed score on second match", JSON.stringify(beforeIgnore.data?.items || []));

          const ignored = await req("POST", `/api/events/${eventId}/matches/${ignoreMatchKey}/score/dismiss`, {
            token: ignoreAway.token,
          });
          const ignoredMatch = matchFromSchedule(ignored.data, ignoreMatchKey);
          const stillPending = ignoredMatch?.status !== "completed";
          ignored.status === 200 && stillPending && ignoredMatch?.scoreProposal?.ignoredByViewer
            && ignoredMatch?.scoreProposal?.canReject === false
            ? pass("ignore hides notice without confirming the score")
            : fail("ignore hides notice without confirming the score", `${ignored.status} ignoredByViewer=${ignoredMatch?.scoreProposal?.ignoredByViewer} canReject=${ignoredMatch?.scoreProposal?.canReject}`);

          const awayAfterIgnore = await req("GET", "/api/events/inbox/scores", { token: ignoreAway.token });
          const homeAfterIgnore = await req("GET", "/api/events/inbox/scores", { token: ignoreHome.token });
          const proposerInbox = await req("GET", "/api/events/inbox/scores", { token: ignoreHome.token });
          const proposerItem = (proposerInbox.data?.items || []).find((item) => item.matchKey === ignoreMatchKey);
          !inboxHasMatch(awayAfterIgnore, ignoreMatchKey)
            ? pass("ignored notification leaves the inbox")
            : fail("ignored notification leaves the inbox", JSON.stringify(awayAfterIgnore.data?.items || []));
          inboxHasMatch(homeAfterIgnore, ignoreMatchKey)
            ? pass("other team still sees the notification after ignore")
            : fail("other team still sees the notification after ignore", JSON.stringify(homeAfterIgnore.data?.items || []));
          proposerItem && (proposerItem.notice === "ignored" || proposerItem.status === "ignored")
            ? pass("score proposer is notified of ignore")
            : fail("score proposer is notified of ignore", JSON.stringify(proposerInbox.data?.items || []));

          const repropose = await req("POST", `/api/events/${eventId}/matches/${ignoreMatchKey}/score`, {
            token: ignoreHome.token,
            body: { homeSets: [21], awaySets: [16] },
          });
          const awayAfterRepropose = await req("GET", "/api/events/inbox/scores", { token: ignoreAway.token });
          repropose.status === 200 && inboxHasMatch(awayAfterRepropose, ignoreMatchKey)
            ? pass("new proposal re-notifies a player who ignored")
            : fail("new proposal re-notifies a player who ignored", `${repropose.status} ${JSON.stringify(awayAfterRepropose.data?.items || [])}`);

          const adminReject = await req("POST", `/api/events/${eventId}/matches/${ignoreMatchKey}/score/reject`, {
            token: admin.token,
          });
          adminReject.status === 400
            ? pass("admin cannot request a revision")
            : fail("admin cannot request a revision", `${adminReject.status} ${adminReject.data?.message}`);

          const rejected = await req("POST", `/api/events/${eventId}/matches/${ignoreMatchKey}/score/reject`, {
            token: ignoreAway.token,
          });
          const rejectStatus = matchFromSchedule(rejected.data, ignoreMatchKey)?.scoreProposal?.status
            || (await req("GET", "/api/events/inbox/scores", { token: ignoreAway.token }))
              .data?.items?.find((item) => item.matchKey === ignoreMatchKey)?.status;
          rejected.status === 200 && rejectStatus === "rejected"
            ? pass("player can request a score revision")
            : fail("player can request a score revision", `${rejected.status} status=${rejectStatus} ${rejected.data?.message}`);

          const homeAfterReject = await req("GET", "/api/events/inbox/scores", { token: ignoreHome.token });
          const awayAfterReject = await req("GET", "/api/events/inbox/scores", { token: ignoreAway.token });
          const rejectItem = (awayAfterReject.data?.items || []).find((item) => item.matchKey === ignoreMatchKey);
          inboxHasMatch(homeAfterReject, ignoreMatchKey)
            && inboxHasMatch(awayAfterReject, ignoreMatchKey)
            && rejectItem?.status === "rejected"
            && rejectItem?.canConfirm === false
            ? pass("revision request stays in both inboxes")
            : fail("revision request stays in both inboxes", JSON.stringify({
              home: homeAfterReject.data?.items,
              away: awayAfterReject.data?.items,
            }));

          const revise = await req("POST", `/api/events/${eventId}/matches/${ignoreMatchKey}/score`, {
            token: ignoreHome.token,
            body: { homeSets: [21], awaySets: [14] },
          });
          const afterReviseAway = await req("GET", "/api/events/inbox/scores", { token: ignoreAway.token });
          const reviseItem = (afterReviseAway.data?.items || []).find((item) => item.matchKey === ignoreMatchKey);
          revise.status === 200
            && matchFromSchedule(revise.data, ignoreMatchKey)?.status !== "completed"
            && reviseItem?.canConfirm === true
            ? pass("revised score waits for the other team")
            : fail("revised score waits for the other team", `${revise.status} ${JSON.stringify(afterReviseAway.data?.items || [])}`);

          const finalConfirm = await req("POST", `/api/events/${eventId}/matches/${ignoreMatchKey}/score/confirm`, {
            token: ignoreAway.token,
          });
          matchFromSchedule(finalConfirm.data, ignoreMatchKey)?.status === "completed"
            ? pass("confirm after revision saves the score")
            : fail("confirm after revision saves the score", `${finalConfirm.status} ${finalConfirm.data?.message}`);
      }

      schedule.data.schedule.canEnterScores === false
        ? pass("schedule.canEnterScores false for player")
        : fail("schedule.canEnterScores false for player", String(schedule.data.schedule.canEnterScores));
      schedule.data.schedule.canProposeScores === true
        ? pass("schedule.canProposeScores true for player")
        : fail("schedule.canProposeScores true for player", String(schedule.data.schedule.canProposeScores));
    }
  }

  // Invalid ids
  {
    const del = await req("DELETE", `/api/events/${eventId}/participants/not-a-real-id`, {
      token: admin.token,
    });
    del.status === 404
      ? pass("invalid participant id handled")
      : fail("invalid participant id handled", `status ${del.status}`);
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) {
    console.log("\nFailures:");
    failed.forEach((f) => console.log(` - ${f.name}: ${f.detail}`));
    process.exit(1);
  }
  console.log("\nAll E2E checks passed.");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
