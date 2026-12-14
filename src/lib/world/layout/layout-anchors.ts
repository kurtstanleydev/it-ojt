import type { WorldBounds2D } from "@/lib/world/hitboxes";
import type { WorldShopZoneId } from "@/lib/world/types";

export const SHOP_ZONE_IDS: ReadonlySet<WorldShopZoneId> = new Set([
  "gym",
  "starsbak",
  "jabili",
  "seven-evelyn",
]);

export function isShopZoneId(id: string): id is WorldShopZoneId {
  return SHOP_ZONE_IDS.has(id as WorldShopZoneId);
}

export interface ShopInteriorBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly spawnX: number;
  readonly spawnZ: number;
  readonly exitMinX: number;
  readonly exitMaxX: number;
  readonly exitThresholdZ: number;
}

// Default Animal Crossing Shop Interior Room Dimensions (meters in 3D: 11.6m x 8.6m)
export const SHOP_INTERIOR_BOUNDS: ShopInteriorBounds = {
  minX: -5.25,
  maxX: 5.25,
  minZ: -3.65,
  maxZ: 3.95,
  spawnX: 0,
  spawnZ: 2.65,
  exitMinX: -1.25,
  exitMaxX: 1.25,
  exitThresholdZ: 3.68,
};

// Shared Flagship Expanded Shop Interior Dimensions (meters in 3D: 18.4m x 13.6m)
export const FLAGSHIP_INTERIOR_BOUNDS: ShopInteriorBounds = {
  minX: -8.65,
  maxX: 8.65,
  minZ: -6.15,
  maxZ: 6.35,
  spawnX: 0,
  spawnZ: 4.85,
  exitMinX: -1.45,
  exitMaxX: 1.45,
  exitThresholdZ: 6.02,
};

export const MOBY_GYM_INTERIOR_BOUNDS = FLAGSHIP_INTERIOR_BOUNDS;
export const JABILI_INTERIOR_BOUNDS = FLAGSHIP_INTERIOR_BOUNDS;
export const SEVEN_EVELYN_INTERIOR_BOUNDS = FLAGSHIP_INTERIOR_BOUNDS;
export const STARSBAK_INTERIOR_BOUNDS = FLAGSHIP_INTERIOR_BOUNDS;

export function toInteriorWorldBounds(bounds: ShopInteriorBounds): WorldBounds2D {
  return {
    minX: bounds.minX,
    maxX: bounds.maxX,
    minY: bounds.minZ,
    maxY: bounds.maxZ,
  };
}

export const SHOP_INTERIOR_WORLD_BOUNDS: WorldBounds2D = toInteriorWorldBounds(
  SHOP_INTERIOR_BOUNDS,
);

export function isOnInteriorExitMat(
  x: number,
  z: number,
  bounds: ShopInteriorBounds = SHOP_INTERIOR_BOUNDS,
): boolean {
  return (
    z >= bounds.exitThresholdZ &&
    x >= bounds.exitMinX &&
    x <= bounds.exitMaxX
  );
}

// Expanded Spacious Animal Crossing IT OJT Island Town (2600 x 1840 -> 65m x 46m in 3D, >2.1x area!)
export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1840;

// Uniform studio origin offset keeping the 7-OJT cottage interior & 1:1 hitboxes locked together
export const STUDIO_OX = 400; // shifts cottage center x=900 -> x=1300
export const STUDIO_OY = 50; // shifts cottage top y=110 -> y=160 (spacious north garden)

// Centered North OJT Studio Cottage footprint (1040 x 484)
export const OFFICE_LEFT = 380 + STUDIO_OX;
export const OFFICE_RIGHT = 1420 + STUDIO_OX;
export const OFFICE_TOP = 110 + STUDIO_OY;
export const OFFICE_BOTTOM = 594 + STUDIO_OY;
export const WALL_TOP = 64;
export const WALL_THICKNESS = 48;
export const AVATAR_RADIUS = 15;
export const WALK_SPEED = 255;
export const SPRINT_MULTIPLIER = 1.55;

// Single source of truth for major outdoor landmark anchors (shared by 3D builders, hitboxes & engine)
export const TOWN_CENTER_X = 1300;
export const WISHING_POND_POS = { x: 1300, y: 1040 } as const;
export const CAMPFIRE_POS = { x: 1300, y: 1460 } as const;
export const CAMPFIRE_SEAT = { x: 1300, y: 1395 } as const;
export const CAMPFIRE_UNSEAT = { x: 1300, y: 1356 } as const;
export const JEEPNEY_TERMINAL_POS = { x: 845, y: 1100 } as const;
export const BASKETBALL_COURT_POS = { x: 1755, y: 1086 } as const;
export const BASKETBALL_HOOP_POS = { x: 1755, y: 966 } as const;
export const SHOP_CENTERS = {
  gym: { x: 260, y: 340 },
  "seven-evelyn": { x: 2340, y: 340 },
  jabili: { x: 330, y: 1080 },
  starsbak: { x: 2270, y: 1080 },
} as const;

// Unified floor heights (eliminates all floating glitches & shadow acne!)
export const GROUND_Y = 0;
export const OFFICE_FLOOR_Y = 0.1;
export const PORCH_FLOOR_Y = 0.06;

export function getGroundElevation(wx: number, wy: number): number {
  if (
    wx >= OFFICE_LEFT &&
    wx <= OFFICE_RIGHT &&
    wy >= OFFICE_TOP &&
    wy <= OFFICE_BOTTOM
  ) {
    return OFFICE_FLOOR_Y;
  }
  // Raised wooden porch deck right outside the south studio doorway
  if (
    wx >= 760 + STUDIO_OX &&
    wx <= 1040 + STUDIO_OX &&
    wy > OFFICE_BOTTOM &&
    wy <= 658 + STUDIO_OY
  ) {
    return PORCH_FLOOR_Y;
  }
  return GROUND_Y;
}

export const STUDIO_LOUNGE_SEAT = { x: 1304 + STUDIO_OX, y: 478 + STUDIO_OY } as const;
export const STUDIO_LOUNGE_UNSEAT = { x: 1304 + STUDIO_OX, y: 516 + STUDIO_OY } as const;

/**
 * Single source of truth for Philippine concrete utility poles ("poste") lining
 * the North and South Boulevard verges — shared 1:1 by `street-poste.ts` & `layout-colliders.ts`.
 */
export const POSTE_COORDS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly armDirZ: -1 | 1;
  readonly hasTransformer?: boolean;
}> = [
  { x: 340, y: 856, armDirZ: -1, hasTransformer: true },
  { x: 524, y: 856, armDirZ: -1 },
  { x: 1040, y: 856, armDirZ: -1 },
  { x: 1560, y: 856, armDirZ: -1, hasTransformer: true },
  { x: 2076, y: 856, armDirZ: -1 },
  { x: 2360, y: 856, armDirZ: -1 },
  { x: 340, y: 1496, armDirZ: -1 },
  { x: 680, y: 1496, armDirZ: -1, hasTransformer: true },
  { x: 1040, y: 1496, armDirZ: -1 },
  { x: 1560, y: 1496, armDirZ: -1 },
  { x: 1920, y: 1496, armDirZ: -1, hasTransformer: true },
  { x: 2360, y: 1496, armDirZ: -1 },
];

export const OUTDOOR_WORLD_BOUNDS: WorldBounds2D = {
  minX: WALL_THICKNESS + AVATAR_RADIUS,
  maxX: WORLD_WIDTH - WALL_THICKNESS - AVATAR_RADIUS,
  minY: WALL_TOP + AVATAR_RADIUS,
  maxY: WORLD_HEIGHT - WALL_THICKNESS - AVATAR_RADIUS,
};
