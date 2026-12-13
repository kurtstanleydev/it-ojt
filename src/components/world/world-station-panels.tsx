"use client";

import { Coins, Flame, Sparkles, Volume2, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { pickOjtFortune } from "@/lib/world/layout";
import type { WorldSoundscape } from "@/lib/world/types";

interface WorldOutdoorStationPanelProps {
  mode: "campfire" | "fountain";
  soundscape: WorldSoundscape;
  wishCount: number;
  onSitCampfire: () => void;
  onToastMarshmallow: () => void;
  onEnableCampfireAudio: () => void;
  onTossCoin: (fortune: string) => void;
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
  onClose,
}: WorldOutdoorStationPanelProps) {
  const [fortune, setFortune] = useState<string | null>(null);

  function handleWish() {
    const picked = pickOjtFortune(Date.now() + wishCount * 7);
    setFortune(picked);
    onTossCoin(picked);
  }

  return (
    <div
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
            ) : (
              <Sparkles className="h-4 w-4 text-sky-500" aria-hidden="true" />
            )}
            <h2 className="text-sm font-semibold text-foreground">
              {mode === "campfire" ? "Garden Campfire" : "OJT Wishing Pond"}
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

            {fortune ? (
              <div className="rounded-lg border border-primary/30 bg-primary/8 p-3.5">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-primary">
                  Daily OJT Fortune
                </p>
                <p className="mt-1 text-xs leading-relaxed font-medium text-foreground">
                  &ldquo;{fortune}&rdquo;
                </p>
              </div>
            ) : (
              <p className="text-center font-mono text-[11px] text-muted-foreground">
                Toss a coin into the koi pond to reveal today&apos;s OJT fortune.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
