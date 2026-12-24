"use client";

import { Flag, Gauge, Play, Shield, Timer, Trophy, X, Zap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { getWorldUiFxProfile } from "@/lib/world/graphics-profile";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import {
  getKartTrackSpec,
  KART_TRACK_CATALOG,
  KART_TRACK_IDS,
  type KartTrackId,
} from "@/lib/world/vehicles/kart-gp-tracks";
import { KART_ITEM_ROULETTE_CYCLE } from "@/lib/world/vehicles/kart-items";
import type {
  KartChassisId,
  KartRaceConfig,
  KartRaceDifficulty,
  KartRaceMode,
} from "@/lib/world/vehicles/kart-physics";
import {
  getKartChassisCategory,
  getKartChassisSpec,
  KART_CHASSIS_CATALOG,
  KART_CHASSIS_IDS,
  type KartChassisCategory,
} from "@/lib/world/vehicles/kart-roster";

interface WorldKartSetupProps {
  initialConfig: KartRaceConfig;
  graphicsQuality?: WorldGraphicsQuality;
  onStart: (config: KartRaceConfig) => void;
  onClose: () => void;
}

const DIFF_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: "Fast",
  2: "Balanced",
  3: "Technical",
  4: "Extreme",
};

const CLASS_SPECS: ReadonlyArray<{
  id: KartRaceDifficulty;
  label: string;
  sub: string;
  desc: string;
}> = [
  { id: "club", label: "Club", sub: "Standard", desc: "Lively 6-kart pack with clean lines and fair item pacing." },
  { id: "pro", label: "Pro GP", sub: "Competitive", desc: "Apex-hugging rivals chaining drift turbos, coins & items." },
  { id: "apex", label: "Apex", sub: "Master", desc: "Relentless championship AI drafting, dodging & attacking." },
];

const GARAGE_FILTERS: ReadonlyArray<{ id: "all" | KartChassisCategory; label: string }> = [
  { id: "all", label: "All" },
  { id: "speed", label: "Speed" },
  { id: "drift", label: "Drift" },
  { id: "offroad", label: "Off-Road" },
  { id: "heavy", label: "Heavy" },
];

export function WorldKartSetup({
  initialConfig,
  graphicsQuality = "balanced",
  onStart,
  onClose,
}: WorldKartSetupProps) {
  const uiFx = getWorldUiFxProfile(graphicsQuality);
  const [trackId, setTrackId] = useState<KartTrackId>(initialConfig.trackId ?? "ojt-international");
  const [kartId, setKartId] = useState<KartChassisId>(initialConfig.kartId ?? "apex-f1");
  const [mode, setMode] = useState<KartRaceMode>(initialConfig.mode ?? "gp");
  const [difficulty, setDifficulty] = useState<KartRaceDifficulty>(initialConfig.difficulty ?? "pro");
  const [garageFilter, setGarageFilter] = useState<"all" | KartChassisCategory>("all");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        onStart({ mode, difficulty, trackId, kartId });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [difficulty, kartId, mode, onClose, onStart, trackId]);

  const track = getKartTrackSpec(trackId);
  const kart = getKartChassisSpec(kartId);
  const statTotal = kart.stats.speed + kart.stats.accel + kart.stats.drift + kart.stats.offroad;

  const trackPaths = useMemo(() => {
    const map = {} as Record<KartTrackId, string>;
    for (const id of KART_TRACK_IDS) {
      const spec = KART_TRACK_CATALOG[id];
      map[id] = `${spec.splinePoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(" ")} Z`;
    }
    return map;
  }, []);

  const filteredCars = useMemo(() => {
    if (garageFilter === "all") return KART_CHASSIS_IDS;
    return KART_CHASSIS_IDS.filter((id) => getKartChassisCategory(KART_CHASSIS_CATALOG[id]) === garageFilter);
  }, [garageFilter]);

  const isGp = mode === "gp";
  const sf = track.startFinishPos;
  const activeClass = CLASS_SPECS.find((c) => c.id === difficulty) ?? CLASS_SPECS[1]!;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Karting Grand Prix Lobby"
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#070B14]/72 p-2.5 pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.6rem,env(safe-area-inset-bottom))] pl-[max(0.6rem,env(safe-area-inset-left))] pr-[max(0.6rem,env(safe-area-inset-right))] sm:p-5 [@media(max-height:520px)]:p-1.5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#0B0F18]/96 text-zinc-100 shadow-2xl [@media(max-height:520px)]:max-h-[96dvh]"
      >
      {/* Top Motorsport Command Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0B0F18] px-4 py-2.5 sm:px-5 [@media(max-height:520px)]:py-1.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Flag className="h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />
          <span className="truncate font-mono text-xs font-bold tracking-[0.14em] uppercase text-white sm:text-[13px]">
            Karting Grand Prix
          </span>
          <span className="hidden h-4 w-px bg-white/15 sm:block" />
          <span className="hidden font-mono text-[10.5px] uppercase tracking-wider text-zinc-400 sm:inline">
            {KART_TRACK_IDS.length} Circuits · {KART_CHASSIS_IDS.length} Balanced Cars · {KART_ITEM_ROULETTE_CYCLE.length} Items
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[10.5px] text-zinc-300 tabular-nums md:inline-flex">
            {(track.trackHalfWidth * 2).toFixed(1)}m Road · {track.lengthKmLabel}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Karting Lobby"
            className="inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-zinc-300 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10 [@media(hover:hover)_and_(pointer:fine)]:hover:text-white active:scale-95 [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:w-8"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Optimized 2-Column Paddock Split */}
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 sm:px-5 sm:py-4 [@media(max-height:520px)]:py-2">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 [@media(max-height:520px)]:grid-cols-12 [@media(max-height:520px)]:gap-3">
          {/* Left: Circuit Blueprint + 8-Track Grid */}
          <div className="min-w-0 space-y-3 lg:col-span-6 [@media(max-height:520px)]:col-span-6 [@media(max-height:520px)]:space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="shrink-0 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                Circuit Select ({KART_TRACK_IDS.length})
              </p>
              <span className="truncate font-mono text-[10px] text-zinc-400 tabular-nums sm:text-[10.5px]">
                {track.boostPads.length} Boosts · {track.jumpRamps.length} Ramps · {track.nonLinear.laserGates.length} Lasers
              </span>
            </div>

            {/* Circuit Blueprint Card */}
            <div className="rounded-xl border border-white/12 bg-[#111419] p-3 sm:p-3.5 [@media(max-height:520px)]:p-2.5">
              <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12 sm:gap-3.5">
                <div className="flex h-28 items-center justify-center rounded-lg border border-white/8 bg-[#090B0E] p-2 sm:col-span-5 sm:h-44 [@media(max-height:520px)]:h-24">
                  <svg viewBox={track.radarViewBox} className="h-full w-full" aria-hidden="true">
                    <path d={trackPaths[trackId]} fill="none" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="26" strokeLinejoin="round" />
                    <path d={trackPaths[trackId]} fill="none" stroke={track.accentHex} strokeWidth="7" strokeLinejoin="round" />
                    {track.boostPads.map((pad, idx) => (
                      <circle key={`pad-${idx}`} cx={pad.x} cy={pad.z} r="7" fill="#38BDF8" />
                    ))}
                    {track.jumpRamps.map((ramp, idx) => (
                      <circle key={`ramp-${idx}`} cx={ramp.x} cy={ramp.z} r="8.5" fill="#F97316" />
                    ))}
                    {track.nonLinear.slalomGates.map((sg) => (
                      <circle key={`sg-${sg.id}`} cx={sg.x} cy={sg.z} r="7.5" fill="#10B981" />
                    ))}
                    <line x1={sf.x - 18} y1={sf.z} x2={sf.x + 18} y2={sf.z} stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" />
                  </svg>
                </div>

                <div className="space-y-2.5 sm:col-span-7">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-950"
                      style={{ backgroundColor: track.accentHex }}
                    >
                      {DIFF_LABELS[track.difficultyStars]}
                    </span>
                    <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 tabular-nums">
                      {(track.trackHalfWidth * 2).toFixed(1)}m Wide · {track.lengthKmLabel}
                    </span>
                  </div>
                  <div>
                    <h2 className="text-base font-bold tracking-tight text-white sm:text-lg">{track.name}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">{track.tagline}</p>
                  </div>
                  <div className="flex flex-wrap gap-3 border-t border-white/10 pt-2 font-mono text-[10px] text-zinc-400">
                    <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sky-400" /> Boost</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-orange-500" /> Ramp</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Slalom</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 8-Track Thumbnail Grid */}
            <div role="radiogroup" aria-label="Select racing circuit" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2 [@media(max-height:520px)]:grid-cols-2">
              {KART_TRACK_IDS.map((id) => {
                const spec = KART_TRACK_CATALOG[id];
                const active = id === trackId;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setTrackId(id)}
                    className={cn(
                      "flex min-w-0 touch-manipulation items-center gap-2 rounded-xl border p-2 text-left transition-colors active:scale-[0.98]",
                      active
                        ? "border-rose-500/80 bg-rose-500/12 text-white"
                        : "border-white/10 bg-[#111419] text-zinc-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/[0.04]",
                    )}
                  >
                    <div className="flex h-9 w-10 shrink-0 items-center justify-center rounded-md border border-white/8 bg-[#090B0E] p-1">
                      <svg viewBox={spec.radarViewBox} className="h-full w-full" aria-hidden="true">
                        <path d={trackPaths[id]} fill="none" stroke={spec.accentHex} strokeWidth="13" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] font-semibold leading-tight">{spec.shortName}</p>
                      <p className="font-mono text-[9.5px] text-zinc-400 tabular-nums">{spec.lengthKmLabel}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Format + Difficulty Compact Row */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <div className="grid grid-cols-2 gap-2 sm:col-span-5">
                <button
                  type="button"
                  aria-pressed={isGp}
                  onClick={() => setMode("gp")}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-2.5 text-left transition-colors active:scale-[0.98]",
                    isGp ? "border-rose-500/80 bg-rose-500/12 text-white" : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25",
                  )}
                >
                  <Trophy className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                  <span className="mt-1.5 text-xs font-bold">Grand Prix</span>
                  <span className="font-mono text-[10px] text-zinc-400">6 Karts · {KART_ITEM_ROULETTE_CYCLE.length} Items</span>
                </button>
                <button
                  type="button"
                  aria-pressed={!isGp}
                  onClick={() => setMode("time-trial")}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-2.5 text-left transition-colors active:scale-[0.98]",
                    !isGp ? "border-rose-500/80 bg-rose-500/12 text-white" : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25",
                  )}
                >
                  <Timer className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  <span className="mt-1.5 text-xs font-bold">Time Trial</span>
                  <span className="font-mono text-[10px] text-zinc-400">Solo · 3 Laps</span>
                </button>
              </div>

              {isGp ? (
                <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#111419] p-2.5 sm:col-span-7">
                  <div className="grid grid-cols-3 gap-1.5">
                    {CLASS_SPECS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={difficulty === c.id}
                        onClick={() => setDifficulty(c.id)}
                        className={cn(
                          "rounded-lg border px-2 py-1.5 text-left transition-colors active:scale-[0.98]",
                          difficulty === c.id
                            ? "border-rose-500/80 bg-rose-500/15 text-white"
                            : "border-white/10 bg-[#0B0D10] text-zinc-300 hover:border-white/25",
                        )}
                      >
                        <p className="text-[11px] font-bold leading-tight">{c.label}</p>
                        <p className="font-mono text-[9.5px] text-zinc-400">{c.sub}</p>
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] text-zinc-400">{activeClass.desc}</p>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#111419] p-3 text-xs text-zinc-400 sm:col-span-7">
                  <Gauge className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
                  <span>Clean solo hotlap with boost pads, jump tricks, slalom gates &amp; best-lap delta tracking.</span>
                </div>
              )}
            </div>
          </div>

          {/* Right: 14-Vehicle Balanced Garage + Live Spec Sheet */}
          <div className="min-w-0 space-y-3 lg:col-span-6 lg:border-l lg:border-white/10 lg:pl-5 [@media(max-height:520px)]:col-span-6 [@media(max-height:520px)]:space-y-2 [@media(max-height:520px)]:border-l [@media(max-height:520px)]:border-white/10 [@media(max-height:520px)]:pl-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                Kart Garage ({filteredCars.length}/{KART_CHASSIS_IDS.length})
              </p>
              <div className="flex flex-wrap items-center gap-1">
                {GARAGE_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={garageFilter === f.id}
                    onClick={() => setGarageFilter(f.id)}
                    className={cn(
                      "min-h-7 touch-manipulation rounded-md border px-2.5 py-0.5 font-mono text-[10px] font-semibold transition-colors active:scale-95",
                      garageFilter === f.id
                        ? "border-rose-500/80 bg-rose-500/18 text-white"
                        : "border-white/10 bg-[#111419] text-zinc-400 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25 [@media(hover:hover)_and_(pointer:fine)]:hover:text-zinc-200",
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Vehicle Telemetry Card */}
            <div className="rounded-xl border border-white/12 bg-[#111419] p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 font-mono text-xs font-black text-white shadow-inner"
                    style={{ backgroundColor: kart.bodyHex, borderColor: kart.accentHex }}
                  >
                    #{kart.numberText}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="truncate text-sm font-bold text-white">{kart.name}</h3>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-rose-300">
                        {kart.roleTag}
                      </span>
                      {kart.heavyBumper ? (
                        <span className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-200">
                          <Shield className="h-2.5 w-2.5" aria-hidden="true" /> HEAVY
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-[11px] text-zinc-400">{kart.tagline}</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-md border border-emerald-400/40 bg-emerald-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 tabular-nums">
                  {statTotal} PTS
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-[10.5px]">
                {([
                  ["Speed", kart.stats.speed, "bg-rose-500"],
                  ["Accel", kart.stats.accel, "bg-amber-400"],
                  ["Drift", kart.stats.drift, "bg-emerald-400"],
                  ["Offroad", kart.stats.offroad, "bg-sky-400"],
                ] as const).map(([label, val, barCls]) => (
                  <div key={label} className="space-y-1">
                    <div className="flex justify-between text-zinc-400 tabular-nums">
                      <span>{label}</span>
                      <span className="font-bold text-zinc-100">{val}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className={cn("h-full rounded-full transition-[width] duration-150", barCls)} style={{ width: `${val}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-500/[0.06] px-2.5 py-2">
                <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                <div className="min-w-0 text-[11px]">
                  <span className="font-mono font-bold uppercase tracking-wider text-amber-300">
                    [Q] {kart.abilityName}:{" "}
                  </span>
                  <span className="text-zinc-300">{kart.abilityDesc}</span>
                </div>
              </div>
            </div>

            {/* 14-Car Selector Grid (single-scroll on mobile; bounded scroll on desktop) */}
            <div role="radiogroup" aria-label="Select kart chassis" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:max-h-[228px] lg:overflow-y-auto lg:pr-0.5 [@media(max-height:520px)]:grid-cols-2">
              {filteredCars.map((id) => {
                const spec = KART_CHASSIS_CATALOG[id];
                const active = id === kartId;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setKartId(id)}
                    className={cn(
                      "flex min-w-0 touch-manipulation items-center gap-2 rounded-xl border p-2 text-left transition-colors active:scale-[0.98]",
                      active
                        ? "border-rose-500/85 bg-rose-500/14 text-white"
                        : "border-white/10 bg-[#111419] text-zinc-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-white/25",
                    )}
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-[10px] font-black text-white shadow-inner"
                      style={{ backgroundColor: spec.bodyHex, borderColor: spec.accentHex }}
                    >
                      #{spec.numberText}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold leading-tight">{spec.shortName}</p>
                      <p className="truncate font-mono text-[9px] text-zinc-400">{spec.roleTag}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="hidden font-mono text-[10px] text-zinc-400 [@media(hover:hover)_and_(pointer:fine)]:block">
              Controls: WASD Drive · SPACE Drift / Air Trick · S Mid-Air Dive · E Item · Q Superpower · ENTER Launch
            </p>
          </div>
        </div>
      </main>

      {/* Pinned Bottom Launch Bar */}
      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#0B0F18] px-4 py-2.5 sm:px-5 [@media(max-height:520px)]:py-1.5">
        <div className="min-w-0 truncate font-mono text-xs text-zinc-300">
          <span className="font-semibold text-white">{track.shortName}</span>
          <span className="mx-1.5 text-zinc-600">/</span>
          <span className="text-amber-300">{kart.shortName}</span>
          <span className="mx-1.5 text-zinc-600">/</span>
          <span className="text-rose-400">{isGp ? `GP · ${activeClass.label}` : "Time Trial"}</span>
        </div>

        <button
          type="button"
          onClick={() => onStart({ mode, difficulty, trackId, kartId })}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-rose-600 px-5 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-rose-500 active:scale-[0.98]"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          Start Race
        </button>
      </footer>
      </div>
    </div>
  );
}
