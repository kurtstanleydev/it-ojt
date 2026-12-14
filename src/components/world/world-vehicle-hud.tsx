"use client";

import { Bike, Bus, LogOut, MapPin, Volume2 } from "lucide-react";
import { JEEPNEY_ROUTE_STOPS } from "@/lib/world/layout";
import type { WorldVehicleHudState, WorldZoneId } from "@/lib/world/types";

interface WorldVehicleHudProps {
  vehicle: WorldVehicleHudState;
  onSelectJeepStop: (dest: WorldZoneId | "cruise") => void;
  onHonk: () => void;
  onDismount: () => void;
}

export function WorldVehicleHud({
  vehicle,
  onSelectJeepStop,
  onHonk,
  onDismount,
}: WorldVehicleHudProps) {
  if (vehicle.kind === "motorcycle") {
    return (
      <div className="pointer-events-none absolute right-3 bottom-16 left-3 z-30 flex justify-center md:bottom-14">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-xl border border-border bg-surface/96 px-3 py-2 text-foreground shadow-[var(--shadow-popover)]">
          <div className="flex items-center gap-2 border-r border-border pr-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary/12 text-primary">
              <Bike className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <div className="text-xs font-semibold text-foreground">{vehicle.label}</div>
              <div className="font-mono text-[10px] text-muted-foreground">{vehicle.sublabel}</div>
            </div>
          </div>

          <div className="flex items-baseline gap-1 px-1 font-mono tabular-nums">
            <span className="text-base font-bold text-foreground">{vehicle.speedKph}</span>
            <span className="text-[10px] font-medium text-muted-foreground">KPH</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onHonk}
              aria-label="Honk motorcycle horn (H)"
              title="Horn (H)"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-canvas px-2.5 font-mono text-[11px] font-medium text-foreground hover:bg-subtle"
            >
              <Volume2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Horn</span>
            </button>
            <button
              type="button"
              onClick={onDismount}
              aria-label="Park motorcycle (F)"
              title="Park Bike (F)"
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-2.5 font-mono text-[11px] font-semibold text-primary-foreground hover:opacity-90"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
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
