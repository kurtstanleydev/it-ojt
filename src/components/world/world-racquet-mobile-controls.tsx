"use client";

import { ArrowUp, Flame, Shield, Snowflake, Sparkles, Star, Swords, Wind, Zap } from "lucide-react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import type { BadmintonSpiritId, RacquetLiveFrame, RacquetShotKind } from "@/lib/world/games/racquet-types";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const SPIRIT_LABELS: Record<BadmintonSpiritId, string> = { curve: "CURVE", frost: "FROST", slam: "SLAM" };

export function ShuttlecockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M5 4l4 10h6l4-10" />
      <path d="M9.5 4.5l1.5 9.5" />
      <path d="M14.5 4.5L13 14" />
      <path d="M7 10h10" />
      <path d="M9 14h6a3 3 0 0 1-6 0z" fill="currentColor" />
    </svg>
  );
}

export function SpiritIcon({ spirit, className }: { spirit: BadmintonSpiritId; className?: string }) {
  if (spirit === "frost") return <Snowflake className={className} aria-hidden="true" />;
  if (spirit === "slam") return <Zap className={className} aria-hidden="true" />;
  return <Wind className={className} aria-hidden="true" />;
}

export interface WorldRacquetMobileControlsProps {
  hud: RacquetLiveFrame;
  uiFx: WorldUiFxProfile;
  padRef: RefObject<HTMLDivElement | null>;
  padKnob: { x: number; z: number };
  spikeReady: boolean;
  awakened: boolean;
  awakenFull: boolean;
  dashPct: number;
  spiritPct: number;
  bubblePct: number;
  chargePct: number;
  onFireShot: (kind: RacquetShotKind, charge?: number) => void;
  onStartCharge: () => void;
  onReleaseCharge: () => void;
  onCancelCharge: () => void;
  onFireJump: () => void;
  onFireDash: () => void;
  onFireSpirit: () => void;
  onFireAwaken: () => void;
  onFireBubble: () => void;
  onFireEmote: () => void;
  onPadDown: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPadMove: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPadReset: () => void;
}

export function WorldRacquetMobileControls({
  hud, uiFx, padRef, padKnob, spikeReady, awakened, awakenFull,
  dashPct, spiritPct, bubblePct, chargePct,
  onFireShot, onStartCharge, onReleaseCharge, onCancelCharge,
  onFireJump, onFireDash, onFireSpirit, onFireAwaken, onFireBubble, onFireEmote,
  onPadDown, onPadMove, onPadReset,
}: WorldRacquetMobileControlsProps) {
  const isBadminton = hud.sport === "badminton";
  const bubbleActive = hud.playerBubbleTimer > 0;
  const emoteActive = hud.playerEmoteT > 0;
  const ringCircumference = 2 * Math.PI * 34;
  const ringDashOffset = ringCircumference * (1 - chargePct / 100);

  return (
    <>
      {/* Mobile Left Thumb: Clean Joystick ONLY for Badminton; LUNGE + Joystick for Pickleball */}
      <div data-racquet-ui="true" className="pointer-events-none absolute bottom-[max(0.65rem,env(safe-area-inset-bottom))] left-[max(0.65rem,env(safe-area-inset-left))] z-30 flex flex-col items-start gap-1.5 select-none [@media(hover:hover)_and_(pointer:fine)]:hidden">
        {!isBadminton ? (
          <button
            type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); onFireDash(); }}
            className={cn("pointer-events-auto inline-flex h-9 items-center gap-1 rounded-full border px-3 font-mono text-[10px] font-black shadow-lg active:scale-95", hud.dashCooldown <= 0 ? "border-cyan-300/80 bg-slate-950/90 text-cyan-200" : "border-white/15 bg-slate-950/65 text-white/45")}
          >
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">{hud.dashCooldown <= 0 ? "LUNGE" : `${hud.dashCooldown.toFixed(1)}s`}</span>
          </button>
        ) : null}
        <div
          ref={padRef} role="group" aria-label="Court movement pad" style={{ touchAction: "none" }}
          onPointerDown={onPadDown} onPointerMove={onPadMove} onPointerUp={onPadReset} onPointerCancel={onPadReset} onLostPointerCapture={onPadReset}
          className={cn("pointer-events-auto relative flex h-28 w-28 items-center justify-center rounded-full border-2 bg-slate-950/78 [@media(max-height:540px)]:h-22 [@media(max-height:540px)]:w-22", hud.inSweetSpot ? "border-emerald-400/75" : "border-white/30", uiFx.backdropBlur && "backdrop-blur-sm")}
        >
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 h-px bg-white/12" />
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-3 w-px bg-white/12" />
          <span aria-hidden="true" className="pointer-events-none h-10 w-10 rounded-full border border-white/55 bg-white/28 shadow-md [@media(max-height:540px)]:h-8 [@media(max-height:540px)]:w-8" style={{ transform: `translate(${Math.round(padKnob.x * 26)}px, ${Math.round(padKnob.z * 26)}px)` }} />
        </div>
      </div>

      {isBadminton ? (
        /* Authentic Racket Rivals Badminton Right Thumb Cluster + Compact Right-Edge Skill Rail */
        <div data-racquet-ui="true" className="pointer-events-none absolute right-[max(0.6rem,env(safe-area-inset-right))] bottom-[max(0.6rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-end gap-2 select-none [@media(hover:hover)_and_(pointer:fine)]:hidden [@media(max-height:540px)]:gap-1.5">
          {/* Compact Skill Rail: Spirit (1), Awaken (2), Bubble (B), Emote (V) */}
          <div className="flex flex-col items-end gap-1.5 [@media(max-height:540px)]:flex-row [@media(max-height:540px)]:items-center [@media(max-height:540px)]:gap-1">
            <button
              type="button" style={{ touchAction: "manipulation" }} aria-label="Spirit Ability"
              onPointerDown={(e) => { e.preventDefault(); onFireSpirit(); }}
              className={cn("pointer-events-auto relative inline-flex h-9 min-w-[66px] items-center justify-center gap-1 overflow-hidden rounded-full border px-2.5 font-mono text-[9px] font-black shadow-lg active:scale-95 [@media(max-height:540px)]:h-8 [@media(max-height:540px)]:min-w-[54px] [@media(max-height:540px)]:px-2", hud.spiritArmed ? "border-amber-300 bg-amber-400 text-slate-950" : hud.spiritCooldown <= 0 ? "border-sky-300/80 bg-slate-950/90 text-sky-200" : "border-white/15 bg-slate-950/70 text-white/45")}
            >
              {spiritPct > 0 ? <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 bg-slate-950/70" style={{ height: `${spiritPct}%` }} /> : null}
              <SpiritIcon spirit={hud.spirit} className="relative z-10 h-3 w-3" />
              <span className="relative z-10 tabular-nums">{hud.spiritArmed ? "ARMED" : hud.spiritCooldown <= 0 ? SPIRIT_LABELS[hud.spirit] : `${hud.spiritCooldown.toFixed(0)}s`}</span>
            </button>
            <button
              type="button" style={{ touchAction: "manipulation" }} aria-label="Awakening Overdrive"
              onPointerDown={(e) => { e.preventDefault(); onFireAwaken(); }}
              className={cn("pointer-events-auto relative inline-flex h-9 min-w-[66px] items-center justify-center gap-1 overflow-hidden rounded-full border px-2.5 font-mono text-[9px] font-black shadow-lg active:scale-95 [@media(max-height:540px)]:h-8 [@media(max-height:540px)]:min-w-[54px] [@media(max-height:540px)]:px-2", awakened || awakenFull ? cn("border-yellow-200 bg-yellow-400 text-slate-950", awakenFull && uiFx.microMotion && "rr-awaken-pulse") : "border-white/15 bg-slate-950/78 text-amber-200/85")}
            >
              {!awakened && !awakenFull ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 bg-amber-400/25" style={{ width: `${Math.round(hud.awakening)}%` }} /> : null}
              <Sparkles className="relative z-10 h-3 w-3" aria-hidden="true" />
              <span className="relative z-10 tabular-nums">{awakened ? `${hud.awakenTimer.toFixed(1)}s` : awakenFull ? "AWK!" : `${Math.round(hud.awakening)}%`}</span>
            </button>
            <button
              type="button" style={{ touchAction: "manipulation" }} aria-label="Bubble Guard"
              onPointerDown={(e) => { e.preventDefault(); onFireBubble(); }}
              className={cn("pointer-events-auto relative inline-flex h-9 min-w-[66px] items-center justify-center gap-1 overflow-hidden rounded-full border px-2.5 font-mono text-[9px] font-black shadow-lg active:scale-95 [@media(max-height:540px)]:h-8 [@media(max-height:540px)]:min-w-[54px] [@media(max-height:540px)]:px-2", bubbleActive ? "border-amber-200 bg-cyan-400 text-slate-950" : hud.bubbleCooldown <= 0 ? "border-cyan-300/80 bg-slate-950/90 text-cyan-200" : "border-white/15 bg-slate-950/70 text-white/45")}
            >
              {bubblePct > 0 && !bubbleActive ? <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 bg-slate-950/70" style={{ height: `${bubblePct}%` }} /> : null}
              <Shield className="relative z-10 h-3 w-3" aria-hidden="true" />
              <span className="relative z-10 tabular-nums">{bubbleActive ? "GUARD" : hud.bubbleCooldown <= 0 ? "BUBBLE" : `${hud.bubbleCooldown.toFixed(0)}s`}</span>
            </button>
            <button
              type="button" style={{ touchAction: "manipulation" }} aria-label="Court Emote"
              onPointerDown={(e) => { e.preventDefault(); onFireEmote(); }}
              className={cn("pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-lg active:scale-95 [@media(max-height:540px)]:h-8 [@media(max-height:540px)]:w-8", emoteActive ? "border-amber-300 bg-amber-400 text-slate-950" : "border-white/20 bg-slate-950/88 text-amber-200")}
            >
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Right Thumb Arc: DASH + SET above, JUMP right beside prominent SWING (with live charge ring!) */}
          <div className="flex flex-col items-end gap-1.5">
            <div className="mr-3 flex items-center gap-2 [@media(max-height:540px)]:mr-2 [@media(max-height:540px)]:gap-1.5">
              <button
                type="button" style={{ touchAction: "manipulation" }} aria-label="Dash"
                onPointerDown={(e) => { e.preventDefault(); onFireDash(); }}
                className={cn("pointer-events-auto relative flex h-12 w-12 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-full border-2 font-mono text-[8.5px] font-black shadow-lg active:scale-95 [@media(max-height:540px)]:h-10 [@media(max-height:540px)]:w-10", hud.dashCooldown <= 0 ? "border-cyan-300/85 bg-slate-950/90 text-cyan-200" : "border-white/15 bg-slate-950/70 text-white/45")}
              >
                {dashPct > 0 ? <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 bg-slate-950/75" style={{ height: `${dashPct}%` }} /> : null}
                <Wind className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                <span className="relative z-10 tabular-nums leading-none">{hud.dashCooldown <= 0 ? "DASH" : `${hud.dashCooldown.toFixed(1)}s`}</span>
              </button>
              <button
                type="button" style={{ touchAction: "manipulation" }} aria-label="Set Shuttle"
                onPointerDown={(e) => { e.preventDefault(); onFireShot("set", 0); }}
                className={cn("pointer-events-auto flex h-12 w-12 flex-col items-center justify-center gap-0.5 rounded-full border-2 font-mono text-[8.5px] font-black shadow-lg active:scale-95 [@media(max-height:540px)]:h-10 [@media(max-height:540px)]:w-10", hud.isSelfSet ? "border-emerald-300 bg-emerald-500/28 text-emerald-100" : hud.inSweetSpot ? "border-amber-300 bg-amber-500/25 text-amber-200" : "border-emerald-300/85 bg-slate-950/90 text-emerald-200")}
              >
                <ShuttlecockIcon className="h-3.5 w-3.5" />
                <span className="leading-none">SET</span>
              </button>
            </div>

            <div className="flex items-end gap-2 [@media(max-height:540px)]:gap-1.5">
              <button
                type="button" style={{ touchAction: "manipulation" }} aria-label="Jump"
                onPointerDown={(e) => { e.preventDefault(); onFireJump(); }}
                className={cn("pointer-events-auto flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-full border-2 font-mono text-[9px] font-black shadow-lg active:scale-95 [@media(max-height:540px)]:h-12 [@media(max-height:540px)]:w-12", hud.playerJumpY > 0.16 ? "border-sky-200 bg-sky-400 text-slate-950" : hud.isSelfSet ? cn("border-sky-300 bg-sky-500/35 text-sky-100", uiFx.microMotion && "rr-spike-pulse") : "border-sky-300/85 bg-slate-950/92 text-sky-200")}
              >
                <ArrowUp className="h-4.5 w-4.5" aria-hidden="true" />
                <span className="leading-none">JUMP</span>
              </button>

              {/* Prominent Primary SWING (hold = Power Swing Charge with live radial charge ring) */}
              <button
                type="button" style={{ touchAction: "none" }} aria-label="Swing or hold Power Swing"
                onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); onStartCharge(); }}
                onPointerUp={onReleaseCharge}
                onPointerCancel={onCancelCharge}
                onLostPointerCapture={onCancelCharge}
                className={cn("pointer-events-auto relative flex h-[76px] w-[76px] flex-col items-center justify-center gap-0.5 rounded-full border-2 font-mono shadow-xl active:scale-95 [@media(max-height:540px)]:h-16 [@media(max-height:540px)]:w-16", spikeReady ? cn("border-yellow-200 bg-rose-600 text-white", uiFx.microMotion && "rr-spike-pulse") : chargePct > 8 ? "border-amber-300 bg-amber-500/30 text-amber-100" : hud.inSweetSpot ? "border-emerald-300 bg-emerald-600/35 text-emerald-100" : "border-sky-300 bg-slate-950/92 text-sky-100")}
              >
                <svg viewBox="0 0 76 76" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full -rotate-90">
                  <circle cx="38" cy="38" r="34" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4" />
                  {chargePct > 0 ? (
                    <circle cx="38" cy="38" r="34" fill="none" stroke="#FACC15" strokeWidth="4.5" strokeLinecap="round" strokeDasharray={ringCircumference} strokeDashoffset={ringDashOffset} />
                  ) : null}
                </svg>
                {spikeReady ? <Flame className="relative z-10 h-5 w-5" aria-hidden="true" /> : <Swords className="relative z-10 h-5 w-5" aria-hidden="true" />}
                <span className="relative z-10 text-[10px] font-black leading-none">{spikeReady ? "SPIKE" : chargePct > 10 ? `${chargePct}%` : "SWING"}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Pickleball Mobile Right Thumb Cluster: LOB / DINK / TOPSPIN / SMASH (preserved intact!) */
        <div data-racquet-ui="true" className="pointer-events-none absolute right-[max(0.65rem,env(safe-area-inset-right))] bottom-[max(0.65rem,env(safe-area-inset-bottom))] z-30 flex items-end gap-1.5 select-none [@media(hover:hover)_and_(pointer:fine)]:hidden">
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5">
              <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); onFireShot("lob", 0); }} className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border-2 border-amber-300/80 bg-slate-950/88 font-mono text-[8.5px] font-black text-amber-200 shadow-lg active:scale-95">LOB</button>
              <button type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); onFireShot("drop", 0); }} className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border-2 border-emerald-300/80 bg-slate-950/88 font-mono text-[9px] font-black text-emerald-200 shadow-lg active:scale-95">DINK</button>
            </div>
            <button
              type="button" style={{ touchAction: "manipulation" }}
              onPointerDown={(e) => { e.preventDefault(); onStartCharge(); }} onPointerUp={onReleaseCharge} onPointerCancel={onCancelCharge}
              className={cn("pointer-events-auto relative flex h-13 w-26 items-center justify-center overflow-hidden rounded-2xl border-2 bg-slate-950/90 font-mono text-[10.5px] font-black shadow-lg active:scale-95 [@media(max-height:520px)]:h-11", chargePct > 12 ? "border-amber-300 text-amber-200" : hud.inSweetSpot ? "border-emerald-300 text-emerald-200" : "border-sky-300/85 text-sky-200")}
            >
              {chargePct > 5 ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 bg-amber-400/32" style={{ width: `${chargePct}%` }} /> : null}
              <span className="relative z-10">TOPSPIN</span>
            </button>
          </div>
          <button
            type="button" style={{ touchAction: "manipulation" }} onPointerDown={(e) => { e.preventDefault(); onFireShot("smash", 0.9); }}
            className={cn("pointer-events-auto flex h-[104px] w-16 flex-col items-center justify-center gap-1 rounded-2xl border-2 font-mono text-white shadow-xl active:scale-95 [@media(max-height:520px)]:h-[90px] [@media(max-height:520px)]:w-14", hud.popUpReady ? cn("border-yellow-200 bg-amber-400 text-slate-950", uiFx.microMotion && "rr-spike-pulse") : hud.inSweetSpot ? "border-amber-300 bg-rose-500" : "border-rose-400 bg-rose-600/92")}
          >
            <Flame className="h-4.5 w-4.5" aria-hidden="true" />
            <span className="text-[9.5px] font-black leading-none">{hud.popUpReady ? "PUTAWAY" : "SMASH"}</span>
          </button>
        </div>
      )}
    </>
  );
}
