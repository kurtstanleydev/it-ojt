"use client";

import {
  Check,
  Coins,
  Flame,
  Gift,
  Monitor,
  PackageOpen,
  Sparkles,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { PesoAmount } from "@/components/world/world-peso-mark";
import type { WorldGrindProfile } from "@/lib/world/progression/world-progression";
import {
  BARANGAY_CRATE_TABLE,
  BUYABLE_SHOP_ITEMS,
  SUPPLY_CRATE_PRICE_PESOS,
  WORLD_SHOP_ITEMS,
  type WorldCrateLootOutcome,
  type WorldCrateRarity,
  type WorldShopCategory,
  type WorldShopItem,
} from "@/lib/world/progression/world-shop-catalog";
import { playWorldChime } from "@/lib/world/sfx";
import { cn } from "@/lib/utils";

const CATEGORIES: ReadonlyArray<{ readonly id: "all" | WorldShopCategory; readonly label: string }> = [
  { id: "all", label: "All" },
  { id: "buff", label: "Food Buffs" },
  { id: "exhaust", label: "Exhaust" },
  { id: "underglow", label: "Underglow" },
  { id: "desk", label: "Studio Desk" },
  { id: "title", label: "Titles" },
];

const RARITY_STYLES: Record<WorldCrateRarity, { border: string; badge: string; label: string }> = {
  common: { border: "border-zinc-400/35 bg-zinc-400/[0.08]", badge: "bg-zinc-400/20 text-zinc-200", label: "Common" },
  rare: { border: "border-sky-400/45 bg-sky-400/[0.09]", badge: "bg-sky-400/20 text-sky-200", label: "Rare" },
  epic: { border: "border-violet-400/50 bg-violet-400/[0.1]", badge: "bg-violet-400/25 text-violet-200", label: "Epic" },
  mythic: { border: "border-amber-400/60 bg-amber-400/[0.12]", badge: "bg-amber-400/25 text-amber-200", label: "Mythic" },
};

interface WorldGrindShopTabProps {
  profile: WorldGrindProfile;
  busyAction: string | null;
  lastCrateOutcome: WorldCrateLootOutcome | null;
  shopNotice: string | null;
  onBuyItem: (itemId: string) => void;
  onEquipItem: (slot: "exhaust" | "underglow" | "title", itemId: string | null) => void;
  onOpenCrate: () => Promise<WorldCrateLootOutcome | null>;
  onClearCrateOutcome: () => void;
}

function isItemEquipped(profile: WorldGrindProfile, item: WorldShopItem): boolean {
  if (item.category === "exhaust") return profile.equippedExhaust === item.exhaustId;
  if (item.category === "underglow") return profile.equippedUnderglow === item.underglowId;
  if (item.category === "title") return profile.equippedTitle === item.titleText;
  return false;
}

export function WorldGrindShopTab({
  profile,
  busyAction,
  lastCrateOutcome,
  shopNotice,
  onBuyItem,
  onEquipItem,
  onOpenCrate,
  onClearCrateOutcome,
}: WorldGrindShopTabProps) {
  const [cat, setCat] = useState<"all" | WorldShopCategory>("all");
  const [rollingIndex, setRollingIndex] = useState<number | null>(null);
  const rollTimersRef = useRef<number[]>([]);

  useEffect(() => () => {
    for (const id of rollTimersRef.current) window.clearTimeout(id);
    rollTimersRef.current = [];
  }, []);

  const visibleItems = useMemo(() => {
    const ownedExclusives = WORLD_SHOP_ITEMS.filter(
      (i) => i.crateOnly && profile.ownedItemIds.includes(i.id),
    );
    const combined = [...BUYABLE_SHOP_ITEMS, ...ownedExclusives];
    return cat === "all" ? combined : combined.filter((i) => i.category === cat);
  }, [cat, profile.ownedItemIds]);

  const canAffordCrate = profile.pesos >= SUPPLY_CRATE_PRICE_PESOS;
  const isRolling = rollingIndex !== null;

  const handleOpenCrateAnimated = async () => {
    if (!canAffordCrate || isRolling || busyAction === "open-crate") return;
    onClearCrateOutcome();
    for (const id of rollTimersRef.current) window.clearTimeout(id);
    rollTimersRef.current = [];

    // 1.5s decelerating slot-tick reveal while awaiting server roll
    const delays = [0, 75, 155, 240, 330, 430, 540, 660, 790, 935, 1090, 1260, 1420];
    delays.forEach((ms, step) => {
      const id = window.setTimeout(() => {
        setRollingIndex(step % BARANGAY_CRATE_TABLE.length);
        playWorldChime(460 + step * 28);
      }, ms);
      rollTimersRef.current.push(id);
    });

    const [outcome] = await Promise.all([
      onOpenCrate(),
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, 1520);
        rollTimersRef.current.push(id);
      }),
    ]);

    setRollingIndex(null);
    if (outcome) {
      const freq =
        outcome.rarity === "mythic"
          ? 988
          : outcome.rarity === "epic"
            ? 880
            : outcome.rarity === "rare"
              ? 784
              : 660;
      playWorldChime(freq);
    }
  };

  const rollingDrop = rollingIndex !== null ? BARANGAY_CRATE_TABLE[rollingIndex] : null;

  return (
    <div className="space-y-4">
      {/* Top Wallet + Active Buff Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#111622] px-3.5 py-2.5">
        <div className="flex items-center gap-2 font-mono text-xs font-bold text-amber-300 tabular-nums">
          <Coins className="h-4 w-4 text-amber-400" aria-hidden="true" />
          <span className="inline-flex items-baseline gap-1.5">
            Balance: <PesoAmount value={profile.pesos} />
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
          <span className="inline-flex items-center gap-1 rounded bg-white/[0.06] px-2 py-0.5 text-zinc-200">
            <Volume2 className="h-3 w-3 text-sky-400" aria-hidden="true" />
            Pipe: {profile.equippedExhaust.toUpperCase()}
          </span>
          {profile.activeBuff ? (
            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-300">
              <Zap className="h-3 w-3" aria-hidden="true" />
              {profile.activeBuff.label} ({profile.activeBuff.remainingUses} left)
            </span>
          ) : (
            <span className="text-zinc-400">No active food buff</span>
          )}
        </div>
      </div>

      {/* Barangay Supply Crate Spotlight + 1.5s Rolling Reveal */}
      <div className="rounded-xl border border-amber-400/35 bg-[#121725] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-400/15 text-amber-300">
              <PackageOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white">Barangay Supply Crate</p>
              <p className="mt-0.5 font-mono text-[10px] text-zinc-400">
                Common 50% · Rare 30% · Epic 14% · Mythic 6% · Dupes refund <PesoAmount value={125} prefix="+" />
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={!canAffordCrate || isRolling || busyAction === "open-crate"}
            onClick={handleOpenCrateAnimated}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 font-mono text-[11px] font-bold text-zinc-950 transition-colors hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Gift className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isRolling || busyAction === "open-crate" ? (
                "Rolling..."
              ) : (
                <span className="inline-flex items-baseline gap-1">
                  Open Crate · <PesoAmount value={SUPPLY_CRATE_PRICE_PESOS} />
                </span>
              )}
            </span>
          </button>
        </div>

        {rollingDrop ? (
          <div
            className={cn(
              "mt-3 flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2 transition-colors duration-75",
              RARITY_STYLES[rollingDrop.rarity].border,
            )}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase",
                    RARITY_STYLES[rollingDrop.rarity].badge,
                  )}
                >
                  {RARITY_STYLES[rollingDrop.rarity].label}
                </span>
                <span className="truncate text-xs font-bold text-white">{rollingDrop.label}</span>
              </div>
              <p className="mt-0.5 font-mono text-[10px] text-zinc-300">Spinning Barangay Crate...</p>
            </div>
          </div>
        ) : lastCrateOutcome ? (
          <div
            className={cn(
              "mt-3 flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2",
              RARITY_STYLES[lastCrateOutcome.rarity].border,
            )}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase",
                    RARITY_STYLES[lastCrateOutcome.rarity].badge,
                  )}
                >
                  {RARITY_STYLES[lastCrateOutcome.rarity].label}
                </span>
                <span className="truncate text-xs font-bold text-white">{lastCrateOutcome.label}</span>
              </div>
              <p className="mt-0.5 font-mono text-[10.5px] text-zinc-200">{lastCrateOutcome.detail}</p>
            </div>
            <button
              type="button"
              onClick={onClearCrateOutcome}
              aria-label="Dismiss crate reward"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-zinc-300 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      {shopNotice ? (
        <p className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-1.5 font-mono text-[11px] text-red-200">
          {shopNotice}
        </p>
      ) : null}

      {/* Category Filter + Quick Unequip Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={cn(
                "rounded-md border px-2.5 py-1 font-mono text-[10.5px] font-bold transition-colors",
                cat === c.id
                  ? "border-amber-400/50 bg-amber-400/15 text-amber-200"
                  : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[10px]">
          {profile.equippedExhaust !== "stock" ? (
            <button
              type="button"
              onClick={() => onEquipItem("exhaust", null)}
              className="rounded border border-white/12 px-2 py-0.5 text-zinc-300 hover:bg-white/10"
            >
              Stock Pipe
            </button>
          ) : null}
          {profile.equippedUnderglow !== "none" ? (
            <button
              type="button"
              onClick={() => onEquipItem("underglow", null)}
              className="rounded border border-white/12 px-2 py-0.5 text-zinc-300 hover:bg-white/10"
            >
              Glow Off
            </button>
          ) : null}
          {profile.equippedTitle ? (
            <button
              type="button"
              onClick={() => onEquipItem("title", null)}
              className="rounded border border-white/12 px-2 py-0.5 text-zinc-300 hover:bg-white/10"
            >
              Reset Title
            </button>
          ) : null}
        </div>
      </div>

      {/* Items List */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {visibleItems.map((item) => {
          const isBuff = item.category === "buff";
          const isDesk = item.category === "desk";
          const owned = !isBuff && profile.ownedItemIds.includes(item.id);
          const equipped = !isBuff && (isDesk ? owned : isItemEquipped(profile, item));
          const affordable = profile.pesos >= item.pricePesos;
          const busy = busyAction === item.id || busyAction === `${item.category}:${item.id}`;
          return (
            <div
              key={item.id}
              className={cn(
                "flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5",
                equipped
                  ? "border-emerald-400/45 bg-emerald-500/[0.08]"
                  : "border-white/10 bg-[#111622]",
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  {item.category === "exhaust" ? (
                    <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" aria-hidden="true" />
                  ) : item.category === "buff" ? (
                    <Zap className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                  ) : isDesk ? (
                    <Monitor className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                  )}
                  <p className="truncate text-xs font-semibold text-white">{item.name}</p>
                  {item.crateOnly && item.rarity ? (
                    <span
                      className={cn(
                        "shrink-0 rounded px-1 py-0.5 font-mono text-[8.5px] font-bold uppercase",
                        RARITY_STYLES[item.rarity].badge,
                      )}
                    >
                      {item.rarity}
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-[10.5px] text-zinc-400">{item.summary}</p>
              </div>

              {isBuff ? (
                <button
                  type="button"
                  disabled={!affordable || busy}
                  onClick={() => onBuyItem(item.id)}
                  className="inline-flex h-8 shrink-0 items-center rounded-lg bg-emerald-500 px-2.5 font-mono text-[10.5px] font-bold text-zinc-950 transition-colors hover:bg-emerald-400 active:scale-95 disabled:opacity-40"
                >
                  <PesoAmount value={item.pricePesos} />
                </button>
              ) : equipped ? (
                <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10.5px] font-bold text-emerald-300">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {isDesk ? "Installed" : "Equipped"}
                </span>
              ) : owned ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    onEquipItem(item.category as "exhaust" | "underglow" | "title", item.id)
                  }
                  className="inline-flex h-8 shrink-0 items-center rounded-lg border border-white/20 bg-white/[0.08] px-2.5 font-mono text-[10.5px] font-bold text-white transition-colors hover:bg-white/15 active:scale-95 disabled:opacity-40"
                >
                  Equip
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!affordable || busy}
                  onClick={() => onBuyItem(item.id)}
                  className="inline-flex h-8 shrink-0 items-center rounded-lg bg-amber-400 px-2.5 font-mono text-[10.5px] font-bold text-zinc-950 transition-colors hover:bg-amber-300 active:scale-95 disabled:opacity-40"
                >
                  <PesoAmount value={item.pricePesos} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
