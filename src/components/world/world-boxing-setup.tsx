"use client";

import { GraduationCap, Play, Shield, Swords, Users, X } from "lucide-react";
import { useEffect } from "react";
import type { BoxingBotDifficulty } from "@/lib/world/games/boxing-sim";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

const BOXING_DIFFS: ReadonlyArray<{
  id: BoxingBotDifficulty;
  label: string;
  tag: string;
  power: number;
  speed: number;
  guard: number;
}> = [
  { id: "sparring", label: "Sparring", tag: "Warmup Bot", power: 45, speed: 50, guard: 42 },
  { id: "pro", label: "Pro", tag: "Counter-Puncher", power: 72, speed: 74, guard: 70 },
  { id: "champ", label: "Champ", tag: "Title Defense", power: 94, speed: 90, guard: 88 },
];

export function BoxingPreMatchSetup({
  mode,
  difficulty,
  roundsToWin,
  pendingPvpHost,
  uiFx,
  onSelectMode,
  onSelectDifficulty,
  onSelectRounds,
  onJoinPendingPvp,
  onOpenTutorial,
  onStart,
  onExit,
}: {
  mode: "bot" | "pvp";
  difficulty: BoxingBotDifficulty;
  roundsToWin: 1 | 2;
  pendingPvpHost: string | null;
  uiFx: WorldUiFxProfile;
  onSelectMode: (next: "bot" | "pvp") => void;
  onSelectDifficulty: (next: BoxingBotDifficulty) => void;
  onSelectRounds: (next: 1 | 2) => void;
  onJoinPendingPvp: () => void;
  onOpenTutorial?: () => void;
  onStart: () => void;
  onExit: () => void;
}) {
  const opp = BOXING_DIFFS.find((d) => d.id === difficulty) ?? BOXING_DIFFS[0]!;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onExit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Boxing Ring Fight Night Lobby"
      onClick={onExit}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#070B14]/72 p-2.5 pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.6rem,env(safe-area-inset-bottom))] pl-[max(0.6rem,env(safe-area-inset-left))] pr-[max(0.6rem,env(safe-area-inset-right))] sm:p-5 [@media(max-height:520px)]:p-1.5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#0B0F18]/96 text-zinc-100 shadow-2xl [@media(max-height:520px)]:max-h-[96dvh]"
      >
      {/* Top Fight Night Header */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0B0F18] px-4 py-2.5 sm:px-5 [@media(max-height:520px)]:py-1.5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Swords className="h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />
            <span className="truncate font-mono text-xs font-bold tracking-[0.14em] uppercase text-white sm:text-[13px]">
              Moby Gym · Boxing Ring
            </span>
          </div>
          <span className="hidden h-4 w-px bg-white/15 sm:block" />
          <span className="hidden font-mono text-[11px] uppercase tracking-wider text-zinc-400 sm:inline">
            Fight Night Card
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onOpenTutorial ? (
            <button
              type="button"
              onClick={onOpenTutorial}
              className="inline-flex h-9 touch-manipulation items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 text-xs font-medium text-zinc-200 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 active:scale-95 [@media(max-height:520px)]:h-8"
            >
              <GraduationCap className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
              <span>Practice</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={onExit}
            aria-label="Close Boxing Lobby"
            className="inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-zinc-300 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white active:scale-95 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main 2-Column Fight Card Split */}
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3.5 sm:px-5 sm:py-4 [@media(max-height:520px)]:py-2">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5 [@media(max-height:520px)]:grid-cols-12 [@media(max-height:520px)]:gap-3">
          {/* Left: Overhead Ring Blueprint & Tale-of-the-Tape */}
          <div className="min-w-0 space-y-3 sm:space-y-4 lg:col-span-7 [@media(max-height:520px)]:col-span-6 [@media(max-height:520px)]:space-y-2">
            {pendingPvpHost ? (
              <div className="flex items-center justify-between gap-2.5 rounded-xl border border-rose-500/45 bg-rose-500/12 px-3 py-2 sm:px-4 sm:py-2.5">
                <span className="min-w-0 truncate text-xs font-semibold text-white">
                  {pendingPvpHost} is waiting in the ring
                </span>
                <button
                  type="button"
                  onClick={onJoinPendingPvp}
                  className="inline-flex h-8 shrink-0 touch-manipulation items-center rounded-lg bg-rose-600 px-3 font-mono text-[11px] font-bold uppercase text-white hover:bg-rose-500 active:scale-95"
                >
                  Join 1v1
                </button>
              </div>
            ) : null}

            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
              Tale of the Tape
            </p>

            <div className="rounded-xl border border-white/12 bg-[#111419] p-3 sm:p-4 [@media(max-height:520px)]:p-2.5">
              <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12 sm:gap-4">
                {/* Overhead Boxing Ring SVG */}
                <div className="flex h-32 items-center justify-center rounded-lg border border-white/8 bg-[#090B0E] p-2.5 sm:col-span-6 sm:h-44 sm:p-3 [@media(max-height:520px)]:h-24">
                  <svg viewBox="0 0 220 180" className="h-full w-full" aria-hidden="true">
                    {/* Canvas Apron */}
                    <rect x="20" y="14" width="180" height="152" rx="8" fill="#181C24" stroke="#3F3F46" strokeWidth="2" />
                    {/* Inner Ring Mat */}
                    <rect x="38" y="30" width="144" height="120" rx="4" fill="#1E293B" stroke="#F8FAFC" strokeOpacity="0.45" strokeWidth="2.5" />
                    {/* Center Ring Emblem */}
                    <circle cx="110" cy="90" r="24" fill="none" stroke="#E11D48" strokeOpacity="0.35" strokeWidth="2" />
                    <text x="110" y="94" textAnchor="middle" fill="#94A3B8" fontSize="11" fontFamily="monospace" fontWeight="700">VS</text>
                    {/* Corner Pads (Blue vs Red) */}
                    <circle cx="42" cy="146" r="8" fill="#3B82F6" />
                    <circle cx="178" cy="34" r="8" fill="#E11D48" />
                    <circle cx="42" cy="34" r="5" fill="#F8FAFC" fillOpacity="0.5" />
                    <circle cx="178" cy="146" r="5" fill="#F8FAFC" fillOpacity="0.5" />
                    {/* Fighter Positions */}
                    <circle cx="76" cy="90" r="10" fill="#3B82F6" stroke="#FFFFFF" strokeWidth="2" />
                    <circle cx="144" cy="90" r="10" fill="#E11D48" stroke="#FFFFFF" strokeWidth="2" />
                  </svg>
                </div>

                {/* Matchup Stats */}
                <div className="space-y-3 sm:col-span-6">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <div>
                      <p className="font-mono text-[10px] uppercase text-sky-400">Blue Corner</p>
                      <p className="text-sm font-bold text-white">You</p>
                    </div>
                    <span className="font-mono text-xs text-zinc-500">VS</span>
                    <div className="text-right">
                      <p className="font-mono text-[10px] uppercase text-rose-400">Red Corner</p>
                      <p className="text-sm font-bold text-white">
                        {mode === "pvp" ? "Live Challenger" : `${opp.label} Bot`}
                      </p>
                    </div>
                  </div>

                  {mode === "bot" ? (
                    <div className="space-y-2">
                      {(
                        [
                          { label: "Power", val: opp.power },
                          { label: "Speed", val: opp.speed },
                          { label: "Guard", val: opp.guard },
                        ] as const
                      ).map((s) => (
                        <div key={s.label} className="space-y-1">
                          <div className="flex justify-between font-mono text-[10px] text-zinc-400">
                            <span>{s.label}</span>
                            <span className="tabular-nums text-zinc-200">{s.val}</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                            <div className="h-full rounded-full bg-rose-500" style={{ width: `${s.val}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs leading-relaxed text-zinc-400">
                      Opens a Blue Corner lobby so any teammate inside Moby Gym can step into the Red Corner for a live 1v1 bout.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Bout Controls */}
          <div className="min-w-0 space-y-4 sm:space-y-5 lg:col-span-5 lg:border-l lg:border-white/10 lg:pl-6 [@media(max-height:520px)]:col-span-6 [@media(max-height:520px)]:space-y-2.5 [@media(max-height:520px)]:border-l [@media(max-height:520px)]:border-white/10 [@media(max-height:520px)]:pl-3">
            <section className="space-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                Bout Mode
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={mode === "bot"}
                  onClick={() => onSelectMode("bot")}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-3 text-left transition-colors active:scale-[0.98]",
                    mode === "bot"
                      ? "border-rose-500/80 bg-rose-500/12 text-white"
                      : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25",
                  )}
                >
                  <Shield className="h-4 w-4 text-rose-400" aria-hidden="true" />
                  <span className="mt-2 text-xs font-bold">vs Bot</span>
                  <span className="mt-0.5 font-mono text-[10px] text-zinc-400">Instant Sparring</span>
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "pvp"}
                  onClick={() => onSelectMode("pvp")}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-3 text-left transition-colors active:scale-[0.98]",
                    mode === "pvp"
                      ? "border-rose-500/80 bg-rose-500/12 text-white"
                      : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25",
                  )}
                >
                  <Users className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  <span className="mt-2 text-xs font-bold">1v1 Online</span>
                  <span className="mt-0.5 font-mono text-[10px] text-zinc-400">Challenge Teammate</span>
                </button>
              </div>
            </section>

            {mode === "bot" ? (
              <section className="space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                  Opponent Skill
                </p>
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  {BOXING_DIFFS.map((d) => {
                    const active = difficulty === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSelectDifficulty(d.id)}
                        className={cn(
                          "min-w-0 touch-manipulation rounded-xl border px-2 py-2 text-left transition-colors active:scale-[0.98] sm:px-3 sm:py-2.5",
                          active
                            ? "border-rose-500/80 bg-rose-500/12 text-white"
                            : "border-white/10 bg-[#111419] text-zinc-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25",
                        )}
                      >
                        <p className="truncate text-xs font-bold">{d.label}</p>
                        <p className="truncate font-mono text-[9.5px] text-zinc-400 sm:text-[10px]">{d.tag}</p>
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : null}

            <section className="space-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                Bout Format
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 1, label: "1 Round", sub: "Quick Knockout" },
                    { id: 2, label: "Best of 3", sub: "Title Match" },
                  ] as const
                ).map((r) => {
                  const active = roundsToWin === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectRounds(r.id)}
                      className={cn(
                        "rounded-xl border px-3.5 py-2.5 text-left transition-colors active:scale-[0.98]",
                        active
                          ? "border-rose-500/80 bg-rose-500/12 text-white"
                          : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25",
                      )}
                    >
                      <p className="text-xs font-bold">{r.label}</p>
                      <p className="font-mono text-[10px] text-zinc-400">{r.sub}</p>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Pinned Bottom Launch Bar */}
      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#0B0F18] px-4 py-2.5 sm:px-5 [@media(max-height:520px)]:py-1.5">
        <div className="min-w-0 truncate font-mono text-xs text-zinc-300">
          <span className="font-semibold text-white">{mode === "bot" ? `vs ${opp.label} Bot` : "1v1 Online"}</span>
          <span className="mx-2 text-zinc-600">/</span>
          <span className="text-rose-400">{roundsToWin === 1 ? "Single Round" : "Best of 3"}</span>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-rose-600 px-5 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-rose-500 active:scale-[0.98]"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          {mode === "bot" ? "Enter Ring" : "Open Lobby"}
        </button>
      </footer>
      </div>
    </div>
  );
}
