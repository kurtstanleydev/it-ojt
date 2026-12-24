"use client";

import {
  Compass,
  Heart,
  MapPin,
  Radio,
  Sparkles,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { TOWN_NPC_SPECS } from "@/lib/world/npc/town-npc-catalog";
import {
  buildInitialTownPulse,
  getAllNpcBonds,
  getNpcFriendshipTier,
  subscribeNpcBondChanges,
  type TownPulseItem,
} from "@/lib/world/npc/town-npc-relationships";
import { getActiveTownEvent } from "@/lib/world/npc/town-npc-schedules";
import type { NpcLiveSnapshot } from "@/lib/world/npc/town-npcs";
import type { ResolvedSkyPhase } from "@/lib/world/types";

interface WorldTownPulseTabProps {
  skyPhase: ResolvedSkyPhase;
  currentUserFirstName: string;
  liveNpcs: readonly NpcLiveSnapshot[];
  sendWorldEvent: (topic: string, data: Record<string, unknown>, allowSolo?: boolean) => void;
  subscribeWorldEvent: (
    topic: string,
    handler: (payload: Record<string, unknown>) => void,
  ) => () => void;
  onWalkToPoint: (wx: number, wy: number) => void;
  onClose: () => void;
}

const CHECKIN_PRESETS: ReadonlyArray<{ label: string; text: string; venueLabel: string }> = [
  { label: "Starsbak run", text: "Grabbing iced coffee at Starsbak patio — tara!", venueLabel: "Starsbak Reserve Patio" },
  { label: "Jabili lunch", text: "Jabili Chickenjoy squad forming now!", venueLabel: "Jabili Al-Fresco Plaza" },
  { label: "Court run", text: "Looking for 1v1 / 3v3 at Half-Court!", venueLabel: "Half-Court Streetball" },
  { label: "Campfire chill", text: "Chilling by the campfire with Quintana.", venueLabel: "Sunset Campfire Park" },
];

export function WorldTownPulseTab({
  skyPhase,
  currentUserFirstName,
  liveNpcs,
  sendWorldEvent,
  subscribeWorldEvent,
  onWalkToPoint,
  onClose,
}: WorldTownPulseTabProps) {
  const [bondVersion, setBondVersion] = useState(0);
  const [pulseItems, setPulseItems] = useState<TownPulseItem[]>(() =>
    buildInitialTownPulse(skyPhase),
  );

  useEffect(() => {
    const unsubBonds = subscribeNpcBondChanges(() => setBondVersion((v) => v + 1));
    const unsubPulse = subscribeWorldEvent("town_pulse", (payload) => {
      const author = typeof payload.author === "string" ? payload.author : "Teammate";
      const text = typeof payload.text === "string" ? payload.text : "";
      const venueLabel = typeof payload.venueLabel === "string" ? payload.venueLabel : undefined;
      if (!text) return;
      const item: TownPulseItem = {
        id: `checkin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: "checkin",
        author,
        text,
        venueLabel,
        createdAt: Date.now(),
      };
      setPulseItems((prev) => [item, ...prev].slice(0, 12));
    });
    return () => {
      unsubBonds();
      unsubPulse();
    };
  }, [subscribeWorldEvent]);

  void bondVersion;
  const bonds = getAllNpcBonds();
  const activeEvent = getActiveTownEvent(skyPhase);
  const liveById = new Map(liveNpcs.map((n) => [n.id, n]));

  function postCheckin(preset: (typeof CHECKIN_PRESETS)[number]) {
    sendWorldEvent(
      "town_pulse",
      {
        author: currentUserFirstName,
        text: preset.text,
        venueLabel: preset.venueLabel,
      },
      true,
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-primary/25 bg-primary/8 p-3.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Happening Now
            </div>
            <h3 className="mt-0.5 text-sm font-semibold text-foreground">
              {activeEvent.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {activeEvent.summary}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            className="h-8 shrink-0 text-xs"
            onClick={() => {
              onWalkToPoint(activeEvent.walkWx, activeEvent.walkWy);
              onClose();
            }}
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            Walk there
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          <Radio className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
          Quick Teammate Check-In
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CHECKIN_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => postCheckin(preset)}
              className="rounded-md border border-border bg-canvas px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-subtle"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Live Island Pulse
        </p>
        <div className="space-y-1.5">
          {pulseItems.slice(0, 6).map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-2 rounded-lg border border-border bg-canvas px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <span className="font-semibold text-foreground">{item.author}: </span>
                <span className="text-muted-foreground">{item.text}</span>
              </div>
              {item.venueLabel ? (
                <span className="shrink-0 rounded bg-subtle px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {item.venueLabel}
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Town Locals ({TOWN_NPC_SPECS.length})
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
            <Heart className="h-3 w-3 text-rose-500" aria-hidden="true" />
            Persistent Bonds
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {TOWN_NPC_SPECS.map((spec) => {
            const live = liveById.get(spec.id);
            const bond = bonds[spec.id];
            const tier = getNpcFriendshipTier(bond.xp);
            const targetWx = live?.wx ?? spec.homeWx;
            const targetWy = live?.wy ?? spec.homeWy;
            return (
              <div
                key={spec.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-canvas p-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="inline-block h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: spec.style.shirtColor }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-xs font-semibold text-foreground">
                      {spec.name}
                    </span>
                    <span className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[9px] text-foreground">
                      {tier.label}
                    </span>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {live?.venueLabel ?? spec.roleTitle}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 shrink-0 px-2 text-[11px]"
                  onClick={() => {
                    onWalkToPoint(targetWx, targetWy);
                    onClose();
                  }}
                >
                  Meet
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
