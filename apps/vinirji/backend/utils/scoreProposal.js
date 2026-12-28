const { isScoringClosed } = require("./eventDisplay");

const playerOnSide = (players = [], userId) => (
  players.some((player) => String(player.userId) === String(userId))
);

const sideForUser = (match, userId) => {
  if (playerOnSide(match.homePlayers, userId)) return "home";
  if (playerOnSide(match.awayPlayers, userId)) return "away";
  return null;
};

const formatTeamNames = (players = []) => {
  if (!players.length) return "TBD";
  return players.map((player) => player.name || player.username || "Player").join(" & ");
};

const emptyProposal = () => ({
  status: "none",
  proposedHomeSets: [],
  proposedAwaySets: [],
  proposedBy: null,
  proposedAt: null,
  homeConfirmedBy: null,
  awayConfirmedBy: null,
  rejectedBy: null,
  rejectedAt: null,
  dismissedBy: [],
});

const getProposal = (match) => {
  const proposal = match.scoreProposal || {};
  return {
    ...emptyProposal(),
    ...proposal,
    proposedHomeSets: proposal.proposedHomeSets || [],
    proposedAwaySets: proposal.proposedAwaySets || [],
    dismissedBy: proposal.dismissedBy || [],
  };
};

const parseSetScores = (body = {}) => {
  const homeSets = Array.isArray(body.homeSets) ? body.homeSets.map(Number) : [];
  const awaySets = Array.isArray(body.awaySets) ? body.awaySets.map(Number) : [];

  if (!homeSets.length || homeSets.length !== awaySets.length) {
    return { error: "Enter matching scores for both teams" };
  }

  if (homeSets.some((score) => !Number.isInteger(score) || score < 0)
    || awaySets.some((score) => !Number.isInteger(score) || score < 0)) {
    return { error: "Scores must be whole numbers 0 or higher" };
  }

  return { homeSets, awaySets };
};

const isSameId = (a, b) => String(a || "") === String(b || "");

const appendScoreActivity = (match, entry) => {
  if (!match.scoreActivityLog) match.scoreActivityLog = [];
  match.scoreActivityLog.push({
    type: entry.type,
    side: entry.side || null,
    userId: entry.userId || null,
    homeSets: entry.homeSets || [],
    awaySets: entry.awaySets || [],
    at: entry.at || new Date(),
  });
};

const serializeProposal = (match, userId) => {
  const proposal = getProposal(match);
  if (proposal.status === "none" || match.status === "completed") {
    return {
      status: match.status === "completed" ? "confirmed" : "none",
      proposedHomeSets: [],
      proposedAwaySets: [],
      homeConfirmed: false,
      awayConfirmed: false,
      viewerSide: sideForUser(match, userId),
      canConfirm: false,
      canReject: false,
      canDismiss: false,
      ignoredByViewer: false,
    };
  }

  const viewerSide = sideForUser(match, userId);
  const involved = Boolean(viewerSide);
  const homeConfirmed = Boolean(proposal.homeConfirmedBy);
  const awayConfirmed = Boolean(proposal.awayConfirmedBy);
  const waitingOnViewer = (
    (viewerSide === "home" && !homeConfirmed)
    || (viewerSide === "away" && !awayConfirmed)
  );
  const ignoredByViewer = proposal.dismissedBy.some((id) => isSameId(id, userId));
  const viewerSideConfirmed = viewerSide === "home"
    ? homeConfirmed
    : viewerSide === "away"
      ? awayConfirmed
      : false;
  const otherSideConfirmed = viewerSide === "home"
    ? awayConfirmed
    : viewerSide === "away"
      ? homeConfirmed
      : false;
  const waitingOnOtherTeam = Boolean(
    involved
    && proposal.status === "pending"
    && viewerSideConfirmed
    && !otherSideConfirmed,
  );

  return {
    status: proposal.status,
    proposedHomeSets: proposal.proposedHomeSets,
    proposedAwaySets: proposal.proposedAwaySets,
    proposedBy: proposal.proposedBy,
    homeConfirmed,
    awayConfirmed,
    viewerSide,
    ignoredByViewer,
    waitingOnOtherTeam,
    needsAdminEscalation: waitingOnOtherTeam,
    canConfirm: involved && waitingOnViewer && proposal.status === "pending" && !ignoredByViewer,
    canReject: involved && proposal.status !== "none" && !ignoredByViewer,
    canDismiss: involved && proposal.status !== "none" && !ignoredByViewer,
  };
};

const applyOfficialScore = (match, homeSets, awaySets, { unrated = false } = {}) => {
  match.homeSets = homeSets;
  match.awaySets = awaySets;
  match.status = "completed";
  match.completedAt = new Date();
  match.unrated = Boolean(unrated);
  match.scoreProposal = {
    ...emptyProposal(),
    status: "confirmed",
    proposedHomeSets: homeSets,
    proposedAwaySets: awaySets,
  };
  appendScoreActivity(match, {
    type: "finalized",
    side: null,
    userId: null,
    homeSets,
    awaySets,
    at: match.completedAt,
  });
};

const maybeConfirmProposal = (match, options) => {
  const proposal = getProposal(match);
  if (proposal.homeConfirmedBy && proposal.awayConfirmedBy) {
    applyOfficialScore(match, proposal.proposedHomeSets, proposal.proposedAwaySets, options);
    return true;
  }
  match.scoreProposal = proposal;
  return false;
};

const hadRejectionInLog = (match) => (
  (match.scoreActivityLog || []).some((entry) => entry.type === "rejected")
);

const hadPriorScoreEntry = (match) => (
  (match.scoreActivityLog || []).some((entry) => entry.type === "proposed" || entry.type === "revised")
);

const proposeScore = (match, userId, homeSets, awaySets) => {
  const side = sideForUser(match, userId);
  const at = new Date();
  const isRevision = hadRejectionInLog(match) || hadPriorScoreEntry(match);
  match.scoreProposal = {
    ...emptyProposal(),
    status: "pending",
    proposedHomeSets: homeSets,
    proposedAwaySets: awaySets,
    proposedBy: userId,
    proposedAt: at,
    homeConfirmedBy: side === "home" ? userId : null,
    awayConfirmedBy: side === "away" ? userId : null,
  };
  appendScoreActivity(match, {
    type: isRevision ? "revised" : "proposed",
    side,
    userId,
    homeSets,
    awaySets,
    at,
  });
  if (side === "home" || side === "away") {
    appendScoreActivity(match, {
      type: "confirmed",
      side,
      userId,
      homeSets,
      awaySets,
      at,
    });
  }
  return maybeConfirmProposal(match, { unrated: match.unrated });
};

const confirmProposal = (match, userId, { unrated = false } = {}) => {
  const proposal = getProposal(match);
  if (proposal.status !== "pending" && proposal.status !== "rejected") {
    return { error: "No proposed score to confirm" };
  }

  const side = sideForUser(match, userId);
  if (!side) {
    return { error: "Only players in this match can confirm. Admin can enter scores, but cannot finalize them." };
  }

  proposal.status = "pending";
  proposal.rejectedBy = null;
  proposal.rejectedAt = null;
  if (side === "home") proposal.homeConfirmedBy = userId;
  if (side === "away") proposal.awayConfirmedBy = userId;
  match.scoreProposal = proposal;
  appendScoreActivity(match, {
    type: "confirmed",
    side,
    userId,
    homeSets: proposal.proposedHomeSets,
    awaySets: proposal.proposedAwaySets,
    at: new Date(),
  });
  const finalized = maybeConfirmProposal(match, { unrated });
  return { finalized };
};

const rejectProposal = (match, userId) => {
  const proposal = getProposal(match);
  if (proposal.status === "none") {
    return { error: "No proposed score to reject" };
  }
  const side = sideForUser(match, userId);
  if (!side) {
    return { error: "Only players in this match can request a revision" };
  }

  match.scoreProposal = {
    ...proposal,
    status: "rejected",
    homeConfirmedBy: null,
    awayConfirmedBy: null,
    rejectedBy: userId,
    rejectedAt: new Date(),
    dismissedBy: [],
  };
  appendScoreActivity(match, {
    type: "rejected",
    side,
    userId,
    homeSets: proposal.proposedHomeSets,
    awaySets: proposal.proposedAwaySets,
    at: match.scoreProposal.rejectedAt,
  });
  return { ok: true };
};

const dismissProposal = (match, userId) => {
  const proposal = getProposal(match);
  if (proposal.status === "none") return { error: "Nothing to ignore" };
  const dismissedBy = [...new Set([
    ...proposal.dismissedBy.map((id) => String(id)),
    String(userId),
  ])];
  match.scoreProposal = { ...proposal, dismissedBy };
  appendScoreActivity(match, {
    type: "dismissed",
    side: sideForUser(match, userId),
    userId,
    homeSets: proposal.proposedHomeSets,
    awaySets: proposal.proposedAwaySets,
    at: new Date(),
  });
  return { ok: true };
};

const pushInboxItem = (items, league, match, proposal, extra) => {
  items.push({
    eventId: String(league._id),
    eventName: league.leagueName,
    matchKey: match.matchKey,
    groupName: match.groupName || null,
    courtNumber: match.courtNumber ?? null,
    eventRound: match.eventRound,
    status: extra.notice === "ignored" ? "ignored" : proposal.status,
    notice: extra.notice,
    team1: formatTeamNames(match.homePlayers),
    team2: formatTeamNames(match.awayPlayers),
    team1Score: proposal.proposedHomeSets[0] ?? null,
    team2Score: proposal.proposedAwaySets[0] ?? null,
    viewerSide: extra.viewerSide || null,
    canConfirm: Boolean(extra.canConfirm),
    canReject: Boolean(extra.canReject),
    canDismiss: extra.canDismiss !== false,
    createdAt: new Date(proposal.proposedAt || proposal.rejectedAt || Date.now()).toISOString(),
  });
};

const listInboxItems = (leagues, userId, { isAdmin = false } = {}) => {
  const items = [];
  leagues.forEach((league) => {
    if (isScoringClosed(league) && !isAdmin) return;
    (league.matches || []).forEach((match) => {
      if (match.status === "completed") return;
      const proposal = getProposal(match);
      if (proposal.status !== "pending" && proposal.status !== "rejected") return;
      if (proposal.dismissedBy.some((id) => isSameId(id, userId))) return;

      const side = sideForUser(match, userId);
      const isProposer = isSameId(proposal.proposedBy, userId);
      const othersIgnored = proposal.dismissedBy.some((id) => !isSameId(id, userId));

      if (isProposer && proposal.status === "rejected") {
        pushInboxItem(items, league, match, proposal, {
          notice: "revision",
          viewerSide: side,
          canConfirm: false,
          canReject: false,
        });
        return;
      }

      if (isProposer && othersIgnored) {
        pushInboxItem(items, league, match, proposal, {
          notice: "ignored",
          viewerSide: side,
          canConfirm: false,
          canReject: false,
        });
        return;
      }

      if (!side) return;

      const selfConfirmed = side === "home"
        ? Boolean(proposal.homeConfirmedBy)
        : Boolean(proposal.awayConfirmedBy);
      const otherConfirmed = side === "home"
        ? Boolean(proposal.awayConfirmedBy)
        : Boolean(proposal.homeConfirmedBy);

      if (proposal.status === "pending" && selfConfirmed && !otherConfirmed) {
        // Proposer already knows they sent the score — no inbox action needed.
        return;
      }

      const waiting = (
        (side === "home" && !proposal.homeConfirmedBy)
        || (side === "away" && !proposal.awayConfirmedBy)
        || proposal.status === "rejected"
      );
      if (!waiting && proposal.status === "pending") return;

      const isRevised = proposal.status === "pending" && hadRejectionInLog(match);

      pushInboxItem(items, league, match, proposal, {
        notice: proposal.status === "rejected"
          ? "revision"
          : isRevised
            ? "revised"
            : "confirm",
        viewerSide: side,
        canConfirm: proposal.status === "pending" && (
          (side === "home" && !proposal.homeConfirmedBy)
          || (side === "away" && !proposal.awayConfirmedBy)
        ),
        canReject: true,
      });
    });
  });
  return items;
};

module.exports = {
  sideForUser,
  parseSetScores,
  serializeProposal,
  applyOfficialScore,
  proposeScore,
  confirmProposal,
  rejectProposal,
  dismissProposal,
  listInboxItems,
  appendScoreActivity,
};
