const assert = require("assert");
const {
  groupNameForIndex,
  resolveDynamicGroups,
  assignGroups,
  buildKnockoutBracket,
  buildEliminationBracketsFromStandings,
  buildGroupSchedule,
} = require("../services/leagueScheduler");

function makeTeams(n) {
  return Array.from({ length: n }, (_, i) => ({
    teamKey: `team-${i + 1}`,
    name: `T${i + 1}`,
    members: [],
    combinedRating: 2000 - i * 10,
  }));
}

// Group names beyond D
assert.strictEqual(groupNameForIndex(0), "A");
assert.strictEqual(groupNameForIndex(3), "D");
assert.strictEqual(groupNameForIndex(4), "E");
assert.strictEqual(groupNameForIndex(25), "Z");
assert.strictEqual(groupNameForIndex(26), "AA");

// Dynamic layout
assert.deepStrictEqual(resolveDynamicGroups(0), { groupCount: 0, teamsPerGroup: 0 });
assert.deepStrictEqual(resolveDynamicGroups(3), { groupCount: 1, teamsPerGroup: 3 });
assert.deepStrictEqual(resolveDynamicGroups(6), { groupCount: 3, teamsPerGroup: 2 });
assert.deepStrictEqual(resolveDynamicGroups(12), { groupCount: 3, teamsPerGroup: 4 });
assert.deepStrictEqual(
  resolveDynamicGroups(10, { groupCount: 5 }),
  { groupCount: 5, teamsPerGroup: 2 },
);

// assignGroups places every team, snake seed
const groups = assignGroups(makeTeams(7), 3, 3);
assert.strictEqual(groups.length, 3);
assert.strictEqual(groups.reduce((sum, g) => sum + g.teams.length, 0), 7);
assert.ok(groups.every((g) => g.name));
assert.strictEqual(groups[0].name, "A");

// Round robin schedule for a group
const schedule = buildGroupSchedule(groups[0], 1);
assert.ok(schedule.every((m) => m.stage === "group"));
assert.ok(schedule.length >= 1 || groups[0].teams.length < 2);

// Knockout bracket pads to power of two and labels final
const ko = buildKnockoutBracket(makeTeams(5), { stage: "main", matchKeyPrefix: "main" });
assert.ok(ko.matches.length >= 1);
assert.ok(ko.matches.some((m) => m.label === "Final" || m.label.includes("Final")));
assert.ok(ko.matches.every((m) => m.stage === "main"));

// Elimination from standings
const standingsByGroup = groups.map((g) => ({
  groupName: g.name,
  standings: g.teams.map((t) => ({
    teamKey: t.teamKey,
    teamName: t.name,
    combinedRating: t.combinedRating,
    members: [],
  })),
}));
const teamMap = new Map(makeTeams(7).map((t) => [t.teamKey, t]));
const elim = buildEliminationBracketsFromStandings(standingsByGroup, teamMap, {
  advancePerGroup: 2,
  courts: 2,
  startingEventRound: 10,
});
assert.ok(elim.mainTeamCount >= 2);
assert.ok(elim.matches.some((m) => m.stage === "main"));
if (elim.consolationTeamCount >= 2) {
  assert.ok(elim.matches.some((m) => m.stage === "consolation"));
}

console.log("grouping.test.js: all assertions passed");
