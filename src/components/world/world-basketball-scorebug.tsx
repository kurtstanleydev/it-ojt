"use client";

import { Camera, Flame, Gauge, Menu, X, Zap } from "lucide-react";
import { BasketballStyleIcon } from "@/components/world/world-basketball-style-bar";
import { KUROKO_STYLES } from "@/lib/world/basketball/kuroko-styles";
import type { BasketballHudDisplay } from "@/lib/world/basketball/kuroko-types";
import { getWorldUiFxProfile, type WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const DEFAULT_UI_FX = getWorldUiFxProfile("balanced");
const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60";

/** Top ESPN/NBA Broadcast Matchup Scorebug (44px high, zero court obstruction). */
export function BasketballScorebug({
  display,
  uiFx = DEFAULT_UI_FX,
  onCycleStyle,
  onToggleCam,
  onToggleMeter,
  onOpenMenu,
  onExit,
}: {
  display: BasketballHudDisplay;
  uiFx?: WorldUiFxProfile;
  onCycleStyle: () => void;
  onToggleCam: () => void;
  onToggleMeter?: () => void;
  onOpenMenu?: () => void;
  onExit: () => void;
}) {
  const spec = KUROKO_STYLES[display.styleId];
  const playerBall = display.possession === "player" || display.possession === "check-player";
  const botBall = display.possession === "bot" || display.possession === "check-bot";
  const lowShotClock = display.shotClock <= 3.5;

  const statusTag =
    display.possession === "loose"
      ? "REBOUND"
      : display.mustClearArc && playerBall
        ? "CLEAR 3PT"
        : botBall
          ? "DEFEND"
          : display.canDunk
            ? "DUNK"
            : display.zoneLabel;

  const glassSurface = cn(
    "border border-white/14 bg-slate-950/90 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
    uiFx.backdropBlur && "backdrop-blur-md",
    uiFx.cardShadows && "shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_10px_28px_-8px_rgba(0,0,0,0.65)]",
  );

  return (
    <div className="pointer-events-none absolute top-3 right-3 left-3 z-30 flex items-start justify-between gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr] [@media(max-height:520px)]:top-1.5">
      <div aria-hidden="true" className="hidden sm:block" />

      <div className={cn("pointer-events-auto flex h-10 items-center gap-2.5 rounded-xl px-3 font-mono [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:gap-2 [@media(max-height:520px)]:px-2.5", glassSurface)}>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCycleStyle}
            title={`${spec.title} · Tap or press 1–5 to switch`}
            aria-label={`Active style ${spec.title}, tap to switch`}
            style={{ backgroundColor: spec.accentHex }}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.94]"
          >
            <BasketballStyleIcon id={display.styleId} className="h-3.5 w-3.5" />
          </button>
          <span className="hidden text-[10.5px] font-semibold tracking-wider text-white/70 sm:inline">
            YOU
          </span>
          {playerBall ? (
            <span className="h-1.5 w-1.5 rounded-full bg-orange-400" aria-label="Your possession" />
          ) : null}
          <span className="min-w-[1.5ch] text-center text-[17px] font-extrabold leading-none tabular-nums">
            {display.playerScore}
          </span>
          {display.streak >= 2 ? (
            <span
              style={{ backgroundColor: spec.accentHex }}
              className="hidden items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[9px] font-black text-white tabular-nums sm:inline-flex"
            >
              <Flame className="h-2.5 w-2.5" aria-hidden="true" />
              {display.streak}x
            </span>
          ) : null}
        </div>

        <span className="h-4 w-px bg-white/14" />

        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "min-w-[2rem] rounded-md px-1.5 py-0.5 text-center text-xs font-extrabold tabular-nums",
              lowShotClock ? "bg-rose-600 text-white" : "bg-white/10 text-amber-300",
            )}
          >
            {Math.ceil(display.shotClock)}
          </span>
          <span
            className={cn(
              "rounded-md px-1.5 py-0.5 text-[9.5px] font-bold tracking-wide",
              display.mustClearArc && playerBall
                ? "bg-amber-500/22 text-amber-300"
                : display.possession === "loose"
                  ? "bg-yellow-500/22 text-yellow-300"
                  : botBall
                    ? "bg-sky-500/20 text-sky-300"
                    : "bg-emerald-500/20 text-emerald-300",
            )}
          >
            {statusTag}
          </span>
        </div>

        <span className="h-4 w-px bg-white/14" />

        <div className="flex items-center gap-1.5">
          <span className="min-w-[1.5ch] text-center text-[17px] font-extrabold leading-none text-rose-400 tabular-nums">
            {display.botScore}
          </span>
          {botBall ? (
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-label="Rival possession" />
          ) : null}
          <span className="hidden text-[10.5px] font-semibold tracking-wider text-white/70 sm:inline">
            RIVAL #7
          </span>
          {display.botInZone ? (
            <span className="rounded-md bg-rose-600 px-1.5 py-0.5 text-[8.5px] font-black text-white">
              ZONE
            </span>
          ) : null}
        </div>
      </div>

      <div className={cn("pointer-events-auto flex h-9 shrink-0 items-center gap-0.5 justify-self-end rounded-xl p-1", glassSurface)}>
        {onToggleMeter ? (
          <button
            type="button"
            onClick={onToggleMeter}
            title="Toggle Shot Meter (M) · Off = +5% Make Bonus"
            aria-label={display.meterOff ? "Shot meter off (+5% bonus), tap to enable" : "Shot meter on, tap to disable"}
            className={cn(
              "inline-flex h-7 items-center gap-1 rounded-lg px-2 font-mono text-[10px] font-bold transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.95]",
              display.meterOff ? "bg-emerald-500/20 text-emerald-300" : "text-white/80 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white",
              FOCUS_RING,
            )}
          >
            <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{display.meterOff ? "NO MTR +5%" : "MTR"}</span>
          </button>
        ) : null}
        <button
          type="button"
          onClick={onToggleCam}
          title="Toggle Camera: Broadcast / 2K Behind (C)"
          aria-label="Toggle basketball camera"
          className={cn("hidden h-7 items-center gap-1.5 rounded-lg px-2 font-mono text-[10px] font-semibold text-white/80 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] sm:inline-flex [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white", FOCUS_RING)}
        >
          <Camera className="h-3.5 w-3.5 text-white/75" aria-hidden="true" />
          <span>{display.camView === "broadcast" ? "TV" : "2K"}</span>
          <kbd className="hidden rounded bg-white/10 px-1 py-0.5 text-[8.5px] leading-none text-white/55 [@media(hover:hover)_and_(pointer:fine)]:inline">C</kbd>
        </button>

        <span aria-hidden="true" className="hidden h-3.5 w-px bg-white/12 sm:inline-block" />

        {onOpenMenu ? (
          <button
            type="button"
            onClick={onOpenMenu}
            title="Match menu"
            aria-label="Open match menu"
            className={cn("inline-flex h-7 w-7 items-center justify-center rounded-lg text-white/80 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white", FOCUS_RING)}
          >
            <Menu className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}

        <button
          type="button"
          onClick={onExit}
          aria-label="Exit Half-Court"
          title="Exit (Esc)"
          className={cn("inline-flex h-7 w-7 items-center justify-center rounded-lg text-white/65 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white", FOCUS_RING)}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/**
 * Desktop / Laptop context-aware Kuroko 1v1 action bar & live keycap legend.
 * Sits cleanly in the bottom-right corner opposite BasketballStyleDock so
 * players always see their exact offense/defense keys and can also click actions.
 */
export function BasketballDesktopActionBar({
  display,
  accentHex,
  uiFx = DEFAULT_UI_FX,
  onCrossoverOrSteal,
  onPumpFake,
  onPrimaryDown,
  onPrimaryUp,
  onEnterZone,
}: {
  display: BasketballHudDisplay;
  accentHex: string;
  uiFx?: WorldUiFxProfile;
  onCrossoverOrSteal: () => void;
  onPumpFake: () => void;
  onPrimaryDown: () => void;
  onPrimaryUp: () => void;
  onEnterZone: () => void;
}) {
  const onDefense = display.possession === "bot" || display.possession === "check-bot";
  const onLoose = display.possession === "loose";
  const zoneReady = !display.inZone && display.zoneGauge >= 100;
  const primaryLabel = onLoose
    ? "REBOUND"
    : onDefense
      ? "BLOCK"
      : display.charging
        ? "RELEASE!"
        : display.canDunk
          ? "DUNK"
          : "SHOOT";

  const glassSurface = cn(
    "border border-white/14 bg-slate-950/90 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
    uiFx.backdropBlur && "backdrop-blur-md",
    uiFx.cardShadows && "shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_8px_24px_-8px_rgba(0,0,0,0.65)]",
  );

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-1.5 select-none">
      {/* Quiet Movement Hint */}
      <div className="flex items-center gap-2 px-1 font-mono text-[10px] font-medium text-white/75 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
        <span>WASD Move</span>
        <span className="text-white/35">·</span>
        <span>Shift Sprint</span>
      </div>

      {/* Tactile Context-Aware Action Keys */}
      <div className={cn("flex items-center gap-1 rounded-xl p-1", glassSurface)}>
        {zoneReady ? (
          <button
            type="button"
            onClick={onEnterZone}
            style={{ backgroundColor: accentHex }}
            className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-mono text-[10.5px] font-bold text-white transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.97]", FOCUS_RING)}
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Zone</span>
            <kbd className="rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none">Z</kbd>
          </button>
        ) : null}

        {!onDefense && !onLoose ? (
          <button
            type="button"
            disabled={display.charging || display.shotLocked || display.actionCooldown > 0}
            onPointerDown={onPumpFake}
            className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 font-mono text-[10.5px] font-semibold text-white/90 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] disabled:opacity-40 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.1]", FOCUS_RING)}
          >
            <span>Fake</span>
            <kbd className="rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none text-white/65">E</kbd>
          </button>
        ) : null}

        <button
          type="button"
          disabled={display.charging || display.shotLocked}
          onPointerDown={onCrossoverOrSteal}
          className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-300/35 bg-amber-500/14 px-2.5 font-mono text-[10.5px] font-semibold text-amber-100 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] disabled:opacity-40 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-amber-500/24", FOCUS_RING)}
        >
          <span>{onDefense ? "Steal" : "Cross"}</span>
          <kbd className="rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none text-amber-200/80">Q</kbd>
        </button>

        <button
          type="button"
          disabled={display.shotLocked}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            onPrimaryDown();
          }}
          onPointerUp={onPrimaryUp}
          onPointerCancel={onPrimaryUp}
          style={{ backgroundColor: onDefense ? "#0284C7" : accentHex }}
          className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/30 px-3 font-mono text-[10.5px] font-bold text-white transition-[transform,filter] duration-150 ease-[var(--ease-out)] active:scale-[0.97] disabled:opacity-40 [@media(hover:hover)_and_(pointer:fine)]:hover:brightness-110", FOCUS_RING)}
        >
          <span>{primaryLabel}</span>
          <kbd className="rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none text-white/80">
            {onDefense || onLoose ? "SPC" : "HOLD SPC"}
          </kbd>
        </button>
      </div>
    </div>
  );
}
