"use client";

import {
  Coffee,
  Heart,
  MapPin,
  MessageCircle,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  getNpcRelations,
  TOWN_NPC_BY_ID,
  type TownNpcId,
} from "@/lib/world/npc/town-npc-catalog";
import {
  getNpcBond,
  getNpcFriendshipTier,
  subscribeNpcBondChanges,
  type NpcBondActionKind,
} from "@/lib/world/npc/town-npc-relationships";
import type { NpcInteractionResult, NpcLiveSnapshot } from "@/lib/world/npc/town-npcs";

interface WorldNpcCardProps {
  npcId: string;
  liveState: NpcLiveSnapshot | null;
  onAction: (npcId: string, action: NpcBondActionKind) => NpcInteractionResult | null;
  onClose: () => void;
}

const RELATION_BADGE: Record<string, string> = {
  barkada: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  coworkers: "bg-sky-500/12 text-sky-700 dark:text-sky-300",
  rivals: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  crush: "bg-rose-500/12 text-rose-700 dark:text-rose-300",
  neighbors: "bg-violet-500/12 text-violet-700 dark:text-violet-300",
  mentor: "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300",
};

export function WorldNpcCard({
  npcId,
  liveState,
  onAction,
  onClose,
}: WorldNpcCardProps) {
  const spec = TOWN_NPC_BY_ID.get(npcId as TownNpcId);
  const [bondVersion, setBondVersion] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<NpcInteractionResult | null>(null);

  useEffect(() => {
    const unsub = subscribeNpcBondChanges(() => setBondVersion((v) => v + 1));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unsub();
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  if (!spec) return null;

  // Read fresh bond whenever bondVersion increments
  void bondVersion;
  const bond = getNpcBond(spec.id);
  const tier = getNpcFriendshipTier(bond.xp);
  const relations = getNpcRelations(spec.id);
  const progressPct = tier.nextXp
    ? Math.min(100, Math.round(((bond.xp - tier.minXp) / Math.max(1, tier.nextXp - tier.minXp)) * 100))
    : 100;

  function trigger(action: NpcBondActionKind) {
    if (!spec) return;
    const res = onAction(spec.id, action);
    if (res) setLastFeedback(res);
  }

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={`Interact with ${spec.name}`}
      className="pointer-events-none fixed inset-x-3 bottom-20 z-40 flex justify-center sm:bottom-24"
    >
      <div className="pointer-events-auto w-full max-w-md overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]">
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: spec.style.shirtColor }}
                aria-hidden="true"
              />
              <h2 className="truncate text-sm font-semibold tracking-tight text-foreground">
                {spec.name}
              </h2>
              <span className="rounded-md border border-border bg-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground">
                {tier.label}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {spec.roleTitle}
              {liveState ? ` · ${liveState.mood}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close character card"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          {liveState ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-3 py-2 text-xs">
              <div className="flex min-w-0 items-center gap-1.5 text-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate font-medium">{liveState.venueLabel}</span>
              </div>
              <span className="truncate text-[11px] text-muted-foreground">
                {liveState.activity}
              </span>
            </div>
          ) : null}

          <div className="space-y-1">
            <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Heart className="h-3 w-3 text-rose-500" aria-hidden="true" />
                Friendship
              </span>
              <span className="text-foreground">
                {bond.xp} XP{tier.nextXp ? ` / ${tier.nextXp}` : " · Max"}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {lastFeedback ? (
            <div className="rounded-lg border border-primary/25 bg-primary/8 px-3 py-2 text-xs leading-relaxed text-foreground">
              <p className="font-medium">&ldquo;{lastFeedback.reply}&rdquo;</p>
              <p className="mt-1 font-mono text-[10px] text-primary">
                +{lastFeedback.xpGained} XP
                {lastFeedback.leveledUp ? ` · Level Up: ${lastFeedback.tierLabel}!` : ""}
              </p>
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-muted-foreground">{spec.bio}</p>
          )}

          {relations.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <Users className="h-3 w-3" aria-hidden="true" />
                Ties:
              </span>
              {relations.slice(0, 3).map((rel) => (
                <span
                  key={rel.partnerId}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${RELATION_BADGE[rel.kind] ?? "bg-subtle text-foreground"}`}
                >
                  {rel.partnerName}
                  <span className="opacity-70">({rel.kind})</span>
                </span>
              ))}
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 text-xs"
              onClick={() => trigger("chat")}
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Chat
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 text-xs"
              onClick={() => trigger("gossip")}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Gossip
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 text-xs"
              onClick={() => trigger("hangout")}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Hang Out
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-9 text-xs"
              onClick={() => trigger("treat")}
              title={`Favorite treat: ${spec.favoriteTreat.label}`}
            >
              <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
              Treat
            </Button>
          </div>
          <p className="font-mono text-[10px] text-muted-foreground">
            Favorite treat: {spec.favoriteTreat.label} · Emoting nearby also builds bond.
          </p>
        </div>
      </div>
    </div>
  );
}
