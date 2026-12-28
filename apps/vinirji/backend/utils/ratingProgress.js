/**
 * Build a simple rating progress series from completed match results.
 * Not full UBR Glicko — lightweight deltas for dashboard charts.
 */

const WIN_DELTA = 14;
const LOSS_DELTA = 10;

const setWins = (homeSets = [], awaySets = []) => {
  let home = 0;
  let away = 0;
  const len = Math.max(homeSets.length, awaySets.length);
  for (let i = 0; i < len; i += 1) {
    const h = Number(homeSets[i] || 0);
    const a = Number(awaySets[i] || 0);
    if (h > a) home += 1;
    else if (a > h) away += 1;
  }
  return { home, away };
};

const matchType = (league) => (
  String(league.type || league.eventFormat || "").toLowerCase().includes("single")
    ? "singles"
    : "doubles"
);

/**
 * @returns {{
 *   points: Array<{ date: string, rating: number, type: string, label?: string }>,
 *   current: number|null,
 *   high: number|null,
 *   low: number|null,
 * }}
 */
const buildRatingProgress = (user, leagues = []) => {
  const userId = String(user._id || user.id);
  const current = user.rating != null && !Number.isNaN(Number(user.rating))
    ? Number(user.rating)
    : null;

  const games = [];
  leagues.forEach((league) => {
    const type = matchType(league);
    const eventDate = league.eventDateTime || league.tournamentStartDate || league.createdAt;
    (league.matches || []).forEach((match, index) => {
      if (match.status !== "completed") return;
      const homePlayers = match.homePlayers || [];
      const awayPlayers = match.awayPlayers || [];
      const onHome = homePlayers.some((p) => String(p.userId) === userId);
      const onAway = awayPlayers.some((p) => String(p.userId) === userId);
      if (!onHome && !onAway) return;

      const { home, away } = setWins(match.homeSets, match.awaySets);
      const won = onHome ? home > away : away > home;
      const lost = onHome ? home < away : away < home;
      if (!won && !lost) return;

      const when = match.completedAt || eventDate;
      games.push({
        date: new Date(when),
        type,
        won,
        label: league.leagueName || "Event",
        sortKey: `${new Date(eventDate).getTime()}-${match.eventRound || 0}-${index}`,
      });
    });
  });

  games.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  if (current == null) {
    return { points: [], current: null, high: null, low: null };
  }

  if (!games.length) {
    const created = user.createdAt ? new Date(user.createdAt) : new Date();
    const points = [
      {
        date: created.toISOString(),
        rating: Number(current.toFixed(2)),
        type: "doubles",
        label: "Current",
      },
    ];
    return {
      points,
      current: Number(current.toFixed(2)),
      high: Number(current.toFixed(2)),
      low: Number(current.toFixed(2)),
    };
  }

  const net = games.reduce((sum, g) => sum + (g.won ? WIN_DELTA : -LOSS_DELTA), 0);
  let rating = Math.max(200, current - net);
  const points = [];

  const created = user.createdAt ? new Date(user.createdAt) : new Date(games[0].date.getTime() - 86400000);
  points.push({
    date: created.toISOString(),
    rating: Number(rating.toFixed(2)),
    type: games[0].type,
    label: "Start",
  });

  games.forEach((game) => {
    rating += game.won ? WIN_DELTA : -LOSS_DELTA;
    points.push({
      date: game.date.toISOString(),
      rating: Number(rating.toFixed(2)),
      type: game.type,
      label: game.label,
    });
  });

  // Anchor final point to live profile rating
  points[points.length - 1].rating = Number(current.toFixed(2));

  const ratings = points.map((p) => p.rating);
  return {
    points,
    current: Number(current.toFixed(2)),
    high: Number(Math.max(...ratings).toFixed(2)),
    low: Number(Math.min(...ratings).toFixed(2)),
  };
};

module.exports = {
  buildRatingProgress,
};
