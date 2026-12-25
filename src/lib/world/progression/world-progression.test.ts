import { describe, expect, it } from "vitest";
import {
  computeDeliveryNavMetrics,
  computeDeliveryPerformanceBonus,
  createActiveDeliveryRun,
  generateDeliveryContract,
  getActiveDeliveryTarget,
  getDeliveryComboMultiplier,
} from "@/lib/world/progression/world-delivery";
import {
  applyClaimDailyShiftBonus,
  applyClaimWorldBounty,
  applyWorldGrindEvent,
  assignIslandCrowns,
  buildDailyBountiesForDate,
  computeGrindLevelState,
  countReadyBounties,
  createInitialWorldGrindProfile,
  ensureFreshDailyBounties,
  getWinStreakMultiplier,
  SHIFT_BONUS_PESOS,
  SHIFT_BONUS_XP,
} from "@/lib/world/progression/world-progression";
import {
  applyBuyShopItem,
  applyEquipShopItem,
  applyOpenSupplyCrate,
  applyPeryaColorBet,
  buildIslandRecords,
  extractOwnedDeskUpgrades,
} from "@/lib/world/progression/world-shop-actions";
import {
  SUPPLY_CRATE_DUPLICATE_REFUND,
  SUPPLY_CRATE_PRICE_PESOS,
} from "@/lib/world/progression/world-shop-catalog";
import {
  checkSpeedTrapCrossing,
  WORLD_SPEED_TRAPS,
} from "@/lib/world/progression/world-speed-traps";
import { rollPeryaColorGame } from "@/lib/world/progression/world-perya";

describe("world Phase 1-3 grind progression, delivery & prestige shop engine", () => {
  it("scales win-streak multipliers up to 2.0x and resets streak on competitive loss", () => {
    expect(getWinStreakMultiplier(0)).toBe(1.0);
    expect(getWinStreakMultiplier(1)).toBe(1.0);
    expect(getWinStreakMultiplier(2)).toBe(1.2);
    expect(getWinStreakMultiplier(3)).toBe(1.4);
    expect(getWinStreakMultiplier(4)).toBe(1.7);
    expect(getWinStreakMultiplier(5)).toBe(2.0);

    let profile = createInitialWorldGrindProfile("2026-12-25");
    for (let i = 0; i < 5; i += 1) {
      const res = applyWorldGrindEvent(profile, { activity: "badminton", won: true }, "2026-12-25");
      profile = res.nextProfile;
      if (i === 4) {
        expect(res.reward.streakMultiplier).toBe(2.0);
        expect(res.reward.pesos).toBe(280);
      }
    }
    expect(profile.winStreak).toBe(5);
    expect(profile.bestStreak).toBe(5);

    const npcRes = applyWorldGrindEvent(profile, { activity: "npc", won: true }, "2026-12-25");
    expect(npcRes.nextProfile.winStreak).toBe(5);

    const lossRes = applyWorldGrindEvent(npcRes.nextProfile, { activity: "basketball", won: false }, "2026-12-25");
    expect(lossRes.nextProfile.winStreak).toBe(0);
    expect(lossRes.nextProfile.bestStreak).toBe(5);
    expect(lossRes.reward.pesos).toBeGreaterThan(0);
  });

  it("deterministically generates 3 daily bounties per Manila date, tracks progress, and awards 1-tap claim once", () => {
    const dayA = buildDailyBountiesForDate("2026-12-25");
    const dayASame = buildDailyBountiesForDate("2026-12-25");
    expect(dayA).toHaveLength(3);
    expect(dayA.map((b) => b.id)).toEqual(dayASame.map((b) => b.id));
    expect(new Set(dayA.map((b) => b.id)).size).toBe(3);

    let profile = createInitialWorldGrindProfile("2026-12-25");
    profile = applyWorldGrindEvent(profile, { activity: "kart", won: true, placement: 1 }, "2026-12-25").nextProfile;
    profile = applyWorldGrindEvent(profile, { activity: "kart", won: true, placement: 1 }, "2026-12-25").nextProfile;

    const readyBounty = profile.bounties.find((b) => b.progress >= b.target);
    expect(readyBounty).toBeDefined();
    expect(countReadyBounties(profile, false)).toBeGreaterThanOrEqual(1);

    const beforePesos = profile.pesos;
    const claimRes = applyClaimWorldBounty(profile, readyBounty!.id, "2026-12-25");
    expect(claimRes.claimed).not.toBeNull();
    expect(claimRes.nextProfile.pesos).toBe(beforePesos + readyBounty!.rewardPesos);
    expect(applyClaimWorldBounty(claimRes.nextProfile, readyBounty!.id, "2026-12-25").claimed).toBeNull();

    const nextDay = ensureFreshDailyBounties(claimRes.nextProfile, "2026-12-26");
    expect(nextDay.dailyDate).toBe("2026-12-26");
    expect(nextDay.bounties.every((b) => b.progress === 0 && !b.claimed)).toBe(true);
  });

  it("unlocks daily OJT shift bonus only when today's shift is logged and assigns island crowns cleanly", () => {
    const base = createInitialWorldGrindProfile("2026-12-25");
    expect(applyClaimDailyShiftBonus(base, false, "2026-12-25").claimed).toBeNull();

    const claimed = applyClaimDailyShiftBonus(base, true, "2026-12-25");
    expect(claimed.claimed?.pesos).toBe(SHIFT_BONUS_PESOS);
    expect(claimed.claimed?.xp).toBe(SHIFT_BONUS_XP);
    expect(applyClaimDailyShiftBonus(claimed.nextProfile, true, "2026-12-25").claimed).toBeNull();

    expect(computeGrindLevelState(0).level).toBe(1);
    expect(computeGrindLevelState(1000).level).toBeGreaterThan(2);

    const ranked = assignIslandCrowns([
      { userId: "u1", name: "Alice", avatarUrl: null, avatarStyle: null, level: 4, title: "Tambayan Regular", xp: 900, pesos: 500, lifetimePesos: 800, totalWins: 6, bestStreak: 4, winStreak: 2, bestSpeedKph: 142, bestKartLapMs: 36500, bestGymScore: 95, bestDeliveryCombo: 4, deskUpgrades: ["ultrawide"] },
      { userId: "u2", name: "Bob", avatarUrl: null, avatarStyle: null, level: 3, title: "Tambayan Regular", xp: 600, pesos: 1200, lifetimePesos: 1500, totalWins: 4, bestStreak: 2, winStreak: 0, bestSpeedKph: 118, bestKartLapMs: 34200, bestGymScore: 120, bestDeliveryCombo: 2, deskUpgrades: [] },
    ]);
    expect(ranked[0]?.userId).toBe("u1");
    expect(ranked[0]?.crowns).toContain("top-grinder");
    expect(ranked[0]?.crowns).toContain("streak-king");
    expect(ranked[1]?.crowns).toContain("richest");

    const records = buildIslandRecords(ranked);
    expect(records.topSpeedKph).toEqual({ userId: "u1", name: "Alice", value: 142 });
    expect(records.fastestKartLapMs).toEqual({ userId: "u2", name: "Bob", value: 34200 });
    expect(records.topGymScore).toEqual({ userId: "u2", name: "Bob", value: 120 });
    expect(records.topDeliveryCombo).toEqual({ userId: "u1", name: "Alice", value: 4 });
  });

  it("generates Phase 2 Express Delivery runs with compass navigation, speed tips, and combo payouts", () => {
    const contract = generateDeliveryContract(0, 0, "jabili", () => 0.25);
    expect(contract.vendorId).toBe("jabili");
    expect(contract.pickup.id).not.toBe(contract.dropoff.id);
    expect(contract.distanceMeters).toBeGreaterThanOrEqual(30);

    // Starting right on top of the pickup transitions straight to dropoff phase
    const immediateRun = createActiveDeliveryRun(
      contract.pickup.wx,
      contract.pickup.wy,
      3,
      "jabili",
      () => 0.25,
    );
    expect(immediateRun.phase).toBe("dropoff");
    expect(getActiveDeliveryTarget(immediateRun).id).toBe(immediateRun.contract.dropoff.id);

    const navNorth = computeDeliveryNavMetrics(100, 500, {
      id: "t",
      label: "North",
      district: "D",
      wx: 100,
      wy: 100,
    });
    expect(navNorth.cardinal).toBe("N");
    expect(navNorth.distanceMeters).toBe(10);

    expect(getDeliveryComboMultiplier(1)).toBe(1.0);
    expect(getDeliveryComboMultiplier(4)).toBe(2.0);
    const bonus = computeDeliveryPerformanceBonus(immediateRun);
    expect(bonus.speedTip).toBeGreaterThan(0);
    expect(bonus.comboMult).toBe(1.5);
    expect(bonus.totalBonus).toBeLessThanOrEqual(80);

    const base = createInitialWorldGrindProfile("2026-12-25");
    const afterDel = applyWorldGrindEvent(
      base,
      { activity: "delivery", won: true, performanceBonus: bonus.totalBonus, deliveryCombo: 3 },
      "2026-12-25",
    );
    expect(afterDel.nextProfile.deliveriesCompleted).toBe(1);
    expect(afterDel.nextProfile.bestDeliveryCombo).toBe(3);
    expect(afterDel.reward.pesos).toBeGreaterThan(130);
  });

  it("applies Phase 3 Food Buffs, Prestige Shop purchases/equips, and Barangay Supply Crates with duplicate refunds", () => {
    const rich = { ...createInitialWorldGrindProfile("2026-12-25"), pesos: 2500, lifetimePesos: 2500 };

    // Buy Jabili Chickenjoy Bucket (+30% Pesos x3)
    const boughtBuff = applyBuyShopItem(rich, "buff-jabili-bucket");
    expect(boughtBuff.ok).toBe(true);
    if (!boughtBuff.ok) return;
    expect(boughtBuff.nextProfile.activeBuff?.remainingUses).toBe(3);
    const boosted = applyWorldGrindEvent(boughtBuff.nextProfile, { activity: "badminton", won: true }, "2026-12-25");
    expect(boosted.reward.pesos).toBe(Math.round(140 * 1.3));
    expect(boosted.nextProfile.activeBuff?.remainingUses).toBe(2);

    // Buy 7-Evelyn Streak Shield and verify winStreak is preserved on a competitive loss
    const withStreak = { ...boosted.nextProfile, winStreak: 3 };
    const shielded = applyBuyShopItem(withStreak, "buff-seven-shield");
    expect(shielded.ok).toBe(true);
    if (!shielded.ok) return;
    const savedLoss = applyWorldGrindEvent(shielded.nextProfile, { activity: "basketball", won: false }, "2026-12-25");
    expect(savedLoss.nextProfile.winStreak).toBe(3);
    expect(savedLoss.nextProfile.activeBuff).toBeNull();

    // Buy Daeng exhaust -> auto-equips; duplicate buy rejected; unequip resets to stock
    const boughtPipe = applyBuyShopItem(savedLoss.nextProfile, "exhaust-daeng");
    expect(boughtPipe.ok).toBe(true);
    if (!boughtPipe.ok) return;
    expect(boughtPipe.nextProfile.equippedExhaust).toBe("daeng");
    expect(applyBuyShopItem(boughtPipe.nextProfile, "exhaust-daeng").ok).toBe(false);

    const resetPipe = applyEquipShopItem(boughtPipe.nextProfile, "exhaust", null);
    expect(resetPipe.ok).toBe(true);
    if (!resetPipe.ok) return;
    expect(resetPipe.nextProfile.equippedExhaust).toBe("stock");
    expect(applyEquipShopItem(resetPipe.nextProfile, "exhaust", "exhaust-akra").ok).toBe(false);

    // Open Barangay Supply Crate twice on deterministic rare title roll -> 1st unlocks, 2nd refunds +₱125
    const beforeCratePesos = resetPipe.nextProfile.pesos;
    const crate1 = applyOpenSupplyCrate(resetPipe.nextProfile, () => 0.55);
    expect(crate1.ok).toBe(true);
    if (!crate1.ok) return;
    expect(crate1.outcome.isDuplicateRefund).toBe(false);
    expect(crate1.nextProfile.pesos).toBe(beforeCratePesos - SUPPLY_CRATE_PRICE_PESOS);
    expect(crate1.nextProfile.ownedItemIds).toContain("title-crate-toda");
    expect(crate1.nextProfile.equippedTitle).toBe("TODA Drift God");

    const crate2 = applyOpenSupplyCrate(crate1.nextProfile, () => 0.55);
    expect(crate2.ok).toBe(true);
    if (!crate2.ok) return;
    expect(crate2.outcome.isDuplicateRefund).toBe(true);
    expect(crate2.outcome.bonusPesos).toBe(SUPPLY_CRATE_DUPLICATE_REFUND);
    expect(crate2.nextProfile.pesos).toBe(
      crate1.nextProfile.pesos - SUPPLY_CRATE_PRICE_PESOS + SUPPLY_CRATE_DUPLICATE_REFUND,
    );
  });

  it("triggers Expressway Speed Traps, resolves Perya Color Game bets, and tracks permanent Studio Desk upgrades", () => {
    const trap = WORLD_SPEED_TRAPS[0]!;
    const cooldowns = new Map<string, number>();
    // Below minimum speed -> ignored
    expect(
      checkSpeedTrapCrossing(trap.triggerWx - 40, trap.triggerWy, trap.triggerWx + 40, trap.triggerWy, 60, cooldowns, 50_000),
    ).toBeNull();
    // Above minimum speed crossing gate -> triggers with speed bonus
    const hit = checkSpeedTrapCrossing(
      trap.triggerWx - 40,
      trap.triggerWy,
      trap.triggerWx + 40,
      trap.triggerWy,
      145,
      cooldowns,
      50_000,
    );
    expect(hit).not.toBeNull();
    expect(hit?.speedKph).toBe(145);
    expect(hit?.performanceBonus).toBeGreaterThan(20);
    // Cooldown prevents instant re-trigger
    cooldowns.set(trap.id, 50_000);
    expect(
      checkSpeedTrapCrossing(trap.triggerWx - 40, trap.triggerWy, trap.triggerWx + 40, trap.triggerWy, 145, cooldowns, 55_000),
    ).toBeNull();

    // Perya Color Game: 3x match pays +3x stake (rng 0.0 -> index 0 "red" x3)
    const winRoll = rollPeryaColorGame("red", 50, () => 0.0);
    expect(winRoll.matches).toBe(3);
    expect(winRoll.netDelta).toBe(150);

    const rich = { ...createInitialWorldGrindProfile("2026-12-25"), pesos: 1200, lifetimePesos: 1200 };
    const peryaWin = applyPeryaColorBet(rich, "red", 50, () => 0.0);
    expect(peryaWin.ok).toBe(true);
    if (!peryaWin.ok) return;
    expect(peryaWin.nextProfile.pesos).toBe(1350);

    // Buying permanent 3D OJT Studio Desk upgrades extracts cleanly for the 3D scene
    const boughtDesk = applyBuyShopItem(peryaWin.nextProfile, "desk-ultrawide");
    expect(boughtDesk.ok).toBe(true);
    if (!boughtDesk.ok) return;
    expect(extractOwnedDeskUpgrades(boughtDesk.nextProfile.ownedItemIds)).toContain("ultrawide");

    // Recording speed_trap & kart lap updates personal records
    const afterSpeed = applyWorldGrindEvent(
      boughtDesk.nextProfile,
      { activity: "speed_trap", won: true, speedKph: 145, performanceBonus: 40 },
      "2026-12-25",
    );
    expect(afterSpeed.nextProfile.bestSpeedKph).toBe(145);
  });
});
