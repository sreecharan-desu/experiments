const { serializeProposal } = require("./scoreProposal");
const {
  isScoringClosed,
  hasEventStarted,
  formatStartsInLabel,
} = require("./eventDisplay");

const getTotalEventRounds = (matches = []) => {
  if (!matches.length) return 0;
  return Math.max(...matches.map((match) => match.eventRound || 1));
};

const getMatchesForRound = (matches = [], round) => (
  matches.filter((match) => match.eventRound === round && !match.isRestRound)
);

const getPlayerIdsInRound = (matches) => {
  const ids = new Set();
  matches.forEach((match) => {
    (match.homePlayers || []).forEach((player) => ids.add(String(player.userId)));
    (match.awayPlayers || []).forEach((player) => ids.add(String(player.userId)));
  });
  return ids;
};

const ensurePlayerStat = (stats, player) => {
  const key = String(player.userId);
  if (!stats.has(key)) {
    stats.set(key, {
      userId: player.userId,
      name: player.name || player.username,
      playerId: player.playerId ?? null,
      rating: player.rating ?? null,
      wins: 0,
      losses: 0,
      pointsFor: 0,
      pointsAgainst: 0,
      restedCount: 0,
    });
  }
  return stats.get(key);
};

const sortPlayerStandings = (entries) => (
  [...entries]
    .map((entry) => ({
      ...entry,
      pointDiff: entry.pointsFor - entry.pointsAgainst,
    }))
    .sort((a, b) => (
      b.wins - a.wins
      || a.losses - b.losses
      || b.pointDiff - a.pointDiff
      || b.pointsFor - a.pointsFor
      || String(a.name || "").localeCompare(String(b.name || ""))
    ))
    .map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }))
);

/** Apply completed match results into a per-player stats map. */
const applyMatchToPlayerStats = (stats, match) => {
  if (match.status !== "completed") return;
  const homeSets = match.homeSets || [];
  const awaySets = match.awaySets || [];
  const homeWins = homeSets.reduce((sum, score, index) => {
    const away = awaySets[index] ?? 0;
    return sum + (score > away ? 1 : 0);
  }, 0);
  const awayWins = awaySets.reduce((sum, score, index) => {
    const home = homeSets[index] ?? 0;
    return sum + (score > home ? 1 : 0);
  }, 0);
  const homePoints = homeSets.reduce((sum, score) => sum + Number(score || 0), 0);
  const awayPoints = awaySets.reduce((sum, score) => sum + Number(score || 0), 0);
  const homeWon = homeWins > awayWins;

  (match.homePlayers || []).forEach((player) => {
    const entry = ensurePlayerStat(stats, player);
    entry.pointsFor += homePoints;
    entry.pointsAgainst += awayPoints;
    if (homeWon) entry.wins += 1;
    else entry.losses += 1;
  });
  (match.awayPlayers || []).forEach((player) => {
    const entry = ensurePlayerStat(stats, player);
    entry.pointsFor += awayPoints;
    entry.pointsAgainst += homePoints;
    if (!homeWon) entry.wins += 1;
    else entry.losses += 1;
  });
};

/**
 * UBR-style standings: per player (not per team), ranked within each group.
 * Falls back to a single overall table when groups are missing.
 */
const buildStandingsByGroup = (league) => {
  const matches = league.matches || [];
  const groups = league.groups || [];

  const groupOrder = groups.length
    ? groups.map((group) => group.name)
    : [...new Set(matches.map((match) => match.groupName).filter(Boolean))];

  if (!groupOrder.length) {
    const stats = new Map();
    (league.joinedUsers || [])
      .filter((member) => !member.isWaitlisted)
      .forEach((member) => {
        ensurePlayerStat(stats, {
          userId: member.userId,
          name: member.username,
          playerId: member.playerId,
          rating: member.rating,
        });
      });

    const totalRounds = getTotalEventRounds(matches);
    for (let round = 1; round <= totalRounds; round += 1) {
      const roundMatches = getMatchesForRound(matches, round);
      const playingIds = getPlayerIdsInRound(roundMatches);
      stats.forEach((entry, userId) => {
        if (!playingIds.has(userId)) entry.restedCount += 1;
      });
      roundMatches.forEach((match) => applyMatchToPlayerStats(stats, match));
    }

    return [{
      groupName: null,
      standings: sortPlayerStandings(stats.values()),
    }];
  }

  return groupOrder.map((groupName) => {
    const stats = new Map();
    const group = groups.find((entry) => entry.name === groupName);
    (group?.teams || []).forEach((team) => {
      (team.members || []).forEach((member) => {
        ensurePlayerStat(stats, {
          userId: member.userId,
          name: member.username || member.name,
          playerId: member.playerId,
          rating: member.rating,
        });
      });
    });

    // Seed from matches if group.teams is empty/missing members
    matches
      .filter((match) => match.groupName === groupName)
      .forEach((match) => {
        [...(match.homePlayers || []), ...(match.awayPlayers || [])].forEach((player) => {
          ensurePlayerStat(stats, player);
        });
      });

    const groupMatches = matches.filter((match) => match.groupName === groupName);
    const totalRounds = getTotalEventRounds(groupMatches);
    for (let round = 1; round <= totalRounds; round += 1) {
      const roundMatches = getMatchesForRound(groupMatches, round);
      const playingIds = getPlayerIdsInRound(roundMatches);
      stats.forEach((entry, userId) => {
        if (!playingIds.has(userId)) entry.restedCount += 1;
      });
      roundMatches.forEach((match) => applyMatchToPlayerStats(stats, match));
    }

    return {
      groupName,
      standings: sortPlayerStandings(stats.values()),
    };
  });
};


/**
 * Team standings within each group (for elimination seeding).
 * Ranked by wins, then point diff, then combined rating.
 */
const buildTeamStandingsByGroup = (league) => {
  const matches = (league.matches || []).filter((match) => {
    if (match.isRestRound) return false;
    if (match.stage === "main" || match.stage === "consolation") return false;
    return true;
  });
  const groups = league.groups || [];
  const groupOrder = groups.length
    ? groups.map((group) => group.name)
    : [...new Set(matches.map((match) => match.groupName).filter(Boolean))];

  const rankTeams = (stats) => [...stats.values()].sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    const aDiff = a.pointsFor - a.pointsAgainst;
    const bDiff = b.pointsFor - b.pointsAgainst;
    if (bDiff !== aDiff) return bDiff - aDiff;
    return (b.combinedRating || 0) - (a.combinedRating || 0);
  }).map((row, index) => ({ ...row, rank: index + 1 }));

  return groupOrder.map((groupName) => {
    const stats = new Map();
    const group = groups.find((entry) => entry.name === groupName);
    (group?.teams || []).forEach((team) => {
      stats.set(team.teamKey, {
        teamKey: team.teamKey,
        teamName: team.name,
        name: team.name,
        members: team.members || [],
        combinedRating: team.combinedRating || 0,
        wins: 0,
        losses: 0,
        pointsFor: 0,
        pointsAgainst: 0,
      });
    });

    matches
      .filter((match) => match.groupName === groupName && match.status === "completed")
      .forEach((match) => {
        const homeKey = match.homeTeamKey;
        const awayKey = match.awayTeamKey;
        if (!homeKey || !awayKey) return;
        if (!stats.has(homeKey)) {
          stats.set(homeKey, {
            teamKey: homeKey,
            teamName: match.homeTeamName || homeKey,
            name: match.homeTeamName || homeKey,
            members: match.homePlayers || [],
            combinedRating: match.homeCombinedRating || 0,
            wins: 0,
            losses: 0,
            pointsFor: 0,
            pointsAgainst: 0,
          });
        }
        if (!stats.has(awayKey)) {
          stats.set(awayKey, {
            teamKey: awayKey,
            teamName: match.awayTeamName || awayKey,
            name: match.awayTeamName || awayKey,
            members: match.awayPlayers || [],
            combinedRating: match.awayCombinedRating || 0,
            wins: 0,
            losses: 0,
            pointsFor: 0,
            pointsAgainst: 0,
          });
        }
        const home = stats.get(homeKey);
        const away = stats.get(awayKey);
        const homeSets = match.homeSets || [];
        const awaySets = match.awaySets || [];
        let homeWins = 0;
        let awayWins = 0;
        let homePoints = 0;
        let awayPoints = 0;
        for (let i = 0; i < Math.max(homeSets.length, awaySets.length); i += 1) {
          const h = Number(homeSets[i] || 0);
          const a = Number(awaySets[i] || 0);
          homePoints += h;
          awayPoints += a;
          if (h > a) homeWins += 1;
          else if (a > h) awayWins += 1;
        }
        home.pointsFor += homePoints;
        home.pointsAgainst += awayPoints;
        away.pointsFor += awayPoints;
        away.pointsAgainst += homePoints;
        if (homeWins >= awayWins) {
          home.wins += 1;
          away.losses += 1;
        } else {
          away.wins += 1;
          home.losses += 1;
        }
      });

    return {
      groupName,
      standings: rankTeams(stats),
    };
  });
};

/** Flat per-player standings across all groups (for APIs that expect a single list). */
const buildStandings = (league) => {
  const byGroup = buildStandingsByGroup(league);
  if (byGroup.length === 1 && !byGroup[0].groupName) {
    return byGroup[0].standings;
  }
  return sortPlayerStandings(
    byGroup.flatMap((group) => group.standings.map((row) => ({
      ...row,
      groupName: group.groupName,
      rank: undefined,
    }))),
  );
};

const teamKeyFromPlayers = (players = []) => (
  [...players].map((player) => String(player.userId)).sort().join("|")
);

const formatTeamPlayers = (players = []) => (
  players.map((player) => {
    const name = player.name || player.username || "Player";
    const id = player.playerId ?? player.rating;
    return id != null ? `${name} (${id})` : name;
  }).join(" & ")
);

const readMatchScores = (match) => {
  const proposal = match.scoreProposal || {};
  const pending = proposal.status === "pending" || proposal.status === "rejected";
  if (pending && proposal.proposedHomeSets?.length) {
    const home = proposal.proposedHomeSets[0];
    const away = proposal.proposedAwaySets[0];
    if (home == null || away == null) return null;
    return { home, away, pending: true, completed: false };
  }
  const home = match.homeSets?.[0];
  const away = match.awaySets?.[0];
  if (home == null || away == null) return null;
  return {
    home,
    away,
    pending: false,
    completed: match.status === "completed",
  };
};

/** UBR-style matrix: one row per player; match scores copy to every player on that side. */
const buildIndividualResultsForMatches = (matches = []) => {
  const sorted = [...matches]
    .filter((match) => !match.isRestRound)
    .sort((a, b) => (
      (a.eventRound || 1) - (b.eventRound || 1)
      || (a.slotOrder || 0) - (b.slotOrder || 0)
      || (a.courtNumber || 0) - (b.courtNumber || 0)
    ));

  const playerMap = new Map();
  const ensurePlayer = (player) => {
    const key = String(player.userId);
    if (!playerMap.has(key)) {
      playerMap.set(key, {
        teamKey: key,
        userId: player.userId,
        players: [{
          userId: player.userId,
          name: player.name || player.username || "Player",
          playerId: player.playerId ?? null,
          rating: player.rating ?? null,
        }],
        cells: {},
      });
    }
    return playerMap.get(key);
  };

  sorted.forEach((match, index) => {
    const matchNumber = index + 1;
    const scores = readMatchScores(match);
    [...(match.homePlayers || []), ...(match.awayPlayers || [])].forEach((player) => {
      if (player?.userId) ensurePlayer(player);
    });
    if (!scores) return;

    const cellBase = {
      matchKey: match.matchKey,
      eventRound: match.eventRound,
      courtNumber: match.courtNumber,
    };
    (match.homePlayers || []).forEach((player) => {
      if (!player?.userId) return;
      ensurePlayer(player).cells[matchNumber] = {
        ...cellBase,
        text: `${scores.home}-${scores.away}`,
        completed: scores.completed,
        pending: scores.pending,
      };
    });
    (match.awayPlayers || []).forEach((player) => {
      if (!player?.userId) return;
      ensurePlayer(player).cells[matchNumber] = {
        ...cellBase,
        text: `${scores.away}-${scores.home}`,
        completed: scores.completed,
        pending: scores.pending,
      };
    });
  });

  const teams = [...playerMap.values()]
    .sort((a, b) => (
      (Number(b.players[0]?.rating) || 0) - (Number(a.players[0]?.rating) || 0)
      || String(a.players[0]?.name || "").localeCompare(String(b.players[0]?.name || ""))
    ))
    .map((entry, index) => ({
      ...entry,
      rowNumber: index + 1,
      label: `#${index + 1}. ${formatTeamPlayers(entry.players)}`,
      hasCompleted: Object.values(entry.cells).some((cell) => cell.completed),
    }));

  return {
    matchCount: sorted.length,
    matches: sorted.map((match, index) => ({
      matchNumber: index + 1,
      label: `Match ${index + 1}`,
      matchKey: match.matchKey,
      eventRound: match.eventRound,
      courtNumber: match.courtNumber,
    })),
    teams,
  };
};

const buildIndividualResultsByGroup = (league) => {
  const matches = league.matches || [];
  const groups = league.groups || [];
  const groupOrder = groups.length
    ? groups.map((group) => group.name)
    : [...new Set(matches.map((match) => match.groupName).filter(Boolean))];

  if (!groupOrder.length) {
    return [{
      groupName: null,
      ...buildIndividualResultsForMatches(matches),
    }];
  }

  return groupOrder.map((groupName) => ({
    groupName,
    ...buildIndividualResultsForMatches(matches.filter((match) => match.groupName === groupName)),
  }));
};

/** Team-level W/L across all completed matches (doubles pairs). */
const buildTeamLeaderboard = (league) => {
  const matches = (league.matches || []).filter((match) => !match.isRestRound);
  const stats = new Map();

  const ensureTeam = (players = []) => {
    const key = teamKeyFromPlayers(players);
    if (!stats.has(key)) {
      stats.set(key, {
        teamKey: key,
        players: (players || []).map((player) => ({
          userId: player.userId,
          name: player.name || player.username || "Player",
          playerId: player.playerId ?? null,
          rating: player.rating ?? null,
        })),
        wins: 0,
        losses: 0,
        pointsFor: 0,
        pointsAgainst: 0,
        matchesPlayed: 0,
      });
    }
    return stats.get(key);
  };

  matches
    .filter((match) => match.status === "completed")
    .forEach((match) => {
      const homeScore = Number(match.homeSets?.[0]);
      const awayScore = Number(match.awaySets?.[0]);
      if (!Number.isFinite(homeScore) || !Number.isFinite(awayScore)) return;

      const home = ensureTeam(match.homePlayers || []);
      const away = ensureTeam(match.awayPlayers || []);
      home.pointsFor += homeScore;
      home.pointsAgainst += awayScore;
      away.pointsFor += awayScore;
      away.pointsAgainst += homeScore;
      home.matchesPlayed += 1;
      away.matchesPlayed += 1;

      if (homeScore > awayScore) {
        home.wins += 1;
        away.losses += 1;
      } else if (awayScore > homeScore) {
        away.wins += 1;
        home.losses += 1;
      }
    });

  const entries = [...stats.values()]
    .filter((team) => team.matchesPlayed > 0)
    .map((team) => ({
      ...team,
      pointDiff: team.pointsFor - team.pointsAgainst,
    }))
    .sort((a, b) => (
      b.wins - a.wins
      || a.losses - b.losses
      || b.pointDiff - a.pointDiff
      || b.pointsFor - a.pointsFor
    ))
    .map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }));

  const eventCompleted = String(league.status || "").toLowerCase() === "completed";
  const topEntry = entries[0];
  const winnerKeys = new Set();

  if (eventCompleted && topEntry && topEntry.wins > 0) {
    entries
      .filter((entry) => (
        entry.wins === topEntry.wins
        && entry.losses === topEntry.losses
        && entry.pointDiff === topEntry.pointDiff
        && entry.pointsFor === topEntry.pointsFor
      ))
      .forEach((entry) => winnerKeys.add(entry.teamKey));
  }

  const withWinnerFlag = entries.map((entry) => ({
    ...entry,
    isWinner: eventCompleted && winnerKeys.has(entry.teamKey),
  }));

  return {
    eventCompleted,
    entries: withWinnerFlag,
    winners: withWinnerFlag.filter((entry) => entry.isWinner),
  };
};

const buildSchedulePayload = (league, round, currentUserId, isAdmin = false) => {
  const matches = league.matches || [];
  const totalRounds = getTotalEventRounds(matches);
  const currentRound = league.currentRound || 1;
  const requestedRound = Number(round) || currentRound;
  const roundMatches = getMatchesForRound(matches, requestedRound)
    .sort((a, b) => (a.courtNumber || 0) - (b.courtNumber || 0));

  const playingIds = getPlayerIdsInRound(roundMatches);
  const restingPlayers = (league.joinedUsers || [])
    .filter((member) => !member.isWaitlisted && !playingIds.has(String(member.userId)))
    .map((member) => ({
      userId: member.userId,
      name: member.username,
      playerId: member.playerId ?? null,
      rating: member.rating ?? null,
    }));

  const standingsByGroup = buildStandingsByGroup(league);
  const teamLeaderboard = buildTeamLeaderboard(league);

  const courts = roundMatches.map((match) => ({
    courtNumber: match.courtNumber,
    match: {
      matchKey: match.matchKey,
      groupName: match.groupName,
      status: match.status,
      slotOrder: match.slotOrder ?? 0,
      homePlayers: match.homePlayers || [],
      awayPlayers: match.awayPlayers || [],
      homeSets: match.homeSets || [],
      awaySets: match.awaySets || [],
      homeTeamName: match.homeTeamName,
      awayTeamName: match.awayTeamName,
      scoreProposal: serializeProposal(match, currentUserId),
    },
  }));

  const eventStarted = hasEventStarted(league);
  const eventCompleted = isScoringClosed(league);
  const startsInLabel = formatStartsInLabel(league);
  // Players score only while live. Admin can still enter after the session ends.
  const scoringOpen = eventStarted && (!eventCompleted || isAdmin);
  const canEnterScores = Boolean(isAdmin && scoringOpen && (requestedRound === currentRound || isAdmin));
  const canProposeScores = Boolean(scoringOpen && (requestedRound === currentRound || isAdmin));
  const canGoLive = Boolean(
    isAdmin
    && league.groupsGenerated
    && !eventStarted
    && !eventCompleted,
  );

  let statusLine;
  if (String(league.status || "").toLowerCase() === "completed" || eventCompleted) {
    statusLine = totalRounds > 1
      ? `Event complete — all ${totalRounds} rounds finished.`
      : "Event complete — all matches finished.";
  } else if (!eventStarted) {
    statusLine = startsInLabel
      ? `Starts in ${startsInLabel} — Round ${currentRound} of ${totalRounds} ready.`
      : `Waiting to start — Round ${currentRound} of ${totalRounds} ready.`;
  } else if (requestedRound !== currentRound) {
    statusLine = `Viewing Round ${requestedRound}. Live play is in Round ${currentRound}.`;
  } else {
    statusLine = `Live now — Round ${currentRound} of ${totalRounds}.`;
  }

  return {
    currentRound,
    totalRounds,
    round: requestedRound,
    statusLine,
    courts,
    restingPlayers,
    standings: standingsByGroup.flatMap((group) => group.standings),
    standingsByGroup,
    individualResults: buildIndividualResultsForMatches(matches),
    individualResultsByGroup: buildIndividualResultsByGroup(league),
    teamLeaderboard,
    eventStarted,
    eventCompleted,
    startsInLabel,
    scoringClosed: eventCompleted && !isAdmin,
    scoringNotOpenYet: !eventStarted,
    canEnterScores,
    canProposeScores,
    canGoLive,
  };
};

const isRoundComplete = (league, round) => {
  const roundMatches = getMatchesForRound(league.matches || [], round);
  return roundMatches.length > 0
    && roundMatches.every((match) => match.status === "completed");
};

const advanceRoundIfComplete = (league) => {
  const {
    appendEliminationBrackets,
    propagateBracketWinner,
    isGroupStageComplete,
    hasEliminationBracket,
  } = require("../services/leagueScheduler");

  // Propagate knockout winners into TBD slots when a bracket match completes
  (league.matches || [])
    .filter((match) => match.status === "completed" && (match.stage === "main" || match.stage === "consolation"))
    .forEach((match) => propagateBracketWinner(league, match));

  // When group stage finishes, generate main + consolation brackets once
  if (isGroupStageComplete(league) && !hasEliminationBracket(league)) {
    const teamStandings = buildTeamStandingsByGroup(league);
    appendEliminationBrackets(league, teamStandings);
  }

  const currentRound = league.currentRound || 1;
  if (!isRoundComplete(league, currentRound)) return false;

  const totalRounds = getTotalEventRounds(league.matches || []);
  if (currentRound < totalRounds) {
    league.currentRound = currentRound + 1;
    return true;
  }

  league.status = "completed";
  return true;
};

module.exports = {
  getTotalEventRounds,
  getMatchesForRound,
  getPlayerIdsInRound,
  buildStandings,
  buildStandingsByGroup,
  buildTeamStandingsByGroup,
  buildIndividualResultsForMatches,
  buildIndividualResultsByGroup,
  buildTeamLeaderboard,
  buildSchedulePayload,
  isRoundComplete,
  advanceRoundIfComplete,
};
