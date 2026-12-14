"use client";

import { Bot, Clock, Play, RotateCcw, Sparkles, Trophy, UserMinus, Users, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  UNO_CARD_PALETTE, UnoCardBack, UnoCardFace, UnoDirectionRing, UnoOpponentSeat, UnoWildColorWheel,
} from "@/components/world/world-uno-card";
import {
  addUnoSeat, callUnoOrCatch, canPlayUnoCard, chooseBotUnoMove, createUnoLobby, drawUnoCard,
  playUnoCard, removeUnoSeat, startUnoMatch,
  type UnoCard, type UnoColor, type UnoMatchState, type UnoPlayer,
} from "@/lib/world/games/uno-engine";
import { playWorldChime } from "@/lib/world/sfx";
import { cn } from "@/lib/utils";

interface WorldUnoModalProps {
  currentUserId: string;
  currentUserName: string;
  sendWorldEvent: (topic: string, data: Record<string, unknown>, allowSolo?: boolean) => void;
  subscribeWorldEvent: (topic: string, handler: (payload: Record<string, unknown>) => void) => () => void;
  onClose: () => void;
}

const BOT_NAMES = ["Kuya Bot", "Ate Bot", "Intern Bot"] as const;
const FELT_BG = "radial-gradient(ellipse at 50% 48%, #158057 0%, #0D5B40 48%, #073828 84%, #05261C 100%)";

function pickNextBotName(players: readonly UnoPlayer[]): string {
  const taken = new Set(players.map((p) => p.name));
  return BOT_NAMES.find((n) => !taken.has(n)) ?? `Bot ${players.length + 1}`;
}

function hashCardAngle(cardId: string, layerIdx: number): number {
  let h = layerIdx * 17;
  for (let i = 0; i < cardId.length; i += 1) h = (h * 31 + cardId.charCodeAt(i)) | 0;
  const tilt = (Math.abs(h) % 21) - 10;
  return tilt === 0 ? (layerIdx % 2 === 0 ? -5 : 5) : tilt;
}

function formatClock(totalSec: number): string {
  return `${String(Math.floor(totalSec / 60)).padStart(2, "0")}:${String(totalSec % 60).padStart(2, "0")}`;
}

export function WorldUnoModal({
  currentUserId,
  currentUserName,
  sendWorldEvent,
  subscribeWorldEvent,
  onClose,
}: WorldUnoModalProps) {
  const [match, setMatch] = useState<UnoMatchState>(() => createUnoLobby(currentUserId, currentUserName));
  const [pendingWildCardId, setPendingWildCardId] = useState<string | null>(null);
  const [clock, setClock] = useState<{ key: string; sec: number }>({ key: "", sec: 0 });
  const matchRef = useRef(match);
  useEffect(() => { matchRef.current = match; }, [match]);
  const clockKey = match.status === "playing" ? `${match.matchId}-${match.players.length}` : "";
  useEffect(() => {
    if (!clockKey) return;
    const id = window.setInterval(() => setClock((p) => ({ key: clockKey, sec: p.key === clockKey ? p.sec + 1 : 1 })), 1000);
    return () => window.clearInterval(id);
  }, [clockKey]);
  const elapsedSec = clock.key === clockKey ? clock.sec : 0;

  const broadcastState = useCallback(
    (next: UnoMatchState) => {
      if (next.status === "finished" && matchRef.current.status !== "finished") playWorldChime(1040);
      setMatch(next);
      sendWorldEvent("playroom_uno", { type: "state", state: next });
    },
    [sendWorldEvent],
  );

  // Sync live multiplayer table events over the shared World Realtime channel
  useEffect(() => {
    sendWorldEvent("playroom_uno", { type: "ping", from: currentUserId });
    return subscribeWorldEvent("playroom_uno", (msg) => {
      const kind = msg.type;
      const cur = matchRef.current;
      if (kind === "ping" && cur.hostId === currentUserId) {
        sendWorldEvent("playroom_uno", { type: "state", state: cur });
      } else if (kind === "state" && msg.state && typeof msg.state === "object") {
        const inc = msg.state as UnoMatchState;
        const syncable =
          inc.turnSeq > cur.turnSeq ||
          (inc.status !== "lobby" && cur.status === "lobby") ||
          (inc.status === "lobby" && cur.status === "lobby" && inc.players.length !== cur.players.length);
        if (syncable) {
          if (inc.status === "finished" && cur.status !== "finished") playWorldChime(1040);
          setMatch(inc);
        }
      } else if (cur.hostId !== currentUserId) return;
      else if (kind === "join" && typeof msg.userId === "string") {
        broadcastState(addUnoSeat(cur, { id: msg.userId, name: typeof msg.name === "string" ? msg.name : "Intern", isBot: false }));
      } else if (kind === "leave" && typeof msg.userId === "string") {
        broadcastState(removeUnoSeat(cur, msg.userId));
      } else if (kind === "play" && typeof msg.userId === "string" && typeof msg.cardId === "string") {
        broadcastState(playUnoCard(cur, msg.userId, msg.cardId, msg.color as UnoColor | undefined));
      } else if (kind === "draw" && typeof msg.userId === "string") {
        broadcastState(drawUnoCard(cur, msg.userId));
      } else if (kind === "uno" && typeof msg.userId === "string") {
        broadcastState(callUnoOrCatch(cur, msg.userId));
      }
    });
  }, [broadcastState, currentUserId, sendWorldEvent, subscribeWorldEvent]);

  const isHost = match.hostId === currentUserId;
  const currentActor = match.players[match.currentTurnIdx] ?? null;

  useEffect(() => {
    if (match.status !== "playing" || !isHost || !currentActor?.isBot) return;
    const timer = window.setTimeout(() => {
      const cur = matchRef.current;
      const move = chooseBotUnoMove(cur);
      broadcastState(
        move.action === "play"
          ? playUnoCard(cur, currentActor.id, move.cardId, move.chosenColor)
          : drawUnoCard(cur, currentActor.id),
      );
    }, 850);
    return () => window.clearTimeout(timer);
  }, [match.status, match.turnSeq, isHost, currentActor, broadcastState]);

  const selfIdx = match.players.findIndex((p) => p.id === currentUserId);
  const selfPlayer = selfIdx >= 0 ? (match.players[selfIdx] ?? null) : null;
  const isMyTurn = match.status === "playing" && currentActor?.id === currentUserId;
  const topCard = match.discardPile[match.discardPile.length - 1];
  const recentDiscards = match.discardPile.slice(-3);
  const humanCount = match.players.filter((p) => !p.isBot).length;
  const activeColorPal = UNO_CARD_PALETTE[match.activeColor];
  const hasPlayableCard = Boolean(isMyTurn && selfPlayer?.hand.some((c) => canPlayUnoCard(c, topCard, match.activeColor)));
  const canShoutUno = Boolean(match.status === "playing" && selfPlayer && selfPlayer.hand.length <= 2 && !selfPlayer.saidUno);
  const catchableOpponent = match.status === "playing"
    ? (match.players.find((p) => p.id !== currentUserId && p.hand.length === 1 && !p.saidUno) ?? null)
    : null;

  // Arrange opponents clockwise from self: Left -> Top -> Right
  const anchorIdx = selfIdx >= 0 ? selfIdx : 0;
  const opponents: UnoPlayer[] = [];
  for (let step = 1; step < match.players.length; step += 1) {
    const opp = match.players[(anchorIdx + step) % match.players.length];
    if (opp) opponents.push(opp);
  }
  const topOpp = opponents.length === 1 ? opponents[0] : opponents.length >= 3 ? opponents[1] : null;
  const leftOpp = opponents.length >= 2 ? opponents[0] : null;
  const rightOpp = opponents.length === 2 ? opponents[1] : opponents.length >= 3 ? opponents[2] : null;

  function sendOrApply(localFn: (cur: UnoMatchState) => UnoMatchState, payload: Record<string, unknown>) {
    if (isHost) broadcastState(localFn(match));
    else sendWorldEvent("playroom_uno", payload);
  }

  function handleAddBot() {
    if (!isHost || match.players.length >= 4) return;
    broadcastState(addUnoSeat(match, { id: `bot-${Date.now().toString(36).slice(-4)}-${match.players.length}`, name: pickNextBotName(match.players), isBot: true }));
  }

  function handleFillWithBots() {
    if (!isHost) return;
    let next = match;
    while (next.players.length < 4) {
      next = addUnoSeat(next, { id: `bot-${Date.now().toString(36).slice(-3)}-${next.players.length}`, name: pickNextBotName(next.players), isBot: true });
    }
    broadcastState(next);
  }

  function handleDealMatch() {
    if (!isHost) return;
    setPendingWildCardId(null);
    playWorldChime(660);
    broadcastState(startUnoMatch(match));
  }

  function handleCardClick(card: UnoCard) {
    if (!isMyTurn || !canPlayUnoCard(card, topCard, match.activeColor)) return;
    if (card.color === "wild") { setPendingWildCardId(card.id); return; }
    playWorldChime(740);
    sendOrApply((c) => playUnoCard(c, currentUserId, card.id), { type: "play", userId: currentUserId, cardId: card.id });
  }

  function handleConfirmWild(color: UnoColor) {
    if (!pendingWildCardId) return;
    const cid = pendingWildCardId;
    setPendingWildCardId(null);
    playWorldChime(880);
    sendOrApply((c) => playUnoCard(c, currentUserId, cid, color), { type: "play", userId: currentUserId, cardId: cid, color });
  }

  function handleDraw() {
    if (!isMyTurn) return;
    setPendingWildCardId(null);
    playWorldChime(460);
    sendOrApply((c) => drawUnoCard(c, currentUserId), { type: "draw", userId: currentUserId });
  }

  function handleCallUno() {
    playWorldChime(980);
    sendOrApply((c) => callUnoOrCatch(c, currentUserId), { type: "uno", userId: currentUserId });
  }

  const renderSeat = (opp: UnoPlayer | null | undefined, pos: "top" | "left" | "right") =>
    opp ? <UnoOpponentSeat player={opp} position={pos} isActive={match.status === "playing" && currentActor?.id === opp.id} canCatch={catchableOpponent?.id === opp.id} onCatch={handleCallUno} /> : null;

  const selfInitials = currentUserName.split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase() ?? "").join("");
  const handLen = selfPlayer?.hand.length ?? 0;
  const overlapClass = handLen >= 11 ? "-ml-7 sm:-ml-6" : handLen >= 8 ? "-ml-5 sm:-ml-4" : "-ml-3 sm:-ml-2.5";

  return (
    <div role="dialog" aria-modal="true" aria-label="UNO Card Table" className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-1.5 backdrop-blur-xs sm:p-4" onClick={onClose}>
      <div
        className="relative flex h-[min(94dvh,680px)] w-full max-w-[960px] flex-col overflow-hidden rounded-[22px] border-[6px] border-[#4A2B17] bg-[#0B4F37] text-white shadow-[0_24px_64px_rgba(0,0,0,0.72),inset_0_0_0_2px_rgba(255,215,140,0.18)]"
        style={{ backgroundImage: FELT_BG }}
        onClick={(e) => e.stopPropagation()}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-4 rounded-[14px] border border-dashed border-amber-200/15" />
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[46%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center opacity-[0.09] select-none">
          <span className="font-mono text-[10px] font-bold tracking-[0.38em] text-amber-200 uppercase">OJT STUDIO</span>
          <span className="-rotate-12 font-sans text-6xl font-black italic tracking-tight text-white sm:text-7xl">UNO</span>
        </div>

        {/* Top Bar: Match Clock, Action Ticker & Controls */}
        <header className="relative z-20 flex shrink-0 items-center justify-between gap-2 px-3 pt-2.5 sm:px-4 sm:pt-3">
          <div className="flex min-w-0 items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/45 bg-black/45 px-2.5 py-1 font-mono text-xs font-black tabular-nums text-amber-200 backdrop-blur-xs">
              <Clock className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>{formatClock(elapsedSec)}</span>
            </div>
            <span className="hidden max-w-[300px] truncate rounded-full bg-black/35 px-3 py-1 font-mono text-[11px] text-emerald-100/90 sm:inline-block">{match.lastAction}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 font-mono text-[10.5px] font-bold text-emerald-100">
              {humanCount > 1 ? <Users className="h-3 w-3 text-emerald-300" aria-hidden="true" /> : <Bot className="h-3 w-3 text-amber-300" aria-hidden="true" />}
              {humanCount > 1 ? `Online · ${match.players.length}/4` : `Bots · ${match.players.length}/4`}
            </span>
            <button type="button" onClick={onClose} aria-label="Leave UNO table" className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white transition-colors hover:bg-red-600/80">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Main Overhead Felt Tabletop */}
        <div className="relative flex min-h-0 flex-1 flex-col justify-between px-2.5 pb-2.5 pt-1 sm:px-5 sm:pb-4">
          {match.status === "lobby" ? (
            <div className="m-auto w-full max-w-[460px] rounded-2xl border border-white/20 bg-zinc-950/78 p-4 shadow-2xl backdrop-blur-md sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="-rotate-6 inline-flex h-8 items-center rounded-lg border-2 border-white bg-red-600 px-2.5 font-sans text-sm font-black italic text-amber-300 shadow-md">UNO</span>
                  <div>
                    <h2 className="text-sm font-bold leading-tight text-white">Playroom UNO Table</h2>
                    <p className="font-mono text-[10.5px] text-emerald-300/90">{match.players.length}/4 seats filled</p>
                  </div>
                </div>
                {isHost && match.players.length < 4 ? (
                  <button type="button" onClick={handleFillWithBots} className="rounded-md border border-amber-300/35 bg-amber-400/15 px-2 py-1 font-mono text-[10px] font-bold text-amber-200 hover:bg-amber-400/25">Fill 4P Bots</button>
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {Array.from({ length: 4 }, (_, idx) => {
                  const p = match.players[idx];
                  if (!p) {
                    return (
                      <div key={`empty-${idx}`} className="flex h-12 items-center justify-between rounded-xl border border-dashed border-white/20 bg-white/5 px-3 text-xs text-white/45">
                        <span>Open Seat</span><span className="font-mono text-[10px]">#{idx + 1}</span>
                      </div>
                    );
                  }
                  return (
                    <div key={p.id} className="flex h-12 items-center justify-between gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3">
                      <div className="flex min-w-0 items-center gap-2">
                        {p.isBot ? <Bot className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" /> : <Users className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />}
                        <span className="truncate text-xs font-semibold text-white">{p.name}</span>
                      </div>
                      {isHost && p.isBot ? (
                        <button type="button" onClick={() => broadcastState(removeUnoSeat(match, p.id))} aria-label={`Remove ${p.name}`} className="rounded p-1 text-white/60 hover:bg-white/15 hover:text-red-300">
                          <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : <span className="font-mono text-[10px] text-white/55">#{idx + 1}</span>}
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {!selfPlayer ? (
                    <Button type="button" size="sm" onClick={() => sendOrApply((c) => addUnoSeat(c, { id: currentUserId, name: currentUserName, isBot: false }), { type: "join", userId: currentUserId, name: currentUserName })}>Join Table</Button>
                  ) : null}
                  {isHost && match.players.length < 4 ? (
                    <Button type="button" size="sm" variant="outline" onClick={handleAddBot} className="border-white/25 bg-white/10 text-white hover:bg-white/20">
                      <Bot className="h-3.5 w-3.5" aria-hidden="true" />Add Bot
                    </Button>
                  ) : null}
                </div>
                {isHost ? (
                  <Button type="button" size="sm" onClick={handleDealMatch} className="gap-1.5 bg-amber-400 font-black text-zinc-950 hover:bg-amber-300">
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />Deal Cards ({Math.max(2, match.players.length)}P)
                  </Button>
                ) : <span className="font-mono text-[11px] text-emerald-200/80">Waiting for host to deal...</span>}
              </div>
            </div>
          ) : (
            <>
              {/* Upper Row: Angled Draw Pile (Left) + Top Opponent */}
              <div className="relative z-10 flex min-h-[82px] items-start justify-center sm:min-h-[92px]">
                <div className="absolute left-1 top-1 flex flex-col items-center sm:left-4 sm:top-2">
                  {isMyTurn ? (
                    <span aria-hidden="true" className={cn("mb-1 inline-flex h-5 w-5 animate-bounce rounded-sm rotate-45 border border-amber-100 bg-amber-400 shadow-[0_0_12px_rgba(250,204,21,0.85)]", !hasPlayableCard && "scale-110")} />
                  ) : <span className="mb-1 h-5" aria-hidden="true" />}
                  <button
                    type="button"
                    disabled={!isMyTurn}
                    onClick={handleDraw}
                    aria-label={`Draw card (${match.drawPile.length} left)`}
                    className={cn("relative -rotate-12 transition-transform duration-150 focus-visible:outline-none", isMyTurn ? "cursor-pointer hover:-translate-y-1 hover:scale-105 active:scale-95" : "cursor-not-allowed opacity-80")}
                  >
                    <span className="pointer-events-none absolute inset-0 translate-x-[5px] translate-y-[5px] rounded-[8px] bg-white/80 shadow-md" />
                    <span className="pointer-events-none absolute inset-0 translate-x-[2.5px] translate-y-[2.5px] rounded-[8px] bg-zinc-200" />
                    <UnoCardBack size="sm" className={cn(isMyTurn && !hasPlayableCard && "ring-2 ring-amber-300")} />
                    <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rotate-12 rounded-full border border-white/30 bg-zinc-950/90 px-1.5 py-0.5 font-mono text-[9.5px] font-black tabular-nums text-amber-200">{match.drawPile.length}</span>
                  </button>
                </div>
                {renderSeat(topOpp, "top")}
              </div>

              {/* Middle Arena: Left Seat + Center Direction Ring & Stacked Discard Pile + Right Seat */}
              <div className="relative flex flex-1 items-center justify-between gap-2 py-1">
                <div className="z-10 w-[86px] shrink-0 sm:w-[132px]">{renderSeat(leftOpp, "left")}</div>
                <div className="relative flex flex-1 flex-col items-center justify-center">
                  <UnoDirectionRing activeColor={match.activeColor} direction={match.direction} />
                  <div className="relative flex h-[126px] w-[108px] items-center justify-center sm:h-[146px] sm:w-[126px]">
                    {recentDiscards.map((card, i) => {
                      const isTop = i === recentDiscards.length - 1;
                      const shiftX = isTop ? 0 : (i - 1) * 7;
                      const shiftY = isTop ? 0 : i === 0 ? 5 : -4;
                      return (
                        <div key={card.id} style={{ transform: `translate(${shiftX}px, ${shiftY}px) rotate(${hashCardAngle(card.id, i)}deg)`, zIndex: i + 1 }} className={cn("absolute transition-transform duration-200", isTop && "scale-[1.03]")}>
                          <UnoCardFace card={card} size="md" />
                        </div>
                      );
                    })}
                  </div>
                  <div className="relative z-10 mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/50 px-3 py-0.5 font-mono text-[10.5px] font-bold backdrop-blur-xs">
                    <span className="h-2.5 w-2.5 rounded-full ring-1 ring-white/70" style={{ backgroundColor: activeColorPal.fill }} />
                    <span className="uppercase">{activeColorPal.label}</span>
                    <span className="text-white/40">·</span>
                    <span className="text-emerald-200">{match.direction === 1 ? "CW" : "CCW"}</span>
                  </div>
                </div>
                <div className="z-10 flex w-[86px] shrink-0 justify-end sm:w-[132px]">{renderSeat(rightOpp, "right")}</div>
              </div>

              {/* Bottom Player Hand Tray: Self Avatar + Fanned Hand + UNO Shout */}
              <div className="relative z-20 flex items-end justify-between gap-2 pt-1">
                <div className="hidden shrink-0 flex-col items-center gap-1 sm:flex">
                  <div className={cn("flex h-13 w-13 items-center justify-center rounded-xl border-2 bg-emerald-700 font-mono text-sm font-black text-white shadow-lg transition-all", isMyTurn ? "scale-105 border-amber-300 ring-4 ring-amber-400/55" : "border-white/35 opacity-85")}>
                    {selfInitials || "YOU"}
                  </div>
                  <span className="max-w-[92px] truncate rounded-full bg-black/55 px-2 py-0.5 text-[10.5px] font-bold text-white">{currentUserName}</span>
                </div>

                {selfPlayer ? (
                  <div className="flex min-w-0 flex-1 flex-col items-center">
                    <span className="mb-1 rounded-full bg-black/45 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-100">
                      {isMyTurn ? (hasPlayableCard ? "Your turn — play a highlighted card" : "No match — tap the Draw Pile") : `${currentActor?.name ?? "Opponent"}'s turn`}
                    </span>
                    <div className="flex max-w-full items-end justify-center overflow-x-auto px-4 pb-1 pt-5 [scrollbar-width:none]">
                      {selfPlayer.hand.map((card, idx) => {
                        const playable = isMyTurn && canPlayUnoCard(card, topCard, match.activeColor);
                        const mid = (selfPlayer.hand.length - 1) / 2;
                        const fanAngle = Math.max(-18, Math.min(18, (idx - mid) * 3.2));
                        const arcDrop = Math.min(14, Math.abs(idx - mid) * 2.2);
                        return (
                          <button
                            key={card.id}
                            type="button"
                            disabled={!playable}
                            onClick={() => handleCardClick(card)}
                            aria-label={`Play ${card.color} ${card.value}`}
                            style={{ transform: `translateY(${playable ? arcDrop - 6 : arcDrop + 2}px) rotate(${fanAngle}deg)` }}
                            className={cn("group relative shrink-0 focus-visible:outline-none", idx > 0 && overlapClass, playable ? "cursor-pointer hover:z-30" : "cursor-not-allowed opacity-50 saturate-75")}
                          >
                            <UnoCardFace
                              card={card}
                              size="lg"
                              className={cn("transition-transform duration-150", playable && "ring-2 ring-amber-300 shadow-[0_0_18px_rgba(250,204,21,0.48)] group-hover:-translate-y-4 group-hover:scale-105 group-active:scale-95")}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : <div className="flex-1 text-center font-mono text-xs text-emerald-100/80">Spectating live UNO match</div>}

                <div className="flex shrink-0 flex-col items-end justify-end pb-1">
                  {canShoutUno || catchableOpponent ? (
                    <button type="button" onClick={handleCallUno} className="inline-flex h-12 animate-pulse items-center gap-1.5 rounded-full border-2 border-amber-200 bg-linear-to-b from-red-500 to-red-700 px-4 font-sans text-xs font-black italic tracking-wide text-amber-200 shadow-[0_0_24px_rgba(239,68,68,0.75)] transition-transform hover:scale-105 active:scale-95 sm:h-14 sm:px-5 sm:text-sm">
                      <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />{canShoutUno ? "UNO!" : "CATCH!"}
                    </button>
                  ) : selfPlayer?.saidUno ? (
                    <span className="rounded-full border border-amber-300/60 bg-red-600/90 px-3 py-1.5 font-mono text-[10.5px] font-black text-amber-200">UNO SAFE</span>
                  ) : (
                    <button type="button" onClick={handleCallUno} className="inline-flex h-10 items-center gap-1 rounded-full border border-white/25 bg-black/40 px-3 font-mono text-[10.5px] font-black text-white/75 transition-colors hover:border-amber-300/60 hover:text-amber-200">UNO</button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {pendingWildCardId ? <UnoWildColorWheel onSelect={handleConfirmWild} onCancel={() => setPendingWildCardId(null)} /> : null}

        {match.status === "finished" ? (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-[2px]">
            <div className="flex w-full max-w-[340px] flex-col items-center gap-3 rounded-2xl border border-amber-300/45 bg-zinc-950/92 p-5 text-center shadow-2xl">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/20 text-amber-300 ring-2 ring-amber-400/50">
                <Trophy className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="font-mono text-[10.5px] font-bold tracking-widest text-amber-300 uppercase">Match Complete</p>
                <h3 className="mt-0.5 text-lg font-black text-white">{match.players.find((p) => p.id === match.winnerId)?.name ?? "Player"} Won!</h3>
              </div>
              <div className="flex w-full flex-col gap-1 rounded-xl bg-white/5 px-3 py-2 text-xs">
                {match.players.map((p) => (
                  <div key={p.id} className="flex items-center justify-between font-mono text-[11px]">
                    <span className={cn(p.id === match.winnerId && "font-bold text-amber-300")}>{p.name}</span>
                    <span className="tabular-nums text-white/75">{p.hand.length} cards</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                {isHost ? (
                  <Button type="button" size="sm" onClick={handleDealMatch} className="gap-1.5 bg-amber-400 font-black text-zinc-950 hover:bg-amber-300">
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />Play Again
                  </Button>
                ) : null}
                <Button type="button" size="sm" variant="outline" onClick={onClose} className="border-white/25 bg-white/10 text-white hover:bg-white/20">Leave Table</Button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
