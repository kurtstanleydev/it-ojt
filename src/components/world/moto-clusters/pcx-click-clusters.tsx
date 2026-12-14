"use client";

import type { WorldVehicleHudState } from "@/lib/world/types";

interface ClusterProps {
  vehicle: WorldVehicleHudState;
}

function SegBar({ count, active, activeClass }: { count: number; active: number; activeClass: string }) {
  return (
    <div className="flex items-end gap-[2px]">
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={`h-2 w-1.5 rounded-[1px] transition-colors ${i < active ? activeClass : "bg-white/12"}`}
        />
      ))}
    </div>
  );
}

/**
 * Authentic Honda PCX 160 wide inverted negative-LCD cluster:
 * dark metallic wing bezel, top indicator bar (◀, HSTC, ISS 'A', ABS, High Beam, ▶),
 * oversized center digital KPH, bottom-left fuel gauge & bottom-right TRIP / clock.
 */
export function HondaPcxCluster({ vehicle }: ClusterProps) {
  const leftOn =
    (vehicle.turnSignal === "left" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rightOn =
    (vehicle.turnSignal === "right" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const fuelSegs = Math.max(1, Math.round(((vehicle.fuelPct ?? 85) / 100) * 8));

  return (
    <div className="relative overflow-hidden rounded-[22px] border-2 border-zinc-500/75 bg-zinc-950 px-4 py-2.5 text-slate-100 shadow-lg">
      {/* Top Telltale Lamp Strip */}
      <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-white/10 pb-1 font-mono text-[9px] font-bold tracking-wider">
        <span className={leftOn ? "text-emerald-400" : "text-zinc-700"}>◀</span>
        <div className="flex items-center gap-2">
          <span className={vehicle.tcsEnabled ? "text-amber-300" : "text-zinc-700"}>HSTC</span>
          <span
            className={
              vehicle.issStandby
                ? "animate-pulse text-emerald-400"
                : vehicle.issEnabled
                  ? "text-emerald-500/80"
                  : "text-zinc-700"
            }
          >
            Ⓐ IDLE
          </span>
          <span className="text-amber-400/70">ABS</span>
          <span className={vehicle.highBeam ? "text-sky-400" : "text-zinc-700"}>BEAM</span>
        </div>
        <span className={rightOn ? "text-emerald-400" : "text-zinc-700"}>▶</span>
      </div>

      {/* Inverted Negative Indigo-Black LCD Face */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3 rounded-xl border border-sky-400/20 bg-[#081226] px-3.5 py-2">
        <div className="flex flex-col gap-1 font-mono">
          <span className="text-[8.5px] font-semibold tracking-wider text-sky-300/70">FUEL</span>
          <SegBar count={8} active={fuelSegs} activeClass="bg-sky-300" />
          <span className="text-[8.5px] text-sky-200/75">
            {vehicle.issStandby ? "ISS STANDBY" : "eSP+ CVT"}
          </span>
        </div>

        <div className="flex flex-col items-center leading-none">
          <span className="font-mono text-[32px] font-black tracking-tight text-sky-50 tabular-nums">
            {Math.abs(Math.round(vehicle.speedKph))}
          </span>
          <span className="mt-0.5 font-mono text-[9px] font-semibold tracking-widest text-sky-300/80">
            km/h
          </span>
        </div>

        <div className="flex flex-col items-end gap-0.5 font-mono text-[9px] tabular-nums">
          <span className="font-bold text-sky-200">PCX 160</span>
          <span className="text-sky-300/75">TRIP {(vehicle.tripKm ?? 1.4).toFixed(1)} km</span>
          <span className="text-emerald-300/80">{(vehicle.kmPerL ?? 45).toFixed(1)} km/L</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Authentic Honda Click 160 (Vario 160) compact angular full-digital negative blue LCD cluster:
 * sharp geometric bezel, KPH center readout, ISS green lamp, km/L eco bar, fuel segments & 14.1V meter.
 */
export function HondaClickCluster({ vehicle }: ClusterProps) {
  const leftOn =
    (vehicle.turnSignal === "left" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rightOn =
    (vehicle.turnSignal === "right" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const fuelSegs = Math.max(1, Math.round(((vehicle.fuelPct ?? 85) / 100) * 6));
  const ecoSegs = Math.max(1, Math.min(8, Math.round(((vehicle.kmPerL ?? 44) - 20) / 4.5)));

  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-zinc-600/80 bg-zinc-950 px-3.5 py-2 text-slate-100 shadow-lg">
      <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[9px] font-bold">
        <span className={leftOn ? "text-emerald-400" : "text-zinc-700"}>◀</span>
        <div className="flex items-center gap-2">
          <span className={vehicle.issStandby ? "animate-pulse text-emerald-400" : vehicle.issEnabled ? "text-emerald-500/80" : "text-zinc-700"}>
            ISS
          </span>
          <span className={vehicle.highBeam ? "text-sky-400" : "text-zinc-700"}>HIGH</span>
          <span className="text-zinc-500">PGM-FI</span>
        </div>
        <span className={rightOn ? "text-emerald-400" : "text-zinc-700"}>▶</span>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-lg border border-blue-400/25 bg-[#091832] px-3 py-1.5">
        <div className="flex flex-col gap-1 font-mono">
          <span className="text-[8.5px] font-bold text-blue-300/75">FUEL</span>
          <SegBar count={6} active={fuelSegs} activeClass="bg-cyan-300" />
          <span className="text-[8.5px] text-cyan-200/80 tabular-nums">
            {(vehicle.batteryV ?? 14.1).toFixed(1)}V
          </span>
        </div>

        <div className="flex flex-col items-center leading-none">
          <span className="font-mono text-[30px] font-black tracking-tight text-white tabular-nums">
            {Math.abs(Math.round(vehicle.speedKph))}
          </span>
          <span className="font-mono text-[8.5px] tracking-widest text-blue-300/80">km/h</span>
        </div>

        <div className="flex flex-col items-end gap-1 font-mono">
          <span className="text-[8.5px] font-bold text-blue-200">CLICK 160</span>
          <SegBar count={8} active={ecoSegs} activeClass="bg-emerald-400" />
          <span className="text-[8.5px] text-blue-300/80 tabular-nums">
            {(vehicle.kmPerL ?? 46).toFixed(1)} km/L
          </span>
        </div>
      </div>
    </div>
  );
}
