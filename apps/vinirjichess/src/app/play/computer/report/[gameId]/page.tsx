"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, ChevronDown, ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Copy, Cpu, Download, Pause, Play } from "lucide-react";
import { BoardFullscreenButton } from "@/components/chess/BoardFullscreenButton";
import { toast } from "sonner";
import { Chess, Square } from "chess.js";
import { VinirjiLoader } from "@/components/BrandMark";
import { useAuth } from "@/context/AuthContext";
import { ApiError, apiFetch } from "@/lib/apiClient";
import { analyzeGame, GameAnalysis, MoveAnalysis } from "@/lib/gameAnalyzer";
import { StoredGame } from "@/app/api/profile/games/route";
import { buildExportPgn, downloadPgn } from "@/lib/pgnExport";
import { safeNextPath } from "@/lib/safeNext";
import { GroundBoard } from "@/components/chess/GroundBoard";
import { BoardFrame } from "@/components/chess/BoardFrame";
import { BoardStage } from "@/components/chess/BoardStage";
import { BoardThemePicker } from "@/components/chess/BoardThemePicker";
import { SoundToggle } from "@/components/ui/SoundToggle";
import { EvalStrip, formatEval } from "@/components/chess/AnalysisBar";
import { EvalChart } from "@/components/chess/EvalChart";
import PlayerBar, { getCapturedPieces } from "@/components/chess/PlayerBar";
import { useChessPlySounds } from "@/hooks/useChessPlySounds";
import { useStockfish } from "@/hooks/useStockfish";
import { BOARD_STAGE_FS, useFullscreen } from "@/hooks/useFullscreen";
import { COACH_ANALYSIS_DEPTH, canUseHighEngine } from "@/lib/constants";
import { UserAvatar } from "@/components/UserAvatar";
import { pickSeatPhoto, usePlayerAvatars } from "@/hooks/usePlayerAvatars";
import { unlockAudio } from "@/lib/moveSound";
import { viewerPhotoURL } from "@/lib/displayName";
import {
  displayComputerOpponentName,
  displayComputerOpponentPhoto,
  isGenericEngineName,
} from "@/lib/computerOpponents";
import { CenteredScreen } from "@/components/PageShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { cn } from "@/lib/cn";

type AnalysisStatus = "loading" | "ready" | "analyzing" | "complete" | "error";

const PLAY_SPEEDS = [
  { value: 500, label: "Fast" },
  { value: 800, label: "Normal" },
  { value: 1400, label: "Slow" },
] as const;

const COMPACT_CARD_HEAD = "px-2.5 py-1.5 sm:px-3 sm:py-2";

const CLASS_TONE: Record<
  MoveAnalysis["classification"],
  "info" | "success" | "neutral" | "warning" | "danger"
> = {
  brilliant: "info",
  good: "success",
  book: "neutral",
  inaccuracy: "warning",
  mistake: "warning",
  blunder: "danger",
};

const CLASS_LABEL: Record<MoveAnalysis["classification"], string> = {
  brilliant: "Brilliant",
  good: "Good",
  book: "Book",
  inaccuracy: "Inaccuracy",
  mistake: "Mistake",
  blunder: "Blunder",
};

const CLASS_GLYPH: Record<MoveAnalysis["classification"], string> = {
  brilliant: "!!",
  good: "",
  book: "",
  inaccuracy: "?!",
  mistake: "?",
  blunder: "??",
};

const RESULT_TONE = { win: "success", loss: "danger", draw: "neutral" } as const;
const OUTCOME_TONE = { white: "success", black: "danger", draw: "neutral" } as const;

const QUALITY_BAR: { key: keyof NonNullable<GameAnalysis["summary"]>; className: string }[] = [
  { key: "brilliant", className: "bg-info" },
  { key: "good", className: "bg-success" },
  { key: "inaccuracy", className: "bg-warning" },
  { key: "mistake", className: "bg-warning" },
  { key: "blunder", className: "bg-danger" },
];

function uciToSan(fen: string, uci?: string) {
  if (!uci || uci.length < 4) return uci ?? "";
  try {
    const chess = new Chess(fen);
    const moved = chess.move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      promotion: uci[4] as "q" | "r" | "b" | "n" | undefined,
    });
    return moved?.san ?? uci;
  } catch {
    return uci;
  }
}

function displayClass(
  classification: MoveAnalysis["classification"] | undefined,
  isMatingMove: boolean,
): MoveAnalysis["classification"] | undefined {
  if (isMatingMove) return "brilliant";
  return classification;
}

function ensureMoves(game: StoredGame): StoredGame {
  if (game.moves?.length) return game;
  if (!game.pgn) return game;
  const chess = new Chess();
  try {
    chess.loadPgn(game.pgn);
  } catch {
    return game;
  }
  return {
    ...game,
    moves: chess.history({ verbose: true }).map((m) => ({
      san: m.san,
      from: m.from,
      to: m.to,
    })),
  };
}

function analysisPgn(game: StoredGame) {
  if (game.pgn) return game.pgn;
  return buildExportPgn(game);
}

export default function GameReportPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, profile, loading: authLoading } = useAuth();
  const gameId = params.gameId as string;
  const rawFrom = safeNextPath(searchParams.get("from"));
  const backHref = rawFrom?.startsWith("/tournaments/team_")
    ? `/teams/${rawFrom.replace("/tournaments/team_", "")}`
    : rawFrom ?? "/profile";
  const backLabel = backHref.startsWith("/teams/")
    ? "Back to team"
    : backHref.startsWith("/tournaments/")
      ? "Back to event"
      : "Back to profile";

  const [status, setStatus] = useState<AnalysisStatus>("loading");
  const [game, setGame] = useState<StoredGame | null>(null);
  const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [selectedMove, setSelectedMove] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [autoplay, setAutoplay] = useState(false);
  const [playSpeed, setPlaySpeed] = useState(800);
  const [copiedFen, setCopiedFen] = useState(false);
  const [moveFilter, setMoveFilter] = useState<"all" | "key">("all");
  const plyButtonRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const moveListRef = useRef<HTMLDivElement>(null);

  const [storedAnalysis, setStoredAnalysis] = useState<GameAnalysis | null>(null);
  const autoScoreKey = useRef<string | null>(null);
  const canEngine = canUseHighEngine(profile?.role);
  const [showEngine, setShowEngine] = useState(false);
  const engineOn = canEngine && showEngine;
  const sf = useStockfish({ enabled: engineOn });
  const avatars = usePlayerAvatars([
    game?.white ? { uid: game.white.id, username: game.white.name } : null,
    game?.black ? { uid: game.black.id, username: game.black.name } : null,
  ]);

  const isAdmin = (profile?.role ?? "student") === "admin";
  const isOwner = Boolean(
    user &&
      game &&
      (game.white?.id === user.uid || game.black?.id === user.uid),
  );
  const canScore = Boolean(user && profile && (isAdmin || isOwner));

  const runAnalysis = useCallback(async (gameData: StoredGame) => {
    try {
      const pgn = analysisPgn(gameData);
      if (!pgn) {
        throw new Error("Game PGN not found");
      }

      const playerColor: "w" | "b" =
        gameData.white?.id === user?.uid ? "w" : gameData.black?.id === user?.uid ? "b" : "w";

      const result = await analyzeGame(pgn, playerColor, (progress) => {
        setAnalysisProgress(progress);
      });

      setAnalysis(result);
      setStoredAnalysis(result);

      try {
        await apiFetch("/api/games/analyze", {
          method: "POST",
          body: JSON.stringify({
            gameId,
            analysis: result,
          }),
        });
      } catch {
        /* local analysis still shown */
      }

      setStatus("complete");
    } catch (err) {
      console.error("Analysis error:", err);
      setError("Failed to analyze game");
      setStatus("error");
    }
  }, [gameId, user?.uid]);

  const requestScoring = useCallback(async () => {
    if (!game || !canScore) return;
    const reveal = (saved: GameAnalysis) => {
      setStoredAnalysis(saved);
      setAnalysis(saved);
      setStatus("complete");
    };
    if (storedAnalysis) {
      reveal(storedAnalysis);
      return;
    }
    setStatus("analyzing");
    setAnalysisProgress(0);
    setError(null);
    try {
      const data = await apiFetch<{ analysis?: GameAnalysis | null }>(
        `/api/games/analyze?gameId=${encodeURIComponent(gameId)}`,
      );
      if (data.analysis) {
        reveal(data.analysis);
        return;
      }
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setError(err.message);
        setStatus("error");
        return;
      }
    }
    await runAnalysis(game);
  }, [game, canScore, storedAnalysis, gameId, runAnalysis]);

  useEffect(() => {
    if (!gameId || authLoading) return;

    const fetchGame = async () => {
      try {
        let next: StoredGame | null = null;
        if (user) {
          const res = await fetch(`/api/profile/games?gameId=${gameId}`, {
            headers: { Authorization: `Bearer ${await user.getIdToken()}` },
          });
          if (res.ok) {
            const data = await res.json();
            next = ensureMoves(data.game);
          }
        }

        if (!next) {
          const res = await fetch(`/api/games/public/${gameId}`);
          if (!res.ok) {
            throw new Error(res.status === 404 ? "Game not found" : "Failed to fetch game");
          }
          const data = await res.json();
          next = ensureMoves(data.game);
        }

        setGame(next);
        if (next.moves?.length) {
          setSelectedMove(next.moves.length - 1);
        }

        const saved = next.analysis ?? null;
        setStoredAnalysis(saved);
        const owner = Boolean(
          user && (next.white?.id === user.uid || next.black?.id === user.uid),
        );
        const admin = (profile?.role ?? "student") === "admin";
        if (saved && (admin || owner)) {
          setAnalysis(saved);
          setStatus("complete");
        } else {
          setAnalysis(null);
          setStatus("ready");
        }
      } catch (err) {
        console.error("Error fetching game:", err);
        setError(err instanceof Error ? err.message : "Failed to load game");
        setStatus("error");
      }
    };

    void fetchGame();
  }, [user, profile?.role, authLoading, gameId]);

  useEffect(() => {
    if (!game || !canScore) return;
    if (storedAnalysis) {
      if (status === "ready") {
        setAnalysis(storedAnalysis);
        setStatus("complete");
      }
      return;
    }
    if (status !== "ready") return;
    if (autoScoreKey.current === gameId) return;
    autoScoreKey.current = gameId;
    void requestScoring();
  }, [game, canScore, storedAnalysis, status, gameId, requestScoring]);

  const lastPly = (game?.moves?.length ?? 1) - 1;
  const ply = Math.min(Math.max(selectedMove, -1), Math.max(lastPly, -1));

  const reviewGame = useMemo(() => {
    const next = new Chess();
    if (!game?.moves) return next;
    for (let i = 0; i <= ply && i < game.moves.length; i++) {
      try {
        next.move(game.moves[i].san);
      } catch {
        break;
      }
    }
    return next;
  }, [game, ply]);

  const lastMove = useMemo(() => {
    if (ply < 0) return null;
    const entry = game?.moves?.[ply];
    if (entry?.from && entry?.to) {
      return { from: entry.from as Square, to: entry.to as Square };
    }
    const history = reviewGame.history({ verbose: true });
    const last = history[history.length - 1];
    return last ? { from: last.from, to: last.to } : null;
  }, [game, ply, reviewGame]);

  const reviewSans = useMemo(() => game?.moves?.map((move) => move.san) ?? [], [game]);
  const fenBeforePly = useMemo(() => {
    const next = new Chess();
    if (!game?.moves || ply <= 0) return next.fen();
    for (let i = 0; i < ply; i++) {
      try {
        next.move(game.moves[i].san);
      } catch {
        break;
      }
    }
    return next.fen();
  }, [game, ply]);
  useChessPlySounds(reviewSans, ply);

  useEffect(() => {
    if (!sf.isReady) return;
    if (!engineOn) {
      sf.stop();
      return;
    }
    const id = window.setTimeout(() => sf.analyze(reviewGame.fen(), COACH_ANALYSIS_DEPTH), 180);
    return () => window.clearTimeout(id);
  }, [engineOn, reviewGame, sf.isReady, sf.analyze, sf.stop]);

  const goToPly = useCallback(
    (index: number) => {
      unlockAudio();
      setSelectedMove(Math.max(-1, Math.min(lastPly, index)));
    },
    [lastPly],
  );

  useEffect(() => {
    if (!autoplay) return;
    if (ply >= lastPly) {
      setAutoplay(false);
      return;
    }
    const id = window.setTimeout(() => goToPly(ply + 1), playSpeed);
    return () => window.clearTimeout(id);
  }, [autoplay, ply, lastPly, goToPly, playSpeed]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const node = event.target as HTMLElement | null;
      if (node?.closest("input, textarea, select, [contenteditable=true]")) return;
      if (event.key === " " || event.key === "Spacebar") {
        if (event.repeat) return;
        event.preventDefault();
        unlockAudio();
        setAutoplay((on) => {
          if (on) return false;
          if (lastPly < 0) return false;
          if (ply >= lastPly) goToPly(-1);
          return true;
        });
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setAutoplay(false);
        goToPly(ply - 1);
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setAutoplay(false);
        goToPly(ply + 1);
      }
      if (event.key === "Home") {
        event.preventDefault();
        setAutoplay(false);
        goToPly(-1);
      }
      if (event.key === "End") {
        event.preventDefault();
        setAutoplay(false);
        goToPly(lastPly);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goToPly, ply, lastPly]);

  useEffect(() => {
    const el = plyButtonRefs.current.get(ply);
    const pane = moveListRef.current;
    if (!el || !pane) return;
    const paneRect = pane.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const next =
      pane.scrollTop + (elRect.top - paneRect.top) - pane.clientHeight / 2 + elRect.height / 2;
    pane.scrollTo({ top: Math.max(0, next), behavior: "smooth" });
  }, [ply]);

  const stageRef = useRef<HTMLDivElement>(null);
  const { active: isFullscreen, toggle: toggleFullscreen, supported: fullscreenOk } =
    useFullscreen(stageRef);

  if (status === "loading") {
    return (
      <CenteredScreen>
        <div className="text-center">
          <VinirjiLoader size="xl" className="mx-auto mb-5 text-ink/70" />
          <p className="text-sm font-medium text-muted">Loading game…</p>
        </div>
      </CenteredScreen>
    );
  }

  if (!game) {
    return (
      <CenteredScreen>
        <Card className="w-full max-w-md" elevation="lifted">
          <CardBody className="space-y-4 text-center">
            <h2 className="text-display text-2xl">Could not load this game</h2>
            <p className="text-sm text-muted">{error || "Failed to load game analysis"}</p>
            <Button onClick={() => router.push(backHref)}>{backLabel}</Button>
          </CardBody>
        </Card>
      </CenteredScreen>
    );
  }

  const isViewerPlayer = game.white?.id === user?.uid || game.black?.id === user?.uid;
  const playerColor: "w" | "b" = game.white?.id === user?.uid ? "w" : game.black?.id === user?.uid ? "b" : "w";
  const isWhite = playerColor === "w";
  const computerGame = typeof game.opponentLevel === "number";
  const opponentLevel = game.opponentLevel ?? 1;
  const seatLabel = (
    seat: { id?: string; name?: string } | null | undefined,
    fallback: string,
  ) => {
    if (!seat) return fallback;
    if (seat.id === "computer" || isGenericEngineName(seat.name)) {
      return displayComputerOpponentName(seat.name, opponentLevel);
    }
    return seat.name?.trim() || fallback;
  };
  const whiteName = seatLabel(game.white, "White");
  const blackName = seatLabel(game.black, "Black");
  const opponentSeat = isWhite ? game.black : game.white;
  const opponent = isWhite ? blackName : whiteName;
  const opponentPhoto = displayComputerOpponentPhoto(
    opponentSeat?.photoURL,
    opponentSeat?.name,
    opponentLevel,
  );

  let result: "win" | "loss" | "draw" = "draw";
  if (game.result?.result === "white") {
    result = isWhite ? "win" : "loss";
  } else if (game.result?.result === "black") {
    result = isWhite ? "loss" : "win";
  }
  const outcome = game.result?.result === "white" || game.result?.result === "black" || game.result?.result === "draw"
    ? game.result.result
    : "draw";
  const resultTone = isViewerPlayer ? RESULT_TONE[result] : OUTCOME_TONE[outcome];
  const resultLabel = isViewerPlayer
    ? result
    : outcome === "white"
      ? "White"
      : outcome === "black"
        ? "Black"
        : "Draw";

  const moveCount = game.moves?.length ?? 0;
  const date = game.createdAt
    ? new Date(game.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Unknown";

  const timeControl = game.timeControl
    ? `${Math.floor(game.timeControl.initial / 60000)}+${Math.floor(game.timeControl.increment / 1000)}`
    : "—";

  const summary = analysis?.summary;
  const summaryRows: { label: string; value: string }[] = [
    { label: "Brilliant", value: summary ? String(summary.brilliant) : "—" },
    { label: "Good", value: summary ? String(summary.good) : "—" },
    { label: "Inaccuracies", value: summary ? String(summary.inaccuracy) : "—" },
    { label: "Mistakes", value: summary ? String(summary.mistake) : "—" },
    { label: "Blunders", value: summary ? String(summary.blunder) : "—" },
  ];

  const flipped = playerColor === "b";
  const topSide: "w" | "b" = flipped ? "w" : "b";
  const bottomSide: "w" | "b" = flipped ? "b" : "w";
  const youName = user?.displayName || "You";
  const nameFor = (side: "w" | "b") => {
    if (isViewerPlayer && side === playerColor) return youName;
    return side === "w" ? whiteName : blackName;
  };
  const photoFor = (side: "w" | "b") => {
    const seat = side === "w" ? game.white : game.black;
    if (!seat) return undefined;
    const picked = pickSeatPhoto(
      { uid: seat.id, username: seat.name, photoURL: seat.photoURL },
      avatars,
      {
        uid: user?.uid,
        username: profile?.username,
        photoURL: viewerPhotoURL(user, profile),
      },
    );
    if (picked) return picked;
    if (seat.id === "computer" || isGenericEngineName(seat.name)) {
      return displayComputerOpponentPhoto(seat.photoURL, seat.name, opponentLevel);
    }
    return undefined;
  };
  const captured = getCapturedPieces(reviewGame.fen());
  const currentAnalysis = ply >= 0 ? analysis?.moves[ply] : undefined;
  const currentSan = ply >= 0 ? game.moves[ply]?.san : null;
  const plyCaption =
    ply < 0
      ? "Starting position"
      : `${Math.floor(ply / 2) + 1}${ply % 2 === 0 ? "." : "..."} ${currentSan ?? ""}`;
  const analyzing = status === "analyzing";
  const sideToMove = reviewGame.isGameOver() ? null : reviewGame.turn();

  const plyButton = (idx: number) => {
    const entry = game.moves[idx];
    if (!entry) return <span />;
    const isMatingMove = checkmate && idx === lastPly;
    const klass = displayClass(analysis?.moves[idx]?.classification, isMatingMove);
    const isCurrent = ply === idx;
    const glyph = klass ? CLASS_GLYPH[klass] : "";
    return (
      <button
        ref={(node) => {
          if (node) plyButtonRefs.current.set(idx, node);
          else plyButtonRefs.current.delete(idx);
        }}
        type="button"
        aria-current={isCurrent || undefined}
        onClick={() => goToPly(idx)}
        className={cn(
          "w-full truncate rounded-control px-1.5 py-1 text-left font-mono text-xs transition-colors hover:bg-brand-tint/60 sm:px-2 sm:py-1.5 sm:text-sm",
          isCurrent && "bg-brand text-brand-ink",
          !isCurrent && klass === "blunder" && "text-danger",
          !isCurrent && klass === "mistake" && "text-danger",
          !isCurrent && klass === "inaccuracy" && "text-warning",
          !isCurrent && klass === "brilliant" && "font-medium",
        )}
      >
        {entry.san}
        {glyph ? <span className="ml-0.5 text-[10px]">{glyph}</span> : null}
      </button>
    );
  };

  const checkmate = reviewGame.isCheckmate();
  const inCheck = !checkmate && reviewGame.inCheck();
  const analysisMoves = analysis?.moves ?? [];
  const shownClass = displayClass(currentAnalysis?.classification, checkmate && ply === lastPly);
  const bestSan = currentAnalysis?.bestMove
    ? uciToSan(fenBeforePly, currentAnalysis.bestMove)
    : "";
  const qualityTotal = summary
    ? summary.brilliant + summary.good + summary.inaccuracy + summary.mistake + summary.blunder
    : 0;
  const keyMoments = analysisMoves
    .map((move, idx) => ({ move, idx }))
    .filter(({ move, idx }) => {
      const isPlayer = (idx % 2 === 0) === (playerColor === "w");
      const klass = displayClass(move.classification, checkmate && idx === lastPly);
      return isPlayer && (klass === "brilliant" || klass === "mistake" || klass === "blunder");
    });
  const visibleRows = Array.from({ length: Math.ceil(moveCount / 2) }, (_, row) => row).filter(
    (row) => {
      if (moveFilter === "all") return true;
      const whiteIdx = row * 2;
      const blackIdx = whiteIdx + 1;
      return keyMoments.some((moment) => moment.idx === whiteIdx || moment.idx === blackIdx);
    },
  );

  const statusLine = analyzing
    ? `Scoring this game… ${analysisProgress}%`
    : status === "error"
      ? error ?? "Could not load this game."
      : analysis
        ? `Accuracy ${analysis.accuracy}% · ${summary?.blunder ?? 0} blunders · ${summary?.mistake ?? 0} mistakes`
        : canScore
          ? "Board review is ready. Scoring starts automatically."
          : "Board review is ready.";

  const renderPlaybackBar = () => (
    <div className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-0.5 rounded-control border border-ink/10 bg-surface px-1.5 py-1">
      <div className="flex min-w-0 flex-1 items-center gap-0.5">
        <Button variant="outline" size="icon" className="h-7 w-7" aria-label="Starting position" onClick={() => { setAutoplay(false); goToPly(-1); }} disabled={ply <= -1}>
          <ChevronFirst className="h-3.5 w-3.5" />
        </Button>
        <Button variant="outline" size="icon" className="h-7 w-7" aria-label="Previous move" onClick={() => { setAutoplay(false); goToPly(ply - 1); }} disabled={ply <= -1}>
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
        <button
          type="button"
          aria-label={autoplay ? "Pause" : "Play"}
          onClick={() => {
            unlockAudio();
            if (autoplay) {
              setAutoplay(false);
              return;
            }
            if (ply >= lastPly) setSelectedMove(-1);
            setAutoplay(true);
          }}
          className="grid h-7 w-7 place-items-center rounded-full bg-ink text-brand transition-colors hover:bg-ink-soft"
        >
          {autoplay ? <Pause className="h-3 w-3 fill-current" /> : <Play className="ml-0.5 h-3 w-3 fill-current" />}
        </button>
        <Button variant="outline" size="icon" className="h-7 w-7" aria-label="Next move" onClick={() => { setAutoplay(false); goToPly(ply + 1); }} disabled={ply >= lastPly}>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
        <Button variant="outline" size="icon" className="h-7 w-7" aria-label="Final position" onClick={() => { setAutoplay(false); goToPly(lastPly); }} disabled={ply >= lastPly}>
          <ChevronLast className="h-3.5 w-3.5" />
        </Button>
        <span className="ml-1 min-w-0 flex-1 truncate font-mono text-[10px] tabular-nums text-muted">
          {ply < 0 ? 0 : ply + 1} / {Math.max(moveCount, 0)}
          {plyCaption !== "Starting position" ? ` · ${plyCaption}` : " · Start"}
        </span>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger
            aria-label="Playback speed"
            className="inline-flex h-7 shrink-0 items-center gap-0.5 rounded-control border border-ink/15 bg-canvas px-1.5 text-[11px] font-medium text-ink"
          >
            {PLAY_SPEEDS.find((speed) => speed.value === playSpeed)?.label ?? "Normal"}
            <ChevronDown className="h-3 w-3 text-muted" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            side="top"
            sideOffset={6}
            collisionPadding={16}
            sticky="always"
            className="z-[80] min-w-[8.5rem]"
          >
            {PLAY_SPEEDS.map((speed) => (
              <DropdownMenuItem
                key={speed.value}
                onSelect={() => setPlaySpeed(speed.value)}
                className="justify-between text-xs"
              >
                {speed.label}
                {playSpeed === speed.value ? <Check className="h-3.5 w-3.5" aria-hidden /> : null}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex h-7 w-[9.5rem] shrink-0 items-center justify-end gap-1">
        {currentAnalysis && shownClass ? (
          <>
            <Badge tone={CLASS_TONE[shownClass] ?? "neutral"}>
              {CLASS_LABEL[shownClass] ?? shownClass}
            </Badge>
            <span className="font-mono text-[11px] tabular-nums text-muted">
              {formatEval(currentAnalysis.evaluation)}
            </span>
            <span className="hidden min-w-[3.25rem] truncate font-mono text-[11px] text-muted min-[400px]:inline">
              Best {bestSan || currentSan || "…"}
            </span>
          </>
        ) : (
          <span className="font-mono text-[11px] text-muted">Best …</span>
        )}
      </div>
    </div>
  );

  return (
    <div
      ref={stageRef}
      className={cn(
        "flex min-h-0 flex-col bg-canvas",
        BOARD_STAGE_FS,
      )}
      style={isFullscreen ? { height: "100%", maxHeight: "none" } : undefined}
    >
      <div className="flex h-9 shrink-0 items-center gap-1 border-b border-ink/10 bg-surface px-1.5">
        <Button variant="ghost" size="sm" className="h-8 w-8 shrink-0 px-0" onClick={() => router.push(backHref)}>
          <ArrowLeft className="h-4 w-4" aria-hidden />
          <span className="sr-only">{backLabel}</span>
        </Button>
        <Badge tone={resultTone}>{resultLabel}</Badge>
        {checkmate ? <Badge tone="danger">Checkmate</Badge> : inCheck ? <Badge tone="warning">Check</Badge> : null}
        <p className="min-w-0 flex-1 truncate text-[11px] leading-tight text-muted" aria-live="polite">
          {analyzing ? (
            <span className="inline-flex items-center gap-1.5">
              <VinirjiLoader size="sm" className="text-ink/55" />
              {statusLine}
            </span>
          ) : (
            <>
              <span className="hidden font-medium text-ink sm:inline">
                {whiteName} vs {blackName}
                <span className="font-normal text-muted"> · </span>
              </span>
              {statusLine}
            </>
          )}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          {canEngine ? (
            <Button
              variant={showEngine ? "primary" : "outline"}
              size="sm"
              className="h-7 px-2 text-[11px]"
              onClick={() => setShowEngine((on) => !on)}
            >
              <Cpu className="h-3.5 w-3.5" aria-hidden />
              {showEngine ? "Engine on" : "Engine"}
            </Button>
          ) : null}
          {canScore && status !== "analyzing" && status !== "complete" ? (
            <Button variant="primary" size="sm" className="h-7 px-2 text-[11px]" onClick={() => void requestScoring()}>
              {status === "error" ? "Retry scoring" : storedAnalysis ? "Show scoring" : "Score"}
            </Button>
          ) : null}
          <BoardThemePicker size="sm" className="gap-1" />
          <SoundToggle className="h-8 w-8 px-0" />
          <BoardFullscreenButton
            icon
            active={isFullscreen}
            onToggle={toggleFullscreen}
            supported={fullscreenOk}
          />
        </div>
      </div>
      {analyzing ? (
        <div className="h-0.5 shrink-0 bg-ink/10" aria-hidden>
          <div className="h-full bg-brand transition-all" style={{ width: `${analysisProgress}%` }} />
        </div>
      ) : null}

      <div className="mx-auto flex min-h-0 w-full flex-1 flex-col overflow-hidden p-1 lg:flex-row lg:items-stretch lg:gap-1.5 lg:px-1.5 lg:py-1">
        <div className="mx-auto flex min-h-0 min-w-0 w-full max-w-full flex-1 flex-col overflow-hidden lg:mx-0">
          <PlayerBar
            compact
            name={nameFor(topSide)}
            side={topSide}
            time={null}
            isActive={sideToMove === topSide}
            capturedPieces={topSide === "w" ? captured.white : captured.black}
            materialDiff={topSide === "w" ? captured.whiteDiff : captured.blackDiff}
            photoURL={photoFor(topSide)}
          />

          <BoardStage
            leading={
              canScore ? (
                <EvalStrip
                  evaluation={
                    engineOn ? sf.evaluation : currentAnalysis?.evaluation ?? null
                  }
                  bestMove={
                    engineOn && sf.bestMoveFen === reviewGame.fen()
                      ? sf.bestMove
                      : currentAnalysis?.bestMove ??
                        (lastMove ? `${lastMove.from}${lastMove.to}` : null)
                  }
                  fen={
                    engineOn && sf.bestMoveFen === reviewGame.fen()
                      ? reviewGame.fen()
                      : fenBeforePly
                  }
                  pv={engineOn && sf.bestMoveFen === reviewGame.fen() ? sf.pv : null}
                  flipped={flipped}
                />
              ) : null
            }
          >
            <BoardFrame className="h-full w-full p-1.5 lg:p-2">
              <GroundBoard
                fen={reviewGame.fen()}
                lastMove={lastMove}
                orientation={flipped ? "black" : "white"}
                coordinates
                quality={
                  lastMove &&
                  shownClass &&
                  (shownClass === "brilliant" ||
                    shownClass === "inaccuracy" ||
                    shownClass === "mistake" ||
                    shownClass === "blunder")
                    ? { square: lastMove.to, classification: shownClass }
                    : null
                }
                bestMove={
                  engineOn && sf.bestMoveFen === reviewGame.fen()
                    ? sf.bestMove
                    : currentAnalysis?.bestMove
                      ?? (lastMove ? `${lastMove.from}${lastMove.to}` : null)
                }
              />
            </BoardFrame>
          </BoardStage>

          <PlayerBar
            compact
            name={nameFor(bottomSide)}
            side={bottomSide}
            time={null}
            isActive={sideToMove === bottomSide}
            capturedPieces={bottomSide === "w" ? captured.white : captured.black}
            materialDiff={bottomSide === "w" ? captured.whiteDiff : captured.blackDiff}
            photoURL={photoFor(bottomSide)}
          />

          <div className="mt-1 lg:hidden">{renderPlaybackBar()}</div>
        </div>

        <aside
          className={cn(
            "mt-1.5 flex max-h-[32%] w-full shrink-0 flex-col gap-1 overflow-y-auto pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:mt-0 lg:h-full lg:max-h-none lg:w-56 lg:min-h-0 lg:pb-0 xl:w-[14.5rem]",
            isFullscreen && "hidden",
          )}
        >
          <div className="hidden lg:block">{renderPlaybackBar()}</div>
          <Card className="shrink-0">
            <CardHeader
              className={COMPACT_CARD_HEAD}
              title="Summary"
              action={<Badge tone={resultTone}>{resultLabel}</Badge>}
            />
            <CardBody className="space-y-1.5 p-2.5 sm:p-3">
              {computerGame && isViewerPlayer ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-muted">Opponent</span>
                  <div className="flex items-center gap-2">
                    <UserAvatar name={opponent} photoURL={opponentPhoto} size="xs" />
                    <div className="text-right">
                      <p className="text-xs font-medium">{opponent}</p>
                      <p className="text-[11px] text-muted">Level {opponentLevel}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-0.5 text-xs">
                  <div className="flex justify-between gap-3">
                    <span className="text-muted">White</span>
                    <span className="font-medium">{whiteName}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-muted">Black</span>
                    <span className="font-medium">{blackName}</span>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-3 gap-1.5 border-t border-ink/10 pt-1.5 text-center">
                {[
                  ["Date", date],
                  ["Time", timeControl],
                  ["Moves", String(Math.ceil(moveCount / 2))],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-eyebrow text-muted">{label}</p>
                    <p className="mt-0.5 text-xs font-medium">{value}</p>
                  </div>
                ))}
              </div>
              {canScore ? (
                <>
              <div className="border-t border-ink/10 pt-1.5">
                <div className="mb-1 flex items-end justify-between">
                  <span className="text-eyebrow text-muted">Accuracy</span>
                    <span className="font-mono text-lg font-light tabular leading-none">
                    {analysis ? `${analysis.accuracy}%` : "—"}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
                  <div
                    className="h-full bg-ink transition-all"
                    style={{ width: `${analysis?.accuracy ?? 0}%` }}
                  />
                </div>
                {qualityTotal > 0 ? (
                  <div className="mt-1 flex h-1.5 overflow-hidden rounded-full">
                    {QUALITY_BAR.map(({ key, className }) => {
                      const value = summary?.[key] ?? 0;
                      if (!value) return null;
                      return (
                        <div
                          key={key}
                          className={className}
                          style={{ width: `${(value / qualityTotal) * 100}%` }}
                          title={`${CLASS_LABEL[key]} ${value}`}
                        />
                      );
                    })}
                  </div>
                ) : null}
              </div>
              <div className="grid grid-cols-5 gap-1 border-t border-ink/10 pt-1.5">
                {summaryRows.map(({ label, value }) => (
                  <div key={label} className="text-center">
                    <p className="font-mono text-sm font-medium tabular">{value}</p>
                    <p className="mt-0.5 text-[10px] leading-tight text-muted">{label}</p>
                  </div>
                ))}
              </div>
                </>
              ) : null}
            </CardBody>
          </Card>

          {canScore ? (
          <Card className="shrink-0">
            <CardHeader className={COMPACT_CARD_HEAD} title="Eval over time" />
            <CardBody className="p-2.5 sm:p-3">
              {analysisMoves.length > 0 ? (
                <EvalChart compact moves={analysisMoves} ply={ply} onSelect={goToPly} />
              ) : (
                <p className="grid h-16 place-items-center text-center text-xs text-muted">
                  {analyzing ? "Chart appears as scoring finishes." : "No evaluation yet."}
                </p>
              )}
            </CardBody>
          </Card>
          ) : null}

          <Card className="flex min-h-0 flex-col overflow-hidden lg:flex-1">
            <CardHeader
              className={COMPACT_CARD_HEAD}
              title="Moves"
              action={
                analysis ? (
                <div className="flex items-center gap-1">
                  <Button
                    variant={moveFilter === "all" ? "primary" : "ghost"}
                    size="sm"
                    className="h-7 px-2 text-[11px]"
                    onClick={() => setMoveFilter("all")}
                  >
                    All
                  </Button>
                  <Button
                    variant={moveFilter === "key" ? "primary" : "ghost"}
                    size="sm"
                    className="h-7 px-2 text-[11px]"
                    onClick={() => setMoveFilter("key")}
                  >
                    Key
                  </Button>
                </div>
                ) : undefined
              }
            />
            <CardBody className="min-h-0 p-0 lg:flex-1">
              <div ref={moveListRef} className="max-h-44 space-y-0.5 overflow-y-auto p-2 sm:p-3 lg:h-full lg:max-h-none">
              {moveCount === 0 ? (
                <p className="text-sm text-muted">No moves recorded.</p>
              ) : visibleRows.length === 0 ? (
                <p className="text-sm text-muted">No key moments in this game.</p>
              ) : (
                visibleRows.map((row) => {
                  const whiteIdx = row * 2;
                  const blackIdx = whiteIdx + 1;
                  return (
                    <div key={row} className="grid grid-cols-[1.75rem_1fr_1fr] items-center gap-1">
                      <span className="font-mono text-[11px] tabular text-muted">{row + 1}.</span>
                      {plyButton(whiteIdx)}
                      {plyButton(blackIdx)}
                    </div>
                  );
                })
              )}
              </div>
            </CardBody>
          </Card>

          <div className="grid shrink-0 grid-cols-2 gap-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              <Button
                className="h-8 text-xs"
                size="sm"
                variant="secondary"
                onClick={() => {
                  downloadPgn(buildExportPgn(game), `vinirji-${game.gameId}.pgn`);
                  toast.success("PGN downloaded");
                }}
              >
                <Download className="h-3.5 w-3.5" aria-hidden />
                Export PGN
              </Button>
              <Button
                className="h-8 text-xs"
                size="sm"
                variant="outline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(reviewGame.fen());
                    setCopiedFen(true);
                    toast.success("FEN copied");
                    window.setTimeout(() => setCopiedFen(false), 2000);
                  } catch {
                    toast.error("Could not copy FEN");
                  }
                }}
              >
                {copiedFen ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
                {copiedFen ? "Copied FEN" : "Copy FEN"}
              </Button>
            {computerGame && isViewerPlayer ? (
              <>
              <Button className="h-8 text-xs" size="sm" onClick={() => router.push("/play/computer")}>
                New game
              </Button>
              <Button
                className="h-8 text-xs"
                size="sm"
                variant="outline"
                onClick={() => router.push(`/play/computer?level=${opponentLevel}`)}
              >
                Replay
              </Button>
              </>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
