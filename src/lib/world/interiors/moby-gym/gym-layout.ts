import {
  aabbFromCenter,
  aabbFromRect,
  circleHitbox,
  type WorldHitbox,
} from "@/lib/world/hitboxes";
import { FLAGSHIP_CAMERA_CONFIG } from "@/lib/world/interiors/shop-shell";
import type { ShopInteriorBounds } from "@/lib/world/layout";
import type { ShopInteriorStation } from "@/lib/world/three-shop-interiors";

export const MOBY_GYM_EXPANDED_BOUNDS: ShopInteriorBounds = {
  minX: -8.65,
  maxX: 15.25,
  minZ: -6.15,
  maxZ: 6.35,
  spawnX: 0,
  spawnZ: 4.85,
  exitMinX: -1.45,
  exitMaxX: 1.45,
  exitThresholdZ: 6.02,
};

export const MOBY_GYM_META = {
  shopId: "gym" as const,
  title: "Moby Gym",
  keeperName: "Coach Marcus",
  greeting: "Welcome to Moby Gym! Weights, turf, and the East Boxing Arena are open.",
};

export const MOBY_GYM_CAMERA_CONFIG = FLAGSHIP_CAMERA_CONFIG;

/**
 * Pure geometry-matched Moby Gym interior hitboxes & stations (exported for deterministic unit tests).
 */
export function buildMobyGymLayoutData(): {
  hitboxes: WorldHitbox[];
  stations: ShopInteriorStation[];
} {
  const hitboxes: WorldHitbox[] = [
    // Reception & Protein Juice Bar (North-Center)
    aabbFromRect(-2.8, -6.4, 5.6, 2.02),
    // NW Olympic Squat Cage + Bench & Plate Storage Tree + Chalk Bucket
    aabbFromRect(-7.52, -5.85, 2.04, 1.85),
    circleHitbox(-4.45, -5.85, 0.42),
    circleHitbox(-8.35, -5.65, 0.34),
    // West Mirror Wall 2-Tier Dumbbell Rack + 2 Adjustable Free-Weight Benches
    aabbFromRect(-8.85, -1.65, 0.85, 4.3),
    aabbFromCenter(-6.2, -0.55, 1.48, 0.66),
    aabbFromCenter(-6.2, 1.55, 1.48, 0.66),
    // SW Mobility & Foam Roller Rack
    aabbFromCenter(-8.55, 4.7, 0.55, 1.4),
    // Center Dual-Tower Cable Crossover (wide 3.88m open center passage!)
    aabbFromCenter(-2.35, -2.15, 0.82, 1.0),
    aabbFromCenter(2.35, -2.15, 0.82, 1.0),
    // Functional Turf Push Sled + Plyo Box / Kettlebell Rack
    aabbFromCenter(0.95, 0.35, 0.85, 1.15),
    aabbFromCenter(-2.85, 1.65, 0.9, 2.35),
    // NE Lockers, Slatted Oak Bench, Water Fountain & Snake Plant
    aabbFromRect(4.35, -6.65, 4.5, 0.72),
    aabbFromCenter(6.55, -4.55, 2.4, 0.56),
    circleHitbox(8.55, -4.65, 0.38),
    circleHitbox(4.05, -6.15, 0.36),
    // East Wall Boxing Bag, 3 Treadmills, Air Bike & Rower
    circleHitbox(7.85, -1.75, 0.34),
    aabbFromRect(6.55, -0.58, 2.35, 3.86),
    aabbFromCenter(7.65, 4.65, 1.35, 0.72),
    aabbFromCenter(4.85, 4.25, 0.68, 2.15),
    // East Boxing Pavilion Steel-and-Glass Partition Wall (x = 9.25, open central archway z: -2.2..2.2)
    aabbFromRect(9.1, -6.5, 0.3, 4.3),
    aabbFromRect(9.1, 2.2, 0.3, 4.3),
    // East Boxing Pavilion Championship Ring (3.8m x 3.8m centered at 12.5, -0.35)
    aabbFromCenter(12.5, -0.35, 3.88, 3.88),
    // South NFC Entry Turnstile Pillars
    aabbFromCenter(-1.85, 5.45, 0.36, 0.65),
    aabbFromCenter(1.85, 5.45, 0.36, 0.65),
  ];

  const stations: ShopInteriorStation[] = [
    {
      id: "exit-door",
      kind: "exit",
      label: "Step Outside",
      hint: "Back to OJT Island",
      interactX: 0,
      interactZ: 5.65,
    },
    {
      id: "shop-counter",
      kind: "counter",
      label: `Talk to ${MOBY_GYM_META.keeperName}`,
      hint: "Workouts & Shakes",
      interactX: 0,
      interactZ: -3.72,
    },
    {
      id: "gym-squat-bench",
      kind: "workout",
      minigameId: "squat-bench",
      label: "Barbell Bench Press",
      hint: "5-Rep Press Mini-Game",
      interactX: -4.85,
      interactZ: -4.55,
      actionX: -6.5,
      actionZ: -4.78,
      actionYaw: 0,
      unseatX: -4.85,
      unseatZ: -4.55,
    },
    {
      id: "gym-incline-press",
      kind: "workout",
      minigameId: "incline-db-press",
      label: "Incline Dumbbell Press",
      hint: "5-Rep Incline Press",
      interactX: -4.95,
      interactZ: -0.55,
      actionX: -6.28,
      actionZ: -0.55,
      actionYaw: -Math.PI * 0.5,
      unseatX: -4.95,
      unseatZ: -0.55,
    },
    {
      id: "gym-db-bench",
      kind: "workout",
      minigameId: "dumbbell-curl",
      label: "Seated Dumbbell Bicep Curls",
      hint: "L/R Curl Rhythm",
      interactX: -4.95,
      interactZ: 1.55,
      actionX: -6.48,
      actionZ: 1.55,
      actionYaw: -Math.PI * 0.5,
      unseatX: -4.95,
      unseatZ: 1.55,
    },
    {
      id: "gym-boxing-ring",
      kind: "experience",
      experienceAction: "gym-boxing-ring",
      label: "Championship Boxing Ring",
      hint: "1v1 PvP or vs Bot",
      interactX: 9.95,
      interactZ: -0.35,
      actionX: 11.75,
      actionZ: -0.35,
      actionYaw: Math.PI * 0.5,
      unseatX: 9.95,
      unseatZ: -0.35,
    },
    {
      id: "gym-boxing-bag",
      kind: "workout",
      minigameId: "boxing-bag",
      label: "Heavy Bag Boxing",
      hint: "Jab / Cross / Hook",
      interactX: 6.75,
      interactZ: -1.75,
      actionX: 7.05,
      actionZ: -1.75,
      actionYaw: Math.PI * 0.5,
      unseatX: 6.75,
      unseatZ: -1.75,
    },
    {
      id: "gym-turf-sled",
      kind: "workout",
      minigameId: "turf-sled",
      label: "Prowler Sled Push",
      hint: "5m Turf Sprint",
      interactX: 0.95,
      interactZ: 1.65,
      actionX: 0.95,
      actionZ: 3.31,
      actionYaw: Math.PI,
      unseatX: 0.0,
      unseatZ: 1.65,
    },
    {
      id: "gym-treadmill",
      kind: "workout",
      minigameId: "treadmill-run",
      label: "Treadmill Tempo Run",
      hint: "Pace-Keeper Run",
      interactX: 5.8,
      interactZ: 1.35,
      actionX: 7.55,
      actionZ: 1.35,
      actionYaw: Math.PI * 0.5,
      unseatX: 5.8,
      unseatZ: 1.35,
    },
    {
      id: "gym-rower",
      kind: "workout",
      minigameId: "ergo-row",
      label: "Indoor Rowing Ergometer",
      hint: "Drive & Release",
      interactX: 3.95,
      interactZ: 4.25,
      actionX: 4.85,
      actionZ: 4.48,
      actionYaw: Math.PI,
      unseatX: 3.95,
      unseatZ: 4.25,
    },
    {
      id: "gym-cable-crossover",
      kind: "workout",
      minigameId: "cable-fly",
      label: "Cable Crossover Chest Fly",
      hint: "Peak Squeeze Mini-Game",
      interactX: 0,
      interactZ: -1.25,
      actionX: 0,
      actionZ: -1.78,
      actionYaw: 0,
      unseatX: 0,
      unseatZ: -1.25,
    },
    {
      id: "gym-stretch-mat",
      kind: "workout",
      minigameId: "mobility-stretch",
      label: "Mat Mobility & Balance",
      hint: "Balance Mini-Game",
      interactX: -6.8,
      interactZ: 3.35,
      actionX: -7.55,
      actionZ: 4.75,
      actionYaw: 0,
      unseatX: -6.8,
      unseatZ: 3.35,
    },
    {
      id: "gym-locker-bench",
      kind: "seat",
      label: "Rest at Locker Bench",
      hint: "Recovery & Lockers",
      interactX: 6.55,
      interactZ: -3.72,
      seatX: 6.55,
      seatZ: -4.55,
      seatYaw: 0,
      unseatX: 6.55,
      unseatZ: -3.72,
    },
  ];

  return { hitboxes, stations };
}
