import { describe, expect, it } from "vitest";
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

describe("world Phase 1 grind progression engine", () => {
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

    // Non-competitive NPC bond must NOT reset win streak
    const npcRes = applyWorldGrindEvent(profile, { activity: "npc", won: true }, "2026-12-25");
    expect(npcRes.nextProfile.winStreak).toBe(5);

    // Competitive loss resets winStreak to 0 while keeping bestStreak and granting participation payout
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
    // Win 2 Karting GP races to satisfy the slot-0 universal bounty ("any_match" or "any_win")
    profile = applyWorldGrindEvent(profile, { activity: "kart", won: true, placement: 1 }, "2026-12-25").nextProfile;
    profile = applyWorldGrindEvent(profile, { activity: "kart", won: true, placement: 1 }, "2026-12-25").nextProfile;

    const readyBounty = profile.bounties.find((b) => b.progress >= b.target);
    expect(readyBounty).toBeDefined();
    expect(countReadyBounties(profile, false)).toBeGreaterThanOrEqual(1);

    const beforePesos = profile.pesos;
    const claimRes = applyClaimWorldBounty(profile, readyBounty!.id, "2026-12-25");
    expect(claimRes.claimed).not.toBeNull();
    expect(claimRes.nextProfile.pesos).toBe(beforePesos + readyBounty!.rewardPesos);

    // Double-claim is strictly blocked
    const dupClaim = applyClaimWorldBounty(claimRes.nextProfile, readyBounty!.id, "2026-12-25");
    expect(dupClaim.claimed).toBeNull();

    // New Manila day refreshes daily bounties cleanly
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
      { userId: "u1", name: "Alice", avatarUrl: null, avatarStyle: null, level: 4, title: "Tambayan Regular", xp: 900, pesos: 500, lifetimePesos: 800, totalWins: 6, bestStreak: 4, winStreak: 2 },
      { userId: "u2", name: "Bob", avatarUrl: null, avatarStyle: null, level: 3, title: "Tambayan Regular", xp: 600, pesos: 1200, lifetimePesos: 1500, totalWins: 4, bestStreak: 2, winStreak: 0 },
    ]);
    expect(ranked[0]?.userId).toBe("u1");
    expect(ranked[0]?.crowns).toContain("top-grinder");
    expect(ranked[0]?.crowns).toContain("streak-king");
    expect(ranked[1]?.crowns).toContain("richest");
  });
});
