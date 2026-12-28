/**
 * Drives a whole team tournament against DynamoDB Local, exercising the real
 * services rather than mocks. This is what proves the new indexes work: the
 * invite-code lookup, the user's teams, a team's tournaments and the pairing
 * lookup by game id are all secondary indexes that unit tests cannot cover.
 *
 * Run with: npm run test:integration  (needs `npm run db:up && npm run db:tables`)
 */
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { TeamService } from "../src/server/services/TeamService.ts";
import { TournamentService } from "../src/server/services/TournamentService.ts";
import {
  TournamentRepository,
  TOURNAMENT_TABLES,
} from "../src/server/repository/TournamentRepository.ts";
import { TeamRepository, TEAM_TABLES } from "../src/server/repository/TeamRepository.ts";
import { DynamoService } from "../src/server/aws/dynamoService.ts";
import { isApprovedMember, isPendingMember } from "../src/server/types/Team.ts";

const profile = (name, rating) => ({
  uid: `uid_${name}_${randomUUID().slice(0, 8)}`,
  username: name,
  email: `${name}@example.test`,
  role: "student",
  ratings: { bullet: rating, blitz: rating, rapid: rating, classical: rating },
});

const coach = { ...profile("coach_anita", 1800), role: "coach" };
const outsider = profile("outsider_raj", 1500);
const students = [
  profile("arjun", 1450),
  profile("bhavna", 1400),
  profile("chetan", 1350),
  profile("divya", 1300),
  profile("esha", 1250),
];

let team;
let tournament;

test("a coach creates a team and is its leader", async () => {
  team = await TeamService.create(coach, {
    name: "Integration Juniors",
    description: "Created by the integration test",
  });

  assert.ok(team.teamId.startsWith("team_"));
  assert.equal(team.leaderId, coach.uid);
  assert.match(team.inviteCode, /^[A-Z2-9]{8}$/);

  const members = await TeamService.listMembers(team.teamId);
  assert.equal(members.length, 1);
  assert.equal(members[0].role, "leader");
});

test("the invite code resolves through its index", async () => {
  const preview = await TeamService.previewByInviteCode(team.inviteCode);
  assert.equal(preview.teamId, team.teamId);
  assert.equal(preview.name, "Integration Juniors");
  assert.equal(preview.memberCount, 1);

  // Codes are matched case-insensitively and ignore punctuation from links.
  const messy = await TeamService.previewByInviteCode(` ${team.inviteCode.toLowerCase()} `);
  assert.equal(messy.teamId, team.teamId);
});

test("students request to join with the invite code", async () => {
  for (const student of students) {
    const { alreadyMember, alreadyPending, member } = await TeamService.joinByInviteCode(
      student,
      team.inviteCode,
    );
    assert.equal(alreadyMember, false);
    assert.equal(alreadyPending, false);
    assert.equal(member.status, "pending");
    assert.equal(isPendingMember(member), true);
  }

  const again = await TeamService.joinByInviteCode(students[0], team.inviteCode);
  assert.equal(again.alreadyPending, true, "requesting twice must not duplicate membership");
  assert.equal(again.alreadyMember, false);

  const members = await TeamService.listMembers(team.teamId);
  assert.equal(members.length, students.length + 1);
  assert.equal(members[0].role, "leader", "the leader is listed first");

  const roster = await TeamService.listMembersPublic(team.teamId);
  assert.equal(roster.length, 1, "pending joiners are not on the approved roster");
  assert.equal(roster[0].role, "leader");

  const preview = await TeamService.previewByInviteCode(team.inviteCode);
  assert.equal(preview.memberCount, 1, "invite preview counts approved members only");

  const coachTeams = await TeamService.listForUser(coach.uid);
  assert.equal(coachTeams[0].pendingCount, students.length);

  await assert.rejects(
    () => TeamService.requireMember(team.teamId, students[0].uid),
    /still needs to approve/,
  );
});

test("a user's teams come back from the reverse index", async () => {
  const mine = await TeamService.listForUser(students[0].uid);
  assert.equal(mine.length, 1);
  assert.equal(mine[0].team.teamId, team.teamId);
  assert.equal(mine[0].role, "member");
  assert.equal(mine[0].pending, true);
  assert.equal(mine[0].memberCount, 1);
});

test("an invalid invite code is rejected", async () => {
  await assert.rejects(
    () => TeamService.previewByInviteCode("ZZZZZZZZ"),
    /no longer valid/,
  );
});

test("only the leader can create a tournament", async () => {
  await assert.rejects(
    () => TeamService.requireLeader(team.teamId, students[0]),
    /Only the team leader/,
  );

  tournament = await TournamentService.create(coach, team.teamId, {
    name: "Integration Swiss",
    startsAt: new Date(Date.now() + 3_600_000).toISOString(),
    initial: 300_000,
    increment: 0,
    totalRounds: 3,
    maxPlayers: 16,
    roundIntervalMs: 0,
  });

  assert.equal(tournament.teamId, team.teamId);
  assert.equal(tournament.totalRounds, 3);
  assert.equal(tournament.currentRound, 0);
  assert.equal(tournament.status, "open");
});

test("the tournament is only listed inside its own team", async () => {
  const listed = await TournamentService.listForTeam(team.teamId);
  assert.ok(listed.some((t) => t.tournamentId === tournament.tournamentId));

  const elsewhere = await TournamentService.listForTeam("team_does_not_exist");
  assert.equal(elsewhere.length, 0);
});

test("someone outside the team cannot even read the tournament", async () => {
  await assert.rejects(
    () => TournamentService.getForMember(tournament.tournamentId, outsider.uid),
    /This team is private/,
  );
});

test("pending joiners cannot read or enter the tournament", async () => {
  await assert.rejects(
    () => TournamentService.getForMember(tournament.tournamentId, students[0].uid),
    /still needs to approve/,
  );
  await assert.rejects(
    () => TournamentService.getForViewer(tournament.tournamentId, students[1]),
    /still needs to approve/,
  );
  await assert.rejects(
    () => TournamentService.join(students[0], tournament.tournamentId),
    /still needs to approve/,
  );
});

test("the coach approves a student, then they can join before the scheduled start", async () => {
  const { member, alreadyApproved } = await TeamService.approveMember(
    team.teamId,
    coach,
    students[0].uid,
  );
  assert.equal(alreadyApproved, false);
  assert.equal(isApprovedMember(member), true);

  const entry = await TournamentService.join(students[0], tournament.tournamentId);
  assert.equal(entry.status, "joined");

  const mine = await TeamService.listForUser(students[0].uid);
  assert.equal(mine[0].pending, false);
});

test("pairing is blocked before the scheduled start time", async () => {
  await assert.rejects(
    () => TournamentService.pairNextRound(tournament.tournamentId),
    /starts at/i,
  );
});

test("approved members join the tournament after the coach accepts them", async () => {
  await DynamoService.updateItem(
    TOURNAMENT_TABLES.TOURNAMENTS_TABLE,
    { tournamentId: tournament.tournamentId },
    "SET startsAt = :s",
    { ":s": new Date(Date.now() - 60_000).toISOString() },
  );

  for (const student of students) {
    if (student.uid === students[0].uid) continue;
    const { alreadyApproved } = await TeamService.approveMember(
      team.teamId,
      coach,
      student.uid,
    );
    assert.equal(alreadyApproved, false);
    const entry = await TournamentService.join(student, tournament.tournamentId);
    assert.equal(entry.status, "joined");
  }

  await assert.rejects(
    () => TournamentService.join(students[0], tournament.tournamentId),
    /already joined/,
  );

  const players = await TournamentService.listPlayers(tournament.tournamentId);
  assert.equal(players.length, students.length);

  // Eligibility for the live server is exactly "joined".
  assert.equal(
    await TournamentService.isEntrant(tournament.tournamentId, students[0].uid),
    true,
  );
  assert.equal(
    await TournamentService.isEntrant(tournament.tournamentId, outsider.uid),
    false,
  );
});

test("an outsider cannot join the tournament", async () => {
  await assert.rejects(
    () => TournamentService.join(outsider, tournament.tournamentId),
    /This team is private/,
  );
});

test("a leader can cancel an open tournament", async () => {
  const t = await TournamentService.create(coach, team.teamId, {
    name: "Cancel me",
    startsAt: new Date(Date.now() + 86_400_000).toISOString(),
    initial: 300_000,
    increment: 0,
    totalRounds: 2,
    maxPlayers: 16,
  });

  const cancelled = await TournamentService.cancel(t.tournamentId);
  assert.equal(cancelled.status, "cancelled");

  await TournamentService.delete(t.tournamentId, coach);
  await assert.rejects(
    () => TournamentService.get(t.tournamentId),
    /not found/,
  );
});

test("a leader can delete a team and its tournaments", async () => {
  const extra = await TeamService.create(coach, { name: "Scratch team" });
  await TeamService.joinByInviteCode(outsider, extra.inviteCode);
  const event = await TournamentService.create(coach, extra.teamId, {
    name: "Scratch Swiss",
    startsAt: new Date(Date.now() + 86_400_000).toISOString(),
    initial: 300_000,
    increment: 0,
    totalRounds: 2,
    maxPlayers: 16,
  });

  await assert.rejects(
    () => TeamService.delete(extra.teamId, students[0]),
    /Only the team leader/,
  );

  await TeamService.delete(extra.teamId, coach);
  await assert.rejects(() => TeamService.get(extra.teamId), /not found/);
  await assert.rejects(() => TournamentService.get(event.tournamentId), /not found/);
  const leftover = await TeamRepository.listMembers(extra.teamId);
  assert.equal(leftover.length, 0);
});

test("three Swiss rounds run to completion", async () => {
  await DynamoService.updateItem(
    TOURNAMENT_TABLES.TOURNAMENTS_TABLE,
    { tournamentId: tournament.tournamentId },
    "SET startsAt = :s",
    { ":s": new Date(Date.now() - 60_000).toISOString() },
  );

  const met = new Set();

  for (let round = 1; round <= 3; round += 1) {
    const pairings = await TournamentService.pairNextRound(tournament.tournamentId);

    // Five players means two boards plus one bye every round.
    const games = pairings.filter((p) => !p.bye);
    const byes = pairings.filter((p) => p.bye);
    assert.equal(games.length, 2, `round ${round} board count`);
    assert.equal(byes.length, 1, `round ${round} bye count`);
    assert.equal(byes[0].result, "white", "a bye is scored immediately");

    for (const p of games) {
      const key = [p.whiteUserId, p.blackUserId].sort().join("-");
      assert.ok(!met.has(key), `round ${round} repeated a pairing`);
      met.add(key);

      // The live server finds its room from the game id, via the index.
      const found = await TournamentService.findPairingForGame(p.gameId);
      assert.ok(found, `pairing not resolvable from gameId ${p.gameId}`);
      assert.equal(found.tournamentId, tournament.tournamentId);
    }

    // A round cannot be paired while its games are unfinished.
    await assert.rejects(
      () => TournamentService.pairNextRound(tournament.tournamentId),
      /still has games in progress/,
      `round ${round} was allowed to pair early`,
    );

    // The live server writes results back as games finish.
    for (const [i, p] of games.entries()) {
      await TournamentRepository.setPairingResult(
        tournament.tournamentId,
        p.round,
        p.boardNumber,
        i === 0 ? "white" : "draw",
      );
    }
  }

  const after = await TournamentService.get(tournament.tournamentId);
  assert.equal(after.currentRound, 3);
  assert.equal(after.status, "in_progress");

  await assert.rejects(
    () => TournamentService.pairNextRound(tournament.tournamentId),
    /already been played/,
  );
});

test("standings add up and are ordered correctly", async () => {
  const standings = await TournamentService.standings(tournament.tournamentId);
  assert.equal(standings.length, students.length);

  // Each round awards 1 point per decisive game, 1 per draw pair, 1 per bye.
  const total = standings.reduce((sum, s) => sum + s.points, 0);
  assert.equal(total, 9, "three rounds of three points each");

  for (let i = 1; i < standings.length; i += 1) {
    assert.ok(
      standings[i - 1].points >= standings[i].points,
      "standings must be sorted by points",
    );
    if (standings[i - 1].points === standings[i].points) {
      assert.ok(
        standings[i - 1].sonnebornBerger >= standings[i].sonnebornBerger,
        "ties must be broken by Sonneborn-Berger",
      );
    }
  }

  assert.equal(standings[0].rank, 1);
  assert.ok(standings.some((s) => s.hadBye), "someone must have taken a bye");
});

test("finishing locks the tournament", async () => {
  await TournamentService.finish(tournament.tournamentId);
  const done = await TournamentService.get(tournament.tournamentId);
  assert.equal(done.status, "completed");

  await assert.rejects(
    () => TournamentService.pairNextRound(tournament.tournamentId),
    /has finished/,
  );
});

test("rotating the invite code revokes the old link", async () => {
  const oldCode = team.inviteCode;
  const newCode = await TeamService.rotateInviteCode(team.teamId, coach);

  assert.notEqual(newCode, oldCode);
  await assert.rejects(
    () => TeamService.previewByInviteCode(oldCode),
    /no longer valid/,
  );

  const preview = await TeamService.previewByInviteCode(newCode);
  assert.equal(preview.teamId, team.teamId);
});

test("a leader removes a member, and the leader cannot be removed", async () => {
  await assert.rejects(
    () => TeamService.removeMember(team.teamId, coach, coach.uid),
    /leader cannot be removed/,
  );

  await assert.rejects(
    () => TeamService.removeMember(team.teamId, students[1], students[2].userId ?? students[2].uid),
    /only leave a team yourself/,
  );

  await TeamService.removeMember(team.teamId, coach, students[4].uid);
  const members = await TeamService.listMembers(team.teamId);
  assert.equal(members.length, students.length);
  assert.ok(!members.some((m) => m.userId === students[4].uid));
});

test.after(async () => {
  // Leave the development database as we found it.
  for (const member of await TeamRepository.listMembers(team.teamId)) {
    await TeamRepository.removeMember(team.teamId, member.userId);
  }

  for (const pairing of await TournamentRepository.listPairings(tournament.tournamentId)) {
    await DynamoService.deleteItem(TOURNAMENT_TABLES.PAIRINGS_TABLE, {
      pairingId: `${pairing.tournamentId}#${pairing.round}#${pairing.boardNumber}`,
    });
  }

  for (const entry of await TournamentRepository.listEntries(tournament.tournamentId)) {
    await DynamoService.deleteItem(TOURNAMENT_TABLES.ENTRIES_TABLE, {
      tournamentId: entry.tournamentId,
      userId: entry.userId,
    });
  }

  await DynamoService.deleteItem(TOURNAMENT_TABLES.TOURNAMENTS_TABLE, {
    tournamentId: tournament.tournamentId,
  });
  await DynamoService.deleteItem(TEAM_TABLES.TEAMS_TABLE, { teamId: team.teamId });
});
