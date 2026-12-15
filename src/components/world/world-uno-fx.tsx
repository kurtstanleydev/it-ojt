"use client";

import { Bot, Clock, SlidersHorizontal, Users, X } from "lucide-react";
import type { CSSProperties } from "react";
import { MinigameTutorialButton } from "@/components/world/world-minigame-tutorial";
import { UNO_CARD_PALETTE, UnoCardBack } from "@/components/world/world-uno-card";
import type { UnoCard, UnoColor, UnoMatchState, UnoPlayer } from "@/lib/world/games/uno-engine";
import type { ComparableLobbyMeta } from "@/lib/world/games/multiplayer-sync";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const UNO_BOT_NAMES = ["Kuya Bot", "Ate Bot", "Intern Bot"] as const;

export function pickNextUnoBotName(players: readonly UnoPlayer[]): string {
  const taken = new Set(players.map((p) => p.name));
  return UNO_BOT_NAMES.find((n) => !taken.has(n)) ?? `Bot ${players.length + 1}`;
}

export function hashUnoCardAngle(cardId: string, layerIdx: number): number {
  let h = layerIdx * 17;
  for (let i = 0; i < cardId.length; i += 1) h = (h * 31 + cardId.charCodeAt(i)) | 0;
  const tilt = (Math.abs(h) % 21) - 10;
  return tilt === 0 ? (layerIdx % 2 === 0 ? -5 : 5) : tilt;
}

export function formatUnoClock(totalSec: number): string {
  return `${String(Math.floor(totalSec / 60)).padStart(2, "0")}:${String(totalSec % 60).padStart(2, "0")}`;
}

export function toUnoLobbyMeta(s: UnoMatchState): ComparableLobbyMeta {
  return {
    matchId: s.matchId,
    hostId: s.hostId,
    status: s.status,
    seq: s.turnSeq,
    humanCount: s.players.filter((p) => !p.isBot).length,
  };
}

export type UnoSeatPos = "bottom" | "left" | "top" | "right";
export type UnoSetupMode = "solo" | "online";

export interface UnoFxState {
  seq: number;
  playFrom: UnoSeatPos | null;
  playCardId: string | null;
  drawTo: UnoSeatPos | null;
  drawCount: number;
  banner: {
    text: string;
    sub?: string;
    tone: UnoColor | "gold" | "crimson";
  } | null;
  shakeSeat: UnoSeatPos | null;
  reverseSeq: number;
  dealSeq: number;
}

export const EMPTY_UNO_FX: UnoFxState = {
  seq: 0,
  playFrom: null,
  playCardId: null,
  drawTo: null,
  drawCount: 0,
  banner: null,
  shakeSeat: null,
  reverseSeq: 0,
  dealSeq: 0,
};

const CONFETTI_PIECES = [
  { left: "10%", color: "#E52521", delay: "0ms", cx: "-28px" },
  { left: "18%", color: "#F5B700", delay: "120ms", cx: "24px" },
  { left: "26%", color: "#2EA043", delay: "60ms", cx: "-18px" },
  { left: "34%", color: "#0072CE", delay: "180ms", cx: "32px" },
  { left: "42%", color: "#FACC15", delay: "40ms", cx: "-24px" },
  { left: "50%", color: "#E52521", delay: "140ms", cx: "16px" },
  { left: "58%", color: "#2EA043", delay: "80ms", cx: "-30px" },
  { left: "66%", color: "#0072CE", delay: "200ms", cx: "22px" },
  { left: "74%", color: "#F5B700", delay: "30ms", cx: "-16px" },
  { left: "82%", color: "#E52521", delay: "160ms", cx: "28px" },
  { left: "90%", color: "#2EA043", delay: "90ms", cx: "-22px" },
  { left: "22%", color: "#0072CE", delay: "260ms", cx: "18px" },
  { left: "46%", color: "#F5B700", delay: "290ms", cx: "-26px" },
  { left: "70%", color: "#E52521", delay: "240ms", cx: "26px" },
] as const;

export function resolveUnoSeatPosMap(
  players: readonly UnoPlayer[],
  currentUserId: string,
): Map<string, UnoSeatPos> {
  const map = new Map<string, UnoSeatPos>();
  if (players.length === 0) return map;
  const selfIdx = players.findIndex((p) => p.id === currentUserId);
  const anchor = selfIdx >= 0 ? selfIdx : 0;
  map.set(players[anchor]!.id, "bottom");

  const opps: UnoPlayer[] = [];
  for (let step = 1; step < players.length; step += 1) {
    const opp = players[(anchor + step) % players.length];
    if (opp) opps.push(opp);
  }
  if (opps.length === 1) {
    map.set(opps[0]!.id, "top");
  } else if (opps.length === 2) {
    map.set(opps[0]!.id, "left");
    map.set(opps[1]!.id, "right");
  } else if (opps.length >= 3) {
    map.set(opps[0]!.id, "left");
    map.set(opps[1]!.id, "top");
    map.set(opps[2]!.id, "right");
  }
  return map;
}

export function deriveUnoTransitionFx(
  prev: UnoMatchState,
  next: UnoMatchState,
  currentUserId: string,
  prevFx: UnoFxState,
): UnoFxState {
  if (next.turnSeq === prev.turnSeq && next.status === prev.status) return prevFx;
  const seatMap = resolveUnoSeatPosMap(next.players, currentUserId);
  const seq = prevFx.seq + 1;

  if (prev.status !== "playing" && next.status === "playing") {
    return {
      ...EMPTY_UNO_FX,
      seq,
      dealSeq: prevFx.dealSeq + 1,
      banner: {
        text: "CARDS DEALT!",
        sub: `${next.players[next.currentTurnIdx]?.name ?? "First"} to play`,
        tone: "gold",
      },
    };
  }

  let actorId: string | null = null;
  let gainedId: string | null = null;
  let gainedCount = 0;
  for (const np of next.players) {
    const pp = prev.players.find((p) => p.id === np.id);
    if (!pp) continue;
    const diff = np.hand.length - pp.hand.length;
    if (diff < 0) actorId = np.id;
    if (diff > gainedCount) {
      gainedCount = diff;
      gainedId = np.id;
    }
  }

  const prevTop = prev.discardPile[prev.discardPile.length - 1];
  const nextTop: UnoCard | undefined = next.discardPile[next.discardPile.length - 1];
  const cardPlayed = Boolean(nextTop && nextTop.id !== prevTop?.id);
  const playFrom = cardPlayed && actorId ? (seatMap.get(actorId) ?? "top") : null;
  const drawTo = gainedId && gainedCount > 0 ? (seatMap.get(gainedId) ?? "top") : null;

  let banner: UnoFxState["banner"] = null;
  let shakeSeat: UnoSeatPos | null = null;
  let reverseSeq = prevFx.reverseSeq;

  if (next.status === "finished" && prev.status !== "finished") {
    const winName = next.players.find((p) => p.id === next.winnerId)?.name ?? "Player";
    banner = { text: `${winName.toUpperCase()} WINS!`, tone: "gold" };
  } else if (cardPlayed && nextTop) {
    if (nextTop.value === "reverse") {
      reverseSeq += 1;
      banner = {
        text: "REVERSE!",
        sub: next.players.length === 2 ? "Extra turn" : next.direction === 1 ? "Clockwise" : "Counter-CW",
        tone: next.activeColor,
      };
    } else if (nextTop.value === "skip") {
      const prevActorIdx = prev.currentTurnIdx;
      const skippedIdx = (((prevActorIdx + prev.direction) % next.players.length) + next.players.length) % next.players.length;
      const skipped = next.players[skippedIdx];
      shakeSeat = skipped ? (seatMap.get(skipped.id) ?? null) : null;
      banner = { text: "SKIPPED!", sub: skipped?.name, tone: next.activeColor };
    } else if (nextTop.value === "draw2") {
      shakeSeat = drawTo;
      banner = { text: "+2 CARDS!", sub: next.players.find((p) => p.id === gainedId)?.name, tone: next.activeColor };
    } else if (nextTop.value === "wild4") {
      shakeSeat = drawTo;
      banner = { text: "WILD +4!", sub: UNO_CARD_PALETTE[next.activeColor].label.toUpperCase(), tone: next.activeColor };
    } else if (nextTop.value === "wild") {
      banner = { text: `WILD · ${UNO_CARD_PALETTE[next.activeColor].label.toUpperCase()}`, tone: next.activeColor };
    }
  } else if (/shouted UNO!/i.test(next.lastAction)) {
    banner = { text: "UNO!", sub: next.lastAction.replace(/\s*shouted UNO!/i, ""), tone: "crimson" };
  } else if (/Caught /i.test(next.lastAction)) {
    shakeSeat = drawTo;
    banner = { text: "CAUGHT +2!", sub: next.players.find((p) => p.id === gainedId)?.name, tone: "crimson" };
  }

  return {
    seq,
    playFrom,
    playCardId: cardPlayed && nextTop ? nextTop.id : null,
    drawTo,
    drawCount: Math.min(4, gainedCount),
    banner,
    shakeSeat,
    reverseSeq,
    dealSeq: prevFx.dealSeq,
  };
}

const BANNER_TONES: Record<UnoColor | "gold" | "crimson", string> = {
  red: "border-red-300/75 bg-red-600/95 text-white",
  yellow: "border-amber-200 bg-amber-400 text-zinc-950",
  green: "border-emerald-300/75 bg-emerald-600/95 text-white",
  blue: "border-sky-300/75 bg-blue-600/95 text-white",
  gold: "border-amber-200 bg-amber-400 text-zinc-950",
  crimson: "border-amber-200 bg-red-600 text-amber-100",
};

export function UnoTableFxOverlay({
  fx,
  uiFx,
  isFinished,
}: {
  fx: UnoFxState;
  uiFx: WorldUiFxProfile;
  isFinished: boolean;
}) {
  return (
    <>
      {uiFx.cardFlightAnim && fx.drawTo && fx.drawCount > 0 ? (
        <div
          key={`draw-${fx.seq}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-25 flex items-center justify-center overflow-hidden"
        >
          {Array.from({ length: fx.drawCount }, (_, idx) => (
            <div
              key={idx}
              style={
                {
                  "--uno-dur": `${Math.max(200, uiFx.flightDurationMs)}ms`,
                  animationDelay: `${idx * 65}ms`,
                } as CSSProperties
              }
              className={cn("absolute", `uno-draw-${fx.drawTo}`)}
            >
              <UnoCardBack size="sm" uiFx={uiFx} />
            </div>
          ))}
        </div>
      ) : null}

      {fx.banner ? (
        <div
          key={`banner-${fx.seq}`}
          aria-live="polite"
          className="pointer-events-none absolute inset-x-0 top-[24%] z-30 flex justify-center px-3"
        >
          <div
            className={cn(
              "inline-flex flex-col items-center rounded-2xl border-2 px-4 py-1.5 text-center",
              uiFx.cardShadows && "shadow-2xl",
              uiFx.microMotion && "uno-action-pop",
              BANNER_TONES[fx.banner.tone],
            )}
          >
            <span className="font-sans text-sm font-black italic tracking-wide sm:text-base">
              {fx.banner.text}
            </span>
            {fx.banner.sub ? (
              <span className="font-mono text-[10px] font-bold tracking-wider uppercase opacity-90">
                {fx.banner.sub}
              </span>
            ) : null}
          </div>
        </div>
      ) : null}

      {false && isFinished && uiFx.celebrationParticles ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-28 overflow-hidden">
          {CONFETTI_PIECES.map((c, idx) => (
            <span
              key={idx}
              style={
                {
                  left: c.left,
                  top: "6%",
                  backgroundColor: c.color,
                  animationDelay: c.delay,
                  "--uno-cx": c.cx,
                } as CSSProperties
              }
              className="uno-confetti absolute h-3 w-2 rounded-[2px]"
            />
          ))}
        </div>
      ) : null}
    </>
  );
}

export function UnoTableHeader({
  elapsedSec,
  lastAction,
  status,
  setupMode,
  soloSeats,
  playersCount,
  humanCount,
  uiFx,
  onBackToSetup,
  onPractice,
  onClose,
}: {
  elapsedSec: number;
  lastAction: string;
  status: UnoMatchState["status"];
  setupMode: UnoSetupMode;
  soloSeats: 2 | 3 | 4;
  playersCount: number;
  humanCount: number;
  uiFx: WorldUiFxProfile;
  onBackToSetup: () => void;
  onPractice: () => void;
  onClose: () => void;
}) {
  return (
    <header className="relative z-20 flex shrink-0 items-center justify-between gap-2 px-3 pt-2.5 sm:px-4 sm:pt-3 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:pt-1.5">
      <div className="flex min-w-0 items-center gap-2">
        <div className={cn("inline-flex items-center gap-1.5 rounded-full border border-amber-300/45 bg-black/55 px-2.5 py-1 font-mono text-xs font-black tabular-nums text-amber-200", uiFx.backdropBlur && "backdrop-blur-xs")}>
          <Clock className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          <span>{formatUnoClock(elapsedSec)}</span>
        </div>
        <span className="hidden max-w-[300px] truncate rounded-full bg-black/40 px-3 py-1 font-mono text-[11px] text-emerald-100/90 sm:inline-block">{lastAction}</span>
      </div>
      <div className="flex items-center gap-1.5">
        {status !== "lobby" ? (
          <button
            type="button"
            onClick={onBackToSetup}
            className="inline-flex h-7 items-center gap-1 rounded-full border border-white/20 bg-black/45 px-2.5 font-mono text-[10px] font-bold text-white/90 hover:bg-white/15"
          >
            <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
            Setup
          </button>
        ) : null}
        <MinigameTutorialButton onClick={onPractice} label="Practice" />
        <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 font-mono text-[10.5px] font-bold text-emerald-100">
          {setupMode === "online" && humanCount > 1 ? <Users className="h-3 w-3 text-emerald-300" aria-hidden="true" /> : <Bot className="h-3 w-3 text-amber-300" aria-hidden="true" />}
          {setupMode === "online" ? `Online · ${playersCount}/4` : `Solo · ${status === "lobby" ? soloSeats : playersCount}P`}
        </span>
        <button type="button" onClick={onClose} aria-label="Leave UNO table" className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white transition-colors hover:bg-red-600/80">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}

export function UnoDrawPileButton({
  isMyTurn,
  hasPlayableCard,
  drawCount,
  uiFx,
  onDraw,
}: {
  isMyTurn: boolean;
  hasPlayableCard: boolean;
  drawCount: number;
  uiFx: WorldUiFxProfile;
  onDraw: () => void;
}) {
  return (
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
      ) : (
        <span className="mb-1 h-5" aria-hidden="true" />
      )}
      <button
        type="button"
        disabled={!isMyTurn}
        onClick={onDraw}
        aria-label={`Draw card (${drawCount} left)`}
        className={cn(
          "relative -rotate-12 focus-visible:outline-none",
          uiFx.microMotion && "transition-transform duration-150",
          isMyTurn ? "cursor-pointer hover:-translate-y-1 hover:scale-105 active:scale-95" : "cursor-not-allowed opacity-80",
        )}
      >
        <span className="pointer-events-none absolute inset-0 translate-x-[5px] translate-y-[5px] rounded-[8px] bg-white/80" />
        <span className="pointer-events-none absolute inset-0 translate-x-[2.5px] translate-y-[2.5px] rounded-[8px] bg-zinc-200" />
        <UnoCardBack size="sm" uiFx={uiFx} className={cn(isMyTurn && !hasPlayableCard && "ring-2 ring-amber-300")} />
        <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rotate-12 rounded-full border border-white/30 bg-zinc-950/95 px-1.5 py-0.5 font-mono text-[9.5px] font-black tabular-nums text-amber-200">
          {drawCount}
        </span>
      </button>
    </div>
  );
}
