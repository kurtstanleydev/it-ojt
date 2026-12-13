"use client";

import { Award, Eye, Flame, RotateCcw, Target, Wind, Zap } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { KUROKO_STYLE_ORDER, KUROKO_STYLES } from "@/lib/world/basketball/kuroko-styles";
import type {
  BasketballHudDisplay,
  BasketballMatchResult,
  KurokoStyleId,
} from "@/lib/world/basketball/kuroko-types";
import { cn } from "@/lib/utils";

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

/** Compact corner style dock — zero scrollbar, never blocks the court. */
export function BasketballStyleDock({
  activeStyle,
  stamina,
  inZone,
  accentHex,
  onSelectStyle,
}: {
  activeStyle: KurokoStyleId;
  stamina: number;
  inZone: boolean;
  accentHex: string;
  onSelectStyle: (styleId: KurokoStyleId) => void;
}) {
  return (
    <div className="pointer-events-auto flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5 px-1">
        <span className="font-mono text-[9px] font-bold tracking-wider text-white/75 uppercase">
          {inZone ? "MAX" : "STM"}
        </span>
        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-black/55 ring-1 ring-white/15">
          <div
            className="h-full rounded-full transition-[width] duration-75"
            style={{
              width: `${inZone ? 100 : stamina}%`,
              backgroundColor: inZone
                ? accentHex
                : stamina < 25
                  ? "#F59E0B"
                  : "#F8FAFC",
            }}
          />
        </div>
      </div>

      <div className="flex items-center gap-1 rounded-full border border-white/12 bg-[#0B0E14]/82 p-1 backdrop-blur-md">
        {KUROKO_STYLE_ORDER.map((id, idx) => {
          const spec = KUROKO_STYLES[id];
          const active = activeStyle === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectStyle(id)}
              title={`${spec.title} — ${spec.signatureName} (${idx + 1})`}
              style={
                active
                  ? { backgroundColor: `${spec.accentHex}2E`, borderColor: spec.accentHex }
                  : undefined
              }
              className={cn(
                "flex h-7 items-center gap-1 rounded-full border px-2 font-mono text-[10px] font-bold transition-colors",
                active
                  ? "text-white"
                  : "border-transparent text-white/65 hover:bg-white/10 hover:text-white",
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

/** Floating NBA 2K vertical shot timing meter — appears only during shot charge/grade. */
export function BasketballShotMeter({
  display,
  accentHex,
}: {
  display: BasketballHudDisplay;
  accentHex: string;
}) {
  const showMeter = display.charging || display.releaseGradeTimer > 0;
  if (!showMeter) return null;

  const gradeColor =
    display.lastReleaseGrade === "GREEN"
      ? "#22C55E"
      : display.lastReleaseGrade === "GOOD"
        ? accentHex
        : "#F87171";

  return (
    <div className="pointer-events-none absolute top-1/2 right-4 z-30 flex -translate-y-1/2 flex-col items-center gap-2">
      {display.lastReleaseGrade ? (
        <span
          style={{ borderColor: gradeColor, color: gradeColor }}
          className="rounded-full border bg-[#0B0E14]/92 px-2.5 py-0.5 font-mono text-[10px] font-black tracking-wider uppercase shadow-lg"
        >
          {display.lastReleaseGrade === "GREEN" ? "GREEN!" : display.lastReleaseGrade}
        </span>
      ) : (
        <span className="rounded-full bg-[#0B0E14]/85 px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-wider text-white/90 uppercase">
          {display.canDunk ? "DUNK" : `${display.shotPoints}PT`}
        </span>
      )}

      <div className="relative h-40 w-4 overflow-hidden rounded-full border border-white/25 bg-[#0B0E14]/88 shadow-xl">
        {/* Sweet window */}
        <div
          className="absolute right-0 left-0 bg-emerald-400/35"
          style={{
            bottom: `${display.sweetMin * 100}%`,
            height: `${(display.sweetMax - display.sweetMin) * 100}%`,
          }}
        />
        {/* Perfect Green Release notch */}
        <div
          className="absolute right-0 left-0"
          style={{
            bottom: `${display.perfectMin * 100}%`,
            height: `${(display.perfectMax - display.perfectMin) * 100}%`,
            backgroundColor: "#22C55E",
          }}
        />
        {/* Live fill */}
        <div
          className="absolute right-0 bottom-0 left-0 opacity-45"
          style={{
            height: `${display.meter * 100}%`,
            backgroundColor: accentHex,
          }}
        />
        {/* Crisp pointer tick */}
        <div
          className="absolute right-0 left-0 h-1 translate-y-1/2 bg-white shadow"
          style={{ bottom: `${display.meter * 100}%` }}
        />
      </div>
    </div>
  );
}

/** Mobile-only floating thumbstick + arcade action buttons tucked in bottom corners. */
export function BasketballTouchControls({
  display,
  accentHex,
  onStickChange,
  onCrossover,
  onStartCharge,
  onReleaseShot,
  onEnterZone,
}: {
  display: BasketballHudDisplay;
  accentHex: string;
  onStickChange: (dx: number, dz: number, sprint: boolean) => void;
  onCrossover: () => void;
  onStartCharge: () => void;
  onReleaseShot: () => void;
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
    onStickChange(nx, nz, Math.hypot(nx, nz) > 0.82);
  }

  function resetStick() {
    activeIdRef.current = null;
    if (knobRef.current) knobRef.current.style.transform = "translate3d(0,0,0)";
    onStickChange(0, 0, false);
  }

  const zoneReady = !display.inZone && display.zoneGauge >= 100;

  return (
    <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-30 flex items-end justify-between md:hidden">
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
        className="pointer-events-auto relative flex h-24 w-24 items-center justify-center rounded-full border border-white/20 bg-[#0B0E14]/65 backdrop-blur-sm [touch-action:none]"
      >
        <div
          ref={knobRef}
          style={{ backgroundColor: accentHex }}
          className="h-9 w-9 rounded-full border-2 border-white/80 opacity-90 shadow-md"
        />
      </div>

      <div className="pointer-events-auto flex flex-col items-end gap-2">
        {zoneReady ? (
          <button
            type="button"
            onClick={onEnterZone}
            style={{ backgroundColor: accentHex }}
            className="inline-flex h-8 items-center gap-1 rounded-full px-3 font-mono text-[10.5px] font-black text-white shadow-lg"
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            ZONE
          </button>
        ) : null}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={display.charging || display.shotLocked || display.crossoverCooldown > 0}
            onPointerDown={onCrossover}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[#0B0E14]/82 font-mono text-[10px] font-black text-white select-none [touch-action:manipulation] disabled:opacity-45"
          >
            {display.crossoverCooldown > 0 ? display.crossoverCooldown.toFixed(1) : "CROSS"}
          </button>
          <button
            type="button"
            disabled={display.shotLocked}
            onPointerDown={onStartCharge}
            onPointerUp={onReleaseShot}
            onPointerLeave={onReleaseShot}
            onPointerCancel={onReleaseShot}
            style={{ backgroundColor: accentHex }}
            className="inline-flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/80 font-mono text-[11px] font-black text-white shadow-xl select-none [touch-action:manipulation] disabled:opacity-45"
          >
            {display.charging ? "REL" : display.canDunk ? "DUNK" : "SHOOT"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Post-match box score card — only rendered after the 60s buzzer. */
export function BasketballResultCard({
  result,
  accentHex,
  onPlayAgain,
  onExit,
}: {
  result: BasketballMatchResult;
  accentHex: string;
  onPlayAgain: () => void;
  onExit: () => void;
}) {
  return (
    <div className="pointer-events-auto w-full max-w-sm rounded-xl border border-border bg-surface/96 p-4 text-foreground shadow-[var(--shadow-popover)]">
      <div
        className="flex items-center justify-between rounded-lg border px-3 py-2.5"
        style={{ borderColor: `${accentHex}66`, backgroundColor: `${accentHex}14` }}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-11 w-11 items-center justify-center rounded-full font-mono text-base font-black text-white"
            style={{ backgroundColor: accentHex }}
          >
            {result.rank}
          </span>
          <div>
            <p className="text-sm font-bold text-foreground">
              {result.score} PTS · {result.rankTitle}
            </p>
            <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
              {result.makes}/{result.attempts} FG ({result.accuracyPercent}%) ·{" "}
              {result.bestStreak}x streak
            </p>
          </div>
        </div>
        <Award className="h-5 w-5 shrink-0 text-amber-500" aria-hidden="true" />
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-1.5 font-mono text-[10.5px] tabular-nums">
        <div className="rounded-lg border border-border bg-canvas px-2 py-1.5 text-center">
          <p className="text-[9.5px] text-muted-foreground">GREENS</p>
          <p className="font-bold text-foreground">{result.perfects}</p>
        </div>
        <div className="rounded-lg border border-border bg-canvas px-2 py-1.5 text-center">
          <p className="text-[9.5px] text-muted-foreground">ANKLES</p>
          <p className="font-bold text-foreground">{result.ankleBreaks}</p>
        </div>
        <div className="rounded-lg border border-border bg-canvas px-2 py-1.5 text-center">
          <p className="text-[9.5px] text-muted-foreground">ZONES</p>
          <p className="font-bold text-foreground">{result.zonesEntered}</p>
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <Button type="button" size="sm" variant="outline" onClick={onPlayAgain} className="h-9 flex-1">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Run It Back
        </Button>
        <Button type="button" size="sm" onClick={onExit} className="h-9 flex-1">
          Done
        </Button>
      </div>
    </div>
  );
}
