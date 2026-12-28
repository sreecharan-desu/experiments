"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { VinirjiLoader } from "@/components/BrandMark";
import { Chess, type Square } from "chess.js";
import { useAuth } from "@/context/AuthContext";
import {
  ArrowLeft,
  ArrowLeftRight,
  Bot,
  Check,
  Cpu,
  ClipboardPaste,
  Copy,
  Download,
  FlipHorizontal2,
  Pencil,
  RotateCcw,
  Swords,
  Trash2,
} from "lucide-react";
import Board from "@/components/chess/Board";
import { BoardStage } from "@/components/chess/BoardStage";
import { EngineLine, EvalStrip } from "@/components/chess/AnalysisBar";
import { BoardFullscreenButton } from "@/components/chess/BoardFullscreenButton";
import { BoardToolbar } from "@/components/chess/BoardThemePicker";
import MoveTreeList from "@/components/chess/MoveTreeList";
import { MoveNav } from "@/components/chess/MoveNav";
import { PiecePalette, type Brush } from "@/components/chess/PiecePalette";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useStockfish } from "@/hooks/useStockfish";
import { useChessPlySounds } from "@/hooks/useChessPlySounds";
import { BOARD_STAGE_FS, useFullscreen } from "@/hooks/useFullscreen";
import {
  START_FEN,
  castleFlags,
  clearBoard,
  isPlayableFen,
  parsePlayableFen,
  forgetStartFen,
  loadSetup,
  mirrorFiles,
  parseFenParts,
  placePiece,
  relocatePiece,
  setCastleFlag,
  setEnPassant,
  setMoveNumber,
  setTurn,
  swapColors,
  tryParseFen,
  type SetupPiece,
} from "@/lib/setupPosition";
import { playUserMove } from "@/lib/promotion";
import { toast } from "sonner";
import { COACH_ANALYSIS_DEPTH, canUseHighEngine } from "@/lib/constants";
import {
  createMoveTree,
  hasVariations,
  lastPlyOfPath,
  nodeAtPath,
  playMoveAtPath,
  replayPath,
  sansAlongPath,
  treeToPgn,
} from "@/lib/analysis/moveTree";
import { downloadPgn } from "@/lib/pgnExport";

const EP_SQUARES = [
  "-",
  ..."abcdefgh".split("").map((f) => `${f}3`),
  ..."abcdefgh".split("").map((f) => `${f}6`),
];

function CastleBox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-control border border-ink/10 px-2.5 py-1.5 text-xs">
      <input
        type="checkbox"
        className="accent-brand"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

export default function AnalysisBoardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50dvh] items-center justify-center">
          <VinirjiLoader />
        </div>
      }
    >
      <AnalysisBoardPageInner />
    </Suspense>
  );
}

function AnalysisBoardPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile } = useAuth();
  const canEngine = canUseHighEngine(profile?.role);
  const [mode, setMode] = useState<"analyze" | "setup">("analyze");
  const [startFen, setStartFen] = useState(START_FEN);
  const [tree, setTree] = useState(() => createMoveTree(START_FEN));
  const [path, setPath] = useState<number[]>([]);
  const [setupFen, setSetupFen] = useState(START_FEN);
  const [fenDraft, setFenDraft] = useState(START_FEN);
  const [flipped, setFlipped] = useState(false);
  const [fenError, setFenError] = useState("");
  const [brush, setBrush] = useState<Brush>(null);
  const [copied, setCopied] = useState<"fen" | "ascii" | "pgn" | null>(null);
  const [showEval, setShowEval] = useState(false);
  const engineOn = canEngine && showEval && mode !== "setup";
  const sf = useStockfish({ enabled: engineOn });
  const stageRef = useRef<HTMLDivElement>(null);
  const { active: isFullscreen, toggle: toggleFullscreen, supported: fullscreenOk } =
    useFullscreen(stageRef);

  const settingUp = mode === "setup";
  // The flat SAN list of the line the cursor is on (keeps sounds working).
  const sans = useMemo(() => sansAlongPath(tree, path), [tree, path]);
  const ply = path.length - 1;
  const lastPly = lastPlyOfPath(tree, path);
  useChessPlySounds(sans, ply, !settingUp);
  const analyzeGame = useMemo(() => replayPath(tree, path), [tree, path]);
  const setupGame = useMemo(() => loadSetup(setupFen), [setupFen]);
  const game = settingUp ? setupGame : analyzeGame;
  const fen = game.fen();
  const playable = useMemo(() => isPlayableFen(fen), [fen]);
  const parts = useMemo(() => parseFenParts(settingUp ? setupFen : fen), [settingUp, setupFen, fen]);
  const castle = useMemo(() => castleFlags(settingUp ? setupFen : fen), [settingUp, setupFen, fen]);

  const playComputer = useCallback(() => {
    if (!playable) {
      toast.error("Fix the position first — both kings must be safe and the side to move cannot already be checking.");
      return;
    }
    router.push(`/play/computer?fen=${encodeURIComponent(fen)}&go=1&level=6`);
  }, [playable, fen, router]);

  const lastMove = useMemo(() => {
    if (settingUp || path.length === 0) return null;
    const node = nodeAtPath(tree, path);
    if (!node) return null;
    return { from: node.from, to: node.to };
  }, [settingUp, tree, path]);

  useEffect(() => {
    const raw = searchParams.get("fen");
    if (!raw) {
      forgetStartFen();
      return;
    }
    const parsed = parsePlayableFen(raw);
    if (!parsed) {
      toast.error("That position is not legal to analyse.");
      router.replace("/play/analysis");
      return;
    }
    setStartFen(parsed);
    setSetupFen(parsed);
    setFenDraft(parsed);
    setTree(createMoveTree(parsed));
    setPath([]);
    router.replace("/play/analysis");
  }, [searchParams, router]);

  const resetLine = useCallback((nextStartFen: string) => {
    setStartFen(nextStartFen);
    setTree(createMoveTree(nextStartFen));
    setPath([]);
  }, []);

  useEffect(() => {
    if (!sf.isReady) return;
    if (!engineOn || !playable) {
      sf.stop();
      return;
    }
    const id = window.setTimeout(() => sf.analyze(fen, COACH_ANALYSIS_DEPTH), 180);
    return () => window.clearTimeout(id);
  }, [fen, playable, engineOn, sf.isReady, sf.analyze, sf.stop]);

  const enterSetup = () => {
    setSetupFen(fen);
    setFenDraft(fen);
    setFenError("");
    setBrush(null);
    setMode("setup");
  };

  const enterAnalyze = () => {
    if (!isPlayableFen(setupFen)) {
      toast.error("Add both kings and a legal placement before analysing. The side to move cannot already be checking.");
      return;
    }
    setFenDraft(setupFen);
    resetLine(setupFen);
    setBrush(null);
    setMode("analyze");
  };

  const commitSetup = useCallback((next: string) => {
    setSetupFen(next);
    setFenDraft(next);
    setFenError("");
  }, []);

  const onPlace = useCallback(
    (square: Square, piece: SetupPiece | null) => {
      commitSetup(placePiece(setupFen, square, piece));
    },
    [setupFen, commitSetup],
  );

  const onRelocate = useCallback(
    (from: Square, to: Square) => {
      commitSetup(relocatePiece(setupFen, from, to));
    },
    [setupFen, commitSetup],
  );

  const onMove = useCallback(
    ({ from, to, promotion }: { from: Square; to: Square; promotion?: string }) => {
      const chess = replayPath(tree, path);
      const move = playUserMove(chess, { from, to, promotion });
      if (!move) return false;
      // Find-or-create: reusing an existing child keeps its subtree; a new
      // child is appended, becoming a variation of the current line.
      const result = playMoveAtPath(tree, path, {
        san: move.san,
        from: move.from as Square,
        to: move.to as Square,
        color: move.color,
      });
      setTree(result.tree);
      setPath(result.path);
      setFenDraft(chess.fen());
      setFenError("");
      return true;
    },
    [tree, path],
  );

  const stepForward = useCallback(() => {
    // Follow the main line (first child) from the cursor.
    const parent = nodeAtPath(tree, path);
    const level = parent ? parent.children : tree.root;
    if (level.length === 0) return;
    setPath([...path, 0]);
  }, [tree, path]);

  const stepBackward = useCallback(() => {
    if (path.length === 0) return;
    setPath(path.slice(0, -1));
  }, [path]);

  const backToMainLine = useCallback(() => {
    // Jump to the same ply on the main line.
    setPath(new Array(path.length).fill(0));
  }, [path.length]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setBrush(null);
        return;
      }
      if (settingUp) return;
      const node = event.target as HTMLElement | null;
      if (node?.closest("input, textarea, select, [contenteditable=true]")) return;
      if ((event.key === " " || event.key === "Spacebar") && playable) {
        if (event.repeat) return;
        event.preventDefault();
        playComputer();
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepBackward();
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        stepForward();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settingUp, playable, playComputer, stepForward, stepBackward]);

  const applyFen = () => {
    const parsed = tryParseFen(fenDraft);
    if (!parsed) {
      setFenError("That FEN is not a position.");
      return;
    }
    if (settingUp) {
      commitSetup(parsed);
      return;
    }
    if (!isPlayableFen(parsed)) {
      setFenError("That position is not legal to analyse. Open Setup to edit it.");
      return;
    }
    resetLine(parsed);
    setFenError("");
  };

  const reset = () => {
    setBrush(null);
    setFenError("");
    if (settingUp) {
      commitSetup(START_FEN);
      return;
    }
    setFenDraft(START_FEN);
    resetLine(START_FEN);
  };

  const copyText = async (value: string, kind: "fen" | "ascii" | "pgn") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      toast.error("Could not copy.");
    }
  };

  const pasteFen = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const parsed = tryParseFen(text);
      if (!parsed) {
        setFenError("Clipboard is not a FEN.");
        return;
      }
      setFenDraft(parsed);
      if (settingUp) {
        commitSetup(parsed);
        return;
      }
      if (!isPlayableFen(parsed)) {
        setFenError("That position is not legal to analyse. Open Setup to edit it.");
        return;
      }
      resetLine(parsed);
      setFenError("");
    } catch {
      toast.error("Could not read the clipboard.");
    }
  };

  const engineMove =
    engineOn && playable && sf.bestMoveFen === fen ? sf.bestMove : null;

  const pgnText = useMemo(() => treeToPgn(tree), [tree]);

  return (
    <div
      ref={stageRef}
      className={cn("flex min-h-0 min-w-0 flex-col overflow-hidden bg-canvas", BOARD_STAGE_FS)}
      style={isFullscreen ? { height: "100%", maxHeight: "none" } : undefined}
    >
      <div className="flex shrink-0 items-center gap-2 px-2 py-1.5 sm:px-3">
        <Button asChild variant="ghost" size="sm">
          <Link href="/play">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Play
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="text-sm font-medium tracking-tight sm:text-base">Analysis board</h1>
          <p className="hidden text-[11px] text-muted sm:block">
            {settingUp
              ? "Place pieces, then go back to analyse legal moves."
              : canEngine
                ? "Play both sides. Turn on the engine when you want help."
                : "Play both sides from a legal position."}
          </p>
        </div>
        <div className="flex rounded-control border border-ink/15 bg-surface p-0.5">
          <Button
            type="button"
            size="sm"
            variant={settingUp ? "ghost" : "primary"}
            onClick={() => (settingUp ? enterAnalyze() : undefined)}
          >
            <Swords className="h-3.5 w-3.5" aria-hidden />
            Analyse
          </Button>
          <Button
            type="button"
            size="sm"
            variant={settingUp ? "primary" : "ghost"}
            onClick={() => (settingUp ? undefined : enterSetup())}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            Setup
          </Button>
        </div>
        {!settingUp && canEngine ? (
          <Button
            type="button"
            size="sm"
            variant={showEval ? "primary" : "outline"}
            className="h-8"
            onClick={() => setShowEval((on) => !on)}
          >
            <Cpu className="h-3.5 w-3.5" aria-hidden />
            {showEval ? "Engine on" : "Engine"}
          </Button>
        ) : null}
        <BoardFullscreenButton
          icon
          active={isFullscreen}
          onToggle={toggleFullscreen}
          supported={fullscreenOk}
        />
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-1.5 overflow-hidden px-2 pb-2 sm:px-3 lg:flex-row lg:items-stretch lg:gap-2">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <BoardStage
            leading={
              engineOn ? (
                <EvalStrip
                  evaluation={playable ? sf.evaluation : null}
                  bestMove={engineMove}
                  fen={fen}
                  pv={engineMove ? sf.pv : null}
                  flipped={flipped}
                />
              ) : null
            }
          >
            <Board
              className="h-full w-full min-h-0 min-w-0"
              game={game}
              flipped={flipped}
              playerColor="both"
              lastMove={lastMove}
              showCoordinates
              bestMove={engineMove}
              mode={settingUp ? "setup" : "play"}
              brush={settingUp ? brush : null}
              onPlace={settingUp ? onPlace : undefined}
              onRelocate={settingUp ? onRelocate : undefined}
              onMove={settingUp ? undefined : onMove}
            />
          </BoardStage>
          {settingUp ? (
            <p className="mt-1 shrink-0 text-center text-[11px] text-muted sm:text-xs">
              Tap a piece, then a square. Right-click or drag off the board to remove.
            </p>
          ) : (
            <MoveNav
              className="mt-1 shrink-0"
              bar
              ply={ply}
              lastPly={lastPly}
              san={ply >= 0 ? sans[ply] : undefined}
              onGoTo={(next) => {
                if (next < ply) stepBackward();
                else if (next > ply) stepForward();
              }}
              hint={
                !playable
                  ? "Illegal position"
                  : game.turn() === "w"
                    ? "White to move"
                    : "Black to move"
              }
            />
          )}
          <BoardToolbar className="mt-1 hidden shrink-0 sm:flex" />
        </div>

        <aside
          className={cn(
            "w-full shrink-0 space-y-2 overflow-y-auto lg:max-h-none lg:h-full lg:w-64 xl:w-[17rem]",
            settingUp ? "max-h-[32%]" : "hidden lg:block",
          )}
        >
          {settingUp ? (
            <>
              <Card>
                <CardBody className="space-y-2 p-3">
                  <p className="text-eyebrow text-muted">Pieces</p>
                  <PiecePalette brush={brush} onChange={setBrush} />
                </CardBody>
              </Card>

              <Card>
                <CardBody className="space-y-2 p-3">
                  <div>
                    <p className="mb-1.5 text-eyebrow text-muted">Side to move</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(["w", "b"] as const).map((side) => (
                        <Button
                          key={side}
                          type="button"
                          size="sm"
                          variant={parts.turn === side ? "primary" : "outline"}
                          onClick={() => commitSetup(setTurn(setupFen, side))}
                        >
                          {side === "w" ? "White" : "Black"}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-eyebrow text-muted">Castling</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <CastleBox
                        label="White 0-0"
                        checked={castle.K}
                        onChange={(on) => commitSetup(setCastleFlag(setupFen, "K", on))}
                      />
                      <CastleBox
                        label="White 0-0-0"
                        checked={castle.Q}
                        onChange={(on) => commitSetup(setCastleFlag(setupFen, "Q", on))}
                      />
                      <CastleBox
                        label="Black 0-0"
                        checked={castle.k}
                        onChange={(on) => commitSetup(setCastleFlag(setupFen, "k", on))}
                      />
                      <CastleBox
                        label="Black 0-0-0"
                        checked={castle.q}
                        onChange={(on) => commitSetup(setCastleFlag(setupFen, "q", on))}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="mb-1.5 block text-eyebrow text-muted">En passant</span>
                      <select
                        className="h-9 w-full rounded-control border border-brand/40 bg-surface px-2 font-mono text-sm"
                        value={parts.ep}
                        onChange={(e) => commitSetup(setEnPassant(setupFen, e.target.value))}
                      >
                        {(EP_SQUARES.includes(parts.ep) ? EP_SQUARES : [parts.ep, ...EP_SQUARES]).map((sq) => (
                          <option key={sq} value={sq}>
                            {sq === "-" ? "None" : sq}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Input
                      label="Move number"
                      type="number"
                      min={1}
                      max={9999}
                      className="h-9"
                      value={parts.full}
                      onChange={(e) => commitSetup(setMoveNumber(setupFen, Number(e.target.value)))}
                    />
                  </div>
                </CardBody>
              </Card>
            </>
          ) : (
            <Card>
              <CardBody className="space-y-2 p-3">
                {engineOn ? (
                  <EngineLine
                    evaluation={playable ? sf.evaluation : null}
                    fen={fen}
                    bestMove={engineMove}
                    pv={engineMove ? sf.pv : null}
                    depth={sf.depth}
                    analyzing={sf.isAnalyzing}
                  />
                ) : null}
                <div className="flex items-center justify-between">
                  <p className="text-eyebrow text-muted">Moves</p>
                  {hasVariations(tree) ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-[11px]"
                      onClick={backToMainLine}
                    >
                      Main line
                    </Button>
                  ) : null}
                </div>
                <MoveTreeList
                  root={tree.root}
                  path={path}
                  onGoTo={setPath}
                  className="max-h-72 lg:max-h-none"
                />
              </CardBody>
            </Card>
          )}

          <Card>
            <CardBody className="space-y-2 p-3">
              <div className="flex flex-wrap gap-1.5">
                <Button type="button" variant="outline" size="sm" onClick={() => setFlipped((f) => !f)}>
                  <FlipHorizontal2 className="h-4 w-4" aria-hidden />
                  Flip
                </Button>
                {settingUp ? (
                  <>
                    <Button type="button" variant="outline" size="sm" onClick={() => commitSetup(swapColors(setupFen))}>
                      <ArrowLeftRight className="h-4 w-4" aria-hidden />
                      White ↔ Black
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => commitSetup(mirrorFiles(setupFen))}>
                      King ↔ Queen
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => commitSetup(clearBoard(setupFen))}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                      Clear
                    </Button>
                  </>
                ) : null}
                <Button type="button" variant="outline" size="sm" onClick={reset}>
                  <RotateCcw className="h-4 w-4" aria-hidden />
                  {settingUp ? "Reset" : "Starting position"}
                </Button>
              </div>
              {!playable ? (
                <p className="text-xs text-danger">
                  This position is not legal. Both kings must be safe, and the side to move cannot already be checking.
                </p>
              ) : null}
              <Button
                type="button"
                className="w-full"
                onClick={playComputer}
                disabled={!playable}
                title={playable ? "Play the strongest computer from here (space)" : "This position is not legal to play"}
              >
                <Bot className="h-4 w-4" aria-hidden />
                Play strongest computer
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-2 p-3">
              <Input
                label="FEN"
                value={fenDraft}
                onChange={(e) => setFenDraft(e.target.value)}
                spellCheck={false}
              />
              {fenError ? <p className="text-sm text-danger">{fenError}</p> : null}
              <div className="grid grid-cols-2 gap-1.5">
                <Button type="button" variant="secondary" size="sm" onClick={applyFen}>
                  Load FEN
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => void pasteFen()}>
                  <ClipboardPaste className="h-3.5 w-3.5" aria-hidden />
                  Paste FEN
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => void copyText(fen, "fen")}>
                  {copied === "fen" ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
                  {copied === "fen" ? "Copied" : "Copy FEN"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void copyText(game.ascii(), "ascii")}
                >
                  {copied === "ascii" ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
                  {copied === "ascii" ? "Copied" : "Copy ASCII"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="col-span-2"
                  onClick={() => void copyText(pgnText, "pgn")}
                >
                  {copied === "pgn" ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
                  {copied === "pgn" ? "Copied" : "Copy PGN"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="col-span-2"
                  onClick={() => downloadPgn(pgnText, "vinirji-analysis")}
                  disabled={tree.root.length === 0}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden />
                  Download PGN
                </Button>
              </div>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
