import "server-only";
import { z } from "zod";
import { resolveAvatarUrl } from "@/lib/photos/avatar-resolver";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  computeFpsRankTier,
  computeHeadshotPct,
  computeKdRatio,
  createEmptyFpsCareerStats,
  createEmptyModeBucket,
  type FpsCareerStats,
  type FpsLeaderboardEntry,
  type FpsMatchResultPayload,
  type FpsModeStatBucket,
} from "@/lib/world/fps/fps-leaderboard-types";
import type { FpsGameMode, FpsWeaponId } from "@/lib/world/fps/fps-types";
import type { WorldAvatarStyle } from "@/lib/world/types";
import type { Json } from "@/types/database.types";

const VALID_WEAPONS: readonly FpsWeaponId[] = [
  "knife", "usp", "deagle", "ak47", "m4a1", "famas", "mp5", "p90", "shotgun", "scout", "awp",
];

export const fpsMatchResultSchema = z
  .object({
    mode: z.enum(["1v1", "ffa", "tdm"]),
    won: z.boolean(),
    kills: z.number().int().min(0).max(60),
    deaths: z.number().int().min(0).max(120),
    headshots: z.number().int().min(0).max(60),
    bestStreak: z.number().int().min(0).max(60),
    favoriteWeapon: z.enum(["knife", "usp", "deagle", "ak47", "m4a1", "famas", "mp5", "p90", "shotgun", "scout", "awp"]),
  })
  .strict();

function safeInt(v: unknown, max = 100000): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(max, Math.floor(v)));
}

function parseModeBucket(raw: unknown): FpsModeStatBucket {
  if (!raw || typeof raw !== "object") return createEmptyModeBucket();
  const o = raw as Record<string, unknown>;
  const kills = safeInt(o.kills);
  return {
    matches: safeInt(o.matches),
    wins: safeInt(o.wins),
    kills,
    deaths: safeInt(o.deaths),
    headshots: Math.min(kills, safeInt(o.headshots)),
  };
}

export function parseFpsCareerStats(rawUiPrefs: unknown): FpsCareerStats | null {
  if (!rawUiPrefs || typeof rawUiPrefs !== "object") return null;
  const raw = (rawUiPrefs as Record<string, unknown>).fpsLeaderboard;
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const matches = safeInt(o.matches);
  const kills = safeInt(o.kills);
  if (matches === 0 && kills === 0) return null;

  const byModeRaw = (o.byMode && typeof o.byMode === "object"
    ? o.byMode
    : {}) as Record<string, unknown>;
  const fav = VALID_WEAPONS.includes(o.favoriteWeapon as FpsWeaponId)
    ? (o.favoriteWeapon as FpsWeaponId)
    : "ak47";

  return {
    matches,
    wins: Math.min(matches, safeInt(o.wins)),
    kills,
    deaths: safeInt(o.deaths),
    headshots: Math.min(kills, safeInt(o.headshots)),
    bestStreak: safeInt(o.bestStreak, 100),
    favoriteWeapon: fav,
    updatedAt: typeof o.updatedAt === "string" ? o.updatedAt : new Date().toISOString(),
    byMode: {
      "1v1": parseModeBucket(byModeRaw["1v1"]),
      ffa: parseModeBucket(byModeRaw.ffa),
      tdm: parseModeBucket(byModeRaw.tdm),
    },
  };
}

export function mergeFpsMatchIntoCareer(
  prev: FpsCareerStats | null,
  input: FpsMatchResultPayload,
): FpsCareerStats {
  const base = prev ?? createEmptyFpsCareerStats();
  const safeHeadshots = Math.min(input.kills, input.headshots);
  const modeKey: FpsGameMode = input.mode;
  const prevBucket = base.byMode[modeKey] ?? createEmptyModeBucket();

  return {
    matches: base.matches + 1,
    wins: base.wins + (input.won ? 1 : 0),
    kills: base.kills + input.kills,
    deaths: base.deaths + input.deaths,
    headshots: base.headshots + safeHeadshots,
    bestStreak: Math.max(base.bestStreak, input.bestStreak),
    favoriteWeapon: input.favoriteWeapon,
    updatedAt: new Date().toISOString(),
    byMode: {
      ...base.byMode,
      [modeKey]: {
        matches: prevBucket.matches + 1,
        wins: prevBucket.wins + (input.won ? 1 : 0),
        kills: prevBucket.kills + input.kills,
        deaths: prevBucket.deaths + input.deaths,
        headshots: prevBucket.headshots + safeHeadshots,
      },
    },
  };
}

function parseWorldAvatarStyle(rawUiPrefs: unknown): WorldAvatarStyle | null {
  if (!rawUiPrefs || typeof rawUiPrefs !== "object") return null;
  const raw = (rawUiPrefs as Record<string, unknown>).worldStyle;
  if (!raw || typeof raw !== "object") return null;
  return raw as WorldAvatarStyle;
}

export async function getFpsLeaderboard(): Promise<FpsLeaderboardEntry[]> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, ui_preferences");

  if (error || !data) {
    if (error && error.code !== "42703") {
      console.error("Failed reading FPS leaderboard:", error.message);
    }
    return [];
  }

  const rows = await Promise.all(
    data.map(async (row) => {
      const stats = parseFpsCareerStats(row.ui_preferences);
      if (!stats) return null;
      const avatarUrl = row.avatar_url
        ? await resolveAvatarUrl(row.avatar_url).catch(() => null)
        : null;
      return {
        userId: row.id,
        name: row.full_name || "OJT Player",
        avatarUrl,
        avatarStyle: parseWorldAvatarStyle(row.ui_preferences),
        rankTier: computeFpsRankTier(stats.kills, stats.wins),
        matches: stats.matches,
        wins: stats.wins,
        kills: stats.kills,
        deaths: stats.deaths,
        headshots: stats.headshots,
        bestStreak: stats.bestStreak,
        kd: computeKdRatio(stats.kills, stats.deaths),
        hsPct: computeHeadshotPct(stats.headshots, stats.kills),
        favoriteWeapon: stats.favoriteWeapon,
        byMode: stats.byMode,
      } satisfies FpsLeaderboardEntry;
    }),
  );

  return rows
    .filter((r): r is FpsLeaderboardEntry => r !== null)
    .sort((a, b) => b.wins - a.wins || b.kills - a.kills || b.kd - a.kd);
}

export async function recordFpsMatchResult(
  userId: string,
  rawCurrentPreferences: unknown,
  input: FpsMatchResultPayload,
): Promise<{ ok: true; selfStats: FpsCareerStats; entries: FpsLeaderboardEntry[] } | { ok: false; error: string }> {
  const prev = parseFpsCareerStats(rawCurrentPreferences);
  const nextStats = mergeFpsMatchIntoCareer(prev, input);
  const patch = { fpsLeaderboard: nextStats };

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
      console.error("Failed saving FPS match stats:", updError.message);
      return { ok: false, error: "Unable to save FPS leaderboard stats." };
    }
  }

  const entries = await getFpsLeaderboard();
  return { ok: true, selfStats: nextStats, entries };
}
