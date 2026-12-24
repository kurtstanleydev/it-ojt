"use client";

import { Camera, Menu, Sparkles, X } from "lucide-react";
import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import { WorldRacquetDesktopHud } from "@/components/world/world-racquet-desktop-hud";
import { WorldRacquetMobileControls } from "@/components/world/world-racquet-mobile-controls";
import type {
  RacquetCameraMode,
  RacquetLiveFrame,
  RacquetMatchMode,
  RacquetShotKind,
  RacquetTimingGrade,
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
  onFireBubble: () => void;
  onFireEmote: () => void;
  onPadDown: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPadMove: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onPadReset: () => void;
}

const SHORT_CAM_LABELS: Record<RacquetCameraMode, string> = {
  dynamic: "Action",
  broadcast: "Broadcast",
  "court-low": "Close",
};

export function WorldRacquetHotbar({
  hud,
  activeMode,
  oppLabel,
  cameraLabel,
  cameraMode,
  uiFx,
  callout,
  padRef,
  padKnob,
  onCycleCamera,
  onOpenMenu,
  onExit,
  onFireShot,
  onStartCharge,
  onReleaseCharge,
  onCancelCharge,
  onFireJump,
  onFireDash,
  onFireSpirit,
  onFireAwaken,
  onFireBubble,
  onFireEmote,
  onPadDown,
  onPadMove,
  onPadReset,
}: WorldRacquetHotbarProps) {
  const isBadminton = hud.sport === "badminton";
  const isGuest = hud.perspective === "opponent";
  const myScore = isGuest ? hud.opponentScore : hud.playerScore;
  const rivalScore = isGuest ? hud.playerScore : hud.opponentScore;
  const myJumpY = isGuest ? hud.opponentJumpY : hud.playerJumpY;
  const spikeReady = isBadminton && (hud.isSelfSet || myJumpY > 0.14);
  const matchPoint =
    activeMode !== "practice" &&
    hud.status === "playing" &&
    (myScore === hud.targetScore - 1 || rivalScore === hud.targetScore - 1);
  const awakened = hud.awakenTimer > 0;
  const awakenFull = hud.awakening >= 100 && !awakened;
  const highTension = isBadminton && hud.tension >= 75 && !awakened;
  const tensionTone = awakened
    ? "bg-amber-300"
    : hud.tension >= 80
      ? "bg-rose-400"
      : hud.tension >= 55
        ? "bg-amber-400"
        : hud.tension >= 30
          ? "bg-sky-400"
          : "bg-emerald-400/80";
  const dashPct = Math.min(100, Math.max(0, (hud.dashCooldown / 1.5) * 100));
  const spiritPct = Math.min(100, Math.max(0, (hud.spiritCooldown / 6.5) * 100));
  const bubblePct = Math.min(100, Math.max(0, (hud.bubbleCooldown / 7.0) * 100));
  const staminaPct = Math.min(100, Math.max(0, Math.round(hud.playerStamina)));
  const chargePct = Math.min(100, Math.max(0, Math.round(hud.playerCharge * 100)));
  const calloutAccent =
    callout?.tone === "gold"
      ? "border-amber-300/45 text-amber-200"
      : callout?.tone === "cyan"
        ? "border-sky-300/45 text-sky-200"
        : callout?.tone === "frost"
          ? "border-indigo-300/45 text-indigo-200"
          : callout?.tone === "emerald"
            ? "border-emerald-300/45 text-emerald-200"
            : "border-rose-400/45 text-rose-200";

  const glassSurface = cn(
    "border border-white/14 bg-slate-950/90 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
    uiFx.backdropBlur && "backdrop-blur-md",
    uiFx.cardShadows && "shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_10px_28px_-8px_rgba(0,0,0,0.65)]",
  );

  const showSubTag =
    matchPoint ||
    awakened ||
    (!isBadminton && hud.popUpReady) ||
    (isBadminton && ((hud.shuttleKph ?? 0) > 40 || (hud.hitQuality && hud.hitQuality !== "none") || hud.format === "2v2" || (hud.rallyCount >= 3 && activeMode !== "practice")));

  return (
    <>
      {uiFx.quality !== "potato" && (awakened || highTension) ? (
        <div
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0 z-20", uiFx.microMotion && "rr-vignette-pulse")}
          style={{
            boxShadow: awakened
              ? "inset 0 0 64px 4px rgba(250, 204, 21, 0.22)"
              : "inset 0 0 52px 3px rgba(244, 63, 94, 0.16)",
          }}
        />
      ) : null}

      {/* Top HUD Row: Symmetrical Broadcast Scorebug (Center on >=sm) + Utility Controls (Top-Right) */}
      <div
        data-racquet-ui="true"
        className="pointer-events-none absolute top-3 right-3 left-3 z-30 flex items-start justify-between gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr] [@media(max-height:520px)]:top-1.5"
      >
        <div aria-hidden="true" className="hidden sm:block" />

        {/* Centered Single-Line Broadcast Scorebug */}
        <div className="pointer-events-none flex flex-col items-start gap-1 sm:items-center">
          <div
            className={cn(
              "pointer-events-auto relative flex h-10 items-center overflow-hidden rounded-xl px-3 [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:px-2.5",
              glassSurface,
            )}
          >
            {activeMode === "practice" ? (
              <div className="flex items-center gap-2.5 font-mono text-xs font-semibold">
                <span className="h-3.5 w-1 rounded-full bg-emerald-400" aria-hidden="true" />
                <span className="tracking-wider text-white/70">PRACTICE</span>
                <span aria-hidden="true" className="h-3.5 w-px bg-white/12" />
                <span className="font-bold text-white tabular-nums">RALLY {hud.rallyCount}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 font-mono">
                <div className="flex items-center gap-2">
                  <span className="h-4 w-1 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span className="text-[10.5px] font-semibold tracking-wider text-white/70">
                    YOU
                  </span>
                  <span className="min-w-[1.5ch] text-center text-[17px] font-extrabold leading-none text-white tabular-nums">
                    {myScore}
                  </span>
                </div>

                <span className="text-xs font-medium text-white/30" aria-hidden="true">
                  –
                </span>

                <div className="flex items-center gap-2">
                  <span className="min-w-[1.5ch] text-center text-[17px] font-extrabold leading-none text-white/90 tabular-nums">
                    {rivalScore}
                  </span>
                  <span className="max-w-[72px] truncate text-[10.5px] font-semibold tracking-wider text-white/70">
                    {oppLabel}
                  </span>
                  <span className="h-4 w-1 rounded-full bg-rose-400" aria-hidden="true" />
                </div>
              </div>
            )}

            {/* Integrated 2px Rally Tension / Overdrive Edge Accent */}
            {isBadminton ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/8"
              >
                <div
                  className={cn("h-full transition-[width] duration-150", tensionTone)}
                  style={{ width: `${Math.min(100, Math.max(0, hud.tension))}%` }}
                />
              </div>
            ) : null}
          </div>

          {/* Slim Situational Sub-Tags (only when active — never bloats calm scorebug) */}
          {showSubTag ? (
            <div className="flex items-center gap-1.5 font-mono text-[9.5px] font-bold tracking-wider">
              {isBadminton && hud.format === "2v2" ? (
                <span className="rounded-md border border-teal-400/45 bg-slate-950/90 px-1.5 py-0.5 text-teal-300">
                  2V2
                </span>
              ) : null}
              {isBadminton && (hud.shuttleKph ?? 0) > 40 ? (
                <span className="rounded-md border border-white/14 bg-slate-950/90 px-1.5 py-0.5 text-sky-300 tabular-nums">
                  {hud.shuttleKph} KM/H
                </span>
              ) : null}
              {isBadminton && hud.hitQuality && hud.hitQuality !== "none" ? (
                <span className={cn("rounded-md border bg-slate-950/90 px-1.5 py-0.5", hud.hitQuality === "PERFECT" ? "border-emerald-400/55 text-emerald-300" : hud.hitQuality === "STRETCHED" ? "border-amber-400/55 text-amber-300" : "border-white/16 text-white/80")}>
                  {hud.hitQuality}
                </span>
              ) : null}
              {isBadminton && hud.rallyCount >= 3 && activeMode !== "practice" ? (
                <span className="rounded-md border border-white/14 bg-slate-950/90 px-1.5 py-0.5 text-white/85 tabular-nums">
                  RALLY {hud.rallyCount}
                </span>
              ) : null}
              {matchPoint ? (
                <span className="rounded-md border border-amber-400/60 bg-slate-950/92 px-1.5 py-0.5 text-amber-300">
                  MATCH PT
                </span>
              ) : null}
              {awakened ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-300/65 bg-slate-950/92 px-1.5 py-0.5 text-amber-300 tabular-nums">
                  <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                  OVERDRIVE {hud.awakenTimer.toFixed(1)}s
                </span>
              ) : null}
              {!isBadminton && hud.popUpReady ? (
                <span className="rounded-md border border-amber-400/60 bg-slate-950/92 px-1.5 py-0.5 text-amber-300">
                  POP-UP
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Top-Right Decoupled Utility Controls */}
        <div
          className={cn(
            "pointer-events-auto flex h-9 shrink-0 items-center gap-0.5 justify-self-end rounded-xl p-1",
            glassSurface,
          )}
        >
          <button
            type="button"
            onClick={onCycleCamera}
            title={`Switch camera (${cameraLabel} · C)`}
            aria-label={`Switch court camera (${cameraLabel})`}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2 font-mono text-[10px] font-semibold text-white/80 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <Camera className="h-3.5 w-3.5 text-white/75" aria-hidden="true" />
            <span className="hidden sm:inline">{SHORT_CAM_LABELS[cameraMode]}</span>
            <kbd className="hidden rounded bg-white/10 px-1 py-0.5 text-[8.5px] leading-none text-white/55 [@media(hover:hover)_and_(pointer:fine)]:inline">
              C
            </kbd>
          </button>
          <span aria-hidden="true" className="h-3.5 w-px bg-white/12" />
          <button
            type="button"
            onClick={onOpenMenu}
            title="Match menu (Esc)"
            aria-label="Pause match"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-white/80 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <Menu className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onExit}
            title="Leave court"
            aria-label="Leave court"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-white/65 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Crisp Action Callout + Timing Grade Toast (never touches scorebug) */}
      {callout ? (
        <div
          key={callout.seq}
          className={cn(
            "pointer-events-none absolute right-0 left-0 z-30 flex justify-center",
            showSubTag
              ? "top-[78px] [@media(max-height:520px)]:top-[62px]"
              : "top-[58px] [@media(max-height:520px)]:top-[46px]",
            uiFx.microMotion && "rr-callout-pop",
          )}
        >
          <div
            className={cn(
              "inline-flex items-center gap-2 rounded-lg border bg-slate-950/92 px-3 py-1 font-mono text-[11px] font-bold tracking-wider uppercase",
              uiFx.backdropBlur && "backdrop-blur-md",
              uiFx.cardShadows && "shadow-lg",
              calloutAccent,
            )}
          >
            {callout.grade !== "none" ? (
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 text-[9px] font-extrabold leading-none uppercase",
                  callout.grade === "perfect"
                    ? "bg-emerald-400/20 text-emerald-300"
                    : callout.grade === "good"
                      ? "bg-sky-400/20 text-sky-300"
                      : "bg-white/10 text-white/70",
                )}
              >
                {callout.grade}
              </span>
            ) : null}
            <span>{callout.text}</span>
          </div>
        </div>
      ) : null}

      {hud.status === "playing" ? (
        <>
          <WorldRacquetDesktopHud
            hud={hud}
            uiFx={uiFx}
            spikeReady={spikeReady}
            awakened={awakened}
            awakenFull={awakenFull}
            dashPct={dashPct}
            spiritPct={spiritPct}
            bubblePct={bubblePct}
            staminaPct={staminaPct}
            chargePct={chargePct}
            onFireShot={onFireShot}
            onStartCharge={onStartCharge}
            onReleaseCharge={onReleaseCharge}
            onCancelCharge={onCancelCharge}
            onFireJump={onFireJump}
            onFireDash={onFireDash}
            onFireSpirit={onFireSpirit}
            onFireAwaken={onFireAwaken}
            onFireBubble={onFireBubble}
            onFireEmote={onFireEmote}
          />

          <WorldRacquetMobileControls
            hud={hud}
            uiFx={uiFx}
            padRef={padRef}
            padKnob={padKnob}
            spikeReady={spikeReady}
            awakened={awakened}
            awakenFull={awakenFull}
            dashPct={dashPct}
            spiritPct={spiritPct}
            bubblePct={bubblePct}
            chargePct={chargePct}
            onFireShot={onFireShot}
            onStartCharge={onStartCharge}
            onReleaseCharge={onReleaseCharge}
            onCancelCharge={onCancelCharge}
            onFireJump={onFireJump}
            onFireDash={onFireDash}
            onFireSpirit={onFireSpirit}
            onFireAwaken={onFireAwaken}
            onFireBubble={onFireBubble}
            onFireEmote={onFireEmote}
            onPadDown={onPadDown}
            onPadMove={onPadMove}
            onPadReset={onPadReset}
          />
        </>
      ) : null}
    </>
  );
}
