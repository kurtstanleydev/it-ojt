"use client";

import { useId, useMemo, useState, useSyncExternalStore } from "react";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import {
  KART_ITEM_LABELS,
  KART_ITEM_ROULETTE_CYCLE,
  KART_ROULETTE_DURATION_SEC,
  type KartItemKind,
} from "@/lib/world/vehicles/kart-items";
import { cn } from "@/lib/utils";

export interface WorldKartItemRouletteProps {
  heldItem: KartItemKind | null;
  rouletteTimer: number;
  rouletteDuration?: number;
  roulettePreview: KartItemKind | null;
  rouletteTarget: KartItemKind | null;
  rouletteSeq: number;
  itemLockSeq: number;
  nextItem?: KartItemKind | null;
  nextRouletteTimer?: number;
  nextRoulettePreview?: KartItemKind | null;
  nextRouletteTarget?: KartItemKind | null;
  nextRouletteSeq?: number;
  nextItemLockSeq?: number;
  paused?: boolean;
  isCompactLandscape: boolean;
  uiFx: WorldUiFxProfile;
  onTriggerItem: () => void;
}

function subscribeReducedMotion(cb: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

const ITEM_FRAME_TONE: Record<KartItemKind, { ring: string; glow: string; pill: string }> = {
  nitro: {
    ring: "border-orange-400/95 bg-zinc-950/92",
    glow: "shadow-[0_0_22px_rgba(251,146,60,0.45),inset_0_1px_0_rgba(255,255,255,0.22)]",
    pill: "border-orange-400/75 bg-orange-950/92 text-orange-100",
  },
  banana: {
    ring: "border-yellow-300/95 bg-zinc-950/92",
    glow: "shadow-[0_0_22px_rgba(250,204,21,0.45),inset_0_1px_0_rgba(255,255,255,0.22)]",
    pill: "border-yellow-400/75 bg-amber-950/92 text-yellow-100",
  },
  shell: {
    ring: "border-rose-400/95 bg-zinc-950/92",
    glow: "shadow-[0_0_22px_rgba(251,113,133,0.45),inset_0_1px_0_rgba(255,255,255,0.22)]",
    pill: "border-rose-400/75 bg-rose-950/92 text-rose-100",
  },
  shield: {
    ring: "border-sky-300/95 bg-zinc-950/92",
    glow: "shadow-[0_0_22px_rgba(56,189,248,0.45),inset_0_1px_0_rgba(255,255,255,0.22)]",
    pill: "border-sky-400/75 bg-sky-950/92 text-sky-100",
  },
  zap: {
    ring: "border-purple-400/95 bg-zinc-950/92",
    glow: "shadow-[0_0_22px_rgba(192,132,252,0.48),inset_0_1px_0_rgba(255,255,255,0.22)]",
    pill: "border-purple-400/75 bg-purple-950/92 text-purple-100",
  },
};

/** Bold crafted arcade SVG art for each of the 5 Karting GP power items + empty rainbow `?` cube. */
export function KartPowerItemArt({ kind, className }: { kind: KartItemKind | "empty"; className?: string }) {
  const gradId = useId();
  if (kind === "empty") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.82" />
            <stop offset="32%" stopColor="#6366F1" stopOpacity="0.72" />
            <stop offset="66%" stopColor="#EC4899" stopOpacity="0.76" />
            <stop offset="100%" stopColor="#FACC15" stopOpacity="0.84" />
          </linearGradient>
        </defs>
        <g transform="translate(22 22) rotate(45) translate(-12.5 -12.5)">
          <rect x="0" y="0" width="25" height="25" rx="4.5" fill={`url(#${gradId})`} stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="1.9" />
          <path d="M3 4 L21 4 L12.5 12.5 Z" fill="#FFFFFF" fillOpacity="0.28" />
        </g>
        <text
          x="22"
          y="27.5"
          textAnchor="middle"
          fontSize="18.5"
          fontWeight="900"
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth="0.75"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          ?
        </text>
      </svg>
    );
  }

  if (kind === "nitro") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M22 4 C29 12 34 18 33 27 C32 34 27 39 22 40 C17 39 12 34 11 27 C10 18 15 12 22 4 Z" fill="#F97316" stroke="#FFEDD5" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M22 13 C26.5 18.5 29 22.5 28 28.5 C27 33 24.5 36 22 36.5 C19.5 36 17 33 16 28.5 C15 22.5 17.5 18.5 22 13 Z" fill="#FACC15" />
        <path d="M22 21 C24.5 24 25.5 27 24.8 30.5 C24.2 33 23 34.5 22 34.8 C21 34.5 19.8 33 19.2 30.5 C18.5 27 19.5 24 22 21 Z" fill="#FFFBEB" />
      </svg>
    );
  }

  if (kind === "banana") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M22 7 C24.5 7 26 9 25.5 12 C28 19 34 24 37 28 C32 31 27 29 24 25 C22 31 18 35 12 36 C12 30 15 25 18 22 C13 24 9 27 7 29 C8 22 15 18 18.5 12 C18 9 19.5 7 22 7 Z" fill="#FACC15" stroke="#FEF9C3" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="20" y="5" width="4" height="4.5" rx="1.2" fill="#78350F" />
        <path d="M23 15 C25 19 28 23 32 26" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  if (kind === "shell") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <ellipse cx="22" cy="28" rx="15" ry="7.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.4" />
        <path d="M9 26 C9 14 14.5 8 22 8 C29.5 8 35 14 35 26 C31 28.5 13 28.5 9 26 Z" fill="#EF4444" stroke="#FECDD3" strokeWidth="1.6" />
        <polygon points="22,12 27.5,16 25.5,22 18.5,22 16.5,16" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1.2" />
        <ellipse cx="17.5" cy="14" rx="3.2" ry="1.8" transform="rotate(-24 17.5 14)" fill="#FFFFFF" fillOpacity="0.55" />
      </svg>
    );
  }

  if (kind === "shield") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <circle cx="22" cy="22" r="15.5" fill="#0EA5E9" fillOpacity="0.28" stroke="#38BDF8" strokeWidth="2.2" />
        <polygon points="22,9 32.5,15 32.5,29 22,35 11.5,29 11.5,15" fill="#38BDF8" fillOpacity="0.48" stroke="#E0F2FE" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="22" cy="22" r="5" fill="#E0F2FE" />
      </svg>
    );
  }

  // Storm Zap
  return (
    <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
      <polygon points="25,4 10,23 20,23 16,40 34,19 23.5,19" fill="#FACC15" stroke="#E9D5FF" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="23.5,10 15,21 21.5,21 19,32 29,21 22.5,21" fill="#FEF9C3" />
    </svg>
  );
}

function buildRouletteReelStrip(seq: number, finalItem: KartItemKind): readonly KartItemKind[] {
  const cycleLen = KART_ITEM_ROULETTE_CYCLE.length;
  const out: KartItemKind[] = [];
  for (let i = 0; i < 12; i += 1) {
    const idx = (seq * 3 + i * 2 + (i % 3)) % cycleLen;
    let pick = KART_ITEM_ROULETTE_CYCLE[idx]!;
    if (i === 11 && pick === finalItem) {
      pick = KART_ITEM_ROULETTE_CYCLE[(idx + 1) % cycleLen]!;
    }
    out.push(pick);
  }
  out.push(finalItem);
  return out;
}

/** Keyed reel strip capturing exact elapsed physics offset on mount & pausing cleanly without restart. */
function RouletteReelStrip({
  reelStrip,
  innerSlotPx,
  artClassName,
  durationMs,
  initialElapsedMs,
  paused,
}: {
  reelStrip: readonly KartItemKind[];
  innerSlotPx: number;
  artClassName: string;
  durationMs: number;
  initialElapsedMs: number;
  paused: boolean;
}) {
  const [delayMs] = useState(() => Math.min(Math.max(0, initialElapsedMs), Math.max(0, durationMs - 40)));
  return (
    <div className="relative h-full w-full overflow-hidden">
      <div
        className="kart-roulette-reel flex w-full flex-col will-change-transform"
        style={{
          animationDuration: `${durationMs}ms`,
          animationDelay: delayMs > 0 ? `-${delayMs}ms` : undefined,
          animationPlayState: paused ? "paused" : "running",
        }}
      >
        {reelStrip.map((item, idx) => (
          <div
            key={idx}
            style={{ height: `${innerSlotPx}px` }}
            className="flex w-full shrink-0 items-center justify-center"
          >
            <KartPowerItemArt kind={item} className={artClassName} />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Iconic Mario Kart 8 Deluxe Top-Center 2-Slot Item Box Roulette:
 * - Primary crystal slot stays dead-center at the top middle; sleek smaller Reserve (`NEXT`) slot
 *   tucks right beside it whenever holding or rolling a 2nd item (zero horizontal shift or HUD overlap).
 * - Smooth GPU-composited vertical slot-machine reels synced to physics & preserved across Pause/Resume.
 */
export function WorldKartItemRoulette({
  heldItem,
  rouletteTimer,
  rouletteDuration = KART_ROULETTE_DURATION_SEC,
  roulettePreview,
  rouletteTarget,
  rouletteSeq,
  itemLockSeq,
  nextItem = null,
  nextRouletteTimer = 0,
  nextRoulettePreview = null,
  nextRouletteTarget = null,
  nextRouletteSeq = 0,
  nextItemLockSeq = 0,
  paused = false,
  isCompactLandscape,
  uiFx,
  onTriggerItem,
}: WorldKartItemRouletteProps) {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
  const isRolling = rouletteTimer > 0;
  const isReady = Boolean(heldItem && !isRolling);
  const displayItem: KartItemKind | null = isRolling
    ? (roulettePreview ?? rouletteTarget ?? heldItem)
    : heldItem;

  const nextRolling = nextRouletteTimer > 0;
  const nextReady = Boolean(nextItem && !nextRolling);
  const showReserve = Boolean(nextItem || nextRolling);
  const nextDisplayItem: KartItemKind | null = nextRolling
    ? (nextRoulettePreview ?? nextRouletteTarget ?? nextItem)
    : nextItem;

  const reelStrip = useMemo(
    () => buildRouletteReelStrip(rouletteSeq, rouletteTarget ?? heldItem ?? "nitro"),
    [heldItem, rouletteSeq, rouletteTarget],
  );
  const nextReelStrip = useMemo(
    () => buildRouletteReelStrip(nextRouletteSeq + 5, nextRouletteTarget ?? nextItem ?? "nitro"),
    [nextItem, nextRouletteSeq, nextRouletteTarget],
  );

  // Account for 2px top + 2px bottom border so every reel tile matches exact inner box height (0px drift!)
  const innerSlotPx = isCompactLandscape ? 50 : 62;
  const nextInnerSlotPx = isCompactLandscape ? 34 : 40;
  const primaryArtCls = isCompactLandscape ? "h-9 w-9 drop-shadow-md" : "h-11 w-11 drop-shadow-md";
  const reserveArtCls = isCompactLandscape ? "h-6 w-6 drop-shadow" : "h-7 w-7 drop-shadow";
  const tone = isReady && heldItem ? ITEM_FRAME_TONE[heldItem] : null;
  const nextTone = nextReady && nextItem ? ITEM_FRAME_TONE[nextItem] : null;
  const allowMotion = uiFx.microMotion && !prefersReducedMotion;
  const useAnimatedReel = isRolling && allowMotion;
  const useNextAnimatedReel = nextRolling && allowMotion;
  const durationMs = Math.max(200, Math.round(rouletteDuration * 1000) - 20);
  const elapsedMs = Math.max(0, Math.round((rouletteDuration - rouletteTimer) * 1000));
  const nextElapsedMs = Math.max(0, Math.round((rouletteDuration - nextRouletteTimer) * 1000));

  return (
    <div
      aria-hidden={paused || undefined}
      className={cn(
        "absolute left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1 transition-opacity duration-100",
        paused ? "pointer-events-none invisible opacity-0" : "pointer-events-auto opacity-100",
        isCompactLandscape ? "top-2" : "top-14 sm:top-2.5",
      )}
    >
      <div className="relative">
        {/* Lock-in starburst flash ring when an item finishes rolling */}
        {isReady && allowMotion && itemLockSeq > 0 ? (
          <span
            key={`flash-${itemLockSeq}`}
            aria-hidden="true"
            className="kart-item-flash pointer-events-none absolute -inset-1.5 rounded-[22px] border-2 border-amber-200/90"
          />
        ) : null}

        <button
          type="button"
          disabled={!isReady || paused}
          onClick={onTriggerItem}
          aria-label={isReady && heldItem ? `Use ${KART_ITEM_LABELS[heldItem]}` : isRolling ? "Rolling power item" : "Item box slot"}
          style={{ ["--kart-slot-px" as string]: `${innerSlotPx}px` }}
          className={cn(
            "relative flex items-center justify-center overflow-hidden rounded-2xl border-2 transition-transform duration-100",
            isCompactLandscape ? "h-[54px] w-[54px]" : "h-[66px] w-[66px]",
            uiFx.backdropBlur && "backdrop-blur-xs",
            isRolling
              ? "border-cyan-300/95 bg-zinc-950/92 shadow-[0_0_26px_rgba(34,211,238,0.48),inset_0_0_18px_rgba(236,72,153,0.28)]"
              : tone
                ? cn(tone.ring, uiFx.ambientGlow && tone.glow, "cursor-pointer hover:brightness-110 active:scale-95")
                : "border-cyan-300/55 bg-zinc-950/78 shadow-[0_4px_18px_rgba(0,0,0,0.45)]",
          )}
        >
          {/* Subtle iridescent rainbow prism shimmer veil while rolling or empty */}
          {!isReady ? (
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 opacity-38",
                isRolling && allowMotion && "kart-prism-shimmer",
              )}
              style={{
                background:
                  "linear-gradient(135deg, rgba(0,229,255,0.48) 0%, rgba(99,102,241,0.36) 36%, rgba(236,72,153,0.44) 68%, rgba(250,204,21,0.46) 100%)",
              }}
            />
          ) : null}

          {/* Corner arcade crystal brackets (Mario Kart HUD reticle accent) */}
          <span aria-hidden="true" className="pointer-events-none absolute top-1 left-1 h-2 w-2 rounded-tl border-t-2 border-l-2 border-white/75" />
          <span aria-hidden="true" className="pointer-events-none absolute top-1 right-1 h-2 w-2 rounded-tr border-t-2 border-r-2 border-white/75" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-1 h-2 w-2 rounded-bl border-b-2 border-l-2 border-white/75" />
          <span aria-hidden="true" className="pointer-events-none absolute right-1 bottom-1 h-2 w-2 rounded-br border-r-2 border-b-2 border-white/75" />

          {/* Vertical Slot-Machine Reel vs Locked Item vs Empty `?` Prism */}
          {useAnimatedReel ? (
            <RouletteReelStrip
              key={`reel-${rouletteSeq}`}
              reelStrip={reelStrip}
              innerSlotPx={innerSlotPx}
              artClassName={primaryArtCls}
              durationMs={durationMs}
              initialElapsedMs={elapsedMs}
              paused={paused}
            />
          ) : displayItem ? (
            <div
              key={isReady ? `locked-${itemLockSeq}` : "preview"}
              className={cn(
                "relative flex h-full w-full items-center justify-center",
                isReady && allowMotion && "kart-item-lock-pop",
              )}
            >
              <KartPowerItemArt kind={displayItem} className={primaryArtCls} />
            </div>
          ) : (
            <KartPowerItemArt
              kind="empty"
              className={cn(
                "relative opacity-90",
                isCompactLandscape ? "h-9 w-9" : "h-11 w-11",
              )}
            />
          )}

          {/* Desktop [E] keycap badge tucked cleanly into bottom-right corner when ready */}
          {isReady ? (
            <kbd className="pointer-events-none absolute right-1 bottom-1 hidden rounded border border-white/40 bg-black/70 px-1 font-mono text-[9px] font-black leading-tight text-white [@media(hover:hover)_and_(pointer:fine)]:inline">
              E
            </kbd>
          ) : null}
        </button>

        {/* Secondary Reserve Slot tucked neatly beside Primary (Mario Kart 8 Deluxe style) */}
        {showReserve ? (
          <div
            aria-label={nextReady && nextItem ? `Next item: ${KART_ITEM_LABELS[nextItem]}` : "Rolling reserve item"}
            className="pointer-events-none absolute top-1/2 left-full ml-1.5 -translate-y-1/2"
          >
            <div
              style={{ ["--kart-slot-px" as string]: `${nextInnerSlotPx}px` }}
              className={cn(
                "relative flex items-center justify-center overflow-hidden rounded-xl border-2",
                isCompactLandscape ? "h-[38px] w-[38px]" : "h-[44px] w-[44px]",
                uiFx.backdropBlur && "backdrop-blur-xs",
                nextRolling
                  ? "border-cyan-300/90 bg-zinc-950/90 shadow-[0_0_16px_rgba(34,211,238,0.4)]"
                  : nextTone
                    ? cn(nextTone.ring, uiFx.ambientGlow && nextTone.glow)
                    : "border-cyan-300/55 bg-zinc-950/85 shadow-md",
              )}
            >
              {!nextReady ? (
                <span
                  aria-hidden="true"
                  className={cn("pointer-events-none absolute inset-0 opacity-35", nextRolling && allowMotion && "kart-prism-shimmer")}
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(0,229,255,0.48) 0%, rgba(99,102,241,0.36) 36%, rgba(236,72,153,0.44) 68%, rgba(250,204,21,0.46) 100%)",
                  }}
                />
              ) : null}
              <span aria-hidden="true" className="pointer-events-none absolute top-0.5 left-0.5 h-1.5 w-1.5 rounded-tl border-t border-l border-white/70" />
              <span aria-hidden="true" className="pointer-events-none absolute right-0.5 bottom-0.5 h-1.5 w-1.5 rounded-br border-r border-b border-white/70" />
              {useNextAnimatedReel ? (
                <RouletteReelStrip
                  key={`next-reel-${nextRouletteSeq}`}
                  reelStrip={nextReelStrip}
                  innerSlotPx={nextInnerSlotPx}
                  artClassName={reserveArtCls}
                  durationMs={durationMs}
                  initialElapsedMs={nextElapsedMs}
                  paused={paused}
                />
              ) : nextDisplayItem ? (
                <div
                  key={nextReady ? `next-locked-${nextItemLockSeq}` : "next-preview"}
                  className={cn(
                    "relative flex h-full w-full items-center justify-center",
                    nextReady && allowMotion && "kart-item-lock-pop",
                  )}
                >
                  <KartPowerItemArt kind={nextDisplayItem} className={reserveArtCls} />
                </div>
              ) : null}
            </div>
            <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 rounded-full border border-zinc-600/90 bg-zinc-950/95 px-1.5 font-mono text-[7.5px] leading-[13px] font-black tracking-[0.12em] text-zinc-200 uppercase shadow">
              NEXT
            </span>
          </div>
        ) : null}
      </div>

      {/* Compact item label pill underneath (only shown while rolling or holding an item) */}
      {isRolling ? (
        <span className="rounded-full border border-cyan-400/70 bg-zinc-950/92 px-2 py-0.5 font-mono text-[9.5px] font-black tracking-[0.14em] text-cyan-200 uppercase shadow">
          ROLLING
        </span>
      ) : isReady && heldItem && tone ? (
        <span className={cn("rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-black tracking-[0.1em] uppercase shadow", tone.pill)}>
          {KART_ITEM_LABELS[heldItem]}
        </span>
      ) : null}
    </div>
  );
}
