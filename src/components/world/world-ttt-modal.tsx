"use client";

import { Bot, Infinity as InfinityIcon, Menu, Play, RotateCcw, Trophy, Users, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { MinigameMatchMenu } from "@/components/world/world-minigame-pause";
import { MinigameTutorialButton, useMinigamePractice, WorldPracticeOverlays } from "@/components/world/world-minigame-tutorial";
import { TttWinBanner, TttWinLineOverlay } from "@/components/world/world-win-celebration";
import {
  applyTttMove, chooseBotTttMove, createTttState, resetTttRound,
  type TttMark, type TttMode, type TttState,
} from "@/lib/world/games/ttt-engine";
import { shouldAdoptRemoteLobby, type ComparableLobbyMeta } from "@/lib/world/games/multiplayer-sync";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import { playGameWinFanfare, playWorldChime } from "@/lib/world/sfx";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import { cn } from "@/lib/utils";

interface WorldTttModalProps {
  currentUserId: string;
  currentUserName: string;
  graphicsQuality?: WorldGraphicsQuality;
  sendWorldEvent: (topic: string, data: Record<string, unknown>, allowSolo?: boolean) => void;
  subscribeWorldEvent: (
    topic: string,
    handler: (payload: Record<string, unknown>) => void,
  ) => () => void;
  onWin?: () => void;
  onClose: () => void;
}

function toTttLobbyMeta(s: TttState): ComparableLobbyMeta {
  return {
    matchId: s.matchId,
    hostId: s.playerXId,
    status: s.playerOId ? "playing" : "lobby",
    seq: s.seq,
    humanCount: s.vsBot ? 1 : s.playerOId ? 2 : 1,
  };
}

export function WorldTttModal({
  currentUserId,
  currentUserName,
  graphicsQuality = "balanced",
  sendWorldEvent,
  subscribeWorldEvent,
  onWin,
  onClose,
}: WorldTttModalProps) {
  const uiFx = getWorldUiFxProfile(graphicsQuality);
  const practice = useMinigamePractice("ttt");
  const [phase, setPhase] = useState<"setup" | "playing">("setup");
  const [menuOpen, setMenuOpen] = useState(false);
  const [setupVsBot, setSetupVsBot] = useState(true);
  const [setupMode, setSetupMode] = useState<TttMode>("classic");
  const [openPvpHost, setOpenPvpHost] = useState<TttState | null>(null);
  const [game, setGame] = useState<TttState>(() =>
    createTttState({
      playerXId: currentUserId,
      playerXName: currentUserName,
      vsBot: true,
      mode: "classic",
    }),
  );
  const gameRef = useRef(game);
  const phaseRef = useRef(phase);
  const onWinRef = useRef(onWin);
  useEffect(() => { gameRef.current = game; phaseRef.current = phase; onWinRef.current = onWin; }, [game, phase, onWin]);

  const broadcastState = useCallback((next: TttState) => {
    gameRef.current = next;
    setGame(next);
    if (!next.vsBot) sendWorldEvent("playroom_ttt", { type: "state", state: next });
  }, [sendWorldEvent]);

  useEffect(() => {
    sendWorldEvent("playroom_ttt", { type: "ping_pvp", from: currentUserId });
    return subscribeWorldEvent("playroom_ttt", (msg) => {
      const cur = gameRef.current;
      const msgMatchId = typeof msg.matchId === "string" ? msg.matchId : null;
      if (msg.type === "state" && msg.state && typeof msg.state === "object") {
        const incoming = msg.state as TttState;
        if (incoming.vsBot) return;
        if (phaseRef.current === "setup") {
          if (incoming.playerXId !== currentUserId && !incoming.playerOId) setOpenPvpHost(incoming);
          else setOpenPvpHost((p) => (p?.matchId === incoming.matchId ? null : p));
          return;
        }
        if (cur.vsBot) return;
        if (shouldAdoptRemoteLobby(toTttLobbyMeta(cur), toTttLobbyMeta(incoming))) {
          setGame(incoming);
          if (!incoming.playerOId && incoming.playerXId !== currentUserId) {
            sendWorldEvent("playroom_ttt", {
              type: "join_pvp",
              matchId: incoming.matchId,
              userId: currentUserId,
              name: currentUserName,
            });
          }
        }
      } else if (msg.type === "leave") {
        if (phaseRef.current === "setup") {
          if (msgMatchId) setOpenPvpHost((p) => (p?.matchId === msgMatchId ? null : p));
          return;
        }
        if (cur.vsBot || (msgMatchId && msgMatchId !== cur.matchId)) return;
        const leftId = typeof msg.userId === "string" ? msg.userId : "";
        if (leftId === cur.playerXId || leftId === cur.playerOId) {
          broadcastState(createTttState({ playerXId: currentUserId, playerXName: currentUserName, vsBot: false, mode: cur.mode }));
        }
      } else if (msgMatchId && msgMatchId !== cur.matchId) {
        return;
      } else if (msg.type === "join_pvp" && phaseRef.current === "playing" && !cur.vsBot && cur.playerXId === currentUserId) {
        const uid = typeof msg.userId === "string" ? msg.userId : null;
        const name = typeof msg.name === "string" ? msg.name : "Teammate";
        if (uid && uid !== currentUserId && !cur.playerOId) {
          broadcastState({ ...cur, playerOId: uid, playerOName: name, seq: cur.seq + 1 });
        }
      } else if (msg.type === "move" && phaseRef.current === "playing" && !cur.vsBot && cur.playerXId === currentUserId) {
        const cell = typeof msg.cell === "number" ? msg.cell : -1;
        const mark = msg.mark === "X" || msg.mark === "O" ? msg.mark : null;
        const senderId = typeof msg.userId === "string" ? msg.userId : "";
        if (mark === "O" && (!senderId || senderId === cur.playerOId)) broadcastState(applyTttMove(cur, cell, mark));
      } else if (msg.type === "rematch" && phaseRef.current === "playing" && !cur.vsBot && cur.playerXId === currentUserId) {
        broadcastState(resetTttRound(cur));
      } else if (msg.type === "ping_pvp" && phaseRef.current === "playing" && !cur.vsBot && cur.playerXId === currentUserId) {
        sendWorldEvent("playroom_ttt", { type: "state", state: cur });
      }
    });
  }, [broadcastState, currentUserId, currentUserName, sendWorldEvent, subscribeWorldEvent]);

  useEffect(() => () => {
    const cur = gameRef.current;
    if (phaseRef.current === "playing" && !cur.vsBot) {
      sendWorldEvent("playroom_ttt", { type: "leave", matchId: cur.matchId, userId: currentUserId });
    }
  }, [currentUserId, sendWorldEvent]);

  // Bot auto-response while actively playing (ultra-easy friendly bot during Practice Mode!)
  useEffect(() => {
    if (phase !== "playing" || !game.vsBot || game.winner !== null || game.turn !== "O") return;
    const isPracticing = practice.isPracticing;
    const timer = window.setTimeout(() => {
      const idx = chooseBotTttMove(gameRef.current, { easy: isPracticing });
      if (idx >= 0) { playWorldChime(520); setGame((prev) => applyTttMove(prev, idx, "O")); }
    }, isPracticing ? 580 : uiFx.microMotion ? 420 : 280);
    return () => window.clearTimeout(timer);
  }, [phase, game.vsBot, game.turn, game.winner, game.seq, uiFx.microMotion, practice.isPracticing]);

  const myMark: TttMark | null = game.playerXId === currentUserId ? "X" : game.playerOId === currentUserId ? "O" : null;
  const isUserWin = Boolean(myMark && game.winner === myMark);
  const lastWinSeqRef = useRef(-1);
  useEffect(() => {
    if (phase === "playing" && isUserWin && !practice.isPracticing && lastWinSeqRef.current !== game.seq) {
      lastWinSeqRef.current = game.seq;
      playGameWinFanfare("ttt");
      onWinRef.current?.();
    }
  }, [game.seq, isUserWin, phase, practice.isPracticing]);
  const canPlay = phase === "playing" && game.winner === null && myMark !== null && game.turn === myMark && (game.vsBot || Boolean(game.playerOId));

  function handleStartPractice() {
    const demo = createTttState({ playerXId: currentUserId, playerXName: currentUserName, vsBot: true, mode: setupMode });
    playWorldChime(660); gameRef.current = demo; phaseRef.current = "playing";
    setGame(demo); setPhase("playing"); practice.startPractice("ttt");
  }

  function handleFinishPractice(showNext: boolean) { practice.finishPractice(showNext); handleStartMatch(true); }

  function handleStartMatch(skipAutoPractice = false) {
    const fresh = createTttState({ playerXId: currentUserId, playerXName: currentUserName, vsBot: setupVsBot, mode: setupMode });
    playWorldChime(660); gameRef.current = fresh; phaseRef.current = "playing";
    setGame(fresh); setPhase("playing");
    if (!skipAutoPractice && setupVsBot) practice.triggerIfFirstTime("ttt");
    if (!setupVsBot) {
      sendWorldEvent("playroom_ttt", { type: "ping_pvp", from: currentUserId });
      sendWorldEvent("playroom_ttt", { type: "state", state: fresh });
    }
  }

  function handleJoinRemoteFromSetup() {
    if (!openPvpHost) return;
    gameRef.current = openPvpHost; phaseRef.current = "playing";
    setSetupVsBot(false); setSetupMode(openPvpHost.mode); setGame(openPvpHost); setPhase("playing");
    sendWorldEvent("playroom_ttt", { type: "join_pvp", matchId: openPvpHost.matchId, userId: currentUserId, name: currentUserName });
  }

  function handleCellClick(cellIdx: number) {
    if (!canPlay || !myMark || game.board[cellIdx] !== null) return;
    playWorldChime(myMark === "X" ? 720 : 620);
    practice.recordAction("place");
    if (game.vsBot || game.playerXId === currentUserId) {
      broadcastState(applyTttMove(game, cellIdx, myMark));
    } else {
      sendWorldEvent("playroom_ttt", { type: "move", matchId: game.matchId, userId: currentUserId, cell: cellIdx, mark: myMark });
    }
  }

  function handleJoinAsO() {
    sendWorldEvent("playroom_ttt", { type: "join_pvp", matchId: game.matchId, userId: currentUserId, name: currentUserName });
  }

  function handleRematch() {
    if (game.vsBot || game.playerXId === currentUserId) broadcastState(resetTttRound(game));
    else sendWorldEvent("playroom_ttt", { type: "rematch", matchId: game.matchId });
  }

  const fadingCellIdx =
    game.mode === "infinity" && game.winner === null
      ? game.turn === "X" && game.xQueue.length >= 3 ? game.xQueue[0] : game.turn === "O" && game.oQueue.length >= 3 ? game.oQueue[0] : -1
      : -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tic-Tac-Toe Table"
      className={cn("fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4", uiFx.scrimClass)}
      onClick={onClose}
    >
      <div
        className={cn(
          "flex w-full max-w-[420px] max-h-[92dvh] flex-col overflow-hidden rounded-2xl border border-border bg-surface text-foreground [@media(max-height:520px)]:max-w-[580px] [@media(max-height:520px)]:max-h-[96dvh]",
          uiFx.cardShadows && "shadow-[var(--shadow-popover)]",
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex shrink-0 items-center justify-between border-b border-border bg-canvas px-4 py-3 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-2">
          <div>
            <h2 className="text-sm font-bold">Playroom Tic-Tac-Toe</h2>
            <p className="font-mono text-[10.5px] text-muted-foreground">
              {phase === "setup"
                ? "Choose opponent & board rules"
                : game.mode === "infinity"
                  ? "Infinity 3-Piece (No Draws)"
                  : "Classic 3×3"}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {phase === "setup" ? (
              <MinigameTutorialButton
                dark={false}
                onClick={handleStartPractice}
                label="Practice"
              />
            ) : (
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Open Tic-Tac-Toe menu"
                title="Match menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-subtle hover:text-foreground"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Tic-Tac-Toe"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-subtle hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {menuOpen && phase === "playing" ? (
          <MinigameMatchMenu
            title="TIC-TAC-TOE"
            subtitle={game.mode === "infinity" ? "Infinity 3-Piece" : "Classic 3×3"}
            uiFx={uiFx}
            onResume={() => setMenuOpen(false)}
            onChangeMode={() => {
              if (!game.vsBot) sendWorldEvent("playroom_ttt", { type: "leave", matchId: game.matchId, userId: currentUserId });
              setPhase("setup");
            }}
            onOpenTutorial={!game.vsBot ? () => practice.openControlsSheet("ttt") : handleStartPractice}
            tutorialLabel={!game.vsBot ? "Rules & Controls" : "Practice & Controls"}
            onExit={onClose}
            exitLabel="Leave Table"
          />
        ) : null}

        <WorldPracticeOverlays
          practice={practice.practice} controlsModalId={practice.controlsModalId} uiFx={uiFx} placement="inline"
          onFinish={handleFinishPractice} onReplay={practice.replayPractice}
          onOpenControls={practice.openControlsSheet} onCloseControls={practice.closeControlsSheet}
        />

        {phase === "setup" ? (
          <div className="space-y-3.5 overflow-y-auto p-4 [@media(max-height:520px)]:space-y-2.5 [@media(max-height:520px)]:p-3">
            {openPvpHost ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-bold text-emerald-600 uppercase dark:text-emerald-400">
                    Open Table
                  </p>
                  <p className="truncate text-xs font-semibold">
                    {openPvpHost.playerXName} · {openPvpHost.mode === "infinity" ? "3-Piece" : "Classic"}
                  </p>
                </div>
                <Button type="button" size="sm" onClick={handleJoinRemoteFromSetup} className="h-8 shrink-0">
                  Join as O
                </Button>
              </div>
            ) : null}

            <div className="space-y-3.5 [@media(max-height:520px)]:grid [@media(max-height:520px)]:grid-cols-2 [@media(max-height:520px)]:gap-2.5 [@media(max-height:520px)]:space-y-0">
            <div>
              <p className="mb-1.5 font-mono text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                Opponent
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSetupVsBot(true)}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-3 text-left transition-colors [@media(max-height:520px)]:p-2",
                    setupVsBot ? "border-primary bg-accent-soft text-foreground" : "border-border bg-canvas text-muted-foreground hover:bg-subtle",
                  )}
                >
                  <Bot className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="mt-1.5 text-xs font-bold text-foreground">Solo vs Bot</span>
                  <span className="font-mono text-[10px]">Instant AI match</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSetupVsBot(false)}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-3 text-left transition-colors [@media(max-height:520px)]:p-2",
                    !setupVsBot ? "border-primary bg-accent-soft text-foreground" : "border-border bg-canvas text-muted-foreground hover:bg-subtle",
                  )}
                >
                  <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="mt-1.5 text-xs font-bold text-foreground">Online 1v1 PvP</span>
                  <span className="font-mono text-[10px]">Challenge a teammate</span>
                </button>
              </div>
            </div>

            <div>
              <p className="mb-1.5 font-mono text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                Board Rules
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSetupMode("classic")}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-3 text-left transition-colors [@media(max-height:520px)]:p-2",
                    setupMode === "classic" ? "border-primary bg-accent-soft text-foreground" : "border-border bg-canvas text-muted-foreground hover:bg-subtle",
                  )}
                >
                  <span className="text-xs font-bold text-foreground">Classic 3×3</span>
                  <span className="mt-0.5 font-mono text-[10px]">Standard 3 in a row</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSetupMode("infinity")}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-3 text-left transition-colors [@media(max-height:520px)]:p-2",
                    setupMode === "infinity" ? "border-primary bg-accent-soft text-foreground" : "border-border bg-canvas text-muted-foreground hover:bg-subtle",
                  )}
                >
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-foreground">
                    <InfinityIcon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Infinity 3-Piece
                  </span>
                  <span className="mt-0.5 font-mono text-[10px]">Oldest mark vanishes</span>
                </button>
              </div>
            </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button type="button" size="sm" variant="outline" onClick={onClose} className="h-9">
                Cancel
              </Button>
              <Button type="button" size="sm" onClick={() => handleStartMatch()} className="h-9 gap-1.5 px-4">
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                {setupVsBot ? "Start Match" : "Open PvP Table"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3 overflow-y-auto p-4 [@media(max-height:520px)]:grid [@media(max-height:520px)]:grid-cols-[196px_1fr] [@media(max-height:520px)]:items-center [@media(max-height:520px)]:gap-3.5 [@media(max-height:520px)]:space-y-0 [@media(max-height:520px)]:p-3">
            {/* 3x3 Board (left column in compact landscape!) */}
            <div className="relative order-2 mx-auto grid w-full max-w-[252px] grid-cols-3 gap-2 [@media(max-height:520px)]:order-1 [@media(max-height:520px)]:max-w-[186px] [@media(max-height:520px)]:gap-1.5">
              <TttWinLineOverlay winLine={game.winLine} winnerMark={game.winner} uiFx={uiFx} />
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
                      "flex aspect-square items-center justify-center rounded-xl border-2 font-mono text-3xl font-black [@media(max-height:520px)]:rounded-lg [@media(max-height:520px)]:text-2xl",
                      uiFx.microMotion && "transition-transform active:scale-95",
                      isWinCell
                        ? "border-emerald-500 bg-emerald-500/15"
                        : "border-border bg-canvas hover:border-primary/50",
                      cell === "X" ? "text-red-500" : cell === "O" ? "text-blue-500" : "",
                      isFading && "opacity-45 ring-2 ring-dashed ring-amber-400",
                    )}
                  >
                    {cell ? (
                      <span
                        key={`${idx}-${cell}`}
                        className={cn(uiFx.microMotion && "ttt-mark-pop")}
                      >
                        {cell}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Scorebug & Status (right column in compact landscape!) */}
            <div className="order-1 space-y-3 [@media(max-height:520px)]:order-2 [@media(max-height:520px)]:space-y-2.5">
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                <div className={cn("rounded-xl border px-2 py-1.5", game.turn === "X" && !game.winner ? "border-red-500/50 bg-red-500/10" : "border-border bg-canvas")}>
                  <p className="truncate text-[10px] font-semibold text-red-500">X · {game.playerXName}</p>
                  <p className="text-base font-black tabular-nums">{game.xScore}</p>
                </div>
                <div className="rounded-xl border border-border bg-canvas px-2 py-1.5">
                  <p className="text-[10px] text-muted-foreground">Draws</p>
                  <p className="text-base font-black tabular-nums">{game.draws}</p>
                </div>
                <div className={cn("rounded-xl border px-2 py-1.5", game.turn === "O" && !game.winner ? "border-blue-500/50 bg-blue-500/10" : "border-border bg-canvas")}>
                  <p className="truncate text-[10px] font-semibold text-blue-500">O · {game.playerOName}</p>
                  <p className="text-base font-black tabular-nums">{game.oScore}</p>
                </div>
              </div>

              {!game.vsBot && !game.playerOId && game.playerXId !== currentUserId ? (
                <Button type="button" size="sm" onClick={handleJoinAsO} className="w-full">
                  Join as O vs {game.playerXName}
                </Button>
              ) : null}

              {game.winner === "X" || game.winner === "O" ? (
                <TttWinBanner
                  winnerMark={game.winner}
                  winnerName={game.winner === "X" ? game.playerXName : game.playerOName}
                  isUserWin={isUserWin}
                  uiFx={uiFx}
                />
              ) : null}

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-mono text-xs font-semibold">
                  {game.winner ? (
                    <>
                      <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
                      <span className="truncate">
                        {game.winner === "draw"
                          ? "It's a Draw!"
                          : `${game.winner === "X" ? game.playerXName : game.playerOName} Wins!`}
                      </span>
                    </>
                  ) : !game.vsBot && !game.playerOId ? (
                    "Waiting for opponent..."
                  ) : (
                    `Turn: ${game.turn === "X" ? game.playerXName : game.playerOName}`
                  )}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleRematch}
                  className="h-8 shrink-0 gap-1.5 font-mono text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Rematch
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
