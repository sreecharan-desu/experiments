/**
 * Cheap over-the-board engine for local tournament simulation.
 * Prefer mate, then captures, then checks — mixed with a little noise so
 * sixteen bots do not all play the same game.
 */
const PIECE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function centreBonus(square) {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]);
  return 4 - (Math.abs(file - 3.5) + Math.abs(rank - 3.5)) / 2;
}

export function skillFromRating(rapid = 100) {
  // Map academy ratings (≈100–400 beginner band, up to club strength) into 0.2–0.95.
  return Math.min(0.95, Math.max(0.2, Number(rapid) / 1200));
}

export function pickBotMove(chess, skill = 0.55) {
  const moves = chess.moves({ verbose: true });
  if (!moves.length) return null;

  const mate = moves.find((move) => move.san.includes("#"));
  if (mate) return mate;

  const scored = moves.map((move) => {
    let score = Math.random() * (1.15 - skill);
    if (move.san.includes("#")) score += 50;
    if (move.captured) score += 2 + (PIECE[move.captured] ?? 0) * skill;
    if (move.promotion) score += 5 * skill;
    if (move.san.includes("+")) score += 1.1 * skill;
    score += centreBonus(move.to) * 0.15 * skill;
    return { move, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const keep = Math.max(1, Math.ceil(scored.length * (1 - skill * 0.75)));
  const pool = scored.slice(0, keep);
  return pool[Math.floor(Math.random() * Math.min(3, pool.length))].move;
}

export function botThinkMs(skill = 0.55) {
  return 380 + Math.floor((1 - skill) * 720) + Math.floor(Math.random() * 420);
}
