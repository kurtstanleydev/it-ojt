"use client";

import { Eye, EyeOff, Film, Flag, RotateCcw, SkipForward, SlidersHorizontal, Trophy } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { getKartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";
import { getKartChassisSpec } from "@/lib/world/vehicles/kart-roster";
import {
  getActiveKartWinnerMontage,
  KART_WINNER_SHOTS,
  skipActiveKartWinnerMontageShot,
} from "@/lib/world/vehicles/kart-winner-montage";
import { cn } from "@/lib/utils";

interface WorldKartWinnerMontageProps {
  frame: KartRaceLiveFrame;
  isCompactLandscape?: boolean;
  uiFx: WorldUiFxProfile;
  onRestart: () => void;
  onChangeMode?: () => void;
  onExit: () => void;
}

function fmtRaceTime(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = s - m * 60;
  return m > 0 ? `${m}:${rem < 10 ? "0" : ""}${rem.toFixed(2)}` : `${rem.toFixed(2)}s`;
}

export function WorldKartWinnerMontage({
  frame,
  isCompactLandscape = false,
  uiFx,
  onRestart,
  onChangeMode,
  onExit,
}: WorldKartWinnerMontageProps) {
  const [cleanCinema, setCleanCinema] = useState(false);
  const [shotIndex, setShotIndex] = useState(() => getActiveKartWinnerMontage().shotIndex);

  useEffect(() => {
    const id = window.setInterval(() => {
      const cur = getActiveKartWinnerMontage().shotIndex;
      setShotIndex((prev) => (prev === cur ? prev : cur));
    }, 180);
    return () => window.clearInterval(id);
  }, []);

  const handleNextCut = useCallback(() => {
    const next = skipActiveKartWinnerMontageShot(!uiFx.microMotion);
    setShotIndex(KART_WINNER_SHOTS.indexOf(next));
  }, [uiFx.microMotion]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        handleNextCut();
      } else if (e.key === "h" || e.key === "H") {
        e.preventDefault();
        setCleanCinema((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNextCut]);

  const track = getKartTrackSpec(frame.trackId);
  const isTimeTrial = frame.mode === "time-trial";
  const winner = frame.standings[0];
  const winnerChassis = getKartChassisSpec(winner?.kartId ?? frame.kartId);
  const playerWon = isTimeTrial || frame.position === 1;
  const activeShot = KART_WINNER_SHOTS[shotIndex] ?? KART_WINNER_SHOTS[0]!;
  const podium = frame.standings.slice(0, 3);
  const winnerTimeSec = winner?.finished ? winner.finishSec : frame.totalRaceSec;

  const playerPlaceLabel =
    frame.position === 1 ? "1st" : frame.position === 2 ? "2nd" : frame.position === 3 ? "3rd" : `${frame.position}th`;

  return (
    <div className="pointer-events-none absolute inset-0 z-40 flex flex-col justify-between select-none">
      {/* Top Cinema Letterbox Bar */}
      <div className={cn("pointer-events-auto flex items-center justify-between gap-2 bg-zinc-950/92 px-3 pt-[env(safe-area-inset-top)] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-5", isCompactLandscape ? "min-h-10 py-1" : "min-h-12 py-1.5")}>
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-amber-300 uppercase">
            <Film className="h-3 w-3" aria-hidden="true" />
            Winner Montage
          </span>
          <span className="hidden font-mono text-[10.5px] font-semibold tracking-wider text-zinc-300 uppercase tabular-nums sm:inline">
            {activeShot.code}/{String(KART_WINNER_SHOTS.length).padStart(2, "0")} · {activeShot.label}
          </span>
          <span className="hidden truncate font-mono text-[10px] text-zinc-400 md:inline">
            · {track.name}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleNextCut}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 font-mono text-[10px] font-bold tracking-wider text-zinc-100 uppercase hover:border-zinc-500 active:scale-95"
          >
            <SkipForward className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span>Next Cut</span>
          </button>
          <button
            type="button"
            onClick={() => setCleanCinema((v) => !v)}
            aria-label={cleanCinema ? "Show standings overlay" : "Hide standings overlay"}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 font-mono text-[10px] font-bold tracking-wider text-zinc-300 uppercase hover:border-zinc-500 hover:text-white active:scale-95"
          >
            {cleanCinema ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
            <span className="hidden sm:inline">{cleanCinema ? "Show HUD" : "Clean View"}</span>
          </button>
        </div>
      </div>

      {/* Bottom Broadcast Lower-Third + Action Bar */}
      <div className="pointer-events-auto flex flex-col">
        {!cleanCinema ? (
          <div className={cn("mx-auto mb-2.5 w-full max-w-[680px] px-3 sm:mb-3.5", isCompactLandscape && "mb-1.5 max-w-[580px]")}>
            <div className={cn("overflow-hidden rounded-2xl border border-zinc-700/90 bg-zinc-950/90 text-zinc-100 shadow-2xl", uiFx.backdropBlur && "backdrop-blur-sm")}>
              {/* Winner Headline Strip */}
              <div className={cn("flex flex-wrap items-center justify-between gap-2.5 px-4 py-3", isCompactLandscape && "px-3 py-2")}>
                <div className="flex min-w-0 items-center gap-3">
                  <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border", playerWon ? "border-amber-400/70 bg-amber-500/20 text-amber-300" : "border-zinc-700 bg-zinc-900 text-zinc-200")}>
                    {playerWon ? <Trophy className="h-5 w-5" aria-hidden="true" /> : <Flag className="h-5 w-5" aria-hidden="true" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-amber-300 uppercase">
                        {isTimeTrial ? "Time Trial Finish" : playerWon ? "Grand Prix Champion" : "Race Winner"}
                      </span>
                      {!isTimeTrial && !playerWon ? (
                        <span className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-zinc-300 uppercase">
                          You finished {playerPlaceLabel}
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-[15px] font-semibold tracking-[-0.02em] text-white sm:text-base">
                      {winner?.isPlayer ? "You" : (winner?.label ?? winnerChassis.shortName)}{" "}
                      <span className="font-mono text-xs font-bold text-zinc-400">
                        #{winner?.numberText ?? winnerChassis.numberText} · {winnerChassis.name}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-baseline gap-3 font-mono tabular-nums">
                  <div className="text-right">
                    <p className="text-[9.5px] font-semibold tracking-wider text-zinc-400 uppercase">Race Time</p>
                    <p className="text-base font-black text-white">{fmtRaceTime(frame.totalRaceSec)}</p>
                  </div>
                  {frame.bestLapSec !== null ? (
                    <div className="text-right">
                      <p className="text-[9.5px] font-semibold tracking-wider text-zinc-400 uppercase">Best Lap</p>
                      <p className="text-sm font-bold text-emerald-300">{fmtRaceTime(frame.bestLapSec)}</p>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Podium Strip (GP Mode) */}
              {!isTimeTrial && podium.length > 0 ? (
                <div className="grid grid-cols-1 gap-1 border-t border-zinc-800 bg-zinc-900/65 px-3 py-2 sm:grid-cols-3 sm:gap-1.5">
                  {podium.map((entry) => {
                    const gap = entry.position === 1
                      ? fmtRaceTime(winnerTimeSec)
                      : entry.finished
                        ? `+${Math.max(0.01, entry.finishSec - winnerTimeSec).toFixed(2)}s`
                        : "RACING";
                    return (
                      <div
                        key={entry.id}
                        className={cn(
                          "flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 font-mono text-[10.5px] tabular-nums",
                          entry.isPlayer
                            ? "border-sky-400/60 bg-sky-500/12 text-white"
                            : "border-zinc-800 bg-zinc-950/75 text-zinc-300",
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className={cn("font-black", entry.position === 1 ? "text-amber-300" : entry.position === 2 ? "text-slate-200" : "text-orange-300")}>
                            P{entry.position}
                          </span>
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/25"
                            style={{ backgroundColor: entry.bodyHex }}
                          />
                          <span className="truncate font-semibold">{entry.label}</span>
                        </div>
                        <span className="shrink-0 text-[9.5px] text-zinc-400">{gap}</span>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {/* Action Row */}
              <div className="flex items-center gap-2 border-t border-zinc-800 bg-zinc-950/90 px-3 py-2.5">
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:opacity-92 active:scale-[0.98]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Race Again
                </button>
                {onChangeMode ? (
                  <button
                    type="button"
                    onClick={onChangeMode}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-xs font-medium text-zinc-200 hover:bg-zinc-800 active:scale-[0.98]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Change Setup</span>
                    <span className="sm:hidden">Setup</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onExit}
                  className="inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-xs font-medium text-zinc-100 hover:bg-zinc-800 active:scale-[0.98]"
                >
                  Exit
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* Bottom Cinema Letterbox Bar */}
        <div className={cn("flex items-center justify-between bg-zinc-950/92 px-4 pb-[env(safe-area-inset-bottom)] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] font-mono text-[10px] text-zinc-400", isCompactLandscape ? "min-h-6 py-0.5" : "min-h-8 py-1")}>
          <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline">N Next Cut · H Toggle HUD</span>
          <span className="[@media(hover:hover)_and_(pointer:fine)]:hidden">Tap Next Cut or Clean View</span>
          {cleanCinema ? (
            <div className="flex items-center gap-2">
              <button type="button" onClick={onRestart} className="font-semibold text-sky-300 hover:text-sky-200">Race Again</button>
              <span>·</span>
              <button type="button" onClick={onExit} className="font-semibold text-zinc-200 hover:text-white">Exit</button>
            </div>
          ) : (
            <span className="uppercase tracking-wider text-zinc-500">
              {frame.difficulty} · {track.lengthKmLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
