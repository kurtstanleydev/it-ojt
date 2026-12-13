"use client";

import { Bus, Coins, Flame, MapPin, Sparkles, Volume2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pickOjtFortune } from "@/lib/world/layout";
import type { WorldSoundscape, WorldZoneId } from "@/lib/world/types";

const JEEPNEY_STOPS: ReadonlyArray<{ id: WorldZoneId; label: string; district: string }> = [
  { id: "mailbox", label: "OJT Studio Porch", district: "North Campus" },
  { id: "jabili", label: "Jabili", district: "SW Boulevard" },
  { id: "starsbak", label: "Starsbak", district: "SE Boulevard" },
  { id: "seven-evelyn", label: "Seven Evelyn", district: "NE Corner" },
  { id: "gym", label: "Moby Gym", district: "NW Corner" },
  { id: "basketball-court", label: "Half-Court Park", district: "East Block" },
  { id: "fountain", label: "Wishing Plaza", district: "Town Center" },
  { id: "campfire", label: "Campfire Park", district: "South Meadow" },
];

interface WorldOutdoorStationPanelProps {
  mode: "campfire" | "fountain" | "jeepney-stop";
  soundscape: WorldSoundscape;
  wishCount: number;
  onSitCampfire: () => void;
  onToastMarshmallow: () => void;
  onEnableCampfireAudio: () => void;
  onTossCoin: (fortune: string) => void;
  onShuttleRide?: (zoneId: WorldZoneId, label: string) => void;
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
            <div className="flex items-center justify-between rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-[11px]">
              <span className="font-semibold text-foreground">ROUTE 486H · FREE OJT SHUTTLE</span>
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                BOARDING
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {JEEPNEY_STOPS.map((stop) => (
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
