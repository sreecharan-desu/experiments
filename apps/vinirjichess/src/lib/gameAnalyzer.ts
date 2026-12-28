/**
 * Game Analysis Library
 *
 * CLIENT-SIDE ONLY: This module uses Web Workers and must run in a browser environment.
 * It analyzes chess games using Stockfish to classify moves as brilliant, good,
 * inaccuracies, mistakes, or blunders.
 *
 * Usage:
 * 1. Call analyzeGame(pgn, playerColor) from a client component
 * 2. Send the resulting GameAnalysis to POST /api/games/analyze to store it
 *
 * Note: Analysis can take 30-60 seconds for a full game.
 */
import { Chess } from "chess.js";

export interface MoveAnalysis {
  moveNumber: number;
  san: string; // "Nf3"
  fen: string;
  evaluation: number; // centipawns
  evalChange: number; // how much eval changed
  classification: 'brilliant' | 'good' | 'inaccuracy' | 'mistake' | 'blunder' | 'book';
  bestMove?: string; // if not the best move
}

export interface GameAnalysis {
  moves: MoveAnalysis[];
  summary: {
    brilliant: number;
    good: number;
    inaccuracy: number;
    mistake: number;
    blunder: number;
  };
  accuracy: number; // percentage
}

interface StockfishEvaluation {
  eval: number;
  bestMove: string;
}

const FALLBACK_EVAL: StockfishEvaluation = { eval: 0, bestMove: "" };

/** One worker for the whole game — spawning per position was slow and timed out. */
class StockfishSession {
  private worker: Worker;
  private ready = false;
  private pending: {
    resolve: (value: StockfishEvaluation) => void;
    evalScore: number;
    bestMove: string;
    timeout: number;
  } | null = null;

  constructor() {
    this.worker = new Worker("/sf-worker.js");
    this.worker.onmessage = (e) => this.onMessage(String(e.data));
    this.worker.onerror = () => this.finishPending(FALLBACK_EVAL);
    this.worker.postMessage("uci");
  }

  private onMessage(msg: string) {
    if (msg.startsWith("sf-error:")) {
      this.finishPending(FALLBACK_EVAL);
      return;
    }
    if (msg === "uciok") {
      this.worker.postMessage("isready");
      return;
    }
    if (msg === "readyok") {
      this.ready = true;
      return;
    }
    if (!this.pending) return;

    if (msg.startsWith("info") && msg.includes("score cp")) {
      const cpMatch = msg.match(/score cp (-?\d+)/);
      const pvMatch = msg.match(/ pv (.+)/);
      if (cpMatch) this.pending.evalScore = parseInt(cpMatch[1], 10);
      if (pvMatch) this.pending.bestMove = pvMatch[1].split(" ")[0] ?? "";
    }

    if (msg.startsWith("info") && msg.includes("score mate")) {
      const mateMatch = msg.match(/score mate (-?\d+)/);
      if (mateMatch) {
        const mateIn = parseInt(mateMatch[1], 10);
        this.pending.evalScore = mateIn > 0 ? 9999 : -9999;
      }
    }

    if (msg.startsWith("bestmove")) {
      const bm = msg.split(" ")[1];
      if (bm && !this.pending.bestMove) this.pending.bestMove = bm;
      this.finishPending({
        eval: this.pending.evalScore,
        bestMove: this.pending.bestMove,
      });
    }
  }

  private finishPending(result: StockfishEvaluation) {
    if (!this.pending) return;
    clearTimeout(this.pending.timeout);
    const { resolve } = this.pending;
    this.pending = null;
    resolve(result);
  }

  private waitReady(): Promise<void> {
    if (this.ready) return Promise.resolve();
    return new Promise((resolve) => {
      const tick = () => {
        if (this.ready) resolve();
        else window.setTimeout(tick, 25);
      };
      tick();
    });
  }

  async analyze(fen: string, movetimeMs = 700): Promise<StockfishEvaluation> {
    await this.waitReady();
    return new Promise((resolve) => {
      if (this.pending) {
        this.finishPending({
          eval: this.pending.evalScore,
          bestMove: this.pending.bestMove,
        });
      }

      const timeout = window.setTimeout(() => {
        this.worker.postMessage("stop");
        if (this.pending) {
          this.finishPending({
            eval: this.pending.evalScore,
            bestMove: this.pending.bestMove,
          });
        } else {
          resolve(FALLBACK_EVAL);
        }
      }, movetimeMs + 4000);

      this.pending = {
        resolve,
        evalScore: 0,
        bestMove: "",
        timeout,
      };

      this.worker.postMessage("stop");
      this.worker.postMessage("ucinewgame");
      this.worker.postMessage(`position fen ${fen}`);
      this.worker.postMessage(`go movetime ${movetimeMs}`);
    });
  }

  dispose() {
    if (this.pending) {
      clearTimeout(this.pending.timeout);
      this.pending = null;
    }
    this.worker.terminate();
  }
}

async function analyzePosition(
  session: StockfishSession,
  fen: string,
): Promise<StockfishEvaluation> {
  try {
    return await session.analyze(fen, 700);
  } catch {
    return FALLBACK_EVAL;
  }
}

function clampCp(value: number) {
  if (value >= 9000) return 1000;
  if (value <= -9000) return -1000;
  return Math.max(-1000, Math.min(1000, value));
}

/**
 * Classify a move based on evaluation change
 */
function classifyMove(
  evalChange: number,
  isPlayerWhite: boolean,
  deliveredMate = false,
): MoveAnalysis["classification"] {
  if (deliveredMate) return "brilliant";

  // Normalize eval change from the mover's perspective.
  const change = isPlayerWhite ? evalChange : -evalChange;

  if (change > 150) return "brilliant";
  if (change >= -80) return "good";
  if (change >= -180) return "inaccuracy";
  if (change >= -350) return "mistake";
  return "blunder";
}

/**
 * Analyze a complete chess game from PGN
 *
 * @param pgn - The PGN string of the game
 * @param playerColor - Which player's moves to analyze ('w' or 'b')
 * @param onProgress - Optional callback for progress updates (0-100)
 * @returns GameAnalysis with move classifications and accuracy score
 *
 * @example
 * ```typescript
 * const analysis = await analyzeGame(pgn, 'w', (progress) => {
 *   console.log(`Analysis progress: ${progress}%`);
 * });
 *
 * // Send to API to store
 * await fetch('/api/games/analyze', {
 *   method: 'POST',
 *   headers: {
 *     'Authorization': `Bearer ${token}`,
 *     'Content-Type': 'application/json'
 *   },
 *   body: JSON.stringify({ gameId, analysis })
 * });
 * ```
 */
export async function analyzeGame(
  pgn: string,
  playerColor: 'w' | 'b' = 'w',
  onProgress?: (progress: number) => void
): Promise<GameAnalysis> {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    throw new Error("analyzeGame must be called in a browser environment");
  }

  const session = new StockfishSession();

  const chess = new Chess();

  // Load PGN
  try {
    chess.loadPgn(pgn);
  } catch (err) {
    throw new Error('Invalid PGN: ' + (err as Error).message);
  }

  // Get all moves from the game
  const history = chess.history({ verbose: true });

  // Reset to starting position
  chess.reset();

  const moves: MoveAnalysis[] = [];
  const summary = {
    brilliant: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };

  let previousEval = 0; // Starting position is roughly equal

  try {
    // Analyze each move
    for (let i = 0; i < history.length; i++) {
    // Report progress
    if (onProgress) {
      const progress = Math.round((i / history.length) * 100);
      onProgress(progress);
    }
    const move = history[i];
    const moveNumber = Math.floor(i / 2) + 1;
    const isWhiteMove = i % 2 === 0;

    // First 8 plies are treated as opening book.
    if (i < 8) {
      chess.move(move.san);
      moves.push({
        moveNumber,
        san: move.san,
        fen: chess.fen(),
        evaluation: 0,
        evalChange: 0,
        classification: "book",
      });
      continue;
    }

    const isPlayerMove =
      (isWhiteMove && playerColor === "w") || (!isWhiteMove && playerColor === "b");

    if (!isPlayerMove) {
      chess.move(move.san);
      const deliveredMate = chess.isCheckmate();
      moves.push({
        moveNumber,
        san: move.san,
        fen: chess.fen(),
        evaluation: deliveredMate ? (isWhiteMove ? 9999 : -9999) : previousEval,
        evalChange: 0,
        classification: deliveredMate ? "brilliant" : "good",
      });
      if (deliveredMate) previousEval = isWhiteMove ? 9999 : -9999;
      continue;
    }

    const fenBefore = chess.fen();
    const bestEval = await analyzePosition(session, fenBefore);

    chess.move(move.san);
    const fenAfter = chess.fen();
    const deliveredMate = chess.isCheckmate();

    const actualEval = deliveredMate
      ? { eval: isWhiteMove ? 9999 : -9999, bestMove: "" }
      : await analyzePosition(session, fenAfter);

    const evalChange = clampCp(actualEval.eval) - clampCp(bestEval.eval);
    const classification = classifyMove(evalChange, isWhiteMove, deliveredMate);
    summary[classification === "book" ? "good" : classification]++;

    const playerMove = `${move.from}${move.to}${move.promotion || ""}`;
    const bestMove =
      !deliveredMate &&
      classification !== "good" &&
      classification !== "book" &&
      playerMove !== bestEval.bestMove
        ? bestEval.bestMove
        : undefined;

    moves.push({
      moveNumber,
      san: move.san,
      fen: fenAfter,
      evaluation: actualEval.eval,
      evalChange,
      classification,
      bestMove,
    });

    previousEval = actualEval.eval;
    }

    // Calculate accuracy percentage
    // Good moves and brilliant moves count as 100%,
    // inaccuracies as 50%, mistakes as 25%, blunders as 0%
    const playerMoves = moves.filter((m, i) => {
      const isWhiteMove = i % 2 === 0;
      return (isWhiteMove && playerColor === "w") || (!isWhiteMove && playerColor === "b");
    });

    const totalPoints = playerMoves.reduce((sum, move) => {
      switch (move.classification) {
        case "brilliant":
        case "good":
        case "book":
          return sum + 1;
        case "inaccuracy":
          return sum + 0.5;
        case "mistake":
          return sum + 0.25;
        case "blunder":
          return sum + 0;
        default:
          return sum;
      }
    }, 0);

    const accuracy =
      playerMoves.length > 0 ? Math.round((totalPoints / playerMoves.length) * 100) : 0;

    if (onProgress) {
      onProgress(100);
    }

    return {
      moves,
      summary,
      accuracy,
    };
  } finally {
    session.dispose();
  }
}
