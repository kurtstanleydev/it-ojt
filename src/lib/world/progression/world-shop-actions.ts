import {
  rollBarangaySupplyCrate,
  SUPPLY_CRATE_DUPLICATE_REFUND,
  SUPPLY_CRATE_PRICE_PESOS,
  WORLD_SHOP_ITEM_BY_ID,
  type WorldCrateLootOutcome,
} from "@/lib/world/progression/world-shop-catalog";
import type { WorldGrindProfile } from "@/lib/world/progression/world-progression";

export function applyBuyShopItem(
  prev: WorldGrindProfile,
  itemId: string,
): { ok: true; nextProfile: WorldGrindProfile } | { ok: false; error: string } {
  const item = WORLD_SHOP_ITEM_BY_ID.get(itemId);
  if (!item || item.crateOnly) return { ok: false, error: "Item not available in Prestige Shop." };
  if (prev.pesos < item.pricePesos) return { ok: false, error: "Not enough ₱ Pesos." };

  if (item.category === "buff" && item.buffEffect && item.buffUses) {
    return {
      ok: true,
      nextProfile: {
        ...prev,
        pesos: prev.pesos - item.pricePesos,
        activeBuff: {
          itemId: item.id,
          effect: item.buffEffect,
          label: item.name,
          remainingUses: item.buffUses,
        },
        updatedAt: new Date().toISOString(),
      },
    };
  }

  if (prev.ownedItemIds.includes(item.id)) {
    return { ok: false, error: "Already owned." };
  }

  const ownedItemIds = [...prev.ownedItemIds, item.id];
  return {
    ok: true,
    nextProfile: {
      ...prev,
      pesos: prev.pesos - item.pricePesos,
      ownedItemIds,
      equippedExhaust: item.exhaustId ?? prev.equippedExhaust,
      equippedUnderglow: item.underglowId ?? prev.equippedUnderglow,
      equippedTitle: item.titleText ?? prev.equippedTitle,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function applyEquipShopItem(
  prev: WorldGrindProfile,
  slot: "exhaust" | "underglow" | "title",
  itemId: string | null,
): { ok: true; nextProfile: WorldGrindProfile } | { ok: false; error: string } {
  if (itemId === null) {
    return {
      ok: true,
      nextProfile: {
        ...prev,
        equippedExhaust: slot === "exhaust" ? "stock" : prev.equippedExhaust,
        equippedUnderglow: slot === "underglow" ? "none" : prev.equippedUnderglow,
        equippedTitle: slot === "title" ? null : prev.equippedTitle,
        updatedAt: new Date().toISOString(),
      },
    };
  }
  const item = WORLD_SHOP_ITEM_BY_ID.get(itemId);
  if (!item || !prev.ownedItemIds.includes(item.id)) {
    return { ok: false, error: "Unlock this item before equipping." };
  }
  return {
    ok: true,
    nextProfile: {
      ...prev,
      equippedExhaust: slot === "exhaust" && item.exhaustId ? item.exhaustId : prev.equippedExhaust,
      equippedUnderglow:
        slot === "underglow" && item.underglowId ? item.underglowId : prev.equippedUnderglow,
      equippedTitle: slot === "title" && item.titleText ? item.titleText : prev.equippedTitle,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function applyOpenSupplyCrate(
  prev: WorldGrindProfile,
  rng: () => number = Math.random,
): { ok: true; nextProfile: WorldGrindProfile; outcome: WorldCrateLootOutcome } | { ok: false; error: string } {
  if (prev.pesos < SUPPLY_CRATE_PRICE_PESOS) {
    return { ok: false, error: `Need ₱${SUPPLY_CRATE_PRICE_PESOS} to open a Barangay Supply Crate.` };
  }
  const drop = rollBarangaySupplyCrate(rng);
  const afterCostPesos = prev.pesos - SUPPLY_CRATE_PRICE_PESOS;

  if (drop.kind === "pesos_xp") {
    const bonusPesos = drop.pesos ?? 175;
    const bonusXp = drop.xp ?? 100;
    return {
      ok: true,
      nextProfile: {
        ...prev,
        pesos: afterCostPesos + bonusPesos,
        lifetimePesos: prev.lifetimePesos + bonusPesos,
        xp: prev.xp + bonusXp,
        updatedAt: new Date().toISOString(),
      },
      outcome: {
        rarity: drop.rarity,
        label: drop.label,
        detail: drop.detail,
        bonusPesos,
        bonusXp,
        isDuplicateRefund: false,
      },
    };
  }

  const item = drop.itemId ? WORLD_SHOP_ITEM_BY_ID.get(drop.itemId) : undefined;
  if (!item) {
    return {
      ok: true,
      nextProfile: { ...prev, pesos: afterCostPesos + 200, updatedAt: new Date().toISOString() },
      outcome: {
        rarity: "common",
        label: "Merienda Stash",
        detail: "+₱200 Pesos",
        bonusPesos: 200,
        bonusXp: 50,
        isDuplicateRefund: false,
      },
    };
  }

  if (item.category === "buff" && item.buffEffect && item.buffUses) {
    return {
      ok: true,
      nextProfile: {
        ...prev,
        pesos: afterCostPesos,
        activeBuff: {
          itemId: item.id,
          effect: item.buffEffect,
          label: item.name,
          remainingUses: item.buffUses,
        },
        updatedAt: new Date().toISOString(),
      },
      outcome: {
        rarity: drop.rarity,
        label: drop.label,
        detail: drop.detail,
        itemId: item.id,
        bonusPesos: 0,
        bonusXp: 40,
        isDuplicateRefund: false,
      },
    };
  }

  if (prev.ownedItemIds.includes(item.id)) {
    return {
      ok: true,
      nextProfile: {
        ...prev,
        pesos: afterCostPesos + SUPPLY_CRATE_DUPLICATE_REFUND,
        xp: prev.xp + 50,
        updatedAt: new Date().toISOString(),
      },
      outcome: {
        rarity: drop.rarity,
        label: `${drop.label} (Duplicate)`,
        detail: `Refunded +₱${SUPPLY_CRATE_DUPLICATE_REFUND} & +50 XP`,
        itemId: item.id,
        bonusPesos: SUPPLY_CRATE_DUPLICATE_REFUND,
        bonusXp: 50,
        isDuplicateRefund: true,
      },
    };
  }

  return {
    ok: true,
    nextProfile: {
      ...prev,
      pesos: afterCostPesos,
      xp: prev.xp + 60,
      ownedItemIds: [...prev.ownedItemIds, item.id],
      equippedTitle: item.titleText ?? prev.equippedTitle,
      equippedUnderglow: item.underglowId ?? prev.equippedUnderglow,
      updatedAt: new Date().toISOString(),
    },
    outcome: {
      rarity: drop.rarity,
      label: drop.label,
      detail: `${drop.detail} · Auto-equipped!`,
      itemId: item.id,
      bonusPesos: 0,
      bonusXp: 60,
      isDuplicateRefund: false,
    },
  };
}
