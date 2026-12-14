"use client";

import { useState } from "react";
import {
  AbsIcon,
  EngineMilIcon,
  FuelPumpIcon,
  getShortClockText,
  HighBeamIcon,
  IssIcon,
  SmartKeyIcon,
  TcsIcon,
  TurnArrowIcon,
} from "@/components/world/moto-clusters/cluster-icons";
import type { WorldVehicleHudState } from "@/lib/world/types";

interface ClusterProps {
  vehicle: WorldVehicleHudState;
  compact?: boolean;
}

function SegBar({
  count,
  active,
  activeClass,
  lowFlash,
}: {
  count: number;
  active: number;
  activeClass: string;
  lowFlash?: boolean;
}) {
  return (
    <div className="flex items-end gap-[2px]">
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={`h-2 w-1.5 rounded-[1px] transition-colors ${
            i < active
              ? lowFlash && i === 0
                ? "animate-pulse bg-red-400"
                : activeClass
              : "bg-sky-200/12"
          }`}
        />
      ))}
    </div>
  );
}

/**
 * Near 1:1 Honda PCX 160 (2024-2025) Wide Wing Negative-LCD Instrument Cluster:
 * sculpted trapezoidal dark-chrome outer wing bezel with flanking left & right
 * telltale lamp wings, central negative blue-black LCD (clock, giant km/h,
 * 8-segment FUEL bar, toggleable TOTAL/TRIP/AVG via SEL button, V-BELT/HSTC).
 */
export function HondaPcxCluster({ vehicle, compact = false }: ClusterProps) {
  const [midPage, setMidPage] = useState<"TRIP" | "TOTAL" | "AVG">("TRIP");
  const leftOn =
    (vehicle.turnSignal === "left" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rightOn =
    (vehicle.turnSignal === "right" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const fuelPct = vehicle.fuelPct ?? 86;
  const fuelSegs = Math.max(1, Math.round((fuelPct / 100) * 8));
  const clockText = getShortClockText();

  const cycleMid = () =>
    setMidPage((p) => (p === "TRIP" ? "TOTAL" : p === "TOTAL" ? "AVG" : "TRIP"));

  return (
    <div
      className={`relative overflow-hidden rounded-[26px] border-2 border-zinc-500/80 bg-[#0D0F14] text-slate-100 shadow-2xl ${
        compact ? "px-2.5 py-1.5" : "px-3.5 py-2"
      }`}
    >
      {/* Flanking Indicator Wings + Central Wide Negative LCD (authentic PCX 160 silhouette!) */}
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
        {/* Left Wing Lamp Pod */}
        <div className="flex flex-col items-center justify-between gap-1.5 py-0.5">
          <TurnArrowIcon dir="left" active={leftOn} />
          <TcsIcon enabled={vehicle.tcsEnabled} intervening={vehicle.tcsIntervening} />
          <AbsIcon active={vehicle.speedKph < 10} />
          <EngineMilIcon dim />
        </div>

        {/* Central Wide Negative Blue-Black LCD */}
        <div className="rounded-xl border border-sky-400/25 bg-[#050E22] px-3 py-1.5 shadow-inner">
          <div className="flex items-center justify-between font-mono text-[8.5px] text-sky-300/80 tabular-nums">
            <span>{clockText}</span>
            <span className="font-bold tracking-wider text-sky-200/90">HONDA · PCX 160</span>
            <span className={vehicle.issStandby ? "animate-pulse text-emerald-300" : "text-sky-300/65"}>
              {vehicle.issStandby ? "IDLE STOP" : "V-BELT OK"}
            </span>
          </div>

          <div className="mt-1 grid grid-cols-[1fr_auto_1fr] items-end gap-2">
            <div className="flex flex-col gap-0.5 font-mono">
              <div className="flex items-center gap-1 text-[8px] text-sky-300/80">
                <FuelPumpIcon className="h-2.5 w-2.5 text-sky-300" />
                <span>E</span>
                <span className="ml-auto">F</span>
              </div>
              <SegBar count={8} active={fuelSegs} activeClass="bg-sky-300" lowFlash={fuelPct < 18} />
            </div>

            <div className="flex flex-col items-center leading-none">
              <span
                className={`font-mono font-black tracking-tight text-sky-50 tabular-nums ${
                  compact ? "text-[28px]" : "text-[34px]"
                }`}
              >
                {Math.abs(Math.round(vehicle.speedKph))}
              </span>
              <span className="font-mono text-[8.5px] font-semibold tracking-widest text-sky-300/80">
                km/h
              </span>
            </div>

            <div className="flex flex-col items-end font-mono text-[8.5px] tabular-nums">
              <span className="text-[7.5px] text-sky-400/75">{midPage}</span>
              <span className="font-bold text-sky-100">
                {midPage === "TRIP"
                  ? `${(vehicle.tripKm ?? 1.4).toFixed(1)} km`
                  : midPage === "TOTAL"
                    ? `${Math.round(vehicle.odoKm ?? 4218)} km`
                    : `${(vehicle.kmPerL ?? 45.2).toFixed(1)} km/L`}
              </span>
              <span className="text-[8px] text-emerald-300/85">
                AVG {(vehicle.kmPerL ?? 45.2).toFixed(1)}
              </span>
            </div>
          </div>
        </div>

        {/* Right Wing Lamp Pod */}
        <div className="flex flex-col items-center justify-between gap-1.5 py-0.5">
          <TurnArrowIcon dir="right" active={rightOn} />
          <HighBeamIcon active={Boolean(vehicle.highBeam)} />
          <IssIcon enabled={vehicle.issEnabled} standby={vehicle.issStandby} />
          <SmartKeyIcon active />
        </div>
      </div>

      {/* Physical Lower Rubber SEL / SET Bezel Buttons */}
      <div className="mt-1 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={cycleMid}
          className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-[1px] font-mono text-[7.5px] font-bold tracking-widest text-zinc-400 hover:text-white"
        >
          SEL
        </button>
        <span className="font-mono text-[7.5px] tracking-widest text-zinc-600">eSP+ 4V</span>
        <button
          type="button"
          onClick={cycleMid}
          className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-[1px] font-mono text-[7.5px] font-bold tracking-widest text-zinc-400 hover:text-white"
        >
          SET
        </button>
      </div>
    </div>
  );
}

/**
 * Near 1:1 Honda Click 160 (Vario 160) Angular Full-Digital Negative Blue LCD Panel:
 * contoured top LED brow (Turn, High Beam, PGM-FI, Smart Key, ISS, ABS),
 * deep royal-blue LCD with 6-bar vertical/stepped FUEL gauge, crisp digital km/h,
 * live 0-80 km/L instant economy bar graph, 14.1V battery readout & SEL/SET buttons.
 */
export function HondaClickCluster({ vehicle, compact = false }: ClusterProps) {
  const [midMode, setMidMode] = useState<"BATT" | "TOTAL" | "TRIP">("BATT");
  const leftOn =
    (vehicle.turnSignal === "left" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rightOn =
    (vehicle.turnSignal === "right" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const fuelPct = vehicle.fuelPct ?? 86;
  const fuelSegs = Math.max(1, Math.round((fuelPct / 100) * 6));
  const instantKmL = vehicle.kmPerL ?? 46;
  const ecoBars = Math.max(1, Math.min(10, Math.round((instantKmL / 80) * 10)));
  const clockText = getShortClockText();

  const cycleMode = () =>
    setMidMode((m) => (m === "BATT" ? "TOTAL" : m === "TOTAL" ? "TRIP" : "BATT"));

  return (
    <div
      className={`relative overflow-hidden rounded-[20px] border-2 border-zinc-600/85 bg-[#101218] text-slate-100 shadow-2xl ${
        compact ? "px-2.5 py-1.5" : "px-3.5 py-2"
      }`}
    >
      {/* Top Contoured Indicator Brow */}
      <div className="mb-1 flex items-center justify-between gap-2 px-1">
        <TurnArrowIcon dir="left" active={leftOn} />
        <div className="flex items-center gap-2">
          <HighBeamIcon active={Boolean(vehicle.highBeam)} />
          <EngineMilIcon dim />
          <SmartKeyIcon active />
          <IssIcon enabled={vehicle.issEnabled} standby={vehicle.issStandby} />
          <AbsIcon active={vehicle.speedKph < 10} />
        </div>
        <TurnArrowIcon dir="right" active={rightOn} />
      </div>

      {/* Deep Royal-Blue Negative LCD Face */}
      <div className="rounded-xl border border-blue-400/30 bg-[#06183A] px-3 py-1.5 shadow-inner">
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3">
          {/* Left Vertical 6-Segment Fuel Meter */}
          <div className="flex flex-col items-center gap-[2px] font-mono">
            <span className="text-[7px] font-bold text-cyan-200/80">F</span>
            {Array.from({ length: 6 }, (_, idx) => {
              const segIdx = 5 - idx;
              const lit = segIdx < fuelSegs;
              return (
                <span
                  key={idx}
                  className={`h-1.5 w-3.5 rounded-[1px] ${
                    lit
                      ? fuelPct < 18 && segIdx === 0
                        ? "animate-pulse bg-red-400"
                        : "bg-cyan-300"
                      : "bg-cyan-200/12"
                  }`}
                />
              );
            })}
            <div className="flex items-center gap-0.5 text-[7px] text-cyan-200/80">
              <FuelPumpIcon className="h-2 w-2" />
              <span>E</span>
            </div>
          </div>

          {/* Center Giant Digital KPH + Live 0..80 km/L Economy Bar */}
          <div className="flex flex-col items-center">
            <div className="flex items-baseline gap-1 leading-none">
              <span
                className={`font-mono font-black tracking-tight text-white tabular-nums ${
                  compact ? "text-[28px]" : "text-[34px]"
                }`}
              >
                {Math.abs(Math.round(vehicle.speedKph))}
              </span>
              <span className="font-mono text-[8.5px] font-semibold text-blue-200/80">km/h</span>
            </div>

            <div className="mt-1 w-full max-w-[138px]">
              <div className="mb-[2px] flex justify-between font-mono text-[6.5px] text-blue-300/75">
                <span>0</span>
                <span>20</span>
                <span>40</span>
                <span>60</span>
                <span>80 km/L</span>
              </div>
              <div className="flex gap-[2px]">
                {Array.from({ length: 10 }, (_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 flex-1 rounded-[1px] ${
                      i < ecoBars ? "bg-emerald-300" : "bg-blue-200/12"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right Clock, Voltage / Total / Trip & AVG km/L */}
          <div className="flex flex-col items-end gap-0.5 font-mono text-[8.5px] tabular-nums">
            <span className="text-blue-200/90">{clockText}</span>
            <span className="font-bold text-cyan-200">
              {midMode === "BATT"
                ? `${(vehicle.batteryV ?? 14.1).toFixed(1)} V`
                : midMode === "TOTAL"
                  ? `ODO ${Math.round(vehicle.odoKm ?? 5642)}`
                  : `TRIP ${(vehicle.tripKm ?? 1.4).toFixed(1)}`}
            </span>
            <span className="text-[7.5px] text-emerald-300/85">AVG {instantKmL.toFixed(1)}</span>
            <span className="text-[7px] font-bold tracking-wider text-blue-300/70">CLICK 160</span>
          </div>
        </div>
      </div>

      {/* Physical SEL / SET Buttons */}
      <div className="mt-1 flex items-center justify-center gap-5">
        <button
          type="button"
          onClick={cycleMode}
          className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-[1px] font-mono text-[7.5px] font-bold text-zinc-400 hover:text-white"
        >
          SELECT
        </button>
        <button
          type="button"
          onClick={cycleMode}
          className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-[1px] font-mono text-[7.5px] font-bold text-zinc-400 hover:text-white"
        >
          SET
        </button>
      </div>
    </div>
  );
}
