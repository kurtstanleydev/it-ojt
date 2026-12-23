"use client";

import { Camera, Flame, Gauge, Menu, Pause, Play, X } from "lucide-react";
import { useRef } from "react";
import {
  FC_BLOCK_CD, FC_FAKE_CD, FC_SKILL_CD, FC_STEAL_CD,
  type FullCourtLiveFrame,
} from "@/lib/world/basketball/fullcourt-types";
import { getWorldUiFxProfile, type WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const DEFAULT_UI_FX = getWorldUiFxProfile("balanced");
const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60";
const HOVER_CHIP = "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.1]";

export function formatCourtClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Shared symmetrical Full-Court broadcast scorebug + decoupled top-right controls. */
export function FullCourtScorebug({
  frame,
  uiFx = DEFAULT_UI_FX,
  mode = "solo",
  onToggleCam,
  onToggleMeter,
  onOpenMenu,
  onExit,
}: {
  frame: FullCourtLiveFrame;
  uiFx?: WorldUiFxProfile;
  mode?: "solo" | "online";
  onToggleCam?: () => void;
  onToggleMeter?: () => void;
  onOpenMenu: () => void;
  onExit: () => void;
}) {
  const lowShotClock = frame.shotClockSec <= 4;
  const glassSurface = cn(
    "border border-white/14 bg-slate-950/90 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
    uiFx.backdropBlur && "backdrop-blur-md",
    uiFx.cardShadows && "shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_10px_28px_-8px_rgba(0,0,0,0.65)]",
  );

  return (
    <div className="pointer-events-none absolute top-3 right-3 left-3 z-40 flex items-start justify-between gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr] [@media(max-height:520px)]:top-1.5">
      <div aria-hidden="true" className="hidden sm:block" />

      <div className={cn("pointer-events-auto flex h-10 items-center gap-2.5 rounded-xl px-3 font-mono [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:gap-2 [@media(max-height:520px)]:px-2.5", glassSurface)}>
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-sky-400" aria-hidden="true" />
          <span className="text-[10.5px] font-semibold tracking-wider text-white/70">BLU</span>
          <span className="min-w-[1.5ch] text-center text-[17px] font-extrabold leading-none text-white tabular-nums">{frame.blueScore}</span>
        </div>

        <span className="text-xs text-white/30" aria-hidden="true">–</span>

        <div className="flex items-center gap-2">
          <span className="min-w-[1.5ch] text-center text-[17px] font-extrabold leading-none text-white/90 tabular-nums">{frame.redScore}</span>
          <span className="text-[10.5px] font-semibold tracking-wider text-white/70">RED</span>
          <span className="h-4 w-1 rounded-full bg-rose-400" aria-hidden="true" />
        </div>

        <span aria-hidden="true" className="h-4 w-px bg-white/14" />

        <span className="text-[11px] font-bold text-white/85 tabular-nums">
          Q{frame.quarter} {formatCourtClock(frame.clockSec)}
        </span>
        <span className={cn("rounded-md px-1.5 py-0.5 text-[10.5px] font-extrabold tabular-nums", lowShotClock ? "bg-rose-600 text-white" : "bg-white/10 text-amber-300")}>
          :{String(Math.ceil(frame.shotClockSec)).padStart(2, "0")}
        </span>
      </div>

      <div className={cn("pointer-events-auto flex h-9 shrink-0 items-center gap-0.5 justify-self-end rounded-xl p-1", glassSurface)}>
        {onToggleMeter ? (
          <button
            type="button"
            onClick={onToggleMeter}
            aria-label={frame.meterOff ? "Shot meter off (+5% realism bonus), tap to enable" : "Shot meter on, tap to disable for +5% bonus"}
            title="Toggle Shot Meter (M) · Off = +5% Make Bonus"
            className={cn(
              "inline-flex h-7 items-center gap-1 rounded-lg px-2 font-mono text-[10px] font-bold transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.95]",
              frame.meterOff ? "bg-emerald-500/20 text-emerald-300" : "text-white/80 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white",
              FOCUS_RING,
            )}
          >
            <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{frame.meterOff ? "NO MTR +5%" : "MTR"}</span>
          </button>
        ) : null}
        {onToggleCam ? (
          <button
            type="button"
            onClick={onToggleCam}
            aria-label={`Switch camera (${frame.camView === "2k" ? "2K" : "TV"})`}
            title="Toggle Camera (C)"
            className={cn("inline-flex h-7 items-center gap-1 rounded-lg px-2 font-mono text-[10px] font-bold text-white/80 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white", FOCUS_RING)}
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{frame.camView === "2k" ? "2K" : "TV"}</span>
          </button>
        ) : null}
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={mode === "solo" ? (frame.paused ? "Resume match" : "Pause & match menu") : "Open match menu"}
          title={mode === "solo" ? "Pause & menu" : "Match menu"}
          className={cn("inline-flex h-7 w-7 items-center justify-center rounded-lg text-white/80 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white", FOCUS_RING)}
        >
          {mode === "solo" ? (frame.paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />) : <Menu className="h-3.5 w-3.5" aria-hidden="true" />}
        </button>
        <button
          type="button"
          onClick={onExit}
          aria-label="Leave basketball court"
          title="Leave court (Esc)"
          className={cn("inline-flex h-7 w-7 items-center justify-center rounded-lg text-white/65 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white", FOCUS_RING)}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** Desktop corner control bars + Touch-only mobile thumbstick & circular buttons. */
export function FullCourtControlsOverlay({
  frame, uiFx = DEFAULT_UI_FX, onStickChange, onShootDown, onShootUp, onPassOrSwitch, onDriveDown, onDriveUp,
  onSkillMove, onPumpFake, onCallScreen,
}: {
  frame: FullCourtLiveFrame;
  uiFx?: WorldUiFxProfile;
  onStickChange: (mx: number, mz: number) => void;
  onShootDown: () => void; onShootUp: () => void;
  onPassOrSwitch: () => void; onDriveDown: () => void; onDriveUp: () => void;
  onSkillMove?: () => void; onPumpFake?: () => void; onCallScreen?: () => void;
}) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const ptrRef = useRef<number | null>(null);
  const onOffense = frame.possessionTeam === null || frame.possessionTeam === frame.localTeam;
  const ctrl = frame.players.find((p) => p.id === frame.controlledPlayerId);
  const arcLen = 132;
  const glassSurface = cn(
    "border border-white/14 bg-slate-950/90 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
    uiFx.backdropBlur && "backdrop-blur-md",
    uiFx.cardShadows && "shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_8px_24px_-8px_rgba(0,0,0,0.65)]",
  );

  const updateStick = (cx: number, cy: number) => {
    const pad = padRef.current; if (!pad) return;
    const r = pad.getBoundingClientRect(); const maxR = r.width * 0.36;
    const rx = cx - (r.left + r.width / 2); const ry = cy - (r.top + r.height / 2);
    const d = Math.hypot(rx, ry); const cl = Math.min(d, maxR);
    const nx = d > 0.01 ? (rx / d) * (cl / maxR) : 0; const nz = d > 0.01 ? (ry / d) * (cl / maxR) : 0;
    if (knobRef.current) knobRef.current.style.transform = `translate3d(${nx * maxR}px, ${nz * maxR}px, 0)`;
    onStickChange(nx, nz);
  };
  const resetStick = () => { ptrRef.current = null; if (knobRef.current) knobRef.current.style.transform = "translate3d(0,0,0)"; onStickChange(0, 0); };

  return (
    <>
      {frame.callout ? (
        <div className="pointer-events-none absolute top-[60px] left-1/2 z-30 -translate-x-1/2 [@media(max-height:520px)]:top-12">
          <div className={cn(
            "rounded-lg border bg-slate-950/92 px-3 py-1 font-mono text-[11px] font-bold tracking-wider uppercase",
            uiFx.backdropBlur && "backdrop-blur-md",
            uiFx.cardShadows && "shadow-lg",
            frame.callout.tone === "gold" ? "border-amber-400/55 text-amber-300" : frame.callout.tone === "green" ? "border-emerald-400/55 text-emerald-300"
              : frame.callout.tone === "blue" ? "border-sky-400/55 text-sky-200" : "border-rose-400/55 text-rose-200",
          )}>{frame.callout.text}</div>
        </div>
      ) : null}

      {frame.charging || frame.gradeTimer > 0 ? (
        <div className="pointer-events-none absolute top-1/2 right-5 z-30 flex -translate-y-1/2 flex-col items-end gap-1">
          <div className="flex items-center gap-1">
            <span className={cn(
              "rounded-md border bg-slate-950/92 px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-wide uppercase",
              (frame.charging ? frame.shotQuality : frame.lastShotQuality ?? frame.shotQuality) === "WIDE OPEN"
                ? "border-emerald-400/50 text-emerald-300"
                : (frame.charging ? frame.shotQuality : frame.lastShotQuality ?? frame.shotQuality) === "SMOTHERED" || (frame.charging ? frame.shotQuality : frame.lastShotQuality ?? frame.shotQuality) === "HEAVY CONTEST"
                  ? "border-rose-400/50 text-rose-300"
                  : "border-white/18 text-white/80",
            )}>
              {frame.charging ? frame.shotQuality : frame.lastShotQuality ?? frame.shotQuality}
            </span>
            <span className={cn(
              "rounded-md border bg-slate-950/92 px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase",
              !frame.charging && frame.lastGrade === "GREEN" ? "border-emerald-400/70 text-emerald-300"
                : !frame.charging && frame.lastGrade === "GOOD" ? "border-sky-400/70 text-sky-300"
                  : !frame.charging && frame.lastGrade ? "border-rose-400/70 text-rose-300" : "border-white/20 text-white",
            )}>
              {!frame.charging && frame.lastGrade
                ? (frame.lastGrade === "GREEN" ? "GREEN!" : frame.lastGrade)
                : frame.meterOff ? "+5% PRO" : frame.canDunk ? "DUNK" : `${frame.shotPoints}PT`}
            </span>
          </div>
          {!frame.meterOff ? (
            <svg viewBox="0 0 64 148" className={cn("h-36 w-16 [@media(max-height:520px)]:h-24 [@media(max-height:520px)]:w-11", uiFx.cardShadows && "drop-shadow-lg")} aria-hidden="true">
              <path d="M 16 136 Q 52 74 16 12" fill="none" stroke="rgba(9,13,22,0.88)" strokeWidth="14" strokeLinecap="round" />
              <path d="M 16 136 Q 52 74 16 12" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="8" strokeLinecap="round" />
              {/* Broader realistic Good zone */}
              <path d="M 16 136 Q 52 74 16 12" fill="none" stroke="rgba(56,189,248,0.42)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${Math.max(0.02, frame.sweetMax - frame.sweetMin) * arcLen} ${arcLen}`} strokeDashoffset={`${-frame.sweetMin * arcLen}`} />
              {/* Randomized tight Green sweet-spot */}
              <path d="M 16 136 Q 52 74 16 12" fill="none" stroke="#22C55E" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${Math.max(0.015, frame.greenMax - frame.greenMin) * arcLen} ${arcLen}`} strokeDashoffset={`${-frame.greenMin * arcLen}`} />
              {/* Live release fill */}
              <path d="M 16 136 Q 52 74 16 12" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${Math.max(0, Math.min(1, frame.shotMeter)) * arcLen} ${arcLen}`} />
            </svg>
          ) : null}
        </div>
      ) : null}

      {/* Desktop Corner HUD (Clean Player Card + Tactical Action Bar with live Cooldowns!) */}
      <div className="pointer-events-none absolute inset-x-4 bottom-4 z-30 hidden items-end justify-between gap-4 select-none [@media(hover:hover)_and_(pointer:fine)]:flex">
        <div className="pointer-events-auto flex flex-col items-start gap-1.5">
          {ctrl ? (
            <div className={cn("flex min-w-[208px] flex-col gap-1.5 rounded-xl px-3 py-2", glassSurface)}>
              <div className="flex items-center justify-between gap-2 font-mono">
                <span className="flex items-center gap-1.5 truncate text-[10.5px] font-bold text-white">
                  {ctrl.name} <span className="text-white/55">#{ctrl.jersey}</span>
                  {frame.streak >= 2 ? (
                    <span className="inline-flex items-center gap-0.5 rounded bg-orange-500/25 px-1 py-0.5 text-[8.5px] font-black text-orange-300">
                      <Flame className="h-2.5 w-2.5 fill-orange-400" aria-hidden="true" /> HOT
                    </span>
                  ) : null}
                </span>
                <span className={cn("text-[9.5px] font-semibold tabular-nums", frame.isFatigued ? "text-amber-300" : "text-white/65")}>
                  {frame.isFatigued ? "TIRED" : Math.round(ctrl.stamina)}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
                <div className={cn("h-full rounded-full transition-[width] duration-75", frame.isFatigued ? "bg-rose-400" : ctrl.stamina < 28 ? "bg-amber-400" : "bg-sky-300")} style={{ width: `${Math.round(ctrl.stamina)}%` }} />
              </div>
              <div className="flex items-center justify-between gap-2 font-mono text-[8.5px]">
                <span className={frame.inTakeover ? "font-black text-amber-300" : "text-white/55"}>
                  {frame.inTakeover ? "TAKEOVER ACTIVE" : "TAKEOVER"}
                </span>
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div className={cn("h-full rounded-full transition-[width] duration-100", frame.inTakeover ? "bg-amber-400" : "bg-orange-400")} style={{ width: `${Math.round(frame.takeover)}%` }} />
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <span className="px-1 font-mono text-[10px] font-medium text-white/75 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">WASD Move · 1–4 Icon Pass · C Cam · M Meter</span>
          <div className={cn("flex items-center gap-1 rounded-xl p-1", glassSurface)}>
            {onCallScreen && onOffense && frame.format !== "1v1" ? (
              <button
                type="button" onPointerDown={onCallScreen}
                className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[10.5px] font-semibold transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]", frame.screenActive ? "border-amber-400/60 bg-amber-500/20 text-amber-200" : "border-white/10 bg-white/[0.04] text-white/90", HOVER_CHIP, FOCUS_RING)}
              >
                <span>Screen</span>
                <kbd className="rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none text-white/65">R</kbd>
              </button>
            ) : null}
            <button
              type="button" onPointerDown={onPassOrSwitch}
              className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 font-mono text-[10.5px] font-semibold text-white/90 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]", HOVER_CHIP, FOCUS_RING)}
            >
              <span>{onOffense ? "Pass" : "Switch"}</span>
              <kbd className="rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none text-white/65">Q</kbd>
            </button>
            {onSkillMove ? (() => {
              const cd = onOffense ? frame.skillCd : frame.stealCd;
              const cdMax = onOffense ? FC_SKILL_CD : FC_STEAL_CD;
              const onCd = cd > 0.05;
              return (
                <button
                  type="button" onPointerDown={onSkillMove}
                  className={cn("relative inline-flex h-8 items-center gap-1.5 overflow-hidden rounded-lg border px-2.5 font-mono text-[10.5px] font-semibold transition-[transform,background-color,opacity] duration-150 ease-[var(--ease-out)] active:scale-[0.97]", FOCUS_RING, onCd ? "border-white/10 bg-white/[0.03] text-white/50" : "border-amber-300/35 bg-amber-500/14 text-amber-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-amber-500/24")}
                >
                  {onCd ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 bg-amber-400/20" style={{ width: `${Math.min(100, (cd / cdMax) * 100)}%` }} /> : null}
                  <span className="relative">{onCd ? `${cd.toFixed(1)}s` : onOffense ? "Move" : "Steal"}</span>
                  <kbd className="relative rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none text-amber-200/80">E</kbd>
                </button>
              );
            })() : null}
            {onPumpFake && onOffense ? (() => {
              const onCd = frame.fakeCd > 0.05;
              return (
                <button
                  type="button" onPointerDown={onPumpFake}
                  className={cn("relative inline-flex h-8 items-center gap-1.5 overflow-hidden rounded-lg border border-white/10 bg-white/[0.04] px-2.5 font-mono text-[10.5px] font-semibold transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]", onCd ? "text-white/45" : "text-white/90", HOVER_CHIP, FOCUS_RING)}
                >
                  {onCd ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 bg-white/15" style={{ width: `${Math.min(100, (frame.fakeCd / FC_FAKE_CD) * 100)}%` }} /> : null}
                  <span className="relative">{onCd ? `${frame.fakeCd.toFixed(1)}s` : "Fake"}</span>
                  <kbd className="relative rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none text-white/65">F</kbd>
                </button>
              );
            })() : null}
            <button
              type="button"
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onDriveDown(); }}
              onPointerUp={onDriveUp} onPointerCancel={onDriveUp}
              className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.06] px-2.5 font-mono text-[10.5px] font-semibold text-white/90 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]", HOVER_CHIP, FOCUS_RING)}
            >
              <span>{onOffense ? "Sprint" : "Clamp"}</span>
              <kbd className="rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none text-white/65">SHIFT</kbd>
            </button>
            <button
              type="button"
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onShootDown(); }}
              onPointerUp={onShootUp} onPointerCancel={onShootUp}
              className={cn(
                "relative inline-flex h-8 items-center gap-1.5 overflow-hidden rounded-lg border px-3 font-mono text-[10.5px] font-bold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]",
                FOCUS_RING,
                onOffense
                  ? "border-sky-300/60 bg-sky-500/24 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sky-500/34"
                  : frame.blockCd > 0.05
                    ? "border-white/12 bg-white/[0.04] text-white/50"
                    : "border-cyan-300/60 bg-cyan-500/22 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-cyan-500/32",
              )}
            >
              {!onOffense && frame.blockCd > 0.05 ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 bg-cyan-400/20" style={{ width: `${Math.min(100, (frame.blockCd / FC_BLOCK_CD) * 100)}%` }} /> : null}
              <span className="relative">{onOffense ? (frame.canDunk ? "Dunk" : "Shoot") : frame.blockCd > 0.05 ? `${frame.blockCd.toFixed(1)}s` : "Block"}</span>
              <kbd className="relative rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none text-white/75">{onOffense ? "HOLD SPC" : "SPC"}</kbd>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Touch-Only Thumbstick & Action Circles */}
      <div className="pointer-events-none absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] z-30 flex flex-col items-center gap-1.5 [@media(hover:hover)_and_(pointer:fine)]:hidden [@media(max-height:520px)]:bottom-[max(0.45rem,env(safe-area-inset-bottom))]">
        {ctrl ? (
          <div className={cn("flex items-center gap-1.5 rounded-full bg-slate-950/88 px-2 py-0.5", uiFx.backdropBlur && "backdrop-blur-sm")}>
            <span className="font-mono text-[9px] font-bold text-white/80">{ctrl.name} #{ctrl.jersey}</span>
            <div className="h-1.5 w-12 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-sky-400 transition-[width] duration-75" style={{ width: `${Math.round(ctrl.stamina)}%` }} />
            </div>
          </div>
        ) : null}
        <div
          ref={padRef}
          onPointerDown={(e) => { ptrRef.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); updateStick(e.clientX, e.clientY); }}
          onPointerMove={(e) => { if (ptrRef.current === e.pointerId) updateStick(e.clientX, e.clientY); }}
          onPointerUp={resetStick} onPointerCancel={resetStick}
          className={cn(
            "pointer-events-auto relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-white/35 bg-slate-950/65 [touch-action:none] [@media(max-height:520px)]:h-20 [@media(max-height:520px)]:w-20",
            uiFx.backdropBlur && "backdrop-blur-xs",
            uiFx.cardShadows && "shadow-2xl",
          )}
        >
          <div className="pointer-events-none absolute inset-2.5 rounded-full border border-white/20" />
          <div ref={knobRef} className="h-11 w-11 rounded-full border-2 border-white/70 bg-white/30 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8" />
        </div>
      </div>

      <div className="pointer-events-none absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-end gap-2 select-none [@media(hover:hover)_and_(pointer:fine)]:hidden [@media(max-height:520px)]:bottom-[max(0.45rem,env(safe-area-inset-bottom))] [@media(max-height:520px)]:gap-1.5">
        <div className="flex items-center gap-2">
          {onPumpFake && onOffense ? (
            <button
              type="button" onPointerDown={onPumpFake}
              className={cn("pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/35 bg-slate-950/90 font-mono text-[9px] font-black text-white active:scale-95 [touch-action:manipulation]", uiFx.cardShadows && "shadow-lg")}
            >
              FAKE
            </button>
          ) : null}
          <button
            type="button" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onShootDown(); }} onPointerUp={onShootUp} onPointerCancel={onShootUp}
            className={cn("pointer-events-auto flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-sky-300/85 bg-slate-950/92 text-white active:scale-95 [touch-action:manipulation] [@media(max-height:520px)]:h-15 [@media(max-height:520px)]:w-15", uiFx.cardShadows && "shadow-2xl")}
          >
            <span className="font-mono text-[10px] font-black tracking-wider text-sky-200 [@media(max-height:520px)]:text-[9px]">{onOffense ? (frame.canDunk ? "DUNK" : "SHOOT") : "BLOCK"}</span>
            <svg viewBox="0 0 36 32" className="mt-0.5 h-7 w-8 stroke-white [@media(max-height:520px)]:h-5 [@media(max-height:520px)]:w-6" fill="none" strokeWidth="2.1" aria-hidden="true">
              <rect x="4" y="3" width="28" height="17" rx="2" /><rect x="13" y="10" width="10" height="7" />
              <ellipse cx="18" cy="21" rx="6.5" ry="2.2" stroke="#F97316" /><path d="M12.5 22 L15 29 M18 23 L18 29 M23.5 22 L21 29" strokeOpacity="0.85" />
            </svg>
          </button>
        </div>
        <div className="flex items-center gap-2.5 [@media(max-height:520px)]:gap-2">
          <button
            type="button" onPointerDown={onPassOrSwitch}
            className={cn("pointer-events-auto flex h-[62px] w-[62px] flex-col items-center justify-center rounded-full border-2 border-sky-200/75 bg-slate-950/90 text-white active:scale-95 [touch-action:manipulation] [@media(max-height:520px)]:h-[50px] [@media(max-height:520px)]:w-[50px]", uiFx.cardShadows && "shadow-xl")}
          >
            <span className="font-mono text-[9.5px] font-black tracking-wider [@media(max-height:520px)]:text-[8.5px]">{onOffense ? "PASS" : "SWITCH"}</span>
          </button>
          {onSkillMove ? (() => {
            const cd = onOffense ? frame.skillCd : frame.stealCd;
            const onCd = cd > 0.05;
            return (
              <button
                type="button" onPointerDown={onSkillMove}
                className={cn("pointer-events-auto flex h-[62px] w-[62px] flex-col items-center justify-center rounded-full border-2 bg-slate-950/90 active:scale-95 [touch-action:manipulation] [@media(max-height:520px)]:h-[50px] [@media(max-height:520px)]:w-[50px]", onCd ? "border-white/25 text-white/50" : "border-amber-300/80 text-amber-200", uiFx.cardShadows && "shadow-xl")}
              >
                <span className="font-mono text-[9.5px] font-black tracking-wider [@media(max-height:520px)]:text-[8.5px]">{onCd ? `${cd.toFixed(1)}s` : onOffense ? "MOVE" : "STEAL"}</span>
              </button>
            );
          })() : null}
          <button
            type="button" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onDriveDown(); }} onPointerUp={onDriveUp} onPointerCancel={onDriveUp}
            className={cn("pointer-events-auto flex h-[62px] w-[62px] flex-col items-center justify-center rounded-full border-2 border-white/45 bg-slate-950/90 text-white active:scale-95 [touch-action:manipulation] [@media(max-height:520px)]:h-[50px] [@media(max-height:520px)]:w-[50px]", uiFx.cardShadows && "shadow-xl")}
          >
            <span className="font-mono text-[9.5px] font-black tracking-wider [@media(max-height:520px)]:text-[8.5px]">{onOffense ? "SPRINT" : "CLAMP"}</span>
          </button>
        </div>
      </div>
    </>
  );
}
