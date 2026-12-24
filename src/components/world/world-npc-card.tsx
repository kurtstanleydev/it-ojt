"use client";

import { Coffee, MessageCircle, Sparkles, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { TOWN_NPC_BY_ID, type TownNpcId } from "@/lib/world/npc/town-npc-catalog";
import {
  getNpcBond,
  getNpcFriendshipTier,
  pickTieredNpcLine,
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

export function WorldNpcCard({
  npcId,
  liveState,
  onAction,
  onClose,
}: WorldNpcCardProps) {
  const spec = TOWN_NPC_BY_ID.get(npcId as TownNpcId);
  const [bondVersion, setBondVersion] = useState(0);
  const [spokenLine, setSpokenLine] = useState<string>(() =>
    spec ? pickTieredNpcLine(spec.id, "day", spec.name.length) : "",
  );
  const [levelBanner, setLevelBanner] = useState<string | null>(null);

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

  void bondVersion;
  const bond = getNpcBond(spec.id);
  const tier = getNpcFriendshipTier(bond.xp);

  function trigger(action: NpcBondActionKind) {
    if (!spec) return;
    const res = onAction(spec.id, action);
    if (!res) return;
    setSpokenLine(res.reply);
    setLevelBanner(res.leveledUp ? `Now ${res.tierLabel}` : null);
  }

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={`Dialogue with ${spec.name}`}
      className="pointer-events-none fixed inset-x-3 bottom-16 z-40 flex justify-center sm:bottom-20"
    >
      <div className="pointer-events-auto w-full max-w-lg rounded-xl border border-border bg-surface/96 px-4 py-3 text-foreground shadow-[var(--shadow-popover)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 text-xs">
            <span className="truncate font-semibold tracking-tight text-foreground">
              {spec.name}
            </span>
            <span className="truncate text-muted-foreground">
              {liveState?.venueLabel ?? spec.roleTitle}
            </span>
            <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
              · {tier.label}
            </span>
            {levelBanner ? (
              <span className="shrink-0 font-mono text-[10px] font-medium text-primary">
                · {levelBanner}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialogue"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="mt-1.5 text-[13px] leading-snug text-foreground">
          &ldquo;{spokenLine}&rdquo;
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2">
          <button
            type="button"
            onClick={() => trigger("chat")}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-canvas px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-subtle"
          >
            <MessageCircle className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
            Talk
          </button>
          <button
            type="button"
            onClick={() => trigger("gossip")}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-canvas px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-subtle"
          >
            <Sparkles className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
            Ask around
          </button>
          <button
            type="button"
            onClick={() => trigger("hangout")}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-canvas px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-subtle"
          >
            <Users className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
            Hang out
          </button>
          <button
            type="button"
            onClick={() => trigger("treat")}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-2.5 text-[11px] font-medium text-primary transition-colors hover:bg-primary/16"
          >
            <Coffee className="h-3 w-3" aria-hidden="true" />
            Offer {spec.favoriteTreat.label}
          </button>
        </div>
      </div>
    </div>
  );
}
