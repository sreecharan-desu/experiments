const {
  DEFAULT_GROUP_COUNT,
  DEFAULT_TEAMS_PER_GROUP,
  DEFAULT_COURTS,
  resolveMaxParticipants,
  resolveCourts,
} = require("../constants/capacity");

const PARTNER_FORMATS = new Set(["fixed_partner_doubles", "rotary_doubles_mixer"]);

/** A, B, … Z, AA, AB… — no hard cap at D. */
function groupNameForIndex(index) {
  if (index < 0) return "A";
  let n = index;
  let name = "";
  do {
    name = String.fromCharCode(65 + (n % 26)) + name;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return name;
}

function buildGroupNames(count) {
  const n = Math.max(0, Number(count) || 0);
  return Array.from({ length: n }, (_, i) => groupNameForIndex(i));
}

function resolvePlayerRating(user, fallbackIndex = 0) {
  if (typeof user?.rating === "number" && !Number.isNaN(user.rating)) {
    return user.rating;
  }

  const experienceYears = parseInt(String(user?.experience || "").replace(/\D/g, ""), 10);
  if (!Number.isNaN(experienceYears) && experienceYears > 0) {
    return 1000 + experienceYears * 25;
  }

  const seed = String(user?._id || user?.email || fallbackIndex);
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 1000;
  }

  return 1100 + hash + fallbackIndex * 3;
}

function getLeagueCapacity(leagueType, maxParticipantsOverride = null) {
  const playersPerTeam = leagueType === "doubles" ? 2 : 1;
  const defaultMaxTeams = DEFAULT_GROUP_COUNT * DEFAULT_TEAMS_PER_GROUP;
  const defaultMaxParticipants = defaultMaxTeams * playersPerTeam;
  const maxParticipants = Number(maxParticipantsOverride) > 0
    ? Number(maxParticipantsOverride)
    : defaultMaxParticipants;
  const maxTeams = Math.max(1, Math.floor(maxParticipants / playersPerTeam));

  return {
    playersPerTeam,
    maxTeams,
    maxParticipants,
    groupCount: DEFAULT_GROUP_COUNT,
    teamsPerGroup: DEFAULT_TEAMS_PER_GROUP,
  };
}

/**
 * Compute group layout from actual team count (dynamic).
 * Optional overrides: preferredGroupCount / preferredTeamsPerGroup from the league doc.
 */
function resolveDynamicGroups(teamCount, overrides = {}) {
  if (teamCount <= 0) {
    return { groupCount: 0, teamsPerGroup: 0 };
  }

  const preferredGroupCount = Number(overrides.groupCount);
  const preferredTeamsPerGroup = Number(overrides.teamsPerGroup);

  if (preferredGroupCount > 0) {
    const groupCount = Math.min(preferredGroupCount, teamCount);
    const teamsPerGroup = Math.ceil(teamCount / groupCount);
    return { groupCount, teamsPerGroup };
  }

  if (preferredTeamsPerGroup > 0) {
    const groupCount = Math.max(1, Math.ceil(teamCount / preferredTeamsPerGroup));
    const teamsPerGroup = Math.ceil(teamCount / groupCount);
    return { groupCount, teamsPerGroup };
  }

  if (teamCount <= 4) {
    return { groupCount: 1, teamsPerGroup: teamCount };
  }

  const preferredPerGroup = teamCount <= 8 ? 2 : DEFAULT_TEAMS_PER_GROUP;
  const groupCount = Math.ceil(teamCount / preferredPerGroup);
  const teamsPerGroup = Math.ceil(teamCount / groupCount);
  return { groupCount, teamsPerGroup };
}

function resolveMaxEventRounds() {
  return null;
}

function limitMatchesToTimeWindow(matches) {
  return matches;
}

function buildParticipantProfiles(joinedUsers, userDocs, groupingBasis = "score") {
  const userMap = new Map(userDocs.map((user) => [String(user._id), user]));

  return joinedUsers.map((member, index) => {
    const user = userMap.get(String(member.userId));
    const username = member.username
      || user?.fullName
      || [user?.firstName, user?.lastName].filter(Boolean).join(" ")
      || "Unknown User";

    const scoreRating = resolvePlayerRating(user, index);
    const ageRating = typeof user?.age === "number" && user.age > 0
      ? user.age
      : scoreRating;

    return {
      userId: member.userId,
      username,
      email: member.email,
      playerId: member.playerId ?? user?.playerId ?? null,
      rating: groupingBasis === "age" ? ageRating : scoreRating,
    };
  });
}

function buildTeamsFromPartnerPairs(joinedUsers, playersPerTeam) {
  const main = joinedUsers.filter((member) => !member.isWaitlisted);
  const seen = new Set();
  const teams = [];
  const unpaired = [];

  main.forEach((member) => {
    const id = String(member.userId);
    if (seen.has(id)) return;

    if (!member.partnerUserId) {
      unpaired.push(member);
      return;
    }

    const partnerId = String(member.partnerUserId);
    const partner = main.find((entry) => String(entry.userId) === partnerId);
    if (!partner || String(partner.partnerUserId) !== id) {
      unpaired.push(member);
      return;
    }

    seen.add(id);
    seen.add(partnerId);

    const members = [member, partner].map((player) => ({
      userId: player.userId,
      username: player.username,
      email: player.email,
      rating: player.rating ?? 0,
    }));

    const combinedRating = members.reduce((sum, player) => sum + player.rating, 0) / members.length;
    const teamIndex = teams.length + 1;

    teams.push({
      teamKey: `team-${teamIndex}`,
      name: members.map((player) => player.username).join(" / "),
      memberUserIds: members.map((player) => player.userId),
      members,
      combinedRating: Number(combinedRating.toFixed(2)),
    });
  });

  return { teams, waitlistedPlayers: unpaired };
}

function enrichMatchPlayers(match, teamMap) {
  const homeTeam = teamMap.get(match.homeTeamKey);
  const awayTeam = teamMap.get(match.awayTeamKey);

  return {
    ...match,
    homePlayers: (homeTeam?.members || []).map((member) => ({
      userId: member.userId,
      name: member.username,
      playerId: member.playerId ?? null,
      rating: member.rating ?? null,
    })),
    awayPlayers: (awayTeam?.members || []).map((member) => ({
      userId: member.userId,
      name: member.username,
      playerId: member.playerId ?? null,
      rating: member.rating ?? null,
    })),
  };
}

function assignEventRounds(matches, courts = DEFAULT_COURTS) {
  const courtCount = Math.max(1, courts);
  let eventRound = 1;
  let courtNumber = 1;

  return matches.map((match) => {
    if (match.isRestRound) {
      return { ...match, eventRound: match.eventRound || eventRound, courtNumber: null };
    }

    const enriched = {
      ...match,
      eventRound,
      courtNumber,
      homeSets: match.homeSets || [],
      awaySets: match.awaySets || [],
      homePlayers: match.homePlayers || [],
      awayPlayers: match.awayPlayers || [],
    };

    courtNumber += 1;
    if (courtNumber > courtCount) {
      courtNumber = 1;
      eventRound += 1;
    }

    return enriched;
  }).map((match, index, allMatches) => {
    if (!match.isRestRound) return match;
    const prev = allMatches[index - 1];
    return {
      ...match,
      eventRound: prev?.eventRound || match.eventRound || 1,
    };
  });
}

function batchMatchesWithCourts(matches, courts, teamMap) {
  const enriched = matches
    .filter((match) => !match.isRestRound)
    .map((match) => enrichMatchPlayers(match, teamMap));

  return assignEventRounds(enriched, courts);
}

function buildTeams(participants, playersPerTeam) {
  const sorted = [...participants].sort((a, b) => b.rating - a.rating);
  const waitlistedPlayers = [];
  const usableCount = Math.floor(sorted.length / playersPerTeam) * playersPerTeam;

  if (usableCount < sorted.length) {
    waitlistedPlayers.push(...sorted.slice(usableCount));
  }

  const eligible = sorted.slice(0, usableCount);
  const teams = [];

  if (playersPerTeam === 1) {
    eligible.forEach((member, index) => {
      teams.push({
        teamKey: `team-${index + 1}`,
        name: member.username,
        memberUserIds: [member.userId],
        members: [{
          userId: member.userId,
          username: member.username,
          email: member.email,
          rating: member.rating,
        }],
        combinedRating: Number(member.rating.toFixed(2)),
      });
    });

    return { teams, waitlistedPlayers };
  }

  for (let i = 0; i < eligible.length; i += playersPerTeam) {
    const members = eligible.slice(i, i + playersPerTeam);
    const combinedRating = members.reduce((sum, member) => sum + member.rating, 0) / members.length;
    const teamIndex = teams.length + 1;

    teams.push({
      teamKey: `team-${teamIndex}`,
      name: members.map((member) => member.username).join(" / "),
      memberUserIds: members.map((member) => member.userId),
      members: members.map((member) => ({
        userId: member.userId,
        username: member.username,
        email: member.email,
        rating: member.rating,
      })),
      combinedRating: Number(combinedRating.toFixed(2)),
    });
  }

  return { teams, waitlistedPlayers };
}

/**
 * Snake-seed teams into groups. Assigns every team (no silent drop).
 */
function assignGroups(teams, groupCount = DEFAULT_GROUP_COUNT, _teamsPerGroup = DEFAULT_TEAMS_PER_GROUP) {
  const sortedTeams = [...teams].sort((a, b) => b.combinedRating - a.combinedRating);
  const count = Math.max(1, Math.min(Number(groupCount) || 1, sortedTeams.length || 1));
  const names = buildGroupNames(count);

  const groups = names.map((name) => ({
    name,
    ratingRange: { min: null, max: null },
    teams: [],
  }));

  if (!sortedTeams.length) return groups;

  sortedTeams.forEach((team, index) => {
    const round = Math.floor(index / count);
    const position = index % count;
    const groupIndex = round % 2 === 0 ? position : count - 1 - position;
    groups[groupIndex].teams.push({
      ...team,
      groupName: groups[groupIndex].name,
    });
  });

  groups.forEach((group) => {
    if (group.teams.length === 0) {
      group.ratingRange = { min: null, max: null };
      return;
    }
    const ratings = group.teams.map((team) => team.combinedRating);
    group.ratingRange = {
      min: Math.min(...ratings),
      max: Math.max(...ratings),
    };
  });

  return groups;
}

function generateRoundRobinRounds(teams) {
  if (teams.length < 2) {
    return [];
  }

  const list = teams.map((team, index) => ({
    ...team,
    slot: index,
  }));

  if (list.length % 2 !== 0) {
    list.push({
      teamKey: "bye",
      name: "BYE",
      slot: list.length,
      isBye: true,
    });
  }

  const teamCount = list.length;
  const roundCount = teamCount - 1;
  const rounds = [];

  for (let round = 0; round < roundCount; round += 1) {
    const pairings = [];

    for (let i = 0; i < teamCount / 2; i += 1) {
      const home = list[i];
      const away = list[teamCount - 1 - i];

      if (!home.isBye && !away.isBye) {
        pairings.push({ home, away });
      }
    }

    rounds.push(pairings);

    const fixed = list[0];
    const rotating = list.slice(1);
    rotating.unshift(rotating.pop());
    list.splice(1, rotating.length, ...rotating);
    list[0] = fixed;
  }

  return rounds;
}

function getMatchTeamKeys(match) {
  return [match.homeTeamKey, match.awayTeamKey].filter(Boolean);
}

function canScheduleMatch(match, nextSlot, lastPlayedSlot, minGap) {
  return getMatchTeamKeys(match).every((teamKey) => {
    const lastSlot = lastPlayedSlot.get(teamKey);
    if (lastSlot === undefined) return true;
    return nextSlot - lastSlot - 1 >= minGap;
  });
}

function orderMatchesWithCooldown(matches, minGap = 2) {
  if (matches.length <= 1) return matches;

  const buildOrder = (gap) => {
    const remaining = [...matches];
    const ordered = [];
    const lastPlayed = new Map();

    while (remaining.length > 0) {
      const pickIndex = remaining.findIndex((match) =>
        canScheduleMatch(match, ordered.length, lastPlayed, gap),
      );

      if (pickIndex === -1) return null;

      const [match] = remaining.splice(pickIndex, 1);
      ordered.push(match);
      getMatchTeamKeys(match).forEach((teamKey) => {
        lastPlayed.set(teamKey, ordered.length - 1);
      });
    }

    return ordered;
  };

  const preferredGap = Math.max(1, minGap);
  return buildOrder(preferredGap) || buildOrder(1) || matches;
}

function interleaveGroupSchedules(groupSchedules) {
  const maxLength = Math.max(0, ...groupSchedules.map((schedule) => schedule.length));
  const interleaved = [];

  for (let index = 0; index < maxLength; index += 1) {
    groupSchedules.forEach((schedule) => {
      if (schedule[index]) interleaved.push(schedule[index]);
    });
  }

  return interleaved;
}

function buildGroupSchedule(group, minMatchesBetween = 2) {
  const teams = group.teams || [];
  const rounds = generateRoundRobinRounds(teams);
  const matches = [];

  rounds.forEach((pairings, roundIndex) => {
    pairings.forEach((pairing, pairingIndex) => {
      matches.push({
        matchKey: `${group.name}-r${roundIndex + 1}-m${pairingIndex + 1}`,
        groupName: group.name,
        stage: "group",
        roundNumber: roundIndex + 1,
        slotOrder: 0,
        isRestRound: false,
        status: "pending",
        label: `Group ${group.name} · R${roundIndex + 1}`,
        homeTeamKey: pairing.home.teamKey,
        awayTeamKey: pairing.away.teamKey,
        homeTeamName: pairing.home.name,
        awayTeamName: pairing.away.name,
        homeCombinedRating: pairing.home.combinedRating,
        awayCombinedRating: pairing.away.combinedRating,
      });
    });
  });

  return orderMatchesWithCooldown(matches, minMatchesBetween).map((match, index) => ({
    ...match,
    slotOrder: index,
  }));
}

function nextPowerOfTwo(n) {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

function bracketRoundLabel(teamsInRound) {
  if (teamsInRound <= 2) return "Final";
  if (teamsInRound <= 4) return "Semi-final";
  if (teamsInRound <= 8) return "Quarter-final";
  return `Round of ${teamsInRound}`;
}

/**
 * Build a single-elimination bracket from seeded teams (best first).
 * Pads with BYEs to the next power of two. First-round byes auto-advance.
 */
function buildKnockoutBracket(seededTeams, {
  stage = "main",
  matchKeyPrefix = "main",
  startingEventRound = 1,
  courts = DEFAULT_COURTS,
} = {}) {
  const seeds = [...seededTeams].filter(Boolean);
  if (seeds.length < 2) {
    return { matches: [], rounds: 0 };
  }

  const size = nextPowerOfTwo(seeds.length);
  const slots = Array.from({ length: size }, (_, i) => seeds[i] || null);
  // Standard seeding: 1 vs N, 2 vs N-1… already approximately ordered; pair i with size-1-i
  const matches = [];
  let eventRound = startingEventRound;
  let roundTeams = slots.map((team, index) => (
    team
      ? { ...team, seed: index + 1 }
      : { teamKey: `bye-${stage}-s${index + 1}`, name: "BYE", isBye: true, seed: index + 1 }
  ));

  let roundNumber = 1;
  while (roundTeams.length >= 2) {
    const label = bracketRoundLabel(roundTeams.length);
    const nextRound = [];
    const courtCount = Math.max(1, courts);
    let courtNumber = 1;

    for (let i = 0; i < roundTeams.length; i += 2) {
      const home = roundTeams[i];
      const away = roundTeams[i + 1];
      const matchIndex = (i / 2) + 1;
      const matchKey = `${matchKeyPrefix}-r${roundNumber}-m${matchIndex}`;

      const homeIsBye = Boolean(home?.isBye);
      const awayIsBye = Boolean(away?.isBye);

      if (homeIsBye && awayIsBye) {
        nextRound.push({
          teamKey: `tbd-${matchKey}`,
          name: "TBD",
          isTbd: true,
          fromMatchKey: matchKey,
        });
        continue;
      }

      if (homeIsBye || awayIsBye) {
        const winner = homeIsBye ? away : home;
        nextRound.push({ ...winner, fromMatchKey: matchKey, viaBye: true });
        // Record bye as completed for transparency
        matches.push({
          matchKey,
          groupName: stage === "main" ? "Main Draw" : "Consolation",
          stage,
          roundNumber,
          slotOrder: matches.length,
          isRestRound: false,
          status: "completed",
          label: `${label} (BYE)`,
          homeTeamKey: homeIsBye ? null : home.teamKey,
          awayTeamKey: awayIsBye ? null : away.teamKey,
          homeTeamName: homeIsBye ? "BYE" : home.name,
          awayTeamName: awayIsBye ? "BYE" : away.name,
          homeCombinedRating: homeIsBye ? null : home.combinedRating,
          awayCombinedRating: awayIsBye ? null : away.combinedRating,
          eventRound,
          courtNumber: null,
          homeSets: [],
          awaySets: [],
          homePlayers: [],
          awayPlayers: [],
          completedAt: new Date(),
        });
        continue;
      }

      matches.push({
        matchKey,
        groupName: stage === "main" ? "Main Draw" : "Consolation",
        stage,
        roundNumber,
        slotOrder: matches.length,
        isRestRound: false,
        status: "pending",
        label,
        homeTeamKey: home.teamKey,
        awayTeamKey: away.teamKey,
        homeTeamName: home.name,
        awayTeamName: away.name,
        homeCombinedRating: home.combinedRating ?? null,
        awayCombinedRating: away.combinedRating ?? null,
        eventRound,
        courtNumber,
        homeSets: [],
        awaySets: [],
        homePlayers: (home.members || []).map((m) => ({
          userId: m.userId,
          name: m.username,
          playerId: m.playerId ?? null,
          rating: m.rating ?? null,
        })),
        awayPlayers: (away.members || []).map((m) => ({
          userId: m.userId,
          name: m.username,
          playerId: m.playerId ?? null,
          rating: m.rating ?? null,
        })),
      });

      nextRound.push({
        teamKey: `tbd-${matchKey}`,
        name: "TBD",
        isTbd: true,
        fromMatchKey: matchKey,
        members: [],
      });

      courtNumber += 1;
      if (courtNumber > courtCount) {
        courtNumber = 1;
        eventRound += 1;
      }
    }

    roundTeams = nextRound;
    roundNumber += 1;
    eventRound += 1;
  }

  return { matches, rounds: roundNumber - 1 };
}

/**
 * From group standings rows (best first per group), build main + consolation brackets.
 * advancePerGroup: how many finishers from each group go to main draw (default 2).
 */
function buildEliminationBracketsFromStandings(standingsByGroup, teamMap, {
  advancePerGroup = 2,
  courts = DEFAULT_COURTS,
  startingEventRound = 1,
} = {}) {
  const advance = Math.max(1, Number(advancePerGroup) || 2);
  const mainSeeds = [];
  const consolationSeeds = [];

  (standingsByGroup || []).forEach((group) => {
    const rows = group.standings || [];
    rows.forEach((row, index) => {
      const teamKey = row.teamKey;
      const team = teamMap.get(teamKey) || {
        teamKey,
        name: row.teamName || row.name || teamKey,
        combinedRating: row.combinedRating ?? row.rating ?? 0,
        members: row.members || [],
      };
      if (index < advance) {
        mainSeeds.push(team);
      } else {
        consolationSeeds.push(team);
      }
    });
  });

  // Cross-group snake for fairer main: already collected group-by-group; re-sort lightly by rating
  mainSeeds.sort((a, b) => (b.combinedRating || 0) - (a.combinedRating || 0));
  consolationSeeds.sort((a, b) => (b.combinedRating || 0) - (a.combinedRating || 0));

  const main = buildKnockoutBracket(mainSeeds, {
    stage: "main",
    matchKeyPrefix: "main",
    startingEventRound,
    courts,
  });

  const consolationStart = startingEventRound + Math.max(main.rounds, 1);
  const consolation = buildKnockoutBracket(consolationSeeds, {
    stage: "consolation",
    matchKeyPrefix: "cons",
    startingEventRound: consolationStart,
    courts,
  });

  return {
    matches: [...main.matches, ...consolation.matches],
    mainTeamCount: mainSeeds.length,
    consolationTeamCount: consolationSeeds.length,
    advancePerGroup: advance,
  };
}

function deriveLeagueStatus(participantCount, maxParticipants, teamCount) {
  if (participantCount >= maxParticipants) {
    return "ready";
  }

  if (teamCount >= 2) {
    return "forming";
  }

  return "open";
}

function shuffleInPlace(list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

function isGroupStageMatch(match) {
  if (!match || match.isRestRound) return false;
  if (match.stage === "main" || match.stage === "consolation") return false;
  return match.stage === "group" || !match.stage;
}

function isGroupStageComplete(league) {
  const groupMatches = (league.matches || []).filter(isGroupStageMatch);
  if (!groupMatches.length) return false;
  return groupMatches.every((match) => match.status === "completed");
}

function hasEliminationBracket(league) {
  return (league.matches || []).some(
    (match) => match.stage === "main" || match.stage === "consolation",
  );
}

/**
 * After all group matches are scored, append main + consolation brackets.
 * Idempotent if brackets already exist.
 */
function appendEliminationBrackets(league, standingsByGroup) {
  if (!league || hasEliminationBracket(league)) {
    return { applied: false, reason: "already_present" };
  }
  if (!isGroupStageComplete(league)) {
    return { applied: false, reason: "group_incomplete" };
  }

  const teamMap = new Map((league.teams || []).map((team) => [team.teamKey, team]));
  // Prefer teamKey on standings; if only player-based standings, map via group.teams order
  const normalized = (standingsByGroup || []).map((group) => {
    const leagueGroup = (league.groups || []).find((g) => g.name === group.groupName);
    const standings = (group.standings || []).map((row, index) => {
      if (row.teamKey) return row;
      const fromGroup = leagueGroup?.teams?.[index];
      return {
        ...row,
        teamKey: row.teamKey || fromGroup?.teamKey,
        teamName: row.teamName || row.name || fromGroup?.name,
        members: row.members || fromGroup?.members || [],
        combinedRating: row.combinedRating ?? fromGroup?.combinedRating ?? row.rating,
      };
    }).filter((row) => row.teamKey);
    // If standings lack teamKeys, fall back to group team order (rating already seeded)
    if (!standings.length && leagueGroup?.teams?.length) {
      return {
        groupName: group.groupName,
        standings: leagueGroup.teams.map((team) => ({
          teamKey: team.teamKey,
          teamName: team.name,
          members: team.members,
          combinedRating: team.combinedRating,
        })),
      };
    }
    return { groupName: group.groupName, standings };
  });

  const maxGroupEventRound = Math.max(
    0,
    ...(league.matches || []).filter(isGroupStageMatch).map((m) => m.eventRound || 1),
  );
  const courts = resolveCourts(league);
  const advancePerGroup = Number(league.options?.advancePerGroup) > 0
    ? Number(league.options.advancePerGroup)
    : 2;

  const bracket = buildEliminationBracketsFromStandings(normalized, teamMap, {
    advancePerGroup,
    courts,
    startingEventRound: maxGroupEventRound + 1,
  });

  if (!bracket.matches.length) {
    return { applied: false, reason: "not_enough_teams" };
  }

  league.matches = [...(league.matches || []), ...bracket.matches];
  league.structureMeta = {
    ...(league.structureMeta || {}),
    matchCount: league.matches.length,
    bracket: {
      advancePerGroup,
      mainTeamCount: bracket.mainTeamCount,
      consolationTeamCount: bracket.consolationTeamCount,
      generatedAt: new Date(),
    },
    lastSyncedAt: new Date(),
  };
  league.status = "in_progress";
  return { applied: true, added: bracket.matches.length };
}

/**
 * When a knockout match completes, fill TBD slots that reference it.
 */
function propagateBracketWinner(league, completedMatch) {
  if (!completedMatch || completedMatch.status !== "completed") return false;
  if (completedMatch.stage !== "main" && completedMatch.stage !== "consolation") return false;

  const homeSets = completedMatch.homeSets || [];
  const awaySets = completedMatch.awaySets || [];
  let homeWins = 0;
  let awayWins = 0;
  for (let i = 0; i < Math.max(homeSets.length, awaySets.length); i += 1) {
    const h = Number(homeSets[i] || 0);
    const a = Number(awaySets[i] || 0);
    if (h > a) homeWins += 1;
    else if (a > h) awayWins += 1;
  }
  const winnerIsHome = homeWins >= awayWins;
  const winnerKey = winnerIsHome ? completedMatch.homeTeamKey : completedMatch.awayTeamKey;
  const winnerName = winnerIsHome ? completedMatch.homeTeamName : completedMatch.awayTeamName;
  const winnerPlayers = winnerIsHome ? completedMatch.homePlayers : completedMatch.awayPlayers;
  const winnerRating = winnerIsHome
    ? completedMatch.homeCombinedRating
    : completedMatch.awayCombinedRating;

  if (!winnerKey) return false;

  const tbdKey = `tbd-${completedMatch.matchKey}`;
  let changed = false;

  (league.matches || []).forEach((match) => {
    if (match.homeTeamKey === tbdKey) {
      match.homeTeamKey = winnerKey;
      match.homeTeamName = winnerName;
      match.homePlayers = winnerPlayers || [];
      match.homeCombinedRating = winnerRating ?? null;
      changed = true;
    }
    if (match.awayTeamKey === tbdKey) {
      match.awayTeamKey = winnerKey;
      match.awayTeamName = winnerName;
      match.awayPlayers = winnerPlayers || [];
      match.awayCombinedRating = winnerRating ?? null;
      changed = true;
    }
  });

  return changed;
}

async function syncLeagueStructure(league, User) {
  const { getEventOptions } = require("../utils/eventOptions");
  const eventOptions = getEventOptions(league);
  const capacity = getLeagueCapacity(league.type, resolveMaxParticipants(league, null) || league.maxParticipants);
  const joinedUsers = Array.isArray(league.joinedUsers) ? league.joinedUsers : [];
  const mainRoster = joinedUsers.filter((member) => !member.isWaitlisted && member.checkedIn);
  const cappedRoster = mainRoster.slice(0, capacity.maxParticipants);
  const overflowFromCap = mainRoster.slice(capacity.maxParticipants);
  const userIds = cappedRoster.map((member) => member.userId);
  const groupingBasis = eventOptions.fullyMixedMixer
    ? "score"
    : (league.groupingBasis || "score");
  const userDocs = userIds.length > 0
    ? await User.find({ _id: { $in: userIds } }).select("firstName lastName fullName email experience rating age playerId")
    : [];

  const participants = buildParticipantProfiles(cappedRoster, userDocs, groupingBasis);
  if (eventOptions.fullyMixedMixer) {
    shuffleInPlace(participants);
    participants.forEach((participant) => {
      participant.rating = 1000;
    });
  }

  const usesPartnerPairs = PARTNER_FORMATS.has(league.eventFormat);

  let builtTeams;
  let waitlistedPlayers;

  if (usesPartnerPairs) {
    const partnerResult = buildTeamsFromPartnerPairs(cappedRoster, capacity.playersPerTeam);
    builtTeams = partnerResult.teams;
    waitlistedPlayers = partnerResult.waitlistedPlayers;
  } else {
    const teamResult = buildTeams(participants, capacity.playersPerTeam);
    builtTeams = teamResult.teams;
    waitlistedPlayers = teamResult.waitlistedPlayers;
  }

  if (eventOptions.fullyMixedMixer) {
    shuffleInPlace(builtTeams);
    builtTeams.forEach((team) => {
      team.combinedRating = 1000;
    });
  }

  const layoutOverrides = {};
  if (Number(league.groupCount) > 0) layoutOverrides.groupCount = Number(league.groupCount);
  if (Number(league.teamsPerGroup) > 0 && !(Number(league.groupCount) > 0)) {
    layoutOverrides.teamsPerGroup = Number(league.teamsPerGroup);
  }

  const layout = resolveDynamicGroups(builtTeams.length, layoutOverrides);
  const groups = assignGroups(builtTeams, layout.groupCount, layout.teamsPerGroup);
  const teams = groups.flatMap((group) => group.teams);
  const teamMap = new Map(teams.map((team) => [team.teamKey, team]));
  const minMatchesBetween = Math.max(1, league.minMatchesBetween ?? 2);
  const groupSchedules = groups.map((group) => buildGroupSchedule(group, minMatchesBetween));
  const interleaved = interleaveGroupSchedules(groupSchedules).map((match, index) => ({
    ...match,
    slotOrder: index,
  }));
  const courts = resolveCourts(league);
  const matches = limitMatchesToTimeWindow(
    batchMatchesWithCourts(interleaved, courts, teamMap),
  );

  league.maxParticipants = capacity.maxParticipants;
  league.groupCount = layout.groupCount;
  league.teamsPerGroup = layout.teamsPerGroup;
  league.playersPerTeam = capacity.playersPerTeam;
  league.groups = groups;
  league.teams = teams;
  league.matches = matches;
  league.waitlistedPlayers = [
    ...overflowFromCap.map((player) => ({
      userId: player.userId,
      username: player.username,
      email: player.email,
      rating: player.rating,
    })),
    ...waitlistedPlayers.map((player) => ({
      userId: player.userId,
      username: player.username,
      email: player.email,
      rating: player.rating,
    })),
  ];
  league.structureMeta = {
    participantCount: participants.length,
    teamCount: teams.length,
    matchCount: matches.length,
    restRoundCount: 0,
    bracket: {
      planned: true,
      advancePerGroup: Number(league.options?.advancePerGroup) > 0
        ? Number(league.options.advancePerGroup)
        : 2,
      note: "Main + consolation brackets generate when group stage completes",
    },
    lastSyncedAt: new Date(),
  };
  league.currentRound = 1;
  league.status = teams.length > 0 ? "in_progress" : deriveLeagueStatus(
    participants.length,
    capacity.maxParticipants,
    teams.length,
  );
  league.groupsGenerated = teams.length > 0;

  const { applyScheduledEventEnd } = require("../utils/eventDisplay");
  applyScheduledEventEnd(league);

  return league;
}

module.exports = {
  GROUP_NAMES: buildGroupNames(DEFAULT_GROUP_COUNT),
  groupNameForIndex,
  buildGroupNames,
  getLeagueCapacity,
  resolveDynamicGroups,
  resolvePlayerRating,
  orderMatchesWithCooldown,
  buildTeams,
  buildTeamsFromPartnerPairs,
  assignGroups,
  generateRoundRobinRounds,
  buildGroupSchedule,
  buildKnockoutBracket,
  buildEliminationBracketsFromStandings,
  appendEliminationBrackets,
  propagateBracketWinner,
  isGroupStageComplete,
  hasEliminationBracket,
  batchMatchesWithCourts,
  syncLeagueStructure,
};
