"use client";

import { AlertTriangle, Coins, Flag, Pause, RotateCcw, Trophy, Zap } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { ITEM_FRAME_TONE } from "@/components/world/world-kart-item-art";
import { KartPowerItemArt, WorldKartItemRoulette } from "@/components/world/world-kart-item-roulette";
import { MinigameMatchMenu } from "@/components/world/world-minigame-pause";
import { BrakeRotorIcon, DriftSlideIcon, SteerChevronIcon, ThrottleChevronIcon } from "@/components/world/world-moto-pedal-icons";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import { getKartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import { KART_ITEM_LABELS, MAX_KART_COINS } from "@/lib/world/vehicles/kart-items";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";
import { getKartChassisSpec } from "@/lib/world/vehicles/kart-roster";
import { cn } from "@/lib/utils";

export interface KartTouchControlPatch {
  throttle?: number;
  brake?: number;
  drift?: number;
  steer?: number;
  useItem?: boolean;
  useAbility?: boolean;
}

export interface WorldKartHudProps {
  frame: KartRaceLiveFrame;
  paused: boolean;
  isCompactLandscape?: boolean;
  graphicsQuality?: WorldGraphicsQuality;
  onSetPaused: (paused: boolean) => void;
  onRestart: () => void;
  onChangeMode?: () => void;
  onExit: () => void;
  onKartControl: (patch: KartTouchControlPatch) => void;
}

const RIVAL_DOT_COLORS = ["#38BDF8", "#F59E0B", "#10B981", "#A855F7", "#F97316"] as const;

function fmtTime(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = s - m * 60;
  return m > 0 ? `${m}:${rem < 10 ? "0" : ""}${rem.toFixed(2)}` : `${rem.toFixed(2)}s`;
}

export function WorldKartHud({
  frame, paused, isCompactLandscape = false, graphicsQuality = "balanced",
  onSetPaused, onRestart, onChangeMode, onExit, onKartControl,
}: WorldKartHudProps) {
  const uiFx = getWorldUiFxProfile(graphicsQuality);
  const [autoGas, setAutoGas] = useState(false);
  const autoGasRef = useRef(false);
  const [pressed, setPressed] = useState({ left: false, right: false, brake: false, drift: false, gas: false });
  const pressedRef = useRef({ left: false, right: false, brake: false, drift: false, gas: false });

  const track = getKartTrackSpec(frame.trackId);
  const trackSvgPath = useMemo(() => {
    const pts = track.splinePoints;
    if (pts.length === 0) return "";
    return `${pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(" ")} Z`;
  }, [track]);

  const emitControls = useCallback(() => {
    const p = pressedRef.current;
    const throttle = p.brake ? 0 : (p.gas || autoGasRef.current ? 1 : 0);
    onKartControl({
      steer: (p.left ? 1 : 0) - (p.right ? 1 : 0),
      throttle,
      brake: p.brake ? 1 : 0,
      drift: p.drift ? 1 : 0,
    });
  }, [onKartControl]);

  const triggerItem = useCallback(() => {
    onKartControl({ useItem: true });
  }, [onKartControl]);

  const triggerAbility = useCallback(() => {
    onKartControl({ useAbility: true });
  }, [onKartControl]);

  const toggleAutoGas = useCallback(() => {
    const next = !autoGasRef.current;
    autoGasRef.current = next;
    setAutoGas(next);
    emitControls();
  }, [emitControls]);

  const setKeyState = useCallback(
    (key: keyof typeof pressedRef.current, active: boolean) => {
      if (pressedRef.current[key] === active) return;
      pressedRef.current[key] = active;
      setPressed({ ...pressedRef.current });
      emitControls();
    },
    [emitControls],
  );

  useEffect(() => {
    const clearAll = () => {
      pressedRef.current = { left: false, right: false, brake: false, drift: false, gas: false };
      setPressed({ left: false, right: false, brake: false, drift: false, gas: false });
      onKartControl({ throttle: 0, brake: 0, drift: 0, steer: 0, useItem: false });
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onSetPaused(!paused); }
    };
    window.addEventListener("blur", clearAll);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("blur", clearAll);
      window.removeEventListener("keydown", onKeyDown);
      onKartControl({ throttle: 0, brake: 0, drift: 0, steer: 0, useItem: false });
    };
  }, [onKartControl, onSetPaused, paused]);

  function bindHold(key: keyof typeof pressedRef.current) {
    return {
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        setKeyState(key, true);
      },
      onPointerUp: (e: PointerEvent<HTMLButtonElement>) => { e.stopPropagation(); setKeyState(key, false); },
      onPointerCancel: () => setKeyState(key, false),
      onLostPointerCapture: () => setKeyState(key, false),
    };
  }

  const isTimeTrial = frame.mode === "time-trial";
  const posTone =
    frame.position === 1 ? "border-amber-400/75 bg-amber-500/20 text-amber-200"
      : frame.position === 2 ? "border-slate-300/60 bg-slate-400/15 text-slate-100"
        : "border-orange-500/60 bg-orange-600/18 text-orange-200";
  const showGo = frame.status === "racing" && frame.totalRaceSec < 0.85;
  const turboPct = frame.boostActive ? 100 : Math.round(frame.driftCharge * 100);
  const turboTone =
    frame.turboStage === 3 || (frame.boostActive && frame.speedKph >= 124)
      ? "bg-purple-400 shadow-[0_0_12px_rgba(192,132,252,0.85)]"
      : frame.boostActive || frame.turboStage === 2
        ? "bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.75)]"
        : frame.turboStage === 1 ? "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.65)]" : "bg-zinc-400";
  const wingCls = isCompactLandscape ? "h-[54px] w-[64px]" : "h-[62px] w-[70px]";
  const placeLabel = isTimeTrial
    ? "Time Trial Complete"
    : frame.position === 1 ? "1st Place" : frame.position === 2 ? "2nd Place" : frame.position === 3 ? "3rd Place" : `${frame.position}th Place`;

  const activeItem = frame.items.roulettePreview ?? frame.items.heldItem;
  const itemReady = Boolean(frame.items.heldItem && frame.items.rouletteTimer <= 0);
  const abilityReady = frame.items.abilityCharge >= 0.999;
  const abilityPct = Math.round(frame.items.abilityCharge * 100);
  const chassis = getKartChassisSpec(frame.kartId);
  const sf = track.startFinishPos;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 select-none overflow-hidden">
      {/* Radial Boost & Superpower Speed-Lines Veil (compositor-only, hidden on potato) */}
      {!paused && uiFx.microMotion && (frame.boostActive || frame.player.hyperJetActive || frame.items.abilityActiveTimer > 0) ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background: frame.items.abilityActiveTimer > 0
              ? "radial-gradient(circle at 50% 50%, transparent 42%, rgba(250,204,21,0.32) 78%, rgba(56,189,248,0.42) 100%)"
              : "radial-gradient(circle at 50% 50%, transparent 48%, rgba(56,189,248,0.22) 82%, rgba(250,204,21,0.34) 100%)",
          }}
        />
      ) : null}

      {/* Blooper Ink Splatter Overlay (fades smoothly or clears instantly on Boost!) */}
      {!paused && frame.items.inkTimer > 0 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
          style={{ opacity: Math.min(0.88, frame.items.inkTimer / 1.4) }}
        >
          <div className="absolute top-[18%] left-[22%] h-36 w-40 rounded-full bg-zinc-950/90 blur-[2px]" />
          <div className="absolute top-[34%] right-[20%] h-44 w-44 rounded-full bg-zinc-950/90 blur-[2px]" />
          <div className="absolute bottom-[26%] left-[44%] h-32 w-36 rounded-full bg-zinc-950/85 blur-[2px]" />
        </div>
      ) : null}

      {/* Incoming Blue Shell / Firework Threat Warning Alert */}
      {!paused && frame.items.incomingThreat ? (
        <div className="pointer-events-none absolute top-[72px] left-1/2 z-40 -translate-x-1/2">
          <div className="inline-flex animate-pulse items-center gap-1.5 rounded-xl border-2 border-cyan-300 bg-rose-950/92 px-3 py-1 font-mono text-[11px] font-black tracking-[0.14em] text-white uppercase shadow-xl">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            {frame.items.incomingThreat === "blue-shell" ? "SPINY SHELL INCOMING!" : "ROCKET BEHIND!"}
          </div>
        </div>
      ) : null}
      {/* Top Bar: POS / LAP / Timer + Auto-Gas / Pause (with Iconic Center Item Box Roulette!) */}
      <div className="pointer-events-auto absolute top-2.5 right-3 left-3 flex items-center justify-between gap-2">
        <div className={cn("flex items-center gap-2 rounded-xl border border-zinc-700/85 bg-zinc-950/90 px-2.5 py-1.5 text-zinc-100 shadow-lg", uiFx.backdropBlur && "backdrop-blur-xs")}>
          <span className={cn("rounded-lg border px-2 py-0.5 font-mono text-xs font-black tabular-nums", isTimeTrial ? "border-sky-400/60 bg-sky-500/20 text-sky-200" : posTone)}>
            {isTimeTrial ? "TT" : `POS ${frame.position}/${frame.totalRacers}`}
          </span>
          <span className="font-mono text-xs font-extrabold tracking-wide text-zinc-200 tabular-nums">LAP {frame.lap}/{frame.totalLaps}</span>
          <span aria-hidden="true" className="h-3.5 w-[1px] bg-zinc-700" />
          <div className="flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-xs font-bold text-white">{fmtTime(frame.totalRaceSec)}</span>
            {frame.items.lastLapDeltaSec !== null && !isCompactLandscape ? (
              <span className={cn("hidden text-[10px] font-black md:inline", frame.items.lastLapDeltaSec <= 0 ? "text-emerald-300" : "text-rose-300")}>
                {frame.items.lastLapDeltaSec <= 0 ? "" : "+"}{frame.items.lastLapDeltaSec.toFixed(2)}s
              </span>
            ) : frame.bestLapSec !== null && !isCompactLandscape ? <span className="hidden text-[10px] font-semibold text-emerald-300 md:inline">BEST {fmtTime(frame.bestLapSec)}</span> : null}
          </div>
          <span aria-hidden="true" className="h-3.5 w-[1px] bg-zinc-700" />
          <span className="inline-flex items-center gap-1 font-mono text-xs font-black text-amber-300 tabular-nums" title="Golden Coins (+1.5 kph top speed each)">
            <Coins className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            {frame.items.coins}/{MAX_KART_COINS}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleAutoGas}
            aria-pressed={autoGas}
            className={cn(
              "inline-flex h-9 items-center rounded-xl border px-2.5 font-mono text-[10.5px] font-bold tracking-wider uppercase shadow-md active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hidden",
              autoGas ? "border-emerald-400/80 bg-emerald-500/25 text-emerald-200" : "border-zinc-700/85 bg-zinc-950/90 text-zinc-300",
            )}
          >
            Auto-Gas
          </button>
          <button
            type="button"
            onClick={() => onSetPaused(!paused)}
            aria-label="Pause Go-Kart race"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-700/85 bg-zinc-950/90 px-3 font-mono text-[11px] font-bold tracking-wider uppercase text-zinc-100 shadow-md hover:border-zinc-500 active:scale-95"
          >
            <Pause className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span className="hidden sm:inline">Pause</span>
          </button>
        </div>
      </div>

      {/* Iconic Top-Center Mario Kart Item Box Roulette (kept mounted across pause so reel/flash never reset!) */}
      {frame.status !== "finished" ? (
        <WorldKartItemRoulette
          heldItem={frame.items.heldItem}
          rouletteTimer={frame.items.rouletteTimer}
          rouletteDuration={frame.items.rouletteDuration}
          roulettePreview={frame.items.roulettePreview}
          rouletteTarget={frame.items.rouletteTarget}
          rouletteSeq={frame.items.rouletteSeq}
          itemLockSeq={frame.items.itemLockSeq}
          nextItem={frame.items.nextItem}
          nextRouletteTimer={frame.items.nextRouletteTimer}
          nextRoulettePreview={frame.items.nextRoulettePreview}
          nextRouletteTarget={frame.items.nextRouletteTarget}
          nextRouletteSeq={frame.items.nextRouletteSeq}
          nextItemLockSeq={frame.items.nextItemLockSeq}
          tripleNitroCharges={frame.items.tripleNitroCharges}
          paused={paused}
          isCompactLandscape={isCompactLandscape}
          uiFx={uiFx}
          onTriggerItem={triggerItem}
        />
      ) : null}

      {/* Live Track Radar for Active Circuit */}
      <div className="absolute top-14 right-3 hidden overflow-hidden rounded-xl border border-zinc-700/80 bg-zinc-950/84 p-1.5 shadow-lg sm:block">
        <svg viewBox={track.radarViewBox} className="h-[96px] w-[100px]" aria-hidden="true">
          <path d={trackSvgPath} fill="none" stroke="rgba(148,163,184,0.48)" strokeWidth="22" strokeLinejoin="round" />
          <path d={trackSvgPath} fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="4.5" strokeLinejoin="round" />
          <line x1={sf.x - 15} y1={sf.z} x2={sf.x + 15} y2={sf.z} stroke="#F8FAFC" strokeWidth="6" />
          {frame.items.bananas.map((b, idx) => (
            <circle key={`b-${idx}`} cx={b.x} cy={b.z} r="6.5" fill="#FACC15" />
          ))}
          {frame.items.oilBombs.map((o, idx) => (
            <circle key={`ob-${idx}`} cx={o.x} cy={o.z} r="8" fill="#64748B" />
          ))}
          {frame.items.shells.map((s, idx) => (
            <circle key={`s-${idx}`} cx={s.x} cy={s.z} r="8" fill="#FB7185" />
          ))}
          {frame.items.blueShell.active ? (
            <circle cx={frame.items.blueShell.x} cy={frame.items.blueShell.z} r="10.5" fill="#06B6D4" stroke="#FFFFFF" strokeWidth="3" />
          ) : null}
          {frame.rivals.map((rv, idx) => (
            <circle key={idx} cx={rv.x} cy={rv.z} r="10.5" fill={RIVAL_DOT_COLORS[idx] ?? "#94A3B8"} stroke="#0F172A" strokeWidth="3.5" />
          ))}
          <circle cx={frame.player.x} cy={frame.player.z} r="12.5" fill="#EF4444" stroke="#FFFFFF" strokeWidth="4" />
        </svg>
      </div>

      {!paused && (frame.status === "countdown" || showGo) ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className={cn("rounded-2xl border bg-zinc-950/92 px-7 py-3 font-mono text-5xl font-black tabular-nums shadow-2xl", showGo ? "border-emerald-400/80 text-emerald-400" : "border-amber-400/75 text-amber-300")}>
            {showGo ? "GO!" : Math.max(1, Math.ceil(frame.countdownSec))}
          </div>
        </div>
      ) : null}

      {!paused && (frame.wrongWay || frame.eventBanner) ? (
        <div className={cn("absolute left-1/2 -translate-x-1/2", isCompactLandscape ? "top-[92px]" : "top-[156px] sm:top-[112px]")}>
          {frame.wrongWay ? (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/85 bg-rose-950/92 px-3.5 py-1.5 font-mono text-xs font-black tracking-[0.16em] text-rose-100 shadow-lg">
              <AlertTriangle className="h-4 w-4 text-rose-400" aria-hidden="true" />
              <span>WRONG WAY</span>
            </div>
          ) : (
            <div className="inline-flex items-center rounded-xl border border-amber-400/80 bg-zinc-950/92 px-3.5 py-1 font-mono text-xs font-black tracking-[0.14em] text-amber-300 shadow-lg">
              {frame.eventBanner}
            </div>
          )}
        </div>
      ) : null}

      {/* Quiet Checkered Finish Card */}
      {frame.status === "finished" && !paused ? (
        <div className={cn("pointer-events-auto absolute inset-0 z-40 flex items-center justify-center p-4", uiFx.scrimClass)}>
          <div className="w-full max-w-[320px] overflow-hidden rounded-2xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]">
            <div className="space-y-2 p-5 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-canvas text-primary">
                {frame.position === 1 ? <Trophy className="h-5 w-5" aria-hidden="true" /> : <Flag className="h-5 w-5" aria-hidden="true" />}
              </div>
              <div>
                <p className="text-[15px] font-semibold tracking-[-0.02em] text-foreground">{placeLabel}</p>
                <p className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">{fmtTime(frame.totalRaceSec)}</p>
                {frame.bestLapSec !== null ? (
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">Best lap {fmtTime(frame.bestLapSec)}</p>
                ) : null}
              </div>
            </div>
            <div className="flex gap-2 border-t border-border bg-canvas/65 p-3.5">
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:opacity-92 active:scale-[0.98]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />Race Again
              </button>
              <button
                type="button"
                onClick={onExit}
                className="inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-border bg-surface text-xs font-medium text-foreground hover:bg-subtle active:scale-[0.98]"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Gunmetal Speedometer + 3-Stage Turbo Bar + Signature Ability Gauge */}
      <div className={cn("absolute left-1/2 -translate-x-1/2 flex flex-col items-center gap-1", isCompactLandscape ? "bottom-2.5" : "bottom-[142px] sm:bottom-3")}>
        <div className="flex items-end gap-2">
          <button
            type="button"
            disabled={!abilityReady}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (abilityReady) triggerAbility();
            }}
            onClick={triggerAbility}
            title={`${chassis.abilityName} [Q]`}
            className={cn(
              "pointer-events-auto flex h-[54px] flex-col items-center justify-center rounded-2xl border px-2.5 font-mono transition-transform duration-75",
              abilityReady
                ? "animate-pulse cursor-pointer border-amber-300 bg-amber-500/28 text-amber-100 shadow-[0_0_22px_rgba(250,204,21,0.6)] active:scale-95"
                : frame.items.abilityActiveTimer > 0
                  ? "border-sky-400 bg-sky-500/25 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.45)]"
                  : "border-zinc-700/85 bg-zinc-950/88 text-zinc-400",
            )}
          >
            <Zap className={cn("h-4 w-4", abilityReady ? "text-amber-300" : frame.items.abilityActiveTimer > 0 ? "text-sky-300" : "text-zinc-500")} aria-hidden="true" />
            <span className="mt-0.5 text-[9px] font-black tracking-wider uppercase tabular-nums">
              {frame.items.abilityActiveTimer > 0 ? "ACTIVE" : abilityReady ? "[Q] GO" : `${abilityPct}%`}
            </span>
          </button>

          <div className="flex w-[166px] flex-col gap-1 rounded-2xl border border-zinc-700/85 bg-zinc-950/92 px-3 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_10px_22px_rgba(0,0,0,0.5)]">
            <div className="flex items-baseline justify-between font-mono tabular-nums">
              <span className="text-2xl leading-none font-black text-white">{frame.speedKph}</span>
              <span className={cn("text-[9.5px] font-black tracking-widest uppercase", frame.items.hyperJetTimer > 0 ? "text-emerald-300" : frame.items.starTimer > 0 ? "text-amber-300" : frame.items.magnetTimer > 0 ? "text-fuchsia-300" : frame.items.freezeTimer > 0 ? "text-cyan-300" : frame.items.dizzyTimer > 0 ? "text-pink-300" : frame.items.shieldTimer > 0 ? "text-sky-300" : frame.items.inShortcut ? "text-emerald-300" : frame.items.activeSurfaceZone === "wind" ? "text-cyan-300" : frame.items.activeSurfaceZone === "ice-wet" ? "text-sky-200" : frame.inGravel ? "text-amber-400" : frame.turboStage === 3 ? "text-purple-300" : frame.boostActive || frame.turboStage === 2 ? "text-amber-300" : frame.turboStage === 1 || frame.drafting ? "text-sky-300" : "text-zinc-400")}>
                {frame.items.hyperJetTimer > 0 ? "JET" : frame.items.starTimer > 0 ? "STAR" : frame.items.magnetTimer > 0 ? "MAGNET" : frame.items.freezeTimer > 0 ? "FROZEN" : frame.items.dizzyTimer > 0 ? "DIZZY" : frame.items.shieldTimer > 0 ? "SHIELD" : frame.items.inShortcut ? "CUT!" : frame.items.activeSurfaceZone === "wind" ? "WIND+" : frame.items.activeSurfaceZone === "ice-wet" ? "SLICK" : frame.inGravel ? track.runoffLabel : frame.boostActive ? "TURBO" : frame.turboStage === 3 ? "ULTRA" : frame.isDrifting ? "DRIFT" : frame.drafting ? "DRAFT" : "KPH"}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div className={cn("h-full rounded-full transition-[width] duration-75", turboTone)} style={{ width: `${turboPct}%` }} />
            </div>
          </div>
        </div>
        {!isCompactLandscape ? (
          <span className="hidden rounded-full border border-zinc-700/75 bg-zinc-950/85 px-2.5 py-0.5 font-mono text-[9.5px] font-semibold text-zinc-300 [@media(hover:hover)_and_(pointer:fine)]:inline-block">
            WASD Drive · Space Drift/Trick · E Item · Q Superpower · Esc Pause
          </span>
        ) : null}
      </div>

      {/* Touch Controls: Left Steering + Item Trigger, Right Drift / Brake / Gas */}
      {!paused && frame.status !== "finished" ? (
        <div className={cn("pointer-events-none absolute inset-x-3 bottom-3 items-end justify-between", isCompactLandscape ? "flex" : "flex [@media(hover:hover)_and_(pointer:fine)]:hidden")}>
          <div className="pointer-events-auto flex flex-col items-start gap-2">
            {activeItem ? (
              <button
                type="button"
                disabled={!itemReady}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (itemReady) triggerItem();
                }}
                aria-label={itemReady && frame.items.heldItem ? `Use ${KART_ITEM_LABELS[frame.items.heldItem]}` : "Rolling item"}
                className={cn(
                  "flex h-11 items-center gap-1.5 rounded-2xl border-2 px-3.5 font-mono text-[10px] font-black tracking-wider uppercase shadow-lg transition-transform duration-75 active:scale-95",
                  ITEM_FRAME_TONE[activeItem].touch,
                  frame.items.rouletteTimer > 0 && "animate-pulse",
                )}
              >
                <KartPowerItemArt kind={activeItem} className="h-5 w-5" />
                <span>{itemReady ? "USE ITEM" : "ROLLING"}</span>
              </button>
            ) : null}
            <div className="flex items-center gap-1.5">
              <button type="button" aria-label="Steer left" {...bindHold("left")} className={cn("flex touch-none items-center justify-center rounded-l-2xl rounded-r-lg border bg-zinc-950/90 text-zinc-100 shadow-lg transition-transform duration-75", wingCls, pressed.left ? "scale-[0.95] border-sky-400 bg-sky-500/22 text-sky-200" : "border-zinc-700/85")}>
                <SteerChevronIcon dir="left" className="h-6 w-6" />
              </button>
              <button type="button" aria-label="Steer right" {...bindHold("right")} className={cn("flex touch-none items-center justify-center rounded-l-lg rounded-r-2xl border bg-zinc-950/90 text-zinc-100 shadow-lg transition-transform duration-75", wingCls, pressed.right ? "scale-[0.95] border-sky-400 bg-sky-500/22 text-sky-200" : "border-zinc-700/85")}>
                <SteerChevronIcon dir="right" className="h-6 w-6" />
              </button>
            </div>
          </div>

          <div className="pointer-events-auto flex items-end gap-2">
            <div className="flex flex-col items-center gap-1.5">
              <button type="button" aria-label="Drift turbo" {...bindHold("drift")} className={cn("flex touch-none flex-col items-center justify-center gap-0.5 rounded-t-2xl rounded-b-xl border bg-zinc-950/90 font-mono text-[8.5px] font-black tracking-wider shadow-lg transition-transform duration-75", isCompactLandscape ? "h-[46px] w-[58px]" : "h-[50px] w-[66px]", pressed.drift ? "scale-[0.94] border-amber-400 bg-amber-500/28 text-amber-100" : "border-amber-500/55 text-amber-200")}>
                <DriftSlideIcon className="h-3.5 w-3.5 text-amber-400" />
                <span className="leading-none">DRIFT</span>
              </button>
              <button type="button" aria-label="Brake" {...bindHold("brake")} className={cn("flex touch-none flex-col items-center justify-center gap-0.5 rounded-full border-2 bg-zinc-950/92 font-mono text-[8.5px] font-black tracking-wider shadow-lg transition-transform duration-75", isCompactLandscape ? "h-[54px] w-[54px]" : "h-[62px] w-[62px]", pressed.brake ? "scale-[0.94] border-rose-400 bg-rose-600/32 text-rose-100" : "border-rose-500/65 text-rose-200")}>
                <BrakeRotorIcon className="h-5 w-5 text-rose-400" />
                <span className="leading-none">BRAKE</span>
              </button>
            </div>
            <button type="button" aria-label="Throttle gas" {...bindHold("gas")} className={cn("flex touch-none flex-col items-center justify-between rounded-2xl border-2 bg-zinc-950/92 py-2.5 font-mono text-[9.5px] font-black tracking-wider shadow-lg transition-transform duration-75", isCompactLandscape ? "h-[104px] w-[54px]" : "h-[118px] w-[62px]", pressed.gas || autoGas ? "scale-[0.96] border-emerald-400 bg-emerald-500/26 text-white" : "border-emerald-500/70 text-emerald-100")}>
              <ThrottleChevronIcon className="h-6 w-5 text-emerald-400" />
              <span className="leading-none">{autoGas ? "AUTO" : "GAS"}</span>
            </button>
          </div>
        </div>
      ) : null}

      {paused ? (
        <MinigameMatchMenu
          title={track.name}
          theme="karting"
          subtitle={isTimeTrial ? `Lap ${frame.lap}/${frame.totalLaps} · Time Trial` : `Lap ${frame.lap}/${frame.totalLaps} · Pos ${frame.position}/${frame.totalRacers}`}
          uiFx={uiFx}
          onResume={() => onSetPaused(false)}
          onChangeMode={onChangeMode ? () => { onSetPaused(false); onChangeMode(); } : undefined}
          onOpenTutorial={() => { onSetPaused(false); onRestart(); }}
          tutorialLabel="Restart Race"
          onExit={onExit}
          exitLabel="Exit Circuit"
        />
      ) : null}
    </div>
  );
}
