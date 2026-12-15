"use client";

import { ChevronDown, ChevronUp, Flame, Gauge, Maximize2, Minimize2 } from "lucide-react";
import {
  FuelPumpIcon,
  HighBeamIcon,
  TurnArrowIcon,
} from "@/components/world/moto-clusters/cluster-icons";
import { SteppedTachBar } from "@/components/world/moto-clusters/yamaha-r15-cluster";
import type { WorldVehicleHudState } from "@/lib/world/types";
import type { MotoDriveMode } from "@/lib/world/vehicles/motorcycle-physics";

const DRIVE_MODES: readonly MotoDriveMode[] = ["D", "N", "R"];

const BIKE_SHORT_NAMES: Record<NonNullable<WorldVehicleHudState["modelId"]>, string> = {
  pcx: "PCX 160",
  aerox: "AEROX 155",
  click160: "CLICK 160",
  nmax: "NMAX TURBO",
  sportsbike: "YZF-R15M",
  tricycle: "OJT-TODA 125",
};

/**
 * Sleek bottom-right desktop cockpit gauge (~264px wide, ~74px tall).
 * Keeps the entire center road unobstructed while preserving live RPM, gear,
 * VVA/shift-light, signals, fuel, and 1-click expansion to the full OEM cluster.
 */
export function CompactMotoGaugeCard({
  vehicle,
  expanded,
  onToggleExpand,
  onSetDriveMode,
  onShiftGear,
}: {
  vehicle: WorldVehicleHudState;
  expanded: boolean;
  onToggleExpand: () => void;
  onSetDriveMode: (mode: MotoDriveMode) => void;
  onShiftGear: (delta: 1 | -1) => void;
}) {
  const leftOn =
    (vehicle.turnSignal === "left" || vehicle.turnSignal === "hazard") &&
    Boolean(vehicle.signalBlinkOn);
  const rightOn =
    (vehicle.turnSignal === "right" || vehicle.turnSignal === "hazard") &&
    Boolean(vehicle.signalBlinkOn);
  const isManual = vehicle.transmission === "manual-6";
  const isYecvt = vehicle.transmission === "yecvt";
  const rpm = vehicle.rpm ?? 1600;
  const redline = vehicle.redlineRpm ?? 9500;
  const fuelPct = vehicle.fuelPct ?? 86;
  const fuelSegs = Math.max(1, Math.round((fuelPct / 100) * 5));
  const gear = vehicle.gear ?? 1;
  const driveMode: MotoDriveMode = vehicle.driveMode ?? "D";
  const bikeTag = vehicle.modelId ? BIKE_SHORT_NAMES[vehicle.modelId] : "MOTO";
  const accentColor =
    vehicle.modelId === "sportsbike"
      ? vehicle.rideMode === "TRACK"
        ? "bg-amber-300"
        : "bg-white"
      : vehicle.modelId === "nmax"
        ? vehicle.rideMode === "S-MODE"
          ? "bg-amber-400"
          : "bg-sky-400"
        : "bg-cyan-300";

  return (
    <div className="w-[268px] overflow-hidden rounded-2xl border border-zinc-600/75 bg-zinc-950/92 px-3 py-2 text-white shadow-xl backdrop-blur-sm">
      {/* Top Status & Indicator Row */}
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <TurnArrowIcon dir="left" active={leftOn} />
          <span className="font-mono text-[9px] font-bold tracking-wider text-zinc-400">
            {bikeTag}
          </span>
          {vehicle.vvaActive ? (
            <span className="rounded bg-amber-400 px-1 py-[0.5px] font-mono text-[8px] font-black text-zinc-950">
              VVA
            </span>
          ) : null}
          {vehicle.issStandby ? (
            <span className="animate-pulse rounded bg-emerald-500/25 px-1 py-[0.5px] font-mono text-[8px] font-bold text-emerald-300">
              IDLE
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <HighBeamIcon active={Boolean(vehicle.highBeam)} />
          <TurnArrowIcon dir="right" active={rightOn} />
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={expanded ? "Compact gauge" : "Expand full OEM cluster"}
            title={expanded ? "Compact gauge" : "Full OEM Cluster"}
            className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-zinc-700/90 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white"
          >
            {expanded ? (
              <Minimize2 className="h-2.5 w-2.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-2.5 w-2.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Live Stepped Tachometer Strip */}
      <SteppedTachBar
        rpm={rpm}
        minRpm={0}
        maxRpm={redline}
        segments={18}
        redFromIdx={15}
        activeColor={accentColor}
      />

      {/* Main Speed + Gear + Fuel Telemetry Row */}
      <div className="mt-1.5 flex items-center justify-between gap-2">
        {/* Gear / Y-Shift Readout + Quick Shift Paddles */}
        <div className="flex items-center gap-1">
          <div
            className={`flex h-9 w-9 flex-col items-center justify-center rounded-lg border font-mono leading-none ${
              vehicle.shiftLight
                ? "border-red-400 bg-red-500/20 text-red-300"
                : "border-zinc-700 bg-zinc-900 text-white"
            }`}
          >
            <span className="text-[7px] font-bold text-zinc-400">
              {isManual ? "GEAR" : isYecvt ? "Y-SH" : "CVT"}
            </span>
            <span className="text-base font-black tabular-nums">
              {driveMode === "R"
                ? "R"
                : driveMode === "N"
                  ? "N"
                  : isManual
                    ? gear === 0
                      ? "N"
                      : gear
                    : isYecvt
                      ? vehicle.yShiftLevel ?? 0
                      : "D"}
            </span>
          </div>
          {isManual || isYecvt ? (
            <div className="flex flex-col gap-0.5">
              <button
                type="button"
                onClick={() => onShiftGear(1)}
                title={isManual ? "Upshift (E)" : "Relax Y-Shift (E)"}
                aria-label={isManual ? "Upshift" : "Relax Y-Shift"}
                className="flex h-4 w-5 items-center justify-center rounded border border-zinc-700 bg-zinc-900 text-sky-300 hover:bg-zinc-800"
              >
                <ChevronUp className="h-3 w-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onShiftGear(-1)}
                title={isManual ? "Downshift (Q)" : "Y-Shift Boost (Q)"}
                aria-label={isManual ? "Downshift" : "Y-Shift Boost"}
                className="flex h-4 w-5 items-center justify-center rounded border border-zinc-700 bg-zinc-900 text-amber-300 hover:bg-zinc-800"
              >
                <ChevronDown className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>

        {/* Speedometer */}
        <div className="flex flex-col items-center leading-none">
          <span className="font-mono text-[28px] font-black tracking-tight text-white tabular-nums">
            {Math.abs(Math.round(vehicle.speedKph))}
          </span>
          <span className="font-mono text-[8px] font-semibold tracking-wider text-zinc-400">
            km/h · {vehicle.rideMode ?? (vehicle.issEnabled ? "ISS" : "ECO")}
          </span>
        </div>

        {/* Fuel & Trip */}
        <div className="flex flex-col items-end gap-1 font-mono text-[8px] tabular-nums">
          <div className="flex items-center gap-1">
            <FuelPumpIcon className="h-2.5 w-2.5 text-zinc-400" />
            <div className="flex gap-[2px]">
              {Array.from({ length: 5 }, (_, i) => (
                <span
                  key={i}
                  className={`h-1.5 w-1.5 rounded-[1px] ${
                    i < fuelSegs
                      ? fuelPct < 20 && i === 0
                        ? "animate-pulse bg-red-400"
                        : "bg-sky-300"
                      : "bg-zinc-800"
                  }`}
                />
              ))}
            </div>
          </div>
          <span className="text-zinc-400">
            {(vehicle.tripKm ?? 1.4).toFixed(1)} km
          </span>
        </div>
      </div>

      {/* Dedicated Desktop Drive / Neutral / Reverse Selector */}
      <div className="mt-1.5 flex items-center justify-between gap-1.5 border-t border-zinc-800/90 pt-1.5">
        <div
          role="group"
          aria-label="Drive mode selector"
          className="flex items-center gap-0.5 rounded-lg bg-zinc-900 p-0.5"
        >
          {DRIVE_MODES.map((m) => {
            const active = driveMode === m;
            return (
              <button
                key={m}
                type="button"
                aria-pressed={active}
                title={m === "D" ? "Drive" : m === "N" ? "Neutral (N)" : "Reverse (R)"}
                onClick={() => onSetDriveMode(m)}
                className={`h-5 w-6 rounded font-mono text-[9.5px] font-black transition-colors ${
                  active
                    ? m === "R"
                      ? "bg-rose-500 text-white"
                      : m === "N"
                        ? "bg-amber-400 text-zinc-950"
                        : "bg-emerald-500 text-white"
                    : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                }`}
              >
                {m}
              </button>
            );
          })}
        </div>
        <span className="font-mono text-[8.5px] text-zinc-400">
          S Brake · SPACE Drift · N/R
        </span>
      </div>
    </div>
  );
}

/**
 * Ultra-slim mobile top telemetry pill (`h-9`).
 * Fits comfortably in mobile portrait and landscape without touching the road
 * or colliding with thumb pedals. Tap to preview the full OEM cluster on demand.
 */
export function MobileMotoTopPill({
  vehicle,
  clusterOpen,
  onToggleCluster,
}: {
  vehicle: WorldVehicleHudState;
  clusterOpen: boolean;
  onToggleCluster: () => void;
}) {
  const isManual = vehicle.transmission === "manual-6";
  const isYecvt = vehicle.transmission === "yecvt";
  const gear = vehicle.gear ?? 1;
  const rpm = vehicle.rpm ?? 1600;
  const redline = vehicle.redlineRpm ?? 9500;
  const rpmPct = Math.max(4, Math.min(100, Math.round((rpm / Math.max(1, redline)) * 100)));
  const isRedline = rpmPct > 84;
  const leftOn =
    (vehicle.turnSignal === "left" || vehicle.turnSignal === "hazard") &&
    Boolean(vehicle.signalBlinkOn);
  const rightOn =
    (vehicle.turnSignal === "right" || vehicle.turnSignal === "hazard") &&
    Boolean(vehicle.signalBlinkOn);

  return (
    <button
      type="button"
      onClick={onToggleCluster}
      aria-expanded={clusterOpen}
      aria-label="Toggle motorcycle gauge cluster"
      className="pointer-events-auto inline-flex h-9 items-center gap-2 rounded-full border border-zinc-600/80 bg-zinc-950/92 px-3 text-white shadow-lg backdrop-blur-sm active:scale-[0.97]"
    >
      {leftOn ? <TurnArrowIcon dir="left" active /> : null}

      <span
        className={`inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1 font-mono text-[10px] font-black tabular-nums ${
          vehicle.driveMode === "R"
            ? "bg-rose-500 text-white"
            : vehicle.driveMode === "N"
              ? "bg-amber-400 text-zinc-950"
              : vehicle.shiftLight
                ? "bg-red-500 text-white"
                : "bg-zinc-800 text-sky-300"
        }`}
      >
        {vehicle.driveMode === "R"
          ? "R"
          : vehicle.driveMode === "N"
            ? "N"
            : isManual
              ? gear === 0
                ? "N"
                : `G${gear}`
              : isYecvt
                ? `Y${vehicle.yShiftLevel ?? 0}`
                : "D"}
      </span>

      <div className="flex items-baseline gap-1 leading-none">
        <span className="font-mono text-base font-black tracking-tight tabular-nums">
          {Math.abs(Math.round(vehicle.speedKph))}
        </span>
        <span className="font-mono text-[8.5px] font-semibold text-zinc-400">
          km/h
        </span>
      </div>

      {/* Live Micro RPM Progress Bar */}
      <div className="hidden h-1.5 w-12 overflow-hidden rounded-full bg-zinc-800 xs:block sm:block">
        <div
          className={`h-full transition-[width] duration-75 ${
            isRedline ? "bg-red-500" : vehicle.vvaActive ? "bg-amber-300" : "bg-sky-400"
          }`}
          style={{ width: `${rpmPct}%` }}
        />
      </div>

      {vehicle.isDrifting ? (
        <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-500 px-1.5 py-0.5 font-mono text-[8.5px] font-black text-white">
          <Flame className="h-2.5 w-2.5" aria-hidden="true" />
          DRIFT
        </span>
      ) : (
        <Gauge
          className={`h-3.5 w-3.5 ${clusterOpen ? "text-sky-400" : "text-zinc-400"}`}
          aria-hidden="true"
        />
      )}

      {rightOn ? <TurnArrowIcon dir="right" active /> : null}
    </button>
  );
}

/**
 * Low-profile bottom-center docked cockpit gauge for landscape / touch gameplay.
 * Leaves the entire upper road & horizon unobstructed while giving a curved LED
 * tach strip, crisp tabular KM/H, machined GEAR indicator, and live lean balance bar.
 */
export function MobileBottomCockpitCluster({
  vehicle,
  clusterOpen,
  onToggleCluster,
}: {
  vehicle: WorldVehicleHudState;
  clusterOpen: boolean;
  onToggleCluster: () => void;
}) {
  const isManual = vehicle.transmission === "manual-6";
  const isYecvt = vehicle.transmission === "yecvt";
  const gear = vehicle.gear ?? 1;
  const rpm = vehicle.rpm ?? 1600;
  const redline = vehicle.redlineRpm ?? 9500;
  const leanDeg = Math.max(-35, Math.min(35, vehicle.leanDeg ?? 0));
  const leanPct = 50 + (leanDeg / 35) * 42;
  const leftOn =
    (vehicle.turnSignal === "left" || vehicle.turnSignal === "hazard") &&
    Boolean(vehicle.signalBlinkOn);
  const rightOn =
    (vehicle.turnSignal === "right" || vehicle.turnSignal === "hazard") &&
    Boolean(vehicle.signalBlinkOn);
  const gearText =
    vehicle.driveMode === "R"
      ? "R"
      : vehicle.driveMode === "N"
        ? "N"
        : isManual
          ? gear === 0
            ? "N"
            : String(gear)
          : isYecvt
            ? `Y${vehicle.yShiftLevel ?? 0}`
            : "D";

  return (
    <button
      type="button"
      onClick={onToggleCluster}
      aria-expanded={clusterOpen}
      aria-label="Toggle full motorcycle cockpit cluster"
      className="pointer-events-auto flex w-[210px] flex-col gap-1 rounded-t-2xl rounded-b-xl border border-zinc-700/85 bg-zinc-950/90 px-2.5 py-1.5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_10px_24px_rgba(0,0,0,0.5)] active:scale-[0.98]"
    >
      {/* Stepped LED Tachometer Arc Bar */}
      <SteppedTachBar
        rpm={rpm}
        minRpm={0}
        maxRpm={redline}
        segments={14}
        redFromIdx={11}
        activeColor={vehicle.vvaActive ? "bg-amber-300" : "bg-sky-400"}
      />

      {/* Core Cockpit Row: Signals + Giant Speed + Machined Gear Box */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <TurnArrowIcon dir="left" active={leftOn} />
          <HighBeamIcon active={Boolean(vehicle.highBeam)} />
        </div>

        <div className="flex items-baseline gap-1 leading-none">
          <span className="font-mono text-[22px] font-black tracking-tight tabular-nums">
            {Math.abs(Math.round(vehicle.speedKph))}
          </span>
          <span className="font-mono text-[8px] font-bold tracking-wider text-zinc-400 uppercase">
            km/h
          </span>
        </div>

        <div className="flex items-center gap-1">
          <span
            className={`inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1 font-mono text-[11px] font-black tabular-nums ${
              vehicle.driveMode === "R"
                ? "border-rose-400/70 bg-rose-500/25 text-rose-200"
                : vehicle.driveMode === "N"
                  ? "border-amber-400/70 bg-amber-400/20 text-amber-300"
                  : vehicle.shiftLight
                    ? "border-red-400 bg-red-500/30 text-red-200"
                    : "border-zinc-700 bg-zinc-900 text-sky-300"
            }`}
          >
            {gearText}
          </span>
          <TurnArrowIcon dir="right" active={rightOn} />
        </div>
      </div>

      {/* Subtle Chassis Lean Balance Track */}
      <div className="relative h-1 w-full overflow-hidden rounded-full bg-zinc-800/90">
        <span
          aria-hidden="true"
          className="absolute top-0 left-1/2 h-full w-px -translate-x-1/2 bg-zinc-600"
        />
        <span
          aria-hidden="true"
          style={{ left: `${leanPct}%` }}
          className={`absolute top-0 h-full w-3 -translate-x-1/2 rounded-full transition-[left] duration-75 ${
            vehicle.isDrifting ? "bg-amber-400" : "bg-sky-400"
          }`}
        />
      </div>
    </button>
  );
}
