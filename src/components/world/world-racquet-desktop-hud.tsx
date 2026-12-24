"use client";

import { ArrowUp, Flame, Shield, Sparkles, Star, Swords, Wind } from "lucide-react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { ShuttlecockIcon, SpiritIcon } from "@/components/world/world-racquet-mobile-controls";
import type { BadmintonSpiritId, RacquetLiveFrame, RacquetShotKind } from "@/lib/world/games/racquet-types";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const SPIRIT_LABELS: Record<BadmintonSpiritId, string> = { curve: "Curve", frost: "Frost", slam: "Slam" };
const HOVER_TILE = "[@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#131823]/92";
const HOVER_CHIP = "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.1]";
const FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60";

interface AbilityTileProps {
  keyCap: string;
  label: string;
  icon: ReactNode;
  ariaLabel: string;
  surfaceClass: string;
  cooldownPct?: number;
  chargePct?: number;
  readyAccentClass?: string;
  activePulse?: boolean;
  onClick: () => void;
}

function AbilityTile({
  keyCap, label, icon, ariaLabel, surfaceClass,
  cooldownPct = 0, chargePct = 0, readyAccentClass, activePulse = false, onClick,
}: AbilityTileProps) {
  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className={cn(
          "relative flex h-[50px] w-[58px] flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.96]",
          FOCUS_RING,
          surfaceClass,
          activePulse && "rr-awaken-pulse",
        )}
      >
        {cooldownPct > 0 ? (
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55" style={{ height: `${cooldownPct}%` }} />
        ) : null}
        {chargePct > 0 ? (
          <>
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 bg-amber-400/14" style={{ height: `${chargePct}%` }} />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 h-[2px] bg-amber-400 transition-[width] duration-100" style={{ width: `${chargePct}%` }} />
          </>
        ) : null}
        {readyAccentClass ? (
          <span aria-hidden="true" className={cn("pointer-events-none absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full", readyAccentClass)} />
        ) : null}
        <span className="relative z-10">{icon}</span>
        <span className="relative z-10 font-mono text-[9px] font-semibold tracking-tight tabular-nums leading-none">{label}</span>
      </button>
      <kbd className="inline-flex h-[18px] min-w-[20px] items-center justify-center rounded-md border border-white/14 bg-slate-950/92 px-1.5 font-mono text-[9px] font-semibold leading-none text-white/75">
        {keyCap}
      </kbd>
    </div>
  );
}

interface ActionChipProps {
  keyCap: string;
  label: string;
  icon: ReactNode;
  className: string;
  chargePct?: number;
  ariaLabel?: string;
  onClick?: () => void;
  onPointerDown?: (e: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerUp?: () => void;
  onPointerCancel?: () => void;
}

function ActionChip({
  keyCap, label, icon, className, chargePct = 0, ariaLabel, onClick, onPointerDown, onPointerUp, onPointerCancel,
}: ActionChipProps) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      className={cn(
        "relative inline-flex h-8 items-center gap-1.5 overflow-hidden rounded-lg border px-2.5 font-mono text-[10.5px] font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]",
        FOCUS_RING,
        className,
      )}
    >
      {chargePct > 4 ? (
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 bg-amber-400/22" style={{ width: `${chargePct}%` }} />
      ) : null}
      <span className="relative z-10 shrink-0">{icon}</span>
      <span className="relative z-10 leading-none">{label}</span>
      <kbd className="relative z-10 rounded bg-black/35 px-1.5 py-0.5 text-[8.5px] font-bold leading-none text-white/65">{keyCap}</kbd>
    </button>
  );
}

export interface WorldRacquetDesktopHudProps {
  hud: RacquetLiveFrame;
  uiFx: WorldUiFxProfile;
  spikeReady: boolean;
  awakened: boolean;
  awakenFull: boolean;
  dashPct: number;
  spiritPct: number;
  bubblePct: number;
  staminaPct: number;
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
}

export function WorldRacquetDesktopHud({
  hud, uiFx, spikeReady, awakened, awakenFull, dashPct, spiritPct, bubblePct, staminaPct, chargePct,
  onFireShot, onStartCharge, onReleaseCharge, onCancelCharge,
  onFireJump, onFireDash, onFireSpirit, onFireAwaken, onFireBubble, onFireEmote,
}: WorldRacquetDesktopHudProps) {
  const isBadminton = hud.sport === "badminton";
  const bubbleActive = hud.playerBubbleTimer > 0;
  const emoteActive = hud.playerEmoteT > 0;
  const dashReady = hud.dashCooldown <= 0;
  const spiritReady = hud.spiritCooldown <= 0;
  const bubbleReady = hud.bubbleCooldown <= 0;
  const showCharge = chargePct > 4;

  const glassCard = cn(
    "border-white/14 bg-slate-950/90 text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
    uiFx.backdropBlur && "backdrop-blur-md",
    uiFx.cardShadows && "shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_8px_24px_-8px_rgba(0,0,0,0.65)]",
  );
  const readyTile = cn(glassCard, HOVER_TILE);
  const coolingTile = "border-white/10 bg-slate-950/72 text-white/40";
  const neutralChip = cn("border-white/10 bg-white/[0.04] text-white/88", HOVER_CHIP);

  return (
    <div
      data-racquet-ui="true"
      className="pointer-events-none absolute inset-x-4 bottom-4 z-30 hidden items-end justify-between gap-4 select-none [@media(hover:hover)_and_(pointer:fine)]:flex"
    >
      {/* Bottom-Left: Slim Vitals + Stateful Ability Rail (100% clear of player & court center) */}
      <div className="pointer-events-auto flex flex-col items-start gap-2">
        <div
          className={cn(
            "flex flex-col gap-1.5 rounded-xl border px-3 py-2",
            isBadminton ? "w-[256px]" : "w-[186px]",
            glassCard,
          )}
        >
          <div className="flex items-center gap-2">
            <span className="w-7 font-mono text-[9px] font-semibold tracking-wider text-white/60">STA</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/12">
              <div
                className={cn("h-full rounded-full transition-[width] duration-75", staminaPct < 25 ? "bg-amber-400" : "bg-sky-300")}
                style={{ width: `${staminaPct}%` }}
              />
            </div>
            <span className="w-6 text-right font-mono text-[9.5px] font-semibold text-white/75 tabular-nums">{staminaPct}</span>
          </div>

          {showCharge ? (
            <div className="flex items-center gap-2">
              <span className="w-7 font-mono text-[9px] font-semibold tracking-wider text-amber-300">PWR</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/12">
                <div className="h-full rounded-full bg-amber-400 transition-[width] duration-75" style={{ width: `${chargePct}%` }} />
              </div>
              <span className="w-6 text-right font-mono text-[9.5px] font-semibold text-amber-300 tabular-nums">{chargePct}</span>
            </div>
          ) : null}
        </div>

        <div className="flex items-start gap-2">
          <AbilityTile
            keyCap="Q"
            label={dashReady ? (isBadminton ? "DASH" : "LUNGE") : `${hud.dashCooldown.toFixed(1)}s`}
            ariaLabel={isBadminton ? "Dash (Q)" : "Lunge (Q)"}
            icon={<Wind className={cn("h-4 w-4", dashReady ? "text-sky-300" : "text-white/35")} aria-hidden="true" />}
            cooldownPct={dashPct}
            readyAccentClass={dashReady ? "bg-sky-400/80" : undefined}
            surfaceClass={dashReady ? readyTile : coolingTile}
            onClick={onFireDash}
          />

          {isBadminton && hud.skillsEnabled ? (
            <>
              <AbilityTile
                keyCap="1"
                label={hud.spiritArmed ? "ARMED" : spiritReady ? SPIRIT_LABELS[hud.spirit].toUpperCase() : `${hud.spiritCooldown.toFixed(0)}s`}
                ariaLabel={`Spirit ${SPIRIT_LABELS[hud.spirit]} (1)`}
                icon={
                  <SpiritIcon
                    spirit={hud.spirit}
                    className={cn("h-4 w-4", hud.spiritArmed ? "text-amber-300" : spiritReady ? "text-sky-300" : "text-white/35")}
                  />
                }
                cooldownPct={spiritPct}
                readyAccentClass={hud.spiritArmed ? "bg-amber-300" : spiritReady ? "bg-sky-400/80" : undefined}
                surfaceClass={hud.spiritArmed ? cn(glassCard, "border-amber-300/75 bg-amber-500/18 text-amber-100") : spiritReady ? readyTile : coolingTile}
                onClick={onFireSpirit}
              />

              <AbilityTile
                keyCap="2"
                label={awakened ? `${hud.awakenTimer.toFixed(1)}s` : awakenFull ? "AWAKEN" : `AWK ${Math.round(hud.awakening)}%`}
                ariaLabel="Awakening Overdrive (2)"
                icon={<Sparkles className={cn("h-4 w-4", awakened || awakenFull ? "text-amber-300" : "text-amber-200/70")} aria-hidden="true" />}
                chargePct={!awakened && !awakenFull ? Math.round(hud.awakening) : 0}
                readyAccentClass={awakened || awakenFull ? "bg-amber-300" : undefined}
                activePulse={awakenFull && uiFx.microMotion}
                surfaceClass={
                  awakened
                    ? cn(glassCard, "border-amber-300/85 bg-amber-500/22 text-amber-100")
                    : awakenFull
                      ? cn(glassCard, "border-amber-300/80 bg-amber-400/18 text-amber-100")
                      : cn(glassCard, "text-white/75")
                }
                onClick={onFireAwaken}
              />

              <AbilityTile
                keyCap="B"
                label={bubbleActive ? "ACTIVE" : bubbleReady ? "GUARD" : `${hud.bubbleCooldown.toFixed(0)}s`}
                ariaLabel="Bubble Guard (B)"
                icon={<Shield className={cn("h-4 w-4", bubbleActive ? "text-cyan-200" : bubbleReady ? "text-cyan-300" : "text-white/35")} aria-hidden="true" />}
                cooldownPct={bubbleActive ? 0 : bubblePct}
                readyAccentClass={bubbleActive ? "bg-cyan-300" : bubbleReady ? "bg-cyan-400/80" : undefined}
                surfaceClass={bubbleActive ? cn(glassCard, "border-cyan-300/80 bg-cyan-500/20 text-cyan-100") : bubbleReady ? readyTile : coolingTile}
                onClick={onFireBubble}
              />
            </>
          ) : null}
        </div>
      </div>

      {/* Bottom-Right: Quiet Single-Row Controls & Context-Aware Shot Chips */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-2 px-1 font-mono text-[10px] font-medium text-white/75 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
          <span>WASD Move</span>
          <span className="text-white/35">·</span>
          <span>Mouse Aim</span>
        </div>

        <div className={cn("flex items-center gap-1 rounded-xl border p-1", glassCard)}>
          <ActionChip
            keyCap="LMB"
            label={spikeReady ? "SPIKE" : isBadminton ? "Swing" : "Topspin"}
            ariaLabel={spikeReady ? "Spike (LMB or F)" : isBadminton ? "Swing or hold for power (LMB or F)" : "Topspin (LMB)"}
            icon={<Swords className="h-3.5 w-3.5" aria-hidden="true" />}
            chargePct={chargePct}
            onPointerDown={(e) => { e.preventDefault(); onStartCharge(); }}
            onPointerUp={onReleaseCharge}
            onPointerCancel={onCancelCharge}
            className={
              spikeReady
                ? cn("border-rose-400/80 bg-rose-500/24 text-rose-100", uiFx.microMotion && "rr-spike-pulse")
                : showCharge
                  ? "border-amber-300/60 bg-amber-500/16 text-amber-100"
                  : hud.inSweetSpot
                    ? "border-emerald-400/55 bg-emerald-500/14 text-emerald-100"
                    : neutralChip
            }
          />

          <ActionChip
            keyCap="RMB"
            label={isBadminton ? (hud.skillsEnabled ? "Set" : "Drop") : "Dink"}
            ariaLabel={isBadminton ? (hud.skillsEnabled ? "Set shuttle (RMB or E)" : "Tight net drop (RMB or E)") : "Dink shot (RMB or E)"}
            icon={isBadminton ? <ShuttlecockIcon className="h-3.5 w-3.5" /> : <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() => onFireShot(isBadminton ? (hud.skillsEnabled ? "set" : "drop") : "drop", 0)}
            className={
              isBadminton && hud.isSelfSet
                ? "border-emerald-400/60 bg-emerald-500/18 text-emerald-100"
                : isBadminton && hud.inSweetSpot
                  ? "border-amber-300/45 bg-amber-500/12 text-amber-100"
                  : neutralChip
            }
          />

          <ActionChip
            keyCap={isBadminton ? "SPC" : "K"}
            label={isBadminton ? "Jump" : hud.popUpReady ? "Putaway" : "Smash"}
            ariaLabel={isBadminton ? "Jump (Space)" : "Smash (K)"}
            icon={isBadminton ? <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" /> : <Flame className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={isBadminton ? onFireJump : () => onFireShot("smash", 0.85)}
            className={
              !isBadminton && hud.popUpReady
                ? cn("border-rose-400/80 bg-rose-500/24 text-rose-100", uiFx.microMotion && "rr-spike-pulse")
                : isBadminton && (hud.playerJumpY > 0.16 || hud.isSelfSet)
                  ? "border-sky-300/60 bg-sky-500/18 text-sky-100"
                  : neutralChip
            }
          />

          {isBadminton && hud.skillsEnabled ? (
            <>
              <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-white/12" />
              <button
                type="button"
                onClick={onFireEmote}
                title="Court Flex (V)"
                aria-label="Court Flex (V)"
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-lg border px-2 font-mono text-[10px] font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]",
                  FOCUS_RING,
                  emoteActive
                    ? "border-amber-300/70 bg-amber-400/20 text-amber-200"
                    : "border-transparent text-white/65 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.08] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white/90",
                )}
              >
                <Star className="h-3.5 w-3.5" aria-hidden="true" />
                <kbd className="rounded bg-black/35 px-1 py-0.5 text-[8.5px] font-bold leading-none text-white/60">V</kbd>
              </button>
            </>
          ) : (
            <ActionChip
              keyCap="L"
              label="Lob"
              ariaLabel="Lob (L)"
              icon={<ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => onFireShot("lob", 0)}
              className={neutralChip}
            />
          )}
        </div>
      </div>
    </div>
  );
}
