const { sideForUser } = require("./scoreProposal");

const isSameId = (a, b) => String(a || "") === String(b || "");

const startOfToday = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

const playerName = (match, userId) => {
  const players = [...(match.homePlayers || []), ...(match.awayPlayers || [])];
  const found = players.find((player) => isSameId(player.userId, userId));
  return found?.name || found?.username || "A player";
};

const formatTeamNames = (players = []) => {
  if (!players.length) return "TBD";
  return players.map((player) => player.name || player.username || "Player").join(" & ");
};

const formatScore = (homeSets = [], awaySets = []) => {
  const home = homeSets[0];
  const away = awaySets[0];
  if (home == null || away == null) return "";
  return `${home}-${away}`;
};

const matchNumberFor = (matches, matchKey) => {
  const sorted = [...(matches || [])]
    .filter((entry) => !entry.isRestRound)
    .sort((a, b) => (
      (a.eventRound || 1) - (b.eventRound || 1)
      || (a.slotOrder || 0) - (b.slotOrder || 0)
      || (a.courtNumber || 0) - (b.courtNumber || 0)
    ));
  const index = sorted.findIndex((entry) => entry.matchKey === matchKey);
  return index >= 0 ? index + 1 : null;
};

const matchLabelFor = (league, match) => {
  if (match.label) return match.label;
  const number = matchNumberFor(league.matches, match.matchKey);
  if (number) return `Match ${number}`;
  if (match.groupName) return `Group ${match.groupName}`;
  return "Match";
};

const matchParticipantIds = (match) => {
  const ids = new Set();
  [...(match.homePlayers || []), ...(match.awayPlayers || [])].forEach((player) => {
    if (player?.userId) ids.add(String(player.userId));
  });
  return ids;
};

const viewerInMatch = (match, userId) => matchParticipantIds(match).has(String(userId));

const activityLog = (match) => (match.scoreActivityLog || []);

const hadRevisedScore = (match) => activityLog(match).some((entry) => entry.type === "revised");

const latestProposalTypeBefore = (match, at) => {
  const cutoff = new Date(at).getTime();
  const prior = activityLog(match)
    .filter((entry) => (
      (entry.type === "proposed" || entry.type === "revised")
      && new Date(entry.at).getTime() <= cutoff
    ))
    .sort((a, b) => new Date(b.at) - new Date(a.at));
  return prior[0]?.type || "proposed";
};

const synthesizeLegacyActivities = (match) => {
  const rows = [];
  const proposal = match.scoreProposal || {};

  if (match.status === "completed" && match.completedAt) {
    rows.push({
      type: "finalized",
      side: null,
      userId: null,
      homeSets: match.homeSets || proposal.proposedHomeSets || [],
      awaySets: match.awaySets || proposal.proposedAwaySets || [],
      at: match.completedAt,
    });
    return rows;
  }

  if (proposal.proposedAt && proposal.proposedBy) {
    const type = proposal.rejectedAt ? "revised" : "proposed";
    rows.push({
      type,
      side: sideForUser(match, proposal.proposedBy),
      userId: proposal.proposedBy,
      homeSets: proposal.proposedHomeSets || [],
      awaySets: proposal.proposedAwaySets || [],
      at: proposal.proposedAt,
    });
  }

  if (proposal.homeConfirmedBy) {
    rows.push({
      type: "confirmed",
      side: "home",
      userId: proposal.homeConfirmedBy,
      homeSets: proposal.proposedHomeSets || [],
      awaySets: proposal.proposedAwaySets || [],
      at: proposal.proposedAt || new Date(),
    });
  }

  if (proposal.awayConfirmedBy && !isSameId(proposal.awayConfirmedBy, proposal.homeConfirmedBy)) {
    rows.push({
      type: "confirmed",
      side: "away",
      userId: proposal.awayConfirmedBy,
      homeSets: proposal.proposedHomeSets || [],
      awaySets: proposal.proposedAwaySets || [],
      at: proposal.proposedAt || new Date(),
    });
  }

  if (proposal.rejectedAt && proposal.rejectedBy) {
    rows.push({
      type: "rejected",
      side: sideForUser(match, proposal.rejectedBy),
      userId: proposal.rejectedBy,
      homeSets: proposal.proposedHomeSets || [],
      awaySets: proposal.proposedAwaySets || [],
      at: proposal.rejectedAt,
    });
  }

  return rows;
};

const hadPriorScoreEntry = (match, beforeAt = null) => {
  const cutoff = beforeAt ? new Date(beforeAt).getTime() : null;
  return activityLog(match).some((entry) => {
    if (entry.type !== "proposed" && entry.type !== "revised") return false;
    if (cutoff == null) return true;
    return new Date(entry.at).getTime() < cutoff;
  });
};

const activityCutoff = (match) => {
  const proposal = match.scoreProposal || {};
  if (proposal.status === "rejected" && proposal.rejectedAt) {
    return new Date(proposal.rejectedAt);
  }
  if (proposal.proposedAt) {
    return new Date(proposal.proposedAt);
  }
  return null;
};

const viewerSideConfirmed = (match, userId) => {
  const side = sideForUser(match, userId);
  const proposal = match.scoreProposal || {};
  if (side === "home") return Boolean(proposal.homeConfirmedBy);
  if (side === "away") return Boolean(proposal.awayConfirmedBy);
  return false;
};

const shouldIncludeActivity = (entry, match, userId) => {
  // Pending match — hide superseded score rounds (older proposals / confirmations).
  if (match.status !== "completed") {
    const cutoff = activityCutoff(match);
    if (cutoff && entry.at.getTime() < cutoff.getTime()) {
      return false;
    }
  }

  // Submitting a score auto-confirms the proposer's side — skip the duplicate "score sent" row.
  if ((entry.type === "proposed" || entry.type === "revised") && isSameId(entry.userId, userId)) {
    return false;
  }

  // After both teams confirm, only show the saved result.
  if (match.status === "completed") {
    return entry.type === "finalized";
  }

  // Viewer already confirmed — hide stale "your turn" prompts from the other side.
  if (entry.type === "confirmed") {
    const viewerSide = sideForUser(match, userId);
    const actorSide = entry.side || (entry.userId ? sideForUser(match, entry.userId) : null);
    if (
      viewerSide
      && actorSide
      && viewerSide !== actorSide
      && viewerSideConfirmed(match, userId)
    ) {
      return false;
    }

    // Proposer auto-confirms on send — opponents only need the proposed/revised prompt.
    const proposal = match.scoreProposal || {};
    if (
      proposal.proposedBy
      && isSameId(entry.userId, proposal.proposedBy)
      && viewerSide
      && actorSide
      && viewerSide !== actorSide
    ) {
      return false;
    }
  }

  return true;
};

const buildMessage = (entry, match, viewerId) => {
  const actorName = entry.userId ? playerName(match, entry.userId) : "Both teams";
  const viewerSide = sideForUser(match, viewerId);
  const actorSide = entry.side || (entry.userId ? sideForUser(match, entry.userId) : null);
  const isViewer = entry.userId && isSameId(entry.userId, viewerId);
  const isTeammate = Boolean(viewerSide && actorSide && viewerSide === actorSide && !isViewer);
  const isOpponent = Boolean(viewerSide && actorSide && viewerSide !== actorSide);
  const revisedFlow = latestProposalTypeBefore(match, entry.at) === "revised"
    || entry.type === "revised";

  switch (entry.type) {
    case "proposed":
      if (isViewer) {
        return { title: "Score sent", body: "Waiting for the other team to confirm." };
      }
      if (isOpponent) {
        if (hadPriorScoreEntry(match, entry.at)) {
          return {
            title: `${actorName} sent a revised score`,
            body: "Confirm or revise again.",
          };
        }
        return {
          title: `${actorName} submitted a score`,
          body: "Confirm or revise.",
        };
      }
      return { title: `${actorName} submitted a score`, body: "Pending confirmation." };

    case "revised":
      if (isViewer) {
        return { title: "Revised score sent", body: "Waiting for the other team to confirm." };
      }
      if (isOpponent) {
        return {
          title: `${actorName} sent a revised score`,
          body: "Confirm or revise again.",
        };
      }
      return { title: `${actorName} sent a revised score`, body: "Pending confirmation." };

    case "confirmed": {
      const proposal = match.scoreProposal || {};
      const viewerSide = sideForUser(match, viewerId);
      const otherSideConfirmed = viewerSide === "home"
        ? Boolean(proposal.awayConfirmedBy)
        : viewerSide === "away"
          ? Boolean(proposal.homeConfirmedBy)
          : false;
      const waitingOnOther = (
        isViewer
        && proposal.status === "pending"
        && match.status !== "completed"
        && !otherSideConfirmed
      );

      if (isViewer) {
        if (waitingOnOther) {
          const isRevision = revisedFlow || hadPriorScoreEntry(match, entry.at);
          return isRevision
            ? { title: "Revised score sent", body: "Waiting for the other team to confirm." }
            : { title: "Score sent", body: "Waiting for the other team to confirm." };
        }
        return revisedFlow
          ? { title: "Revised score accepted", body: "You confirmed on your side." }
          : { title: "Score accepted", body: "You confirmed on your side." };
      }
      if (isTeammate) {
        return revisedFlow
          ? { title: `${actorName} accepted the revised score`, body: "Your teammate confirmed for your team." }
          : { title: `${actorName} confirmed for your team`, body: "Your side is confirmed." };
      }
      if (isOpponent) {
        return revisedFlow
          ? {
            title: `${actorName} accepted the revised score`,
            body: "Your turn — confirm or revise.",
            actionable: true,
          }
          : {
            title: `${actorName} confirmed for their team`,
            body: "Your turn — confirm or revise.",
            actionable: true,
          };
      }
      return revisedFlow
        ? { title: `${actorName} accepted the revised score`, body: "One side confirmed." }
        : { title: `${actorName} confirmed`, body: "One side confirmed." };
    }

    case "rejected":
      if (isViewer) {
        return { title: "Revise requested", body: "Waiting for an updated score." };
      }
      if (isSameId(viewerId, match.scoreProposal?.proposedBy)) {
        return {
          title: `${actorName} asked to revise`,
          body: "Send an updated score.",
          actionable: true,
        };
      }
      return {
        title: `${actorName} asked to revise`,
        body: "Scores need to be updated.",
        actionable: true,
      };

    case "dismissed":
      if (isViewer) {
        return { title: "Score notice ignored", body: "Hidden for you." };
      }
      if (isSameId(viewerId, match.scoreProposal?.proposedBy)) {
        return { title: `${actorName} ignored your score`, body: "They did not confirm or revise." };
      }
      return { title: `${actorName} ignored the score`, body: "The notice was dismissed." };

    case "finalized":
      return hadRevisedScore(match)
        ? { title: "Revised score saved", body: "Final score recorded." }
        : { title: "Score saved", body: "Final score recorded." };

    default:
      return { title: "Score update", body: "Match score updated." };
  }
};

const collectActivitiesForMatch = (match) => {
  const logged = activityLog(match).map((entry) => ({
    type: entry.type,
    side: entry.side || null,
    userId: entry.userId || null,
    homeSets: entry.homeSets || [],
    awaySets: entry.awaySets || [],
    at: entry.at ? new Date(entry.at) : new Date(),
  }));

  if (logged.length) return logged;
  return synthesizeLegacyActivities(match).map((entry) => ({
    ...entry,
    at: entry.at ? new Date(entry.at) : new Date(),
  }));
};

const listScoreNotifications = (leagues, userId, { page = 1, limit = 15 } = {}) => {
  const todayStart = startOfToday();
  const rows = [];

  leagues.forEach((league) => {
    (league.matches || []).forEach((match) => {
      if (!viewerInMatch(match, userId)) return;

      const activities = collectActivitiesForMatch(match)
        .filter((entry) => entry.at >= todayStart)
        .filter((entry) => shouldIncludeActivity(entry, match, userId))
        .sort((a, b) => b.at - a.at);

      activities.forEach((entry, index) => {
        const message = buildMessage(entry, match, userId);
        const at = entry.at;
        const homeScore = entry.homeSets[0] ?? null;
        const awayScore = entry.awaySets[0] ?? null;
        rows.push({
          id: `${league._id}:${match.matchKey}:${entry.type}:${entry.userId || "sys"}:${at.getTime()}:${index}`,
          type: entry.type,
          eventId: String(league._id),
          eventName: league.leagueName,
          matchKey: match.matchKey,
          matchLabel: matchLabelFor(league, match),
          team1: formatTeamNames(match.homePlayers),
          team2: formatTeamNames(match.awayPlayers),
          team1Score: homeScore,
          team2Score: awayScore,
          score: formatScore(entry.homeSets, entry.awaySets),
          title: message.title,
          body: message.body,
          actionable: false,
          createdAt: at.toISOString(),
        });
      });
    });
  });

  rows.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const total = rows.length;
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 15));
  const start = (safePage - 1) * safeLimit;
  const items = rows.slice(start, start + safeLimit);

  return {
    items,
    total,
    page: safePage,
    limit: safeLimit,
    hasMore: start + safeLimit < total,
  };
};

module.exports = {
  listScoreNotifications,
  matchLabelFor,
  playerName,
};
