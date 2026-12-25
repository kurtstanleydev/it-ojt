import "server-only";
import { z } from "zod";
import { createDistributedRateLimiter } from "@/lib/api/rate-limit";
import { resolveAvatarUrl } from "@/lib/photos/avatar-resolver";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getTodayInManila } from "@/lib/time/manila";
import {
  applyClaimDailyShiftBonus,
  applyClaimWorldBounty,
  applyWorldGrindEvent,
  assignIslandCrowns,
  buildDailyBountiesForDate,
  computeGrindLevelState,
  createInitialWorldGrindProfile,
  ensureFreshDailyBounties,
  VALID_GRIND_ACTIVITIES,
  type WorldDailyBounty,
  type WorldGrindActivityId,
  type WorldGrindLeaderboardEntry,
  type WorldGrindProfile,
} from "@/lib/world/progression/world-progression";
import {
  applyBuyShopItem,
  applyEquipShopItem,
  applyOpenSupplyCrate,
  applyPeryaColorBet,
  buildIslandRecords,
  extractOwnedDeskUpgrades,
} from "@/lib/world/progression/world-shop-actions";
import type { WorldIslandRecords } from "@/lib/world/progression/world-progression";
import {
  WORLD_SHOP_ITEM_BY_ID,
  type MotoExhaustUpgradeId,
  type MotoUnderglowId,
  type WorldActiveBuff,
} from "@/lib/world/progression/world-shop-catalog";
import type { WorldAvatarStyle } from "@/lib/world/types";
import type { Json } from "@/types/database.types";

const grindPostLimiter = createDistributedRateLimiter({
  namespace: "world-grind-post",
  windowSeconds: 60,
  maxAttempts: 45,
});

export const worldGrindPostSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("event"),
      activity: z.enum([
        "kart", "badminton", "pickleball", "basketball", "boxing", "fps", "uno", "ttt", "gym", "npc", "delivery", "speed_trap",
      ]),
      won: z.boolean(),
      placement: z.number().int().min(1).max(12).optional(),
      performanceBonus: z.number().min(0).max(80).optional(),
      deliveryCombo: z.number().int().min(1).max(99).optional(),
      speedKph: z.number().min(1).max(320).optional(),
      kartLapMs: z.number().int().min(5000).max(600_000).optional(),
      gymScore: z.number().int().min(1).max(100_000).optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal("claim_bounty"),
      bountyId: z.string().min(1).max(40),
    })
    .strict(),
  z
    .object({
      kind: z.literal("claim_shift_bonus"),
    })
    .strict(),
  z
    .object({
      kind: z.literal("buy_item"),
      itemId: z.string().min(1).max(48),
    })
    .strict(),
  z
    .object({
      kind: z.literal("equip_item"),
      slot: z.enum(["exhaust", "underglow", "title"]),
      itemId: z.string().min(1).max(48).nullable(),
    })
    .strict(),
  z
    .object({
      kind: z.literal("open_crate"),
    })
    .strict(),
  z
    .object({
      kind: z.literal("perya_bet"),
      betColor: z.enum(["red", "blue", "yellow", "green", "white", "pink"]),
      betPesos: z.union([z.literal(10), z.literal(25), z.literal(50), z.literal(100)]),
    })
    .strict(),
]);

export type WorldGrindPostPayload = z.infer<typeof worldGrindPostSchema>;

function safeInt(v: unknown, max = 10_000_000): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(max, Math.floor(v)));
}

export function parseWorldGrindProfile(
  rawUiPrefs: unknown,
  todayManila = getTodayInManila(),
): WorldGrindProfile {
  if (!rawUiPrefs || typeof rawUiPrefs !== "object") {
    return createInitialWorldGrindProfile(todayManila);
  }
  const raw = (rawUiPrefs as Record<string, unknown>).worldGrind;
  if (!raw || typeof raw !== "object") {
    return createInitialWorldGrindProfile(todayManila);
  }
  const o = raw as Record<string, unknown>;
  const dailyDate = typeof o.dailyDate === "string" ? o.dailyDate : todayManila;
  const template = buildDailyBountiesForDate(dailyDate);
  const rawBounties = Array.isArray(o.bounties) ? o.bounties : [];
  const rawById = new Map<string, Record<string, unknown>>();
  for (const item of rawBounties) {
    if (item && typeof item === "object" && typeof (item as Record<string, unknown>).id === "string") {
      rawById.set((item as Record<string, unknown>).id as string, item as Record<string, unknown>);
    }
  }
  const bounties: WorldDailyBounty[] = template.map((tpl) => {
    const saved = rawById.get(tpl.id);
    if (!saved) return tpl;
    return {
      ...tpl,
      progress: Math.min(tpl.target, safeInt(saved.progress, tpl.target)),
      claimed: Boolean(saved.claimed),
    };
  });

  const winsByGame: Partial<Record<WorldGrindActivityId, number>> = {};
  if (o.winsByGame && typeof o.winsByGame === "object") {
    const rec = o.winsByGame as Record<string, unknown>;
    for (const act of VALID_GRIND_ACTIVITIES) {
      const n = safeInt(rec[act], 100_000);
      if (n > 0) winsByGame[act] = n;
    }
  }

  const ownedItemIds = Array.isArray(o.ownedItemIds)
    ? [...new Set(o.ownedItemIds.filter((id): id is string => typeof id === "string" && WORLD_SHOP_ITEM_BY_ID.has(id)))]
    : [];
  const equippedExhaust: MotoExhaustUpgradeId =
    o.equippedExhaust === "daeng" || o.equippedExhaust === "akra" ? o.equippedExhaust : "stock";
  const equippedUnderglow: MotoUnderglowId =
    o.equippedUnderglow === "cyan" || o.equippedUnderglow === "gold" || o.equippedUnderglow === "rose"
      ? o.equippedUnderglow
      : "none";
  const equippedTitle = typeof o.equippedTitle === "string" && o.equippedTitle.length <= 40 ? o.equippedTitle : null;
  let activeBuff: WorldActiveBuff | null = null;
  if (o.activeBuff && typeof o.activeBuff === "object") {
    const ab = o.activeBuff as Record<string, unknown>;
    const effect = ab.effect;
    const rem = safeInt(ab.remainingUses, 10);
    if ((effect === "pesos_30" || effect === "xp_25" || effect === "streak_shield") && rem > 0) {
      activeBuff = {
        itemId: typeof ab.itemId === "string" ? ab.itemId : "buff",
        effect,
        label: typeof ab.label === "string" ? ab.label.slice(0, 48) : "Active Buff",
        remainingUses: rem,
      };
    }
  }

  const pesos = safeInt(o.pesos);
  const parsed: WorldGrindProfile = {
    pesos,
    lifetimePesos: Math.max(pesos, safeInt(o.lifetimePesos)),
    xp: safeInt(o.xp),
    winStreak: safeInt(o.winStreak, 999),
    bestStreak: safeInt(o.bestStreak, 999),
    totalGames: safeInt(o.totalGames, 100_000),
    totalWins: safeInt(o.totalWins, 100_000),
    winsByGame,
    dailyDate,
    bounties,
    shiftBonusClaimedDate:
      typeof o.shiftBonusClaimedDate === "string" ? o.shiftBonusClaimedDate : null,
    ownedItemIds,
    equippedTitle,
    equippedExhaust,
    equippedUnderglow,
    activeBuff,
    deliveriesCompleted: safeInt(o.deliveriesCompleted, 100_000),
    bestDeliveryCombo: safeInt(o.bestDeliveryCombo, 999),
    bestSpeedKph: safeInt(o.bestSpeedKph, 320),
    bestKartLapMs:
      typeof o.bestKartLapMs === "number" && Number.isFinite(o.bestKartLapMs) && o.bestKartLapMs >= 5000
        ? Math.min(600_000, Math.floor(o.bestKartLapMs))
        : null,
    bestGymScore: safeInt(o.bestGymScore, 100_000),
    updatedAt: typeof o.updatedAt === "string" ? o.updatedAt : new Date().toISOString(),
  };

  return ensureFreshDailyBounties(parsed, todayManila);
}

function parseWorldAvatarStyle(rawUiPrefs: unknown): WorldAvatarStyle | null {
  if (!rawUiPrefs || typeof rawUiPrefs !== "object") return null;
  const raw = (rawUiPrefs as Record<string, unknown>).worldStyle;
  return raw && typeof raw === "object" ? (raw as WorldAvatarStyle) : null;
}

async function hasTodayManilaShiftLog(userId: string, todayManila: string): Promise<boolean> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("daily_logs")
    .select("id")
    .eq("user_id", userId)
    .eq("log_date", todayManila)
    .maybeSingle();
  if (error && error.code !== "42703") {
    console.error("Failed checking today's shift log for world bonus:", error.message);
  }
  return Boolean(data?.id);
}

async function persistGrindProfile(
  userId: string,
  rawCurrentPreferences: unknown,
  nextProfile: WorldGrindProfile,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const patch = { worldGrind: nextProfile };
  const supabase = await createServerSupabaseClient();
  const { error: rpcError } = await supabase.rpc("merge_user_ui_preferences", {
    p_patch: patch as unknown as Json,
  });

  if (rpcError) {
    const mergedObj =
      rawCurrentPreferences && typeof rawCurrentPreferences === "object"
        ? { ...(rawCurrentPreferences as Record<string, unknown>), ...patch }
        : patch;
    const { error: updError } = await supabase
      .from("profiles")
      .update({ ui_preferences: mergedObj as unknown as Json })
      .eq("id", userId);
    if (updError && updError.code !== "42703") {
      console.error("Failed saving world progression:", updError.message);
      return { ok: false, error: "Unable to save world progression." };
    }
  }
  return { ok: true };
}

export async function getWorldGrindLeaderboard(
  todayManila = getTodayInManila(),
): Promise<WorldGrindLeaderboardEntry[]> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, ui_preferences");
  if (error || !data) {
    if (error && error.code !== "42703") {
      console.error("Failed reading world progression leaderboard:", error.message);
    }
    return [];
  }

  const rawEntries = await Promise.all(
    data.map(async (row) => {
      const grind = parseWorldGrindProfile(row.ui_preferences, todayManila);
      const lvl = computeGrindLevelState(grind.xp);
      const avatarUrl = row.avatar_url
        ? await resolveAvatarUrl(row.avatar_url).catch(() => null)
        : null;
      return {
        userId: row.id,
        name: row.full_name || "OJT Intern",
        avatarUrl,
        avatarStyle: parseWorldAvatarStyle(row.ui_preferences),
        level: lvl.level,
        title: grind.equippedTitle ?? lvl.title,
        xp: grind.xp,
        pesos: grind.pesos,
        lifetimePesos: grind.lifetimePesos,
        totalWins: grind.totalWins,
        bestStreak: grind.bestStreak,
        winStreak: grind.winStreak,
        bestSpeedKph: grind.bestSpeedKph,
        bestKartLapMs: grind.bestKartLapMs,
        bestGymScore: grind.bestGymScore,
        bestDeliveryCombo: grind.bestDeliveryCombo,
        deskUpgrades: extractOwnedDeskUpgrades(grind.ownedItemIds),
      };
    }),
  );

  return assignIslandCrowns(rawEntries);
}

export async function getWorldGrindSnapshot(userId: string, rawUiPrefs: unknown) {
  const todayManila = getTodayInManila();
  const [leaderboard, hasTodayShiftLog] = await Promise.all([
    getWorldGrindLeaderboard(todayManila),
    hasTodayManilaShiftLog(userId, todayManila),
  ]);
  const profile = parseWorldGrindProfile(rawUiPrefs, todayManila);
  const records = buildIslandRecords(leaderboard);
  return { profile, leaderboard, records, hasTodayShiftLog, currentUserId: userId };
}

export async function handleWorldGrindMutation(
  userId: string,
  rawCurrentPreferences: unknown,
  payload: WorldGrindPostPayload,
): Promise<
  | {
      ok: true;
      profile: WorldGrindProfile;
      leaderboard: WorldGrindLeaderboardEntry[];
      records: WorldIslandRecords;
      hasTodayShiftLog: boolean;
      reward?: unknown;
    }
  | { ok: false; status: number; error: string }
> {
  const retryAfter = await grindPostLimiter.checkAndRecord(userId);
  if (retryAfter !== null) {
    return { ok: false, status: 429, error: "Too many reward requests. Try again shortly." };
  }

  const todayManila = getTodayInManila();
  const prev = parseWorldGrindProfile(rawCurrentPreferences, todayManila);
  const hasTodayShiftLog = await hasTodayManilaShiftLog(userId, todayManila);

  let nextProfile = prev;
  let reward: unknown = null;

  if (payload.kind === "event") {
    const res = applyWorldGrindEvent(prev, payload, todayManila);
    nextProfile = res.nextProfile;
    reward = res.reward;
  } else if (payload.kind === "claim_bounty") {
    const res = applyClaimWorldBounty(prev, payload.bountyId, todayManila);
    if (!res.claimed) {
      return { ok: false, status: 400, error: "Bounty is not ready or already claimed." };
    }
    nextProfile = res.nextProfile;
    reward = res.claimed;
  } else if (payload.kind === "claim_shift_bonus") {
    const res = applyClaimDailyShiftBonus(prev, hasTodayShiftLog, todayManila);
    if (!res.claimed) {
      return { ok: false, status: 400, error: "Log today's OJT shift first or bonus already claimed." };
    }
    nextProfile = res.nextProfile;
    reward = res.claimed;
  } else if (payload.kind === "buy_item") {
    const res = applyBuyShopItem(prev, payload.itemId);
    if (!res.ok) return { ok: false, status: 400, error: res.error };
    nextProfile = res.nextProfile;
    reward = { itemId: payload.itemId };
  } else if (payload.kind === "equip_item") {
    const res = applyEquipShopItem(prev, payload.slot, payload.itemId);
    if (!res.ok) return { ok: false, status: 400, error: res.error };
    nextProfile = res.nextProfile;
    reward = { slot: payload.slot, itemId: payload.itemId };
  } else if (payload.kind === "open_crate") {
    const res = applyOpenSupplyCrate(prev);
    if (!res.ok) return { ok: false, status: 400, error: res.error };
    nextProfile = res.nextProfile;
    reward = res.outcome;
  } else if (payload.kind === "perya_bet") {
    const res = applyPeryaColorBet(prev, payload.betColor, payload.betPesos);
    if (!res.ok) return { ok: false, status: 400, error: res.error };
    nextProfile = res.nextProfile;
    reward = res.outcome;
  }

  const saved = await persistGrindProfile(userId, rawCurrentPreferences, nextProfile);
  if (!saved.ok) return { ok: false, status: 500, error: saved.error };

  const leaderboard = await getWorldGrindLeaderboard(todayManila);
  const records = buildIslandRecords(leaderboard);
  return { ok: true, profile: nextProfile, leaderboard, records, hasTodayShiftLog, reward };
}
