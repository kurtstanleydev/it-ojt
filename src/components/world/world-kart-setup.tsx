"use client";

import { Flag, Gauge, Play, Timer, Trophy, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import {
  getKartTrackSpec,
  KART_TRACK_CATALOG,
  KART_TRACK_IDS,
  type KartTrackId,
} from "@/lib/world/vehicles/kart-gp-tracks";
import type {
  KartChassisId,
  KartRaceConfig,
  KartRaceDifficulty,
  KartRaceMode,
} from "@/lib/world/vehicles/kart-physics";
import {
  getKartChassisSpec,
  KART_CHASSIS_CATALOG,
  KART_CHASSIS_IDS,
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
  { id: "club", label: "Club", sub: "Standard", desc: "Balanced 6-kart grid pace for clean racing lines." },
  { id: "pro", label: "Pro GP", sub: "Competitive", desc: "Fast rivals hugging apexes and firing track items." },
  { id: "apex", label: "Apex", sub: "Master", desc: "Relentless AI using drift turbos, oil dodges, and items." },
];

export function WorldKartSetup({
  initialConfig,
  onStart,
  onClose,
}: WorldKartSetupProps) {
  const [trackId, setTrackId] = useState<KartTrackId>(
    initialConfig.trackId ?? "ojt-international",
  );
  const [kartId, setKartId] = useState<KartChassisId>(
    initialConfig.kartId ?? "apex-f1",
  );
  const [mode, setMode] = useState<KartRaceMode>(initialConfig.mode ?? "gp");
  const [difficulty, setDifficulty] = useState<KartRaceDifficulty>(
    initialConfig.difficulty ?? "club",
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const track = getKartTrackSpec(trackId);
  const kart = getKartChassisSpec(kartId);
  const trackPaths = useMemo(() => {
    const map = {} as Record<KartTrackId, string>;
    for (const id of KART_TRACK_IDS) {
      const spec = KART_TRACK_CATALOG[id];
      map[id] = `${spec.splinePoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(" ")} Z`;
    }
    return map;
  }, []);

  const isGp = mode === "gp";
  const sf = track.startFinishPos;
  const activeClass = CLASS_SPECS.find((c) => c.id === difficulty) ?? CLASS_SPECS[0]!;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Karting Grand Prix Lobby"
      className="pointer-events-auto fixed inset-0 z-50 flex flex-col bg-[#0B0D10]/96 text-zinc-100 backdrop-blur-md"
    >
      {/* Top Motorsport Command Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#0B0D10] px-3 py-2 sm:px-6 [@media(max-height:520px)]:py-1.5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-rose-500" aria-hidden="true" />
            <span className="font-mono text-xs font-bold tracking-[0.14em] uppercase text-white sm:text-[13px]">
              Karting Grand Prix
            </span>
          </div>
          <span className="hidden h-4 w-px bg-white/15 sm:block" />
          <span className="hidden font-mono text-[11px] uppercase tracking-wider text-zinc-400 sm:inline">
            Paddock &amp; Circuit Select
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-zinc-300 tabular-nums sm:inline-flex">
            {track.lengthKmLabel} · {DIFF_LABELS[track.difficultyStars]}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Karting Lobby"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-zinc-300 transition-colors hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main 2-Column Paddock Split */}
      <main className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-5 [@media(max-height:520px)]:py-2.5">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Hero Circuit Blueprint + 6-Track Grid */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                Circuit Telemetry
              </p>
              <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                {track.boostPads.length} Boosts · {track.jumpRamps.length} Ramps · {track.crushers.length} Crushers · {Math.ceil(track.itemBoxSlots.length / 3)} Gates
              </span>
            </div>

            {/* Oversized Circuit Blueprint Card */}
            <div className="rounded-xl border border-white/12 bg-[#111419] p-4">
              <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
                <div className="flex h-40 items-center justify-center rounded-lg border border-white/8 bg-[#090B0E] p-3 sm:col-span-6 sm:h-48">
                  <svg viewBox={track.radarViewBox} className="h-full w-full" aria-hidden="true">
                    <path
                      d={trackPaths[trackId]}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeOpacity="0.14"
                      strokeWidth="24"
                      strokeLinejoin="round"
                    />
                    <path
                      d={trackPaths[trackId]}
                      fill="none"
                      stroke={track.accentHex}
                      strokeWidth="7"
                      strokeLinejoin="round"
                    />
                    {track.boostPads.map((pad, idx) => (
                      <circle key={`pad-${idx}`} cx={pad.x} cy={pad.z} r="7" fill="#38BDF8" />
                    ))}
                    {track.jumpRamps.map((ramp, idx) => (
                      <circle key={`ramp-${idx}`} cx={ramp.x} cy={ramp.z} r="8.5" fill="#F97316" />
                    ))}
                    {track.itemBoxSlots.filter((_, i) => i % 3 === 1).map((slot) => (
                      <circle key={`box-${slot.id}`} cx={slot.x} cy={slot.z} r="6" fill="#FACC15" />
                    ))}
                    <line
                      x1={sf.x - 18}
                      y1={sf.z}
                      x2={sf.x + 18}
                      y2={sf.z}
                      stroke="#FFFFFF"
                      strokeWidth="8"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <div className="space-y-3 sm:col-span-6">
                  <div>
                    <span
                      className="inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-950"
                      style={{ backgroundColor: track.accentHex }}
                    >
                      {DIFF_LABELS[track.difficultyStars]} Circuit
                    </span>
                    <h2 className="mt-2 text-lg font-bold tracking-tight text-white">
                      {track.name}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      {track.tagline}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3 border-t border-white/10 pt-2.5 font-mono text-[10.5px] text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-sky-400" /> Boost
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-orange-500" /> Ramp
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-yellow-400" /> Item Box
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 8-Track Visual Thumbnail Grid */}
            <div role="radiogroup" aria-label="Select racing circuit" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                      "flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors active:scale-[0.98]",
                      active
                        ? "border-rose-500/80 bg-rose-500/12 text-white"
                        : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25 hover:bg-white/[0.04]",
                    )}
                  >
                    <div className="flex h-10 w-12 shrink-0 items-center justify-center rounded-md border border-white/8 bg-[#090B0E] p-1">
                      <svg viewBox={spec.radarViewBox} className="h-full w-full" aria-hidden="true">
                        <path
                          d={trackPaths[id]}
                          fill="none"
                          stroke={spec.accentHex}
                          strokeWidth="12"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{spec.shortName}</p>
                      <p className="font-mono text-[10px] text-zinc-400 tabular-nums">
                        {spec.lengthKmLabel} · {DIFF_LABELS[spec.difficultyStars]}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Kart Garage (10 Balanced Chassis + Signature Abilities), Race Format & Class */}
          <div className="space-y-3.5 lg:col-span-5 lg:border-l lg:border-white/10 lg:pl-6">
            {/* Kart Garage Selector */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                  Kart Garage ({KART_CHASSIS_IDS.length})
                </p>
                <span className="font-mono text-[10.5px] font-bold text-rose-400">
                  {kart.roleTag}
                </span>
              </div>
              <div role="radiogroup" aria-label="Select kart chassis" className="grid max-h-[172px] grid-cols-2 gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-2">
                {KART_CHASSIS_IDS.map((id) => {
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
                        "flex items-center gap-2 rounded-xl border p-2 text-left transition-colors active:scale-[0.98]",
                        active
                          ? "border-rose-500/80 bg-rose-500/12 text-white"
                          : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25",
                      )}
                    >
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/20 font-mono text-[10px] font-black text-white shadow-inner"
                        style={{ backgroundColor: spec.bodyHex }}
                      >
                        #{spec.numberText}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[11.5px] font-bold leading-tight">{spec.shortName}</p>
                        <p className="truncate font-mono text-[9px] text-zinc-400">{spec.roleTag}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="rounded-xl border border-white/10 bg-[#111419] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Power [Q]: {kart.abilityName}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-zinc-400">{kart.abilityDesc}</p>
                <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono text-[10px]">
                  {([
                    ["Speed", kart.stats.speed, "bg-rose-500"],
                    ["Accel", kart.stats.accel, "bg-amber-400"],
                    ["Drift", kart.stats.drift, "bg-emerald-400"],
                    ["Offroad", kart.stats.offroad, "bg-sky-400"],
                  ] as const).map(([label, val, barCls]) => (
                    <div key={label} className="space-y-0.5">
                      <div className="flex justify-between text-zinc-400 tabular-nums">
                        <span>{label}</span>
                        <span className="text-zinc-200">{val}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div className={cn("h-full rounded-full", barCls)} style={{ width: `${val}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="space-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                Race Format
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={isGp}
                  onClick={() => setMode("gp")}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-3 text-left transition-colors active:scale-[0.98]",
                    isGp
                      ? "border-rose-500/80 bg-rose-500/12 text-white"
                      : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25",
                  )}
                >
                  <Trophy className="h-4 w-4 text-rose-400" aria-hidden="true" />
                  <span className="mt-2 text-xs font-bold">Grand Prix</span>
                  <span className="mt-0.5 font-mono text-[10.5px] text-zinc-400">6 Karts · 17 Items</span>
                </button>
                <button
                  type="button"
                  aria-pressed={!isGp}
                  onClick={() => setMode("time-trial")}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-3 text-left transition-colors active:scale-[0.98]",
                    !isGp
                      ? "border-rose-500/80 bg-rose-500/12 text-white"
                      : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25",
                  )}
                >
                  <Timer className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  <span className="mt-2 text-xs font-bold">Time Trial</span>
                  <span className="mt-0.5 font-mono text-[10.5px] text-zinc-400">Solo Hotlap · 3 Laps</span>
                </button>
              </div>
            </section>

            {isGp ? (
              <section className="space-y-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                  Grid Class
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {CLASS_SPECS.map((c) => {
                    const active = difficulty === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setDifficulty(c.id)}
                        className={cn(
                          "rounded-xl border px-3 py-2.5 text-left transition-colors active:scale-[0.98]",
                          active
                            ? "border-rose-500/80 bg-rose-500/12 text-white"
                            : "border-white/10 bg-[#111419] text-zinc-300 hover:border-white/25",
                        )}
                      >
                        <p className="text-xs font-bold">{c.label}</p>
                        <p className="font-mono text-[10px] text-zinc-400">{c.sub}</p>
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-zinc-400">{activeClass.desc}</p>
              </section>
            ) : null}

            <section className="rounded-xl border border-white/10 bg-[#111419] p-3">
              <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-zinc-400">
                <Gauge className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                Controls
              </div>
              <p className="mt-1.5 font-mono text-[10.5px] leading-relaxed text-zinc-300">
                WASD Drive · SPACE Drift/Trick · E Item · Q Superpower
              </p>
            </section>
          </div>
        </div>
      </main>

      {/* Pinned Bottom Launch Bar */}
      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#0B0D10] px-3 py-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] sm:px-6">
        <div className="min-w-0 font-mono text-xs text-zinc-300">
          <span className="font-semibold text-white">{track.name}</span>
          <span className="mx-2 text-zinc-600">/</span>
          <span className="text-amber-300">{kart.shortName}</span>
          <span className="mx-2 text-zinc-600">/</span>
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
  );
}
