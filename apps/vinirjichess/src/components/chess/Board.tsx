"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { Chess, Square, Move, PieceSymbol, Color } from "chess.js";
import { ChessPiece } from "./ChessPiece";
import { BestMoveArrow, parseUciMove } from "./BestMoveArrow";
import { BoardCoordShell } from "@/components/chess/BoardCoordShell";
import { cn } from "../../lib/cn";
import { inBoardRegion, resolveBoardViewport, boardAspectCssVars } from "@/lib/boardRegion";
import { useBoardTheme } from "@/lib/boardTheme";
import { usePortalRoot } from "@/hooks/useFullscreen";
import { unlockAudio } from "@/lib/moveSound";
import { PROMOTION_PIECES, promotionColor } from "@/lib/promotion";
import { listIgnoreCheckMoves } from "@/lib/play/miniGame";
import type { SetupPiece } from "@/lib/setupPosition";
import { fenWithTurn, type Premove } from "@/lib/premove";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

export interface BoardProps {
  game: Chess;
  onMove?: (move: { from: Square; to: Square; promotion?: string }) => boolean;
  flipped?: boolean;
  /** Which colour this client may move. "both" allows either side. */
  playerColor?: "w" | "b" | "both";
  lastMove?: { from: Square; to: Square } | null;
  disabled?: boolean;
  /** Renders only the bottom-left N×N region, for teaching boards. */
  boardSize?: 4 | 6 | 8;
  /** When set with `boardRanks`, play is limited to that region (e.g. files a–d). */
  boardFiles?: number;
  boardRanks?: number;
  /**
   * Draw a full square N×N board (default 8) and only activate `boardFiles`×`boardRanks`.
   * Inactive files stay empty/dimmed so 4×8 / 5×8 still look like a normal chess board.
   */
  squareFrame?: boolean | number;
  /** When true, only pawns may be selected or moved (pawn race). */
  pawnOnly?: boolean;
  /**
   * Teaching / capture modes with off-board kings: generate and allow moves
   * that leave the king in check so play does not freeze mid-game.
   */
  ignoreCheck?: boolean;
  showCoordinates?: boolean;
  /** Squares to tint, e.g. a lesson highlighting legal knight targets. */
  highlights?: Square[];
  /** Show legal-move dots and capture rings from these pieces (lesson hints). */
  previewFrom?: Square[];
  /** Engine best move in UCI (`b8b7`). Drawn as a Chess.com-style arrow. */
  bestMove?: string | null;
  /**
   * When this changes, piece nodes remount without flipping the board shell.
   * Use a puzzle/mate id so a new position cannot inherit the previous slide.
   */
  positionKey?: string;
  /** Free placement instead of legal chess moves (analysis position editor). */
  mode?: "play" | "setup";
  brush?: SetupPiece | "erase" | null;
  onPlace?: (square: Square, piece: SetupPiece | null) => void;
  onRelocate?: (from: Square, to: Square) => void;
  /**
   * When the board is `disabled` (opponent's turn), still allow selecting
   * your pieces and queueing one premove via `onSetPremove`.
   */
  allowPremove?: boolean;
  /** Queued premove to highlight (from/to tint). */
  premove?: Premove | null;
  onSetPremove?: (move: Premove) => void;
  onClearPremove?: () => void;
  className?: string;
}

type Drag = {
  from: Square;
  pointerId: number;
  piece: { type: PieceSymbol; color: Color };
};

type Arrow = { from: Square; to: Square };

type PendingPromo = { from: Square; to: Square; color: Color };

function squareToCoords(sq: Square) {
  return { file: sq.charCodeAt(0) - 97, rank: Number(sq[1]) - 1 };
}

function BoardImpl({
  game,
  onMove,
  flipped = false,
  playerColor = "both",
  lastMove = null,
  disabled = false,
  boardSize = 8,
  boardFiles,
  boardRanks,
  squareFrame = false,
  pawnOnly = false,
  ignoreCheck = false,
  showCoordinates = true,
  highlights,
  previewFrom,
  bestMove = null,
  positionKey = "",
  mode = "play",
  brush = null,
  onPlace,
  onRelocate,
  allowPremove = false,
  premove = null,
  onSetPremove,
  onClearPremove,
  className,
}: BoardProps) {
  const [selected, setSelected] = useState<Square | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [hoverSquare, setHoverSquare] = useState<Square | null>(null);
  const [arrows, setArrows] = useState<Arrow[]>([]);
  const [marks, setMarks] = useState<Square[]>([]);
  const [focusSquare, setFocusSquare] = useState<Square | null>(null);
  const [pendingPromo, setPendingPromo] = useState<PendingPromo | null>(null);
  const [promoArmed, setPromoArmed] = useState(false);
  const rightDragFrom = useRef<Square | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  /** Drag ghost position + node, mutated outside React on rAF ticks. */
  const dragGhostRef = useRef<{
    x: number;
    y: number;
    el: HTMLDivElement | null;
  }>({ x: 0, y: 0, el: null });
  const portalRoot = usePortalRoot();
  const { theme } = useBoardTheme();

  const fen = game.fen();
  const turn = game.turn();
  const setup = mode === "setup";
  const premoving =
    Boolean(allowPremove && disabled && !setup && playerColor !== "both");
  const interactive = !disabled || premoving;

  /** Region where pieces play / moves are legal. */
  const playViewport = useMemo(
    () => resolveBoardViewport(boardSize, boardFiles, boardRanks),
    [boardSize, boardFiles, boardRanks],
  );
  const frameSize = useMemo(() => {
    if (squareFrame === true) return 8;
    if (typeof squareFrame === "number" && squareFrame > 0) return squareFrame;
    return null;
  }, [squareFrame]);
  /** Drawn grid — square frame pads inactive files so the outer board is 1:1. */
  const fileCount = frameSize ?? playViewport.files;
  const rankCount = frameSize ?? playViewport.ranks;
  const viewport = playViewport;

  const files = useMemo(() => FILES.slice(0, fileCount), [fileCount]);
  const ranks = useMemo(
    () => Array.from({ length: rankCount }, (_, i) => rankCount - i),
    [rankCount],
  );
  const viewRanks = flipped ? [...ranks].reverse() : ranks;
  const viewFiles = flipped ? [...files].reverse() : files;

  const kingInCheck = useMemo(() => {
    if (ignoreCheck || setup) return null;
    try {
      if (game.inCheck()) {
        for (const row of game.board()) {
          for (const cell of row) {
            if (cell && cell.type === "k" && cell.color === turn) return cell.square;
          }
        }
      }
      const opponent = turn === "w" ? "b" : "w";
      for (const row of game.board()) {
        for (const cell of row) {
          if (cell && cell.type === "k" && cell.color === opponent) {
            if (game.isAttacked(cell.square, turn)) return cell.square;
          }
        }
      }
    } catch {
      return null;
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, turn, ignoreCheck, setup]);

  useEffect(() => {
    setSelected(null);
    setDrag(null);
    setHoverSquare(null);
  }, [fen]);

  useEffect(() => {
    if (!disabled || allowPremove) return;
    setSelected(null);
    setDrag(null);
    setHoverSquare(null);
  }, [disabled, allowPremove]);

  /**
   * On a teaching board only part of the position is drawn, so moves that
   * leave the visible region are hidden — otherwise a piece could slide off
   * the board and disappear.
   */
  const inRegion = useCallback(
    (sq: string) => inBoardRegion(sq, viewport),
    [viewport],
  );

  const legalTargets = useMemo(() => {
    const map = new Map<Square, boolean>();
    if (setup) return map;
    const origins = new Set<Square>();
    const picked = drag?.from ?? selected;
    if (picked) origins.add(picked);
    for (const sq of previewFrom ?? []) origins.add(sq);
    let moveGame = game;
    if (premoving && playerColor !== "both") {
      try {
        moveGame = new Chess(fenWithTurn(fen, playerColor));
      } catch {
        moveGame = game;
      }
    }
    for (const origin of origins) {
      let moves: Array<{ to: Square; captured?: string | boolean }> = [];
      try {
        if (ignoreCheck && !premoving) {
          moves = listIgnoreCheckMoves(game, { square: origin });
        } else {
          moves = moveGame.moves({ square: origin, verbose: true }) as Move[];
        }
      } catch {
        moves = [];
      }
      for (const m of moves) {
        if (!inRegion(m.to)) continue;
        map.set(m.to, Boolean(map.get(m.to) || m.captured));
      }
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, selected, drag?.from, previewFrom, inRegion, setup, ignoreCheck, premoving, playerColor]);

  const canMovePiece = useCallback(
    (sq: Square) => {
      if (!inRegion(sq)) return false;
      const piece = game.get(sq);
      if (!piece) return false;
      if (setup) return true;
      if (disabled && !premoving) return false;
      if (!ignoreCheck && !premoving) {
        try {
          if (game.isCheckmate() || game.isStalemate()) return false;
        } catch {
          return false;
        }
      }
      if (piece.type === "k" && ignoreCheck) return false;
      if (playerColor === "both") return piece.color === turn;
      if (pawnOnly && piece.type !== "p") return false;
      if (premoving) return piece.color === playerColor;
      return piece.color === playerColor && piece.color === turn;
    },
    [game, playerColor, turn, setup, pawnOnly, ignoreCheck, inRegion, disabled, premoving],
  );

  const applyBrush = useCallback(
    (sq: Square) => {
      if (!onPlace || !brush) return;
      if (brush === "erase") {
        if (game.get(sq)) onPlace(sq, null);
        return;
      }
      const existing = game.get(sq);
      if (existing && existing.type === brush.type && existing.color === brush.color) {
        onPlace(sq, null);
        return;
      }
      onPlace(sq, brush);
    },
    [brush, game, onPlace],
  );

  const attemptMove = useCallback(
    (from: Square, to: Square) => {
      if (setup) {
        onRelocate?.(from, to);
        return true;
      }
      if (premoving) {
        let color: Color | null = null;
        try {
          const clone = new Chess(fenWithTurn(fen, playerColor as "w" | "b"));
          color = promotionColor(clone, from, to);
        } catch {
          color = null;
        }
        if (color) {
          setPendingPromo({ from, to, color });
          setPromoArmed(false);
          return true;
        }
        onSetPremove?.({ from, to });
        return true;
      }
      let color = promotionColor(game, from, to);
      if (!color && ignoreCheck) {
        const promo = listIgnoreCheckMoves(game, { square: from }).find(
          (m) => m.to === to && m.promotion,
        );
        if (promo) color = promo.color;
      }
      if (color) {
        setPendingPromo({ from, to, color });
        setPromoArmed(false);
        return true;
      }
      return onMove?.({ from, to }) ?? false;
    },
    [game, onMove, setup, onRelocate, ignoreCheck, premoving, fen, playerColor, onSetPremove],
  );

  const choosePromotion = useCallback(
    (promotion: (typeof PROMOTION_PIECES)[number]) => {
      if (!pendingPromo) return;
      const { from, to } = pendingPromo;
      if (premoving) {
        onSetPremove?.({ from, to, promotion });
        setPendingPromo(null);
        setPromoArmed(false);
        setSelected(null);
        return;
      }
      const ok = onMove?.({ from, to, promotion }) ?? false;
      if (ok) {
        setPendingPromo(null);
        setPromoArmed(false);
        setSelected(null);
      }
    },
    [onMove, pendingPromo, premoving, onSetPremove],
  );

  const cancelPromotion = useCallback(() => {
    setPendingPromo(null);
    setPromoArmed(false);
    setSelected(null);
  }, []);

  useEffect(() => {
    setPendingPromo(null);
    setPromoArmed(false);
  }, [fen, positionKey]);

  useEffect(() => {
    if (!disabled || allowPremove) return;
    setPendingPromo(null);
    setPromoArmed(false);
  }, [disabled, allowPremove]);

  useEffect(() => {
    if (!pendingPromo) {
      setPromoArmed(false);
      return;
    }
    const arm = () => setPromoArmed(true);
    window.addEventListener("pointerup", arm, { once: true });
    const fallback = window.setTimeout(arm, 0);
    return () => {
      window.removeEventListener("pointerup", arm);
      window.clearTimeout(fallback);
    };
  }, [pendingPromo]);

  const clearAnnotations = useCallback(() => {
    setArrows([]);
    setMarks([]);
  }, []);

  // ---- pointer helpers -----------------------------------------------------

  const squareFromPoint = useCallback(
    (clientX: number, clientY: number): Square | null => {
      const rect = boardRef.current?.getBoundingClientRect();
      if (!rect) return null;
      const col = Math.floor(((clientX - rect.left) / rect.width) * fileCount);
      const row = Math.floor(((clientY - rect.top) / rect.height) * rankCount);
      if (col < 0 || row < 0 || col >= fileCount || row >= rankCount) return null;
      return `${viewFiles[col]}${viewRanks[row]}` as Square;
    },
    [fileCount, rankCount, viewFiles, viewRanks],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent, sq: Square) => {
      unlockAudio();
      if (e.button === 2) {
        rightDragFrom.current = sq;
        return;
      }
      if (e.button !== 0) return;
      clearAnnotations();

      if (setup && brush) {
        applyBrush(sq);
        return;
      }

      if (setup && selected && selected !== sq) {
        if (attemptMove(selected, sq)) setSelected(null);
        return;
      }

      if (pendingPromo) {
        cancelPromotion();
        return;
      }

      if (!setup && selected && legalTargets.has(sq)) {
        if (attemptMove(selected, sq)) {
          setSelected(null);
          return;
        }
      }

      if (!interactive || !canMovePiece(sq)) {
        setSelected(null);
        if (premoving && onClearPremove) onClearPremove();
        return;
      }

      const piece = game.get(sq)!;
      setSelected(sq);
      setDrag({ from: sq, pointerId: e.pointerId, piece });
      dragGhostRef.current = { ...dragGhostRef.current, x: e.clientX, y: e.clientY };
      try {
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      } catch {
        // Best-effort pointer capture
      }
    },
    [
      selected,
      legalTargets,
      attemptMove,
      interactive,
      canMovePiece,
      game,
      clearAnnotations,
      setup,
      brush,
      applyBrush,
      pendingPromo,
      cancelPromotion,
      premoving,
      onClearPremove,
    ],
  );

  useEffect(() => {
    if (!drag) return;

    // Latest pointer position; rendered by one rAF tick instead of a React
    // render per pointermove (pointer events fire far faster than 60fps).
    let pointer = { x: dragGhostRef.current.x, y: dragGhostRef.current.y };
    let raf = 0;
    let lastHover: Square | null = null;

    const paint = () => {
      raf = 0;
      const ghost = dragGhostRef.current;
      if (ghost.el) {
        ghost.el.style.left = `${pointer.x}px`;
        ghost.el.style.top = `${pointer.y}px`;
      }
      const sq = squareFromPoint(pointer.x, pointer.y);
      if (sq !== lastHover) {
        lastHover = sq;
        setHoverSquare(sq);
      }
    };

    const onMoveEvent = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      pointer = { x: e.clientX, y: e.clientY };
      if (!raf) raf = requestAnimationFrame(paint);
    };

    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      // Release capture explicitly; a retained capture would send the next
      // click back to the square the drag started from.
      try {
        const origin = boardRef.current?.querySelector<HTMLElement>(
          `[data-square="${drag.from}"]`,
        );
        if (origin?.hasPointerCapture?.(e.pointerId)) {
          origin.releasePointerCapture(e.pointerId);
        }
        (e.target as HTMLElement)?.releasePointerCapture?.(e.pointerId);
      } catch {
        // Best-effort capture release
      }
      if (raf) cancelAnimationFrame(raf);
      dragGhostRef.current = { ...dragGhostRef.current, el: null };
      const target = squareFromPoint(e.clientX, e.clientY);
      setDrag(null);
      setHoverSquare(null);
      if (setup) {
        if (!target) {
          onPlace?.(drag.from, null);
          setSelected(null);
        } else if (target !== drag.from) {
          if (attemptMove(drag.from, target)) setSelected(null);
        }
        return;
      }
      if (target && target !== drag.from && legalTargets.has(target)) {
        if (attemptMove(drag.from, target)) setSelected(null);
      }
    };

    window.addEventListener("pointermove", onMoveEvent);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMoveEvent);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [drag, squareFromPoint, legalTargets, attemptMove, setup, onPlace]);

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      const to = squareFromPoint(e.clientX, e.clientY);
      if (setup) {
        if (to) onPlace?.(to, null);
        rightDragFrom.current = null;
        return;
      }
      const from = rightDragFrom.current;
      rightDragFrom.current = null;
      if (!to) return;
      if (!from || from === to) {
        onClearPremove?.();
        setMarks((m) => (m.includes(to) ? m.filter((s) => s !== to) : [...m, to]));
      } else {
        setArrows((a) =>
          a.some((x) => x.from === from && x.to === to)
            ? a.filter((x) => !(x.from === from && x.to === to))
            : [...a, { from, to }],
        );
      }
    },
    [squareFromPoint, setup, onPlace, onClearPremove],
  );

  // ---- keyboard ------------------------------------------------------------

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, sq: Square) => {
      const { file, rank } = squareToCoords(sq);
      const step = (df: number, dr: number) => {
        const nf = Math.min(fileCount - 1, Math.max(0, file + (flipped ? -df : df)));
        const nr = Math.min(rankCount - 1, Math.max(0, rank + (flipped ? -dr : dr)));
        const next = `${FILES[nf]}${nr + 1}` as Square;
        setFocusSquare(next);
        boardRef.current
          ?.querySelector<HTMLElement>(`[data-square="${next}"]`)
          ?.focus();
        e.preventDefault();
      };

      switch (e.key) {
        case "ArrowRight":
          return step(1, 0);
        case "ArrowLeft":
          return step(-1, 0);
        case "ArrowUp":
          return step(0, 1);
        case "ArrowDown":
          return step(0, -1);
        case "Enter":
        case " ": {
          e.preventDefault();
          if (setup && brush) {
            applyBrush(sq);
            return;
          }
          if (setup && selected && selected !== sq) {
            if (attemptMove(selected, sq)) setSelected(null);
            return;
          }
          if (selected && legalTargets.has(sq)) {
            if (attemptMove(selected, sq)) setSelected(null);
          } else if (canMovePiece(sq) && interactive) {
            setSelected(sq);
          } else {
            setSelected(null);
          }
          return;
        }
        case "Escape":
          setSelected(null);
          cancelPromotion();
          clearAnnotations();
          onClearPremove?.();
          return;
      }
    },
    [
      fileCount,
      rankCount,
      flipped,
      selected,
      legalTargets,
      attemptMove,
      canMovePiece,
      interactive,
      clearAnnotations,
      setup,
      brush,
      applyBrush,
      pendingPromo,
      cancelPromotion,
      onClearPremove,
    ],
  );

  const [boardWidthPx, setBoardWidthPx] = useState(0);

  useEffect(() => {
    const el = boardRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setBoardWidthPx(w);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fileCount, rankCount, fen]);

  // ---- geometry ------------------------------------------------------------
  // Size squares from board *width* only (cqw / measured px). Never use
  // height% — that turns cells into rectangles when a parent forces 1:1.
  const cellPx = boardWidthPx > 0 ? boardWidthPx / fileCount : 0;
  /** Style cache so a render reuses the same objects for all 64 squares. */
  const cellBoxCache = useRef<{ px: number; boxes: Map<string, CSSProperties> }>({
    px: 0,
    boxes: new Map(),
  });
  if (cellBoxCache.current.px !== cellPx) {
    cellBoxCache.current = { px: cellPx, boxes: new Map() };
  }
  const cellBox = useCallback(
    (col: number, row: number): CSSProperties => {
      if (cellPx > 0) {
        const key = `${col},${row}`;
        let box = cellBoxCache.current.boxes.get(key);
        if (!box) {
          box = {
            left: cellPx * col,
            top: cellPx * row,
            width: cellPx,
            height: cellPx,
          };
          cellBoxCache.current.boxes.set(key, box);
        }
        return box;
      }
      return {
        left: `calc(${col} * 100cqw / ${fileCount})`,
        top: `calc(${row} * 100cqw / ${fileCount})`,
        width: `calc(100cqw / ${fileCount})`,
        height: `calc(100cqw / ${fileCount})`,
      };
    },
    [cellPx, fileCount],
  );
  const viewIndex = useCallback(
    (sq: Square) => {
      const { file, rank } = squareToCoords(sq);
      const col = flipped ? fileCount - 1 - file : file;
      const row = flipped ? rank : rankCount - 1 - rank;
      return { col, row };
    },
    [flipped, fileCount, rankCount],
  );

  const highlightSet = useMemo(
    () => new Set([...(highlights ?? []), ...(previewFrom ?? [])]),
    [highlights, previewFrom],
  );
  const markSet = useMemo(() => new Set(marks), [marks]);

  const pieces = useMemo(() => {
    const list: { square: Square; type: PieceSymbol; color: Color }[] = [];
    for (const row of game.board()) {
      for (const cellPiece of row) {
        if (!cellPiece) continue;
        if (pawnOnly && cellPiece.type === "k") continue;
        if (!inBoardRegion(cellPiece.square, playViewport)) continue;
        list.push({ square: cellPiece.square, type: cellPiece.type, color: cellPiece.color });
      }
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, playViewport, pawnOnly]);

  /** One board pass feeding both the square cells and the piece layer. */
  const pieceMap = useMemo(() => {
    const map = new Map<Square, { type: PieceSymbol; color: Color }>();
    for (const { square, type, color } of pieces) {
      map.set(square, { type, color });
    }
    return map;
  }, [pieces]);

  const lastMoveOnThisPosition = Boolean(
    lastMove && !game.get(lastMove.from) && game.get(lastMove.to),
  );

  const activeSquare = drag?.from ?? selected;
  const engineArrow = parseUciMove(bestMove);
  const showEngineArrow =
    Boolean(engineArrow) &&
    !(lastMove && engineArrow && lastMove.from === engineArrow.from && lastMove.to === engineArrow.to);

  return (
    <div
      className={cn("relative w-full max-w-full select-none touch-none", className)}
      style={boardAspectCssVars({ files: fileCount, ranks: rankCount })}
    >
      <BoardCoordShell show={showCoordinates} files={viewFiles} ranks={viewRanks}>
        <div
          className="abc-board-frame min-h-0 min-w-0 h-auto touch-none"
        >
        <div
          ref={boardRef}
          onContextMenu={handleContextMenu}
          data-board-theme={theme}
          className="abc-board relative touch-none"
          style={{
            ...boardAspectCssVars({ files: fileCount, ranks: rankCount }),
            width: "100%",
            height: "auto",
            aspectRatio: `${fileCount} / ${rankCount}`,
            containerType: "inline-size",
          }}
          suppressHydrationWarning
          role="grid"
          aria-label="Chess board"
        >
          {/* Squares */}
          {viewRanks.map((rank, row) => (
            <div key={rank} role="row" className="contents">
              {viewFiles.map((file, col) => {
                const sq = `${file}${rank}` as Square;
                const active = inBoardRegion(sq, playViewport);
                const isLight = (row + col) % 2 === 0;
                const isTarget = active && legalTargets.has(sq);
                const isCapture = active && legalTargets.get(sq) === true;
                const isLast =
                  active && (lastMove?.from === sq || lastMove?.to === sq);
                const pieceRaw = active ? pieceMap.get(sq) ?? null : null;
                const piece = pawnOnly && pieceRaw?.type === "k" ? null : pieceRaw;

                return (
                  <div
                    key={sq}
                    role="gridcell"
                    data-square={sq}
                    data-active={active ? "true" : "false"}
                    tabIndex={
                      active &&
                      (focusSquare === sq ||
                        (!focusSquare && sq === (viewFiles[0] + viewRanks[0])))
                        ? 0
                        : -1
                    }
                    aria-label={`${sq}${piece ? `, ${piece.color === "w" ? "white" : "black"} ${piece.type}` : ", empty"}${active ? "" : ", out of play"}`}
                    aria-selected={active && activeSquare === sq}
                    aria-disabled={!active || (!interactive)}
                    onPointerDown={active ? (e) => handlePointerDown(e, sq) : undefined}
                    onKeyDown={active ? (e) => handleKeyDown(e, sq) : undefined}
                    onFocus={active ? () => setFocusSquare(sq) : undefined}
                    className={cn(
                      "absolute touch-none",
                      active && interactive && "cursor-pointer",
                      !active && "pointer-events-none",
                      isLight ? "bg-[var(--abc-board-light)]" : "bg-[var(--abc-board-dark)]",
                    )}
                    style={cellBox(col, row)}
                  >
                    {!active ? (
                      <span className="absolute inset-0 bg-ink/18" />
                    ) : null}
                    {isLast ? (
                      <span className="absolute inset-0 bg-[var(--abc-board-last)]" />
                    ) : null}
                    {active && premove && (premove.from === sq || premove.to === sq) ? (
                      <span className="absolute inset-0 bg-[rgb(128_147_228_/_0.55)]" />
                    ) : null}
                    {active && activeSquare === sq ? (
                      <span className="absolute inset-0 bg-ink/20" />
                    ) : null}
                    {active && hoverSquare === sq && drag ? (
                      <span className="absolute inset-0 border-[3px] border-ink/70" />
                    ) : null}
                    {active && highlightSet.has(sq) ? (
                      <span className="absolute inset-0 bg-info/25" />
                    ) : null}
                    {active && markSet.has(sq) ? (
                      <span className="absolute inset-[6%] rounded-full border-[3px] border-success/80" />
                    ) : null}
                    {active && kingInCheck === sq && !setup ? (
                      <span
                        className="absolute inset-0"
                        style={{
                          background:
                            "radial-gradient(circle, rgba(239,68,68,0.85) 0%, rgba(239,68,68,0) 72%)",
                        }}
                      />
                    ) : null}

                    {isTarget && !isCapture ? (
                      <span className="absolute left-1/2 top-1/2 h-[28%] w-[28%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink/35" />
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))}

          {/* Pieces sit above the squares so they can animate between them. */}
          {pieces.map(({ square, type, color }) => {
            const { col, row } = viewIndex(square);
            const isDragging = drag?.from === square;
            const animateFrom =
              lastMoveOnThisPosition && lastMove?.to === square && !isDragging
                ? viewIndex(lastMove.from)
                : null;

            return (
              <div
                key={`${positionKey}:${square}-${type}-${color}`}
                className={cn(
                  "pointer-events-none absolute p-[0.5%]",
                  isDragging && "opacity-30",
                  animateFrom && "animate-[piece-slide_140ms_cubic-bezier(0.2,0.9,0.3,1)]",
                )}
                style={
                  {
                    ...cellBox(col, row),
                    ...(animateFrom
                      ? {
                          "--from-x": `${(animateFrom.col - col) * 100}%`,
                          "--from-y": `${(animateFrom.row - row) * 100}%`,
                        }
                      : {}),
                  } as CSSProperties
                }
              >
                <ChessPiece type={type} color={color} className="h-full w-full drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)]" />
              </div>
            );
          })}

          {Array.from(legalTargets.entries())
            .filter(([, capture]) => capture)
            .map(([sq]) => {
              const { col, row } = viewIndex(sq);
              return (
                <div
                  key={`capture-${sq}`}
                  className="pointer-events-none absolute z-[2]"
                  style={cellBox(col, row)}
                >
                  <span className="absolute inset-[7%] rounded-full border-[5px] border-ink/45 sm:border-[6px]" />
                </div>
              );
            })}

          {showEngineArrow && engineArrow ? (
            <BestMoveArrow
              from={engineArrow.from}
              to={engineArrow.to}
              orientation={flipped ? "black" : "white"}
              size={fileCount}
            />
          ) : null}

          {/* Annotation arrows */}
          {arrows.length > 0 ? (
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox={`0 0 ${fileCount * 10} ${rankCount * 10}`}
              aria-hidden
            >
              <defs>
                <marker
                  id="arrowhead"
                  markerWidth="3"
                  markerHeight="3"
                  refX="1.6"
                  refY="1.5"
                  orient="auto"
                >
                  <path d="M0,0 L3,1.5 L0,3 z" fill="#15803d" />
                </marker>
              </defs>
              {arrows.map(({ from, to }, i) => {
                const a = viewIndex(from);
                const b = viewIndex(to);
                return (
                  <line
                    key={i}
                    x1={a.col * 10 + 5}
                    y1={a.row * 10 + 5}
                    x2={b.col * 10 + 5}
                    y2={b.row * 10 + 5}
                    stroke="#15803d"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    opacity="0.75"
                    markerEnd="url(#arrowhead)"
                  />
                );
              })}
            </svg>
          ) : null}
        </div>
        </div>
      </BoardCoordShell>

      {pendingPromo && portalRoot
        ? createPortal(
            <div
              className={cn(
                "fixed inset-0 z-[80] flex items-center justify-center bg-ink/40 p-3",
                promoArmed ? "pointer-events-auto" : "pointer-events-none",
              )}
              onPointerDown={(event) => {
                event.preventDefault();
                event.stopPropagation();
                if (promoArmed) cancelPromotion();
              }}
            >
              <div
                role="dialog"
                aria-label="Choose a promotion piece"
                aria-modal="true"
                className="grid grid-cols-4 gap-1 rounded-card border border-ink/15 bg-surface p-2 shadow-hard"
                onPointerDown={(event) => event.stopPropagation()}
              >
                {PROMOTION_PIECES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    disabled={!promoArmed}
                    className="flex h-14 w-14 items-center justify-center rounded-control hover:bg-brand-tint sm:h-16 sm:w-16"
                    onClick={() => choosePromotion(type)}
                    aria-label={
                      type === "q"
                        ? "Queen"
                        : type === "r"
                          ? "Rook"
                          : type === "b"
                            ? "Bishop"
                            : "Knight"
                    }
                  >
                    <ChessPiece
                      type={type}
                      color={pendingPromo.color}
                      className="h-10 w-10 sm:h-12 sm:w-12"
                    />
                  </button>
                ))}
              </div>
            </div>,
            portalRoot,
          )
        : null}

      {/* The piece under the cursor while dragging. Moved outside React on rAF. */}
      {drag ? (
        <div
          ref={(el) => {
            if (dragGhostRef.current.el !== el) {
              dragGhostRef.current.el = el;
              if (el) {
                el.style.left = `${dragGhostRef.current.x}px`;
                el.style.top = `${dragGhostRef.current.y}px`;
              }
            }
          }}
          className="pointer-events-none fixed z-50"
          style={{
            left: dragGhostRef.current.x,
            top: dragGhostRef.current.y,
            width: cellPx || (boardRef.current?.clientWidth ?? 0) / fileCount,
            height: cellPx || (boardRef.current?.clientWidth ?? 0) / fileCount,
            transform: "translate(-50%, -50%) scale(1.1)",
          }}
        >
          <ChessPiece type={drag.piece.type} color={drag.piece.color} className="h-full w-full" />
        </div>
      ) : null}
    </div>
  );
}

/**
 * Memoized so parent re-renders that do not touch the board (clock ticks,
 * sidebar state) do not redraw 64 squares and every piece.
 */
const Board = memo(BoardImpl);
export default Board;
