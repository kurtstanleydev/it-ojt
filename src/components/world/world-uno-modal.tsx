"use client";

import { Bot, Clock, SlidersHorizontal, Users, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  UNO_CARD_PALETTE, UnoCardBack, UnoCardFace, UnoDirectionRing, UnoOpponentSeat, UnoWildColorWheel,
} from "@/components/world/world-uno-card";
import {
  deriveUnoTransitionFx, EMPTY_UNO_FX, formatUnoClock, hashUnoCardAngle,
  pickNextUnoBotName, toUnoLobbyMeta, UnoTableFxOverlay,
  type UnoFxState, type UnoSetupMode,
} from "@/components/world/world-uno-fx";
import { UnoBottomHandTray, UnoFinishedOverlay, UnoPreMatchSetup } from "@/components/world/world-uno-setup";
import { MinigameTutorialButton, useMinigamePractice, WorldPracticeOverlays } from "@/components/world/world-minigame-tutorial";
import {
  addUnoSeat, callUnoOrCatch, canPlayUnoCard, chooseBotUnoMove, createUnoLobby, drawUnoCard,
  leaveUnoPlayer, playUnoCard, removeUnoSeat, startUnoMatch,
  type UnoCard, type UnoColor, type UnoMatchState, type UnoPlayer,
} from "@/lib/world/games/uno-engine";
import { shouldAdoptRemoteLobby } from "@/lib/world/games/multiplayer-sync";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import { playWorldChime } from "@/lib/world/sfx";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import { cn } from "@/lib/utils";

interface WorldUnoModalProps {
  currentUserId: string;
  currentUserName: string;
  graphicsQuality?: WorldGraphicsQuality;
  sendWorldEvent: (topic: string, data: Record<string, unknown>, allowSolo?: boolean) => void;
  subscribeWorldEvent: (topic: string, handler: (payload: Record<string, unknown>) => void) => () => void;
  onClose: () => void;
}

const FELT_BG = "radial-gradient(ellipse at 50% 48%, #158057 0%, #0D5B40 48%, #073828 84%, #05261C 100%)";

export function WorldUnoModal({
  currentUserId,
  currentUserName,
  graphicsQuality = "balanced",
  sendWorldEvent,
  subscribeWorldEvent,
  onClose,
}: WorldUnoModalProps) {
  const uiFx = getWorldUiFxProfile(graphicsQuality);
  const practice = useMinigamePractice("uno");
  const [setupMode, setSetupMode] = useState<UnoSetupMode>("solo");
  const [soloSeats, setSoloSeats] = useState<2 | 3 | 4>(4);
  const [handSize, setHandSize] = useState<5 | 7>(7);
  const [match, setMatch] = useState<UnoMatchState>(() => createUnoLobby(currentUserId, currentUserName));
  const [openOnlineMatch, setOpenOnlineMatch] = useState<UnoMatchState | null>(null);
  const [fx, setFx] = useState<UnoFxState>(EMPTY_UNO_FX);
  const [pendingWildCardId, setPendingWildCardId] = useState<string | null>(null);
  const [clock, setClock] = useState<{ key: string; sec: number }>({ key: "", sec: 0 });
  const matchRef = useRef(match);
  const fxRef = useRef(fx);
  const setupModeRef = useRef(setupMode);
  const fxClearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    matchRef.current = match;
    fxRef.current = fx;
    setupModeRef.current = setupMode;
  }, [match, fx, setupMode]);

  useEffect(() => () => {
    if (fxClearTimerRef.current !== null) window.clearTimeout(fxClearTimerRef.current);
    const cur = matchRef.current;
    if (setupModeRef.current === "online" && cur.players.some((p) => p.id === currentUserId && !p.isBot)) {
      sendWorldEvent("playroom_uno", { type: "leave", matchId: cur.matchId, userId: currentUserId });
    }
  }, [currentUserId, sendWorldEvent]);

  const clockKey = match.status === "playing" ? `${match.matchId}-${match.players.length}` : "";
  useEffect(() => {
    if (!clockKey) return;
    const id = window.setInterval(() => setClock((p) => ({ key: clockKey, sec: p.key === clockKey ? p.sec + 1 : 1 })), 1000);
    return () => window.clearInterval(id);
  }, [clockKey]);
  const elapsedSec = clock.key === clockKey ? clock.sec : 0;

  const applyMatchTransition = useCallback((next: UnoMatchState, broadcastOnline: boolean) => {
    const prev = matchRef.current;
    if (next.status === "finished" && prev.status !== "finished") playWorldChime(1040);
    const nextFx = deriveUnoTransitionFx(prev, next, currentUserId, fxRef.current);
    matchRef.current = next;
    fxRef.current = nextFx;
    setMatch(next);
    setFx(nextFx);
    if (fxClearTimerRef.current !== null) window.clearTimeout(fxClearTimerRef.current);
    if (nextFx.banner || nextFx.shakeSeat || nextFx.drawTo) {
      const clearSeq = nextFx.seq;
      fxClearTimerRef.current = window.setTimeout(() => {
        setFx((cur) => (cur.seq === clearSeq ? { ...cur, banner: null, shakeSeat: null, drawTo: null, drawCount: 0 } : cur));
        fxClearTimerRef.current = null;
      }, 1250);
    }
    if (broadcastOnline) sendWorldEvent("playroom_uno", { type: "state", state: next });
  }, [currentUserId, sendWorldEvent]);

  const broadcastState = useCallback((next: UnoMatchState) => applyMatchTransition(next, setupModeRef.current === "online"), [applyMatchTransition]);

  // Always listen for open online UNO tables; reconcile deterministically & migrate host on leave.
  useEffect(() => {
    sendWorldEvent("playroom_uno", { type: "ping", from: currentUserId });
    return subscribeWorldEvent("playroom_uno", (msg) => {
      const kind = msg.type;
      const cur = matchRef.current;
      const msgMatchId = typeof msg.matchId === "string" ? msg.matchId : null;
      if (setupModeRef.current !== "online") {
        if (kind === "state" && msg.state && typeof msg.state === "object") {
          const inc = msg.state as UnoMatchState;
          if (inc.status === "lobby" && inc.players.length < 4 && inc.hostId !== currentUserId) setOpenOnlineMatch(inc);
          else setOpenOnlineMatch((p) => (p?.matchId === inc.matchId ? null : p));
        } else if (kind === "leave" && msgMatchId) {
          setOpenOnlineMatch((p) => (p?.matchId === msgMatchId ? null : p));
        }
        return;
      }
      if (kind === "ping" && cur.hostId === currentUserId) {
        sendWorldEvent("playroom_uno", { type: "state", state: cur });
      } else if (kind === "state" && msg.state && typeof msg.state === "object") {
        const inc = msg.state as UnoMatchState;
        if (!shouldAdoptRemoteLobby(toUnoLobbyMeta(cur), toUnoLobbyMeta(inc))) return;
        applyMatchTransition(inc, false);
        if (inc.status === "lobby" && inc.players.length < 4 && !inc.players.some((p) => p.id === currentUserId)) {
          sendWorldEvent("playroom_uno", { type: "join", matchId: inc.matchId, userId: currentUserId, name: currentUserName });
        }
      } else if (kind === "leave" && typeof msg.userId === "string") {
        if (msgMatchId && msgMatchId !== cur.matchId) return;
        const next = leaveUnoPlayer(cur, msg.userId);
        if (next !== cur) applyMatchTransition(next, next.hostId === currentUserId);
      } else if (cur.hostId !== currentUserId || (msgMatchId && msgMatchId !== cur.matchId)) {
        return;
      } else if (kind === "join" && typeof msg.userId === "string") {
        broadcastState(addUnoSeat(cur, { id: msg.userId, name: typeof msg.name === "string" ? msg.name : "Intern", isBot: false }));
      } else if (kind === "play" && typeof msg.userId === "string" && typeof msg.cardId === "string") {
        broadcastState(playUnoCard(cur, msg.userId, msg.cardId, msg.color as UnoColor | undefined));
      } else if (kind === "draw" && typeof msg.userId === "string") {
        broadcastState(drawUnoCard(cur, msg.userId));
      } else if (kind === "uno" && typeof msg.userId === "string") {
        broadcastState(callUnoOrCatch(cur, msg.userId));
      }
    });
  }, [applyMatchTransition, broadcastState, currentUserId, currentUserName, sendWorldEvent, setupMode, subscribeWorldEvent]);

  const isHost = setupMode === "solo" || match.hostId === currentUserId;
  const currentActor = match.players[match.currentTurnIdx] ?? null;

  useEffect(() => {
    if (match.status !== "playing" || !isHost || !currentActor?.isBot) return;
    const isPracticing = practice.isPracticing;
    const delayMs = isPracticing ? 1050 : uiFx.cardFlightAnim ? 820 : 620;
    const timer = window.setTimeout(() => {
      const cur = matchRef.current;
      const move = chooseBotUnoMove(cur, { gentle: isPracticing });
      if (move.action === "play") playWorldChime(640);
      broadcastState(
        move.action === "play"
          ? playUnoCard(cur, currentActor.id, move.cardId, move.chosenColor)
          : drawUnoCard(cur, currentActor.id),
      );
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [match.status, match.turnSeq, isHost, currentActor, broadcastState, uiFx.cardFlightAnim, practice.isPracticing]);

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
    else sendWorldEvent("playroom_uno", { ...payload, matchId: match.matchId });
  }

  function handleSelectSetupMode(nextMode: UnoSetupMode) {
    if (setupMode === "online" && nextMode === "solo") {
      sendWorldEvent("playroom_uno", { type: "leave", matchId: match.matchId, userId: currentUserId });
    }
    setSetupMode(nextMode);
    setPendingWildCardId(null);
    const fresh = createUnoLobby(currentUserId, currentUserName);
    matchRef.current = fresh;
    setMatch(fresh);
    setFx(EMPTY_UNO_FX);
    if (nextMode === "online") {
      setOpenOnlineMatch(null);
      sendWorldEvent("playroom_uno", { type: "ping", from: currentUserId });
      sendWorldEvent("playroom_uno", { type: "state", state: fresh });
    }
  }

  function handleJoinOpenOnline() {
    if (!openOnlineMatch) return;
    const target = openOnlineMatch;
    setOpenOnlineMatch(null);
    setupModeRef.current = "online";
    setSetupMode("online");
    matchRef.current = target;
    setMatch(target);
    sendWorldEvent("playroom_uno", { type: "join", matchId: target.matchId, userId: currentUserId, name: currentUserName });
  }

  function handleBackToSetup() {
    setPendingWildCardId(null);
    const fresh = createUnoLobby(currentUserId, currentUserName);
    matchRef.current = fresh;
    setMatch(fresh);
    setFx(EMPTY_UNO_FX);
    if (setupMode === "online" && isHost) {
      sendWorldEvent("playroom_uno", { type: "state", state: fresh });
    }
  }

  function handleAddBot() {
    if (!isHost || match.players.length >= 4) return;
    broadcastState(addUnoSeat(match, { id: `bot-${Date.now().toString(36).slice(-4)}-${match.players.length}`, name: pickNextUnoBotName(match.players), isBot: true }));
  }

  function handleStartPractice() {
    setPendingWildCardId(null);
    setSetupMode("solo");
    playWorldChime(660);
    const demo = startUnoMatch(createUnoLobby(currentUserId, currentUserName), Math.random, { handSize: 7, targetSeats: 2 });
    applyMatchTransition(demo, false);
    practice.startPractice("uno");
  }

  function handleFinishPractice(showNext: boolean) {
    practice.finishPractice(showNext);
    handleDealMatch(true);
  }

  function handleDealMatch(skipAutoPractice = false) {
    if (!isHost) return;
    setPendingWildCardId(null);
    playWorldChime(660);
    const base = setupMode === "solo" ? createUnoLobby(currentUserId, currentUserName) : match;
    broadcastState(startUnoMatch(base, Math.random, { handSize, targetSeats: setupMode === "solo" ? soloSeats : 2 }));
    if (!skipAutoPractice && setupMode === "solo") practice.triggerIfFirstTime("uno");
  }

  function handleCardClick(card: UnoCard) {
    if (!isMyTurn || !canPlayUnoCard(card, topCard, match.activeColor)) return;
    if (card.color === "wild") { setPendingWildCardId(card.id); return; }
    playWorldChime(740);
    practice.recordAction("play");
    sendOrApply((c) => playUnoCard(c, currentUserId, card.id), { type: "play", userId: currentUserId, cardId: card.id });
  }

  function handleConfirmWild(color: UnoColor) {
    if (!pendingWildCardId) return;
    const cid = pendingWildCardId;
    setPendingWildCardId(null);
    playWorldChime(880);
    practice.recordAction("play");
    sendOrApply((c) => playUnoCard(c, currentUserId, cid, color), { type: "play", userId: currentUserId, cardId: cid, color });
  }

  function handleDraw() {
    if (!isMyTurn) return;
    setPendingWildCardId(null);
    playWorldChime(460);
    practice.recordAction("draw");
    sendOrApply((c) => drawUnoCard(c, currentUserId), { type: "draw", userId: currentUserId });
  }

  function handleCallUno() {
    playWorldChime(980);
    practice.recordAction("uno");
    sendOrApply((c) => callUnoOrCatch(c, currentUserId), { type: "uno", userId: currentUserId });
  }

  const renderSeat = (opp: UnoPlayer | null | undefined, pos: "top" | "left" | "right") =>
    opp ? <UnoOpponentSeat player={opp} position={pos} isActive={match.status === "playing" && currentActor?.id === opp.id} canCatch={catchableOpponent?.id === opp.id} isShaking={fx.shakeSeat === pos} uiFx={uiFx} onCatch={handleCallUno} /> : null;

  return (
    <div role="dialog" aria-modal="true" aria-label="UNO Card Table" className={cn("fixed inset-0 z-50 flex items-center justify-center p-1.5 sm:p-4 [@media(max-height:520px)]:p-1", uiFx.scrimClass)} onClick={onClose}>
      <div
        className={cn(
          "relative flex h-[min(95dvh,680px)] w-full max-w-[960px] flex-col overflow-hidden rounded-[22px] border-[6px] border-[#4A2B17] bg-[#0B4F37] text-white [@media(max-height:520px)]:h-[97dvh] [@media(max-height:520px)]:rounded-xl [@media(max-height:520px)]:border-[3px]",
          uiFx.cardShadows && "shadow-[0_24px_64px_rgba(0,0,0,0.72),inset_0_0_0_2px_rgba(255,215,140,0.18)]",
        )}
        style={{ backgroundImage: uiFx.quality === "potato" ? undefined : FELT_BG }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient Active-Color Tabletop Glow (Balanced & High tiers only) */}
        {uiFx.ambientGlow && match.status === "playing" ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              background: `radial-gradient(circle at 50% 46%, ${activeColorPal.glow} 0%, transparent 56%)`,
              opacity: uiFx.quality === "high" ? 0.34 : 0.2,
            }}
          />
        ) : null}

        <div aria-hidden="true" className="pointer-events-none absolute inset-4 rounded-[14px] border border-dashed border-amber-200/15" />
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[46%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center opacity-[0.09] select-none">
          <span className="font-mono text-[10px] font-bold tracking-[0.38em] text-amber-200 uppercase">OJT STUDIO</span>
          <span className="-rotate-12 font-sans text-6xl font-black italic tracking-tight text-white sm:text-7xl">UNO</span>
        </div>

        {/* Top Bar */}
        <header className="relative z-20 flex shrink-0 items-center justify-between gap-2 px-3 pt-2.5 sm:px-4 sm:pt-3 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:pt-1.5">
          <div className="flex min-w-0 items-center gap-2">
            <div className={cn("inline-flex items-center gap-1.5 rounded-full border border-amber-300/45 bg-black/55 px-2.5 py-1 font-mono text-xs font-black tabular-nums text-amber-200", uiFx.backdropBlur && "backdrop-blur-xs")}>
              <Clock className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>{formatUnoClock(elapsedSec)}</span>
            </div>
            <span className="hidden max-w-[300px] truncate rounded-full bg-black/40 px-3 py-1 font-mono text-[11px] text-emerald-100/90 sm:inline-block">{match.lastAction}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {match.status !== "lobby" ? (
              <button
                type="button"
                onClick={handleBackToSetup}
                className="inline-flex h-7 items-center gap-1 rounded-full border border-white/20 bg-black/45 px-2.5 font-mono text-[10px] font-bold text-white/90 hover:bg-white/15"
              >
                <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                Setup
              </button>
            ) : null}
            <MinigameTutorialButton
              onClick={setupMode === "online" && match.status === "playing" ? () => practice.openControlsSheet("uno") : handleStartPractice}
              label="Practice"
            />
            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 font-mono text-[10.5px] font-bold text-emerald-100">
              {setupMode === "online" && humanCount > 1 ? <Users className="h-3 w-3 text-emerald-300" aria-hidden="true" /> : <Bot className="h-3 w-3 text-amber-300" aria-hidden="true" />}
              {setupMode === "online" ? `Online · ${match.players.length}/4` : `Solo · ${match.status === "lobby" ? soloSeats : match.players.length}P`}
            </span>
            <button type="button" onClick={onClose} aria-label="Leave UNO table" className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white transition-colors hover:bg-red-600/80">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Main Tabletop */}
        <WorldPracticeOverlays
          practice={practice.practice} controlsModalId={practice.controlsModalId} uiFx={uiFx} placement="inline"
          onFinish={handleFinishPractice} onReplay={practice.replayPractice}
          onOpenControls={practice.openControlsSheet} onCloseControls={practice.closeControlsSheet}
        />
        <div className="relative flex min-h-0 flex-1 flex-col justify-between px-2.5 pb-2.5 pt-1 sm:px-5 sm:pb-4">
          {match.status === "lobby" ? (
            <UnoPreMatchSetup
              match={match} setupMode={setupMode} soloSeats={soloSeats} handSize={handSize}
              isHost={isHost} selfJoined={Boolean(selfPlayer)} openOnlineMatch={openOnlineMatch} uiFx={uiFx}
              onSelectMode={handleSelectSetupMode} onSelectSoloSeats={setSoloSeats} onSelectHandSize={setHandSize}
              onJoinOpenOnline={handleJoinOpenOnline}
              onJoinTable={() => sendOrApply((c) => addUnoSeat(c, { id: currentUserId, name: currentUserName, isBot: false }), { type: "join", userId: currentUserId, name: currentUserName })}
              onAddBot={handleAddBot} onRemoveBot={(id) => broadcastState(removeUnoSeat(match, id))} onDealMatch={() => handleDealMatch()}
            />
          ) : (
            <>
              <UnoTableFxOverlay fx={fx} uiFx={uiFx} isFinished={match.status === "finished"} />

              {/* Upper Row: Draw Pile + Top Opponent */}
              <div className="relative z-10 flex min-h-[78px] items-start justify-center sm:min-h-[92px] [@media(max-height:520px)]:min-h-[52px]">
                <div className="absolute left-1 top-1 flex flex-col items-center sm:left-4 sm:top-2 [@media(max-height:520px)]:left-2 [@media(max-height:520px)]:top-0">
                  {isMyTurn ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mb-1 inline-flex h-5 w-5 rounded-sm rotate-45 border border-amber-100 bg-amber-400 [@media(max-height:520px)]:mb-0.5 [@media(max-height:520px)]:h-3.5 [@media(max-height:520px)]:w-3.5",
                        uiFx.microMotion && "animate-bounce",
                        uiFx.ambientGlow && "shadow-[0_0_12px_rgba(250,204,21,0.85)]",
                        !hasPlayableCard && "scale-110",
                      )}
                    />
                  ) : <span className="mb-1 h-5" aria-hidden="true" />}
                  <button
                    type="button"
                    disabled={!isMyTurn}
                    onClick={handleDraw}
                    aria-label={`Draw card (${match.drawPile.length} left)`}
                    className={cn(
                      "relative -rotate-12 focus-visible:outline-none",
                      uiFx.microMotion && "transition-transform duration-150",
                      isMyTurn ? "cursor-pointer hover:-translate-y-1 hover:scale-105 active:scale-95" : "cursor-not-allowed opacity-80",
                    )}
                  >
                    <span className="pointer-events-none absolute inset-0 translate-x-[5px] translate-y-[5px] rounded-[8px] bg-white/80" />
                    <span className="pointer-events-none absolute inset-0 translate-x-[2.5px] translate-y-[2.5px] rounded-[8px] bg-zinc-200" />
                    <UnoCardBack size="sm" uiFx={uiFx} className={cn(isMyTurn && !hasPlayableCard && "ring-2 ring-amber-300")} />
                    <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rotate-12 rounded-full border border-white/30 bg-zinc-950/95 px-1.5 py-0.5 font-mono text-[9.5px] font-black tabular-nums text-amber-200">{match.drawPile.length}</span>
                  </button>
                </div>
                {renderSeat(topOpp, "top")}
              </div>

              {/* Middle Arena: Left Seat + Direction Ring & Animated Discard Pile + Right Seat */}
              <div className="relative flex flex-1 items-center justify-between gap-2 py-1">
                <div className="z-10 w-[86px] shrink-0 sm:w-[132px]">{renderSeat(leftOpp, "left")}</div>
                <div className="relative flex flex-1 flex-col items-center justify-center">
                  <UnoDirectionRing activeColor={match.activeColor} direction={match.direction} reverseSeq={fx.reverseSeq} uiFx={uiFx} />
                  <div
                    key={uiFx.cardFlightAnim ? `stack-${fx.seq}` : "stack-static"}
                    className={cn(
                      "relative flex h-[116px] w-[104px] items-center justify-center sm:h-[146px] sm:w-[126px] [@media(max-height:520px)]:h-[82px] [@media(max-height:520px)]:w-[74px]",
                      uiFx.cardFlightAnim && fx.playFrom && "uno-discard-land",
                    )}
                  >
                    {recentDiscards.map((card, i) => {
                      const isTop = i === recentDiscards.length - 1;
                      const shiftX = isTop ? 0 : (i - 1) * 7;
                      const shiftY = isTop ? 0 : i === 0 ? 5 : -4;
                      const rot = hashUnoCardAngle(card.id, i);
                      const flyThis = isTop && uiFx.cardFlightAnim && fx.playFrom && fx.playCardId === card.id;
                      return (
                        <div
                          key={card.id}
                          style={
                            flyThis
                              ? ({
                                  zIndex: i + 2,
                                  "--uno-dur": `${uiFx.flightDurationMs}ms`,
                                  "--uno-end-rot": `${rot}deg`,
                                } as CSSProperties)
                              : { transform: `translate(${shiftX}px, ${shiftY}px) rotate(${rot}deg)`, zIndex: i + 1 }
                          }
                          className={cn("absolute", flyThis ? `uno-fly-${fx.playFrom}` : isTop && "scale-[1.03]")}
                        >
                          <UnoCardFace card={card} size="md" uiFx={uiFx} />
                        </div>
                      );
                    })}
                  </div>
                  <div className={cn("relative z-10 mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-3 py-0.5 font-mono text-[10.5px] font-bold", uiFx.backdropBlur && "backdrop-blur-xs")}>
                    <span className="h-2.5 w-2.5 rounded-full ring-1 ring-white/70" style={{ backgroundColor: activeColorPal.fill }} />
                    <span className="uppercase">{activeColorPal.label}</span>
                    <span className="text-white/40">·</span>
                    <span className="text-emerald-200">{match.direction === 1 ? "CW" : "CCW"}</span>
                  </div>
                </div>
                <div className="z-10 flex w-[86px] shrink-0 justify-end sm:w-[132px]">{renderSeat(rightOpp, "right")}</div>
              </div>

              <UnoBottomHandTray
                match={match} selfPlayer={selfPlayer} currentUserName={currentUserName} currentActorName={currentActor?.name ?? "Opponent"}
                topCard={topCard} isMyTurn={isMyTurn} hasPlayableCard={hasPlayableCard} canShoutUno={canShoutUno}
                hasCatchableOpponent={Boolean(catchableOpponent)} dealSeq={fx.dealSeq} isShaking={fx.shakeSeat === "bottom"}
                uiFx={uiFx} onPlayCard={handleCardClick} onCallUno={handleCallUno}
              />
            </>
          )}
        </div>

        {pendingWildCardId ? <UnoWildColorWheel uiFx={uiFx} onSelect={handleConfirmWild} onCancel={() => setPendingWildCardId(null)} /> : null}

        {match.status === "finished" ? (
          <UnoFinishedOverlay match={match} isHost={isHost} uiFx={uiFx} onPlayAgain={() => handleDealMatch()} onBackToSetup={handleBackToSetup} onClose={onClose} />
        ) : null}
      </div>
    </div>
  );
}
