"use client";

import { useState } from "react";
import {
  AbsIcon,
  EngineMilIcon,
  FuelPumpIcon,
  getShortClockText,
  HighBeamIcon,
  IssIcon,
  TcsIcon,
  TurnArrowIcon,
  YConnectClusterIcons,
} from "@/components/world/moto-clusters/cluster-icons";
import {
  SteppedTachBar,
  YamahaR15Cluster,
} from "@/components/world/moto-clusters/yamaha-r15-cluster";
import type { WorldVehicleHudState } from "@/lib/world/types";

export { YamahaR15Cluster };

interface ClusterProps {
  vehicle: WorldVehicleHudState;
  compact?: boolean;
}

/**
 * Near 1:1 Yamaha Aerox 155 Connected 5.8" Inverted Blue-Black Sports LCD:
 * flanking side telltale pods, full-width 20-seg RPM bar (2-4-6-8-10 x1000 r/min),
 * Y-Connect phone/mail/battery icons, bright VVA pill @ 6,000 RPM, italic km/h & 6-bar FUEL.
 */
export function YamahaAeroxCluster({ vehicle, compact = false }: ClusterProps) {
  const [infoIdx, setInfoIdx] = useState(0);
  const leftOn =
    (vehicle.turnSignal === "left" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rightOn =
    (vehicle.turnSignal === "right" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rpm = vehicle.rpm ?? 1700;
  const redline = vehicle.redlineRpm ?? 9500;
  const fuelPct = vehicle.fuelPct ?? 86;
  const fuelSegs = Math.max(1, Math.round((fuelPct / 100) * 6));
  const clockText = getShortClockText();

  const bottomText =
    infoIdx === 0
      ? `TRIP ${(vehicle.tripKm ?? 1.4).toFixed(1)} km`
      : infoIdx === 1
        ? `ODO ${Math.round(vehicle.odoKm ?? 3186)} km`
        : infoIdx === 2
          ? `AVG ${(vehicle.kmPerL ?? 42.5).toFixed(1)} km/L`
          : `BATT ${(vehicle.batteryV ?? 14.1).toFixed(1)}V`;

  return (
    <div
      className={`relative overflow-hidden rounded-[22px] border-2 border-zinc-600/85 bg-[#0C0E13] text-slate-100 shadow-2xl ${
        compact ? "px-2 py-1.5" : "px-3 py-2"
      }`}
    >
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
        <div className="flex flex-col items-center gap-1.5">
          <TurnArrowIcon dir="left" active={leftOn} />
          <EngineMilIcon dim />
          <AbsIcon active={vehicle.speedKph < 10} />
          <TcsIcon enabled={vehicle.tcsEnabled} intervening={vehicle.tcsIntervening} />
        </div>

        <div
          onClick={() => setInfoIdx((i) => (i + 1) % 4)}
          className="cursor-pointer rounded-xl border border-cyan-400/35 bg-[#04142E] px-2.5 py-1.5 shadow-inner"
          title="Tap LCD to cycle ODO / TRIP / AVG / BATT"
        >
          <div className="mb-[2px] flex justify-between font-mono text-[6.5px] text-cyan-300/75 tabular-nums">
            <span>0</span>
            <span>2</span>
            <span>4</span>
            <span>6</span>
            <span>8</span>
            <span className="font-bold text-red-400">10 x1000</span>
          </div>
          <SteppedTachBar
            rpm={rpm}
            minRpm={0}
            maxRpm={redline}
            segments={20}
            redFromIdx={16}
            vvaIdx={12}
            activeColor="bg-cyan-300"
          />

          <div className="mt-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="flex flex-col gap-1 font-mono">
              <YConnectClusterIcons />
              <div className="flex items-center gap-1">
                <FuelPumpIcon className="h-2.5 w-2.5 text-cyan-300" />
                <div className="flex gap-[2px]">
                  {Array.from({ length: 6 }, (_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 w-1.5 rounded-[1px] ${
                        i < fuelSegs
                          ? fuelPct < 18 && i === 0
                            ? "animate-pulse bg-red-400"
                            : "bg-cyan-300"
                          : "bg-white/12"
                      }`}
                    />
                  ))}
                </div>
              </div>
              <span className="text-[7.5px] text-cyan-200/80 tabular-nums">{bottomText}</span>
            </div>

            <div className="flex flex-col items-center leading-none">
              <span
                className={`font-mono italic font-black tracking-tight text-white tabular-nums ${
                  compact ? "text-[28px]" : "text-[34px]"
                }`}
              >
                {Math.abs(Math.round(vehicle.speedKph))}
              </span>
              <span className="font-mono text-[8px] font-bold tracking-widest text-cyan-300/85">
                km/h
              </span>
            </div>

            <div className="flex flex-col items-end gap-0.5 font-mono">
              <span className="text-[8px] text-cyan-200/80 tabular-nums">{clockText}</span>
              <span
                className={`rounded px-1.5 py-0.5 text-[9px] font-black tracking-wider transition-colors ${
                  vehicle.vvaActive
                    ? "bg-cyan-300 text-slate-950 shadow-[0_0_8px_#67e8f9]"
                    : "border border-cyan-400/25 text-cyan-400/35"
                }`}
              >
                VVA
              </span>
              <span className="text-[7px] font-bold tracking-wider text-cyan-300/75">AEROX 155</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <TurnArrowIcon dir="right" active={rightOn} />
          <HighBeamIcon active={Boolean(vehicle.highBeam)} />
          <IssIcon enabled={vehicle.issEnabled} standby={vehicle.issStandby} />
        </div>
      </div>
    </div>
  );
}

/**
 * Near 1:1 Yamaha NMAX 155 Tech MAX "Turbo" (2024-2025) Dual-Tier Cockpit:
 * - Upper Negative Monochrome LCD: Speed, Fuel, Clock, ECO, VVA & Telltales
 * - Lower 4.2" Full-Color TFT: T-MODE / S-MODE, 3-Level Y-Shift Turbo Chevrons,
 *   live RPM bar & Garmin Street Cross District Navigation Tile!
 */
export function YamahaNmaxCluster({ vehicle, compact = false }: ClusterProps) {
  const leftOn =
    (vehicle.turnSignal === "left" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rightOn =
    (vehicle.turnSignal === "right" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rpm = vehicle.rpm ?? 1650;
  const redline = vehicle.redlineRpm ?? 9500;
  const yShift = vehicle.yShiftLevel ?? 0;
  const isSport = vehicle.rideMode === "S-MODE";
  const fuelSegs = Math.max(1, Math.round(((vehicle.fuelPct ?? 86) / 100) * 6));
  const clockText = getShortClockText();

  return (
    <div
      className={`relative overflow-hidden rounded-[22px] border-2 border-slate-500/80 bg-[#0B0D12] text-slate-100 shadow-2xl ${
        compact ? "px-2.5 py-1.5" : "px-3 py-2"
      }`}
    >
      <div className="rounded-xl border border-slate-500/30 bg-[#060E1B] px-2.5 py-1">
        <div className="flex items-center justify-between gap-2">
          <TurnArrowIcon dir="left" active={leftOn} />
          <div className="flex items-center gap-2 font-mono text-[8px]">
            <TcsIcon enabled={vehicle.tcsEnabled} intervening={vehicle.tcsIntervening} />
            <AbsIcon active={vehicle.speedKph < 10} />
            <HighBeamIcon active={Boolean(vehicle.highBeam)} />
            <IssIcon enabled={vehicle.issEnabled} standby={vehicle.issStandby} />
          </div>
          <TurnArrowIcon dir="right" active={rightOn} />
        </div>

        <div className="mt-0.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="flex flex-col gap-0.5 font-mono text-[8px]">
            <div className="flex items-center gap-1">
              <FuelPumpIcon className="h-2.5 w-2.5 text-sky-300" />
              <div className="flex gap-[2px]">
                {Array.from({ length: 6 }, (_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 w-1.5 rounded-[1px] ${i < fuelSegs ? "bg-sky-300" : "bg-white/12"}`}
                  />
                ))}
              </div>
            </div>
            <span className={vehicle.speedKph < 60 && !isSport ? "font-bold text-emerald-300" : "text-slate-500"}>
              ECO {vehicle.speedKph < 60 && !isSport ? "ON" : "—"}
            </span>
          </div>

          <div className="flex items-baseline gap-1 leading-none">
            <span
              className={`font-mono font-black tracking-tight text-white tabular-nums ${
                compact ? "text-[24px]" : "text-[30px]"
              }`}
            >
              {Math.abs(Math.round(vehicle.speedKph))}
            </span>
            <span className="font-mono text-[8px] text-slate-400">km/h</span>
          </div>

          <div className="flex flex-col items-end font-mono text-[8px] tabular-nums">
            <span className="text-slate-300">{clockText}</span>
            <span
              className={`rounded px-1 text-[8px] font-black ${
                vehicle.vvaActive ? "bg-sky-300 text-slate-950" : "text-slate-600"
              }`}
            >
              VVA
            </span>
          </div>
        </div>
      </div>

      <div
        className={`mt-1.5 rounded-xl border px-2.5 py-1.5 ${
          isSport
            ? "border-red-500/45 bg-gradient-to-r from-[#1A080C] via-[#100A14] to-[#0B1220]"
            : "border-sky-400/35 bg-gradient-to-r from-[#071830] via-[#0B1424] to-[#081A24]"
        }`}
      >
        <SteppedTachBar
          rpm={rpm}
          minRpm={0}
          maxRpm={redline}
          segments={18}
          redFromIdx={15}
          vvaIdx={11}
          activeColor={isSport ? "bg-amber-400" : "bg-sky-400"}
        />

        <div className="mt-1.5 grid grid-cols-[1fr_auto] items-center gap-2 font-mono">
          <div className="flex items-center gap-2">
            <span
              className={`rounded px-1.5 py-0.5 text-[9px] font-black tracking-wider ${
                isSport ? "bg-red-500 text-white" : "bg-sky-500 text-slate-950"
              }`}
            >
              {isSport ? "S-MODE" : "T-MODE"}
            </span>
            <div className="flex items-center gap-0.5">
              <span className="mr-0.5 text-[7.5px] font-bold text-slate-400">Y-SHIFT</span>
              {[1, 2, 3].map((lvl) => (
                <span
                  key={lvl}
                  className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-[3px] text-[8px] font-black ${
                    yShift >= lvl
                      ? "bg-amber-400 text-slate-950 shadow-[0_0_6px_#fbbf24]"
                      : "bg-white/10 text-slate-500"
                  }`}
                >
                  {lvl}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 rounded-md border border-emerald-400/30 bg-emerald-950/60 px-2 py-0.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <div className="flex flex-col leading-tight">
              <span className="text-[6.5px] font-bold tracking-wider text-emerald-300/80">
                GARMIN NAV
              </span>
              <span className="max-w-[104px] truncate text-[8px] font-bold text-white">
                {vehicle.districtName ?? "OJT Island"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
