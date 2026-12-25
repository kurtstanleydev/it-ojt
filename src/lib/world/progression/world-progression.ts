import { getTodayInManila } from "@/lib/time/manila";
import type {
  MotoExhaustUpgradeId,
  MotoUnderglowId,
  WorldActiveBuff,
} from "@/lib/world/progression/world-shop-catalog";
import type { WorldAvatarStyle } from "@/lib/world/types";

export type WorldGrindActivityId =
  | "kart"
  | "badminton"
  | "pickleball"
  | "basketball"
  | "boxing"
  | "fps"
  | "uno"
  | "ttt"
  | "gym"
  | "npc"
  | "delivery";

export type WorldBountyMetric =
  | "any_match"
  | "any_win"
  | "kart_win"
  | "court_win"
  | "combat_play"
  | "fps_play"
  | "npc_bond"
  | "streak_2"
  | "delivery_done";

export interface WorldDailyBounty {
  readonly id: string;
  readonly metric: WorldBountyMetric;
  readonly title: string;
  readonly target: number;
  readonly progress: number;
  readonly rewardPesos: number;
  readonly rewardXp: number;
  readonly claimed: boolean;
}

export interface WorldGrindProfile {
  readonly pesos: number;
  readonly lifetimePesos: number;
  readonly xp: number;
  readonly winStreak: number;
  readonly bestStreak: number;
  readonly totalGames: number;
  readonly totalWins: number;
  readonly winsByGame: Partial<Record<WorldGrindActivityId, number>>;
  readonly dailyDate: string;
  readonly bounties: readonly WorldDailyBounty[];
  readonly shiftBonusClaimedDate: string | null;
  readonly ownedItemIds: readonly string[];
  readonly equippedTitle: string | null;
  readonly equippedExhaust: MotoExhaustUpgradeId;
  readonly equippedUnderglow: MotoUnderglowId;
  readonly activeBuff: WorldActiveBuff | null;
  readonly deliveriesCompleted: number;
  readonly bestDeliveryCombo: number;
  readonly updatedAt: string;
}

export interface WorldGrindEventInput {
  readonly activity: WorldGrindActivityId;
  readonly won: boolean;
  readonly placement?: number;
  readonly performanceBonus?: number;
  readonly deliveryCombo?: number;
}

export interface WorldGrindRewardSummary {
  readonly activity: WorldGrindActivityId;
  readonly won: boolean;
  readonly pesos: number;
  readonly xp: number;
  readonly streakMultiplier: number;
  readonly newStreak: number;
  readonly leveledUp: boolean;
  readonly newLevel: number;
  readonly newTitle: string;
  readonly newlyReadyBounties: readonly string[];
}

export type WorldIslandCrownId = "top-grinder" | "richest" | "streak-king";

export interface WorldGrindLeaderboardEntry {
  readonly userId: string;
  readonly name: string;
  readonly avatarUrl: string | null;
  readonly avatarStyle: WorldAvatarStyle | null;
  readonly level: number;
  readonly title: string;
  readonly xp: number;
  readonly pesos: number;
  readonly lifetimePesos: number;
  readonly totalWins: number;
  readonly bestStreak: number;
  readonly winStreak: number;
  readonly crowns: readonly WorldIslandCrownId[];
}

export const WORLD_CROWN_LABELS: Record<WorldIslandCrownId, string> = {
  "top-grinder": "Island Legend",
  richest: "Richest Intern",
  "streak-king": "Streak King",
};

export const SHIFT_BONUS_PESOS = 150;
export const SHIFT_BONUS_XP = 80;

const STREET_TITLES: ReadonlyArray<{ readonly minLevel: number; readonly label: string }> = [
  { minLevel: 20, label: "OJT Mythic" },
  { minLevel: 15, label: "Island Legend" },
  { minLevel: 11, label: "Bayan Ace" },
  { minLevel: 8, label: "Barangay Hustler" },
  { minLevel: 5, label: "Plaza Grinder" },
  { minLevel: 3, label: "Tambayan Regular" },
  { minLevel: 1, label: "Rookie Intern" },
];

export const VALID_GRIND_ACTIVITIES: readonly WorldGrindActivityId[] = [
  "kart", "badminton", "pickleball", "basketball", "boxing", "fps", "uno", "ttt", "gym", "npc", "delivery",
];

const COMPETITIVE_ACTIVITIES = new Set<WorldGrindActivityId>([
  "kart", "badminton", "pickleball", "basketball", "boxing", "fps", "uno", "ttt",
]);

const BASE_PAYOUTS: Record<
  WorldGrindActivityId,
  { readonly winPesos: number; readonly losePesos: number; readonly winXp: number; readonly loseXp: number }
> = {
  kart: { winPesos: 160, losePesos: 55, winXp: 95, loseXp: 35 },
  badminton: { winPesos: 140, losePesos: 50, winXp: 85, loseXp: 30 },
  pickleball: { winPesos: 140, losePesos: 50, winXp: 85, loseXp: 30 },
  basketball: { winPesos: 150, losePesos: 55, winXp: 90, loseXp: 35 },
  boxing: { winPesos: 150, losePesos: 55, winXp: 90, loseXp: 35 },
  fps: { winPesos: 170, losePesos: 65, winXp: 105, loseXp: 40 },
  uno: { winPesos: 110, losePesos: 40, winXp: 65, loseXp: 25 },
  ttt: { winPesos: 75, losePesos: 25, winXp: 45, loseXp: 15 },
  gym: { winPesos: 80, losePesos: 45, winXp: 55, loseXp: 25 },
  npc: { winPesos: 25, losePesos: 25, winXp: 20, loseXp: 20 },
  delivery: { winPesos: 130, losePesos: 35, winXp: 80, loseXp: 20 },
};

const BOUNTY_POOL: ReadonlyArray<Omit<WorldDailyBounty, "progress" | "claimed">> = [
  { id: "any-match-2", metric: "any_match", title: "Play 2 mini-game matches", target: 2, rewardPesos: 180, rewardXp: 90 },
  { id: "any-win-2", metric: "any_win", title: "Win 2 matches in any game", target: 2, rewardPesos: 240, rewardXp: 120 },
  { id: "delivery-2", metric: "delivery_done", title: "Complete 2 Express Delivery runs", target: 2, rewardPesos: 260, rewardXp: 130 },
  { id: "kart-win-1", metric: "kart_win", title: "Win a Karting GP race", target: 1, rewardPesos: 250, rewardXp: 125 },
  { id: "court-win-1", metric: "court_win", title: "Win Badminton, Pickleball, or Hoops", target: 1, rewardPesos: 230, rewardXp: 115 },
  { id: "combat-play-1", metric: "combat_play", title: "Finish a Gym set or Boxing bout", target: 1, rewardPesos: 175, rewardXp: 90 },
  { id: "fps-play-1", metric: "fps_play", title: "Complete a Tactical FPS match", target: 1, rewardPesos: 210, rewardXp: 105 },
  { id: "npc-bond-2", metric: "npc_bond", title: "Hang out with 2 Town NPCs", target: 2, rewardPesos: 150, rewardXp: 75 },
  { id: "streak-2", metric: "streak_2", title: "Hit a 2-win streak", target: 1, rewardPesos: 260, rewardXp: 130 },
];

export function xpNeededForLevel(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return 180 + (safe - 1) * 95 + (safe - 1) * (safe - 1) * 18;
}

export function computeGrindLevelState(totalXp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (level < 99) {
    const need = xpNeededForLevel(level);
    if (remaining < need) {
      const title = STREET_TITLES.find((t) => level >= t.minLevel)?.label ?? "Rookie Intern";
      return {
        level,
        title,
        currentLevelXp: remaining,
        nextLevelXp: need,
        progressPct: Math.min(100, Math.round((remaining / need) * 100)),
      };
    }
    remaining -= need;
    level += 1;
  }
  return { level: 99, title: "OJT Mythic", currentLevelXp: 0, nextLevelXp: 1, progressPct: 100 };
}

export function getWinStreakMultiplier(winStreak: number): number {
  if (winStreak >= 5) return 2.0;
  if (winStreak === 4) return 1.7;
  if (winStreak === 3) return 1.4;
  if (winStreak === 2) return 1.2;
  return 1.0;
}

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i += 1) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministically picks 3 varied daily contracts shared across the team for a Manila date. */
export function buildDailyBountiesForDate(dateKey: string): readonly WorldDailyBounty[] {
  const seed = hashDateKey(dateKey);
  const picked: WorldDailyBounty[] = [];
  const usedIdx = new Set<number>();
  // Slot 0: always pick from the first 2 universal match/win contracts
  const firstIdx = seed % 2;
  usedIdx.add(firstIdx);
  picked.push({ ...BOUNTY_POOL[firstIdx]!, progress: 0, claimed: false });
  // Slots 1 & 2: pick 2 distinct specialized contracts from the remaining 6
  const specializedLen = BOUNTY_POOL.length - 2;
  let cursor = (seed >>> 3) % specializedLen;
  while (picked.length < 3) {
    const idx = 2 + cursor;
    if (!usedIdx.has(idx)) {
      usedIdx.add(idx);
      picked.push({ ...BOUNTY_POOL[idx]!, progress: 0, claimed: false });
    }
    cursor = (cursor + 1 + ((seed >>> 7) % 3)) % specializedLen;
  }
  return picked;
}

export function createInitialWorldGrindProfile(dateKey = getTodayInManila()): WorldGrindProfile {
  return {
    pesos: 0,
    lifetimePesos: 0,
    xp: 0,
    winStreak: 0,
    bestStreak: 0,
    totalGames: 0,
    totalWins: 0,
    winsByGame: {},
    dailyDate: dateKey,
    bounties: buildDailyBountiesForDate(dateKey),
    shiftBonusClaimedDate: null,
    ownedItemIds: [],
    equippedTitle: null,
    equippedExhaust: "stock",
    equippedUnderglow: "none",
    activeBuff: null,
    deliveriesCompleted: 0,
    bestDeliveryCombo: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function ensureFreshDailyBounties(
  profile: WorldGrindProfile,
  todayManila = getTodayInManila(),
): WorldGrindProfile {
  if (profile.dailyDate === todayManila && profile.bounties.length === 3) return profile;
  return {
    ...profile,
    dailyDate: todayManila,
    bounties: buildDailyBountiesForDate(todayManila),
  };
}

function bountyIncrement(bounty: WorldDailyBounty, ev: WorldGrindEventInput, nextStreak: number): number {
  switch (bounty.metric) {
    case "any_match":
      return COMPETITIVE_ACTIVITIES.has(ev.activity) ? 1 : 0;
    case "any_win":
      return COMPETITIVE_ACTIVITIES.has(ev.activity) && ev.won ? 1 : 0;
    case "kart_win":
      return ev.activity === "kart" && ev.won ? 1 : 0;
    case "court_win":
      return (ev.activity === "badminton" || ev.activity === "pickleball" || ev.activity === "basketball") && ev.won
        ? 1
        : 0;
    case "combat_play":
      return ev.activity === "gym" || ev.activity === "boxing" ? 1 : 0;
    case "fps_play":
      return ev.activity === "fps" ? 1 : 0;
    case "npc_bond":
      return ev.activity === "npc" ? 1 : 0;
    case "streak_2":
      return nextStreak >= 2 ? 1 : 0;
    case "delivery_done":
      return ev.activity === "delivery" && ev.won ? 1 : 0;
    default:
      return 0;
  }
}

export function applyWorldGrindEvent(
  prevRaw: WorldGrindProfile,
  input: WorldGrindEventInput,
  todayManila = getTodayInManila(),
): { nextProfile: WorldGrindProfile; reward: WorldGrindRewardSummary } {
  const prev = ensureFreshDailyBounties(prevRaw, todayManila);
  const spec = BASE_PAYOUTS[input.activity];
  const isCompetitive = COMPETITIVE_ACTIVITIES.has(input.activity);
  const buff = prev.activeBuff;
  const shieldSaved =
    isCompetitive && !input.won && prev.winStreak > 0 && buff?.effect === "streak_shield" && buff.remainingUses > 0;
  const nextStreak = isCompetitive ? (input.won ? prev.winStreak + 1 : shieldSaved ? prev.winStreak : 0) : prev.winStreak;
  const multiplier = isCompetitive && input.won ? getWinStreakMultiplier(nextStreak) : 1.0;

  let basePesos = input.won ? spec.winPesos : spec.losePesos;
  let baseXp = input.won ? spec.winXp : spec.loseXp;
  if (input.activity === "kart" && typeof input.placement === "number") {
    if (input.placement === 1) {
      basePesos = 175;
      baseXp = 105;
    } else if (input.placement === 2) {
      basePesos = 125;
      baseXp = 75;
    } else if (input.placement === 3) {
      basePesos = 95;
      baseXp = 60;
    }
  }
  const perfBonus = Math.max(0, Math.min(80, Math.round(input.performanceBonus ?? 0)));
  const buffPesosMult = buff?.effect === "pesos_30" && input.activity !== "npc" ? 1.3 : 1.0;
  const buffXpMult = buff?.effect === "xp_25" && input.activity !== "npc" ? 1.25 : 1.0;
  const pesos = Math.round((basePesos + perfBonus) * multiplier * buffPesosMult);
  const xp = Math.round((baseXp + Math.round(perfBonus * 0.5)) * multiplier * buffXpMult);

  let nextBuff: WorldActiveBuff | null = buff;
  const consumedBuff =
    buff &&
    (shieldSaved ||
      (input.activity !== "npc" && (buff.effect === "pesos_30" || buff.effect === "xp_25")));
  if (consumedBuff && buff) {
    nextBuff =
      buff.remainingUses > 1 ? { ...buff, remainingUses: buff.remainingUses - 1 } : null;
  }

  const prevLvl = computeGrindLevelState(prev.xp);
  const nextXp = prev.xp + xp;
  const nextLvl = computeGrindLevelState(nextXp);

  const newlyReadyBounties: string[] = [];
  const nextBounties = prev.bounties.map((b) => {
    if (b.claimed) return b;
    const inc = bountyIncrement(b, input, nextStreak);
    if (inc <= 0) return b;
    const nextProgress = Math.min(b.target, b.progress + inc);
    if (b.progress < b.target && nextProgress >= b.target) {
      newlyReadyBounties.push(b.title);
    }
    return { ...b, progress: nextProgress };
  });

  const nextWinsByGame = { ...prev.winsByGame };
  if (input.won || !isCompetitive) {
    nextWinsByGame[input.activity] = (nextWinsByGame[input.activity] ?? 0) + 1;
  }

  const nextProfile: WorldGrindProfile = {
    ...prev,
    pesos: prev.pesos + pesos,
    lifetimePesos: prev.lifetimePesos + pesos,
    xp: nextXp,
    winStreak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
    totalGames: prev.totalGames + (isCompetitive ? 1 : 0),
    totalWins: prev.totalWins + (isCompetitive && input.won ? 1 : 0),
    winsByGame: nextWinsByGame,
    bounties: nextBounties,
    activeBuff: nextBuff,
    deliveriesCompleted: prev.deliveriesCompleted + (input.activity === "delivery" && input.won ? 1 : 0),
    bestDeliveryCombo:
      input.activity === "delivery" && input.won
        ? Math.max(prev.bestDeliveryCombo, Math.max(1, Math.round(input.deliveryCombo ?? 1)))
        : prev.bestDeliveryCombo,
    updatedAt: new Date().toISOString(),
  };

  return {
    nextProfile,
    reward: {
      activity: input.activity,
      won: input.won,
      pesos,
      xp,
      streakMultiplier: multiplier,
      newStreak: nextStreak,
      leveledUp: nextLvl.level > prevLvl.level,
      newLevel: nextLvl.level,
      newTitle: nextLvl.title,
      newlyReadyBounties,
    },
  };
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

export function countReadyBounties(profile: WorldGrindProfile, hasTodayShiftLog = false): number {
  const bountyCount = profile.bounties.filter((b) => !b.claimed && b.progress >= b.target).length;
  const shiftReady = hasTodayShiftLog && profile.shiftBonusClaimedDate !== profile.dailyDate ? 1 : 0;
  return bountyCount + shiftReady;
}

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
