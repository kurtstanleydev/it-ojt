"use client";

import {
  FuelPumpIcon,
  HighBeamIcon,
  TurnArrowIcon,
} from "@/components/world/moto-clusters/cluster-icons";
import type { WorldVehicleHudState } from "@/lib/world/types";

const BIKE_TITLES: Record<NonNullable<WorldVehicleHudState["modelId"]>, string> = {
  pcx: "HONDA PCX 160",
  aerox: "YAMAHA AEROX 155",
  click160: "HONDA CLICK 160",
  nmax: "YAMAHA NMAX TURBO",
  sportsbike: "YAMAHA YZF-R15M",
  tricycle: "OJT-TODA 125",
};

/**
 * True-to-life recessed Motorsport TFT Instrument Cluster:
 * curved SVG sweep tachometer arc, top shift-light bezel bar, oversized tabular km/h,
 * recessed gear/drive readout, live lean angle, fuel gauge & OEM telltale lamps.
 */
export function RealisticMotoDash({
  vehicle,
  compact = false,
}: {
  vehicle: WorldVehicleHudState;
  compact?: boolean;
}) {
  const rpm = vehicle.rpm ?? 1600;
  const redline = vehicle.redlineRpm ?? 9500;
  const rpmFrac = Math.max(0, Math.min(1, rpm / Math.max(1000, redline)));
  const speed = Math.abs(Math.round(vehicle.speedKph));
  const isManual = vehicle.transmission === "manual-6";
  const isYecvt = vehicle.transmission === "yecvt";
  const driveMode = vehicle.driveMode ?? "D";
  const gearLabel =
    driveMode === "R"
      ? "R"
      : driveMode === "N"
        ? "N"
        : isManual
          ? (vehicle.gear ?? 1) === 0
            ? "N"
            : String(vehicle.gear ?? 1)
          : isYecvt
            ? `Y${vehicle.yShiftLevel ?? 0}`
            : "D";

  const leftOn =
    (vehicle.turnSignal === "left" || vehicle.turnSignal === "hazard") &&
    Boolean(vehicle.signalBlinkOn);
  const rightOn =
    (vehicle.turnSignal === "right" || vehicle.turnSignal === "hazard") &&
    Boolean(vehicle.signalBlinkOn);
  const leanDeg = Math.round(Math.abs(vehicle.leanDeg ?? 0));
  const leanDir = (vehicle.leanDeg ?? 0) > 2 ? "L" : (vehicle.leanDeg ?? 0) < -2 ? "R" : "";
  const fuelPct = vehicle.fuelPct ?? 86;
  const fuelSegs = Math.max(1, Math.round((fuelPct / 100) * 6));
  const title = vehicle.modelId ? BIKE_TITLES[vehicle.modelId] : "MOTORCYCLE";
  const inRedline = rpmFrac >= 0.86;
  const shiftLit = Boolean(vehicle.shiftLight) || rpmFrac >= 0.93;

  // Curved sweep arc geometry (SVG 320 x 72 viewBox)
  const arcTotalLen = 286;
  const activeLen = Math.max(2, rpmFrac * arcTotalLen);
  const redlineStart = 0.82 * arcTotalLen;
  const strokeColor = inRedline
    ? "#EF4444"
    : vehicle.vvaActive
      ? "#F59E0B"
      : vehicle.modelId === "sportsbike"
        ? "#F8FAFC"
        : "#38BDF8";

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-zinc-700/90 bg-gradient-to-b from-zinc-900 to-zinc-950 p-1.5 text-white shadow-[0_14px_34px_rgba(0,0,0,0.68)] ${
        compact ? "max-w-[368px]" : "max-w-[404px]"
      }`}
    >
      {/* Top Bezel Shift-Light Strip */}
      <div className="mb-1 flex items-center justify-center gap-1 px-6">
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const threshold = 0.72 + i * 0.045;
          const lit = rpmFrac >= threshold || shiftLit;
          const tone = i >= 4 ? "bg-red-500 shadow-[0_0_8px_#EF4444]" : i >= 2 ? "bg-amber-400 shadow-[0_0_6px_#F59E0B]" : "bg-emerald-400";
          return (
            <span
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors duration-75 ${lit ? tone : "bg-zinc-800"}`}
            />
          );
        })}
      </div>

      {/* Recessed Deep-Obsidian TFT Glass Display */}
      <div className="relative overflow-hidden rounded-xl border border-zinc-800 bg-[#07090D] px-3 pt-1.5 pb-2">
        {/* OEM Telltale Lamp Row */}
        <div className="flex items-center justify-between text-[9px] font-mono">
          <div className="flex items-center gap-2">
            <TurnArrowIcon dir="left" active={leftOn} />
            <span className={vehicle.tcsIntervening ? "font-bold text-amber-400" : "text-zinc-600"}>
              TCS
            </span>
            <span className="text-zinc-600">ABS</span>
            {vehicle.vvaActive ? (
              <span className="rounded bg-amber-400 px-1 py-px text-[8px] font-black text-zinc-950">
                VVA
              </span>
            ) : null}
          </div>
          <span className="text-[8.5px] font-semibold tracking-[0.14em] text-zinc-500">
            {title}
          </span>
          <div className="flex items-center gap-2">
            {vehicle.issStandby ? (
              <span className="font-bold text-emerald-400">IDLE</span>
            ) : null}
            <HighBeamIcon active={Boolean(vehicle.highBeam)} />
            <TurnArrowIcon dir="right" active={rightOn} />
          </div>
        </div>

        {/* Swept Curved Tachometer Arc */}
        <div className="relative mt-0.5 h-[44px] w-full">
          <svg
            viewBox="0 0 320 52"
            className="h-full w-full overflow-visible"
            aria-hidden="true"
          >
            {/* Background track */}
            <path
              d="M 18 46 Q 160 2 302 46"
              fill="none"
              stroke="#1E2430"
              strokeWidth="7"
              strokeLinecap="round"
            />
            {/* Redline zone marker */}
            <path
              d="M 18 46 Q 160 2 302 46"
              fill="none"
              stroke="#7F1D1D"
              strokeWidth="7"
              strokeDasharray={`${arcTotalLen - redlineStart} ${arcTotalLen}`}
              strokeDashoffset={-redlineStart}
              strokeLinecap="round"
            />
            {/* Live RPM sweep */}
            <path
              d="M 18 46 Q 160 2 302 46"
              fill="none"
              stroke={strokeColor}
              strokeWidth="7"
              strokeDasharray={`${activeLen} ${arcTotalLen + 20}`}
              strokeLinecap="round"
            />
            {/* Scale numerals */}
            {[0, 2, 4, 6, 8, 10].map((num, idx) => {
              const t = idx / 5.75;
              const x = 18 + t * 284;
              const y = 36 - Math.sin(t * Math.PI) * 20;
              return (
                <text
                  key={num}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  className="fill-zinc-500 font-mono text-[8px] font-semibold"
                >
                  {num}
                </text>
              );
            })}
            <text
              x={300}
              y={36}
              textAnchor="end"
              className="fill-red-500 font-mono text-[8px] font-bold"
            >
              {(redline / 1000).toFixed(1)}K
            </text>
          </svg>
        </div>

        {/* Main Telemetry Grid: Gear | Speed | Lean + Fuel */}
        <div className="-mt-2.5 grid grid-cols-[68px_1fr_76px] items-end gap-2">
          {/* Left: Recessed Gear / Mode */}
          <div className="flex flex-col items-start gap-1">
            <div
              className={`flex h-11 w-11 flex-col items-center justify-center rounded-lg border font-mono leading-none ${
                shiftLit
                  ? "border-red-500/80 bg-red-500/15 text-red-400"
                  : driveMode === "N"
                    ? "border-emerald-500/60 bg-emerald-500/12 text-emerald-300"
                    : "border-zinc-700/80 bg-zinc-900/90 text-white"
              }`}
            >
              <span className="text-[7px] font-semibold tracking-wider text-zinc-400">
                {isManual ? "GEAR" : isYecvt ? "Y-SH" : "MODE"}
              </span>
              <span className="text-xl font-black tabular-nums">{gearLabel}</span>
            </div>
            <span className="font-mono text-[8.5px] font-semibold text-zinc-400">
              {vehicle.rideMode ?? "STREET"}
            </span>
          </div>

          {/* Center: Focal Oversized Digital Speedometer */}
          <div className="flex flex-col items-center leading-none">
            <span className="font-mono text-[42px] font-black tracking-tight text-white tabular-nums">
              {speed}
            </span>
            <div className="mt-0.5 flex items-center gap-2 font-mono text-[9px] text-zinc-400 tabular-nums">
              <span>km/h</span>
              <span>·</span>
              <span>{(rpm / 1000).toFixed(1)}k RPM</span>
            </div>
          </div>

          {/* Right: Lean Angle + Fuel + Trip */}
          <div className="flex flex-col items-end gap-1 font-mono">
            <div className="flex items-center gap-1 text-[10px] tabular-nums">
              <span className="text-zinc-500">LEAN</span>
              <span className={leanDeg >= 25 ? "font-bold text-amber-400" : "font-semibold text-zinc-200"}>
                {leanDeg}°{leanDir}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <FuelPumpIcon className={fuelPct < 20 ? "text-red-400" : "text-zinc-400"} />
              <div className="flex gap-0.5">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <span
                    key={idx}
                    className={`h-2 w-1.5 rounded-[1px] ${
                      idx < fuelSegs
                        ? fuelPct < 20
                          ? "bg-red-500"
                          : "bg-zinc-200"
                        : "bg-zinc-800"
                    }`}
                  />
                ))}
              </div>
            </div>
            <span className="text-[8.5px] text-zinc-500 tabular-nums">
              TRIP {(vehicle.tripKm ?? 0).toFixed(1)} km
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
