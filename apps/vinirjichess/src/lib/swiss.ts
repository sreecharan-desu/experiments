/**
 * Swiss pairing in the Lichess / Dutch style:
 *
 *   - same-score players meet; leftovers float down one group
 *   - inside a group the list is split in half (top seeds vs bottom seeds)
 *   - two players never meet twice if any other pairing exists
 *   - colours are balanced; nobody gets the same colour three times running
 *   - an odd field gives one bye (1 point), at most once each
 *   - standings: points, Sonneborn-Berger, then performance, then rating
 *
 * Not a full FIDE Dutch handbook (no accelerated pairings, no arbiter
 * forbidden lists). Pure and side-effect free so tests need no database.
 */

export type Colour = "w" | "b";

export interface SwissPlayer {
  userId: string;
  username: string;
  rating: number;
}

/** The subset of a stored pairing the engine needs. */
export interface SwissResult {
  round: number;
  whiteUserId: string;
  blackUserId: string;
  result?: "white" | "black" | "draw";
  bye?: boolean;
}

export interface PlayerHistory {
  points: number;
  opponents: string[];
  colours: Colour[];
  hadBye: boolean;
}

export type History = Map<string, PlayerHistory>;

export type SheetCell = "1" | "½" | "0" | "+" | "";

export interface Standing {
  rank: number;
  userId: string;
  username: string;
  rating: number;
  points: number;
  /** Sonneborn-Berger: the strength of the opponents you actually beat. */
  sonnebornBerger: number;
  /** Elo-style performance from finished games this event. */
  performance: number;
  /** One cell per played round: win / draw / loss / bye. */
  sheet: SheetCell[];
  played: number;
  wins: number;
  draws: number;
  losses: number;
  hadBye: boolean;
}

export interface RoundPairing {
  boardNumber: number;
  white: SwissPlayer;
  black: SwissPlayer;
}

export interface PairedRound {
  pairings: RoundPairing[];
  /** Set when the field is odd. */
  bye: SwissPlayer | null;
}

const WIN = 1;
const DRAW = 0.5;

function emptyHistory(): PlayerHistory {
  return { points: 0, opponents: [], colours: [], hadBye: false };
}

/**
 * Replays finished rounds into per-player state. Unfinished games contribute
 * the opponent and colour but no points, so a round in progress still blocks a
 * rematch.
 */
export function buildHistory(players: SwissPlayer[], results: SwissResult[]): History {
  const history: History = new Map(players.map((p) => [p.userId, emptyHistory()]));

  const ordered = [...results].sort((a, b) => a.round - b.round);

  for (const r of ordered) {
    if (r.bye) {
      const entry = history.get(r.whiteUserId);
      if (!entry) continue;
      entry.hadBye = true;
      entry.points += WIN;
      continue;
    }

    const white = history.get(r.whiteUserId);
    const black = history.get(r.blackUserId);
    if (!white || !black) continue;

    white.opponents.push(r.blackUserId);
    black.opponents.push(r.whiteUserId);
    white.colours.push("w");
    black.colours.push("b");

    if (r.result === "white") white.points += WIN;
    else if (r.result === "black") black.points += WIN;
    else if (r.result === "draw") {
      white.points += DRAW;
      black.points += DRAW;
    }
  }

  return history;
}

function historyFor(history: History, userId: string): PlayerHistory {
  return history.get(userId) ?? emptyHistory();
}

/** Score first, then rating, then id so the order never depends on input order. */
function rank(players: SwissPlayer[], history: History): SwissPlayer[] {
  return [...players].sort((a, b) => {
    const pa = historyFor(history, a.userId).points;
    const pb = historyFor(history, b.userId).points;
    if (pa !== pb) return pb - pa;
    if (a.rating !== b.rating) return b.rating - a.rating;
    return a.userId.localeCompare(b.userId);
  });
}

function haveMet(history: History, a: string, b: string) {
  return historyFor(history, a).opponents.includes(b);
}

/**
 * The bye goes to the lowest-ranked player who has not had one. If everyone
 * already has, it goes to the lowest-ranked player overall.
 */
function chooseBye(ranked: SwissPlayer[], history: History): SwissPlayer {
  for (let i = ranked.length - 1; i >= 0; i -= 1) {
    if (!historyFor(history, ranked[i].userId).hadBye) return ranked[i];
  }
  return ranked[ranked.length - 1];
}

/**
 * True when both players must have the same colour to avoid a third in a row.
 * One of them is going to be disappointed, so pairing should avoid it.
 */
function wishesClash(a: ColourWish | null, b: ColourWish | null) {
  if (!a || !b) return false;
  if (a.colour !== b.colour) return false;
  return a.strength === 2 && b.strength === 2;
}

/**
 * Orders the possible opponents for one player. Same-score opponents come
 * first; among those we prefer someone who wants the opposite colour, since
 * that is the only way to avoid forcing a third same colour on somebody; and
 * finally we aim for the Dutch partner — the player half a score group further
 * down — rather than the immediate neighbour.
 */
function candidateOrder(
  head: SwissPlayer,
  pool: SwissPlayer[],
  history: History,
): SwissPlayer[] {
  const headPoints = historyFor(history, head.userId).points;
  const headWish = preference(historyFor(history, head.userId));
  const sameScore = pool.filter(
    (p) => historyFor(history, p.userId).points === headPoints,
  );
  const idealIndex = Math.floor(sameScore.length / 2);

  return [...pool].sort((a, b) => {
    const da = Math.abs(historyFor(history, a.userId).points - headPoints);
    const db = Math.abs(historyFor(history, b.userId).points - headPoints);
    if (da !== db) return da - db;

    const ca = wishesClash(headWish, preference(historyFor(history, a.userId))) ? 1 : 0;
    const cb = wishesClash(headWish, preference(historyFor(history, b.userId))) ? 1 : 0;
    if (ca !== cb) return ca - cb;

    const ia = sameScore.indexOf(a);
    const ib = sameScore.indexOf(b);
    if (ia !== -1 && ib !== -1) {
      return Math.abs(ia - idealIndex) - Math.abs(ib - idealIndex);
    }
    return 0;
  });
}

interface MatchRules {
  allowRematch: boolean;
  allowColourClash: boolean;
}

/**
 * Backtracking is exponential in the worst case. A field large enough to hit
 * this is also one where a slightly worse pairing is preferable to a stalled
 * request, so the search gives up and the caller relaxes a constraint.
 */
const MAX_SEARCH_STEPS = 400_000;

/**
 * Depth-first search over the ranked list. The first unpaired player is
 * matched against the best legal opponent; if the tail cannot then be paired,
 * we back up and try the next one. Searching globally matters for colours:
 * a locally attractive pairing can strand two players who both need the same
 * colour, and only backtracking finds the arrangement that avoids it.
 */
function matchPairs(
  pool: SwissPlayer[],
  history: History,
  rules: MatchRules,
  budget = { steps: MAX_SEARCH_STEPS },
): [SwissPlayer, SwissPlayer][] | null {
  if (pool.length === 0) return [];
  if (budget.steps <= 0) return null;
  budget.steps -= 1;

  const [head, ...rest] = pool;
  const headWish = preference(historyFor(history, head.userId));

  for (const candidate of candidateOrder(head, rest, history)) {
    if (!rules.allowRematch && haveMet(history, head.userId, candidate.userId)) {
      continue;
    }
    if (!rules.allowColourClash) {
      const wish = preference(historyFor(history, candidate.userId));
      if (wishesClash(headWish, wish)) continue;
    }

    const remaining = rest.filter((p) => p.userId !== candidate.userId);
    const tail = matchPairs(remaining, history, rules, budget);
    if (tail) return [[head, candidate], ...tail];
  }

  return null;
}

/** How badly a player needs white: positive means they are owed white. */
function colourDebt(entry: PlayerHistory) {
  const whites = entry.colours.filter((c) => c === "w").length;
  return entry.colours.length - whites - whites;
}

function lastTwoSame(entry: PlayerHistory, colour: Colour) {
  const n = entry.colours.length;
  return n >= 2 && entry.colours[n - 1] === colour && entry.colours[n - 2] === colour;
}

/**
 * The colour a player is owed, and how badly. Strength matters because two
 * players often want the same colour and only one can have it: breaking a run
 * of two must outrank merely levelling the count.
 */
interface ColourWish {
  colour: Colour;
  strength: 0 | 1 | 2;
}

function preference(entry: PlayerHistory): ColourWish | null {
  if (entry.colours.length === 0) return null;
  if (lastTwoSame(entry, "w")) return { colour: "b", strength: 2 };
  if (lastTwoSame(entry, "b")) return { colour: "w", strength: 2 };

  const debt = colourDebt(entry);
  if (debt > 0) return { colour: "w", strength: 1 };
  if (debt < 0) return { colour: "b", strength: 1 };

  const last = entry.colours[entry.colours.length - 1];
  return { colour: last === "w" ? "b" : "w", strength: 0 };
}

/**
 * Gives each player the colour they are owed. When both want the same one the
 * more urgent need wins, falling back to rank. With no history at all we
 * alternate by board, because starting every top seed with white would hand
 * them identical colour histories and force a clash a round later.
 */
function assignColours(
  a: SwissPlayer,
  b: SwissPlayer,
  history: History,
  boardNumber: number,
): { white: SwissPlayer; black: SwissPlayer } {
  const wantsA = preference(historyFor(history, a.userId));
  const wantsB = preference(historyFor(history, b.userId));

  const giveTo = (player: SwissPlayer, colour: Colour) =>
    colour === "w"
      ? { white: player, black: player === a ? b : a }
      : { white: player === a ? b : a, black: player };

  if (wantsA && wantsB) {
    // Differing wishes are both satisfied by honouring either one.
    if (wantsA.colour !== wantsB.colour) return giveTo(a, wantsA.colour);
    return wantsB.strength > wantsA.strength
      ? giveTo(b, wantsB.colour)
      : giveTo(a, wantsA.colour);
  }
  if (wantsA) return giveTo(a, wantsA.colour);
  if (wantsB) return giveTo(b, wantsB.colour);

  return boardNumber % 2 === 1 ? { white: a, black: b } : { white: b, black: a };
}

function seedOrder(a: SwissPlayer, b: SwissPlayer) {
  if (a.rating !== b.rating) return b.rating - a.rating;
  return a.userId.localeCompare(b.userId);
}

/**
 * Dutch split: 1 plays n/2+1, 2 plays n/2+2, … Transpositions rotate the
 * bottom half when a rematch would otherwise appear.
 */
function dutchPairs(
  group: SwissPlayer[],
  history: History,
  allowRematch: boolean,
): [SwissPlayer, SwissPlayer][] | null {
  if (group.length === 0) return [];
  if (group.length % 2 !== 0) return null;

  const seeded = [...group].sort(seedOrder);
  const half = seeded.length / 2;
  const top = seeded.slice(0, half);
  const bottom = seeded.slice(half);

  for (let shift = 0; shift < half; shift += 1) {
    const rotated = bottom.slice(shift).concat(bottom.slice(0, shift));
    const pairs = top.map((a, i) => [a, rotated[i]] as [SwissPlayer, SwissPlayer]);
    const legal = pairs.every(
      ([a, b]) => allowRematch || !haveMet(history, a.userId, b.userId),
    );
    if (legal) return pairs;
  }

  return null;
}

function scoreGroups(pool: SwissPlayer[], history: History): SwissPlayer[][] {
  const groups: SwissPlayer[][] = [];
  for (const player of pool) {
    const pts = historyFor(history, player.userId).points;
    const last = groups[groups.length - 1];
    if (last && historyFor(history, last[0].userId).points === pts) last.push(player);
    else groups.push([player]);
  }
  return groups;
}

function pairPool(
  pool: SwissPlayer[],
  history: History,
): [SwissPlayer, SwissPlayer][] {
  const groups = scoreGroups(pool, history);
  const matched: [SwissPlayer, SwissPlayer][] = [];
  let floaters: SwissPlayer[] = [];

  for (let i = 0; i < groups.length; i += 1) {
    let working = [...floaters, ...groups[i]];
    floaters = [];

    if (working.length % 2 === 1) {
      const floater = working[working.length - 1];
      working = working.slice(0, -1);
      floaters = [floater];
    }

    const dutch = dutchPairs(working, history, false);
    const dutchOk =
      dutch &&
      !dutch.some(([a, b]) =>
        wishesClash(
          preference(historyFor(history, a.userId)),
          preference(historyFor(history, b.userId)),
        ),
      );
    if (dutchOk) {
      matched.push(...dutch);
      continue;
    }

    const attempt = (rules: MatchRules) =>
      matchPairs(working, history, rules, { steps: MAX_SEARCH_STEPS });
    const fallback =
      attempt({ allowRematch: false, allowColourClash: false }) ??
      dutch ??
      attempt({ allowRematch: false, allowColourClash: true }) ??
      attempt({ allowRematch: true, allowColourClash: true }) ??
      [];
    matched.push(...fallback);
  }

  if (floaters.length === 2) {
    matched.push([floaters[0], floaters[1]]);
  }

  return matched;
}

/**
 * Pairs one round. Throws only when there are too few players; if the
 * no-rematch rule cannot be satisfied it is relaxed rather than failing.
 */
export function pairRound(players: SwissPlayer[], results: SwissResult[]): PairedRound {
  if (players.length < 2) {
    throw new Error("At least two players are needed to pair a round.");
  }

  const history = buildHistory(players, results);
  const ranked = rank(players, history);

  let bye: SwissPlayer | null = null;
  let pool = ranked;
  if (ranked.length % 2 === 1) {
    bye = chooseBye(ranked, history);
    pool = ranked.filter((p) => p.userId !== bye!.userId);
  }

  const grouped = pairPool(pool, history);
  const groupedOk =
    grouped.length * 2 === pool.length &&
    grouped.every(([a, b]) => !haveMet(history, a.userId, b.userId)) &&
    !grouped.some(([a, b]) =>
      wishesClash(
        preference(historyFor(history, a.userId)),
        preference(historyFor(history, b.userId)),
      ),
    );

  const attempt = (rules: MatchRules) =>
    matchPairs(pool, history, rules, { steps: MAX_SEARCH_STEPS });
  const matched =
    groupedOk
      ? grouped
      : attempt({ allowRematch: false, allowColourClash: false }) ??
        attempt({ allowRematch: false, allowColourClash: true }) ??
        attempt({ allowRematch: true, allowColourClash: true }) ??
        grouped;

  const pairings = matched.map(([a, b], i) => {
    const boardNumber = i + 1;
    const { white, black } = assignColours(a, b, history, boardNumber);
    return { boardNumber, white, black };
  });

  return { pairings, bye };
}

/**
 * Sonneborn-Berger: the full score of everyone you beat, plus half the score
 * of everyone you drew. Byes are excluded because there is no opponent.
 */
function sonnebornBerger(
  userId: string,
  results: SwissResult[],
  pointsByUser: Map<string, number>,
): number {
  let total = 0;

  for (const r of results) {
    if (r.bye) continue;

    const isWhite = r.whiteUserId === userId;
    const isBlack = r.blackUserId === userId;
    if (!isWhite && !isBlack) continue;

    const opponentId = isWhite ? r.blackUserId : r.whiteUserId;
    const opponentPoints = pointsByUser.get(opponentId) ?? 0;

    if (r.result === "draw") total += opponentPoints * DRAW;
    else if ((r.result === "white" && isWhite) || (r.result === "black" && isBlack)) {
      total += opponentPoints;
    }
  }

  return total;
}

function sheetFor(userId: string, results: SwissResult[]): SheetCell[] {
  const byRound = new Map<number, SwissResult>();
  for (const r of results) {
    if (r.bye && r.whiteUserId === userId) byRound.set(r.round, r);
    else if (!r.bye && (r.whiteUserId === userId || r.blackUserId === userId)) {
      byRound.set(r.round, r);
    }
  }
  const maxRound = results.reduce((m, r) => Math.max(m, r.round), 0);
  const sheet: SheetCell[] = [];
  for (let round = 1; round <= maxRound; round += 1) {
    const r = byRound.get(round);
    if (!r || (!r.bye && !r.result)) {
      sheet.push("");
      continue;
    }
    if (r.bye) {
      sheet.push("+");
      continue;
    }
    const isWhite = r.whiteUserId === userId;
    if (r.result === "draw") sheet.push("½");
    else if ((r.result === "white" && isWhite) || (r.result === "black" && !isWhite)) {
      sheet.push("1");
    } else sheet.push("0");
  }
  return sheet;
}

function performanceOf(
  userId: string,
  players: SwissPlayer[],
  results: SwissResult[],
  fallback: number,
): number {
  const ratingOf = (id: string) => players.find((p) => p.userId === id)?.rating ?? fallback;
  let opp = 0;
  let n = 0;
  let score = 0;
  for (const r of results) {
    if (r.bye || !r.result) continue;
    const isWhite = r.whiteUserId === userId;
    const isBlack = r.blackUserId === userId;
    if (!isWhite && !isBlack) continue;
    opp += ratingOf(isWhite ? r.blackUserId : r.whiteUserId);
    n += 1;
    if (r.result === "draw") score += DRAW;
    else if ((r.result === "white" && isWhite) || (r.result === "black" && isBlack)) {
      score += WIN;
    }
  }
  if (n === 0) return fallback;
  return Math.round(opp / n + 400 * (2 * (score / n) - 1));
}

export function computeStandings(
  players: SwissPlayer[],
  results: SwissResult[],
): Standing[] {
  const history = buildHistory(players, results);
  const pointsByUser = new Map(
    players.map((p) => [p.userId, historyFor(history, p.userId).points]),
  );

  const rows = players.map((p) => {
    const entry = historyFor(history, p.userId);

    let wins = 0;
    let draws = 0;
    let losses = 0;

    for (const r of results) {
      if (r.bye) continue;
      const isWhite = r.whiteUserId === p.userId;
      const isBlack = r.blackUserId === p.userId;
      if (!isWhite && !isBlack) continue;
      if (!r.result) continue;

      if (r.result === "draw") draws += 1;
      else if ((r.result === "white" && isWhite) || (r.result === "black" && isBlack)) {
        wins += 1;
      } else losses += 1;
    }

    return {
      rank: 0,
      userId: p.userId,
      username: p.username,
      rating: p.rating,
      points: entry.points,
      sonnebornBerger: sonnebornBerger(p.userId, results, pointsByUser),
      performance: performanceOf(p.userId, players, results, p.rating),
      sheet: sheetFor(p.userId, results),
      played: wins + draws + losses,
      wins,
      draws,
      losses,
      hadBye: entry.hadBye,
    };
  });

  rows.sort((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    if (a.sonnebornBerger !== b.sonnebornBerger) {
      return b.sonnebornBerger - a.sonnebornBerger;
    }
    if (a.performance !== b.performance) return b.performance - a.performance;
    if (a.rating !== b.rating) return b.rating - a.rating;
    return a.username.localeCompare(b.username);
  });

  let lastRank = 0;
  rows.forEach((row, i) => {
    const prev = rows[i - 1];
    const tied =
      prev &&
      prev.points === row.points &&
      prev.sonnebornBerger === row.sonnebornBerger &&
      prev.performance === row.performance &&
      prev.rating === row.rating;
    lastRank = tied ? lastRank : i + 1;
    row.rank = lastRank;
  });

  return rows;
}

/** A round is complete once every real game has a result. */
export function isRoundComplete(results: SwissResult[], round: number) {
  const inRound = results.filter((r) => r.round === round);
  if (inRound.length === 0) return false;
  return inRound.every((r) => r.bye || Boolean(r.result));
}
