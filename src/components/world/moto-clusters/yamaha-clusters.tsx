"use client";

import type { WorldVehicleHudState } from "@/lib/world/types";

interface ClusterProps {
  vehicle: WorldVehicleHudState;
}

function RpmSegmentRow({
  rpm,
  redline,
  segments,
  redStartIndex,
  activeColor,
}: {
  rpm: number;
  redline: number;
  segments: number;
  redStartIndex: number;
  activeColor: string;
}) {
  const lit = Math.round((Math.min(rpm, redline) / redline) * segments);
  return (
    <div className="flex items-end gap-[2px]">
      {Array.from({ length: segments }, (_, i) => {
        const isLit = i < lit;
        const isRed = i >= redStartIndex;
        const h = i < 4 ? "h-1.5" : i < 10 ? "h-2" : "h-2.5";
        return (
          <span
            key={i}
            className={`${h} flex-1 rounded-[1px] transition-colors ${
              isLit ? (isRed ? "bg-red-500" : activeColor) : isRed ? "bg-red-950/60" : "bg-white/12"
            }`}
          />
        );
      })}
    </div>
  );
}

/**
 * Authentic Yamaha Aerox 155 5.8-inch inverted blue-backlit LCD sports cluster:
 * sweeping top RPM tachometer bar, bright VVA pill lighting past 6,000 RPM, Y-Connect & TCS lamps.
 */
export function YamahaAeroxCluster({ vehicle }: ClusterProps) {
  const leftOn =
    (vehicle.turnSignal === "left" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rightOn =
    (vehicle.turnSignal === "right" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rpm = vehicle.rpm ?? 1700;
  const redline = vehicle.redlineRpm ?? 9500;
  const fuelSegs = Math.max(1, Math.round(((vehicle.fuelPct ?? 85) / 100) * 6));

  return (
    <div className="relative overflow-hidden rounded-xl border-2 border-zinc-600/80 bg-zinc-950 px-3.5 py-2 text-slate-100 shadow-lg">
      <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[9px] font-bold">
        <span className={leftOn ? "text-emerald-400" : "text-zinc-700"}>◀</span>
        <div className="flex items-center gap-2">
          <span className={vehicle.tcsEnabled ? "text-amber-300" : "text-zinc-700"}>TCS</span>
          <span className="text-sky-400/80">Y-CONNECT</span>
          <span className={vehicle.highBeam ? "text-sky-400" : "text-zinc-700"}>HIGH</span>
          <span className="text-amber-400/75">ABS</span>
        </div>
        <span className={rightOn ? "text-emerald-400" : "text-zinc-700"}>▶</span>
      </div>

      <div className="rounded-lg border border-cyan-400/30 bg-[#071834] px-3 py-1.5">
        <RpmSegmentRow
          rpm={rpm}
          redline={redline}
          segments={18}
          redStartIndex={15}
          activeColor="bg-cyan-300"
        />
        <div className="mt-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex flex-col gap-1 font-mono">
            <span
              className={`inline-flex w-fit rounded px-1.5 py-0.5 text-[9px] font-black tracking-wider ${
                vehicle.vvaActive
                  ? "bg-cyan-300 text-slate-950"
                  : "border border-cyan-400/25 text-cyan-400/40"
              }`}
            >
              VVA
            </span>
            <span className="text-[8.5px] text-cyan-200/75 tabular-nums">
              {Math.round(rpm / 100) * 100} RPM
            </span>
          </div>

          <div className="flex flex-col items-center leading-none">
            <span className="font-mono text-[32px] font-black tracking-tight text-white tabular-nums">
              {Math.abs(Math.round(vehicle.speedKph))}
            </span>
            <span className="font-mono text-[8.5px] tracking-widest text-cyan-300/80">km/h</span>
          </div>

          <div className="flex flex-col items-end gap-1 font-mono text-[8.5px]">
            <span className="font-bold text-cyan-200">AEROX 155</span>
            <div className="flex gap-[2px]">
              {Array.from({ length: 6 }, (_, i) => (
                <span
                  key={i}
                  className={`h-1.5 w-2 rounded-[1px] ${i < fuelSegs ? "bg-cyan-300" : "bg-white/12"}`}
                />
              ))}
            </div>
            <span className="text-cyan-300/75 tabular-nums">TRIP {(vehicle.tripKm ?? 1.4).toFixed(1)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Authentic Yamaha NMAX 155 Turbo / Tech Max dual-tier YECVT cluster:
 * T-MODE / S-MODE drive selector, Y-Shift turbo downshift level (LV.1-3), VVA, TCS & Eco bar.
 */
export function YamahaNmaxCluster({ vehicle }: ClusterProps) {
  const leftOn =
    (vehicle.turnSignal === "left" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rightOn =
    (vehicle.turnSignal === "right" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rpm = vehicle.rpm ?? 1650;
  const redline = vehicle.redlineRpm ?? 9500;
  const yShift = vehicle.yShiftLevel ?? 0;

  return (
    <div className="relative overflow-hidden rounded-[20px] border-2 border-slate-500/75 bg-zinc-950 px-3.5 py-2 text-slate-100 shadow-lg">
      <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[9px] font-bold">
        <span className={leftOn ? "text-emerald-400" : "text-zinc-700"}>◀</span>
        <div className="flex items-center gap-2">
          <span className={vehicle.tcsEnabled ? "text-amber-300" : "text-zinc-700"}>TCS</span>
          <span
            className={`rounded px-1 text-[8.5px] ${
              vehicle.rideMode === "S-MODE" ? "bg-red-500/25 text-red-300" : "bg-sky-500/20 text-sky-300"
            }`}
          >
            {vehicle.rideMode ?? "T-MODE"}
          </span>
          <span className={vehicle.highBeam ? "text-sky-400" : "text-zinc-700"}>BEAM</span>
          <span className="text-amber-400/75">ABS</span>
        </div>
        <span className={rightOn ? "text-emerald-400" : "text-zinc-700"}>▶</span>
      </div>

      <div className="rounded-xl border border-slate-400/25 bg-[#0A1322] px-3 py-1.5">
        <RpmSegmentRow
          rpm={rpm}
          redline={redline}
          segments={18}
          redStartIndex={15}
          activeColor={vehicle.rideMode === "S-MODE" ? "bg-amber-400" : "bg-sky-300"}
        />
        <div className="mt-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex flex-col gap-1 font-mono">
            <div className="flex items-center gap-1">
              <span
                className={`rounded px-1 py-0.5 text-[8.5px] font-black ${
                  vehicle.vvaActive ? "bg-sky-300 text-slate-950" : "bg-white/5 text-slate-500"
                }`}
              >
                VVA
              </span>
              <span
                className={`rounded px-1 py-0.5 text-[8.5px] font-black ${
                  yShift > 0 ? "bg-amber-400 text-slate-950" : "bg-white/5 text-slate-500"
                }`}
              >
                Y-S{yShift}
              </span>
            </div>
            <span className="text-[8.5px] text-emerald-300/80">
              {vehicle.speedKph < 60 && vehicle.rideMode === "T-MODE" ? "ECO ON" : "YECVT"}
            </span>
          </div>

          <div className="flex flex-col items-center leading-none">
            <span className="font-mono text-[32px] font-black tracking-tight text-white tabular-nums">
              {Math.abs(Math.round(vehicle.speedKph))}
            </span>
            <span className="font-mono text-[8.5px] tracking-widest text-slate-400">km/h</span>
          </div>

          <div className="flex flex-col items-end gap-0.5 font-mono text-[8.5px] tabular-nums">
            <span className="font-bold text-slate-200">NMAX 155</span>
            <span className="text-sky-300/80">FUEL {Math.round(vehicle.fuelPct ?? 85)}%</span>
            <span className="text-slate-400">TRIP {(vehicle.tripKm ?? 1.4).toFixed(1)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Authentic Yamaha YZF-R15M / R15 V4 R1-inspired MotoGP Full-Digital TFT Cluster:
 * top white Shift-Timing LED flashing past 10,200 RPM, 0–12K horizontal tach bar,
 * oversized Gear Position Indicator (N / 1-6), QS (Quick Shifter), VVA, TCS & STREET/TRACK mode!
 */
export function YamahaR15Cluster({ vehicle }: ClusterProps) {
  const leftOn =
    (vehicle.turnSignal === "left" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rightOn =
    (vehicle.turnSignal === "right" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rpm = vehicle.rpm ?? 1500;
  const redline = vehicle.redlineRpm ?? 11500;
  const gear = vehicle.gear ?? 1;
  const isTrack = vehicle.rideMode === "TRACK";

  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-zinc-500/80 bg-[#0B0C10] px-3.5 py-2 text-white shadow-lg">
      {/* Top R1-style Shift Timing LED + Turn Signals */}
      <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[9px] font-bold">
        <span className={leftOn ? "text-emerald-400" : "text-zinc-700"}>◀</span>
        <div className="flex items-center gap-2">
          <span className="text-sky-300/80">QS</span>
          <span
            className={`inline-block h-2.5 w-6 rounded-full border transition-colors ${
              vehicle.shiftLight
                ? "border-white bg-white shadow-[0_0_10px_#fff]"
                : "border-zinc-700 bg-zinc-900"
            }`}
            title="Shift Timing Indicator"
          />
          <span className={vehicle.tcsEnabled ? "text-amber-300" : "text-zinc-700"}>TCS</span>
          <span className={vehicle.highBeam ? "text-sky-400" : "text-zinc-700"}>HI</span>
        </div>
        <span className={rightOn ? "text-emerald-400" : "text-zinc-700"}>▶</span>
      </div>

      {/* TFT Screen Body */}
      <div className="rounded-lg border border-zinc-700/90 bg-[#050608] px-3 py-1.5">
        <div className="mb-0.5 flex justify-between font-mono text-[7.5px] text-zinc-500 tabular-nums">
          <span>0</span>
          <span>3</span>
          <span>6</span>
          <span>9</span>
          <span className="font-bold text-red-500">11.5K</span>
        </div>
        <RpmSegmentRow
          rpm={rpm}
          redline={redline}
          segments={22}
          redStartIndex={18}
          activeColor={isTrack ? "bg-amber-300" : "bg-white"}
        />

        <div className="mt-1.5 grid grid-cols-[auto_1fr_auto] items-center gap-3">
          {/* Oversized MotoGP Gear Position Readout */}
          <div className="flex h-11 w-11 flex-col items-center justify-center rounded-md border border-zinc-700 bg-zinc-900/90 font-mono leading-none">
            <span className="text-[7px] font-semibold text-zinc-400">GEAR</span>
            <span
              className={`text-[24px] font-black ${
                gear === 0 ? "text-emerald-400" : vehicle.shiftLight ? "text-red-400" : "text-white"
              }`}
            >
              {gear === 0 ? "N" : gear}
            </span>
          </div>

          <div className="flex flex-col items-center leading-none">
            <span className="font-mono text-[32px] font-black tracking-tight text-white tabular-nums">
              {Math.abs(Math.round(vehicle.speedKph))}
            </span>
            <span className="font-mono text-[8.5px] tracking-widest text-zinc-400">
              km/h · {isTrack ? "TRACK" : "STREET"}
            </span>
          </div>

          <div className="flex flex-col items-end gap-0.5 font-mono text-[8.5px]">
            <span className="font-black tracking-wider text-zinc-200">YZF-R15M</span>
            <div className="flex items-center gap-1">
              <span
                className={`rounded px-1 py-0.5 text-[8px] font-black ${
                  vehicle.vvaActive ? "bg-amber-400 text-zinc-950" : "bg-zinc-800 text-zinc-500"
                }`}
              >
                VVA
              </span>
              <span className="rounded bg-zinc-800 px-1 py-0.5 text-[8px] font-bold text-sky-300">
                {vehicle.autoShift ? "AUTO" : "MAN"}
              </span>
            </div>
            <span className="text-zinc-400 tabular-nums">{Math.round(rpm / 100) * 100} rpm</span>
          </div>
        </div>
      </div>
    </div>
  );
}
