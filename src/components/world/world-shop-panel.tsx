"use client";

import { Dumbbell, Play, Swords, X } from "lucide-react";
import { getShopMinigames } from "@/lib/world/gym-minigames";
import type {
  WorldEmoteId,
  WorldShopZoneId,
  WorldShowcaseAnim,
  WorldShowcasePropId,
} from "@/lib/world/types";

export interface WorldShopActionPayload {
  shopLabel: string;
  speech: string;
  activityText: string;
  emote: WorldEmoteId;
  sfx: "coffee" | "chime";
  prop: WorldShowcasePropId;
  anim: WorldShowcaseAnim;
}

const GYM_FUEL_ITEMS: ReadonlyArray<{
  id: string;
  label: string;
  price: string;
  speech: string;
  activity: string;
  emote: WorldEmoteId;
}> = [
  {
    id: "protein",
    label: "Moby Whey Protein Shake",
    price: "+20 NRG",
    speech: "Ice-cold Moby Whey shake — recovery locked in!",
    activity: "refueled at the Moby Gym protein bar",
    emote: "coffee",
  },
  {
    id: "electrolyte",
    label: "Electrolyte Hydration Refill",
    price: "+15 HP",
    speech: "Hydrated and ready for the next set!",
    activity: "hydrated at Moby Gym",
    emote: "wave",
  },
];

interface WorldShopPanelProps {
  shopId: WorldShopZoneId;
  firstName: string;
  onSelect: (payload: WorldShopActionPayload) => void;
  onWalkToStation?: (stationId: string) => void;
  onClose: () => void;
}

export function WorldShopPanel({
  shopId,
  firstName,
  onSelect,
  onWalkToStation,
  onClose,
}: WorldShopPanelProps) {
  const shopMinigames = getShopMinigames(shopId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Dumbbell className="h-4 w-4 text-amber-500" aria-hidden="true" />
            <h2 className="text-sm font-semibold">Moby Gym</h2>
            <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
              Strength &amp; Conditioning
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Moby Gym"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-border/70 bg-subtle/45 px-4 py-2.5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-primary">
            Coach Marcus
          </p>
          <p className="mt-0.5 text-xs text-foreground">
            Ready to train, {firstName}? Grab a shake here or pick any machine to play its workout mini-game!
          </p>
        </div>

        <div className="max-h-[70dvh] space-y-3 overflow-y-auto p-3.5">
          {shopId === "gym" && onWalkToStation ? (
            <button
              type="button"
              onClick={() => {
                onWalkToStation("gym-boxing-ring");
                onClose();
              }}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-rose-500/35 bg-rose-500/8 px-3 py-2.5 text-left transition-colors hover:border-rose-500/60 hover:bg-rose-500/15"
            >
              <div className="flex items-center gap-2">
                <Swords className="h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Championship Boxing Ring
                  </p>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    1v1 Online PvP or Spar vs Coach Tyson Bot
                  </p>
                </div>
              </div>
              <Play className="h-3.5 w-3.5 shrink-0 text-rose-500" aria-hidden="true" />
            </button>
          ) : null}

          {shopMinigames.length > 0 && onWalkToStation ? (
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Equipment Mini-Games
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {shopMinigames.map((game) => (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => {
                      onWalkToStation(game.stationId);
                      onClose();
                    }}
                    className="flex flex-col items-start gap-0.5 rounded-lg border border-border bg-canvas px-2.5 py-2 text-left transition-colors hover:border-primary/45 hover:bg-subtle"
                  >
                    <span className="inline-flex w-full items-center justify-between gap-1 text-[11px] font-semibold text-foreground">
                      <span className="truncate">{game.title}</span>
                      <Play className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[9.5px] text-muted-foreground">
                      {game.rewardBadge}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Protein &amp; Juice Bar
            </p>
            {GYM_FUEL_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect({
                    shopLabel: "Moby Gym",
                    speech: item.speech,
                    activityText: item.activity,
                    emote: item.emote,
                    sfx: "chime",
                    prop: "protein-shake",
                    anim: "sip",
                  });
                  onClose();
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-3 py-2 text-left transition-colors hover:bg-subtle"
              >
                <span className="text-xs font-medium text-foreground">{item.label}</span>
                <span className="shrink-0 font-mono text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                  {item.price}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
