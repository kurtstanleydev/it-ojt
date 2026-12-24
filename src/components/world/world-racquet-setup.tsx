"use client";

import { Camera, Play, Snowflake, Sparkles, Trophy, Users, Wind, X, Zap } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import {
  BADMINTON_SPIRITS,
  type BadmintonDoublesRole,
  type BadmintonFormat,
  type BadmintonSpiritId,
  type RacquetCameraMode,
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
  setupFormat?: BadmintonFormat;
  setupDoublesRole?: BadmintonDoublesRole;
  setupSkillsEnabled?: boolean;
  setupCamera?: RacquetCameraMode;
  pendingHostName: string | null;
  onChangeMode: (mode: RacquetMatchMode) => void;
  onChangeDiff: (diff: RacquetDifficulty) => void;
  onChangeSpirit: (spirit: BadmintonSpiritId) => void;
  onChangeFormat?: (fmt: BadmintonFormat) => void;
  onChangeDoublesRole?: (role: BadmintonDoublesRole) => void;
  onToggleSkills?: () => void;
  onCycleCamera?: () => void;
  onJoinPvp: () => void;
  onStart: () => void;
  onExit: () => void;
}

const SPIRIT_META: Record<BadmintonSpiritId, { label: string; icon: ReactNode }> = {
  curve: { label: "Curve", icon: <Wind className="h-3.5 w-3.5" aria-hidden="true" /> },
  frost: { label: "Frost", icon: <Snowflake className="h-3.5 w-3.5" aria-hidden="true" /> },
  slam: { label: "Slam", icon: <Zap className="h-3.5 w-3.5" aria-hidden="true" /> },
};

const CAM_NAMES: Record<RacquetCameraMode, string> = {
  dynamic: "Dynamic",
  broadcast: "Broadcast",
  "court-low": "Court-Low",
};

export function WorldRacquetSetup({
  sport,
  title,
  uiFx,
  setupMode,
  setupDiff,
  setupSpirit,
  setupFormat = "1v1",
  setupDoublesRole = "auto",
  setupSkillsEnabled = false,
  setupCamera = "dynamic",
  pendingHostName,
  onChangeMode,
  onChangeDiff,
  onChangeSpirit,
  onChangeFormat,
  onChangeDoublesRole,
  onToggleSkills,
  onCycleCamera,
  onJoinPvp,
  onStart,
  onExit,
}: WorldRacquetSetupProps) {
  const isBadminton = sport === "badminton";
  const isDoubles = isBadminton && setupMode !== "pvp" && setupFormat === "2v2";
  const activeSpirit = BADMINTON_SPIRITS.find((s) => s.id === setupSpirit) ?? BADMINTON_SPIRITS[0]!;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onExit(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  const accentBorder = isBadminton ? "border-teal-400/80 bg-teal-500/14" : "border-emerald-500/80 bg-emerald-500/12";
  const accentText = isBadminton ? "text-teal-300" : "text-emerald-400";
  const ctaClass = isBadminton
    ? "bg-teal-400 text-slate-950 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-teal-300"
    : "bg-emerald-500 text-zinc-950 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-emerald-400";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} Lobby`}
      onClick={onExit}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#070B14]/72 p-2.5 pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.6rem,env(safe-area-inset-bottom))] pl-[max(0.6rem,env(safe-area-inset-left))] pr-[max(0.6rem,env(safe-area-inset-right))] sm:p-5 [@media(max-height:520px)]:p-1.5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#0B0F18]/96 text-zinc-100 shadow-2xl [@media(max-height:520px)]:max-h-[96dvh]"
      >
        {/* Compact Tournament Header */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 sm:px-5 [@media(max-height:520px)]:py-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Trophy className={cn("h-4 w-4 shrink-0", accentText)} aria-hidden="true" />
            <span className="truncate font-mono text-xs font-extrabold tracking-[0.14em] uppercase text-white sm:text-[13px]">
              {isBadminton ? "OJT BWF Pro Arena" : title}
            </span>
            <span className={cn("hidden rounded px-1.5 py-0.5 font-mono text-[10px] font-bold sm:inline", isBadminton ? "bg-teal-500/20 text-teal-300" : "bg-emerald-500/20 text-emerald-300")}>
              {isBadminton ? (isDoubles ? "2V2 DOUBLES" : "1V1 SINGLES") : "KITCHEN COURT"}
            </span>
          </div>

          <button
            type="button"
            onClick={onExit}
            aria-label={`Close ${title} Lobby`}
            className="inline-flex h-8 w-8 shrink-0 touch-manipulation items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-zinc-300 transition-colors active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {/* Streamlined 2-Column Body */}
        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 sm:px-5 sm:py-4 [@media(max-height:520px)]:py-2">
          {pendingHostName ? (
            <div className={cn("mb-3 flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2", isBadminton ? "border-teal-400/45 bg-teal-500/12" : "border-emerald-500/45 bg-emerald-500/12")}>
              <span className="min-w-0 truncate text-xs font-semibold text-white">{pendingHostName} opened a 1v1 court</span>
              <button type="button" onClick={onJoinPvp} className={cn("inline-flex h-7 shrink-0 touch-manipulation items-center rounded-lg px-3 font-mono text-[11px] font-bold uppercase active:scale-95", ctaClass)}>
                Join 1v1
              </button>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12 md:gap-4 [@media(max-height:520px)]:grid-cols-12 [@media(max-height:520px)]:gap-3">
            {/* Left: Mode Cards + Court Blueprint + Quick Settings */}
            <div className="min-w-0 space-y-2.5 md:col-span-6 [@media(max-height:520px)]:col-span-6">
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "bot", label: "Play Now", sub: "vs Pro AI", icon: Trophy },
                    { id: "pvp", label: "Online", sub: "1v1 PvP", icon: Users },
                    { id: "practice", label: "Practice", sub: "Free Rally", icon: Sparkles },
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
                        "flex min-w-0 touch-manipulation flex-col items-start rounded-xl border p-2 text-left transition-colors active:scale-[0.98] sm:p-2.5",
                        active ? cn(accentBorder, "text-white") : "border-white/10 bg-white/[0.03] text-zinc-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25",
                      )}
                    >
                      <Icon className={cn("h-3.5 w-3.5", accentText)} aria-hidden="true" />
                      <span className="mt-1 w-full truncate text-xs font-bold">{label}</span>
                      <span className="w-full truncate font-mono text-[9.5px] text-zinc-400">{sub}</span>
                    </button>
                  );
                })}
              </div>

              {/* Compact Regulation Court Blueprint (Shows 2v2 Doubles Formation!) */}
              <div className="rounded-xl border border-white/10 bg-[#111622] p-2.5">
                <div className={cn("flex h-28 items-center justify-center rounded-lg border p-1.5 sm:h-36 [@media(max-height:520px)]:h-20", isBadminton ? "border-teal-500/25 bg-[#0C1D24]" : "border-emerald-500/20 bg-[#0D211B]")}>
                  <svg viewBox="0 0 320 180" className="h-full w-full" aria-hidden="true">
                    <rect x="20" y="16" width="280" height="148" rx="4" fill={isBadminton ? "#0F766E" : "#115E48"} stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="2" />
                    {isBadminton ? (
                      <>
                        <line x1="20" y1="30" x2="300" y2="30" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
                        <line x1="20" y1="150" x2="300" y2="150" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
                        <line x1="120" y1="16" x2="120" y2="164" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.5" />
                        <line x1="200" y1="16" x2="200" y2="164" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.5" />
                        <line x1="20" y1="90" x2="120" y2="90" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
                        <line x1="200" y1="90" x2="300" y2="90" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
                      </>
                    ) : (
                      <>
                        <rect x="118" y="16" width="84" height="148" fill="#10B981" fillOpacity="0.22" />
                        <line x1="118" y1="16" x2="118" y2="164" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.8" />
                        <line x1="202" y1="16" x2="202" y2="164" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.8" />
                      </>
                    )}
                    <line x1="160" y1="12" x2="160" y2="168" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="4 3" />
                    {isDoubles ? (
                      <>
                        <circle cx="82" cy="60" r="8" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.8" />
                        <circle cx="106" cy="120" r="8" fill="#0EA5E9" stroke="#FFFFFF" strokeWidth="1.8" />
                        <circle cx="238" cy="60" r="8" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="1.8" />
                        <circle cx="214" cy="120" r="8" fill="#E11D48" stroke="#FFFFFF" strokeWidth="1.8" />
                      </>
                    ) : (
                      <>
                        <circle cx="84" cy="94" r="8.5" fill={isBadminton ? "#38BDF8" : "#34D399"} stroke="#FFFFFF" strokeWidth="2" />
                        <circle cx="236" cy="86" r="8.5" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="2" />
                      </>
                    )}
                    <path d="M 94 90 Q 160 44 226 84" fill="none" stroke="#FACC15" strokeWidth="2" strokeDasharray="4 4" />
                    <circle cx="160" cy="60" r="4.5" fill="#FACC15" />
                  </svg>
                </div>

                {/* Quick Camera + Optional Signature Skills Toggle */}
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {onCycleCamera ? (
                    <button
                      type="button"
                      onClick={onCycleCamera}
                      className="flex h-8 items-center justify-between rounded-lg border border-white/10 bg-white/[0.04] px-2.5 font-mono text-[10px] font-semibold text-zinc-200 transition-colors active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10"
                    >
                      <span className="flex items-center gap-1.5 text-zinc-400">
                        <Camera className="h-3 w-3 text-teal-300" aria-hidden="true" /> Cam
                      </span>
                      <span className="font-bold text-white">{CAM_NAMES[setupCamera]}</span>
                    </button>
                  ) : null}
                  {isBadminton && onToggleSkills ? (
                    <button
                      type="button"
                      onClick={onToggleSkills}
                      className={cn(
                        "flex h-8 items-center justify-between rounded-lg border px-2.5 font-mono text-[10px] font-semibold transition-colors active:scale-95",
                        setupSkillsEnabled
                          ? "border-amber-400/55 bg-amber-500/15 text-amber-200"
                          : "border-teal-400/40 bg-teal-500/12 text-teal-200",
                      )}
                    >
                      <span className="text-zinc-300">Skills</span>
                      <span className="font-bold">{setupSkillsEnabled ? "On (Spirits)" : "Off (Pure BWF)"}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Right: Format (1v1/2v2), Doubles Role, Difficulty & Optional Spirits */}
            <div className="min-w-0 space-y-2.5 md:col-span-6 [@media(max-height:520px)]:col-span-6">
              {isBadminton && setupMode !== "pvp" && onChangeFormat ? (
                <div>
                  <p className="mb-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                    Match Format
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: "1v1", label: "1v1 Singles", desc: "Pure tactical duel" },
                        { id: "2v2", label: "2v2 Doubles", desc: "BWF Front/Back rotation" },
                      ] as const
                    ).map((f) => {
                      const active = setupFormat === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onChangeFormat(f.id)}
                          className={cn(
                            "rounded-xl border px-3 py-2 text-left transition-colors active:scale-[0.98]",
                            active ? cn(accentBorder, "text-white") : "border-white/10 bg-white/[0.03] text-zinc-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25",
                          )}
                        >
                          <p className="text-xs font-bold">{f.label}</p>
                          <p className="truncate text-[10.5px] text-zinc-400">{f.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {isDoubles && onChangeDoublesRole ? (
                <div>
                  <p className="mb-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                    Doubles Rotation Role
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "auto", label: "Auto BWF" },
                        { id: "front", label: "Front Net" },
                        { id: "back", label: "Back Smash" },
                      ] as const
                    ).map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        aria-pressed={setupDoublesRole === r.id}
                        onClick={() => onChangeDoublesRole(r.id)}
                        className={cn(
                          "h-8 rounded-lg border font-mono text-[10.5px] font-bold transition-colors active:scale-95",
                          setupDoublesRole === r.id ? cn(accentBorder, "text-white") : "border-white/10 bg-white/[0.03] text-zinc-400 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25",
                        )}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {setupMode === "bot" ? (
                <div>
                  <p className="mb-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                    AI Difficulty
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(["casual", "pro"] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={setupDiff === d}
                        onClick={() => onChangeDiff(d)}
                        className={cn(
                          "h-9 rounded-xl border font-mono text-xs font-bold uppercase transition-colors active:scale-95",
                          setupDiff === d ? cn(accentBorder, "text-white") : "border-white/10 bg-white/[0.03] text-zinc-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25",
                        )}
                      >
                        {d === "casual" ? "Casual" : "BWF Pro"}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {isBadminton && setupSkillsEnabled ? (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Signature Spirit</p>
                    <span className="font-mono text-[10px] font-semibold" style={{ color: activeSpirit.colorHex }}>{activeSpirit.desc}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {BADMINTON_SPIRITS.map((sp) => {
                      const active = setupSpirit === sp.id;
                      const m = SPIRIT_META[sp.id];
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onChangeSpirit(sp.id)}
                          className={cn(
                            "flex items-center justify-center gap-1.5 rounded-xl border py-2 font-mono text-xs font-bold transition-colors active:scale-95",
                            active ? "border-amber-400/70 bg-amber-500/15 text-white" : "border-white/10 bg-white/[0.03] text-zinc-300",
                          )}
                        >
                          <span style={{ color: sp.colorHex }}>{m.icon}</span>
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : isBadminton ? (
                <div className="rounded-xl border border-teal-500/20 bg-teal-500/8 px-3 py-2 text-[11px] text-teal-100/90">
                  <span className="font-mono font-bold text-teal-300">PURE BWF MODE:</span> Authentic shuttlecock air drag, net-cord tumbles, jump smashes & footwork hit quality. Toggle <span className="font-mono font-semibold">Skills</span> above to add Spirits & Awakening.
                </div>
              ) : null}
            </div>
          </div>
        </main>

        {/* Pinned Launch Footer */}
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#080B12] px-4 py-2.5 sm:px-5 [@media(max-height:520px)]:py-1.5">
          <div className="min-w-0 truncate font-mono text-[11px] text-zinc-300">
            <span className="font-bold text-white">{isBadminton ? (isDoubles ? "2v2 Doubles" : "1v1 Singles") : title}</span>
            <span className="mx-1.5 text-zinc-600">·</span>
            <span className={accentText}>{setupMode === "bot" ? (setupDiff === "pro" ? "BWF Pro AI" : "Casual AI") : setupMode.toUpperCase()}</span>
            {isBadminton ? (
              <>
                <span className="mx-1.5 text-zinc-600">·</span>
                <span className="text-zinc-400">{setupSkillsEnabled ? "Skills On" : "Pure BWF"}</span>
              </>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onStart}
            className={cn("inline-flex h-9 shrink-0 touch-manipulation items-center gap-2 rounded-xl px-5 font-mono text-xs font-black tracking-wider uppercase shadow-lg transition-colors active:scale-[0.97]", ctaClass)}
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Serve</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
