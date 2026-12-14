"use client";

import { Bot, Infinity as InfinityIcon, RotateCcw, Trophy, Users, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  applyTttMove,
  chooseBotTttMove,
  createTttState,
  resetTttRound,
  type TttMark,
  type TttMode,
  type TttState,
} from "@/lib/world/games/ttt-engine";
import { playWorldChime } from "@/lib/world/sfx";
import { cn } from "@/lib/utils";

interface WorldTttModalProps {
  currentUserId: string;
  currentUserName: string;
  sendWorldEvent: (topic: string, data: Record<string, unknown>, allowSolo?: boolean) => void;
  subscribeWorldEvent: (
    topic: string,
    handler: (payload: Record<string, unknown>) => void,
  ) => () => void;
  onClose: () => void;
}

export function WorldTttModal({
  currentUserId,
  currentUserName,
  sendWorldEvent,
  subscribeWorldEvent,
  onClose,
}: WorldTttModalProps) {
  const [game, setGame] = useState<TttState>(() =>
    createTttState({
      playerXId: currentUserId,
      playerXName: currentUserName,
      vsBot: true,
      mode: "classic",
    }),
  );
  const gameRef = useRef(game);
  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  const broadcastState = useCallback(
    (next: TttState) => {
      setGame(next);
      if (!next.vsBot) {
        sendWorldEvent("playroom_ttt", { type: "state", state: next });
      }
    },
    [sendWorldEvent],
  );

  useEffect(() => {
    return subscribeWorldEvent("playroom_ttt", (msg) => {
      const cur = gameRef.current;
      if (msg.type === "state" && msg.state && typeof msg.state === "object") {
        const incoming = msg.state as TttState;
        if (!incoming.vsBot && incoming.seq > cur.seq) {
          setGame(incoming);
        }
      } else if (msg.type === "join_pvp" && !cur.vsBot && cur.playerXId === currentUserId) {
        const uid = typeof msg.userId === "string" ? msg.userId : null;
        const name = typeof msg.name === "string" ? msg.name : "Teammate";
        if (uid && uid !== currentUserId && !cur.playerOId) {
          broadcastState({ ...cur, playerOId: uid, playerOName: name, seq: cur.seq + 1 });
        }
      } else if (msg.type === "move" && !cur.vsBot && cur.playerXId === currentUserId) {
        const cell = typeof msg.cell === "number" ? msg.cell : -1;
        const mark = msg.mark === "X" || msg.mark === "O" ? msg.mark : null;
        if (mark) broadcastState(applyTttMove(cur, cell, mark));
      } else if (msg.type === "ping_pvp" && !cur.vsBot && cur.playerXId === currentUserId) {
        sendWorldEvent("playroom_ttt", { type: "state", state: cur });
      }
    });
  }, [broadcastState, currentUserId, sendWorldEvent, subscribeWorldEvent]);

  // Bot auto-response
  useEffect(() => {
    if (!game.vsBot || game.winner !== null || game.turn !== "O") return;
    const timer = window.setTimeout(() => {
      const idx = chooseBotTttMove(gameRef.current);
      if (idx >= 0) {
        playWorldChime(520);
        setGame((prev) => applyTttMove(prev, idx, "O"));
      }
    }, 420);
    return () => window.clearTimeout(timer);
  }, [game.vsBot, game.turn, game.winner, game.seq]);

  const myMark: TttMark | null =
    game.playerXId === currentUserId
      ? "X"
      : game.playerOId === currentUserId
        ? "O"
        : null;
  const canPlay =
    game.winner === null &&
    myMark !== null &&
    game.turn === myMark &&
    (game.vsBot || Boolean(game.playerOId));

  function handleSelectMode(nextVsBot: boolean) {
    const fresh = createTttState({
      playerXId: currentUserId,
      playerXName: currentUserName,
      vsBot: nextVsBot,
      mode: game.mode,
    });
    setGame(fresh);
    if (!nextVsBot) {
      sendWorldEvent("playroom_ttt", { type: "ping_pvp", from: currentUserId });
      sendWorldEvent("playroom_ttt", { type: "state", state: fresh });
    }
  }

  function handleSelectVariant(mode: TttMode) {
    broadcastState(resetTttRound(game, mode));
  }

  function handleCellClick(cellIdx: number) {
    if (!canPlay || !myMark || game.board[cellIdx] !== null) return;
    playWorldChime(myMark === "X" ? 720 : 620);
    if (game.vsBot || game.playerXId === currentUserId) {
      broadcastState(applyTttMove(game, cellIdx, myMark));
    } else {
      sendWorldEvent("playroom_ttt", { type: "move", cell: cellIdx, mark: myMark });
    }
  }

  function handleJoinAsO() {
    sendWorldEvent("playroom_ttt", {
      type: "join_pvp",
      userId: currentUserId,
      name: currentUserName,
    });
  }

  const fadingCellIdx =
    game.mode === "infinity" && game.winner === null
      ? game.turn === "X" && game.xQueue.length >= 3
        ? game.xQueue[0]
        : game.turn === "O" && game.oQueue.length >= 3
          ? game.oQueue[0]
          : -1
      : -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tic-Tac-Toe Table"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-[420px] flex-col overflow-hidden rounded-2xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-border bg-canvas px-4 py-3">
          <div>
            <h2 className="text-sm font-bold">Playroom Tic-Tac-Toe</h2>
            <p className="font-mono text-[10.5px] text-muted-foreground">
              {game.mode === "infinity" ? "Infinity 3-Piece (No Draws)" : "Classic 3×3"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Tic-Tac-Toe"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="space-y-3.5 p-4">
          {/* Mode + Opponent Toggles */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-subtle p-1">
              <button
                type="button"
                onClick={() => handleSelectMode(true)}
                className={cn(
                  "inline-flex h-7 items-center justify-center gap-1 rounded-md font-mono text-[10.5px] font-semibold",
                  game.vsBot ? "seg-active text-foreground" : "text-muted-foreground",
                )}
              >
                <Bot className="h-3 w-3" aria-hidden="true" />
                Bot
              </button>
              <button
                type="button"
                onClick={() => handleSelectMode(false)}
                className={cn(
                  "inline-flex h-7 items-center justify-center gap-1 rounded-md font-mono text-[10.5px] font-semibold",
                  !game.vsBot ? "seg-active text-foreground" : "text-muted-foreground",
                )}
              >
                <Users className="h-3 w-3" aria-hidden="true" />
                PvP
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-lg bg-subtle p-1">
              <button
                type="button"
                onClick={() => handleSelectVariant("classic")}
                className={cn(
                  "h-7 rounded-md font-mono text-[10.5px] font-semibold",
                  game.mode === "classic" ? "seg-active text-foreground" : "text-muted-foreground",
                )}
              >
                Classic
              </button>
              <button
                type="button"
                onClick={() => handleSelectVariant("infinity")}
                className={cn(
                  "inline-flex h-7 items-center justify-center gap-1 rounded-md font-mono text-[10.5px] font-semibold",
                  game.mode === "infinity" ? "seg-active text-foreground" : "text-muted-foreground",
                )}
              >
                <InfinityIcon className="h-3 w-3" aria-hidden="true" />
                3-Piece
              </button>
            </div>
          </div>

          {/* Scorebug */}
          <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
            <div
              className={cn(
                "rounded-xl border px-2 py-1.5",
                game.turn === "X" && !game.winner
                  ? "border-red-500/50 bg-red-500/10"
                  : "border-border bg-canvas",
              )}
            >
              <p className="truncate text-[10px] font-semibold text-red-500">
                X · {game.playerXName}
              </p>
              <p className="text-base font-black tabular-nums">{game.xScore}</p>
            </div>
            <div className="rounded-xl border border-border bg-canvas px-2 py-1.5">
              <p className="text-[10px] text-muted-foreground">Draws</p>
              <p className="text-base font-black tabular-nums">{game.draws}</p>
            </div>
            <div
              className={cn(
                "rounded-xl border px-2 py-1.5",
                game.turn === "O" && !game.winner
                  ? "border-blue-500/50 bg-blue-500/10"
                  : "border-border bg-canvas",
              )}
            >
              <p className="truncate text-[10px] font-semibold text-blue-500">
                O · {game.playerOName}
              </p>
              <p className="text-base font-black tabular-nums">{game.oScore}</p>
            </div>
          </div>

          {!game.vsBot && !game.playerOId && game.playerXId !== currentUserId ? (
            <Button type="button" size="sm" onClick={handleJoinAsO} className="w-full">
              Join as O vs {game.playerXName}
            </Button>
          ) : null}

          {/* 3x3 Board */}
          <div className="mx-auto grid max-w-[264px] grid-cols-3 gap-2">
            {game.board.map((cell, idx) => {
              const isWinCell = game.winLine?.includes(idx) ?? false;
              const isFading = idx === fadingCellIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!canPlay || cell !== null}
                  onClick={() => handleCellClick(idx)}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-xl border-2 font-mono text-3xl font-black transition-all active:scale-95",
                    isWinCell
                      ? "border-emerald-500 bg-emerald-500/15"
                      : "border-border bg-canvas hover:border-primary/50",
                    cell === "X" ? "text-red-500" : cell === "O" ? "text-blue-500" : "",
                    isFading && "opacity-45 ring-2 ring-dashed ring-amber-400",
                  )}
                >
                  {cell ?? ""}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold">
              {game.winner ? (
                <>
                  <Trophy className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                  {game.winner === "draw"
                    ? "It's a Draw!"
                    : `${game.winner === "X" ? game.playerXName : game.playerOName} Wins!`}
                </>
              ) : !game.vsBot && !game.playerOId ? (
                "Waiting for a teammate to join PvP..."
              ) : (
                `Turn: ${game.turn === "X" ? game.playerXName : game.playerOName}`
              )}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => broadcastState(resetTttRound(game))}
              className="h-8 gap-1.5 font-mono text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Rematch
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
