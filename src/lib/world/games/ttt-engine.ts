import { createMatchId } from "@/lib/world/games/multiplayer-sync";

export type TttMark = "X" | "O";
export type TttCell = TttMark | null;
export type TttMode = "classic" | "infinity";

export interface TttState {
  matchId: string;
  mode: TttMode;
  board: TttCell[];
  xQueue: number[];
  oQueue: number[];
  turn: TttMark;
  winner: TttMark | "draw" | null;
  winLine: readonly number[] | null;
  xScore: number;
  oScore: number;
  draws: number;
  playerXId: string;
  playerXName: string;
  playerOId: string | null;
  playerOName: string;
  vsBot: boolean;
  seq: number;
}

const WIN_LINES: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function evaluateTttBoard(
  board: readonly TttCell[],
): { winner: TttMark | "draw" | null; winLine: readonly number[] | null } {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    const mark = board[a];
    if (mark && mark === board[b] && mark === board[c]) {
      return { winner: mark, winLine: line };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: "draw", winLine: null };
  }
  return { winner: null, winLine: null };
}

export function createTttState(options: {
  playerXId: string;
  playerXName: string;
  vsBot?: boolean;
  mode?: TttMode;
}): TttState {
  const vsBot = options.vsBot ?? true;
  return {
    matchId: createMatchId("ttt"),
    mode: options.mode ?? "classic",
    board: Array.from({ length: 9 }, () => null),
    xQueue: [],
    oQueue: [],
    turn: "X",
    winner: null,
    winLine: null,
    xScore: 0,
    oScore: 0,
    draws: 0,
    playerXId: options.playerXId,
    playerXName: options.playerXName,
    playerOId: vsBot ? "bot-ttt" : null,
    playerOName: vsBot ? "Studio Bot" : "Waiting for opponent...",
    vsBot,
    seq: 0,
  };
}

export function applyTttMove(
  state: TttState,
  cellIdx: number,
  mark: TttMark,
): TttState {
  if (state.winner !== null || state.turn !== mark) return state;
  if (cellIdx < 0 || cellIdx > 8 || state.board[cellIdx] !== null) return state;

  const nextBoard = [...state.board];
  const xQueue = [...state.xQueue];
  const oQueue = [...state.oQueue];
  const queue = mark === "X" ? xQueue : oQueue;

  if (state.mode === "infinity" && queue.length >= 3) {
    const oldest = queue.shift();
    if (oldest !== undefined) nextBoard[oldest] = null;
  }
  nextBoard[cellIdx] = mark;
  queue.push(cellIdx);

  const { winner, winLine } = evaluateTttBoard(nextBoard);
  return {
    ...state,
    board: nextBoard,
    xQueue,
    oQueue,
    turn: mark === "X" ? "O" : "X",
    winner,
    winLine,
    xScore: state.xScore + (winner === "X" ? 1 : 0),
    oScore: state.oScore + (winner === "O" ? 1 : 0),
    draws: state.draws + (winner === "draw" ? 1 : 0),
    seq: state.seq + 1,
  };
}

export function resetTttRound(state: TttState, nextMode?: TttMode): TttState {
  return {
    ...state,
    mode: nextMode ?? state.mode,
    board: Array.from({ length: 9 }, () => null),
    xQueue: [],
    oQueue: [],
    turn: "X",
    winner: null,
    winLine: null,
    seq: state.seq + 1,
  };
}

export function chooseBotTttMove(state: TttState, opts?: { easy?: boolean }): number {
  const open: number[] = [];
  for (let i = 0; i < 9; i += 1) {
    if (state.board[i] === null) open.push(i);
  }
  if (open.length === 0) return -1;

  if (opts?.easy) {
    // Super-easy practice bot: picks a friendly non-winning edge/corner tile at the learner's pace
    const nonWinning = open.filter((idx) => applyTttMove(state, idx, "O").winner !== "O");
    const pool = nonWinning.length > 0 ? nonWinning : open;
    const edges = pool.filter((c) => c === 1 || c === 3 || c === 5 || c === 7);
    const pickPool = edges.length > 0 ? edges : pool;
    return pickPool[Math.floor(Math.random() * pickPool.length)]!;
  }

  // 1. Take immediate winning move for O
  for (const idx of open) {
    const sim = applyTttMove(state, idx, "O");
    if (sim.winner === "O") return idx;
  }
  // 2. Block immediate winning move for X
  for (const idx of open) {
    const copy: TttState = { ...state, turn: "X" };
    const sim = applyTttMove(copy, idx, "X");
    if (sim.winner === "X") return idx;
  }
  // 3. Center, then corners, then edges
  if (state.board[4] === null) return 4;
  const corners = [0, 2, 6, 8].filter((c) => state.board[c] === null);
  if (corners.length > 0) {
    return corners[Math.floor(Math.random() * corners.length)]!;
  }
  return open[0]!;
}
