import type {
  GymMinigameId,
  GymWorkoutLiveState,
  WorldShopZoneId,
} from "@/lib/world/types";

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

export interface GymSimOutcome {
  sfx?: GymCueSfx;
  finished?: GymMinigameResult;
}

const PUNCH_SEQUENCE: readonly PunchCue[] = [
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
  "jabili-fryer": {
    id: "jabili-fryer",
    shopId: "jabili",
    shopName: "Jabili",
    stationId: "jabili-fryer-station",
    title: "Chickenjoy Fryer Drop",
    subtitle: "Hit Space inside the golden zone to crisp 5 Chickenjoy batches",
    controlHint: "SPACE / LIFT",
    mechanic: "timing-reps",
    targetCount: 5,
    durationSec: 24,
    rewardBadge: "+15 CRISP",
    cameraOffset: [2.15, 1.82, 2.2],
    cameraLookOffset: [0, 0.96, -0.58],
    ui: {
      completeHeading: "Kitchen Shift Complete",
      pressLabel: "LIFT BASKET! (SPACE)",
      perfectText: "CRISPY GOLDEN!",
      goodText: "JUICY BATCH!",
      missText: "OVERFRIED — TIMING!",
      unitLabel: "batches",
    },
  },
  "jabili-gravy": {
    id: "jabili-gravy",
    shopId: "jabili",
    shopName: "Jabili",
    stationId: "jabili-gravy-station",
    title: "Unli Gravy Pour",
    subtitle: "Hold Space to pump hot gravy and release right at the brim",
    controlHint: "HOLD & RELEASE SPACE",
    mechanic: "hold-release",
    targetCount: 5,
    durationSec: 24,
    rewardBadge: "+14 SAVORY",
    cameraOffset: [-1.85, 1.68, 1.8],
    cameraLookOffset: [0, 0.96, -0.45],
    ui: {
      completeHeading: "Gravy Bar Mastered",
      holdLabel: "HOLD TO PUMP GRAVY (SPACE)",
      releaseLabel: "RELEASE AT THE BRIM!",
      perfectText: "PERFECT GRAVY BRIM!",
      goodText: "SOLID POUR!",
      overHoldText: "GRAVY OVERFLOW!",
      underHoldText: "NEEDS MORE GRAVY!",
      unitLabel: "saucers",
    },
  },
  "jabili-burger": {
    id: "jabili-burger",
    shopId: "jabili",
    shopName: "Jabili",
    stationId: "jabili-grill-station",
    title: "Yumburger Grill Flip",
    subtitle: "Alternate Left & Right spatula flips across the sizzling grill",
    controlHint: "A / D or ← / →",
    mechanic: "alternating-rhythm",
    targetCount: 10,
    durationSec: 20,
    rewardBadge: "+14 FLIP",
    cameraOffset: [-2.15, 1.82, 2.2],
    cameraLookOffset: [0, 0.96, -0.58],
    ui: {
      completeHeading: "Grill Shift Complete",
      leftLabel: "← FLIP LEFT (A)",
      rightLabel: "FLIP RIGHT (D) →",
      perfectText: "SIZZLING COMBO",
      goodText: "CLEAN FLIP!",
      unitLabel: "flips",
    },
  },
  "jabili-kiosk": {
    id: "jabili-kiosk",
    shopId: "jabili",
    shopName: "Jabili",
    stationId: "jabili-kiosk-station",
    title: "Self-Order Rush",
    subtitle: "Tap Chickenjoy (A), Jolly Spag (Space) & Pie (D) for lunch rush",
    controlHint: "A · SPACE · D",
    mechanic: "combo-punch",
    targetCount: 12,
    durationSec: 16,
    rewardBadge: "+15 SPEED",
    cameraOffset: [1.95, 1.66, 1.9],
    cameraLookOffset: [0, 1.06, -0.48],
    ui: {
      completeHeading: "Order Queue Cleared",
      leftLabel: "CHICKEN (A)",
      centerLabel: "JOLLY SPAG (SPACE)",
      rightLabel: "MANGO PIE (D)",
      perfectText: "COMBO LOCKED!",
      goodText: "ORDER TAPPED!",
      unitLabel: "orders",
    },
  },
  "jabili-tray": {
    id: "jabili-tray",
    shopId: "jabili",
    shopName: "Jabili",
    stationId: "jabili-tray-station",
    title: "Tray Balance Delivery",
    subtitle: "Keep the towering Chickenjoy feast tray balanced steady",
    controlHint: "A / D or ← / →",
    mechanic: "balance-hold",
    targetCount: 100,
    durationSec: 9,
    rewardBadge: "+16 SERVE",
    cameraOffset: [0.35, 1.66, 2.8],
    cameraLookOffset: [0, 1.08, 0],
    ui: {
      completeHeading: "Feast Delivered!",
      balanceSteadyText: "TRAY STEADY & LEVEL!",
    },
  },
  "jabili-mascot": {
    id: "jabili-mascot",
    shopId: "jabili",
    shopName: "Jabili",
    stationId: "jabili-mascot-station",
    title: "Jabili Bee Dance-Off",
    subtitle: "Mirror the Jabili Bee mascot: Wave (A), Jump (Space) & Wave (D)",
    controlHint: "A · SPACE · D",
    mechanic: "combo-punch",
    targetCount: 12,
    durationSec: 16,
    rewardBadge: "+18 JOY",
    cameraOffset: [-1.1, 1.68, 2.45],
    cameraLookOffset: [0.7, 1.02, 0],
    ui: {
      completeHeading: "Bida ang Saya!",
      leftLabel: "WAVE L (A)",
      centerLabel: "HAPPY JUMP (SPACE)",
      rightLabel: "WAVE R (D)",
      perfectText: "BEE GROOVE!",
      goodText: "NICE MOVE!",
      unitLabel: "moves",
    },
  },
  "sev-slurpee": {
    id: "sev-slurpee",
    shopId: "seven-evelyn",
    shopName: "Seven Evelyn",
    stationId: "sev-slurpee-station",
    title: "Slurpee Mountain Swirl",
    subtitle: "Hold Space to swirl frosty Slurpee right up to the dome lid",
    controlHint: "HOLD & RELEASE SPACE",
    mechanic: "hold-release",
    targetCount: 5,
    durationSec: 24,
    rewardBadge: "+15 CHILL",
    cameraOffset: [2.05, 1.76, 2.15],
    cameraLookOffset: [0, 1.02, -0.58],
    ui: {
      completeHeading: "Freeze Master!",
      holdLabel: "HOLD TO SWIRL SLURPEE (SPACE)",
      releaseLabel: "RELEASE AT DOME PEAK!",
      perfectText: "PERFECT SLURPEE DOME!",
      goodText: "FROSTY SWIRL!",
      overHoldText: "BRAIN FREEZE SPILL!",
      underHoldText: "SWIRL HIGHER!",
      unitLabel: "cups",
    },
  },
  "sev-siopao": {
    id: "sev-siopao",
    shopId: "seven-evelyn",
    shopName: "Seven Evelyn",
    stationId: "sev-siopao-station",
    title: "Siopao Steamer Grab",
    subtitle: "Hit Space inside the green steam zone to tong 5 hot Asado buns",
    controlHint: "SPACE / GRAB",
    mechanic: "timing-reps",
    targetCount: 5,
    durationSec: 24,
    rewardBadge: "+14 STEAM",
    cameraOffset: [1.95, 1.78, 2.15],
    cameraLookOffset: [0, 1.0, -0.58],
    ui: {
      completeHeading: "Steamer Shift Complete",
      pressLabel: "TONG SIOPAO! (SPACE)",
      perfectText: "PIPING HOT ASADO!",
      goodText: "FLUFFY GRAB!",
      missText: "SLIPPED TONGS — STEADY!",
      unitLabel: "buns",
    },
  },
  "sev-citycafe": {
    id: "sev-citycafe",
    shopId: "seven-evelyn",
    shopName: "Seven Evelyn",
    stationId: "sev-citycafe-station",
    title: "City Café Foam Froth",
    subtitle: "Tap Space steadily to hold espresso steam inside the crema zone",
    controlHint: "SPACE / STEAM",
    mechanic: "pace-keep",
    targetCount: 100,
    durationSec: 10,
    rewardBadge: "+15 BREW",
    cameraOffset: [-2.05, 1.76, 2.15],
    cameraLookOffset: [0, 1.02, -0.58],
    ui: {
      completeHeading: "City Café Brew Ready!",
      pressLabel: "STEAM FROTH! (SPACE)",
    },
  },
  "sev-cliqq": {
    id: "sev-cliqq",
    shopId: "seven-evelyn",
    shopName: "Seven Evelyn",
    stationId: "sev-cliqq-station",
    title: "CLiQQ Bills & Load Rush",
    subtitle: "Tap E-Load (A), GCash (Space) & Bills (D) to clear the 24/7 queue",
    controlHint: "A · SPACE · D",
    mechanic: "combo-punch",
    targetCount: 12,
    durationSec: 16,
    rewardBadge: "+16 SPEED",
    cameraOffset: [2.25, 1.66, 1.95],
    cameraLookOffset: [-0.5, 1.05, 0],
    ui: {
      completeHeading: "CLiQQ Queue Cleared!",
      leftLabel: "E-LOAD (A)",
      centerLabel: "GCASH (SPACE)",
      rightLabel: "BILLS (D)",
      perfectText: "INSTANT RECEIPT!",
      goodText: "SLIP PRINTED!",
      unitLabel: "slips",
    },
  },
  "sev-checkout": {
    id: "sev-checkout",
    shopId: "seven-evelyn",
    shopName: "Seven Evelyn",
    stationId: "sev-checkout-station",
    title: "Barcode Scanner Rush",
    subtitle: "Alternate Left & Right laser scans across the midnight counter",
    controlHint: "A / D or ← / →",
    mechanic: "alternating-rhythm",
    targetCount: 10,
    durationSec: 20,
    rewardBadge: "+15 BEEP",
    cameraOffset: [-1.95, 1.78, 2.15],
    cameraLookOffset: [0, 0.98, -0.55],
    ui: {
      completeHeading: "Midnight Shift Cleared!",
      leftLabel: "← SCAN LEFT (A)",
      rightLabel: "SCAN RIGHT (D) →",
      perfectText: "HYPER BEEP COMBO",
      goodText: "BEEP! SCANNED!",
      unitLabel: "scans",
    },
  },
  "sev-restock": {
    id: "sev-restock",
    shopId: "seven-evelyn",
    shopName: "Seven Evelyn",
    stationId: "sev-restock-station",
    title: "Midnight Chiller Balance",
    subtitle: "Keep the stacked cold-beverage restock crate steady & level",
    controlHint: "A / D or ← / →",
    mechanic: "balance-hold",
    targetCount: 100,
    durationSec: 9,
    rewardBadge: "+16 STOCK",
    cameraOffset: [-2.65, 1.66, 0.55],
    cameraLookOffset: [0.35, 1.06, 0],
    ui: {
      completeHeading: "Chiller Restocked!",
      balanceSteadyText: "CRATE LEVEL & CHILLED!",
    },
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

export const JABILI_MINIGAME_LIST: readonly GymMinigameSpec[] =
  getShopMinigames("jabili");

export const SEVEN_EVELYN_MINIGAME_LIST: readonly GymMinigameSpec[] =
  getShopMinigames("seven-evelyn");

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

export function createGymSimState(minigameId: GymMinigameId): GymSimState {
  const spec = GYM_MINIGAME_SPECS[minigameId];
  return {
    minigameId,
    done: false,
    elapsed: 0,
    gauge: spec.mechanic === "balance-hold" || spec.mechanic === "pace-keep" ? 0.5 : 0,
    dir: 1,
    reps: 0,
    points: 0,
    combo: 0,
    expectedSide: -1,
    punchIndex: 0,
    holding: false,
    steerDir: 0,
    inZoneSec: 0,
    targetCenter: 0.55,
    animPhase: 0,
    animSide: 0,
    animIntensity: 0,
    impactSeq: 0,
    trackProgress: 0,
    feedback: spec.subtitle,
    feedbackTone: "neutral",
  };
}

function finalizeSim(s: GymSimState, scorePct: number, detail: string): GymSimOutcome {
  s.done = true;
  return {
    sfx: "fanfare",
    finished: buildGymMinigameResult(s.minigameId, scorePct, detail),
  };
}

export function applyGymAction(
  s: GymSimState,
  act: "left" | "right" | "space",
): GymSimOutcome {
  if (s.done) return {};
  const spec = GYM_MINIGAME_SPECS[s.minigameId];

  if (spec.mechanic === "timing-reps" && act === "space") {
    const grade = scoreSweetSpot(s.gauge, 0.5, 0.1, 0.23);
    s.reps += 1;
    s.impactSeq += 1;
    s.animPhase = grade === "miss" ? 0.45 : 1.0;
    s.animIntensity = grade === "perfect" ? 1 : 0.7;
    const sfx: GymCueSfx = grade === "perfect" ? "perfect" : grade === "good" ? "good" : "miss";
    if (grade === "perfect") {
      s.points += 100;
      s.combo += 1;
      s.feedback = spec.ui?.perfectText ?? "PERFECT LOCKOUT!";
      s.feedbackTone = "gold";
    } else if (grade === "good") {
      s.points += 75;
      s.combo += 1;
      s.feedback = spec.ui?.goodText ?? "SOLID REP!";
      s.feedbackTone = "good";
    } else {
      s.points += 35;
      s.combo = 0;
      s.feedback = spec.ui?.missText ?? "WOBBLED — STEADY!";
      s.feedbackTone = "miss";
    }
    if (s.reps >= spec.targetCount) {
      return finalizeSim(
        s,
        s.points / spec.targetCount,
        `${s.reps}/${spec.targetCount} ${spec.ui?.unitLabel ?? "reps"}`,
      );
    }
    return { sfx };
  }

  if (spec.mechanic === "alternating-rhythm" && (act === "left" || act === "right")) {
    const wanted = s.expectedSide === -1 ? "left" : "right";
    if (act === wanted) {
      s.reps += 1;
      s.combo += 1;
      s.points += 100;
      s.animSide = s.expectedSide;
      s.animPhase = 1.0;
      s.impactSeq += 1;
      s.expectedSide = s.expectedSide === -1 ? 1 : -1;
      s.feedback =
        s.combo >= 4
          ? `${spec.ui?.perfectText ?? "CURL COMBO"} x${s.combo}!`
          : (spec.ui?.goodText ?? "NICE CURL!");
      s.feedbackTone = s.combo >= 4 ? "gold" : "good";
      if (s.reps >= spec.targetCount) {
        return finalizeSim(
          s,
          s.points / spec.targetCount,
          `${s.reps} ${spec.ui?.unitLabel ?? "curls"}`,
        );
      }
      return { sfx: s.combo >= 4 ? "perfect" : "good" };
    }
    s.combo = 0;
    s.points = Math.max(0, s.points - 15);
    s.feedback = `SWITCH TO ${wanted.toUpperCase()} SIDE!`;
    s.feedbackTone = "miss";
    return { sfx: "miss" };
  }

  if (spec.mechanic === "combo-punch") {
    const expected = PUNCH_SEQUENCE[s.punchIndex % PUNCH_SEQUENCE.length]!;
    const mapped: PunchCue = act === "space" ? "power" : act;
    if (mapped === expected) {
      s.reps += 1;
      s.punchIndex += 1;
      s.combo += 1;
      s.points += expected === "power" ? 110 : 95;
      s.animSide = expected === "left" ? -1 : expected === "right" ? 1 : 0;
      s.animPhase = 1.0;
      s.animIntensity = expected === "power" ? 1.0 : 0.65;
      s.impactSeq += 1;
      s.feedback =
        expected === "power"
          ? (spec.ui?.perfectText ?? "POWER HOOK!")
          : (spec.ui?.goodText ?? `${expected.toUpperCase()} HIT!`);
      s.feedbackTone = expected === "power" ? "gold" : "good";
      if (s.reps >= spec.targetCount) {
        return finalizeSim(
          s,
          Math.min(100, s.points / spec.targetCount),
          `${s.reps} ${spec.ui?.unitLabel ?? "combo hits"}`,
        );
      }
      return { sfx: spec.shopId === "gym" ? "punch" : expected === "power" ? "perfect" : "good" };
    }
    s.combo = 0;
    const expectedLabel =
      expected === "left"
        ? (spec.ui?.leftLabel ?? "LEFT")
        : expected === "right"
          ? (spec.ui?.rightLabel ?? "RIGHT")
          : (spec.ui?.centerLabel ?? "POWER");
    s.feedback = `HIT ${expectedLabel}!`;
    s.feedbackTone = "miss";
    return { sfx: "miss" };
  }

  if (spec.mechanic === "sprint-dash" && (act === "left" || act === "right")) {
    const wanted = s.expectedSide === -1 ? "left" : "right";
    if (act === wanted) {
      s.reps += 1;
      s.combo += 1;
      s.expectedSide = s.expectedSide === -1 ? 1 : -1;
      s.trackProgress = Math.min(1, s.reps / spec.targetCount);
      s.animPhase = (s.animPhase + 0.5) % 1;
      s.animIntensity = 1.0;
      s.impactSeq += 1;
      s.feedback = `${(s.trackProgress * 5).toFixed(1)}m / 5.0m`;
      s.feedbackTone = s.trackProgress > 0.7 ? "gold" : "good";
      if (s.reps >= spec.targetCount) {
        const speedBonus = Math.max(55, 100 - Math.max(0, s.elapsed - 4.2) * 7);
        return finalizeSim(s, speedBonus, `5.0m in ${s.elapsed.toFixed(1)}s`);
      }
      return { sfx: "step" };
    }
    s.feedback = `ALTERNATE ${wanted.toUpperCase()}!`;
    s.feedbackTone = "miss";
    return {};
  }

  if (spec.mechanic === "pace-keep" && act === "space") {
    s.gauge = Math.min(1, s.gauge + 0.14);
    s.animIntensity = Math.max(0.35, s.gauge);
    return { sfx: "step" };
  }
  return {};
}

export function releaseGymHold(s: GymSimState): GymSimOutcome {
  const spec = GYM_MINIGAME_SPECS[s.minigameId];
  if (s.done || spec.mechanic !== "hold-release" || !s.holding) return {};
  s.holding = false;
  const grade = scoreSweetSpot(s.gauge, 0.79, 0.11, 0.22);
  s.reps += 1;
  s.impactSeq += 1;
  const sfx: GymCueSfx = grade === "perfect" ? "perfect" : grade === "good" ? "good" : "miss";
  if (grade === "perfect") {
    s.points += 100;
    s.combo += 1;
    s.feedback = spec.ui?.perfectText ?? "PERFECT PEAK PULL!";
    s.feedbackTone = "gold";
  } else if (grade === "good") {
    s.points += 75;
    s.combo += 1;
    s.feedback = spec.ui?.goodText ?? "GOOD CONTROL!";
    s.feedbackTone = "good";
  } else {
    s.points += 40;
    s.combo = 0;
    s.feedback =
      s.gauge > 0.9
        ? (spec.ui?.overHoldText ?? "OVER-PULLED!")
        : (spec.ui?.underHoldText ?? "HOLD LONGER!");
    s.feedbackTone = "miss";
  }
  s.gauge = 0;
  if (s.reps >= spec.targetCount) {
    return finalizeSim(
      s,
      s.points / spec.targetCount,
      `${s.reps}/${spec.targetCount} ${spec.ui?.unitLabel ?? "sets"}`,
    );
  }
  return { sfx };
}

export function stepGymSim(s: GymSimState, dt: number): GymSimOutcome {
  if (s.done) return {};
  const spec = GYM_MINIGAME_SPECS[s.minigameId];
  s.elapsed += dt;
  const timeLeft = Math.max(0, spec.durationSec - s.elapsed);

  if (spec.mechanic === "timing-reps") {
    const speed = 1.05 + s.reps * 0.14;
    s.gauge += s.dir * speed * dt;
    if (s.gauge >= 1) { s.gauge = 1; s.dir = -1; }
    if (s.gauge <= 0) { s.gauge = 0; s.dir = 1; }
    s.animPhase = Math.max(0, s.animPhase - dt * 1.4);
  } else if (spec.mechanic === "alternating-rhythm" || spec.mechanic === "combo-punch") {
    s.animPhase = Math.max(0, s.animPhase - dt * 3.8);
    s.animIntensity = Math.max(0, s.animIntensity - dt * 2.2);
  } else if (spec.mechanic === "sprint-dash") {
    s.animIntensity = Math.max(0.15, s.animIntensity - dt * 1.8);
  } else if (spec.mechanic === "pace-keep") {
    s.targetCenter = 0.56 + Math.sin(s.elapsed * 0.9) * 0.16;
    s.gauge = Math.max(0, s.gauge - dt * 0.34);
    s.animPhase = (s.animPhase + dt * (1.2 + s.gauge * 2.8)) % 1;
    s.animIntensity = s.gauge;
    if (Math.abs(s.gauge - s.targetCenter) <= 0.16) {
      s.inZoneSec += dt;
      s.feedback = "PERFECT PACE!";
      s.feedbackTone = "gold";
    } else {
      s.feedback = s.gauge < s.targetCenter ? "TAP FASTER!" : "EASE UP!";
      s.feedbackTone = "neutral";
    }
  } else if (spec.mechanic === "hold-release") {
    if (s.holding) {
      s.gauge = Math.min(1, s.gauge + dt * 0.72);
      s.animPhase = s.gauge;
      s.animIntensity = s.gauge;
    } else {
      s.animPhase = Math.max(0, s.animPhase - dt * 2.6);
      s.animIntensity = Math.max(0, s.animIntensity - dt * 2.2);
    }
  } else if (spec.mechanic === "balance-hold") {
    const drift = Math.sin(s.elapsed * 1.7) * 0.34 + Math.cos(s.elapsed * 2.9) * 0.16;
    s.gauge = Math.max(0, Math.min(1, s.gauge + (drift + s.steerDir * 0.85) * dt));
    s.animPhase = (s.gauge - 0.5) * 2;
    if (Math.abs(s.gauge - 0.5) <= 0.17) {
      s.inZoneSec += dt;
      s.feedback = spec.ui?.balanceSteadyText ?? "STEADY & BALANCED";
      s.feedbackTone = "gold";
    } else {
      s.feedback = s.gauge < 0.5 ? "LEAN RIGHT →" : "← LEAN LEFT";
      s.feedbackTone = "neutral";
    }
  }

  if (timeLeft <= 0) {
    if (spec.mechanic === "pace-keep" || spec.mechanic === "balance-hold") {
      return finalizeSim(s, (s.inZoneSec / spec.durationSec) * 100, `${s.inZoneSec.toFixed(1)}s in zone`);
    }
    const pct = Math.min(100, (s.points / Math.max(1, spec.targetCount)) || (s.reps / spec.targetCount) * 100);
    return finalizeSim(s, pct, `${s.reps}/${spec.targetCount} done`);
  }
  return {};
}

export function snapshotGymPose(s: GymSimState): GymWorkoutLiveState {
  return {
    kind: s.minigameId,
    phase: s.animPhase,
    intensity: s.animIntensity,
    side: s.animSide,
    impactSeq: s.impactSeq,
    trackProgress: s.trackProgress,
  };
}

export function snapshotGymDisplay(s: GymSimState): GymHudDisplay {
  const spec = GYM_MINIGAME_SPECS[s.minigameId];
  const tMin = spec.mechanic === "pace-keep" ? Math.max(0, s.targetCenter - 0.16) : spec.mechanic === "hold-release" ? 0.68 : 0.34;
  const tMax = spec.mechanic === "pace-keep" ? Math.min(1, s.targetCenter + 0.16) : spec.mechanic === "hold-release" ? 0.9 : 0.66;
  const cue: GymHudDisplay["cue"] =
    spec.mechanic === "combo-punch"
      ? PUNCH_SEQUENCE[s.punchIndex % PUNCH_SEQUENCE.length]!
      : spec.mechanic === "alternating-rhythm" || spec.mechanic === "sprint-dash"
        ? (s.expectedSide === -1 ? "left" : "right")
        : spec.mechanic === "hold-release"
          ? "hold"
          : spec.mechanic === "balance-hold"
            ? "balance"
            : "press";
  return {
    gauge: s.gauge,
    targetMin: tMin,
    targetMax: tMax,
    progress:
      spec.mechanic === "pace-keep" || spec.mechanic === "balance-hold"
        ? Math.round((s.inZoneSec / spec.durationSec) * 100)
        : s.reps,
    total: spec.targetCount,
    timeLeft: Math.max(0, spec.durationSec - s.elapsed),
    combo: s.combo,
    cue,
    feedback: s.feedback,
    feedbackTone: s.feedbackTone,
    holding: s.holding,
  };
}
