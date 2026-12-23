"use client";

import { Play, Snowflake, Sparkles, Trophy, Users, Wind, X, Zap } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import {
  BADMINTON_SPIRITS,
  type BadmintonSpiritId,
  type RacquetDifficulty,
  type RacquetMatchMode,
  type RacquetSport,
} from "@/lib/world/games/racquet-sim";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

export interface WorldRacquetSetupProps {
  sport: RacquetSport;
  title: string;
  uiFx: WorldUiFxProfile;
  setupMode: RacquetMatchMode;
  setupDiff: RacquetDifficulty;
  setupSpirit: BadmintonSpiritId;
  pendingHostName: string | null;
  onChangeMode: (mode: RacquetMatchMode) => void;
  onChangeDiff: (diff: RacquetDifficulty) => void;
  onChangeSpirit: (spirit: BadmintonSpiritId) => void;
  onJoinPvp: () => void;
  onStart: () => void;
  onExit: () => void;
}

const SPIRIT_META: Record<BadmintonSpiritId, { label: string; icon: ReactNode }> = {
  curve: { label: "Curve", icon: <Wind className="h-4 w-4" aria-hidden="true" /> },
  frost: { label: "Frost", icon: <Snowflake className="h-4 w-4" aria-hidden="true" /> },
  slam: { label: "Slam", icon: <Zap className="h-4 w-4" aria-hidden="true" /> },
};

export function WorldRacquetSetup({
  sport,
  title,
  uiFx,
  setupMode,
  setupDiff,
  setupSpirit,
  pendingHostName,
  onChangeMode,
  onChangeDiff,
  onChangeSpirit,
  onJoinPvp,
  onStart,
  onExit,
}: WorldRacquetSetupProps) {
  const isBadminton = sport === "badminton";
  const activeSpirit =
    BADMINTON_SPIRITS.find((s) => s.id === setupSpirit) ?? BADMINTON_SPIRITS[0]!;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onExit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  const accentBorder = isBadminton ? "border-sky-500/80 bg-sky-500/12" : "border-emerald-500/80 bg-emerald-500/12";
  const accentText = isBadminton ? "text-sky-400" : "text-emerald-400";
  const ctaClass = isBadminton
    ? "bg-sky-500 text-zinc-950 hover:bg-sky-400"
    : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} Lobby`}
      className={cn(
        "pointer-events-auto fixed inset-0 z-50 flex flex-col bg-[#0B0D10]/96 text-zinc-100",
        uiFx.backdropBlur && "backdrop-blur-md",
      )}
    >
      {/* Top Court Command Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0B0D10] px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6 [@media(max-height:520px)]:py-1.5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Trophy className={cn("h-4 w-4 shrink-0", accentText)} aria-hidden="true" />
            <span className="truncate font-mono text-xs font-bold tracking-[0.14em] uppercase text-white sm:text-[13px]">
              {title}
            </span>
          </div>
          <span className="hidden h-4 w-px bg-white/15 sm:block" />
          <span className="hidden font-mono text-[11px] uppercase tracking-wider text-zinc-400 sm:inline">
            {isBadminton ? "NW Meadow · Spirit Court" : "SE Meadow · Kitchen Court"}
          </span>
        </div>

        <button
          type="button"
          onClick={onExit}
          aria-label={`Close ${title} Lobby`}
          className="inline-flex h-9 w-9 shrink-0 touch-manipulation items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-zinc-300 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white active:scale-95 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      {/* Main 2-Column Court Split */}
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3.5 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6 sm:py-5 [@media(max-height:520px)]:py-2">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5 [@media(max-height:520px)]:grid-cols-12 [@media(max-height:520px)]:gap-3">
          {/* Left: Custom Overhead Court Blueprint */}
          <div className="min-w-0 space-y-3 sm:space-y-4 lg:col-span-7 [@media(max-height:520px)]:col-span-6 [@media(max-height:520px)]:space-y-2">
            {pendingHostName ? (
              <div
                className={cn(
                  "flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 sm:px-4 sm:py-2.5",
                  isBadminton ? "border-sky-500/45 bg-sky-500/12" : "border-emerald-500/45 bg-emerald-500/12",
                )}
              >
                <span className="min-w-0 truncate text-xs font-semibold text-white">
                  {pendingHostName} opened a 1v1 court
                </span>
                <button
                  type="button"
                  onClick={onJoinPvp}
                  className={cn(
                    "inline-flex h-8 shrink-0 touch-manipulation items-center rounded-lg px-3 font-mono text-[11px] font-bold uppercase active:scale-95",
                    ctaClass,
                  )}
                >
                  Join 1v1
                </button>
              </div>
            ) : null}

            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
              {isBadminton ? "Badminton Court Blueprint" : "Pickleball Court Blueprint"}
            </p>

            <div className="rounded-xl border border-white/12 bg-[#111419] p-3 sm:p-4 [@media(max-height:520px)]:p-2.5">
              <div
                className={cn(
                  "flex h-32 items-center justify-center rounded-lg border p-2.5 sm:h-52 sm:p-3 [@media(max-height:520px)]:h-24",
                  isBadminton ? "border-sky-500/20 bg-[#0C1D24]" : "border-emerald-500/20 bg-[#0D211B]",
                )}
              >
                <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
                  {/* Court surface */}
                  <rect
                    x="20"
                    y="16"
                    width="280"
                    height="148"
                    rx="4"
                    fill={isBadminton ? "#0E4A5C" : "#115E48"}
                    stroke="#FFFFFF"
                    strokeOpacity="0.7"
                    strokeWidth="2"
                  />
                  {isBadminton ? (
                    <>
                      {/* Singles sidelines + service lines */}
                      <line x1="20" y1="32" x2="300" y2="32" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
                      <line x1="20" y1="148" x2="300" y2="148" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
                      <line x1="120" y1="16" x2="120" y2="164" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.5" />
                      <line x1="200" y1="16" x2="200" y2="164" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.5" />
                      <line x1="20" y1="90" x2="120" y2="90" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
                      <line x1="200" y1="90" x2="300" y2="90" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
                    </>
                  ) : (
                    <>
                      {/* Pickleball NVZ Kitchen Zones */}
                      <rect x="118" y="16" width="84" height="148" fill="#10B981" fillOpacity="0.22" />
                      <line x1="118" y1="16" x2="118" y2="164" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.8" />
                      <line x1="202" y1="16" x2="202" y2="164" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.8" />
                      <line x1="20" y1="90" x2="118" y2="90" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1.4" />
                      <line x1="202" y1="90" x2="300" y2="90" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1.4" />
                      <text x="138" y="34" fill="#A7F3D0" fontSize="9" fontFamily="monospace" fontWeight="700">NVZ</text>
                      <text x="167" y="34" fill="#A7F3D0" fontSize="9" fontFamily="monospace" fontWeight="700">NVZ</text>
                    </>
                  )}
                  {/* Center Net */}
                  <line x1="160" y1="12" x2="160" y2="168" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="4 3" />
                  {/* Players & Shuttle/Ball */}
                  <circle cx="82" cy="96" r="8.5" fill={isBadminton ? "#38BDF8" : "#34D399"} stroke="#FFFFFF" strokeWidth="2" />
                  <circle cx="238" cy="84" r="8.5" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="2" />
                  <path d="M 92 92 Q 160 44 226 82" fill="none" stroke="#FACC15" strokeWidth="2" strokeDasharray="4 4" />
                  <circle cx="160" cy="60" r="4.5" fill="#FACC15" />
                </svg>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-zinc-400">
                <span>
                  {isBadminton
                    ? "Jump Smashes · Drop Shots · Spirit Ultimates"
                    : "Dinks · Fast-Hands Kitchen Volleys · Spin Drives"}
                </span>
                <span className={cn("font-mono text-[11px]", accentText)}>
                  {setupMode === "practice" ? "FREE RALLY" : "FIRST TO 7"}
                </span>
              </div>
            </div>

            {/* 3 Match Mode Cards */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {(
                [
                  { id: "practice", label: "Practice", sub: "Free Rally", icon: Sparkles },
                  { id: "bot", label: "vs Bot", sub: "First to 7", icon: Trophy },
                  { id: "pvp", label: "1v1 Online", sub: "Teammate", icon: Users },
                ] as const
              ).map(({ id, label, sub, icon: Icon }) => {
                const active = setupMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeMode(id)}
                    className={cn(
                      "flex min-w-0 touch-manipulation flex-col items-start rounded-xl border p-2.5 text-left transition-colors active:scale-[0.98] sm:p-3",
                      active
                        ? cn(accentBorder, "text-white")
                        : "border-white/10 bg-[#111419] text-zinc-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25",
                    )}
                  >
                    <Icon className={cn("h-4 w-4", accentText)} aria-hidden="true" />
                    <span className="mt-1.5 w-full truncate text-xs font-bold sm:mt-2">{label}</span>
                    <span className="mt-0.5 w-full truncate font-mono text-[9.5px] text-zinc-400 sm:text-[10px]">{sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Difficulty & Spirit Power Cards */}
          <div className="min-w-0 space-y-4 sm:space-y-5 lg:col-span-5 lg:border-l lg:border-white/10 lg:pl-6 [@media(max-height:520px)]:col-span-6 [@media(max-height:520px)]:space-y-2.5 [@media(max-height:520px)]:border-l [@media(max-height:520px)]:border-white/10 [@media(max-height:520px)]:pl-3">
            {setupMode === "bot" ? (
              <section className="space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                  Bot Difficulty
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "casual", label: "Casual", sub: "Relaxed rallies" },
                      { id: "pro", label: "Pro", sub: "Sharp smashes & drops" },
                    ] as const
                  ).map((d) => {
                    const active = setupDiff === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChangeDiff(d.id)}
                        className={cn(
                          "rounded-xl border px-3.5 py-2.5 text-left transition-colors active:scale-[0.98]",
                          active
                            ? cn(accentBorder, "text-white")
                            : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25",
                        )}
                      >
                        <p className="text-xs font-bold">{d.label}</p>
                        <p className="font-mono text-[10px] text-zinc-400">{d.sub}</p>
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {isBadminton ? (
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                    Spirit Power
                  </p>
                  <span className="font-mono text-[11px] text-sky-400">{activeSpirit.name}</span>
                </div>
                <div className="space-y-2">
                  {BADMINTON_SPIRITS.map((sp) => {
                    const active = setupSpirit === sp.id;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChangeSpirit(sp.id)}
                        className={cn(
                          "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors active:scale-[0.99]",
                          active
                            ? "border-sky-500/80 bg-sky-500/12 text-white"
                            : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25",
                        )}
                      >
                        <span className={cn("mt-0.5 shrink-0", active ? "text-sky-300" : "text-zinc-400")}>
                          {SPIRIT_META[sp.id].icon}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold">{SPIRIT_META[sp.id].label} · {sp.name}</p>
                          <p className="mt-0.5 text-[11px] leading-snug text-zinc-400">{sp.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : (
              <section className="rounded-xl border border-white/10 bg-[#111419] p-4 space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                  Kitchen Court Rules
                </p>
                <p className="text-xs leading-relaxed text-zinc-300">
                  Control the Non-Volley Zone with soft dinks, angle drives down the line, and dive-save corner shots. First player to 7 points wins the match.
                </p>
              </section>
            )}
          </div>
        </div>
      </main>

      {/* Pinned Bottom Launch Bar */}
      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#0B0D10] px-3 py-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6 [@media(max-height:520px)]:py-1.5">
        <div className="min-w-0 truncate font-mono text-xs text-zinc-300">
          <span className="font-semibold text-white">{title}</span>
          <span className="mx-2 text-zinc-600">/</span>
          <span className={accentText}>
            {setupMode === "practice" ? "Free Rally" : setupMode === "pvp" ? "1v1 Online" : `vs ${setupDiff.toUpperCase()} Bot`}
          </span>
          {isBadminton ? (
            <span className="hidden sm:inline">
              <span className="mx-2 text-zinc-600">/</span>
              <span className="text-zinc-400">{SPIRIT_META[setupSpirit].label} Spirit</span>
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onStart}
          className={cn(
            "inline-flex h-10 shrink-0 items-center gap-2 rounded-lg px-5 font-mono text-xs font-bold uppercase tracking-wider transition-colors active:scale-[0.98]",
            ctaClass,
          )}
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          {setupMode === "pvp" ? "Open Lobby" : "Start Match"}
        </button>
      </footer>
    </div>
  );
}
