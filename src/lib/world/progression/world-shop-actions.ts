import { getTodayInManila } from "@/lib/time/manila";
import {
  rollPeryaColorGame,
  type PeryaColorId,
  type PeryaColorOutcome,
  type PeryaStake,
} from "@/lib/world/progression/world-perya";
import {
  computeGrindLevelState,
  ensureFreshDailyBounties,
  SHIFT_BONUS_PESOS,
  SHIFT_BONUS_XP,
  type WorldGrindLeaderboardEntry,
  type WorldGrindProfile,
  type WorldIslandCrownId,
  type WorldIslandRecords,
} from "@/lib/world/progression/world-progression";
import {
  rollBarangaySupplyCrate,
  SUPPLY_CRATE_DUPLICATE_REFUND,
  SUPPLY_CRATE_PRICE_PESOS,
  WORLD_SHOP_ITEM_BY_ID,
  type DeskUpgradeId,
  type WorldCrateLootOutcome,
} from "@/lib/world/progression/world-shop-catalog";

export const WORLD_CROWN_LABELS: Record<WorldIslandCrownId, string> = {
  "top-grinder": "Island Legend",
  richest: "Richest Intern",
  "streak-king": "Streak King",
};

export function assignIslandCrowns(
  entries: readonly Omit<WorldGrindLeaderboardEntry, "crowns">[],
): WorldGrindLeaderboardEntry[] {
  if (entries.length === 0) return [];
  const topXp = Math.max(...entries.map((e) => e.xp));
  const topPesos = Math.max(...entries.map((e) => e.lifetimePesos));
  const topStreak = Math.max(...entries.map((e) => e.bestStreak));
  return entries
    .map((e) => {
      const crowns: WorldIslandCrownId[] = [];
      if (topXp > 0 && e.xp === topXp) crowns.push("top-grinder");
      if (topPesos > 0 && e.lifetimePesos === topPesos) crowns.push("richest");
      if (topStreak >= 2 && e.bestStreak === topStreak) crowns.push("streak-king");
      return { ...e, crowns };
    })
    .sort((a, b) => b.xp - a.xp || b.lifetimePesos - a.lifetimePesos || b.totalWins - a.totalWins);
}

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

export function applyPeryaColorBet(
  prev: WorldGrindProfile,
  betColor: PeryaColorId,
  betPesos: PeryaStake,
  rng: () => number = Math.random,
): { ok: true; nextProfile: WorldGrindProfile; outcome: PeryaColorOutcome } | { ok: false; error: string } {
  if (prev.pesos < betPesos) {
    return { ok: false, error: `Need ₱${betPesos} to place this Perya bet.` };
  }
  const outcome = rollPeryaColorGame(betColor, betPesos, rng);
  const nextPesos = Math.max(0, prev.pesos + outcome.netDelta);
  return {
    ok: true,
    nextProfile: {
      ...prev,
      pesos: nextPesos,
      lifetimePesos: prev.lifetimePesos + Math.max(0, outcome.netDelta),
      xp: prev.xp + outcome.xpAwarded,
      updatedAt: new Date().toISOString(),
    },
    outcome,
  };
}

export function extractOwnedDeskUpgrades(ownedItemIds: readonly string[]): DeskUpgradeId[] {
  const out: DeskUpgradeId[] = [];
  for (const id of ownedItemIds) {
    const item = WORLD_SHOP_ITEM_BY_ID.get(id);
    if (item?.deskUpgradeId) out.push(item.deskUpgradeId);
  }
  return out;
}

export function applyClaimWorldBounty(
  prevRaw: WorldGrindProfile,
  bountyId: string,
  todayManila = getTodayInManila(),
): {
  nextProfile: WorldGrindProfile;
  claimed: { title: string; pesos: number; xp: number; leveledUp: boolean; newLevel: number } | null;
} {
  const prev = ensureFreshDailyBounties(prevRaw, todayManila);
  const target = prev.bounties.find((b) => b.id === bountyId);
  if (!target || target.claimed || target.progress < target.target) {
    return { nextProfile: prev, claimed: null };
  }
  const prevLvl = computeGrindLevelState(prev.xp);
  const nextXp = prev.xp + target.rewardXp;
  const nextLvl = computeGrindLevelState(nextXp);
  const nextProfile: WorldGrindProfile = {
    ...prev,
    pesos: prev.pesos + target.rewardPesos,
    lifetimePesos: prev.lifetimePesos + target.rewardPesos,
    xp: nextXp,
    bounties: prev.bounties.map((b) => (b.id === bountyId ? { ...b, claimed: true } : b)),
    updatedAt: new Date().toISOString(),
  };
  return {
    nextProfile,
    claimed: {
      title: target.title,
      pesos: target.rewardPesos,
      xp: target.rewardXp,
      leveledUp: nextLvl.level > prevLvl.level,
      newLevel: nextLvl.level,
    },
  };
}

export function applyClaimDailyShiftBonus(
  prevRaw: WorldGrindProfile,
  hasTodayShiftLog: boolean,
  todayManila = getTodayInManila(),
): {
  nextProfile: WorldGrindProfile;
  claimed: { pesos: number; xp: number; leveledUp: boolean; newLevel: number } | null;
} {
  const prev = ensureFreshDailyBounties(prevRaw, todayManila);
  if (!hasTodayShiftLog || prev.shiftBonusClaimedDate === todayManila) {
    return { nextProfile: prev, claimed: null };
  }
  const prevLvl = computeGrindLevelState(prev.xp);
  const nextXp = prev.xp + SHIFT_BONUS_XP;
  const nextLvl = computeGrindLevelState(nextXp);
  return {
    nextProfile: {
      ...prev,
      pesos: prev.pesos + SHIFT_BONUS_PESOS,
      lifetimePesos: prev.lifetimePesos + SHIFT_BONUS_PESOS,
      xp: nextXp,
      shiftBonusClaimedDate: todayManila,
      updatedAt: new Date().toISOString(),
    },
    claimed: {
      pesos: SHIFT_BONUS_PESOS,
      xp: SHIFT_BONUS_XP,
      leveledUp: nextLvl.level > prevLvl.level,
      newLevel: nextLvl.level,
    },
  };
}

export function buildIslandRecords(entries: readonly WorldGrindLeaderboardEntry[]): WorldIslandRecords {
  let topSpeed: WorldIslandRecords["topSpeedKph"] = null;
  let fastestLap: WorldIslandRecords["fastestKartLapMs"] = null;
  let topGym: WorldIslandRecords["topGymScore"] = null;
  let topCombo: WorldIslandRecords["topDeliveryCombo"] = null;

  for (const e of entries) {
    if (e.bestSpeedKph > 0 && (!topSpeed || e.bestSpeedKph > topSpeed.value)) {
      topSpeed = { userId: e.userId, name: e.name, value: e.bestSpeedKph };
    }
    if (e.bestKartLapMs !== null && e.bestKartLapMs >= 5000 && (!fastestLap || e.bestKartLapMs < fastestLap.value)) {
      fastestLap = { userId: e.userId, name: e.name, value: e.bestKartLapMs };
    }
    if (e.bestGymScore > 0 && (!topGym || e.bestGymScore > topGym.value)) {
      topGym = { userId: e.userId, name: e.name, value: e.bestGymScore };
    }
    if (e.bestDeliveryCombo > 0 && (!topCombo || e.bestDeliveryCombo > topCombo.value)) {
      topCombo = { userId: e.userId, name: e.name, value: e.bestDeliveryCombo };
    }
  }
  return {
    topSpeedKph: topSpeed,
    fastestKartLapMs: fastestLap,
    topGymScore: topGym,
    topDeliveryCombo: topCombo,
  };
}
