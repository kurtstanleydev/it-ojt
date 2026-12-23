"use client";

import { Award, Eye, Flame, RotateCcw, Target, Wind, Zap } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { BasketballWinHero } from "@/components/world/world-win-celebration";
import { KUROKO_STYLE_ORDER, KUROKO_STYLES } from "@/lib/world/basketball/kuroko-styles";
import type {
  BasketballHudDisplay,
  BasketballMatchResult,
  KurokoStyleId,
} from "@/lib/world/basketball/kuroko-types";
import { getWorldUiFxProfile, type WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const DEFAULT_UI_FX = getWorldUiFxProfile("balanced");

export function BasketballStyleIcon({
  id,
  className,
  style,
}: {
  id: KurokoStyleId;
  className?: string;
  style?: React.CSSProperties;
}) {
  if (id === "kuroko") return <Wind className={className} style={style} aria-hidden="true" />;
  if (id === "kagami") return <Flame className={className} style={style} aria-hidden="true" />;
  if (id === "midorima") return <Target className={className} style={style} aria-hidden="true" />;
  if (id === "aomine") return <Zap className={className} style={style} aria-hidden="true" />;
  return <Eye className={className} style={style} aria-hidden="true" />;
}

/** Compact corner style dock + Stamina & Zone gauges — zero scrollbar, never blocks the court. */
export function BasketballStyleDock({
  display,
  accentHex,
  uiFx = DEFAULT_UI_FX,
  onSelectStyle,
  onEnterZone,
}: {
  display: BasketballHudDisplay;
  accentHex: string;
  uiFx?: WorldUiFxProfile;
  onSelectStyle: (styleId: KurokoStyleId) => void;
  onEnterZone: () => void;
}) {
  const zoneReady = !display.inZone && display.zoneGauge >= 100;
  const glassSurface = cn(
    "border border-white/14 bg-slate-950/90 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
    uiFx.backdropBlur && "backdrop-blur-md",
    uiFx.cardShadows && "shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_8px_24px_-8px_rgba(0,0,0,0.65)]",
  );

  return (
    <div className="pointer-events-auto flex flex-col items-start gap-1.5">
      <div className={cn("flex items-center gap-3 rounded-xl px-3 py-1.5", glassSurface)}>
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[9px] font-semibold tracking-wider text-white/60 uppercase">
            STM
          </span>
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/12">
            <div
              className="h-full rounded-full transition-[width] duration-75"
              style={{
                width: `${display.inZone ? 100 : display.stamina}%`,
                backgroundColor: display.inZone
                  ? accentHex
                  : display.stamina < 25
                    ? "#F59E0B"
                    : "#7DD3FC",
              }}
            />
          </div>
        </div>

        <span aria-hidden="true" className="h-3 w-px bg-white/12" />

        {zoneReady ? (
          <button
            type="button"
            onClick={onEnterZone}
            style={{ backgroundColor: accentHex }}
            className="inline-flex h-5 items-center gap-1 rounded-md px-2 font-mono text-[9.5px] font-bold text-white transition-transform duration-150 active:scale-[0.96]"
          >
            <Zap className="h-2.5 w-2.5" aria-hidden="true" />
            ZONE [Z]
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[9px] font-semibold tracking-wider text-white/60 uppercase">
              {display.inZone ? `ZONE ${display.zoneTimeLeft.toFixed(0)}s` : "ZONE"}
            </span>
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/12">
              <div
                className="h-full rounded-full transition-[width] duration-75"
                style={{
                  width: `${display.zoneGauge}%`,
                  backgroundColor: accentHex,
                }}
              />
            </div>
          </div>
        )}
      </div>

      <div className={cn("flex items-center gap-1 rounded-xl p-1", glassSurface)}>
        {KUROKO_STYLE_ORDER.map((id, idx) => {
          const spec = KUROKO_STYLES[id];
          const active = display.styleId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectStyle(id)}
              title={`${spec.title} — ${spec.signatureName} (${idx + 1})`}
              style={
                active
                  ? { backgroundColor: `${spec.accentHex}28`, borderColor: `${spec.accentHex}AA` }
                  : undefined
              }
              className={cn(
                "flex h-7 items-center gap-1.5 rounded-lg border px-2 font-mono text-[10px] font-semibold transition-[transform,color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.96]",
                active
                  ? "text-white"
                  : "border-transparent text-white/65 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white",
              )}
            >
              <BasketballStyleIcon
                id={id}
                className="h-3 w-3 shrink-0"
                style={{ color: spec.accentHex }}
              />
              <span className="hidden lg:inline">{spec.shortName}</span>
              <span className="text-[9px] opacity-60">{idx + 1}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Floating Dynamic Shot Meter — shows live shot quality, broader Good zone & randomized Green sweet-spot (or hides when Meter Off for +5% bonus). */
export function BasketballShotMeter({
  display,
  accentHex,
  uiFx = DEFAULT_UI_FX,
}: {
  display: BasketballHudDisplay;
  accentHex: string;
  uiFx?: WorldUiFxProfile;
}) {
  if (!display.charging && display.releaseGradeTimer <= 0) return null;

  const gradeColor =
    display.lastReleaseGrade === "GREEN"
      ? "#22C55E"
      : display.lastReleaseGrade === "GOOD"
        ? accentHex
        : "#F87171";
  const quality = display.charging ? display.shotQuality : display.lastShotQuality ?? display.shotQuality;

  return (
    <div className="pointer-events-none absolute top-1/2 right-4 z-30 flex -translate-y-1/2 flex-col items-end gap-1.5">
      <div className="flex items-center gap-1">
        <span
          className={cn(
            "rounded-md border bg-[#0B0E14]/92 px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-wide uppercase",
            quality === "WIDE OPEN"
              ? "border-emerald-400/50 text-emerald-300"
              : quality === "SMOTHERED" || quality === "HEAVY CONTEST"
                ? "border-rose-400/50 text-rose-300"
                : "border-white/18 text-white/80",
          )}
        >
          {quality}
        </span>
        {display.lastReleaseGrade && !display.charging ? (
          <span
            style={{ borderColor: gradeColor, color: gradeColor }}
            className="rounded-md border bg-[#0B0E14]/92 px-2 py-0.5 font-mono text-[10px] font-black tracking-wider uppercase shadow-lg"
          >
            {display.lastReleaseGrade === "GREEN" ? "GREEN!" : display.lastReleaseGrade}
          </span>
        ) : (
          <span className="rounded-md border border-white/18 bg-[#0B0E14]/88 px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-wider text-white/90 uppercase">
            {display.meterOff ? "+5% PRO" : display.canDunk ? "DUNK" : `${display.shotPoints}PT`}
          </span>
        )}
      </div>

      {!display.meterOff ? (
        <div className={cn("relative h-44 w-4 overflow-hidden rounded-full border border-white/25 bg-[#0B0E14]/90 [@media(max-height:520px)]:h-28", uiFx.cardShadows && "shadow-xl")}>
          {/* Broader realistic Good window */}
          <div
            className="absolute right-0 left-0 bg-sky-400/35"
            style={{
              bottom: `${display.sweetMin * 100}%`,
              height: `${Math.max(0.02, display.sweetMax - display.sweetMin) * 100}%`,
            }}
          />
          {/* Randomized tight Green sweet-spot */}
          <div
            className="absolute right-0 left-0 bg-emerald-500"
            style={{
              bottom: `${display.perfectMin * 100}%`,
              height: `${Math.max(0.015, display.perfectMax - display.perfectMin) * 100}%`,
            }}
          />
          <div
            className="absolute right-0 bottom-0 left-0 opacity-45"
            style={{
              height: `${display.meter * 100}%`,
              backgroundColor: accentHex,
            }}
          />
          <div
            className="absolute right-0 left-0 h-1 translate-y-1/2 bg-white shadow"
            style={{ bottom: `${display.meter * 100}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

/** Mobile-only floating thumbstick + context-aware offense/defense/rebound buttons. */
export function BasketballTouchControls({
  display,
  accentHex,
  uiFx = DEFAULT_UI_FX,
  onStickChange,
  onCrossoverOrSteal,
  onPumpFake,
  onPrimaryDown,
  onPrimaryUp,
  onEnterZone,
}: {
  display: BasketballHudDisplay;
  accentHex: string;
  uiFx?: WorldUiFxProfile;
  onStickChange: (dx: number, dz: number, sprint: boolean) => void;
  onCrossoverOrSteal: () => void;
  onPumpFake: () => void;
  onPrimaryDown: () => void;
  onPrimaryUp: () => void;
  onEnterZone: () => void;
}) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const activeIdRef = useRef<number | null>(null);

  function updateStick(clientX: number, clientY: number) {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const rawX = clientX - cx;
    const rawY = clientY - cy;
    const dist = Math.hypot(rawX, rawY);
    const clamped = Math.min(dist, maxR);
    const nx = dist > 0.01 ? (rawX / dist) * (clamped / maxR) : 0;
    const nz = dist > 0.01 ? (rawY / dist) * (clamped / maxR) : 0;
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${nx * maxR}px, ${nz * maxR}px, 0)`;
    }
    onStickChange(nx, nz, Math.hypot(nx, nz) > 0.8);
  }

  function resetStick() {
    activeIdRef.current = null;
    if (knobRef.current) knobRef.current.style.transform = "translate3d(0,0,0)";
    onStickChange(0, 0, false);
  }

  const onDefense = display.possession === "bot";
  const onLoose = display.possession === "loose";
  const zoneReady = !display.inZone && display.zoneGauge >= 100;
  const primaryLabel = onLoose
    ? "BOARD"
    : onDefense
      ? "BLOCK"
      : display.charging
        ? "REL"
        : display.canDunk
          ? "DUNK"
          : "SHOOT";

  return (
    <div className="pointer-events-none absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] z-30 flex items-end justify-between [@media(hover:hover)_and_(pointer:fine)]:hidden">
      <div
        ref={padRef}
        onPointerDown={(e) => {
          activeIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activeIdRef.current === e.pointerId) updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className={cn(
          "pointer-events-auto relative flex h-24 w-24 items-center justify-center rounded-full border border-white/20 bg-[#0B0E14]/78 [touch-action:none] [@media(max-height:520px)]:h-20 [@media(max-height:520px)]:w-20",
          uiFx.backdropBlur && "bg-[#0B0E14]/65 backdrop-blur-sm",
        )}
      >
        <div
          ref={knobRef}
          style={{ backgroundColor: accentHex }}
          className="h-9 w-9 rounded-full border-2 border-white/80 opacity-90 shadow-md [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8"
        />
      </div>

      <div className="pointer-events-auto flex flex-col items-end gap-2 [@media(max-height:520px)]:gap-1.5">
        <div className="flex items-center gap-1.5">
          {zoneReady ? (
            <button
              type="button"
              onClick={onEnterZone}
              style={{ backgroundColor: accentHex }}
              className="inline-flex h-8 items-center gap-1 rounded-full px-3 font-mono text-[10px] font-black text-white shadow-lg"
            >
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              ZONE
            </button>
          ) : null}
          {!onDefense && !onLoose ? (
            <button
              type="button"
              disabled={display.charging || display.shotLocked || display.actionCooldown > 0}
              onPointerDown={onPumpFake}
              className="inline-flex h-9 items-center justify-center rounded-full border border-white/25 bg-[#0B0E14]/82 px-3 font-mono text-[10px] font-bold text-white select-none [touch-action:manipulation] [@media(max-height:520px)]:h-8 disabled:opacity-45"
            >
              FAKE
            </button>
          ) : null}
        </div>
        <div className="flex items-center gap-2 [@media(max-height:520px)]:gap-1.5">
          <button
            type="button"
            disabled={display.charging || display.shotLocked}
            onPointerDown={onCrossoverOrSteal}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[#0B0E14]/84 font-mono text-[10px] font-black text-white select-none [touch-action:manipulation] [@media(max-height:520px)]:h-11 [@media(max-height:520px)]:w-11 disabled:opacity-45"
          >
            {onDefense ? "STEAL" : "CROSS"}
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
            style={{ backgroundColor: onDefense ? "#0EA5E9" : accentHex }}
            className="inline-flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/85 font-mono text-[11px] font-black text-white shadow-xl select-none [touch-action:manipulation] [@media(max-height:520px)]:h-14 [@media(max-height:520px)]:w-14 disabled:opacity-45"
          >
            {primaryLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Full NBA Post-Match Box Score Modal (rendered only when someone hits 21). */
export function BasketballResultCard({
  result,
  accentHex,
  uiFx = DEFAULT_UI_FX,
  onPlayAgain,
  onExit,
}: {
  result: BasketballMatchResult;
  accentHex: string;
  uiFx?: WorldUiFxProfile;
  onPlayAgain: () => void;
  onExit: () => void;
}) {
  const won = result.winner === "player";
  return (
    <div className="pointer-events-auto w-full max-w-md rounded-xl border border-border bg-surface/96 p-4 text-foreground shadow-[var(--shadow-popover)]">
      {won ? (
        <div className="mb-2.5 rounded-xl bg-slate-950/92">
          <BasketballWinHero
            title={`VICTORY · ${result.score} – ${result.botScore}`}
            subtitle={`Rank ${result.rank} · ${result.rankTitle} · ${result.makes}/${result.attempts} FG (${result.accuracyPercent}%)`}
            accentHex={accentHex}
            isUserWin
            uiFx={uiFx}
          />
        </div>
      ) : (
        <div
          className="flex items-center justify-between rounded-lg border px-3 py-2.5"
          style={{ borderColor: `${accentHex}66`, backgroundColor: `${accentHex}14` }}
        >
          <div className="flex items-center gap-3">
            <span
              className="flex h-11 w-11 items-center justify-center rounded-full font-mono text-base font-black text-white"
              style={{ backgroundColor: "#EF4444" }}
            >
              {result.rank}
            </span>
            <div>
              <p className="font-mono text-xs font-black tracking-wider uppercase">
                DEFEAT · {result.score} – {result.botScore}
              </p>
              <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                {result.rankTitle} · {result.makes}/{result.attempts} FG ({result.accuracyPercent}%)
              </p>
            </div>
          </div>
          <Award className="h-5 w-5 shrink-0 text-amber-500" aria-hidden="true" />
        </div>
      )}

      <div className="mt-2.5 grid grid-cols-5 gap-1.5 font-mono text-[10px] tabular-nums">
        <div className="rounded-lg border border-border bg-canvas px-1.5 py-1.5 text-center">
          <p className="text-[8.5px] text-muted-foreground">GREENS</p>
          <p className="font-bold text-foreground">{result.perfects}</p>
        </div>
        <div className="rounded-lg border border-border bg-canvas px-1.5 py-1.5 text-center">
          <p className="text-[8.5px] text-muted-foreground">ANKLES</p>
          <p className="font-bold text-foreground">{result.ankleBreaks}</p>
        </div>
        <div className="rounded-lg border border-border bg-canvas px-1.5 py-1.5 text-center">
          <p className="text-[8.5px] text-muted-foreground">STL</p>
          <p className="font-bold text-foreground">{result.steals}</p>
        </div>
        <div className="rounded-lg border border-border bg-canvas px-1.5 py-1.5 text-center">
          <p className="text-[8.5px] text-muted-foreground">BLK</p>
          <p className="font-bold text-foreground">{result.blocks}</p>
        </div>
        <div className="rounded-lg border border-border bg-canvas px-1.5 py-1.5 text-center">
          <p className="text-[8.5px] text-muted-foreground">REB</p>
          <p className="font-bold text-foreground">{result.rebounds}</p>
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <Button type="button" size="sm" variant="outline" onClick={onPlayAgain} className="h-9 flex-1">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Rematch
        </Button>
        <Button type="button" size="sm" onClick={onExit} className="h-9 flex-1">
          Done
        </Button>
      </div>
    </div>
  );
}
