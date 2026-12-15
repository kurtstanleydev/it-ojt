"use client";

import { Bike, Bus, Coins, Flame, MapPin, Sparkles, Volume2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  JEEPNEY_ROUTE_STOPS,
  MOTO_BAY_STALLS,
  pickOjtFortune,
} from "@/lib/world/layout";
import { MOTORCYCLE_MODEL_SPECS } from "@/lib/world/outdoors/motorcycle-profiles";
import type { WorldSoundscape, WorldZoneId } from "@/lib/world/types";

const SHOWCASE_BIKES = MOTO_BAY_STALLS.filter(
  (s) => s.bayLabel === "Bayan Moto Bay" || s.bayLabel === "OJT-TODA Terminal",
);

interface WorldOutdoorStationPanelProps {
  mode: "campfire" | "fountain" | "jeepney-stop";
  soundscape: WorldSoundscape;
  wishCount: number;
  onSitCampfire: () => void;
  onToastMarshmallow: () => void;
  onEnableCampfireAudio: () => void;
  onTossCoin: (fortune: string) => void;
  onShuttleRide?: (zoneId: WorldZoneId | "cruise", label: string) => void;
  onMountBike?: (bikeId: string, label: string) => void;
  onClose: () => void;
}

export function WorldOutdoorStationPanel({
  mode,
  soundscape,
  wishCount,
  onSitCampfire,
  onToastMarshmallow,
  onEnableCampfireAudio,
  onTossCoin,
  onShuttleRide,
  onMountBike,
  onClose,
}: WorldOutdoorStationPanelProps) {
  function handleWish() {
    onTossCoin(pickOjtFortune(Date.now() + wishCount * 7));
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            {mode === "campfire" ? (
              <Flame className="h-4 w-4 text-orange-500" aria-hidden="true" />
            ) : mode === "jeepney-stop" ? (
              <Bus className="h-4 w-4 text-primary" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4 text-sky-500" aria-hidden="true" />
            )}
            <h2 className="text-sm font-semibold text-foreground">
              {mode === "campfire"
                ? "Garden Campfire"
                : mode === "jeepney-stop"
                  ? "OJT Jeepney Terminal"
                  : "OJT Wishing Pond"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close station"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {mode === "campfire" ? (
          <div className="space-y-3.5 p-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Take a breather outdoors by the fire pit with your cohort.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  onSitCampfire();
                  onClose();
                }}
                className="h-9 flex-1"
              >
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                Sit by the fire
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onToastMarshmallow();
                  onClose();
                }}
                className="h-9 flex-1"
              >
                Toast marshmallow
              </Button>
            </div>
            <button
              type="button"
              onClick={onEnableCampfireAudio}
              className="flex w-full items-center justify-between rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs text-foreground hover:bg-subtle"
            >
              <span className="inline-flex items-center gap-2">
                <Volume2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Campfire &amp; Night Crickets Audio
              </span>
              <span className="text-primary">
                {soundscape === "campfire" ? "ON" : "Enable"}
              </span>
            </button>
          </div>
        ) : mode === "jeepney-stop" ? (
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-[11px]">
              <span className="font-semibold text-foreground">BAYAN RING · LIVE JEEPNEY</span>
              <button
                type="button"
                onClick={() => {
                  onShuttleRide?.("cruise", "Island Ring Cruise");
                  onClose();
                }}
                className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-slate-950 hover:bg-amber-400"
              >
                Cruise Loop
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {JEEPNEY_ROUTE_STOPS.map((stop) => (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => {
                    onShuttleRide?.(stop.id, stop.label);
                    onClose();
                  }}
                  className="flex items-center gap-2 rounded-lg border border-border bg-canvas px-2.5 py-2 text-left transition-colors hover:border-primary/40 hover:bg-subtle"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium text-foreground">
                      {stop.label}
                    </span>
                    <span className="block truncate font-mono text-[10px] text-muted-foreground">
                      {stop.district}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            {onMountBike ? (
              <div className="border-t border-border pt-2.5">
                <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase text-muted-foreground">
                  <Bike className="h-3 w-3 text-primary" aria-hidden="true" />
                  <span>Bayan Moto Bay · Ride a Bike</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SHOWCASE_BIKES.map((stall) => {
                    const spec = MOTORCYCLE_MODEL_SPECS[stall.model];
                    return (
                      <button
                        key={stall.id}
                        type="button"
                        onClick={() => {
                          onMountBike(stall.id, spec.displayName);
                          onClose();
                        }}
                        className="rounded-md border border-border bg-canvas px-2 py-1 font-mono text-[10.5px] font-medium text-foreground hover:border-primary/50 hover:bg-subtle"
                      >
                        {spec.badgeText}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3.5 p-4">
            <div className="flex items-center justify-between rounded-lg border border-border bg-canvas px-3.5 py-3">
              <div>
                <p className="font-mono text-[10px] uppercase text-muted-foreground">
                  Coins Tossed Today
                </p>
                <p className="mt-0.5 font-mono text-xl font-bold text-foreground tabular-nums">
                  {wishCount}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={handleWish}
                className="h-9"
              >
                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                Toss a coin
              </Button>
            </div>

            <p className="text-center font-mono text-[11px] text-muted-foreground">
              Toss a coin into the koi pond to reveal today&apos;s OJT fortune.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
