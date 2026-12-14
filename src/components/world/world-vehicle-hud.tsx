"use client";

import {
  ArrowDown,
  ArrowUp,
  Bus,
  Lightbulb,
  LogOut,
  MapPin,
  Settings2,
  TriangleAlert,
  Volume2,
} from "lucide-react";
import {
  HondaClickCluster,
  HondaPcxCluster,
} from "@/components/world/moto-clusters/pcx-click-clusters";
import {
  YamahaAeroxCluster,
  YamahaNmaxCluster,
  YamahaR15Cluster,
} from "@/components/world/moto-clusters/yamaha-clusters";
import { JEEPNEY_ROUTE_STOPS } from "@/lib/world/layout";
import type { WorldVehicleHudState, WorldZoneId } from "@/lib/world/types";

interface WorldVehicleHudProps {
  vehicle: WorldVehicleHudState;
  onSelectJeepStop: (dest: WorldZoneId | "cruise") => void;
  onHonk: () => void;
  onDismount: () => void;
  onShiftGear: (delta: 1 | -1) => void;
  onToggleShiftAssist: () => void;
  onToggleFeature: () => void;
  onToggleSignal: (dir: "left" | "right" | "hazard") => void;
  onToggleHighBeam: () => void;
}

export function WorldVehicleHud({
  vehicle,
  onSelectJeepStop,
  onHonk,
  onDismount,
  onShiftGear,
  onToggleShiftAssist,
  onToggleFeature,
  onToggleSignal,
  onToggleHighBeam,
}: WorldVehicleHudProps) {
  if (vehicle.kind === "motorcycle") {
    const isManual = vehicle.transmission === "manual-6";
    const isYecvt = vehicle.transmission === "yecvt";
    const modeBtnLabel =
      vehicle.modelId === "sportsbike"
        ? vehicle.rideMode ?? "STREET"
        : vehicle.modelId === "nmax"
          ? vehicle.rideMode ?? "T-MODE"
          : vehicle.issEnabled
            ? "ISS ON"
            : "ISS OFF";

    return (
      <div className="pointer-events-none absolute right-2 bottom-16 left-2 z-30 flex justify-center md:bottom-14">
        <div className="pointer-events-auto flex w-full max-w-md flex-col gap-1.5">
          {/* Authentic Real-Life Motorcycle Instrument Cluster */}
          {vehicle.modelId === "pcx" ? (
            <HondaPcxCluster vehicle={vehicle} />
          ) : vehicle.modelId === "click160" ? (
            <HondaClickCluster vehicle={vehicle} />
          ) : vehicle.modelId === "aerox" ? (
            <YamahaAeroxCluster vehicle={vehicle} />
          ) : vehicle.modelId === "nmax" ? (
            <YamahaNmaxCluster vehicle={vehicle} />
          ) : (
            <YamahaR15Cluster vehicle={vehicle} />
          )}

          {/* Compact Handlebar Switchgear Bar (Signals, Beam, Shifter, Mode, Horn, Park) */}
          <div className="flex flex-wrap items-center justify-center gap-1 rounded-xl border border-zinc-700/80 bg-zinc-950/92 px-2 py-1.5 text-zinc-100 shadow-md">
            <button
              type="button"
              onClick={() => onToggleSignal("left")}
              title="Left Signal (Z)"
              aria-label="Left turn signal (Z)"
              className={`inline-flex h-7 items-center rounded-md border px-2 font-mono text-[10px] font-bold ${
                vehicle.turnSignal === "left"
                  ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                  : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
              }`}
            >
              ◀ Z
            </button>
            <button
              type="button"
              onClick={() => onToggleSignal("hazard")}
              title="Hazard Lights"
              aria-label="Hazard lights"
              className={`inline-flex h-7 items-center rounded-md border px-1.5 font-mono text-[10px] font-bold ${
                vehicle.turnSignal === "hazard"
                  ? "border-amber-400 bg-amber-500/20 text-amber-300"
                  : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
              }`}
            >
              <TriangleAlert className="h-3 w-3" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onToggleSignal("right")}
              title="Right Signal (C)"
              aria-label="Right turn signal (C)"
              className={`inline-flex h-7 items-center rounded-md border px-2 font-mono text-[10px] font-bold ${
                vehicle.turnSignal === "right"
                  ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                  : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
              }`}
            >
              C ▶
            </button>

            <button
              type="button"
              onClick={onToggleHighBeam}
              title="High Beam (L)"
              aria-label="Toggle high beam (L)"
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 font-mono text-[10px] font-bold ${
                vehicle.highBeam
                  ? "border-sky-400 bg-sky-500/20 text-sky-300"
                  : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
              }`}
            >
              <Lightbulb className="h-3 w-3" aria-hidden="true" />
              <span>L</span>
            </button>

            <button
              type="button"
              onClick={onToggleFeature}
              title="Toggle Mode / ISS (X)"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 font-mono text-[10px] font-bold text-zinc-200 hover:bg-zinc-800"
            >
              <Settings2 className="h-3 w-3 text-amber-400" aria-hidden="true" />
              <span>{modeBtnLabel}</span>
            </button>

            {isManual || isYecvt ? (
              <>
                <button
                  type="button"
                  onClick={() => onShiftGear(-1)}
                  title={isManual ? "Downshift (Q)" : "Y-Shift Boost (Q)"}
                  className="inline-flex h-7 items-center gap-0.5 rounded-md border border-amber-500/50 bg-amber-500/15 px-2 font-mono text-[10px] font-bold text-amber-300 hover:bg-amber-500/25"
                >
                  <ArrowDown className="h-3 w-3" aria-hidden="true" />
                  <span>{isManual ? "Q" : "Y-S+"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onShiftGear(1)}
                  title={isManual ? "Upshift (E)" : "Relax Y-Shift (E)"}
                  className="inline-flex h-7 items-center gap-0.5 rounded-md border border-sky-500/50 bg-sky-500/15 px-2 font-mono text-[10px] font-bold text-sky-300 hover:bg-sky-500/25"
                >
                  <ArrowUp className="h-3 w-3" aria-hidden="true" />
                  <span>{isManual ? "E" : "Y-S-"}</span>
                </button>
              </>
            ) : null}

            {isManual ? (
              <button
                type="button"
                onClick={onToggleShiftAssist}
                title="Toggle Manual / Auto Shift (G)"
                className="inline-flex h-7 items-center rounded-md border border-zinc-700 bg-zinc-900 px-2 font-mono text-[10px] font-bold text-sky-300 hover:bg-zinc-800"
              >
                {vehicle.autoShift ? "AUTO" : "MAN"}
              </button>
            ) : null}

            <button
              type="button"
              onClick={onHonk}
              title="Horn (H)"
              aria-label="Honk horn (H)"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2 font-mono text-[10px] font-semibold text-zinc-200 hover:bg-zinc-800"
            >
              <Volume2 className="h-3 w-3 text-sky-400" aria-hidden="true" />
              <span>H</span>
            </button>
            <button
              type="button"
              onClick={onDismount}
              title="Park Bike (F)"
              aria-label="Park motorcycle (F)"
              className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2.5 font-mono text-[10px] font-bold text-primary-foreground hover:opacity-90"
            >
              <LogOut className="h-3 w-3" aria-hidden="true" />
              <span>Park (F)</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute right-3 bottom-16 left-3 z-30 flex justify-center md:bottom-14">
      <div className="pointer-events-auto w-full max-w-xl rounded-xl border border-border bg-surface/96 p-2.5 text-foreground shadow-[var(--shadow-popover)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Bus className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold tracking-tight text-foreground">
                  BAYAN Jeepney
                </span>
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-amber-700 dark:text-amber-300">
                  {vehicle.jeepDestinationId === "cruise"
                    ? "CRUISING"
                    : `${vehicle.jeepDistanceRemainingM ?? 0}m`}
                </span>
              </div>
              <div className="font-mono text-[10.5px] text-muted-foreground">
                {vehicle.sublabel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onHonk}
              aria-label="Jeepney airhorn (H)"
              title="Horn (H)"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-canvas px-2 font-mono text-[11px] font-medium text-foreground hover:bg-subtle"
            >
              <Volume2 className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              <span>Pot-Pot</span>
            </button>
            <button
              type="button"
              onClick={onDismount}
              aria-label="Call Para Po and get off Jeepney (P or F)"
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-red-600 px-3 font-mono text-[11px] font-semibold text-white hover:bg-red-700"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Para Po! (P)</span>
            </button>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-1 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => onSelectJeepStop("cruise")}
            className={`shrink-0 rounded-md border px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
              vehicle.jeepDestinationId === "cruise"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-canvas text-muted-foreground hover:bg-subtle hover:text-foreground"
            }`}
          >
            Cruise Ring
          </button>
          {JEEPNEY_ROUTE_STOPS.map((stop) => {
            const active = vehicle.jeepDestinationId === stop.id;
            return (
              <button
                key={stop.id}
                type="button"
                onClick={() => onSelectJeepStop(stop.id)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] font-medium transition-colors ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-canvas text-foreground hover:bg-subtle"
                }`}
              >
                <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                <span>{stop.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
