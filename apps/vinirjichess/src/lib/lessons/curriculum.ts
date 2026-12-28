/**
 * The beginner curriculum.
 *
 * Lessons are plain data so they can be authored without touching the runner.
 * Early lessons use cut-down 4x4 and 6x6 boards: a full board is visually
 * overwhelming when you are still learning how one piece moves.
 */

export type BoardSize = 4 | 6 | 8;

export type LessonStep =
  | {
      kind: "explain";
      text: string;
      fen?: string;
      highlights?: string[];
    }
  | {
      kind: "move";
      text: string;
      fen: string;
      /** Accepted answers, as SAN ("Nf3") or plain coordinates ("g1f3"). */
      answers: string[];
      hint?: string;
      /** Black's scripted reply, so the position moves on sensibly. */
      reply?: string;
    }
  | {
      kind: "goal";
      text: string;
      fen: string;
      goal: "capture-all" | "checkmate";
      hint?: string;
      /** Optional cap; exceeding it restarts the position. */
      moveLimit?: number;
      /** Stockfish skill (0–20) for the defending side. Used on checkmate goals. */
      engineSkill?: number;
    };

export interface Lesson {
  id: string;
  title: string;
  summary: string;
  boardSize: BoardSize;
  steps: LessonStep[];
}

export interface LessonModule {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
}

export const CURRICULUM: LessonModule[] = [
  {
    id: "pieces",
    title: "Meet the pieces",
    description: "How each piece moves, on a small board so nothing is crowded.",
    lessons: [
      {
        id: "rook",
        title: "The rook",
        summary: "Straight lines, any distance.",
        boardSize: 4,
        steps: [
          {
            kind: "explain",
            text: "The rook moves in straight lines: up, down, left or right. It can travel as far as it likes, but it cannot jump over anything.",
            fen: "8/8/8/8/3k4/8/8/R2K4 w - - 0 1",
            highlights: ["a2", "a3", "a4", "b1", "c1", "d1"],
          },
          {
            kind: "move",
            text: "Move the rook to the top of the board.",
            fen: "8/8/8/8/3k4/8/8/R2K4 w - - 0 1",
            answers: ["Ra4", "a1a4"],
            hint: "Slide it straight up the a-file.",
          },
          {
            kind: "move",
            text: "Now capture the black pawn.",
            fen: "8/8/8/8/p2k4/8/8/R2K4 w - - 0 1",
            answers: ["Rxa4", "a1a4"],
            hint: "The rook can slide up and take it.",
          },
          {
            kind: "goal",
            text: "Capture every black pawn. Take your time — there is no clock.",
            fen: "8/8/8/8/1pkp4/2p5/8/R2K4 w - - 0 1",
            goal: "capture-all",
            hint: "Line up on a file or rank, then slide in.",
          },
        ],
      },
      {
        id: "bishop",
        title: "The bishop",
        summary: "Diagonals only, and it never changes colour.",
        boardSize: 4,
        steps: [
          {
            kind: "explain",
            text: "The bishop moves diagonally. Notice it always stays on squares of the same colour — a bishop that starts on a light square can never reach a dark one.",
            fen: "8/8/8/8/3k4/8/8/B2K4 w - - 0 1",
            highlights: ["b2", "c3", "d4"],
          },
          {
            kind: "move",
            text: "Move the bishop diagonally to the far corner of this small board.",
            fen: "8/8/8/8/3k4/8/8/B2K4 w - - 0 1",
            answers: ["Bd4", "a1d4"],
            hint: "Follow the dark diagonal all the way up.",
          },
          {
            kind: "goal",
            text: "Capture both pawns with the bishop.",
            fen: "8/8/8/8/2pk4/8/8/B2K4 w - - 0 1",
            goal: "capture-all",
            hint: "Both pawns sit on the same diagonal as the bishop.",
          },
        ],
      },
      {
        id: "queen",
        title: "The queen",
        summary: "Rook and bishop combined — the strongest piece.",
        boardSize: 6,
        steps: [
          {
            kind: "explain",
            text: "The queen moves like a rook and a bishop together: straight lines and diagonals, any distance. She is the most valuable piece, so keep her safe.",
            fen: "8/8/5k2/8/8/8/8/Q4K2 w - - 0 1",
          },
          {
            kind: "move",
            text: "Move the queen diagonally to f6.",
            fen: "8/8/5k2/8/8/8/8/Q4K2 w - - 0 1",
            answers: ["Qf6", "a1f6"],
            hint: "Follow the long diagonal from a1.",
          },
          {
            kind: "goal",
            text: "Capture all three pawns with the queen.",
            fen: "8/8/2p1kp2/3p4/8/1p6/8/Q4K2 w - - 0 1",
            goal: "capture-all",
            hint: "The queen can switch between straight lines and diagonals.",
          },
        ],
      },
      {
        id: "knight",
        title: "The knight",
        summary: "An L-shape, and the only piece that jumps.",
        boardSize: 6,
        steps: [
          {
            kind: "explain",
            text: "The knight moves in an L: two squares one way, then one square across. It is the only piece that can jump over others, which makes it tricky to defend against.",
            fen: "8/8/5k2/8/8/8/8/N4K2 w - - 0 1",
            highlights: ["b3", "c2"],
          },
          {
            kind: "move",
            text: "Move the knight to c2.",
            fen: "8/8/5k2/8/8/8/8/N4K2 w - - 0 1",
            answers: ["Nc2", "a1c2"],
            hint: "One square up, two across.",
          },
          {
            kind: "move",
            text: "Jump over your own pawns and capture the black knight.",
            fen: "8/8/5k2/8/8/1n6/PP6/N4K2 w - - 0 1",
            answers: ["Nxb3", "a1b3"],
            hint: "Your knight can leap straight over your own pawns.",
          },
        ],
      },
      {
        id: "pawn",
        title: "The pawn",
        summary: "Forward to move, diagonally to capture.",
        boardSize: 6,
        steps: [
          {
            kind: "explain",
            text: "Pawns move forward one square, but capture diagonally. On their first move they may go two squares. They can never move backwards.",
            fen: "8/8/5k2/8/8/8/4P3/5K2 w - - 0 1",
          },
          {
            kind: "move",
            text: "Push the pawn two squares forward.",
            fen: "8/8/5k2/8/8/8/4P3/5K2 w - - 0 1",
            answers: ["e4", "e2e4"],
            hint: "A pawn's first move can be a double step.",
          },
          {
            kind: "move",
            text: "Capture the black pawn. Remember: pawns take diagonally.",
            fen: "8/8/5k2/8/8/3p4/4P3/5K2 w - - 0 1",
            answers: ["exd3", "e2d3"],
            hint: "A pawn attacks the two squares diagonally in front of it.",
          },
        ],
      },
    ],
  },
  {
    id: "special",
    title: "Special moves",
    description: "The three rules that surprise every beginner.",
    lessons: [
      {
        id: "castling",
        title: "Castling",
        summary: "Tuck the king away and bring the rook out.",
        boardSize: 8,
        steps: [
          {
            kind: "explain",
            text: "Castling moves your king two squares towards a rook, and the rook hops to the other side. You may only castle if neither piece has moved, the squares between them are empty, and your king is not in check.",
            fen: "rnbqkbnr/pppppppp/8/8/8/5NP1/PPPPPPBP/RNBQK2R w KQkq - 0 1",
          },
          {
            kind: "move",
            text: "Castle on the kingside.",
            fen: "rnbqkbnr/pppppppp/8/8/8/5NP1/PPPPPPBP/RNBQK2R w KQkq - 0 1",
            answers: ["O-O", "e1g1"],
            hint: "Move the king two squares to the right.",
          },
        ],
      },
      {
        id: "promotion",
        title: "Promotion",
        summary: "A pawn that crosses the board becomes a queen.",
        boardSize: 8,
        steps: [
          {
            kind: "explain",
            text: "When a pawn reaches the far side of the board it must become a queen, rook, bishop or knight. Almost always, choose the queen.",
            fen: "4k3/P7/8/8/8/8/8/4K3 w - - 0 1",
          },
          {
            kind: "move",
            text: "Promote the pawn to a queen.",
            fen: "4k3/P7/8/8/8/8/8/4K3 w - - 0 1",
            answers: ["a8=Q", "a7a8"],
            hint: "Push the pawn to the last rank.",
          },
        ],
      },
      {
        id: "en-passant",
        title: "En passant",
        summary: "Capturing a pawn that tried to slip past.",
        boardSize: 8,
        steps: [
          {
            kind: "explain",
            text: "If a pawn makes its two-square jump and lands right beside your pawn, you may capture it as if it had only moved one square. You must do it immediately — the chance disappears after one move.",
            fen: "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2",
          },
          {
            kind: "move",
            text: "Black has just played d7-d5. Capture that pawn en passant.",
            fen: "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2",
            answers: ["exd6", "e5d6"],
            hint: "Move your e5 pawn diagonally to d6.",
          },
        ],
      },
    ],
  },
  {
    id: "checkmate",
    title: "Checkmate exercises",
    description: "Basic mating techniques against a lone king — queen, rook, two rooks, and two bishops.",
    // "back-rank" (Back rank mate) is temporarily removed at the client's
    // request (Sep 2026). Its generator stays in generateLesson.ts for restore.
    lessons: [
      {
        id: "queen-mate-4",
        title: "Single queen mate — 4×4",
        summary: "King and queen vs king, on the 4×4 board.",
        boardSize: 4,
        steps: [
          {
            kind: "explain",
            text: "Checkmate means the king is attacked and has nowhere safe to go. On this tiny board the edge is close, so the queen can quickly cut the king off.",
            fen: "8/8/8/8/kQ6/8/K7/8 w - - 0 1",
          },
          {
            kind: "goal",
            text: "Checkmate the black king. The computer will play the defending king.",
            fen: "8/8/8/8/kQ6/8/K7/8 w - - 0 1",
            goal: "checkmate",
            hint: "Keep the queen a knight's leap from the enemy king, then walk your king in.",
            engineSkill: 8,
          },
        ],
      },
      {
        id: "queen-mate",
        title: "Single queen mate — 6×6",
        summary: "Push the enemy king to the edge on the 6×6 board.",
        boardSize: 6,
        steps: [
          {
            kind: "explain",
            text: "With a queen and king against a lone king, shrink the box until the enemy king is on the edge, then bring your own king up to support mate.",
            fen: "8/8/8/4k3/8/8/4KQ2/8 w - - 0 1",
          },
          {
            kind: "goal",
            text: "Checkmate the black king. The computer plays the defending king (engine skill 8).",
            fen: "8/8/4k3/5Q2/8/8/4K3/8 w - - 0 1",
            goal: "checkmate",
            hint: "Walk your king up — the queen alone cannot mate a king that still has room.",
            engineSkill: 8,
          },
        ],
      },
      {
        id: "queen-mate-8",
        title: "Single queen mate — 8×8",
        summary: "The same idea on the full 8×8 board.",
        boardSize: 8,
        steps: [
          {
            kind: "explain",
            text: "On the full board the lone king has more room. Drive it to the edge with the queen, then use your king to take the last escape squares.",
            fen: "8/8/8/4k3/8/8/4KQ2/8 w - - 0 1",
          },
          {
            kind: "goal",
            text: "Checkmate the black king. The computer defends at engine skill 8.",
            fen: "8/8/8/4k3/8/8/4KQ2/8 w - - 0 1",
            goal: "checkmate",
            hint: "Box the king in, then step your king closer before the final blow.",
            engineSkill: 8,
          },
        ],
      },
      {
        id: "rook-mate-4",
        title: "Single rook mate — 4×4",
        summary: "King and rook vs king, on the 4×4 board.",
        boardSize: 4,
        steps: [
          {
            kind: "explain",
            text: "A rook checks along whole ranks and files. On this small board the edge is close, so the rook can quickly trap the king.",
            fen: "8/8/8/8/2k5/8/K7/1R6 w - - 0 1",
          },
          {
            kind: "goal",
            text: "Checkmate the black king. The computer plays the defending king.",
            fen: "8/8/8/8/2k5/8/K7/1R6 w - - 0 1",
            goal: "checkmate",
            hint: "Cut the king off along a rank or file, then step your king closer.",
            engineSkill: 8,
          },
        ],
      },
      {
        id: "rook-mate",
        title: "Single rook mate — 6×6",
        summary: "Push the enemy king to the edge on the 6×6 board.",
        boardSize: 6,
        steps: [
          {
            kind: "explain",
            text: "With a rook and king against a lone king, push the enemy king to the edge with the rook, then bring your king up to take the escape squares.",
            fen: "8/8/4k3/8/8/8/K4R2/8 w - - 0 1",
          },
          {
            kind: "goal",
            text: "Checkmate the black king. The computer plays the defending king.",
            fen: "8/8/4k3/8/8/8/K4R2/8 w - - 0 1",
            goal: "checkmate",
            hint: "Use the rook to shrink the king's box, then walk your king in.",
            engineSkill: 8,
          },
        ],
      },
      {
        id: "rook-mate-8",
        title: "Single rook mate — 8×8",
        summary: "The full-board rook mate against a lone king.",
        boardSize: 8,
        steps: [
          {
            kind: "explain",
            text: "On the full board the lone king has more room. Drive it to the edge with the rook, then use your king to take the last escape squares.",
            fen: "4k3/8/8/8/8/8/8/K6R w - - 0 1",
          },
          {
            kind: "goal",
            text: "Checkmate the black king. The computer defends at engine skill 8.",
            fen: "4k3/8/8/8/8/8/8/K6R w - - 0 1",
            goal: "checkmate",
            hint: "Box the king in, then step your king closer before the final blow.",
            engineSkill: 8,
          },
        ],
      },
      {
        id: "two-rook-mate-4",
        title: "Double rook mate — 4×4",
        summary: "Two rooks ladder the king to the edge, on 4×4.",
        boardSize: 4,
        steps: [
          {
            kind: "explain",
            text: "Two rooks can mate without your king's help: one cuts the king off while the other checks. On the small board the ladder is very short.",
            fen: "8/8/8/8/R1R5/K7/8/k7 w - - 0 1",
          },
          {
            kind: "goal",
            text: "Checkmate the black king using the two-rook ladder.",
            fen: "8/8/8/8/R1R5/K7/8/k7 w - - 0 1",
            goal: "checkmate",
            hint: "Move the rook that is not being attacked — ladder the king to the edge.",
            engineSkill: 8,
          },
        ],
      },
      {
        id: "two-rook-mate",
        title: "Double rook mate — 6×6",
        summary: "The two-rook ladder on the 6×6 board.",
        boardSize: 6,
        steps: [
          {
            kind: "explain",
            text: "Two rooks can mate alone: one holds the rank or file, the other steps in to check. March the enemy king to the edge like a ladder.",
            fen: "8/8/4k3/8/8/8/K4R2/R7 w - - 0 1",
          },
          {
            kind: "goal",
            text: "Checkmate the black king using the two-rook ladder.",
            fen: "8/8/4k3/8/8/8/K4R2/R7 w - - 0 1",
            goal: "checkmate",
            hint: "Alternate the rooks: cut, check, cut, check — never move an attacked rook.",
            engineSkill: 8,
          },
        ],
      },
      {
        id: "two-rook-mate-8",
        title: "Double rook mate — 8×8",
        summary: "The two-rook ladder on the full board.",
        boardSize: 8,
        steps: [
          {
            kind: "explain",
            text: "On the full board the two-rook ladder still works: one rook confines the king to a rank, the other drives it back rank by rank.",
            fen: "4k3/8/8/8/8/8/8/KR5R w - - 0 1",
          },
          {
            kind: "goal",
            text: "Checkmate the black king using the two-rook ladder.",
            fen: "4k3/8/8/8/8/8/8/KR5R w - - 0 1",
            goal: "checkmate",
            hint: "Ladder the king to the edge, one rank at a time.",
            engineSkill: 8,
          },
        ],
      },
      {
        id: "two-bishop-mate-4",
        title: "Two bishops mate — 4×4",
        summary: "King and two bishops vs king, on the 4×4 board.",
        boardSize: 4,
        steps: [
          {
            kind: "explain",
            text: "Two bishops cover both diagonal colours between them. On this small board a corner is never far, so the net closes quickly.",
            fen: "8/8/8/8/8/B7/B7/k1K5 w - - 0 1",
          },
          {
            kind: "goal",
            text: "Checkmate the black king with the two bishops.",
            fen: "8/8/8/8/8/B7/B7/k1K5 w - - 0 1",
            goal: "checkmate",
            hint: "Keep the bishops side by side on adjacent diagonals and push the king to a corner.",
            engineSkill: 8,
          },
        ],
      },
      {
        id: "two-bishop-mate",
        title: "Two bishops mate — 6×6",
        summary: "The two-bishop net on the 6×6 board.",
        boardSize: 6,
        steps: [
          {
            kind: "explain",
            text: "Two bishops mate by holding both diagonal colours, walking the enemy king into a corner, then sealing the last squares with your king.",
            fen: "8/8/8/8/K7/B7/B7/k7 w - - 0 1",
          },
          {
            kind: "goal",
            text: "Checkmate the black king with the two bishops.",
            fen: "8/8/8/8/K7/B7/B7/k7 w - - 0 1",
            goal: "checkmate",
            hint: "Bishops on adjacent diagonals, push to the corner, king seals the net.",
            engineSkill: 8,
          },
        ],
      },
      {
        id: "two-bishop-mate-8",
        title: "Two bishops mate — 8×8",
        summary: "The two-bishop mate on the full board.",
        boardSize: 8,
        steps: [
          {
            kind: "explain",
            text: "On the full board the two-bishop mate needs patience: hold both colours, herd the king to a corner, and bring your king up for the final cage.",
            fen: "4k3/8/8/8/8/8/8/2B1KB2 w - - 0 1",
          },
          {
            kind: "goal",
            text: "Checkmate the black king with the two bishops.",
            fen: "4k3/8/8/8/8/8/8/2B1KB2 w - - 0 1",
            goal: "checkmate",
            hint: "Herd the king to a corner with the two diagonals, then seal with your king.",
            engineSkill: 8,
          },
        ],
      },
    ],
  },
  {
    id: "tactics",
    title: "First tactics",
    description: "Winning material with a single idea.",
    lessons: [
      {
        id: "fork",
        title: "The fork",
        summary: "One piece, two targets.",
        boardSize: 8,
        steps: [
          {
            kind: "explain",
            text: "A fork attacks two pieces at once. Your opponent can only save one. Knights are the classic forking piece because their L-shape is hard to see.",
            fen: "2r1k3/8/8/8/4N3/8/8/4K3 w - - 0 1",
          },
          {
            kind: "move",
            text: "Fork the black king and rook with your knight.",
            fen: "2r1k3/8/8/8/4N3/8/8/4K3 w - - 0 1",
            answers: ["Nd6+", "e4d6"],
            hint: "Find one square that attacks both c8 and e8.",
          },
        ],
      },
      {
        id: "pin",
        title: "The pin",
        summary: "A piece that dare not move.",
        boardSize: 8,
        steps: [
          {
            kind: "explain",
            text: "A pin freezes a piece because moving it would expose something more valuable behind it. Pin first, then pile on more attackers.",
            fen: "4k3/8/8/8/8/4n3/8/R5K1 w - - 0 1",
          },
          {
            kind: "move",
            text: "Pin the black knight against its king.",
            fen: "4k3/8/8/8/8/4n3/8/R5K1 w - - 0 1",
            answers: ["Re1", "a1e1"],
            hint: "Slide your rook onto the same file as the knight and the king.",
          },
        ],
      },
    ],
  },
];

export const ALL_LESSONS: Lesson[] = CURRICULUM.flatMap((m) => m.lessons);

export function findLesson(lessonId: string) {
  for (const group of CURRICULUM) {
    const lesson = group.lessons.find((l) => l.id === lessonId);
    if (lesson) return { module: group, lesson };
  }
  return null;
}

export function nextLessonId(lessonId: string): string | null {
  const index = ALL_LESSONS.findIndex((l) => l.id === lessonId);
  if (index === -1 || index === ALL_LESSONS.length - 1) return null;
  return ALL_LESSONS[index + 1].id;
}
