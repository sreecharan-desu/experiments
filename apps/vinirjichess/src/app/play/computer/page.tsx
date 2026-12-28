"use client";

import { useState, useCallback, useMemo, useEffect, useRef, type ReactNode, Suspense } from "react";
import type { Chess, Square } from "chess.js";
import Board from "@/components/chess/Board";
import { usePremove } from "@/hooks/usePremove";
import { BoardStage } from "@/components/chess/BoardStage";
import PlayerBar, { getCapturedPieces } from "@/components/chess/PlayerBar";
import GameOverDialog from "@/components/chess/GameOverDialog";
import { Confetti } from "@/components/Confetti";
import { useStockfish } from "@/hooks/useStockfish";
import { useStockfishOpponent } from "@/hooks/useStockfishOpponent";
import { playMoveResultSound, playSound, unlockAudio } from "@/lib/moveSound";
import { viewerPhotoURL } from "@/lib/displayName";
import { useChessPlySounds } from "@/hooks/useChessPlySounds";
import { useAuth } from "@/context/AuthContext";
import { VinirjiLoader } from "@/components/BrandMark";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/Card";
import { MoveNav } from "@/components/chess/MoveNav";
import { BoardThemePicker, BoardToolbar } from "@/components/chess/BoardThemePicker";
import { BoardFullscreenButton } from "@/components/chess/BoardFullscreenButton";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { BOARD_STAGE_FS, useFullscreen } from "@/hooks/useFullscreen";
import { cn } from "@/lib/cn";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Shuffle } from "lucide-react";
import { toast } from "sonner";
import { HINT_ANALYSIS_DEPTH, MAX_HINTS_PER_GAME } from "@/lib/constants";
import { COMPUTER_LEVELS, computerOpponent, isComputerLevel, type ComputerLevel } from "@/lib/computerOpponents";
import { isCustomStartFen } from "@/lib/computerPersonality";
import { UserAvatar } from "@/components/UserAvatar";
import {
  createChess,
  parseUciMove,
  replayStoredMoves,
  toStoredMove,
  tryCoordMove,
  turnFromFen,
  type StoredMove,
} from "@/lib/chessMoves";
import { playUserMove } from "@/lib/promotion";
import {
  forgetStartFen,
  isPlayableFen,
  parsePlayableFen,
} from "@/lib/setupPosition";

const TIME_OPTIONS = [
  { label: "1 min", initial: 60_000, increment: 0, category: "Bullet" },
  { label: "1 | 1", initial: 60_000, increment: 1_000, category: "Bullet" },
  { label: "2 | 1", initial: 120_000, increment: 1_000, category: "Bullet" },
  { label: "3 min", initial: 180_000, increment: 0, category: "Blitz" },
  { label: "3 | 2", initial: 180_000, increment: 2_000, category: "Blitz" },
  { label: "5 min", initial: 300_000, increment: 0, category: "Blitz" },
  { label: "10 min", initial: 600_000, increment: 0, category: "Rapid" },
  { label: "15 | 10", initial: 900_000, increment: 10_000, category: "Rapid" },
  { label: "30 min", initial: 1_800_000, increment: 0, category: "Classical" },
];

type ColorChoice = "white" | "black" | "random";

function clockFace(opt: { initial: number; increment: number }) {
  return `${opt.initial / 60_000}+${opt.increment / 1_000}`;
}

function gameOutcome(position: Chess): { result: "white" | "black" | "draw"; reason: string } | null {
  if (position.isCheckmate()) {
    return { result: position.turn() === "w" ? "black" : "white", reason: "Checkmate" };
  }
  if (position.isStalemate()) return { result: "draw", reason: "Stalemate" };
  if (position.isThreefoldRepetition()) return { result: "draw", reason: "Threefold repetition" };
  if (position.isInsufficientMaterial()) return { result: "draw", reason: "Insufficient material" };
  if (position.isDraw()) return { result: "draw", reason: "Draw" };
  return null;
}

function SetupCell({
  selected,
  onClick,
  children,
  className,
  title,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      title={title}
      onClick={onClick}
      className={cn(
        "rounded-pill text-center transition-colors duration-150",
        selected ? "bg-brand text-ink" : "bg-brand/45 text-ink hover:bg-brand",
        className,
      )}
    >
      {children}
    </button>
  );
}

export default function ComputerPlayPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50dvh] items-center justify-center">
          <VinirjiLoader />
        </div>
      }
    >
      <ComputerPlayPageInner />
    </Suspense>
  );
}

function ComputerPlayPageInner() {
  const { user, profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlFen = useMemo(() => parsePlayableFen(searchParams.get("fen")), [searchParams]);
  const [storedFen, setStoredFen] = useState<string | null>(null);
  const startFen = urlFen ?? storedFen;
  const customStart = isCustomStartFen(startFen);
  const challengeMode = searchParams.get("go") === "1";
  const [difficulty, setDifficulty] = useState<ComputerLevel>(() => {
    if (typeof window === "undefined") return 1;
    const raw = Number(new URLSearchParams(window.location.search).get("level"));
    return isComputerLevel(raw) ? raw : 1;
  });
  const [playerColor, setPlayerColor] = useState<"white" | "black">("white");
  const [colorChoice, setColorChoice] = useState<ColorChoice>("white");
  const [timeOption, setTimeOption] = useState<(typeof TIME_OPTIONS)[number] | null>(null);
  const [game, setGame] = useState(() => {
    if (typeof window === "undefined") return createChess(null);
    const fen = parsePlayableFen(new URLSearchParams(window.location.search).get("fen"));
    return createChess(fen);
  });
  const [playedMoves, setPlayedMoves] = useState<StoredMove[]>([]);
  const moveList = playedMoves.map((m) => m.san);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [whiteTime, setWhiteTime] = useState(0);
  const [blackTime, setBlackTime] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameResult, setGameResult] = useState<{ result: "white" | "black" | "draw"; reason: string } | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [selectedTime, setSelectedTime] = useState(TIME_OPTIONS[6]); // 10 min Rapid
  const [gameKey, setGameKey] = useState(0);
  const [savedGameId, setSavedGameId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const saveAttemptedRef = useRef(false);
  const playedMovesRef = useRef<StoredMove[]>([]);
  const liveFenRef = useRef(createChess(startFen).fen());
  const hintRequestRef = useRef(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [showHintLoading, setShowHintLoading] = useState(false);
  const [hintData, setHintData] = useState<{
    uci: string;
    san: string;
    from: Square;
    to: Square;
  } | null>(null);
  const [resultOpen, setResultOpen] = useState(false);
  const [reviewPly, setReviewPly] = useState<number | null>(null);
  const [autoplay, setAutoplay] = useState(false);

  useEffect(() => {
    const raw = searchParams.get("tc")?.trim().replace("|", "+").replace(/\s/g, "") ?? "";
    if (!raw) return;
    const match = TIME_OPTIONS.find((opt) => clockFace(opt) === raw);
    if (match) setSelectedTime(match);
  }, [searchParams]);

  useEffect(() => {
    const raw = Number(searchParams.get("level"));
    if (isComputerLevel(raw)) setDifficulty(raw);
  }, [searchParams]);

  useEffect(() => {
    const raw = searchParams.get("fen");
    if (urlFen) {
      setStoredFen(urlFen);
      return;
    }
    if (raw) {
      toast.error("That position is not legal to play.");
      return;
    }
    forgetStartFen();
    setStoredFen(null);
  }, [urlFen, searchParams]);

  useEffect(() => {
    if (timeOption) return;
    try {
      const next = createChess(startFen);
      setGame(next);
      liveFenRef.current = next.fen();
    } catch {
      const next = createChess(null);
      setGame(next);
      liveFenRef.current = next.fen();
    }
  }, [startFen, timeOption]);

  const appliedStartColor = useRef(false);
  useEffect(() => {
    if (!startFen || timeOption || appliedStartColor.current) return;
    appliedStartColor.current = true;
    setColorChoice(turnFromFen(startFen) === "b" ? "black" : "white");
  }, [startFen, timeOption]);

  const sf = useStockfish({ enabled: !challengeMode });
  const stopBestMove = sf.stop;
  const opponent = useStockfishOpponent();
  const playExtrasRef = useRef({ sf, timeOption });
  playExtrasRef.current = { sf, timeOption };
  const stageRef = useRef<HTMLDivElement>(null);
  const { active: isFullscreen, toggle: toggleFullscreen, supported: fullscreenOk } =
    useFullscreen(stageRef);

  const activeSide = useMemo(() => {
    if (!gameStarted || gameResult || !timeOption?.initial) return null;
    return game.turn();
  }, [gameStarted, gameResult, game, timeOption]);

  const lastPly = moveList.length - 1;
  const gameOver = Boolean(gameResult);
  const ply = reviewPly ?? lastPly;
  const viewingPast = ply < lastPly;

  const reviewGame = useMemo(() => {
    if (!viewingPast) return game;
    try {
      return replayStoredMoves(playedMoves.slice(0, ply + 1), startFen);
    } catch {
      return game;
    }
  }, [game, viewingPast, ply, playedMoves, startFen]);

  const reviewLastMove = useMemo(() => {
    if (ply < 0 || !playedMoves[ply]) return viewingPast ? null : lastMove;
    const move = playedMoves[ply];
    return { from: move.from as Square, to: move.to as Square };
  }, [viewingPast, ply, playedMoves, lastMove]);

  const captured = useMemo(() => getCapturedPieces(reviewGame.fen()), [reviewGame]);

  useChessPlySounds(moveList, ply, viewingPast || Boolean(gameResult));

  useEffect(() => {
    if (!gameResult) {
      setResultOpen(false);
      setReviewPly(null);
      setAutoplay(false);
      return;
    }
    setReviewPly(null);
    setAutoplay(false);
    const win = gameResult.result === playerColor;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delay = reduced ? 0 : win ? 1200 : 450;
    const t = window.setTimeout(() => setResultOpen(true), delay);
    return () => window.clearTimeout(t);
    // Only react to the game ending or restarting, not every extra ply.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameResult]);

  const goToPly = useCallback(
    (next: number) => {
      unlockAudio();
      const clamped = Math.max(-1, Math.min(lastPly, next));
      setReviewPly(clamped >= lastPly ? null : clamped);
    },
    [lastPly],
  );

  useEffect(() => {
    if (!autoplay || !gameOver) return;
    if (ply >= lastPly) {
      setAutoplay(false);
      return;
    }
    const timer = window.setTimeout(() => goToPly(ply + 1), 800);
    return () => window.clearTimeout(timer);
  }, [autoplay, gameOver, ply, lastPly, goToPly]);

  useEffect(() => {
    if (!timeOption || resultOpen) return;
    const onKey = (event: KeyboardEvent) => {
      const node = event.target as HTMLElement | null;
      if (node?.closest("input, textarea, select, [contenteditable=true]")) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setAutoplay(false);
        goToPly(ply - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setAutoplay(false);
        goToPly(ply + 1);
      } else if ((event.key === " " || event.key === "Spacebar") && gameOver) {
        if (event.repeat) return;
        event.preventDefault();
        unlockAudio();
        setAutoplay((on) => {
          if (on) return false;
          if (ply >= lastPly) goToPly(-1);
          return true;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [timeOption, gameOver, resultOpen, ply, lastPly, goToPly]);

  useEffect(() => {
    if (authLoading || !user || profile) return;
    toast.info("Set up your profile on the home page to save games and ratings.");
  }, [authLoading, user, profile]);

  // Warn before closing tab during active game
  useEffect(() => {
    if (!gameStarted || gameResult) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = ''; // Chrome requires returnValue to be set
      return ''; // Some browsers show this message
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [gameStarted, gameResult]);

  const applyLegalMove = useCallback(
    (
      expectedFen: string,
      move: { from: Square; to: Square; promotion?: string },
      incrementSide?: "w" | "b",
    ) => {
      if (liveFenRef.current !== expectedFen) return null;
      const next = replayStoredMoves(playedMovesRef.current, startFen);
      const result = playUserMove(next, move);
      if (!result) return null;

      const played = toStoredMove(result);
      playedMovesRef.current = [...playedMovesRef.current, played];
      liveFenRef.current = next.fen();
      setGame(next);
      setPlayedMoves(playedMovesRef.current);
      setLastMove({ from: played.from as Square, to: played.to as Square });
      setHintData(null);

      const extras = playExtrasRef.current;
      playMoveResultSound(result, {
        check: next.inCheck(),
        gameOver: next.isCheckmate() || next.isDraw(),
      });
      if (extras.timeOption?.increment && incrementSide) {
        if (incrementSide === "w") setWhiteTime((t) => t + extras.timeOption!.increment);
        else setBlackTime((t) => t + extras.timeOption!.increment);
      }
      const outcome = gameOutcome(next);
      if (outcome) setGameResult(outcome);
      return result;
    },
    [startFen],
  );

  const getEngineMove = opponent.getMove;
  const cancelEngineMove = opponent.cancel;
  const resetOpponent = opponent.reset;
  const liveFen = game.fen();
  const liveTurn = game.turn();

  useEffect(() => {
    if (!difficulty || !gameStarted || gameResult) return;
    const aiColor = playerColor === "white" ? "b" : "w";
    if (liveTurn !== aiColor) return;

    const requestedFen = liveFen;
    let cancelled = false;

    getEngineMove(requestedFen, difficulty, { strong: customStart })
      .then((moveUci) => {
        if (cancelled) return;
        const parsed = parseUciMove(moveUci);
        if (!parsed) {
          console.error("AI provided invalid move:", moveUci);
          return;
        }
        const applied =
          applyLegalMove(requestedFen, parsed, aiColor) ??
          (!parsed.promotion
            ? applyLegalMove(requestedFen, { ...parsed, promotion: "q" }, aiColor)
            : null);
        if (!applied) console.error("AI provided invalid move:", moveUci);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "";
        if (message.includes("Already calculating") || message.includes("cancelled")) return;
        console.error("AI move failed:", err);
      });

    return () => {
      cancelled = true;
      cancelEngineMove();
    };
  }, [
    applyLegalMove,
    cancelEngineMove,
    difficulty,
    gameResult,
    gameStarted,
    getEngineMove,
    liveFen,
    liveTurn,
    playerColor,
    customStart,
  ]);

  // Save game once when it ends. Never retry on failure — that caused the win dialog to flicker.
  useEffect(() => {
    if (!gameResult || !user || !difficulty || saveAttemptedRef.current) return;
    saveAttemptedRef.current = true;

    const saveGame = async () => {
      try {
        const token = await user.getIdToken();
        const gameId = `game_${Date.now()}_${user.uid}`;

        const moves = playedMovesRef.current.map((move, idx) => ({
          san: move.san,
          from: move.from,
          to: move.to,
          ...(move.promotion ? { promotion: move.promotion } : {}),
          moveNumber: Math.floor(idx / 2) + 1,
          color: idx % 2 === 0 ? "white" : "black",
        }));

        const response = await fetch("/api/games/save", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            gameId,
            moves,
            fen: game.fen(),
            pgn: game.pgn(),
            startFen,
            result: gameResult,
            opponentLevel: difficulty,
            playerColor,
            hintsUsed,
            timeControl: {
              initial: timeOption?.initial ?? 0,
              increment: timeOption?.increment ?? 0,
            },
          }),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          const verificationFailed = data.code === "VERIFICATION_FAILED";
          const message =
            data.code === "PROFILE_REQUIRED"
              ? "Finish setting up your profile on the home page to save games and ratings."
              : verificationFailed
                ? "This game could not be saved."
                : typeof data.error === "string"
                  ? data.error
                  : "Could not save this game.";
          setSaveError(message);
          if (data.code === "PROFILE_REQUIRED") {
            toast.error("Profile required", { description: message });
          } else {
            toast.error("Game not saved", { description: message });
          }
          return;
        }

        setSavedGameId(gameId);
        setSaveError(null);
      } catch (error) {
        console.error("Failed to save game:", error);
        const message = error instanceof Error ? error.message : "Could not save this game.";
        setSaveError(message);
        toast.error("Game not saved", { description: message });
      }
    };

    void saveGame();
  }, [gameResult, user, difficulty, game, playerColor, hintsUsed, timeOption, startFen]);

  const fen = game.fen();

  useEffect(() => {
    if (opponent.isThinking) stopBestMove();
  }, [opponent.isThinking, stopBestMove]);

  const handleTimeout = useCallback(
    (side: "w" | "b") => {
      playSound("end");
      setGameResult({ result: side === "w" ? "black" : "white", reason: "Time out" });
    },
    []
  );

  // The side to move burns real time. Deltas are measured against the wall
  // clock so a throttled background tab cannot gain the player extra seconds.
  useEffect(() => {
    if (!activeSide) return;

    let last = Date.now();
    const setTime = activeSide === "w" ? setWhiteTime : setBlackTime;

    const id = setInterval(() => {
      const now = Date.now();
      const delta = now - last;
      last = now;
      setTime((remaining) => Math.max(0, remaining - delta));
    }, 100);

    return () => clearInterval(id);
  }, [activeSide]);

  const activeTime = activeSide === "w" ? whiteTime : activeSide === "b" ? blackTime : null;

  useEffect(() => {
    if (activeSide && activeTime === 0) handleTimeout(activeSide);
  }, [activeSide, activeTime, handleTimeout]);

  const requestHint = useCallback(async () => {
    if (hintsUsed >= MAX_HINTS_PER_GAME || gameResult) return;

    const fen = liveFenRef.current;
    const requestId = ++hintRequestRef.current;
    setHintData(null);
    setShowHintLoading(true);

    try {
      const engine = sf;
      let uci =
        engine.bestMove && engine.bestMoveFen === fen ? engine.bestMove : null;
      if (!uci) {
        uci = await engine.getBestMove(fen, HINT_ANALYSIS_DEPTH);
      }
      if (requestId !== hintRequestRef.current || liveFenRef.current !== fen) {
        setShowHintLoading(false);
        return;
      }

      const parsed = parseUciMove(uci);
      if (!parsed) {
        throw new Error("Invalid move from Stockfish");
      }
      const tempGame = createChess(fen);
      const move = tryCoordMove(tempGame, parsed);
      if (!move) {
        throw new Error("Invalid move from Stockfish");
      }

      setHintData({
        uci,
        san: move.san,
        from: parsed.from,
        to: parsed.to,
      });
      setHintsUsed((prev) => prev + 1);
      setShowHintLoading(false);
    } catch (error) {
      if (requestId !== hintRequestRef.current) return;
      const message = error instanceof Error ? error.message : "";
      if (message.includes("cancelled")) {
        setShowHintLoading(false);
        return;
      }
      console.error("Hint failed:", error);
      setShowHintLoading(false);
      toast.error("Could not calculate a hint", { description: "Please try again." });
    }
  }, [hintsUsed, gameResult, sf]);

  useEffect(() => {
    if (timeOption) return;
    setFlipped(colorChoice === "black");
  }, [colorChoice, timeOption]);

  const startGame = useCallback(
    (opt: (typeof TIME_OPTIONS)[number], diff: ComputerLevel, color: "white" | "black") => {
      hintRequestRef.current += 1;
      stopBestMove();
      resetOpponent();
      let next;
      try {
        next = createChess(startFen);
        if (startFen && !isPlayableFen(next.fen())) {
          toast.error("This position is not legal to play.");
          return;
        }
      } catch {
        toast.error("Could not start from this position.");
        return;
      }
      playedMovesRef.current = [];
      liveFenRef.current = next.fen();
      setTimeOption(opt);
      setDifficulty(diff);
      setPlayerColor(color);
      setGame(next);
      setPlayedMoves([]);
      setLastMove(null);
      setWhiteTime(opt.initial);
      setBlackTime(opt.initial);
      setGameStarted(true); // Start game immediately so AI can move if player is black
      setGameResult(null);
      setFlipped(color === "black");
      setGameKey((k) => k + 1);
      setHintsUsed(0);
      setShowHintLoading(false);
      setHintData(null);
      setSavedGameId(null);
      setSaveError(null);
      saveAttemptedRef.current = false;
      setResultOpen(false);
      setReviewPly(null);
      setAutoplay(false);
      unlockAudio();
      playSound("start");
    },
    [resetOpponent, startFen, stopBestMove],
  );

  const handleMove = useCallback(
    (move: { from: Square; to: Square; promotion?: string }) => {
      if (viewingPast || gameResult) return false;

      if (!timeOption) {
        const chosenColor =
          colorChoice === "random"
            ? Math.random() < 0.5
              ? "white"
              : "black"
            : colorChoice;
        startGame(selectedTime, difficulty, chosenColor);
      }

      const expectedFen = liveFenRef.current;
      const result = applyLegalMove(expectedFen, move, turnFromFen(expectedFen));
      if (!result) return false;
      setGameStarted(true);
      return true;
    },
    [
      applyLegalMove,
      colorChoice,
      difficulty,
      gameResult,
      selectedTime,
      startGame,
      timeOption,
      viewingPast,
    ],
  );

  const resetToLobby = useCallback(() => {
    hintRequestRef.current += 1;
    stopBestMove();
    resetOpponent();
    const next = createChess(startFen);
    playedMovesRef.current = [];
    liveFenRef.current = next.fen();
    setGameResult(null);
    setSavedGameId(null);
    setSaveError(null);
    saveAttemptedRef.current = false;
    setGameStarted(false);
    setTimeOption(null);
    setGame(next);
    setPlayedMoves([]);
    setLastMove(null);
    setHintsUsed(0);
    setShowHintLoading(false);
    setHintData(null);
    setResultOpen(false);
    setReviewPly(null);
    setAutoplay(false);
    if (challengeMode) {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("go");
      const query = params.toString();
      router.replace(query ? `/play/computer?${query}` : "/play/computer");
    }
  }, [challengeMode, resetOpponent, router, searchParams, startFen, stopBestMove]);

  useEffect(() => {
    return () => {
      hintRequestRef.current += 1;
    };
  }, []);

  const autoStarted = useRef(false);
  useEffect(() => {
    if (!challengeMode || autoStarted.current || timeOption) return;
    autoStarted.current = true;
    const color = startFen && turnFromFen(startFen) === "b" ? "black" : "white";
    startGame(selectedTime, 6, color);
  }, [challengeMode, selectedTime, startFen, startGame, timeOption]);

  useEffect(() => {
    if (timeOption) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key !== " " && event.key !== "Spacebar") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const node = event.target as HTMLElement | null;
      if (node?.closest("input, textarea, select, [contenteditable=true]")) return;
      if (!opponent.isReady) return;
      event.preventDefault();
      const color =
        colorChoice === "random" ? (Math.random() < 0.5 ? "white" : "black") : colorChoice;
      startGame(selectedTime, difficulty, color);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [timeOption, opponent.isReady, colorChoice, selectedTime, difficulty, startGame]);

  const topSide = flipped ? "w" : "b";
  const bottomSide = flipped ? "b" : "w";
  const seatedColor = timeOption
    ? playerColor
    : colorChoice === "random"
      ? "white"
      : colorChoice;
  const youName = profile?.name || user?.displayName || "You";
  const youPhoto = viewerPhotoURL(user, profile);
  const bot = computerOpponent(difficulty);
  const opponentName = bot.name;
  const opponentPhoto = bot.photoURL;
  const youAre = (side: "w" | "b") =>
    (side === "w" && seatedColor === "white") || (side === "b" && seatedColor === "black");
  const clockFor = (side: "w" | "b") =>
    timeOption ? (side === "w" ? whiteTime : blackTime) : selectedTime.initial;

  const myColorLetter = seatedColor === "white" ? "w" : "b";
  const myTurn =
    !gameResult &&
    !viewingPast &&
    !opponent.isThinking &&
    turnFromFen(fen) === myColorLetter;
  const premoveOk = Boolean(timeOption) && !gameResult && !viewingPast;
  const { premove, setPremove, clearPremove } = usePremove({
    enabled: premoveOk,
    fen,
    myTurn,
    onPlay: handleMove,
  });

  const renderMoveNav = (mode: "bar" | "compact") => (
    <MoveNav
      bar={mode === "bar"}
      compact={mode === "compact"}
      ply={ply}
      lastPly={lastPly}
      san={ply >= 0 ? moveList[ply] : undefined}
      status={
        opponent.isThinking && !viewingPast
          ? "Thinking…"
          : viewingPast && !gameOver
            ? "Reviewing"
            : hintData
              ? `Hint ${hintData.san}`
              : null
      }
      onGoTo={(next) => {
        setAutoplay(false);
        goToPly(next);
      }}
      showAutoplay={gameOver}
      autoplay={autoplay}
      onToggleAutoplay={() => {
        unlockAudio();
        if (autoplay) {
          setAutoplay(false);
          return;
        }
        if (ply >= lastPly) goToPly(-1);
        setAutoplay(true);
      }}
      hint={gameOver ? "Arrow keys or space" : "Arrow keys to step"}
    />
  );

  return (
    <div
      ref={stageRef}
      className={cn(
        "flex min-h-0 flex-col bg-canvas",
        BOARD_STAGE_FS,
        "[&:fullscreen]:p-1 sm:[&:fullscreen]:p-2",
        !timeOption && "max-lg:!h-auto max-lg:!max-h-none max-lg:overflow-y-auto",
      )}
      style={isFullscreen ? { height: "100%", maxHeight: "none" } : undefined}
    >
      <div
        className={cn(
          "mx-auto flex min-h-0 w-full flex-1 flex-col p-1 sm:p-2",
          timeOption
            ? "overflow-hidden lg:flex-row lg:items-stretch lg:gap-4 lg:px-3 lg:py-2"
            : "gap-3 lg:h-full lg:flex-row lg:items-center lg:justify-center lg:gap-6 lg:overflow-hidden lg:px-5 lg:py-3",
        )}
      >
        <div
          className={cn(
            "mx-auto flex w-full max-w-full flex-col",
            timeOption
              ? "min-h-0 min-w-0 flex-1 overflow-hidden"
              : "abc-play-board shrink-0",
          )}
        >
          <PlayerBar
            compact
            name={youAre(topSide) ? youName : opponentName}
            side={topSide}
            time={clockFor(topSide)}
            isActive={Boolean(timeOption) && activeSide === topSide}
            capturedPieces={topSide === "w" ? captured.white : captured.black}
            materialDiff={topSide === "w" ? captured.whiteDiff : captured.blackDiff}
            photoURL={youAre(topSide) ? youPhoto : opponentPhoto}
            showCaptures={!challengeMode}
          />

          {timeOption ? (
            <BoardStage>
              <Board
                key={gameKey}
                game={reviewGame}
                onMove={handleMove}
                flipped={flipped}
                playerColor={seatedColor === "white" ? "w" : "b"}
                lastMove={reviewLastMove}
                disabled={!timeOption || !!gameResult || opponent.isThinking || viewingPast}
                allowPremove={premoveOk}
                premove={premove}
                onSetPremove={setPremove}
                onClearPremove={clearPremove}
                showCoordinates
                bestMove={!viewingPast ? (hintData?.uci ?? null) : null}
                highlights={
                  !viewingPast && hintData ? [hintData.from, hintData.to] : undefined
                }
                className="h-full w-full"
              />
            </BoardStage>
          ) : (
            <div className="flex aspect-square w-full min-w-0 items-center justify-center">
              <div className="flex h-full w-full items-stretch justify-center gap-1.5">
                <div className="min-h-0 min-w-0 flex-1">
                  <Board
                    key={gameKey}
                    game={reviewGame}
                    onMove={handleMove}
                    flipped={flipped}
                    playerColor={seatedColor === "white" ? "w" : "b"}
                    lastMove={reviewLastMove}
                    disabled={!opponent.isReady || !!gameResult || opponent.isThinking || viewingPast}
                    allowPremove={premoveOk}
                    premove={premove}
                    onSetPremove={setPremove}
                    onClearPremove={clearPremove}
                    showCoordinates
                    className="h-full w-full"
                  />
                </div>
              </div>
            </div>
          )}

          <PlayerBar
            compact
            name={youAre(bottomSide) ? youName : opponentName}
            side={bottomSide}
            time={clockFor(bottomSide)}
            isActive={Boolean(timeOption) && activeSide === bottomSide}
            capturedPieces={bottomSide === "w" ? captured.white : captured.black}
            materialDiff={bottomSide === "w" ? captured.whiteDiff : captured.blackDiff}
            photoURL={youAre(bottomSide) ? youPhoto : opponentPhoto}
            showCaptures={!challengeMode}
          />

          {!timeOption ? (
            <div className="flex h-8 shrink-0 items-center justify-between gap-1 px-1 lg:hidden">
              <span className="text-[11px] font-medium text-muted">
                Tap any piece to start playing
              </span>
              <BoardFullscreenButton
                icon
                active={isFullscreen}
                onToggle={toggleFullscreen}
                supported={fullscreenOk}
              />
            </div>
          ) : null}

          {timeOption ? (
            <div className="grid h-[4.75rem] shrink-0 grid-rows-2 gap-1 px-0.5 pb-[max(0.2rem,env(safe-area-inset-bottom))] pt-0.5 lg:hidden">
              <div className="flex min-w-0 items-center gap-1">
                <div className="min-w-0 flex-1">{renderMoveNav("bar")}</div>
                <BoardFullscreenButton
                  icon
                  active={isFullscreen}
                  onToggle={toggleFullscreen}
                  supported={fullscreenOk}
                />
              </div>
              <div className={cn("grid gap-1", challengeMode ? "grid-cols-2" : "grid-cols-3")}>
                {!challengeMode ? (
                  <>
                    <Button
                      size="sm"
                      variant={hintData ? "primary" : "secondary"}
                      className="h-8 px-1 text-[11px]"
                      onClick={requestHint}
                      disabled={
                        showHintLoading ||
                        hintsUsed >= MAX_HINTS_PER_GAME ||
                        !!gameResult ||
                        !sf.isReady ||
                        opponent.isThinking ||
                        viewingPast
                      }
                    >
                      {showHintLoading ? "…" : `Hint ${MAX_HINTS_PER_GAME - hintsUsed}`}
                    </Button>
                  </>
                ) : null}
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 px-1 text-[11px]"
                  onClick={() => setFlipped((f) => !f)}
                >
                  Flip
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 px-1 text-[11px]"
                  onClick={() => {
                    opponent.cancel();
                    startGame(selectedTime, difficulty, playerColor);
                  }}
                >
                  New
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <div
          className={cn(
            "flex w-full flex-col gap-3",
            timeOption
              ? "hidden lg:flex lg:h-full lg:min-h-0 lg:w-[min(100%,380px)] xl:w-[420px]"
              : "shrink-0 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:h-full lg:min-h-0 lg:w-[min(100%,380px)] lg:pb-0 xl:w-[420px]",
          )}
        >
          {timeOption ? (
            <>
              <Card className="flex max-h-52 flex-col lg:max-h-none lg:min-h-0 lg:flex-1">
                <CardHeader
                  title="Moves"
                  action={
                    <div className="flex items-center gap-2">
                      <BoardThemePicker size="sm" />
                      <SoundToggle />
                      <BoardFullscreenButton
                        active={isFullscreen}
                        onToggle={toggleFullscreen}
                        supported={fullscreenOk}
                      />
                    </div>
                  }
                />
                <CardBody className="min-h-0 flex-1 overflow-y-auto py-3">
                  {moveList.length === 0 ? (
                    <p className="text-xs text-muted">Make your first move.</p>
                  ) : (
                    <div className="grid grid-cols-[auto_1fr_1fr] gap-x-3 gap-y-1 font-mono text-sm text-ink">
                      {Array.from({ length: Math.ceil(moveList.length / 2) }).map((_, i) => (
                        <div key={i} className="contents">
                          <span className="text-xs tabular-nums text-muted">{i + 1}.</span>
                          {[moveList[i * 2], moveList[i * 2 + 1]].map((san, j) => {
                            const index = i * 2 + j;
                            if (!san) return <span key={j} />;
                            const current = ply === index;
                            return (
                              <button
                                key={j}
                                type="button"
                                onClick={() => { setAutoplay(false); goToPly(index); }}
                                className={cn(
                                  "rounded-[5px] px-1 text-left font-medium hover:bg-brand-tint",
                                  current && "bg-brand text-ink",
                                )}
                              >
                                {san}
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  )}
                </CardBody>
                <CardFooter className="shrink-0">
                  {renderMoveNav("compact")}
                </CardFooter>
              </Card>

              {gameResult ? (
                <Card>
                  <CardBody className="grid grid-cols-2 gap-2">
                    {savedGameId ? (
                      <Button asChild size="sm" className="col-span-2 w-full">
                        <Link href={`/play/computer/report/${savedGameId}`}>View report</Link>
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="secondary"
                      className="w-full"
                      onClick={() => {
                        if (timeOption && difficulty) {
                          setGameResult(null);
                          setSavedGameId(null);
                          setSaveError(null);
                          saveAttemptedRef.current = false;
                          startGame(timeOption, difficulty, playerColor);
                        }
                      }}
                    >
                      Rematch
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="w-full"
                      onClick={resetToLobby}
                    >
                      New game
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="col-span-2 w-full"
                      onClick={() => setResultOpen(true)}
                    >
                      Show result
                    </Button>
                  </CardBody>
                </Card>
              ) : null}

              <Card>
                <CardBody className="grid grid-cols-2 gap-2">
                  {!challengeMode ? (
                    <>
                      <Button
                        size="sm"
                        variant={hintData ? "primary" : "secondary"}
                        className="col-span-2 w-full"
                        onClick={requestHint}
                        loading={showHintLoading}
                        disabled={hintsUsed >= MAX_HINTS_PER_GAME || !!gameResult || !sf.isReady || opponent.isThinking || viewingPast}
                        title={hintsUsed >= MAX_HINTS_PER_GAME ? "No hints left" : "Show the best move"}
                      >
                        Hint ({MAX_HINTS_PER_GAME - hintsUsed})
                      </Button>
                    </>
                  ) : null}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="w-full"
                    onClick={() => setFlipped((f) => !f)}
                  >
                    Flip
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="w-full"
                    onClick={() => {
                      opponent.cancel();
                      startGame(selectedTime, difficulty, playerColor);
                    }}
                  >
                    New game
                  </Button>
                  <Link
                    href="/play"
                    className="col-span-2 inline-flex h-8 w-full items-center justify-center rounded-control border border-brand/40 bg-transparent text-xs font-medium text-ink hover:bg-brand-tint"
                  >
                    Exit
                  </Link>
                </CardBody>
              </Card>
            </>
          ) : (
            <Card className="flex flex-col overflow-hidden lg:min-h-0 lg:flex-1">
              <CardHeader
                className="border-brand/40 bg-brand/35"
                title="Play vs computer"
                action={
                  <Link href="/play" className="text-[13px] font-medium text-muted hover:text-ink">
                    Back
                  </Link>
                }
              />
              <CardBody className="flex flex-col gap-3 sm:gap-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                {customStart ? (
                  <p className="rounded-control border border-brand/40 bg-brand-tint px-3 py-2 text-sm">
                    Playing from a custom position. The computer plays at full strength.{" "}
                    <Link
                      href={
                        startFen
                          ? `/play/analysis?fen=${encodeURIComponent(startFen)}`
                          : "/play/analysis"
                      }
                      className="font-medium underline"
                    >
                      Edit this position
                    </Link>
                  </p>
                ) : null}
                <div>
                  <p className="text-eyebrow mb-1.5 text-muted">Board</p>
                  <div className="rounded-control border border-ink/10 bg-surface px-3 py-2.5">
                    <BoardToolbar
                      extra={
                        <BoardFullscreenButton
                          active={isFullscreen}
                          onToggle={toggleFullscreen}
                          supported={fullscreenOk}
                        />
                      }
                    />
                  </div>
                </div>
                <div>
                  <p className="text-eyebrow mb-1.5 text-muted">Strength</p>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-2">
                    {COMPUTER_LEVELS.map((level) => {
                      const person = computerOpponent(level);
                      return (
                        <SetupCell
                          key={level}
                          selected={difficulty === level}
                          onClick={() => setDifficulty(level)}
                          title={`${person.name} · Level ${level}`}
                          className="flex flex-col items-center gap-1.5 px-2 py-2.5 sm:py-3"
                        >
                          <UserAvatar name={person.name} photoURL={person.photoURL} size="sm" />
                          <span className="block font-sans text-[15px] font-medium leading-none tracking-tight sm:text-[17px]">
                            {person.name}
                          </span>
                          <span className="block text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                            Level {level}
                          </span>
                        </SetupCell>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-eyebrow mb-1.5 text-muted">Time</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {TIME_OPTIONS.map((t) => (
                      <SetupCell
                        key={t.label}
                        selected={selectedTime.label === t.label}
                        onClick={() => setSelectedTime(t)}
                        title={`${t.label} · ${t.category}`}
                        className="py-1.5 sm:py-2"
                      >
                        <span className="block font-sans text-[15px] font-light tabular-nums leading-none sm:text-[18px]">
                          {clockFace(t)}
                        </span>
                        <span className="mt-0.5 block text-[9px] font-medium uppercase tracking-[0.12em] text-muted sm:mt-1 sm:text-[10px]">
                          {t.category}
                        </span>
                      </SetupCell>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-eyebrow mb-1.5 text-muted">Play as</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <SetupCell
                      selected={colorChoice === "white"}
                      onClick={() => setColorChoice("white")}
                      className="flex h-11 items-center justify-center gap-1.5 sm:h-12 sm:gap-2"
                    >
                      <span className="h-5 w-5 rounded-full border border-ink/15 bg-[#f0d9b5] sm:h-6 sm:w-6" aria-hidden />
                      <span className="text-[11px] font-medium sm:text-xs">White</span>
                    </SetupCell>
                    <SetupCell
                      selected={colorChoice === "random"}
                      onClick={() => setColorChoice("random")}
                      className="flex h-11 items-center justify-center sm:h-12"
                      title="Random color"
                    >
                      <Shuffle className="h-5 w-5" aria-hidden />
                      <span className="sr-only">Random</span>
                    </SetupCell>
                    <SetupCell
                      selected={colorChoice === "black"}
                      onClick={() => setColorChoice("black")}
                      className="flex h-11 items-center justify-center gap-1.5 sm:h-12 sm:gap-2"
                    >
                      <span className="h-5 w-5 rounded-full bg-ink sm:h-6 sm:w-6" aria-hidden />
                      <span className="text-[11px] font-medium sm:text-xs">Black</span>
                    </SetupCell>
                  </div>
                </div>
              </CardBody>
              <CardFooter className="border-t border-ink/10 bg-canvas/95 px-3 py-3 backdrop-blur max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:border-t-2 max-lg:border-brand max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] lg:mt-auto lg:bg-surface lg:px-4 lg:backdrop-blur-none">
                <Button
                  block
                  size="lg"
                  className="h-12 text-[15px] disabled:opacity-90 sm:h-[54px] sm:text-[16.8px]"
                  loading={!opponent.isReady}
                  title={opponent.isReady ? "Start game (space)" : undefined}
                  onClick={() => {
                    startGame(selectedTime, difficulty, colorChoice === "random"
                      ? (Math.random() < 0.5 ? "white" : "black")
                      : colorChoice);
                  }}
                >
                  {opponent.isReady ? (
                    <>
                      Start game
                      <kbd className="ml-2 hidden rounded-control border border-ink/15 bg-surface px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted sm:inline">
                        Space
                      </kbd>
                    </>
                  ) : (
                    "Getting ready…"
                  )}
                </Button>
              </CardFooter>
            </Card>
          )}
        </div>
      </div>

      <Confetti active={Boolean(resultOpen && gameResult?.result === playerColor)} />

      {gameResult && resultOpen && (
        <GameOverDialog
          result={gameResult.result}
          reason={gameResult.reason}
          whiteName={playerColor === "white" ? (user?.displayName || "You") : opponentName}
          blackName={playerColor === "black" ? (user?.displayName || "You") : opponentName}
          celebrate={gameResult.result === playerColor}
          gameId={savedGameId || undefined}
          saveError={saveError || undefined}
          showReviewBoard={false}
          onDismiss={() => setResultOpen(false)}
          onRematch={() => {
            if (timeOption && difficulty) {
              setGameResult(null);
              setSavedGameId(null);
              setSaveError(null);
              saveAttemptedRef.current = false;
              startGame(timeOption, difficulty, playerColor);
            }
          }}
          onNewGame={resetToLobby}
        />
      )}
    </div>
  );
}
