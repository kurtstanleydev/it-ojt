"use client";

import { Camera, Gauge, GraduationCap, Play, Sparkles, Trophy, Users, X } from "lucide-react";
import { useEffect } from "react";
import { BasketballStyleIcon } from "@/components/world/world-basketball-style-bar";
import { ROLE_ORDER, ROLE_SPECS } from "@/lib/world/basketball/fullcourt-roles";
import type { FullCourtCamView, FullCourtFormat, FullCourtPosition } from "@/lib/world/basketball/fullcourt-types";
import { KUROKO_STYLE_ORDER, KUROKO_STYLES } from "@/lib/world/basketball/kuroko-styles";
import type { KurokoStyleId } from "@/lib/world/basketball/kuroko-types";
import type { WorldUiFxProfile } from "@/lib/world/graphics-profile";
import { cn } from "@/lib/utils";

export type BasketballLaunchChoice = "fullcourt" | "online" | "kuroko";

const HOOPS_FORMATS: ReadonlyArray<{ id: FullCourtFormat; label: string; target: string; desc: string }> = [
  { id: "5v5", label: "5v5 NBA", target: "To 21", desc: "Full 5-out roster · Icon Pass · Pick & Roll" },
  { id: "3v3", label: "3v3", target: "To 21", desc: "Fast half/full streetball squad" },
  { id: "2v2", label: "2v2", target: "To 15", desc: "Pick-and-roll duo battle" },
  { id: "1v1", label: "1v1", target: "To 15", desc: "Pure isolation full-court duel" },
];

const FORMATION_5V5: ReadonlyArray<{ x: number; y: number; pos: string }> = [
  { x: 118, y: 90, pos: "PG" },
  { x: 96, y: 42, pos: "SG" },
  { x: 96, y: 138, pos: "SF" },
  { x: 56, y: 28, pos: "PF" },
  { x: 64, y: 112, pos: "C" },
];

export function BasketballPreMatchSetup({
  choice,
  format,
  kurokoStyle,
  playerRole = "PG",
  camView = "2k",
  meterOff = false,
  uiFx,
  onSelectChoice,
  onSelectFormat,
  onSelectKurokoStyle,
  onSelectRole,
  onSelectCamView,
  onToggleMeterOff,
  onOpenTutorial,
  onStart,
  onExit,
}: {
  choice: BasketballLaunchChoice;
  format: FullCourtFormat;
  kurokoStyle: KurokoStyleId;
  playerRole?: FullCourtPosition;
  camView?: FullCourtCamView;
  meterOff?: boolean;
  uiFx: WorldUiFxProfile;
  onSelectChoice: (next: BasketballLaunchChoice) => void;
  onSelectFormat: (next: FullCourtFormat) => void;
  onSelectKurokoStyle: (next: KurokoStyleId) => void;
  onSelectRole?: (next: FullCourtPosition) => void;
  onSelectCamView?: (next: FullCourtCamView) => void;
  onToggleMeterOff?: () => void;
  onOpenTutorial?: () => void;
  onStart: () => void;
  onExit: () => void;
}) {
  const activeStyle = KUROKO_STYLES[kurokoStyle];
  const teamCount = choice === "kuroko" ? 1 : format === "5v5" ? 5 : format === "3v3" ? 3 : format === "2v2" ? 2 : 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onExit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  const markers = teamCount === 5
    ? FORMATION_5V5
    : Array.from({ length: teamCount }, (_, i) => ({
        x: i === 0 ? 116 : 86,
        y: teamCount === 1 ? 90 : teamCount === 2 ? (i === 0 ? 62 : 118) : 44 + i * 46,
        pos: i === 0 ? "PG" : i === 1 ? "SG" : "C",
      }));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pro Basketball Arena Menu"
      onClick={onExit}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#070B14]/72 p-2.5 pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.6rem,env(safe-area-inset-bottom))] pl-[max(0.6rem,env(safe-area-inset-left))] pr-[max(0.6rem,env(safe-area-inset-right))] sm:p-5 [@media(max-height:520px)]:p-1.5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#0B0F18]/96 text-zinc-100 shadow-2xl [@media(max-height:520px)]:max-h-[96dvh]"
      >
        {/* Compact NBA 2K Header */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 sm:px-5 [@media(max-height:520px)]:py-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Trophy className="h-4 w-4 shrink-0 text-orange-400" aria-hidden="true" />
            <span className="truncate font-mono text-xs font-extrabold tracking-[0.14em] uppercase text-white sm:text-[13px]">
              OJT Pro Arena
            </span>
            <span className="hidden rounded bg-orange-500/18 px-1.5 py-0.5 font-mono text-[10px] font-bold text-orange-300 sm:inline">
              {choice === "kuroko" ? "1V1 ZONE" : `${format.toUpperCase()} PLAY NOW`}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {onOpenTutorial ? (
              <button
                type="button"
                onClick={onOpenTutorial}
                className="inline-flex h-8 touch-manipulation items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 font-mono text-[11px] font-semibold text-zinc-200 transition-colors active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10"
              >
                <GraduationCap className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
                <span>Practice</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={onExit}
              aria-label="Close Basketball Menu"
              className="inline-flex h-8 w-8 touch-manipulation items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-zinc-300 transition-colors active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Streamlined 2-Column Body */}
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 sm:px-5 sm:py-4 [@media(max-height:520px)]:py-2">
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12 md:gap-4 [@media(max-height:520px)]:grid-cols-12 [@media(max-height:520px)]:gap-3">
            {/* Left: Mode Tabs + Live Tactical Court + Quick 2K Settings */}
            <div className="min-w-0 space-y-2.5 md:col-span-6 [@media(max-height:520px)]:col-span-6">
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "fullcourt", label: "Play Now", sub: "5v5 / 3v3 AI", icon: Trophy },
                    { id: "online", label: "Online", sub: "Squad PvP", icon: Users },
                    { id: "kuroko", label: "1v1 Zone", sub: "Signatures", icon: Sparkles },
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
                        "flex min-w-0 touch-manipulation flex-col items-start rounded-xl border p-2 text-left transition-colors active:scale-[0.98] sm:p-2.5",
                        active
                          ? "border-orange-500/80 bg-orange-500/14 text-white"
                          : "border-white/10 bg-white/[0.03] text-zinc-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25",
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
                      <span className="mt-1 w-full truncate text-xs font-bold">{label}</span>
                      <span className="w-full truncate font-mono text-[9.5px] text-zinc-400">{sub}</span>
                    </button>
                  );
                })}
              </div>

              {/* Compact SVG Tactical Court with 5-Out Formation */}
              <div className="rounded-xl border border-white/10 bg-[#111622] p-2.5">
                <div className="flex h-28 items-center justify-center rounded-lg border border-orange-500/20 bg-[#1B140E] p-1.5 sm:h-36 [@media(max-height:520px)]:h-20">
                  <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
                    <rect x="12" y="12" width="296" height="156" rx="4" fill="#2A1D12" stroke="#F97316" strokeOpacity="0.45" strokeWidth="2" />
                    <line x1="160" y1="12" x2="160" y2="168" stroke="#F97316" strokeOpacity="0.35" strokeWidth="1.5" />
                    <circle cx="160" cy="90" r="22" fill="none" stroke="#F97316" strokeOpacity="0.35" strokeWidth="1.5" />
                    <rect x="12" y="56" width="56" height="68" fill="#F97316" fillOpacity="0.14" stroke="#F97316" strokeOpacity="0.5" strokeWidth="1.5" />
                    <rect x="252" y="56" width="56" height="68" fill="#38BDF8" fillOpacity="0.14" stroke="#F97316" strokeOpacity="0.5" strokeWidth="1.5" />
                    <path d="M 12 28 Q 108 90 12 152" fill="none" stroke="#F97316" strokeOpacity="0.4" strokeWidth="1.5" />
                    <path d="M 308 28 Q 212 90 308 152" fill="none" stroke="#F97316" strokeOpacity="0.4" strokeWidth="1.5" />
                    <circle cx="24" cy="90" r="4.5" fill="none" stroke="#FB923C" strokeWidth="2" />
                    <circle cx="296" cy="90" r="4.5" fill="none" stroke="#FB923C" strokeWidth="2" />
                    {markers.map((m, i) => (
                      <g key={i}>
                        <circle cx={m.x} cy={m.y} r="8" fill="#38BDF8" />
                        <text x={m.x} y={m.y + 2.8} textAnchor="middle" fill="#090D16" fontSize="7" fontWeight="900" fontFamily="monospace">{m.pos}</text>
                        <circle cx={320 - m.x} cy={m.y} r="8" fill="#EF4444" />
                        <text x={320 - m.x} y={m.y + 2.8} textAnchor="middle" fill="#FFFFFF" fontSize="7" fontWeight="900" fontFamily="monospace">{m.pos}</text>
                      </g>
                    ))}
                  </svg>
                </div>

                {/* NBA 2K Quick Settings Strip: Camera + Shot Meter */}
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {onSelectCamView ? (
                    <button
                      type="button"
                      onClick={() => onSelectCamView(camView === "2k" ? "broadcast" : "2k")}
                      className="flex h-8 items-center justify-between rounded-lg border border-white/10 bg-white/[0.04] px-2.5 font-mono text-[10px] font-semibold text-zinc-200 transition-colors active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10"
                    >
                      <span className="flex items-center gap-1.5 text-zinc-400">
                        <Camera className="h-3 w-3 text-sky-400" aria-hidden="true" /> Cam
                      </span>
                      <span className="font-bold text-white">{camView === "2k" ? "2K Behind" : "TV Broadcast"}</span>
                    </button>
                  ) : null}
                  {onToggleMeterOff ? (
                    <button
                      type="button"
                      onClick={onToggleMeterOff}
                      className={cn(
                        "flex h-8 items-center justify-between rounded-lg border px-2.5 font-mono text-[10px] font-semibold transition-colors active:scale-95",
                        meterOff
                          ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                          : "border-white/10 bg-white/[0.04] text-zinc-200 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10",
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-zinc-400">
                        <Gauge className="h-3 w-3 text-emerald-400" aria-hidden="true" /> Meter
                      </span>
                      <span className="font-bold">{meterOff ? "Off (+5%)" : "On (Random)"}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Right: Format Grid (5v5/3v3/2v2/1v1) OR 1v1 Archetype Grid */}
            <div className="min-w-0 space-y-2 md:col-span-6 [@media(max-height:520px)]:col-span-6">
              {choice !== "kuroko" ? (
                <>
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                      Match Format
                    </p>
                    <span className="font-mono text-[10px] text-sky-300">
                      1–4 Icon Pass · R Screen
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:grid-cols-1">
                    {HOOPS_FORMATS.map((f) => {
                      const active = format === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onSelectFormat(f.id)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors active:scale-[0.99]",
                            active
                              ? "border-orange-500/80 bg-orange-500/14 text-white"
                              : "border-white/10 bg-white/[0.03] text-zinc-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25",
                          )}
                        >
                          <div className="min-w-0 pr-2">
                            <p className="text-xs font-bold sm:text-sm">{f.label}</p>
                            <p className="truncate text-[11px] text-zinc-400">{f.desc}</p>
                          </div>
                          <span className="shrink-0 rounded-md border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[10px] font-bold text-orange-300">
                            {f.target}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {onSelectRole ? (
                    <div className="pt-1">
                      <div className="mb-1.5 flex items-center justify-between">
                        <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                          Your Role
                        </p>
                        <span className="font-mono text-[10px] text-orange-300">
                          {ROLE_SPECS[playerRole].title}
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        {ROLE_ORDER.map((pos) => {
                          const active = playerRole === pos;
                          return (
                            <button
                              key={pos}
                              type="button"
                              aria-pressed={active}
                              onClick={() => onSelectRole(pos)}
                              title={ROLE_SPECS[pos].shortDesc}
                              className={cn(
                                "flex h-8 flex-col items-center justify-center rounded-lg border font-mono text-[11px] font-extrabold transition-colors active:scale-95",
                                active
                                  ? "border-sky-400/80 bg-sky-500/20 text-white"
                                  : "border-white/10 bg-white/[0.03] text-zinc-400 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white",
                              )}
                            >
                              {pos}
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-1 truncate font-mono text-[10px] text-zinc-400">
                        {ROLE_SPECS[playerRole].shortDesc}
                      </p>
                    </div>
                  ) : null}
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                      1v1 Archetype
                    </p>
                    <span className="font-mono text-[10.5px] font-semibold" style={{ color: activeStyle.accentHex }}>
                      {activeStyle.signatureName}
                    </span>
                  </div>
                  <div role="group" aria-label="Kuroko 1v1 archetype" className="grid grid-cols-2 gap-1.5">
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
                            "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-colors active:scale-[0.98]",
                            active
                              ? "border-orange-500/80 bg-orange-500/14 text-white"
                              : "border-white/10 bg-white/[0.03] text-zinc-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25",
                          )}
                        >
                          <BasketballStyleIcon id={id} className="h-4 w-4 shrink-0" style={{ color: spec.accentHex }} />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold">{spec.shortName}</p>
                            <p className="truncate font-mono text-[9.5px] text-zinc-400">{spec.signatureName}</p>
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

        {/* Pinned Tip-Off Footer */}
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#080B12] px-4 py-2.5 sm:px-5 [@media(max-height:520px)]:py-1.5">
          <div className="min-w-0 truncate font-mono text-[11px] text-zinc-300">
            <span className="font-bold text-white">
              {choice === "kuroko" ? activeStyle.shortName : `${format.toUpperCase()} ${choice === "online" ? "Online" : "Full-Court"}`}
            </span>
            <span className="mx-1.5 text-zinc-600">·</span>
            <span className="text-sky-300">{camView === "2k" ? "2K Cam" : "TV Cam"}</span>
            <span className="mx-1.5 text-zinc-600">·</span>
            <span className={meterOff ? "text-emerald-300" : "text-zinc-400"}>
              {meterOff ? "No Meter +5%" : "Random Green"}
            </span>
          </div>
          <button
            type="button"
            onClick={onStart}
            className="inline-flex h-9 shrink-0 touch-manipulation items-center gap-2 rounded-xl bg-orange-500 px-5 font-mono text-xs font-black tracking-wider text-white uppercase shadow-lg shadow-orange-500/20 transition-colors active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-orange-400"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Tip Off</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
