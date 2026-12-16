"use client";

import { ArrowUp, Camera, Flame, Menu, Snowflake, Sparkles, Swords, Wind, X, Zap } from "lucide-react";
import type { PointerEvent as ReactPointerEvent, ReactNode, RefObject } from "react";
import type {
  BadmintonSpiritId, RacquetCameraMode, RacquetLiveFrame, RacquetMatchMode, RacquetShotKind, RacquetTimingGrade,
} from "@/lib/world/games/racquet-types";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

export interface RacquetCalloutState {
  seq: number;
  text: string;
  grade: RacquetTimingGrade;
  tone: "gold" | "cyan" | "frost" | "rose" | "emerald";
}

export interface WorldRacquetHotbarProps {
  hud: RacquetLiveFrame;
  activeMode: RacquetMatchMode;
  oppLabel: string;
  cameraLabel: string;
  cameraMode: RacquetCameraMode;
  uiFx: WorldUiFxProfile;
  callout: RacquetCalloutState | null;
  padRef: RefObject<HTMLDivElement | null>;
  padKnob: { x: number; z: number };
  onCycleCamera: () => void;
  onOpenMenu: () => void;
  onExit: () => void;
  onFireShot: (kind: RacquetShotKind, charge?: number) => void;
  onStartCharge: () => void;
  onReleaseCharge: () => void;
  onCancelCharge: () => void;
  onFireJump: () => void;
  onFireDash: () => void;
  onFireSpirit: () => void;
  onFireAwaken: () => void;
  onPadDown: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPadMove: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPadReset: () => void;
}

const SPIRIT_LABELS: Record<BadmintonSpiritId, string> = { curve: "CURVE", frost: "FROST", slam: "SLAM" };

function SpiritIcon({ spirit, className }: { spirit: BadmintonSpiritId; className?: string }) {
  if (spirit === "frost") return <Snowflake className={className} aria-hidden="true" />;
  if (spirit === "slam") return <Zap className={className} aria-hidden="true" />;
  return <Wind className={className} aria-hidden="true" />;
}

interface SlotProps {
  keyCap: string;
  label: string;
  icon: ReactNode;
  className: string;
  fillPct?: number;
  fillClass?: string;
  darkKey?: boolean;
  onClick?: () => void;
  onPointerDown?: (e: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerUp?: () => void;
  onPointerCancel?: () => void;
}

function HotbarSlot({
  keyCap, label, icon, className, fillPct = 0, fillClass = "bg-slate-950/75", darkKey = false,
  onClick, onPointerDown, onPointerUp, onPointerCancel,
}: SlotProps) {
  return (
    <button
      type="button" onClick={onClick} onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel}
      className={cn("relative flex h-12 min-w-[64px] flex-col items-center justify-center gap-0.5 overflow-hidden rounded-xl border px-2 transition-colors active:scale-95", className)}
    >
      {fillPct > 0 ? (
        <span aria-hidden="true" className={cn("pointer-events-none absolute inset-x-0 bottom-0", fillClass)} style={{ height: `${fillPct}%` }} />
      ) : null}
      <span className={cn("absolute top-0.5 left-1 text-[8px] font-black", darkKey ? "text-slate-900/75" : "text-white/65")}>{keyCap}</span>
      <span className="relative z-10">{icon}</span>
      <span className="relative z-10 text-[9px] font-black tabular-nums leading-none">{label}</span>
    </button>
  );
}

export function WorldRacquetHotbar({
  hud, activeMode, oppLabel, cameraLabel, uiFx, callout, padRef, padKnob,
  onCycleCamera, onOpenMenu, onExit, onFireShot, onStartCharge, onReleaseCharge,
  onCancelCharge, onFireJump, onFireDash, onFireSpirit, onFireAwaken, onPadDown, onPadMove, onPadReset,
}: WorldRacquetHotbarProps) {
  const isBadminton = hud.sport === "badminton";
  const isGuest = hud.perspective === "opponent";
  const myScore = isGuest ? hud.opponentScore : hud.playerScore;
  const rivalScore = isGuest ? hud.playerScore : hud.opponentScore;
  const myJumpY = isGuest ? hud.opponentJumpY : hud.playerJumpY;
  const spikeReady = isBadminton && (hud.isSelfSet || myJumpY > 0.14);
  const matchPoint = activeMode !== "practice" && hud.status === "playing" && (myScore === hud.targetScore - 1 || rivalScore === hud.targetScore - 1);
  const awakened = hud.awakenTimer > 0;
  const awakenFull = hud.awakening >= 100 && !awakened;
  const highTension = isBadminton && hud.tension >= 75 && !awakened;
  const tensionTone = awakened ? "bg-amber-300" : hud.tension >= 80 ? "bg-rose-500" : hud.tension >= 55 ? "bg-amber-400" : hud.tension >= 30 ? "bg-sky-400" : "bg-emerald-400";
  const dashPct = Math.min(100, Math.max(0, (hud.dashCooldown / 1.5) * 100));
  const spiritPct = Math.min(100, Math.max(0, (hud.spiritCooldown / 6.5) * 100));
  const staminaPct = Math.min(100, Math.max(0, Math.round(hud.playerStamina)));
  const chargePct = Math.min(100, Math.max(0, Math.round(hud.playerCharge * 100)));
  const calloutTone = callout?.tone === "gold" ? "border-amber-300/80 text-amber-200"
    : callout?.tone === "cyan" ? "border-cyan-300/80 text-cyan-200"
      : callout?.tone === "frost" ? "border-indigo-300/80 text-indigo-200"
        : callout?.tone === "emerald" ? "border-emerald-300/80 text-emerald-200" : "border-rose-400/80 text-rose-200";

  return (
    <>
      {uiFx.quality !== "potato" && (awakened || highTension) ? (
        <div
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0 z-20", uiFx.microMotion && "rr-vignette-pulse")}
          style={{ boxShadow: awakened ? "inset 0 0 68px 6px rgba(250, 204, 21, 0.28)" : "inset 0 0 58px 4px rgba(244, 63, 94, 0.22)" }}
        />
      ) : null}

      {/* Broadcast Top Scorebug */}
      <div data-racquet-ui="true" className="pointer-events-none absolute top-2.5 right-3 left-3 z-30 flex flex-col items-center gap-1 [@media(max-height:520px)]:top-1.5">
        <div className={cn("pointer-events-auto flex flex-col gap-1 rounded-2xl border border-white/15 px-3 py-1.5 text-white", uiFx.hudPillClass)}>
          <div className="flex items-center gap-2 font-mono text-xs font-bold">
            {activeMode === "practice" ? (
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-emerald-500/25 px-1.5 py-0.5 text-[10px] font-black text-emerald-300">PRACTICE</span>
                <span className="tabular-nums text-white/90">RALLY {hud.rallyCount}</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="rounded-md bg-emerald-500/25 px-1.5 py-0.5 text-[10px] font-black tracking-wide text-emerald-300">YOU</span>
                <span className="min-w-[1.25ch] text-center text-sm font-black tabular-nums">{myScore}</span>
                <span className="text-white/35">—</span>
                <span className="min-w-[1.25ch] text-center text-sm font-black tabular-nums">{rivalScore}</span>
                <span className="max-w-[76px] truncate rounded-md bg-rose-500/25 px-1.5 py-0.5 text-[10px] font-black tracking-wide text-rose-300">{oppLabel}</span>
              </div>
            )}
            {hud.rallyCount > 0 && activeMode !== "practice" ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-black tabular-nums text-amber-300">
                <Flame className="h-3 w-3" aria-hidden="true" />R{hud.rallyCount}
              </span>
            ) : null}
            {matchPoint ? (
              <span className={cn("rounded-full bg-amber-400 px-1.5 py-0.5 text-[9.5px] font-black text-slate-950", uiFx.microMotion && "rr-spike-pulse")}>MATCH PT</span>
            ) : null}
            {spikeReady ? (
              <span className={cn("rounded-full bg-amber-300 px-1.5 py-0.5 text-[9.5px] font-black text-slate-950", uiFx.microMotion && "rr-spike-pulse")}>SPIKE!</span>
            ) : !isBadminton && hud.popUpReady ? (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[9.5px] font-black text-slate-950">POP-UP!</span>
            ) : null}
            <div className="ml-0.5 flex items-center gap-1 border-l border-white/15 pl-2">
              <button type="button" onClick={onCycleCamera} title={`Switch camera (${cameraLabel} · C)`} aria-label="Switch court camera" className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white/90 hover:bg-white/22"><Camera className="h-3.5 w-3.5" aria-hidden="true" /></button>
              <button type="button" onClick={onOpenMenu} aria-label="Pause match" className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white/90 hover:bg-white/22"><Menu className="h-3.5 w-3.5" aria-hidden="true" /></button>
              <button type="button" onClick={onExit} aria-label="Leave court" className="inline-flex h-6 w-6 items-center justify-center rounded-full text-white/75 hover:bg-white/20 hover:text-white"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
            </div>
          </div>
          {isBadminton ? (
            <div className="flex items-center gap-2">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/12" title={`Rally Tension ${hud.tension}%`}>
                <div className={cn("h-full transition-[width] duration-150", tensionTone)} style={{ width: `${Math.max(4, hud.tension)}%` }} />
              </div>
              <span className={cn("font-mono text-[9.5px] font-bold tabular-nums", awakened ? "text-amber-300" : highTension ? "text-rose-300" : "text-white/65")}>
                {awakened ? `AWK ${hud.awakenTimer.toFixed(1)}s` : `HEAT ${Math.round(hud.tension)}%`}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Kinetic Anime Callout + Timing Grade Pill */}
      {callout ? (
        <div key={callout.seq} className={cn("pointer-events-none absolute top-16 right-0 left-0 z-30 flex justify-center [@media(max-height:520px)]:top-[4.35rem]", uiFx.microMotion && "rr-callout-pop")}>
          <div className={cn("inline-flex items-center gap-1.5 rounded-full border bg-slate-950/92 px-3 py-1 font-mono text-xs font-black tracking-wide shadow-lg", calloutTone)}>
            {callout.grade !== "none" ? (
              <span className={cn("rounded-full px-1.5 py-0.5 text-[9px] font-black uppercase", callout.grade === "perfect" ? "bg-emerald-400 text-slate-950" : callout.grade === "good" ? "bg-sky-400 text-slate-950" : "bg-zinc-600 text-white")}>
                {callout.grade}
              </span>
            ) : null}
            <span>{callout.text}</span>
          </div>
        </div>
      ) : null}

      {hud.status === "playing" ? (
        <>
          {/* Desktop Bottom-Center Racket Rivals Skill Hotbar */}
          <div data-racquet-ui="true" className="pointer-events-none absolute right-3 bottom-2.5 left-3 z-30 hidden justify-center [@media(hover:hover)_and_(pointer:fine)]:flex">
            <div className={cn("pointer-events-auto flex flex-col gap-1.5 rounded-2xl border border-white/15 px-2.5 pt-2 pb-1.5 text-white", uiFx.hudPillClass)}>
              <div className="flex items-center gap-2">
                <div className="flex flex-1 items-center gap-1.5">
                  <span className="font-mono text-[9px] font-bold text-white/55">STA</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/12">
                    <div className={cn("h-full transition-[width] duration-75", staminaPct < 25 ? "bg-amber-400" : "bg-cyan-400")} style={{ width: `${staminaPct}%` }} />
                  </div>
                </div>
                <div className="flex flex-1 items-center gap-1.5">
                  <span className={cn("font-mono text-[9px] font-bold", chargePct > 8 ? "text-amber-300" : "text-white/55")}>PWR</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/12">
                    <div className="h-full bg-amber-400 transition-[width] duration-75" style={{ width: `${chargePct}%` }} />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 font-mono">
                <HotbarSlot
                  keyCap="LMB" label={spikeReady ? "SPIKE!" : isBadminton ? "SWING" : "TOPSPIN"}
                  icon={<Swords className="h-3.5 w-3.5" aria-hidden="true" />}
                  fillPct={chargePct > 5 ? chargePct : 0} fillClass="bg-amber-400/28"
                  onPointerDown={(e) => { e.preventDefault(); onStartCharge(); }}
                  onPointerUp={onReleaseCharge} onPointerCancel={onCancelCharge}
                  className={spikeReady ? cn("border-amber-300 bg-rose-600/90 text-amber-100", uiFx.microMotion && "rr-spike-pulse") : chargePct > 12 ? "border-amber-300 bg-amber-500/25 text-amber-200" : hud.inSweetSpot ? "border-emerald-300/80 bg-emerald-500/20 text-emerald-200" : "border-white/18 bg-white/6 text-sky-200 hover:bg-white/12"}
                />
                <HotbarSlot
                  keyCap="E" label={isBadminton ? "SET" : "DINK"}
                  icon={<ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() => onFireShot(isBadminton ? (hud.isSelfSet ? "smash" : "set") : "drop", hud.isSelfSet ? 0.9 : 0)}
                  className={isBadminton && hud.isSelfSet ? "border-emerald-300/60 bg-emerald-500/20 text-emerald-200" : isBadminton && hud.inSweetSpot ? "border-amber-300/80 bg-amber-500/20 text-amber-200" : "border-white/18 bg-white/6 text-emerald-200 hover:bg-white/12"}
                />
                <HotbarSlot
                  keyCap={isBadminton ? "SPC" : "K"} label={isBadminton ? (hud.playerJumpY > 0.18 ? "SPIKE" : "JUMP") : hud.popUpReady ? "PUTAWAY" : "SMASH"}
                  icon={<Flame className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={isBadminton ? onFireJump : () => onFireShot("smash", 0.85)}
                  className={(isBadminton && hud.playerJumpY > 0.18) || (!isBadminton && hud.popUpReady) ? cn("border-amber-300 bg-rose-500 text-white", uiFx.microMotion && "rr-spike-pulse") : isBadminton && hud.isSelfSet ? "border-sky-300/85 bg-sky-500/25 text-sky-100" : "border-white/18 bg-white/6 text-rose-200 hover:bg-white/12"}
                />
                <HotbarSlot
                  keyCap="Q" label={hud.dashCooldown <= 0 ? (isBadminton ? "DASH" : "LUNGE") : `${hud.dashCooldown.toFixed(1)}s`}
                  icon={<Wind className="h-3.5 w-3.5" aria-hidden="true" />}
                  fillPct={dashPct} onClick={onFireDash}
                  className={hud.dashCooldown <= 0 ? "border-cyan-300/70 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25" : "border-white/12 bg-white/4 text-white/45"}
                />
                {isBadminton ? (
                  <HotbarSlot
                    keyCap="1" label={hud.spiritArmed ? "ARMED" : hud.spiritCooldown <= 0 ? SPIRIT_LABELS[hud.spirit] : `${hud.spiritCooldown.toFixed(0)}s`}
                    icon={<SpiritIcon spirit={hud.spirit} className="h-3.5 w-3.5" />}
                    fillPct={spiritPct} darkKey={hud.spiritArmed} onClick={onFireSpirit}
                    className={hud.spiritArmed ? "border-amber-300 bg-amber-400 text-slate-950" : hud.spiritCooldown <= 0 ? "border-sky-300/75 bg-sky-500/18 text-sky-200 hover:bg-sky-500/28" : "border-white/12 bg-white/4 text-white/45"}
                  />
                ) : (
                  <HotbarSlot
                    keyCap="L" label="LOB" icon={<ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() => onFireShot("lob", 0)} className="border-white/18 bg-white/6 text-amber-200 hover:bg-white/12"
                  />
                )}
                {isBadminton ? (
                  <HotbarSlot
                    keyCap="2" label={awakened ? `${hud.awakenTimer.toFixed(1)}s` : awakenFull ? "AWAKEN!" : `${Math.round(hud.awakening)}%`}
                    icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
                    fillPct={!awakened && !awakenFull ? Math.round(hud.awakening) : 0} fillClass="bg-amber-400/25"
                    darkKey={awakened || awakenFull} onClick={onFireAwaken}
                    className={awakened ? "border-amber-200 bg-amber-400/90 text-slate-950" : awakenFull ? cn("border-yellow-200 bg-yellow-400 text-slate-950", uiFx.microMotion && "rr-awaken-pulse") : "border-white/15 bg-white/5 text-amber-200/80"}
                  />
                ) : null}
              </div>

              <div className="flex items-center justify-center gap-2 font-mono text-[9.5px] text-white/55">
                <span>WASD Move</span><span>·</span><span>Mouse Aim</span><span>·</span>
                <span>{isBadminton ? "RMB/E Set · J Drop · K Smash · L Clear" : "RMB/J Dink · K Smash · L Lob"}</span><span>·</span><span>C Cam</span>
              </div>
            </div>
          </div>

          {/* Mobile Left Thumb: DASH + JUMP + Joystick Pad */}
          <div data-racquet-ui="true" className="pointer-events-none absolute bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-[max(0.65rem,env(safe-area-inset-left))] z-30 flex flex-col items-start gap-1.5 select-none [@media(hover:hover)_and_(pointer:fine)]:hidden">
            <div className="flex items-center gap-1.5">
              <button
                type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); onFireDash(); }}
                className={cn("pointer-events-auto inline-flex h-9 items-center gap-1 rounded-full border px-3 font-mono text-[10px] font-black shadow-lg active:scale-95", hud.dashCooldown <= 0 ? "border-cyan-300/80 bg-slate-950/90 text-cyan-200" : "border-white/15 bg-slate-950/65 text-white/45")}
              >
                <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="tabular-nums">{hud.dashCooldown <= 0 ? (isBadminton ? "DASH" : "LUNGE") : `${hud.dashCooldown.toFixed(1)}s`}</span>
              </button>
              {isBadminton ? (
                <button
                  type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); onFireJump(); }}
                  className={cn("pointer-events-auto inline-flex h-9 items-center gap-1 rounded-full border px-3 font-mono text-[10px] font-black shadow-lg active:scale-95", hud.playerJumpY > 0.18 ? "border-amber-200 bg-amber-400 text-slate-950" : "border-sky-300/80 bg-slate-950/90 text-sky-200")}
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />{hud.playerJumpY > 0.18 ? "AIR HIT" : "JUMP"}
                </button>
              ) : null}
            </div>
            <div
              ref={padRef} role="group" aria-label="Court movement pad" style={{ touchAction: "none" }}
              onPointerDown={onPadDown} onPointerMove={onPadMove} onPointerUp={onPadReset} onPointerCancel={onPadReset} onLostPointerCapture={onPadReset}
              className={cn("pointer-events-auto relative flex h-26 w-26 items-center justify-center rounded-full border-2 bg-slate-950/78 [@media(max-height:520px)]:h-22 [@media(max-height:520px)]:w-22", hud.inSweetSpot ? "border-emerald-400/75" : "border-white/30", uiFx.backdropBlur && "backdrop-blur-sm")}
            >
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 h-px bg-white/12" />
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-3 w-px bg-white/12" />
              <span aria-hidden="true" className="pointer-events-none h-9 w-9 rounded-full border border-white/55 bg-white/28 shadow-md [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8" style={{ transform: `translate(${Math.round(padKnob.x * 26)}px, ${Math.round(padKnob.z * 26)}px)` }} />
            </div>
          </div>

          {/* Mobile Right Thumb: SPIRIT/AWAKEN + SET/DROP/CLEAR + SWING + SPIKE */}
          <div data-racquet-ui="true" className="pointer-events-none absolute right-[max(0.65rem,env(safe-area-inset-right))] bottom-[max(0.65rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-end gap-1.5 select-none [@media(hover:hover)_and_(pointer:fine)]:hidden">
            {isBadminton ? (
              <div className="flex items-center gap-1.5">
                <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); onFireSpirit(); }} className={cn("pointer-events-auto inline-flex h-9 items-center gap-1 rounded-full border px-2.5 font-mono text-[9.5px] font-black shadow-lg active:scale-95", hud.spiritArmed ? "border-amber-300 bg-amber-400 text-slate-950" : hud.spiritCooldown <= 0 ? "border-sky-300/80 bg-slate-950/90 text-sky-200" : "border-white/15 bg-slate-950/65 text-white/40")}>
                  <SpiritIcon spirit={hud.spirit} className="h-3 w-3" />{hud.spiritArmed ? "ARMED" : hud.spiritCooldown <= 0 ? SPIRIT_LABELS[hud.spirit] : `${hud.spiritCooldown.toFixed(0)}s`}
                </button>
                <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); onFireAwaken(); }} className={cn("pointer-events-auto inline-flex h-9 items-center gap-1 rounded-full border px-2.5 font-mono text-[9.5px] font-black shadow-lg active:scale-95", awakened || awakenFull ? cn("border-yellow-200 bg-yellow-400 text-slate-950", awakenFull && uiFx.microMotion && "rr-awaken-pulse") : "border-white/15 bg-slate-950/75 text-amber-200/80")}>
                  <Sparkles className="h-3 w-3" aria-hidden="true" /><span className="tabular-nums">{awakened ? `${hud.awakenTimer.toFixed(1)}s` : awakenFull ? "AWAKEN!" : `${Math.round(hud.awakening)}%`}</span>
                </button>
              </div>
            ) : null}
            <div className="flex items-end gap-1.5">
              <div className="flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-1.5">
                  <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); onFireShot("lob", 0); }} className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border-2 border-amber-300/80 bg-slate-950/88 font-mono text-[8.5px] font-black text-amber-200 shadow-lg active:scale-95">{isBadminton ? "CLR" : "LOB"}</button>
                  {isBadminton ? (
                    <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); onFireShot("drop", 0); }} className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border-2 border-teal-300/80 bg-slate-950/88 font-mono text-[8.5px] font-black text-teal-200 shadow-lg active:scale-95">DROP</button>
                  ) : null}
                  <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); onFireShot(isBadminton ? (hud.isSelfSet ? "smash" : "set") : "drop", hud.isSelfSet ? 0.9 : 0); }} className={cn("pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border-2 font-mono text-[9px] font-black shadow-lg active:scale-95", isBadminton && hud.isSelfSet ? "border-emerald-300/65 bg-emerald-500/20 text-emerald-200" : isBadminton && hud.inSweetSpot ? "border-amber-300 bg-amber-500/25 text-amber-200" : "border-emerald-300/80 bg-slate-950/88 text-emerald-200")}>
                    {isBadminton ? "SET" : "DINK"}
                  </button>
                </div>
                <button
                  type="button" style={{ touchAction: "manipulation" }}
                  onPointerDown={(e) => { e.preventDefault(); onStartCharge(); }} onPointerUp={onReleaseCharge} onPointerCancel={onCancelCharge}
                  className={cn("pointer-events-auto relative flex h-13 w-26 items-center justify-center overflow-hidden rounded-2xl border-2 bg-slate-950/90 font-mono text-[10.5px] font-black shadow-lg active:scale-95 [@media(max-height:520px)]:h-11", chargePct > 12 ? "border-amber-300 text-amber-200" : hud.inSweetSpot ? "border-emerald-300 text-emerald-200" : "border-sky-300/85 text-sky-200")}
                >
                  {chargePct > 5 ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 bg-amber-400/32" style={{ width: `${chargePct}%` }} /> : null}
                  <span className="relative z-10">{isBadminton ? "SWING" : "TOPSPIN"}</span>
                </button>
              </div>
              <button
                type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); onFireShot("smash", 0.9); }}
                className={cn("pointer-events-auto flex h-[104px] w-16 flex-col items-center justify-center gap-1 rounded-2xl border-2 font-mono text-white shadow-xl active:scale-95 [@media(max-height:520px)]:h-[90px] [@media(max-height:520px)]:w-14", spikeReady || (!isBadminton && hud.popUpReady) ? cn("border-yellow-200 bg-amber-400 text-slate-950", uiFx.microMotion && "rr-spike-pulse") : hud.inSweetSpot ? "border-amber-300 bg-rose-500" : "border-rose-400 bg-rose-600/92")}
              >
                <Flame className="h-4.5 w-4.5" aria-hidden="true" />
                <span className="text-[9.5px] font-black leading-none">{spikeReady ? "SPIKE" : !isBadminton && hud.popUpReady ? "PUTAWAY" : "SMASH"}</span>
              </button>
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}
