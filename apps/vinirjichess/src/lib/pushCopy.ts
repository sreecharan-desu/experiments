/** Copy for live-game web-push. Pure — safe to unit test. */

const YOU_WON: Record<string, string> = {
  resignation: "Your opponent resigned.",
  timeout: "Your opponent ran out of time.",
  disconnect: "Your opponent left the board.",
  "no show": "Your opponent did not join.",
  "no start": "Your opponent did not move in time.",
  checkmate: "Checkmate — you won.",
  abandoned: "The board was abandoned.",
};

const YOU_LOST: Record<string, string> = {
  resignation: "You resigned.",
  timeout: "You ran out of time.",
  disconnect: "You left, and the game was awarded.",
  "no show": "You did not join in time.",
  "no start": "You did not move in time.",
  checkmate: "Checkmate — you lost.",
  abandoned: "The board was abandoned.",
};

const DRAW: Record<string, string> = {
  agreement: "Draw by agreement.",
  stalemate: "Draw by stalemate.",
  "threefold repetition": "Draw by repetition.",
  "insufficient material": "Draw — insufficient material.",
  "fifty-move rule": "Draw by the fifty-move rule.",
  "timeout vs insufficient material": "Draw — timeout vs insufficient material.",
  abandoned: "The game was abandoned.",
};

export type LiveColor = "white" | "black";
export type LiveResult = "white" | "black" | "draw";

export function gameOverPush(
  result: LiveResult,
  reason: string,
  color: LiveColor,
): { title: string; body: string } {
  if (result === "draw") {
    return {
      title: "Game drawn",
      body: DRAW[reason] || "The game is a draw.",
    };
  }
  const won = result === color;
  const table = won ? YOU_WON : YOU_LOST;
  return {
    title: won ? "You won" : "You lost",
    body: table[reason] || (won ? "The game is over — you won." : "The game is over — you lost."),
  };
}

export function feedbackResolvedPush(
  kind: "bug" | "feedback",
  message: string,
): { title: string; body: string } {
  const isBug = kind === "bug";
  const title = isBug ? "Bug resolved" : "Feedback addressed";
  const clean = message.replace(/\s+/g, " ").trim();
  const snippet = clean.length > 70 ? `${clean.slice(0, 67).trim()}…` : clean;
  const body = isBug
    ? `The issue you reported has been resolved: "${snippet}". Thank you for helping improve vinirjichess!`
    : `Your feedback has been addressed: "${snippet}". Thank you for helping improve vinirjichess!`;
  return { title, body };
}
