"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Chess, type Square } from "chess.js";
import {
  ArrowLeft,
  Download,
  Eye,
  Flag,
  Handshake,
  Maximize2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  WifiOff,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import Board from "@/components/chess/Board";
import { usePremove } from "@/hooks/usePremove";
import { useUsersOnline } from "@/hooks/useUserOnline";
import { BoardStage } from "@/components/chess/BoardStage";
import { EvalStrip } from "@/components/chess/AnalysisBar";
import { BoardFullscreenButton } from "@/components/chess/BoardFullscreenButton";
import { BoardToolbar } from "@/components/chess/BoardThemePicker";
import MoveHistory from "@/components/chess/MoveHistory";
import { MoveNav } from "@/components/chess/MoveNav";
import { useStockfish } from "@/hooks/useStockfish";
import { analyzeGame, type GameAnalysis } from "@/lib/gameAnalyzer";
import { buildExportPgn, downloadPgn } from "@/lib/pgnExport";
import { PlayerClock } from "@/components/chess/PlayerClock";
import { getCapturedPieces } from "@/components/chess/PlayerBar";
import { Confetti } from "@/components/Confetti";
import { Container } from "@/components/PageShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import {
  useDisplayClock,
  useGameSocket,
  type LiveColor,
  type LivePlayer,
} from "@/hooks/useGameSocket";
import { BOARD_STAGE_FS, useFullscreen } from "@/hooks/useFullscreen";
import { useChessPlySounds } from "@/hooks/useChessPlySounds";
import { pickSeatPhoto, usePlayerAvatars } from "@/hooks/usePlayerAvatars";
import { viewerPhotoURL } from "@/lib/displayName";
import { unlockAudio } from "@/lib/moveSound";
import { cn } from "@/lib/cn";
import { apiFetch, errorMessage } from "@/lib/apiClient";
import { toast } from "sonner";

const LIVE_FS_HINT = "vinirji.liveFullscreenHint";

const RESULT_TEXT: Record<string, string> = {
  white: "White wins",
  black: "Black wins",
  draw: "Draw",
};

const RESULT_REASON: Record<string, string> = {
  "no start": "did not move in time",
  "no show": "did not join",
  disconnect: "disconnected",
  abandoned: "neither player joined",
  timeout: "time",
  resignation: "resignation",
  checkmate: "checkmate",
  agreement: "agreement",
};

function formatCountdown(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return minutes > 0
    ? `${minutes}:${String(seconds).padStart(2, "0")}`
    : `${seconds}s`;
}

function seatPhoto(
  player: LivePlayer | undefined,
  viewer: { uid?: string; username?: string; photoURL?: string } | undefined,
  avatars: Record<string, string> = {},
) {
  return pickSeatPhoto(player, avatars, viewer);
}

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

function backDestination(
  state: { tournamentId?: string; teamId?: string; teamFriendly?: boolean } | null | undefined,
): string {
  if (!state) return "/teams";
  if (state.teamId) return `/teams/${state.teamId}`;
  if (state.tournamentId?.startsWith("team_")) {
    return `/teams/${state.tournamentId.replace(/^team_/, "")}`;
  }
  if (state.tournamentId) {
    return `/tournaments/${state.tournamentId}`;
  }
  return "/teams";
}

export default function LiveGamePage() {
  const { gameId } = useParams<{ gameId: string }>();
  const { user, profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const {
    state,
    role,
    color,
    connection,
    error,
    ratingChange,
    sendMove,
    resign,
    offerDraw,
    respondToDraw,
    claimWin,
  } = useGameSocket(gameId);
  const viewer = {
    uid: user?.uid,
    username: profile?.username,
    photoURL: viewerPhotoURL(user, profile),
  };
  const avatars = usePlayerAvatars([state?.players?.white, state?.players?.black]);

  // Anonymous visitors may spectate live games; the server seats no colour
  // without a verified token, so signed-out users can only watch.

  const [confirmResign, setConfirmResign] = useState(false);
  const [selectedPly, setSelectedPly] = useState<number | null>(null);
  const [autoplay, setAutoplay] = useState(false);
  const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);
  const [analysisStatus, setAnalysisStatus] = useState<"idle" | "running" | "done" | "error">(
    "idle",
  );
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [rematchBusy, setRematchBusy] = useState(false);
  const clocks = useDisplayClock(state);
  const isAdmin = (profile?.role ?? "student") === "admin";
  const isPlayer = role === "player" && color !== null;
  const canScoreFinished = Boolean(user && profile && (isAdmin || isPlayer));

  // Black players see the board from their own side until they flip it
  // themselves, after which their choice wins.
  const [manualFlip, setManualFlip] = useState<boolean | null>(null);
  const flipped = manualFlip ?? color === "black";

  const fen = state?.fen;
  const moves = state?.moves ?? [];
  const lastPly = moves.length - 1;
  const ply = selectedPly ?? lastPly;
  const viewingPast = ply < lastPly;
  const reviewSans = useMemo(() => moves.map((move) => move.san), [moves]);
  useChessPlySounds(reviewSans, ply, state?.status === "finished" || viewingPast);
  const game = useMemo(() => {
    const chess = new Chess();
    if (viewingPast || state?.status === "finished") {
      for (let i = 0; i <= ply && i < moves.length; i += 1) {
        try {
          chess.move(moves[i].san);
        } catch {
          break;
        }
      }
      return chess;
    }
    if (fen) {
      try {
        chess.load(fen);
      } catch {
        // Fall back to the start position if the server sends something odd.
      }
    }
    return chess;
  }, [fen, moves, ply, state?.status, viewingPast]);
  const captured = useMemo(() => {
    try {
      return getCapturedPieces(game.fen());
    } catch {
      return { white: [], black: [], whiteDiff: 0, blackDiff: 0 };
    }
  }, [game]);
  const lastMove = useMemo(() => {
    const move = ply >= 0 ? moves.at(ply) : null;
    return move ? { from: move.from as Square, to: move.to as Square } : null;
  }, [moves, ply]);
  const goToPly = useCallback(
    (next: number) => {
      unlockAudio();
      const clamped = Math.max(-1, Math.min(lastPly, next));
      setSelectedPly(clamped >= lastPly ? null : clamped);
    },
    [lastPly],
  );

  /** Live eval for spectators; players only after the game ends. */
  const showEvalStrip = Boolean(
    state &&
      (state.status === "finished" ||
        (role === "spectator" && state.status === "active")),
  );
  const stageRef = useRef<HTMLDivElement>(null);
  const { active: isFullscreen, toggle: toggleFullscreen, supported: fullscreenOk } =
    useFullscreen(stageRef);
  const [showFsHint, setShowFsHint] = useState(false);
  const reviewFen = state?.status === "finished" ? game.fen() : fen;

  const needsTick = Boolean(
    state?.firstMoveEndsAt || state?.noShowEndsAt || state?.gone?.white || state?.gone?.black,
  );
  const now = useNow(needsTick);

  useEffect(() => {
    try {
      setShowFsHint(window.localStorage.getItem(LIVE_FS_HINT) !== "off");
    } catch {
      setShowFsHint(true);
    }
  }, []);

  const dismissFsHint = useCallback(() => {
    setShowFsHint(false);
    try {
      window.localStorage.setItem(LIVE_FS_HINT, "off");
    } catch {
      /* ignore */
    }
  }, []);

  const sf = useStockfish();
  const analyzeDepth = state?.status === "finished" ? 18 : 12;
  useEffect(() => {
    if (!showEvalStrip || !reviewFen) {
      sf.stop();
      return;
    }
    sf.analyze(reviewFen, analyzeDepth);
    return () => sf.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewFen, showEvalStrip, state?.status]);
  useEffect(() => {
    setSelectedPly(null);
    setAutoplay(false);
  }, [gameId]);
  useEffect(() => {
    if (state?.status !== "finished") {
      setAutoplay(false);
      setAnalysis(null);
      setAnalysisStatus("idle");
      setAnalysisProgress(0);
    }
  }, [state?.status]);
  useEffect(() => {
    if (!autoplay || state?.status !== "finished" || lastPly < 0) return;
    if (ply >= lastPly) {
      setAutoplay(false);
      return;
    }
    const timer = window.setTimeout(() => goToPly(ply + 1), 800);
    return () => window.clearTimeout(timer);
  }, [autoplay, goToPly, lastPly, ply, state?.status]);
  useEffect(() => {
    if (state?.status !== "active" && state?.status !== "finished") return;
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
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goToPly, lastPly, ply, state?.status]);
  useEffect(() => {
    let cancelled = false;
    const loadSaved = async () => {
      if (!user || !gameId || state?.status !== "finished" || !isAdmin) return;
      try {
        const token = await user.getIdToken();
        const res = await fetch(`/api/games/analyze?gameId=${encodeURIComponent(gameId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (data.analysis && !cancelled) {
          setAnalysis(data.analysis);
          setAnalysisStatus("done");
        }
      } catch {
        /* no saved analysis yet */
      }
    };
    void loadSaved();
    return () => {
      cancelled = true;
    };
  }, [gameId, isAdmin, state?.status, user]);
  const runFinishedAnalysis = useCallback(async () => {
    if (!state?.pgn || !canScoreFinished || analysisStatus === "running" || !user) return;
    if (analysis) {
      setAnalysisStatus("done");
      return;
    }
    try {
      setAnalysisStatus("running");
      setAnalysisProgress(0);
      const token = await user.getIdToken();
      const existing = await fetch(`/api/games/analyze?gameId=${encodeURIComponent(gameId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (existing.ok) {
        const data = await existing.json();
        if (data.analysis) {
          setAnalysis(data.analysis);
          setAnalysisStatus("done");
          return;
        }
      }
      const result = await analyzeGame(state.pgn, "w", (progress) => {
        setAnalysisProgress(progress);
      });
      setAnalysis(result);
      setAnalysisStatus("done");
      try {
        await fetch("/api/games/analyze", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ gameId, analysis: result }),
        });
      } catch {
        /* local analysis still shown */
      }
    } catch (err) {
      console.error("Live game analysis failed:", err);
      setAnalysisStatus("error");
    }
  }, [analysis, analysisStatus, canScoreFinished, gameId, state?.pgn, user]);

  const myTurnEarly =
    Boolean(isPlayer && state && state.turn === color && state.status === "active");
  const onMoveForPremove = useCallback(
    (move: { from: Square; to: Square; promotion?: string }) => {
      if (viewingPast) return false;
      if (!(isPlayer && state && state.turn === color && state.status === "active")) {
        return false;
      }
      // Optimistically accept so the piece lands immediately; the server
      // broadcasts the authoritative position, and resyncs us if it disagrees.
      void sendMove(move.from, move.to, move.promotion);
      return true;
    },
    [viewingPast, isPlayer, state, color, sendMove],
  );
  const { premove, setPremove, clearPremove } = usePremove({
    enabled: Boolean(isPlayer && state?.status === "active" && !viewingPast),
    fen: fen ?? "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    myTurn: myTurnEarly,
    onPlay: onMoveForPremove,
  });

  // Finished games leave both seats "disconnected" on the board socket.
  // Prefer site-wide presence so seats show online when those users are around.
  const presenceWatchIds = useMemo(() => {
    if (!state || state.status !== "finished") return [] as string[];
    return [state.players.white?.uid, state.players.black?.uid].filter(
      (id): id is string => Boolean(id),
    );
  }, [state]);
  const { onlineIds: presenceOnline } = useUsersOnline(presenceWatchIds);

  // When a tournament game finishes, poll the tournament for the next pairing
  // and redirect automatically — the player shouldn't have to press Back.
  useEffect(() => {
    if (state?.status !== "finished") return;
    const tournamentId = state.tournamentId;
    if (!tournamentId || !user || role !== "player") return;

    let cancelled = false;
    const check = async () => {
      if (cancelled) return;
      try {
        const res = await apiFetch<{
          pairings: Array<{
            gameId?: string;
            whiteUserId: string;
            blackUserId: string;
            result?: string;
          }>;
        }>(`/api/tournaments/${tournamentId}`);
        if (cancelled) return;
        const myNextGame = res.pairings.find(
          (p) =>
            !p.result &&
            p.gameId &&
            p.gameId !== gameId &&
            (p.whiteUserId === user.uid || p.blackUserId === user.uid),
        );
        if (myNextGame?.gameId) {
          router.push(`/play/live/${myNextGame.gameId}`);
        }
      } catch {
        /* tournament fetch failed, will retry */
      }
    };

    void check();
    const id = setInterval(() => void check(), 5_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [state?.status, state?.tournamentId, role, user, gameId, router]);

  const seatConnected = (side: "white" | "black") => {
    const player = state?.players[side];
    if (!player) return false;
    if (player.isBot) return true;
    if (state?.status === "finished") return presenceOnline.has(player.uid);
    return player.connected;
  };

  if (authLoading || !user) {
    return (
      <Container size="lg" className="py-8">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Skeleton className="aspect-square w-full rounded-card" mark />
          <Skeleton className="h-64 rounded-card" mark />
        </div>
      </Container>
    );
  }

  // Transient transport blips set error while reconnecting; keep the skeleton
  // instead of a hard empty state so Accept → refresh does not look broken.
  if (error && !state && connection === "error") {
    return (
      <Container size="md" className="py-10">
        <EmptyState
          title="Cannot join this game"
          description={error}
          action={
            <Button asChild variant="outline">
              <Link href="/teams">Back to my teams</Link>
            </Button>
          }
        />
      </Container>
    );
  }

  if (!state) {
    return (
      <Container size="lg" className="py-8">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Skeleton className="aspect-square w-full rounded-card" mark />
          <Skeleton className="h-64 rounded-card" mark />
        </div>
      </Container>
    );
  }

  if (!state.players?.white || !state.players?.black) {
    return (
      <Container size="md" className="py-10">
        <EmptyState
          title="Game data incomplete"
          description="Could not load player info for this board. Try again from the tournament page."
          action={
            <Button asChild variant="outline">
              <Link href={backDestination(state)}>
                Back
              </Link>
            </Button>
          }
        />
      </Container>
    );
  }

  const myTurn = isPlayer && state.turn === color && state.status === "active";
  const topColor: LiveColor = flipped ? "white" : "black";
  const bottomColor: LiveColor = flipped ? "black" : "white";
  const opponentOffer =
    state.drawOfferFrom && state.drawOfferFrom !== color ? state.drawOfferFrom : null;
  const opponentColor: LiveColor | null = color ? (color === "white" ? "black" : "white") : null;
  const opponentGone = opponentColor ? state.gone?.[opponentColor] ?? null : null;
  const firstMoveLeft = state.firstMoveEndsAt ? state.firstMoveEndsAt - now : 0;
  const noShowLeft = state.noShowEndsAt ? state.noShowEndsAt - now : 0;
  const canClaim = Boolean(
    isPlayer && opponentGone && now >= opponentGone.claimAt && state.status === "active",
  );
  const bothMoved = state.moves.length >= 2;
  const resultReason = state.result
    ? (RESULT_REASON[state.result.reason] ?? state.result.reason)
    : "";
  const currentAnalysis = ply >= 0 ? analysis?.moves[ply] : undefined;
  const opponentSeat = color === "white" ? state.players.black : color === "black" ? state.players.white : null;
  const canRematch = Boolean(
    isPlayer &&
      state.teamFriendly &&
      state.teamId &&
      opponentSeat?.uid &&
      !opponentSeat.isBot,
  );
  const requestRematch = async () => {
    if (!canRematch || !state.teamId || !opponentSeat?.uid || !color) return;
    setRematchBusy(true);
    try {
      // Offer the opposite colour next — standard rematch courtesy.
      const colorPreference = color === "white" ? "black" : "white";
      await apiFetch(`/api/teams/${state.teamId}/play-requests`, {
        method: "POST",
        body: JSON.stringify({
          kind: "direct",
          toUserId: opponentSeat.uid,
          initialMs: state.timeControl.initial,
          incrementMs: state.timeControl.increment,
          colorPreference,
        }),
      });
      toast.success("Rematch sent", {
        description: `Waiting for @${opponentSeat.username} to accept.`,
      });
      router.push(`/teams/${state.teamId}`);
    } catch (err) {
      toast.error("Could not send rematch", { description: errorMessage(err) });
    } finally {
      setRematchBusy(false);
    }
  };

  const reportHref = `/play/computer/report/${gameId}?from=${encodeURIComponent(backDestination(state))}`;
  const exportLivePgn = () => {
    downloadPgn(
      buildExportPgn({
        gameId,
        pgn: state.pgn,
        moves: state.moves,
        white: { name: state.players.white.username },
        black: { name: state.players.black.username },
        result: state.result,
        timeControl: state.timeControl,
        tournamentId: state.tournamentId,
      }),
      `vinirji-${gameId}.pgn`,
    );
  };
  const onMove = onMoveForPremove;
  const playerWon =
    isPlayer &&
    color !== null &&
    state.status === "finished" &&
    state.result?.result !== "draw" &&
    state.result?.result === color;

  return (
    <div
      ref={stageRef}
      className={cn(
        "flex min-h-0 flex-col overflow-y-auto bg-canvas",
        BOARD_STAGE_FS,
        "[&:fullscreen]:p-3",
      )}
      style={isFullscreen ? { height: "100%", maxHeight: "none" } : undefined}
    >
    <Container
      size="xl"
      className="flex min-h-0 flex-1 flex-col py-1.5 sm:px-4"
    >
      {fullscreenOk && showFsHint && !isFullscreen ? (
        <div className="mb-2 hidden shrink-0 flex-wrap items-center justify-between gap-2 rounded-control border border-brand/40 bg-brand/35 px-3 py-2 md:flex">
          <p className="text-sm font-bold text-ink">
            Use full screen for a bigger board on this screen.
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => {
                dismissFsHint();
                void toggleFullscreen();
              }}
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden />
              Full screen
            </Button>
            <Button size="sm" variant="ghost" onClick={dismissFsHint}>
              Not now
            </Button>
          </div>
        </div>
      ) : null}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 py-1">
        <div className="flex items-center gap-2 sm:gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link href={backDestination(state)}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back
            </Link>
          </Button>
          {state.round ? (
            <Badge>
              Round {state.round} · Board {state.boardNumber}
            </Badge>
          ) : null}
          {role === "spectator" ? (
            <Badge tone="info">
              <Eye className="mr-1 inline h-3 w-3" aria-hidden />
              Watching
            </Badge>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {connection === "reconnecting" ? (
            <Badge tone="warning">
              <RefreshCw className="mr-1 inline h-3 w-3 animate-spin" aria-hidden />
              Reconnecting
            </Badge>
          ) : null}
          <BoardToolbar className="hidden md:flex" />
          <BoardFullscreenButton
            active={isFullscreen}
            onToggle={toggleFullscreen}
            supported={fullscreenOk}
          />
          <Button variant="outline" size="sm" className="hidden md:inline-flex" onClick={() => setManualFlip(!flipped)}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            Flip
          </Button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-hidden md:grid md:grid-cols-[minmax(0,1fr)_16.5rem] md:grid-rows-[auto_auto_minmax(0,1fr)] md:gap-x-3 md:gap-y-1.5">
        <PlayerClock
          className="order-1 md:col-start-2 md:row-start-1"
          username={
            state.players[topColor].isBot
              ? `${state.players[topColor].username} · bot`
              : state.players[topColor].username
          }
          profileUsername={state.players[topColor].username}
          side={topColor === "white" ? "w" : "b"}
          capturedPieces={topColor === "white" ? captured.white : captured.black}
          materialDiff={topColor === "white" ? captured.whiteDiff : captured.blackDiff}
          timeMs={clocks[topColor]}
          active={state.status === "active" && state.turn === topColor}
          connected={seatConnected(topColor)}
          photoURL={seatPhoto(state.players[topColor], viewer, avatars)}
        />

        <BoardStage
          className="order-2 md:col-start-1 md:row-span-3 md:row-start-1"
          leading={
            showEvalStrip ? (
              <EvalStrip
                evaluation={
                  state.status === "finished"
                    ? (currentAnalysis?.evaluation ?? sf.evaluation ?? null)
                    : (sf.evaluation ?? null)
                }
                bestMove={
                  sf.bestMoveFen === reviewFen
                    ? sf.bestMove
                    : currentAnalysis?.bestMove
                      ?? (lastMove ? `${lastMove.from}${lastMove.to}` : null)
                }
                fen={reviewFen}
                pv={sf.bestMoveFen === reviewFen ? sf.pv : null}
                flipped={flipped}
              />
            ) : null
          }
        >
          <Board
            game={game}
            onMove={onMove}
            flipped={flipped}
            playerColor={isPlayer ? (color === "white" ? "w" : "b") : "both"}
            lastMove={lastMove}
            disabled={!isPlayer || !myTurn || viewingPast}
            allowPremove={isPlayer && state.status === "active" && !viewingPast}
            premove={premove}
            onSetPremove={setPremove}
            onClearPremove={clearPremove}
            bestMove={
              showEvalStrip
                ? sf.bestMoveFen === reviewFen
                  ? sf.bestMove
                  : currentAnalysis?.bestMove
                    ?? (lastMove ? `${lastMove.from}${lastMove.to}` : null)
                : null
            }
            className="h-full w-full"
          />
        </BoardStage>

        <PlayerClock
          className="order-3 md:col-start-2 md:row-start-2"
          username={
            state.players[bottomColor].isBot
              ? `${state.players[bottomColor].username} · bot`
              : state.players[bottomColor].username
          }
          profileUsername={state.players[bottomColor].username}
          side={bottomColor === "white" ? "w" : "b"}
          capturedPieces={bottomColor === "white" ? captured.white : captured.black}
          materialDiff={bottomColor === "white" ? captured.whiteDiff : captured.blackDiff}
          timeMs={clocks[bottomColor]}
          active={state.status === "active" && state.turn === bottomColor}
          connected={seatConnected(bottomColor)}
          photoURL={seatPhoto(state.players[bottomColor], viewer, avatars)}
        />

        <div className="order-4 shrink-0 px-0.5 pb-[max(0.35rem,env(safe-area-inset-bottom))] md:hidden">
          <MoveNav
            bar
            ply={ply}
            lastPly={lastPly}
            san={ply >= 0 ? moves[ply]?.san : undefined}
            onGoTo={(next) => {
              setAutoplay(false);
              goToPly(next);
            }}
            showAutoplay={state.status === "finished"}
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
          />
        </div>

        <div className="order-5 flex min-h-0 flex-col gap-2 md:col-start-2 md:row-start-3 md:overflow-hidden">
          {state.status === "waiting" ? (
            <Card elevation="brand">
              <CardBody className="space-y-1 text-sm font-semibold">
                <p>Waiting for your opponent to join. Clocks start when you are both here.</p>
                {noShowLeft > 0 ? (
                  <p className="text-xs font-medium text-muted">
                    They have {formatCountdown(noShowLeft)} to sit, then this board is awarded.
                  </p>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          {state.status === "active" && firstMoveLeft > 0 ? (
            <Card elevation="brand">
              <CardBody className="text-sm font-semibold">
                {state.turn === color
                  ? `Play your first move in ${formatCountdown(firstMoveLeft)} or the game ends.`
                  : `Waiting for the first move · ${formatCountdown(firstMoveLeft)}`}
              </CardBody>
            </Card>
          ) : null}

          {isPlayer && opponentGone && state.status === "active" ? (
            <Card elevation="lifted">
              <CardBody className="space-y-2">
                <p className="flex items-center gap-2 text-sm font-bold">
                  <WifiOff className="h-4 w-4" aria-hidden />
                  Opponent disconnected
                </p>
                <p className="text-sm text-muted">
                  They can rejoin and keep playing.
                  {canClaim
                    ? " You can claim the win now."
                    : ` You can claim in ${formatCountdown(opponentGone.claimInMs || opponentGone.claimAt - now)}.`}
                </p>
                {canClaim ? (
                  <Button size="sm" variant="danger" onClick={() => void claimWin()}>
                    Claim win
                  </Button>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          {state.status === "finished" && state.result ? (
            <Card elevation="lifted">
              <CardBody>
                <p className="text-lg font-medium">
                  {RESULT_TEXT[state.result.result]}
                </p>
                <p className="text-sm text-muted">by {resultReason}</p>
                {ratingChange && color ? (
                  <p className="mt-2 text-sm font-bold">
                    Rating {ratingChange[color].before} → {ratingChange[color].after}
                    <span
                      className={
                        ratingChange[color].after >= ratingChange[color].before
                          ? "ml-2 text-success"
                          : "ml-2 text-danger"
                      }
                    >
                      {ratingChange[color].after >= ratingChange[color].before ? "+" : ""}
                      {ratingChange[color].after - ratingChange[color].before}
                    </span>
                  </p>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          {state.status === "finished" ? (
            <Card elevation="lifted">
              <CardHeader title="Analysis" />
              <CardBody className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {canRematch ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="col-span-2 w-full justify-center"
                      onClick={() => void requestRematch()}
                      disabled={rematchBusy}
                    >
                      <RefreshCw className="h-4 w-4" aria-hidden />
                      {rematchBusy ? "Sending…" : "Rematch"}
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full justify-center"
                    onClick={exportLivePgn}
                    disabled={!state.pgn && state.moves.length === 0}
                  >
                    <Download className="h-4 w-4" aria-hidden />
                    PGN
                  </Button>
                  {isPlayer || canScoreFinished ? (
                    <Button asChild size="sm" variant="outline" className="w-full justify-center">
                      <Link href={reportHref}>
                        <Sparkles className="h-4 w-4" aria-hidden />
                        Report
                      </Link>
                    </Button>
                  ) : null}
                  {canScoreFinished && analysisStatus !== "done" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="col-span-2 w-full justify-center"
                      onClick={() => void runFinishedAnalysis()}
                      disabled={analysisStatus === "running" || !state.pgn}
                    >
                      <Sparkles className="h-4 w-4" aria-hidden />
                      {analysisStatus === "running" ? "Scoring" : "Score this game"}
                    </Button>
                  ) : null}
                </div>
                {analysis ? (
                    <>
                      <div className="grid grid-cols-3 gap-2 text-center text-sm">
                        <div className="rounded-control border border-ink/10 bg-canvas px-2 py-2">
                          <p className="text-xs text-muted">Accuracy</p>
                          <p className="font-semibold">{analysis.accuracy}%</p>
                        </div>
                        <div className="rounded-control border border-ink/10 bg-canvas px-2 py-2">
                          <p className="text-xs text-muted">Mistakes</p>
                          <p className="font-semibold">{analysis.summary.mistake}</p>
                        </div>
                        <div className="rounded-control border border-ink/10 bg-canvas px-2 py-2">
                          <p className="text-xs text-muted">Blunders</p>
                          <p className="font-semibold">{analysis.summary.blunder}</p>
                        </div>
                      </div>
                      <div className="min-h-[3.5rem] rounded-control border border-ink/10 bg-canvas px-3 py-2 text-sm">
                        {currentAnalysis ? (
                          <>
                            <p className="font-medium capitalize">{currentAnalysis.classification}</p>
                            <p className="text-muted">
                              Eval{" "}
                              {Math.abs(currentAnalysis.evaluation) > 900
                                ? currentAnalysis.evaluation > 0
                                  ? "M"
                                  : "-M"
                                : `${currentAnalysis.evaluation > 0 ? "+" : ""}${(currentAnalysis.evaluation / 100).toFixed(1)}`}
                              {" · Best "}
                              {currentAnalysis.bestMove ?? "…"}
                            </p>
                          </>
                        ) : (
                          <p className="text-muted">Best …</p>
                        )}
                      </div>
                    </>
                ) : canScoreFinished ? (
                    <p className="text-sm text-muted">
                      Run engine analysis to score the finished game and inspect each move.
                    </p>
                ) : isPlayer ? (
                  <p className="text-sm text-muted">
                    Open Report and score the game if you want engine notes, or export the PGN.
                  </p>
                ) : (
                  <p className="text-sm text-muted">
                    Export the PGN from this board.
                  </p>
                )}
                {analysisStatus === "running" ? (
                  <p className="text-xs font-medium text-muted">Scoring moves... {analysisProgress}%</p>
                ) : null}
                {analysisStatus === "error" ? (
                  <p className="text-xs font-medium text-danger">Analysis failed for this board. Try again.</p>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          {opponentOffer ? (
            <Card elevation="brand">
              <CardBody className="space-y-2">
                <p className="text-sm font-bold">Your opponent offers a draw.</p>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => respondToDraw(true)}>
                    Accept
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => respondToDraw(false)}>
                    Decline
                  </Button>
                </div>
              </CardBody>
            </Card>
          ) : null}

          <Card className="hidden md:flex md:min-h-0 md:flex-1 md:flex-col md:overflow-hidden">
            <CardHeader title="Moves" />
            {moves.length > 0 ? (
              <>
                {viewingPast && state.status === "active" ? (
                  <p className="border-b border-ink/10 px-3 py-2 text-xs font-medium text-muted">
                    Reviewing earlier moves. Step forward to play.
                  </p>
                ) : null}
                <div className="border-b border-ink/10 px-2 py-2">
                  <MoveNav
                    className="border-0 bg-transparent p-0"
                    ply={ply}
                    lastPly={lastPly}
                    san={ply >= 0 ? moves[ply]?.san : undefined}
                    onGoTo={(next) => {
                      setAutoplay(false);
                      goToPly(next);
                    }}
                    showAutoplay={state.status === "finished"}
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
                    hint="Arrow keys to step"
                  />
                </div>
                <MoveHistory
                  className="max-h-56 md:min-h-0 md:flex-1 md:max-h-none"
                  moves={moves.map((m) => m.san)}
                  currentIndex={ply}
                  onGoTo={(index) => {
                    setAutoplay(false);
                    goToPly(index);
                  }}
                />
              </>
            ) : (
              <CardBody className="min-h-0">
                <p className="text-sm text-muted">Moves will appear here as you play.</p>
              </CardBody>
            )}
          </Card>

          {isPlayer && state.status === "active" ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                size="sm"
                className="w-full sm:flex-1"
                onClick={offerDraw}
                disabled={state.drawOfferFrom === color || !bothMoved}
              >
                <Handshake className="h-4 w-4" aria-hidden />
                {state.drawOfferFrom === color
                  ? "Draw offered"
                  : bothMoved
                    ? "Offer draw"
                    : "Draw after two moves"}
              </Button>
              <Button
                variant="danger"
                size="sm"
                className="w-full sm:flex-1"
                onClick={() => setConfirmResign(true)}
              >
                <Flag className="h-4 w-4" aria-hidden />
                Resign
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <Dialog open={confirmResign} onOpenChange={setConfirmResign}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resign this game?</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <p className="text-sm text-muted">
              Your opponent will be awarded the win and your rating will be updated.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmResign(false)}>
              Keep playing
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                resign();
                setConfirmResign(false);
              }}
            >
              Resign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Confetti active={playerWon} />
    </Container>
    </div>
  );
}
