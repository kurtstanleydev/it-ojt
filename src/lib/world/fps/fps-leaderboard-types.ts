import type { FpsGameMode, FpsWeaponId } from "@/lib/world/fps/fps-types";
import type { WorldAvatarStyle } from "@/lib/world/types";

export type FpsRankTier =
  | "Silver"
  | "Gold Nova"
  | "Master Guardian"
  | "Legendary Eagle"
  | "Supreme"
  | "Global Elite";

export interface FpsModeStatBucket {
  matches: number;
  wins: number;
  kills: number;
  deaths: number;
  headshots: number;
}

export interface FpsCareerStats {
  matches: number;
  wins: number;
  kills: number;
  deaths: number;
  headshots: number;
  bestStreak: number;
  favoriteWeapon: FpsWeaponId;
  updatedAt: string;
  byMode: Record<FpsGameMode, FpsModeStatBucket>;
}

export interface FpsLeaderboardEntry {
  userId: string;
  name: string;
  avatarUrl: string | null;
  avatarStyle: WorldAvatarStyle | null;
  rankTier: FpsRankTier;
  matches: number;
  wins: number;
  kills: number;
  deaths: number;
  headshots: number;
  bestStreak: number;
  kd: number;
  hsPct: number;
  favoriteWeapon: FpsWeaponId;
  byMode: Record<FpsGameMode, FpsModeStatBucket>;
}

export interface FpsMatchResultPayload {
  mode: FpsGameMode;
  won: boolean;
  kills: number;
  deaths: number;
  headshots: number;
  bestStreak: number;
  favoriteWeapon: FpsWeaponId;
}

export function createEmptyModeBucket(): FpsModeStatBucket {
  return { matches: 0, wins: 0, kills: 0, deaths: 0, headshots: 0 };
}

export function createEmptyFpsCareerStats(): FpsCareerStats {
  return {
    matches: 0,
    wins: 0,
    kills: 0,
    deaths: 0,
    headshots: 0,
    bestStreak: 0,
    favoriteWeapon: "ak47",
    updatedAt: new Date(0).toISOString(),
    byMode: {
      "1v1": createEmptyModeBucket(),
      ffa: createEmptyModeBucket(),
      tdm: createEmptyModeBucket(),
    },
  };
}

export function computeFpsRankTier(kills: number, wins: number): FpsRankTier {
  const score = kills + wins * 18;
  if (score >= 450) return "Global Elite";
  if (score >= 280) return "Supreme";
  if (score >= 165) return "Legendary Eagle";
  if (score >= 85) return "Master Guardian";
  if (score >= 30) return "Gold Nova";
  return "Silver";
}

export function computeKdRatio(kills: number, deaths: number): number {
  return Math.round((kills / Math.max(1, deaths)) * 100) / 100;
}

export function computeHeadshotPct(headshots: number, kills: number): number {
  if (kills <= 0) return 0;
  return Math.min(100, Math.round((headshots / kills) * 100));
}
