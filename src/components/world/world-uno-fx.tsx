"use client";

import { Clock, Menu, X } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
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

/** Readable, smooth UNO card-flight duration scaled by GPU tier (never frantic). */
export function resolveUnoFlightMs(uiFx: WorldUiFxProfile): number {
  if (!uiFx.cardFlightAnim) return 0;
  if (uiFx.quality === "high") return 600;
  if (uiFx.quality === "balanced") return 540;
  return 440;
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

export interface UnoPlayOrigin {
  dx: number;
  dy: number;
  rot: number;
}

export function computeUnoCardOrigin(
  sourceEl: HTMLElement | null,
  targetEl: HTMLElement | null,
): UnoPlayOrigin | null {
  if (!sourceEl || !targetEl) return null;
  const src = sourceEl.getBoundingClientRect();
  const dst = targetEl.getBoundingClientRect();
  const rawDx = src.left + src.width / 2 - (dst.left + dst.width / 2);
  const rawDy = src.top + src.height / 2 - (dst.top + dst.height / 2);
  const dx = Math.max(-320, Math.min(320, Math.round(rawDx)));
  const dy = Math.max(-240, Math.min(280, Math.round(rawDy)));
  const rot = Math.max(-22, Math.min(22, Math.round(dx * 0.08)));
  return { dx, dy, rot };
}

export interface UnoFxState {
  seq: number;
  playFrom: UnoSeatPos | null;
  playCardId: string | null;
  playOrigin: UnoPlayOrigin | null;
  drawTo: UnoSeatPos | null;
  drawCount: number;
  newlyDrawnIds: ReadonlySet<string>;
  banner: {
    text: string;
    sub?: string;
    tone: UnoColor | "gold" | "crimson";
  } | null;
  shakeSeat: UnoSeatPos | null;
  seatTag: { seat: UnoSeatPos; text: string } | null;
  reverseSeq: number;
  dealSeq: number;
}

export const EMPTY_UNO_FX: UnoFxState = {
  seq: 0,
  playFrom: null,
  playCardId: null,
  playOrigin: null,
  drawTo: null,
  drawCount: 0,
  newlyDrawnIds: new Set<string>(),
  banner: null,
  shakeSeat: null,
  seatTag: null,
  reverseSeq: 0,
  dealSeq: 0,
};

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
  playOrigin: UnoPlayOrigin | null = null,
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

  const newlyDrawnIds = new Set<string>();
  const prevSelf = prev.players.find((p) => p.id === currentUserId);
  const nextSelf = next.players.find((p) => p.id === currentUserId);
  if (prevSelf && nextSelf && nextSelf.hand.length > prevSelf.hand.length) {
    const prevIds = new Set(prevSelf.hand.map((c) => c.id));
    for (const c of nextSelf.hand) {
      if (!prevIds.has(c.id)) newlyDrawnIds.add(c.id);
    }
  }

  const prevTop = prev.discardPile[prev.discardPile.length - 1];
  const nextTop: UnoCard | undefined = next.discardPile[next.discardPile.length - 1];
  const cardPlayed = Boolean(nextTop && nextTop.id !== prevTop?.id);
  const playFrom = cardPlayed && actorId ? (seatMap.get(actorId) ?? "top") : null;
  const drawTo = gainedId && gainedCount > 0 ? (seatMap.get(gainedId) ?? "top") : null;

  let banner: UnoFxState["banner"] = null;
  let shakeSeat: UnoSeatPos | null = null;
  let seatTag: UnoFxState["seatTag"] = null;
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
      if (shakeSeat) seatTag = { seat: shakeSeat, text: "SKIP" };
      banner = { text: "SKIPPED!", sub: skipped?.name, tone: next.activeColor };
    } else if (nextTop.value === "draw2") {
      shakeSeat = drawTo;
      if (drawTo) seatTag = { seat: drawTo, text: "+2" };
      banner = { text: "+2 CARDS!", sub: next.players.find((p) => p.id === gainedId)?.name, tone: next.activeColor };
    } else if (nextTop.value === "wild4") {
      shakeSeat = drawTo;
      if (drawTo) seatTag = { seat: drawTo, text: "+4" };
      banner = { text: "WILD +4!", sub: UNO_CARD_PALETTE[next.activeColor].label.toUpperCase(), tone: next.activeColor };
    } else if (nextTop.value === "wild") {
      banner = { text: `WILD · ${UNO_CARD_PALETTE[next.activeColor].label.toUpperCase()}`, tone: next.activeColor };
    }
  } else if (/shouted UNO!/i.test(next.lastAction)) {
    banner = { text: "UNO!", sub: next.lastAction.replace(/\s*shouted UNO!/i, ""), tone: "crimson" };
  } else if (/Caught /i.test(next.lastAction)) {
    shakeSeat = drawTo;
    if (drawTo) seatTag = { seat: drawTo, text: "CAUGHT +2" };
    banner = { text: "CAUGHT +2!", sub: next.players.find((p) => p.id === gainedId)?.name, tone: "crimson" };
  }

  return {
    seq,
    playFrom,
    playCardId: cardPlayed && nextTop ? nextTop.id : null,
    playOrigin: playFrom === "bottom" ? playOrigin : null,
    drawTo,
    drawCount: Math.min(4, gainedCount),
    newlyDrawnIds,
    banner,
    shakeSeat,
    seatTag,
    reverseSeq,
    dealSeq: prevFx.dealSeq,
  };
}

const BANNER_TONES: Record<UnoColor | "gold" | "crimson", string> = {
  red: "border-red-300/80 bg-red-600/95 text-white",
  yellow: "border-amber-200 bg-amber-400 text-zinc-950",
  green: "border-emerald-300/80 bg-emerald-600/95 text-white",
  blue: "border-sky-300/80 bg-blue-600/95 text-white",
  gold: "border-amber-200 bg-amber-400 text-zinc-950",
  crimson: "border-amber-200 bg-red-600 text-amber-100",
};

export function UnoTableFxOverlay({
  fx,
  uiFx,
}: {
  fx: UnoFxState;
  uiFx: WorldUiFxProfile;
}) {
  const flightMs = resolveUnoFlightMs(uiFx);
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
                  "--uno-dur": `${flightMs}ms`,
                  animationDelay: `${idx * 95}ms`,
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
          className="pointer-events-none absolute inset-x-0 top-[22%] z-30 flex justify-center px-3"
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
    </>
  );
}

export function UnoTableHeader({
  clockKey,
  lastAction,
  status,
  uiFx,
  onOpenMenu,
  onPractice,
  onClose,
}: {
  clockKey: string;
  lastAction: string;
  status: UnoMatchState["status"];
  uiFx: WorldUiFxProfile;
  onOpenMenu: () => void;
  onPractice: () => void;
  onClose: () => void;
}) {
  const [clock, setClock] = useState<{ key: string; sec: number }>({ key: "", sec: 0 });
  useEffect(() => {
    if (!clockKey) return;
    const id = window.setInterval(
      () => setClock((p) => ({ key: clockKey, sec: p.key === clockKey ? p.sec + 1 : 1 })),
      1000,
    );
    return () => window.clearInterval(id);
  }, [clockKey]);
  const elapsedSec = clock.key === clockKey ? clock.sec : 0;

  return (
    <header className="relative z-20 flex shrink-0 items-center justify-between gap-2 px-3 pt-2.5 sm:px-4 sm:pt-3 [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:pt-1.5">
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
        <div className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-300/45 bg-black/55 px-2.5 py-1 font-mono text-xs font-black tabular-nums text-amber-200", uiFx.backdropBlur && "backdrop-blur-xs")}>
          <Clock className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          <span>{formatUnoClock(elapsedSec)}</span>
        </div>
        <span className="max-w-[165px] truncate rounded-full bg-black/40 px-2.5 py-1 font-mono text-[10px] text-emerald-100/90 sm:max-w-[300px] sm:px-3 sm:text-[11px]">
          {lastAction}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {status === "lobby" ? (
          <MinigameTutorialButton onClick={onPractice} label="Practice" />
        ) : (
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open UNO table menu"
            title="Table menu"
            className="inline-flex h-8 w-8 touch-manipulation items-center justify-center rounded-full border border-white/20 bg-black/45 text-white transition-[background-color,transform] duration-150 active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/15"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Leave UNO table"
          className="inline-flex h-8 w-8 touch-manipulation items-center justify-center rounded-full border border-white/20 bg-black/45 text-white transition-[background-color,transform] duration-150 active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-red-600/80"
        >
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
  const mustDraw = isMyTurn && !hasPlayableCard;
  return (
    <div className="absolute left-1.5 top-1 flex flex-col items-center sm:left-4 sm:top-2 [@media(max-height:520px)]:left-2 [@media(max-height:520px)]:top-0">
      <div className="mb-1 flex h-5 items-center justify-center [@media(max-height:520px)]:mb-0.5 [@media(max-height:520px)]:h-4">
        {mustDraw ? (
          <span
            className={cn(
              "rounded-full border border-amber-200 bg-amber-400 px-2 py-0.5 font-mono text-[9px] font-black tracking-wider text-zinc-950 uppercase",
              uiFx.microMotion && "uno-draw-nudge",
              uiFx.ambientGlow && "shadow-[0_0_12px_rgba(250,204,21,0.85)]",
            )}
          >
            DRAW
          </span>
        ) : isMyTurn ? (
          <span className="rounded-full border border-white/20 bg-black/50 px-1.5 py-0.5 font-mono text-[8.5px] font-bold tracking-wider text-amber-200/90 uppercase">
            DECK
          </span>
        ) : null}
      </div>
      <button
        type="button"
        disabled={!isMyTurn}
        onClick={onDraw}
        aria-label={`Draw card (${drawCount} left)`}
        className={cn(
          "relative -rotate-12 touch-manipulation focus-visible:outline-none",
          uiFx.microMotion && "transition-transform duration-180 ease-[cubic-bezier(0.23,1,0.32,1)]",
          isMyTurn
            ? "cursor-pointer active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-1 [@media(hover:hover)_and_(pointer:fine)]:hover:scale-105"
            : "cursor-not-allowed opacity-80",
        )}
      >
        <span className="pointer-events-none absolute inset-0 translate-x-[6px] translate-y-[6px] rounded-[8px] bg-white/65" />
        <span className="pointer-events-none absolute inset-0 translate-x-[3px] translate-y-[3px] rounded-[8px] bg-zinc-200" />
        <UnoCardBack
          size="sm"
          uiFx={uiFx}
          className={cn(
            mustDraw && "ring-2 ring-amber-300",
            mustDraw && uiFx.ambientGlow && "shadow-[0_0_18px_rgba(250,204,21,0.65)]",
          )}
        />
        <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rotate-12 rounded-full border border-white/30 bg-zinc-950/95 px-1.5 py-0.5 font-mono text-[9.5px] font-black tabular-nums text-amber-200">
          {drawCount}
        </span>
      </button>
    </div>
  );
}
