"use client";

import { Bot, Layers, Play, RotateCcw, Sparkles, Trophy, Users, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  addUnoSeat,
  callUnoOrCatch,
  canPlayUnoCard,
  chooseBotUnoMove,
  createUnoLobby,
  drawUnoCard,
  playUnoCard,
  removeUnoSeat,
  startUnoMatch,
  UNO_COLORS,
  type UnoCard,
  type UnoColor,
  type UnoMatchState,
} from "@/lib/world/games/uno-engine";
import { playWorldChime } from "@/lib/world/sfx";
import { cn } from "@/lib/utils";

const CARD_BG: Record<UnoColor | "wild", string> = {
  red: "bg-red-600 border-red-400 text-white",
  yellow: "bg-amber-400 border-amber-200 text-zinc-950",
  green: "bg-emerald-600 border-emerald-400 text-white",
  blue: "bg-blue-600 border-blue-400 text-white",
  wild: "bg-zinc-900 border-violet-400 text-white",
};

const COLOR_DOT: Record<UnoColor, string> = {
  red: "bg-red-500",
  yellow: "bg-amber-400",
  green: "bg-emerald-500",
  blue: "bg-blue-500",
};

function formatCardLabel(value: UnoCard["value"]): string {
  if (value === "skip") return "SKIP";
  if (value === "reverse") return "REV";
  if (value === "draw2") return "+2";
  if (value === "wild") return "WILD";
  if (value === "wild4") return "+4";
  return value;
}

interface WorldUnoModalProps {
  currentUserId: string;
  currentUserName: string;
  sendWorldEvent: (topic: string, data: Record<string, unknown>, allowSolo?: boolean) => void;
  subscribeWorldEvent: (
    topic: string,
    handler: (payload: Record<string, unknown>) => void,
  ) => () => void;
  onClose: () => void;
}

export function WorldUnoModal({
  currentUserId,
  currentUserName,
  sendWorldEvent,
  subscribeWorldEvent,
  onClose,
}: WorldUnoModalProps) {
  const [match, setMatch] = useState<UnoMatchState>(() =>
    createUnoLobby(currentUserId, currentUserName),
  );
  const [pendingWildCardId, setPendingWildCardId] = useState<string | null>(null);
  const matchRef = useRef(match);
  useEffect(() => {
    matchRef.current = match;
  }, [match]);

  const broadcastState = useCallback(
    (next: UnoMatchState) => {
      setMatch(next);
      sendWorldEvent("playroom_uno", { type: "state", state: next });
    },
    [sendWorldEvent],
  );

  // Sync with live multiplayer table events over the shared World Realtime channel
  useEffect(() => {
    sendWorldEvent("playroom_uno", { type: "ping", from: currentUserId });
    return subscribeWorldEvent("playroom_uno", (msg) => {
      const kind = msg.type;
      const cur = matchRef.current;
      if (kind === "ping" && cur.hostId === currentUserId) {
        sendWorldEvent("playroom_uno", { type: "state", state: cur });
      } else if (kind === "state" && msg.state && typeof msg.state === "object") {
        const incoming = msg.state as UnoMatchState;
        if (
          incoming.turnSeq > cur.turnSeq ||
          (incoming.status !== "lobby" && cur.status === "lobby") ||
          (incoming.status === "lobby" &&
            cur.status === "lobby" &&
            incoming.players.length > cur.players.length)
        ) {
          setMatch(incoming);
        }
      } else if (kind === "join" && cur.hostId === currentUserId) {
        const uid = typeof msg.userId === "string" ? msg.userId : null;
        const name = typeof msg.name === "string" ? msg.name : "Intern";
        if (uid) broadcastState(addUnoSeat(cur, { id: uid, name, isBot: false }));
      } else if (kind === "leave" && cur.hostId === currentUserId) {
        const uid = typeof msg.userId === "string" ? msg.userId : null;
        if (uid) broadcastState(removeUnoSeat(cur, uid));
      } else if (kind === "play" && cur.hostId === currentUserId) {
        const uid = typeof msg.userId === "string" ? msg.userId : "";
        const cid = typeof msg.cardId === "string" ? msg.cardId : "";
        const col = msg.color as UnoColor | undefined;
        broadcastState(playUnoCard(cur, uid, cid, col));
      } else if (kind === "draw" && cur.hostId === currentUserId) {
        const uid = typeof msg.userId === "string" ? msg.userId : "";
        broadcastState(drawUnoCard(cur, uid));
      } else if (kind === "uno" && cur.hostId === currentUserId) {
        const uid = typeof msg.userId === "string" ? msg.userId : "";
        broadcastState(callUnoOrCatch(cur, uid));
      }
    });
  }, [broadcastState, currentUserId, sendWorldEvent, subscribeWorldEvent]);

  const isHost = match.hostId === currentUserId;
  const currentActor = match.players[match.currentTurnIdx] ?? null;

  // Automated Bot Turn Runner (executed authoritatively on the table host!)
  useEffect(() => {
    if (match.status !== "playing" || !isHost || !currentActor?.isBot) return;
    const timer = window.setTimeout(() => {
      const cur = matchRef.current;
      const move = chooseBotUnoMove(cur);
      const next =
        move.action === "play"
          ? playUnoCard(cur, currentActor.id, move.cardId, move.chosenColor)
          : drawUnoCard(cur, currentActor.id);
      broadcastState(next);
    }, 850);
    return () => window.clearTimeout(timer);
  }, [match.status, match.turnSeq, isHost, currentActor, broadcastState]);

  const selfPlayer = match.players.find((p) => p.id === currentUserId) ?? null;
  const isSeated = Boolean(selfPlayer);
  const isMyTurn = match.status === "playing" && currentActor?.id === currentUserId;
  const topCard = match.discardPile[match.discardPile.length - 1];

  function handleJoinSeat() {
    if (isSeated) return;
    if (isHost) {
      broadcastState(addUnoSeat(match, { id: currentUserId, name: currentUserName, isBot: false }));
    } else {
      sendWorldEvent("playroom_uno", {
        type: "join",
        userId: currentUserId,
        name: currentUserName,
      });
    }
  }

  function handleAddBot() {
    if (!isHost || match.players.length >= 4) return;
    const botNames = ["Kuya Bot", "Ate Bot", "Intern Bot"];
    const botId = `bot-${Date.now().toString(36).slice(-4)}`;
    const name = botNames[match.players.length % botNames.length] ?? "Bot";
    broadcastState(addUnoSeat(match, { id: botId, name, isBot: true }));
  }

  function handleCardClick(card: UnoCard) {
    if (!isMyTurn || !canPlayUnoCard(card, topCard, match.activeColor)) return;
    if (card.color === "wild") {
      setPendingWildCardId(card.id);
      return;
    }
    playWorldChime(740);
    if (isHost) {
      broadcastState(playUnoCard(match, currentUserId, card.id));
    } else {
      sendWorldEvent("playroom_uno", {
        type: "play",
        userId: currentUserId,
        cardId: card.id,
      });
    }
  }

  function handleConfirmWild(color: UnoColor) {
    if (!pendingWildCardId) return;
    const cid = pendingWildCardId;
    setPendingWildCardId(null);
    playWorldChime(880);
    if (isHost) {
      broadcastState(playUnoCard(match, currentUserId, cid, color));
    } else {
      sendWorldEvent("playroom_uno", {
        type: "play",
        userId: currentUserId,
        cardId: cid,
        color,
      });
    }
  }

  function handleDraw() {
    if (!isMyTurn) return;
    playWorldChime(440);
    if (isHost) {
      broadcastState(drawUnoCard(match, currentUserId));
    } else {
      sendWorldEvent("playroom_uno", { type: "draw", userId: currentUserId });
    }
  }

  function handleCallUno() {
    playWorldChime(960);
    if (isHost) {
      broadcastState(callUnoOrCatch(match, currentUserId));
    } else {
      sendWorldEvent("playroom_uno", { type: "uno", userId: currentUserId });
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="UNO Card Table"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-2.5 backdrop-blur-[2px] sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-[680px] flex-col overflow-hidden rounded-2xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-[#14532D] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 items-center rounded-md bg-red-600 px-2 font-mono text-xs font-black tracking-tight text-amber-300">
              UNO
            </span>
            <div>
              <h2 className="text-sm font-bold leading-tight">Playroom UNO Table</h2>
              <p className="font-mono text-[10px] text-emerald-200/90">
                {match.status === "lobby"
                  ? `${match.players.length}/4 seats · PvP + Bots`
                  : match.lastAction}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close UNO table"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/12 text-white hover:bg-white/22"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {match.status === "lobby" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {match.players.map((p, idx) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-canvas px-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {p.isBot ? (
                        <Bot className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
                      ) : (
                        <Users className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                      )}
                      <span className="truncate text-xs font-semibold">{p.name}</span>
                    </div>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      Seat {idx + 1}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  {!isSeated ? (
                    <Button type="button" size="sm" onClick={handleJoinSeat}>
                      Join Table
                    </Button>
                  ) : null}
                  {isHost && match.players.length < 4 ? (
                    <Button type="button" size="sm" variant="outline" onClick={handleAddBot}>
                      <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Bot
                    </Button>
                  ) : null}
                </div>

                {isHost ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => broadcastState(startUnoMatch(match))}
                    className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    Deal Cards ({Math.max(2, match.players.length)}P)
                  </Button>
                ) : (
                  <span className="font-mono text-[11px] text-muted-foreground">
                    Waiting for host to deal...
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Opponent Bar */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                {match.players.map((p, idx) => {
                  const active = idx === match.currentTurnIdx && match.status === "playing";
                  return (
                    <div
                      key={p.id}
                      className={cn(
                        "flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px]",
                        active
                          ? "border-emerald-500 bg-emerald-500/12 font-bold text-foreground ring-2 ring-emerald-500/25"
                          : "border-border bg-canvas text-muted-foreground",
                      )}
                    >
                      <span>{p.name}</span>
                      <span className="rounded-full bg-subtle px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-foreground">
                        {p.hand.length}
                      </span>
                      {p.hand.length === 1 && p.saidUno ? (
                        <span className="rounded bg-red-600 px-1 text-[9px] font-black text-amber-300">
                          UNO
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {/* Center Green Felt Table: Draw Pile + Active Discard + Wild Color Picker */}
              <div className="relative flex flex-col items-center justify-center gap-3 rounded-2xl border border-emerald-700/40 bg-emerald-950/90 p-5 text-white">
                <div className="flex items-center gap-5">
                  <button
                    type="button"
                    disabled={!isMyTurn}
                    onClick={handleDraw}
                    className="flex h-24 w-16 flex-col items-center justify-center gap-1 rounded-xl border-2 border-white/30 bg-zinc-900 font-mono text-[11px] font-black text-amber-300 shadow-md transition-transform active:scale-95 disabled:opacity-50"
                  >
                    <Layers className="h-4 w-4" aria-hidden="true" />
                    <span>DRAW</span>
                    <span className="text-[9px] text-zinc-400 tabular-nums">
                      {match.drawPile.length}
                    </span>
                  </button>

                  {topCard ? (
                    <div
                      className={cn(
                        "flex h-24 w-16 flex-col items-center justify-center rounded-xl border-2 font-mono text-lg font-black shadow-lg",
                        CARD_BG[topCard.color],
                      )}
                    >
                      {formatCardLabel(topCard.value)}
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <span className={cn("h-3 w-3 rounded-full", COLOR_DOT[match.activeColor])} />
                  <span className="uppercase">{match.activeColor}</span>
                  <span className="text-emerald-300/70">·</span>
                  <span>{match.direction === 1 ? "Clockwise →" : "← Counter-CW"}</span>
                </div>

                {pendingWildCardId ? (
                  <div className="flex items-center gap-2 rounded-xl bg-black/60 px-3 py-2">
                    <span className="font-mono text-[11px] font-bold">Pick Color:</span>
                    {UNO_COLORS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => handleConfirmWild(col)}
                        aria-label={`Choose ${col}`}
                        className={cn(
                          "h-7 w-7 rounded-full border-2 border-white transition-transform active:scale-90",
                          COLOR_DOT[col],
                        )}
                      />
                    ))}
                  </div>
                ) : null}

                {match.status === "finished" ? (
                  <div className="flex flex-col items-center gap-2 pt-1">
                    <p className="inline-flex items-center gap-1.5 text-sm font-black text-amber-300">
                      <Trophy className="h-4 w-4" aria-hidden="true" />
                      {match.players.find((p) => p.id === match.winnerId)?.name ?? "Player"} Won!
                    </p>
                    {isHost ? (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => broadcastState(startUnoMatch(match))}
                        className="gap-1.5 bg-amber-400 font-bold text-zinc-950 hover:bg-amber-300"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Play Again
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {/* Self Hand + UNO Shout Button */}
              {selfPlayer ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                      {isMyTurn ? "Your turn — pick a glowing card or draw" : `Waiting for ${currentActor?.name ?? "opponent"}...`}
                    </span>
                    <button
                      type="button"
                      onClick={handleCallUno}
                      className="inline-flex h-7 items-center gap-1 rounded-full bg-red-600 px-3 font-mono text-[10.5px] font-black text-amber-300 active:scale-95"
                    >
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      UNO!
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {selfPlayer.hand.map((card) => {
                      const playable =
                        isMyTurn && canPlayUnoCard(card, topCard, match.activeColor);
                      return (
                        <button
                          key={card.id}
                          type="button"
                          disabled={!playable}
                          onClick={() => handleCardClick(card)}
                          className={cn(
                            "flex h-16 w-12 flex-col items-center justify-center rounded-lg border-2 font-mono text-xs font-black shadow-xs transition-transform",
                            CARD_BG[card.color],
                            playable
                              ? "-translate-y-1 ring-2 ring-white/80 hover:-translate-y-2 active:scale-95"
                              : "cursor-not-allowed opacity-45",
                          )}
                        >
                          {formatCardLabel(card.value)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
