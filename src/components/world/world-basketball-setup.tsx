"use client";

import { GraduationCap, Play, Sparkles, Trophy, Users, X } from "lucide-react";
import { useEffect } from "react";
import { BasketballStyleIcon } from "@/components/world/world-basketball-style-bar";
import type { FullCourtFormat } from "@/lib/world/basketball/fullcourt-types";
import { KUROKO_STYLE_ORDER, KUROKO_STYLES } from "@/lib/world/basketball/kuroko-styles";
import type { KurokoStyleId } from "@/lib/world/basketball/kuroko-types";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

export type BasketballLaunchChoice = "fullcourt" | "online" | "kuroko";

const HOOPS_FORMATS: ReadonlyArray<{ id: FullCourtFormat; label: string; target: string; desc: string }> = [
  { id: "1v1", label: "1v1", target: "To 11", desc: "Pure isolation duel." },
  { id: "2v2", label: "2v2", target: "To 11", desc: "Pick-and-roll half/full." },
  { id: "3v3", label: "3v3", target: "To 15", desc: "Full squad streetball." },
];

export function BasketballPreMatchSetup({
  choice,
  format,
  kurokoStyle,
  uiFx,
  onSelectChoice,
  onSelectFormat,
  onSelectKurokoStyle,
  onOpenTutorial,
  onStart,
  onExit,
}: {
  choice: BasketballLaunchChoice;
  format: FullCourtFormat;
  kurokoStyle: KurokoStyleId;
  uiFx: WorldUiFxProfile;
  onSelectChoice: (next: BasketballLaunchChoice) => void;
  onSelectFormat: (next: FullCourtFormat) => void;
  onSelectKurokoStyle: (next: KurokoStyleId) => void;
  onOpenTutorial?: () => void;
  onStart: () => void;
  onExit: () => void;
}) {
  const activeStyle = KUROKO_STYLES[kurokoStyle];
  const teamCount = choice === "kuroko" ? 1 : format === "3v3" ? 3 : format === "2v2" ? 2 : 1;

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
      aria-label="Basketball Arena Lobby"
      className={cn(
        "pointer-events-auto fixed inset-0 z-50 flex flex-col bg-[#0B0D10]/96 text-zinc-100",
        uiFx.backdropBlur && "backdrop-blur-md",
      )}
    >
      {/* Top Hardwood Command Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0B0D10] px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6 [@media(max-height:520px)]:py-1.5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Trophy className="h-4 w-4 shrink-0 text-orange-500" aria-hidden="true" />
            <span className="truncate font-mono text-xs font-bold tracking-[0.14em] uppercase text-white sm:text-[13px]">
              Hardwood Court
            </span>
          </div>
          <span className="hidden h-4 w-px bg-white/15 sm:block" />
          <span className="hidden font-mono text-[11px] uppercase tracking-wider text-zinc-400 sm:inline">
            {choice === "kuroko" ? "Kuroko 1v1 Zone Duel" : `${format} Streetball Arena`}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onOpenTutorial ? (
            <button
              type="button"
              onClick={onOpenTutorial}
              className="inline-flex h-9 touch-manipulation items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 text-xs font-medium text-zinc-200 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 active:scale-95 [@media(max-height:520px)]:h-8"
            >
              <GraduationCap className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
              <span>Practice</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={onExit}
            aria-label="Close Basketball Lobby"
            className="inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-zinc-300 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white active:scale-95 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main 2-Column Split */}
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3.5 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6 sm:py-5 [@media(max-height:520px)]:py-2">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5 [@media(max-height:520px)]:grid-cols-12 [@media(max-height:520px)]:gap-3">
          {/* Left: Overhead SVG Hardwood Court Diagram + Mode Cards */}
          <div className="min-w-0 space-y-3 sm:space-y-4 lg:col-span-7 [@media(max-height:520px)]:col-span-6 [@media(max-height:520px)]:space-y-2">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
              Court Tactical View
            </p>

            <div className="rounded-xl border border-white/12 bg-[#111419] p-3 sm:p-4 [@media(max-height:520px)]:p-2.5">
              <div className="flex h-32 items-center justify-center rounded-lg border border-orange-500/20 bg-[#1B140E] p-2.5 sm:h-52 sm:p-3 [@media(max-height:520px)]:h-24">
                <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
                  {/* Court boundary */}
                  <rect x="12" y="12" width="296" height="156" rx="4" fill="#2A1D12" stroke="#F97316" strokeOpacity="0.45" strokeWidth="2" />
                  {/* Midcourt line & circle */}
                  <line x1="160" y1="12" x2="160" y2="168" stroke="#F97316" strokeOpacity="0.35" strokeWidth="1.5" />
                  <circle cx="160" cy="90" r="24" fill="none" stroke="#F97316" strokeOpacity="0.35" strokeWidth="1.5" />
                  {/* Left & Right Keys + 3-Point Arcs */}
                  <rect x="12" y="56" width="58" height="68" fill="#F97316" fillOpacity="0.12" stroke="#F97316" strokeOpacity="0.5" strokeWidth="1.5" />
                  <rect x="250" y="56" width="58" height="68" fill="#38BDF8" fillOpacity="0.12" stroke="#F97316" strokeOpacity="0.5" strokeWidth="1.5" />
                  <path d="M 12 28 Q 108 90 12 152" fill="none" stroke="#F97316" strokeOpacity="0.4" strokeWidth="1.5" />
                  <path d="M 308 28 Q 212 90 308 152" fill="none" stroke="#F97316" strokeOpacity="0.4" strokeWidth="1.5" />
                  {/* Rims */}
                  <circle cx="24" cy="90" r="4.5" fill="none" stroke="#FB923C" strokeWidth="2" />
                  <circle cx="296" cy="90" r="4.5" fill="none" stroke="#FB923C" strokeWidth="2" />
                  {/* Live Formation Markers */}
                  {Array.from({ length: teamCount }, (_, i) => {
                    const yOff = teamCount === 1 ? 90 : teamCount === 2 ? (i === 0 ? 64 : 116) : 52 + i * 38;
                    const xOff = i === 0 ? 116 : 92;
                    return (
                      <g key={`blue-${i}`}>
                        <circle cx={xOff} cy={yOff} r="7.5" fill="#F97316" />
                        <circle cx={320 - xOff} cy={yOff} r="7.5" fill="#38BDF8" />
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-zinc-400">
                <span>
                  {choice === "kuroko"
                    ? "Half-Court 1v1 · Signature Zone Skills"
                    : "Full-Court Broadcast · Shot Clock & Dunks"}
                </span>
                <span className="font-mono text-[11px] text-orange-400">
                  {choice === "kuroko" ? "1v1 DUEL" : `${format} · TO ${format === "3v3" ? 15 : 11}`}
                </span>
              </div>
            </div>

            {/* 3 Mode Cards */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {(
                [
                  { id: "fullcourt", label: "Full-Court", sub: "vs AI Squad", icon: Trophy },
                  { id: "online", label: "Online", sub: "Co-op / PvP", icon: Users },
                  { id: "kuroko", label: "Kuroko 1v1", sub: "Zone Powers", icon: Sparkles },
                ] as const
              ).map(({ id, label, sub, icon: Icon }) => {
                const active = choice === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectChoice(id)}
                    className={cn(
                      "flex min-w-0 touch-manipulation flex-col items-start rounded-xl border p-2.5 text-left transition-colors active:scale-[0.98] sm:p-3",
                      active
                        ? "border-orange-500/80 bg-orange-500/12 text-white"
                        : "border-white/10 bg-[#111419] text-zinc-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25",
                    )}
                  >
                    <Icon className="h-4 w-4 text-orange-400" aria-hidden="true" />
                    <span className="mt-1.5 w-full truncate text-xs font-bold sm:mt-2">{label}</span>
                    <span className="mt-0.5 w-full truncate font-mono text-[9.5px] text-zinc-400 sm:text-[10px]">{sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Squad Format OR Kuroko Archetype Showcase */}
          <div className="min-w-0 space-y-3.5 sm:space-y-4 lg:col-span-5 lg:border-l lg:border-white/10 lg:pl-6 [@media(max-height:520px)]:col-span-6 [@media(max-height:520px)]:space-y-2.5 [@media(max-height:520px)]:border-l [@media(max-height:520px)]:border-white/10 [@media(max-height:520px)]:pl-3">
            {choice !== "kuroko" ? (
              <>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                  Team Size
                </p>
                <div className="space-y-2">
                  {HOOPS_FORMATS.map((f) => {
                    const active = format === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSelectFormat(f.id)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-colors active:scale-[0.99]",
                          active
                            ? "border-orange-500/80 bg-orange-500/12 text-white"
                            : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25",
                        )}
                      >
                        <div>
                          <p className="text-sm font-bold">{f.label}</p>
                          <p className="text-xs text-zinc-400">{f.desc}</p>
                        </div>
                        <span className="rounded-md border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[10.5px] text-orange-300">
                          {f.target}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {choice === "online" ? (
                  <p className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-zinc-400">
                    Open slots automatically backfill with smart AI teammates so matches tip off immediately.
                  </p>
                ) : null}
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                    Select Archetype
                  </p>
                  <span className="font-mono text-[11px] font-semibold" style={{ color: activeStyle.accentHex }}>
                    {activeStyle.title}
                  </span>
                </div>

                {/* Highlighted Archetype Card */}
                <div className="rounded-xl border border-white/12 bg-[#111419] p-3.5">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-black/40"
                      style={{ color: activeStyle.accentHex }}
                    >
                      <BasketballStyleIcon id={kurokoStyle} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white">{activeStyle.shortName}</p>
                      <p className="font-mono text-[11px]" style={{ color: activeStyle.accentHex }}>
                        Signature: {activeStyle.signatureName}
                      </p>
                    </div>
                  </div>
                </div>

                <div role="group" aria-label="Kuroko 1v1 archetype" className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {KUROKO_STYLE_ORDER.map((id) => {
                    const spec = KUROKO_STYLES[id];
                    const active = kurokoStyle === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSelectKurokoStyle(id)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors active:scale-[0.98]",
                          active
                            ? "border-orange-500/80 bg-orange-500/12 text-white"
                            : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25",
                        )}
                      >
                        <BasketballStyleIcon
                          id={id}
                          className="h-4 w-4 shrink-0"
                          style={{ color: spec.accentHex }}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold">{spec.shortName}</p>
                          <p className="truncate font-mono text-[10px] text-zinc-400">{spec.signatureName}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Pinned Bottom Launch Bar */}
      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#0B0D10] px-3 py-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6 [@media(max-height:520px)]:py-1.5">
        <div className="min-w-0 truncate font-mono text-xs text-zinc-300">
          {choice === "kuroko" ? (
            <>
              <span className="font-semibold text-white">{activeStyle.shortName}</span>
              <span className="mx-2 text-zinc-600">/</span>
              <span className="text-orange-400">{activeStyle.signatureName}</span>
            </>
          ) : (
            <>
              <span className="font-semibold text-white">{choice === "online" ? "Online Match" : "Full-Court"}</span>
              <span className="mx-2 text-zinc-600">/</span>
              <span className="text-orange-400">{format} · To {format === "3v3" ? 15 : 11}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onStart}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-orange-500 px-5 font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 transition-colors hover:bg-orange-400 active:scale-[0.98]"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          {choice === "fullcourt" ? "Tip-Off" : choice === "online" ? "Open Lobby" : "Start 1v1"}
        </button>
      </footer>
    </div>
  );
}
