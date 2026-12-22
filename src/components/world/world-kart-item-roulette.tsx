"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { ITEM_FRAME_TONE, KartPowerItemArt } from "@/components/world/world-kart-item-art";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import {
  KART_ITEM_LABELS,
  KART_ITEM_ROULETTE_CYCLE,
  KART_ROULETTE_DURATION_SEC,
  type KartItemKind,
} from "@/lib/world/vehicles/kart-items";
import { cn } from "@/lib/utils";

export { KartPowerItemArt };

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
  tripleNitroCharges?: number;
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
  tripleNitroCharges = 0,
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
              <KartPowerItemArt kind={displayItem} className={primaryArtCls} charges={displayItem === "triple-nitro" ? tripleNitroCharges : undefined} />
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
