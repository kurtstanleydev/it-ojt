import type { GymMinigameId, WorldShopZoneId } from "@/lib/world/types";

export type GymRank = "S" | "A" | "B";
export type GymCueSfx = "perfect" | "good" | "miss" | "punch" | "step" | "fanfare";
export type PunchCue = "left" | "right" | "power";

export interface GymHudDisplay {
  gauge: number;
  targetMin: number;
  targetMax: number;
  progress: number;
  total: number;
  timeLeft: number;
  combo: number;
  cue: PunchCue | "hold" | "press" | "balance";
  feedback: string;
  feedbackTone: "gold" | "good" | "miss" | "neutral";
  holding: boolean;
}

export interface GymSimState {
  minigameId: GymMinigameId;
  done: boolean;
  elapsed: number;
  gauge: number;
  dir: -1 | 1;
  reps: number;
  points: number;
  combo: number;
  expectedSide: -1 | 1;
  punchIndex: number;
  holding: boolean;
  steerDir: -1 | 0 | 1;
  inZoneSec: number;
  targetCenter: number;
  animPhase: number;
  animSide: -1 | 0 | 1;
  animIntensity: number;
  impactSeq: number;
  trackProgress: number;
  feedback: string;
  feedbackTone: GymHudDisplay["feedbackTone"];
}

export interface GymMinigameResult {
  id: GymMinigameId;
  title: string;
  rank: GymRank;
  scorePercent: number;
  summary: string;
  rewardBadge: string;
  activityText: string;
  speech: string;
}

export interface GymSimOutcome {
  sfx?: GymCueSfx;
  finished?: GymMinigameResult;
}

export const PUNCH_SEQUENCE: readonly PunchCue[] = [
  "left", "right", "left", "power", "right", "left",
  "power", "left", "right", "right", "left", "power",
];

export interface MinigameUiLabels {
  readonly completeHeading?: string;
  readonly pressLabel?: string;
  readonly holdLabel?: string;
  readonly releaseLabel?: string;
  readonly leftLabel?: string;
  readonly rightLabel?: string;
  readonly centerLabel?: string;
  readonly perfectText?: string;
  readonly goodText?: string;
  readonly missText?: string;
  readonly overHoldText?: string;
  readonly underHoldText?: string;
  readonly balanceSteadyText?: string;
  readonly unitLabel?: string;
}

export interface GymMinigameSpec {
  readonly id: GymMinigameId;
  readonly shopId: WorldShopZoneId;
  readonly shopName: string;
  readonly stationId: string;
  readonly title: string;
  readonly subtitle: string;
  readonly controlHint: string;
  readonly mechanic:
    | "timing-reps"
    | "alternating-rhythm"
    | "combo-punch"
    | "sprint-dash"
    | "pace-keep"
    | "hold-release"
    | "balance-hold";
  readonly targetCount: number;
  readonly durationSec: number;
  readonly rewardBadge: string;
  readonly cameraOffset: readonly [number, number, number];
  readonly cameraLookOffset: readonly [number, number, number];
  readonly ui?: MinigameUiLabels;
}

export const GYM_MINIGAME_SPECS: Record<GymMinigameId, GymMinigameSpec> = {
  "squat-bench": {
    id: "squat-bench",
    shopId: "gym",
    shopName: "Moby Gym",
    stationId: "gym-squat-bench",
    title: "Barbell Bench Press",
    subtitle: "Hit Space inside the green zone to press 5 clean reps",
    controlHint: "SPACE / PRESS",
    mechanic: "timing-reps",
    targetCount: 5,
    durationSec: 25,
    rewardBadge: "+15 STR",
    cameraOffset: [2.65, 1.9, 1.95],
    cameraLookOffset: [0, 0.85, -0.25],
  },
  "incline-db-press": {
    id: "incline-db-press",
    shopId: "gym",
    shopName: "Moby Gym",
    stationId: "gym-incline-press",
    title: "Incline Dumbbell Press",
    subtitle: "Hit Space inside the green zone to lock out 5 incline reps",
    controlHint: "SPACE / PRESS",
    mechanic: "timing-reps",
    targetCount: 5,
    durationSec: 25,
    rewardBadge: "+14 CHEST",
    cameraOffset: [-1.75, 1.65, 2.25],
    cameraLookOffset: [0.05, 0.92, 0],
  },
  "dumbbell-curl": {
    id: "dumbbell-curl",
    shopId: "gym",
    shopName: "Moby Gym",
    stationId: "gym-db-bench",
    title: "Seated Dumbbell Bicep Curls",
    subtitle: "Alternate Left & Right curls in smooth rhythm",
    controlHint: "A / D or ← / →",
    mechanic: "alternating-rhythm",
    targetCount: 10,
    durationSec: 20,
    rewardBadge: "+12 ARM",
    cameraOffset: [-1.75, 1.55, 2.2],
    cameraLookOffset: [0.08, 0.95, 0],
  },
  "boxing-bag": {
    id: "boxing-bag",
    shopId: "gym",
    shopName: "Moby Gym",
    stationId: "gym-boxing-bag",
    title: "Heavy Bag Boxing",
    subtitle: "Match Jab (A), Cross (D) & Power Hook (Space)",
    controlHint: "A · D · SPACE",
    mechanic: "combo-punch",
    targetCount: 12,
    durationSec: 16,
    rewardBadge: "+15 PWR",
    cameraOffset: [-2.3, 1.6, 2.0],
    cameraLookOffset: [0.4, 1.02, 0],
  },
  "turf-sled": {
    id: "turf-sled",
    shopId: "gym",
    shopName: "Moby Gym",
    stationId: "gym-turf-sled",
    title: "Prowler Sled Push",
    subtitle: "Alternate Left / Right strides across the 5M sprint turf",
    controlHint: "A / D or ← / →",
    mechanic: "sprint-dash",
    targetCount: 22,
    durationSec: 14,
    rewardBadge: "+18 PWR",
    cameraOffset: [-2.85, 1.9, 1.85],
    cameraLookOffset: [0.1, 0.85, -0.45],
  },
  "treadmill-run": {
    id: "treadmill-run",
    shopId: "gym",
    shopName: "Moby Gym",
    stationId: "gym-treadmill",
    title: "Treadmill Tempo Run",
    subtitle: "Tap Step steadily to hold speed inside the green zone",
    controlHint: "SPACE / STEP",
    mechanic: "pace-keep",
    targetCount: 100,
    durationSec: 10,
    rewardBadge: "+14 STA",
    cameraOffset: [-2.45, 1.75, 1.95],
    cameraLookOffset: [0.25, 1.08, 0],
  },
  "ergo-row": {
    id: "ergo-row",
    shopId: "gym",
    shopName: "Moby Gym",
    stationId: "gym-rower",
    title: "Indoor Rowing Ergometer",
    subtitle: "Hold Pull to drive back, release inside the target finish",
    controlHint: "HOLD & RELEASE SPACE",
    mechanic: "hold-release",
    targetCount: 5,
    durationSec: 24,
    rewardBadge: "+14 STA",
    cameraOffset: [-2.45, 1.6, 1.55],
    cameraLookOffset: [0, 0.85, -0.2],
  },
  "cable-fly": {
    id: "cable-fly",
    shopId: "gym",
    shopName: "Moby Gym",
    stationId: "gym-cable-crossover",
    title: "Cable Crossover Chest Fly",
    subtitle: "Hold Squeeze to peak contraction, then release cleanly",
    controlHint: "HOLD & RELEASE SPACE",
    mechanic: "hold-release",
    targetCount: 5,
    durationSec: 24,
    rewardBadge: "+14 CHEST",
    cameraOffset: [0.35, 1.68, 3.15],
    cameraLookOffset: [0, 1.05, -0.15],
  },
  "mobility-stretch": {
    id: "mobility-stretch",
    shopId: "gym",
    shopName: "Moby Gym",
    stationId: "gym-stretch-mat",
    title: "Mat Mobility & Balance",
    subtitle: "Keep the balance orb centered inside the calm ring",
    controlHint: "A / D or ← / →",
    mechanic: "balance-hold",
    targetCount: 100,
    durationSec: 9,
    rewardBadge: "+20 HP",
    cameraOffset: [2.15, 1.58, 2.25],
    cameraLookOffset: [0, 0.95, 0],
  },
};

export const ALL_SHOP_MINIGAMES: readonly GymMinigameSpec[] = Object.values(
  GYM_MINIGAME_SPECS,
);

export function getShopMinigames(
  shopId: WorldShopZoneId,
): readonly GymMinigameSpec[] {
  return ALL_SHOP_MINIGAMES.filter((spec) => spec.shopId === shopId);
}

export const GYM_MINIGAME_LIST: readonly GymMinigameSpec[] =
  getShopMinigames("gym");

export function getGymMinigameByStationId(
  stationId: string,
): GymMinigameSpec | null {
  for (const spec of ALL_SHOP_MINIGAMES) {
    if (spec.stationId === stationId) return spec;
  }
  return null;
}

/** Evaluates a normalized cursor [0..1] against a target sweet zone [center - halfW..center + halfW]. */
export function scoreSweetSpot(
  cursor: number,
  center = 0.5,
  perfectHalf = 0.09,
  goodHalf = 0.21,
): "perfect" | "good" | "miss" {
  const delta = Math.abs(cursor - center);
  if (delta <= perfectHalf) return "perfect";
  if (delta <= goodHalf) return "good";
  return "miss";
}

export function computeGymRank(scorePercent: number): GymRank {
  if (scorePercent >= 85) return "S";
  if (scorePercent >= 60) return "A";
  return "B";
}

export function buildGymMinigameResult(
  id: GymMinigameId,
  scorePercent: number,
  detail: string,
): GymMinigameResult {
  const spec = GYM_MINIGAME_SPECS[id];
  const clamped = Math.max(0, Math.min(100, Math.round(scorePercent)));
  const rank = computeGymRank(clamped);
  return {
    id,
    title: spec.title,
    rank,
    scorePercent: clamped,
    summary: detail,
    rewardBadge: spec.rewardBadge,
    activityText: `scored ${rank} Rank (${clamped}%) on ${spec.title} at ${spec.shopName}`,
    speech: `${spec.title}: ${rank} Rank! (${detail})`,
  };
}
