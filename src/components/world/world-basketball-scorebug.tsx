"use client";

import { Camera, Flame, HelpCircle, X, Zap } from "lucide-react";
import { BasketballStyleIcon } from "@/components/world/world-basketball-style-bar";
import { KUROKO_STYLES } from "@/lib/world/basketball/kuroko-styles";
import type { BasketballHudDisplay } from "@/lib/world/basketball/kuroko-types";
import { getWorldUiFxProfile, type WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const DEFAULT_UI_FX = getWorldUiFxProfile("balanced");

/** Top ESPN/NBA Broadcast Matchup Scorebug (44px high, zero court obstruction). */
export function BasketballScorebug({
  display,
  uiFx = DEFAULT_UI_FX,
  onCycleStyle,
  onToggleCam,
  onOpenTutorial,
  onExit,
}: {
  display: BasketballHudDisplay;
  uiFx?: WorldUiFxProfile;
  onCycleStyle: () => void;
  onToggleCam: () => void;
  onOpenTutorial?: () => void;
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

  return (
    <div className="pointer-events-none absolute top-2.5 right-3 left-3 z-30 flex justify-center [@media(max-height:520px)]:top-1.5">
      <div className={cn("pointer-events-auto flex h-11 items-center gap-2 rounded-full border border-white/14 px-2.5 text-white [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:gap-1.5 [@media(max-height:520px)]:px-2", uiFx.hudPillClass)}>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCycleStyle}
            title={`${spec.title} · Tap or press 1–5 to switch`}
            aria-label={`Active style ${spec.title}, tap to switch`}
            style={{ backgroundColor: spec.accentHex }}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white transition-transform active:scale-95"
          >
            <BasketballStyleIcon id={display.styleId} className="h-3.5 w-3.5" />
          </button>
          <span className="hidden font-mono text-[10px] font-bold tracking-wider text-white/75 sm:inline">
            YOU
          </span>
          {playerBall ? (
            <span className="h-2 w-2 rounded-full bg-orange-400" aria-label="Your possession" />
          ) : null}
          <span className="min-w-[1.5rem] text-center font-mono text-base font-black tabular-nums">
            {display.playerScore}
          </span>
          {display.streak >= 2 ? (
            <span
              style={{ backgroundColor: spec.accentHex }}
              className="hidden items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-black text-white tabular-nums sm:inline-flex"
            >
              <Flame className="h-2.5 w-2.5" aria-hidden="true" />
              {display.streak}x
            </span>
          ) : null}
        </div>

        <span className="h-5 w-px bg-white/15" />

        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "min-w-[2.1rem] rounded-md px-1.5 py-0.5 text-center font-mono text-xs font-black tabular-nums",
              lowShotClock ? "bg-red-600 text-white" : "bg-white/10 text-amber-300",
            )}
          >
            {Math.ceil(display.shotClock)}
          </span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 font-mono text-[9.5px] font-black tracking-wide",
              display.mustClearArc && playerBall
                ? "bg-amber-500/25 text-amber-300"
                : display.possession === "loose"
                  ? "bg-yellow-500/25 text-yellow-300"
                  : botBall
                    ? "bg-sky-500/20 text-sky-300"
                    : "bg-emerald-500/20 text-emerald-300",
            )}
          >
            {statusTag}
          </span>
        </div>

        <span className="h-5 w-px bg-white/15" />

        <div className="flex items-center gap-1.5">
          <span className="min-w-[1.5rem] text-center font-mono text-base font-black text-red-400 tabular-nums">
            {display.botScore}
          </span>
          {botBall ? (
            <span className="h-2 w-2 rounded-full bg-red-500" aria-label="Rival possession" />
          ) : null}
          <span className="hidden font-mono text-[10px] font-bold tracking-wider text-white/75 sm:inline">
            RIVAL #7
          </span>
          {display.botInZone ? (
            <span className="rounded-full bg-red-600 px-1.5 py-0.5 font-mono text-[8.5px] font-black text-white">
              ZONE
            </span>
          ) : null}
        </div>

        <span className="hidden h-5 w-px bg-white/15 sm:inline-block" />

        <button
          type="button"
          onClick={onToggleCam}
          title="Toggle Camera: NBA Landscape Broadcast / 2K Behind (C)"
          className="hidden h-6 items-center gap-1 rounded-full border border-white/14 bg-white/8 px-2 font-mono text-[9.5px] font-bold text-white/85 hover:bg-white/16 sm:inline-flex"
        >
          <Camera className="h-3 w-3" aria-hidden="true" />
          {display.camView === "broadcast" ? "TV" : "2K"}
        </button>

        {onOpenTutorial ? (
          <button
            type="button"
            onClick={onOpenTutorial}
            title="How to play & controls"
            aria-label="Open basketball tutorial"
            className="inline-flex h-6 items-center gap-1 rounded-full border border-white/14 bg-white/10 px-2 font-mono text-[9.5px] font-bold text-sky-200 hover:bg-white/20 hover:text-white"
          >
            <HelpCircle className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">Guide</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={onExit}
          aria-label="Exit Half-Court"
          title="Exit (Esc)"
          className="inline-flex h-6 w-6 items-center justify-center rounded-full text-white/65 hover:bg-white/14 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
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

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-1.5 select-none">
      {/* Compact Movement + Camera Key Strip */}
      <div className={cn("flex items-center gap-2 rounded-full border border-white/14 px-2.5 py-0.5 font-mono text-[9.5px] text-white/80", uiFx.hudPillClass)}>
        <span><kbd className="font-black text-white">WASD</kbd> Move</span>
        <span className="text-white/30">·</span>
        <span><kbd className="font-black text-white">SHIFT</kbd> Sprint</span>
        <span className="text-white/30">·</span>
        <span><kbd className="font-black text-white">C</kbd> Cam</span>
      </div>

      {/* Tactile Context-Aware Action Keys */}
      <div className={cn("flex items-center gap-1.5 rounded-2xl border border-white/15 p-1.5", uiFx.hudPillClass)}>
        {zoneReady ? (
          <button
            type="button"
            onClick={onEnterZone}
            style={{ backgroundColor: accentHex }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 font-mono text-[10px] font-black text-white shadow-md active:scale-95"
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ZONE</span>
            <kbd className="rounded bg-black/30 px-1 py-0.5 text-[9px]">Z</kbd>
          </button>
        ) : null}

        {!onDefense && !onLoose ? (
          <button
            type="button"
            disabled={display.charging || display.shotLocked || display.actionCooldown > 0}
            onPointerDown={onPumpFake}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 font-mono text-[10px] font-bold text-white hover:bg-white/18 active:scale-95 disabled:opacity-40"
          >
            <span>FAKE</span>
            <kbd className="rounded bg-black/40 px-1.5 py-0.5 text-[9px] text-sky-200">E</kbd>
          </button>
        ) : null}

        <button
          type="button"
          disabled={display.charging || display.shotLocked}
          onPointerDown={onCrossoverOrSteal}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-500/15 px-2.5 font-mono text-[10px] font-black text-amber-200 hover:bg-amber-500/25 active:scale-95 disabled:opacity-40"
        >
          <span>{onDefense ? "STEAL" : "CROSS"}</span>
          <kbd className="rounded bg-black/40 px-1.5 py-0.5 text-[9px] text-amber-300">Q</kbd>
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
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/45 px-3 font-mono text-[10.5px] font-black text-white shadow-md hover:brightness-110 active:scale-95 disabled:opacity-40"
        >
          <span>{primaryLabel}</span>
          <kbd className="rounded bg-black/35 px-1.5 py-0.5 text-[9px]">
            {onDefense || onLoose ? "SPC" : "HOLD SPC"}
          </kbd>
        </button>
      </div>
    </div>
  );
}
