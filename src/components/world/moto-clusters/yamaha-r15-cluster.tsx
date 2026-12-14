"use client";

import {
  AbsIcon,
  formatLapTime,
  FuelPumpIcon,
  getShortClockText,
  HighBeamIcon,
  TcsIcon,
  TurnArrowIcon,
  YConnectClusterIcons,
} from "@/components/world/moto-clusters/cluster-icons";
import type { WorldVehicleHudState } from "@/lib/world/types";

export function SteppedTachBar({
  rpm,
  minRpm,
  maxRpm,
  segments,
  redFromIdx,
  vvaIdx,
  activeColor,
}: {
  rpm: number;
  minRpm: number;
  maxRpm: number;
  segments: number;
  redFromIdx: number;
  vvaIdx?: number;
  activeColor: string;
}) {
  const norm = Math.max(0, Math.min(1, (rpm - minRpm) / Math.max(1, maxRpm - minRpm)));
  const lit = Math.round(norm * segments);
  return (
    <div className="flex items-end gap-[2px]">
      {Array.from({ length: segments }, (_, i) => {
        const isLit = i < lit;
        const isRed = i >= redFromIdx;
        const isVvaMark = vvaIdx !== undefined && i === vvaIdx;
        const h = i < 4 ? "h-1.5" : i < 10 ? "h-2" : "h-2.5";
        return (
          <span
            key={i}
            className={`${h} flex-1 rounded-[1px] transition-colors ${
              isLit
                ? isRed
                  ? "bg-red-500"
                  : activeColor
                : isRed
                  ? "bg-red-950/70"
                  : isVvaMark
                    ? "bg-amber-400/35"
                    : "bg-white/12"
            }`}
          />
        );
      })}
    </div>
  );
}

/**
 * Near 1:1 Yamaha YZF-R15M / R15 V4 R1-Inspired Full-Color MotoGP TFT Cluster:
 * - Centered top white Shift-Timing LED lamp (flashes past 10,200 RPM!)
 * - TRUE STREET Mode (0..12K tach, Gear Box, QS/VVA/TCS, Fuel, Y-Connect, Trip)
 * - TRUE TRACK Mode (shifted 6..12K VVA powerband tach, Live Lap Timer, Throttle %, Lean°)
 */
export function YamahaR15Cluster({
  vehicle,
  compact = false,
}: {
  vehicle: WorldVehicleHudState;
  compact?: boolean;
}) {
  const leftOn =
    (vehicle.turnSignal === "left" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rightOn =
    (vehicle.turnSignal === "right" || vehicle.turnSignal === "hazard") && Boolean(vehicle.signalBlinkOn);
  const rpm = vehicle.rpm ?? 1500;
  const redline = vehicle.redlineRpm ?? 11500;
  const gear = vehicle.gear ?? 1;
  const isTrack = vehicle.rideMode === "TRACK";
  const fuelSegs = Math.max(1, Math.round(((vehicle.fuelPct ?? 86) / 100) * 6));
  const clockText = getShortClockText();

  return (
    <div
      className={`relative overflow-hidden rounded-[22px] border-2 border-zinc-500/85 bg-[#090A0E] text-white shadow-2xl ${
        compact ? "px-2.5 py-1.5" : "px-3.5 py-2"
      }`}
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <TurnArrowIcon dir="left" active={leftOn} />
          <AbsIcon active={vehicle.speedKph < 10} />
          <TcsIcon enabled={vehicle.tcsEnabled} intervening={vehicle.tcsIntervening} />
        </div>

        <span
          className={`inline-block h-2.5 w-8 rounded-full border transition-colors ${
            vehicle.shiftLight
              ? "border-white bg-white shadow-[0_0_12px_#fff]"
              : "border-zinc-700 bg-zinc-900"
          }`}
          title="Shift Timing Indicator (>10,200 RPM)"
        />

        <div className="flex items-center gap-1.5">
          <span
            className={`font-mono text-[8.5px] font-black ${
              gear === 0 ? "text-emerald-400" : "text-zinc-700"
            }`}
          >
            N
          </span>
          <HighBeamIcon active={Boolean(vehicle.highBeam)} />
          <TurnArrowIcon dir="right" active={rightOn} />
        </div>
      </div>

      <div className="rounded-xl border border-zinc-700/90 bg-[#050609] px-2.5 py-1.5 shadow-inner">
        <div className="mb-[2px] flex justify-between font-mono text-[6.5px] text-zinc-400 tabular-nums">
          {isTrack ? (
            <>
              <span>6</span>
              <span>7</span>
              <span className="text-amber-300">8</span>
              <span>9</span>
              <span>10</span>
              <span className="font-bold text-red-500">11.5K TRACK</span>
            </>
          ) : (
            <>
              <span>0</span>
              <span>2</span>
              <span>4</span>
              <span>6</span>
              <span>8</span>
              <span>10</span>
              <span className="font-bold text-red-500">11.5K</span>
            </>
          )}
        </div>

        <SteppedTachBar
          rpm={rpm}
          minRpm={isTrack ? 6000 : 0}
          maxRpm={redline}
          segments={24}
          redFromIdx={20}
          vvaIdx={isTrack ? 6 : 15}
          activeColor={isTrack ? "bg-amber-300" : "bg-white"}
        />

        <div className="mt-1.5 grid grid-cols-[auto_1fr_auto] items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <div className="flex h-11 w-10 flex-col items-center justify-center rounded-md border border-zinc-600 bg-zinc-900 font-mono leading-none">
              <span className="text-[6.5px] font-bold tracking-wider text-zinc-400">GEAR</span>
              <span
                className={`text-[24px] font-black ${
                  gear === 0 ? "text-emerald-400" : vehicle.shiftLight ? "text-red-400" : "text-white"
                }`}
              >
                {gear === 0 ? "N" : gear}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 font-mono text-[7.5px]">
              <span className="rounded bg-sky-500/20 px-1 py-[1px] font-black text-sky-300">
                QS {vehicle.autoShift ? "AUTO" : "MAN"}
              </span>
              <span
                className={`rounded px-1 py-[1px] font-black ${
                  vehicle.vvaActive
                    ? "bg-amber-400 text-zinc-950"
                    : "bg-zinc-800/90 text-zinc-500"
                }`}
              >
                VVA
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center leading-none">
            <span
              className={`font-mono font-black tracking-tight text-white tabular-nums ${
                compact ? "text-[28px]" : "text-[34px]"
              }`}
            >
              {Math.abs(Math.round(vehicle.speedKph))}
            </span>
            {isTrack ? (
              <span className="mt-0.5 font-mono text-[8px] font-bold text-amber-300 tabular-nums">
                LAP {formatLapTime(vehicle.lapSec ?? 0)}
                {vehicle.bestLapSec != null ? ` · B ${formatLapTime(vehicle.bestLapSec)}` : ""}
              </span>
            ) : (
              <span className="mt-0.5 font-mono text-[8px] tracking-widest text-zinc-400">
                km/h · STREET
              </span>
            )}
          </div>

          {isTrack ? (
            <div className="flex flex-col items-end gap-0.5 font-mono text-[8px] tabular-nums">
              <span className="font-black text-amber-300">YZF-R15M</span>
              <div className="flex items-center gap-1">
                <span className="text-[7px] text-zinc-400">THR</span>
                <div className="h-1.5 w-10 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full bg-emerald-400"
                    style={{ width: `${vehicle.throttlePct ?? 0}%` }}
                  />
                </div>
              </div>
              <span className="text-zinc-300">LEAN {vehicle.leanDeg ?? 0}°</span>
            </div>
          ) : (
            <div className="flex flex-col items-end gap-0.5 font-mono text-[8px] tabular-nums">
              <div className="flex items-center gap-1.5">
                <YConnectClusterIcons />
                <span className="text-zinc-300">{clockText}</span>
              </div>
              <div className="flex items-center gap-1">
                <FuelPumpIcon className="h-2 w-2 text-zinc-400" />
                <div className="flex gap-[1.5px]">
                  {Array.from({ length: 6 }, (_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 w-1.5 rounded-[1px] ${i < fuelSegs ? "bg-white" : "bg-zinc-800"}`}
                    />
                  ))}
                </div>
              </div>
              <span className="text-zinc-400">TRIP {(vehicle.tripKm ?? 1.4).toFixed(1)} km</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
