import type { WorldBounds2D } from "@/lib/world/hitboxes";
import type { WorldShopZoneId, WorldZoneId } from "@/lib/world/types";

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

// Expanded Spacious PH Island Town with 2-Lane Right-Hand Asphalt Ring Road (3200 x 2200 -> 80m x 55m!)
export const WORLD_WIDTH = 3200;
export const WORLD_HEIGHT = 2200;

// Uniform studio origin offset keeping the 7-OJT cottage interior & 1:1 hitboxes locked together
export const STUDIO_OX = 700; // shifts cottage center x=900 -> x=1600
export const STUDIO_OY = 60; // shifts cottage top y=110 -> y=170 (spacious north garden)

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
export const TOWN_CENTER_X = 1600;
export const WISHING_POND_POS = { x: 1600, y: 1150 } as const;
export const CAMPFIRE_POS = { x: 1600, y: 1525 } as const;
export const CAMPFIRE_SEAT = { x: 1600, y: 1460 } as const;
export const CAMPFIRE_UNSEAT = { x: 1600, y: 1420 } as const;
export const JEEPNEY_TERMINAL_POS = { x: 1180, y: 1280 } as const;
export const BASKETBALL_COURT_POS = { x: 2020, y: 1244 } as const;
export const BASKETBALL_HOOP_POS = { x: 2020, y: 1106 } as const;
export const SHOP_CENTERS = {
  gym: { x: 400, y: 405 },
  "seven-evelyn": { x: 2800, y: 405 },
  jabili: { x: 604, y: 1272 },
  starsbak: { x: 2600, y: 1272 },
} as const;

export const SHOP_EXTERIOR_SCALES = {
  gym: { x: 1.32, y: 1.14, z: 1.28 },
  "seven-evelyn": { x: 1.32, y: 1.14, z: 1.28 },
  jabili: { x: 1.24, y: 1.14, z: 1.24 },
  starsbak: { x: 1.24, y: 1.14, z: 1.24 },
} as const;

// Two-Lane Right-Hand-Traffic Asphalt Ring Road & Inner Connector Coordinates
export const ROAD_LANES = {
  northRingTop: 800,
  northRingCenter: 880,
  northRingBottom: 960,
  northWestboundY: 840, // Going West (-X) -> right-hand lane is North half
  northEastboundY: 920, // Going East (+X) -> right-hand lane is South half

  southRingTop: 1680,
  southRingCenter: 1760,
  southRingBottom: 1840,
  southWestboundY: 1720, // Going West (-X) -> right-hand lane is North half
  southEastboundY: 1800, // Going East (+X) -> right-hand lane is South half

  westPerimLeft: 200,
  westPerimCenter: 280,
  westPerimRight: 360,
  westSouthboundX: 240, // Going South (+Y) -> right-hand lane is West half
  westNorthboundX: 320, // Going North (-Y) -> right-hand lane is East half

  eastPerimLeft: 2840,
  eastPerimCenter: 2920,
  eastPerimRight: 3000,
  eastSouthboundX: 2880, // Going South (+Y) -> right-hand lane is West half
  eastNorthboundX: 2960, // Going North (-Y) -> right-hand lane is East half

  westInnerLeft: 840,
  westInnerCenter: 910,
  westInnerRight: 980,
  westInnerSouthX: 875,
  westInnerNorthX: 945,

  eastInnerLeft: 2220,
  eastInnerCenter: 2290,
  eastInnerRight: 2360,
  eastInnerSouthX: 2255,
  eastInnerNorthX: 2325,
} as const;

// 5-Bike Showcase Moto Bay stalls inside Bayan Terminal + 2 perimeter curbside bikes
export const MOTO_BAY_STALLS: ReadonlyArray<{
  readonly id: string;
  readonly model: "pcx" | "aerox" | "click160" | "nmax" | "sportsbike";
  readonly wx: number;
  readonly wy: number;
  readonly rotY: number;
  readonly bayLabel: string;
}> = [
  { id: "bike-pcx", model: "pcx", wx: 1044, wy: 1455, rotY: 0, bayLabel: "Bayan Moto Bay" },
  { id: "bike-aerox", model: "aerox", wx: 1112, wy: 1455, rotY: 0, bayLabel: "Bayan Moto Bay" },
  { id: "bike-click160", model: "click160", wx: 1180, wy: 1455, rotY: 0, bayLabel: "Bayan Moto Bay" },
  { id: "bike-nmax", model: "nmax", wx: 1248, wy: 1455, rotY: 0, bayLabel: "Bayan Moto Bay" },
  { id: "bike-sport", model: "sportsbike", wx: 1316, wy: 1455, rotY: 0, bayLabel: "Bayan Moto Bay" },
  { id: "bike-staff-click", model: "click160", wx: 856, wy: 595, rotY: 0, bayLabel: "Staff Parking" },
  { id: "bike-sev-aerox", model: "aerox", wx: 2642, wy: 625, rotY: 0, bayLabel: "Seven Evelyn Curb" },
];

export interface JeepneyRouteStop {
  readonly id: WorldZoneId;
  readonly label: string;
  readonly district: string;
  /** Exact stop coordinate along the Bayan Jeepney's CCW Right-Hand Ring Road. */
  readonly roadX: number;
  readonly roadY: number;
  /** Safe curbside sidewalk dropoff coordinate when disembarking at this stop. */
  readonly dropX: number;
  readonly dropY: number;
}

export const JEEPNEY_ROUTE_STOPS: readonly JeepneyRouteStop[] = [
  {
    id: "jeepney-stop",
    label: "Bayan Terminal",
    district: "Transit & Moto Bay",
    roadX: 1180,
    roadY: ROAD_LANES.southEastboundY,
    dropX: 1180,
    dropY: 1636,
  },
  {
    id: "campfire",
    label: "Campfire Park",
    district: "South Meadow",
    roadX: 1600,
    roadY: ROAD_LANES.southEastboundY,
    dropX: 1600,
    dropY: 1636,
  },
  {
    id: "basketball-court",
    label: "Half-Court Park",
    district: "East Block",
    roadX: 2020,
    roadY: ROAD_LANES.southEastboundY,
    dropX: 2020,
    dropY: 1636,
  },
  {
    id: "starsbak",
    label: "Starsbak Cafe",
    district: "SE Boulevard",
    roadX: 2600,
    roadY: ROAD_LANES.southEastboundY,
    dropX: 2600,
    dropY: 1636,
  },
  {
    id: "seven-evelyn",
    label: "Seven Evelyn",
    district: "NE Corner",
    roadX: 2830,
    roadY: ROAD_LANES.northWestboundY,
    dropX: 2830,
    dropY: 756,
  },
  {
    id: "mailbox",
    label: "OJT Studio Porch",
    district: "North Campus",
    roadX: 1600,
    roadY: ROAD_LANES.northWestboundY,
    dropX: 1600,
    dropY: 756,
  },
  {
    id: "fountain",
    label: "Wishing Plaza",
    district: "Town Center",
    roadX: 1600,
    roadY: ROAD_LANES.northWestboundY,
    dropX: 1600,
    dropY: 1002,
  },
  {
    id: "gym",
    label: "Moby Gym",
    district: "NW Corner",
    roadX: 370,
    roadY: ROAD_LANES.northWestboundY,
    dropX: 370,
    dropY: 756,
  },
  {
    id: "jabili",
    label: "Jabili",
    district: "SW Boulevard",
    roadX: 600,
    roadY: ROAD_LANES.southEastboundY,
    dropX: 600,
    dropY: 1636,
  },
];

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
 * Single source of truth for 12 Philippine concrete utility poles ("poste") lining
 * the North and South Ring Highway verges — shared 1:1 by `street-poste.ts` & `layout-colliders.ts`.
 */
export const POSTE_COORDS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly armDirZ: -1 | 1;
  readonly hasTransformer?: boolean;
}> = [
  { x: 520, y: 774, armDirZ: 1, hasTransformer: true },
  { x: 910, y: 774, armDirZ: 1 },
  { x: 1340, y: 774, armDirZ: 1 },
  { x: 1860, y: 774, armDirZ: 1, hasTransformer: true },
  { x: 2290, y: 774, armDirZ: 1 },
  { x: 2680, y: 774, armDirZ: 1 },
  { x: 520, y: 1866, armDirZ: -1 },
  { x: 910, y: 1866, armDirZ: -1, hasTransformer: true },
  { x: 1340, y: 1866, armDirZ: -1 },
  { x: 1860, y: 1866, armDirZ: -1 },
  { x: 2290, y: 1866, armDirZ: -1, hasTransformer: true },
  { x: 2680, y: 1866, armDirZ: -1 },
];

/** 4 synchronized intersection traffic light poles at the major 4-way/T junctions. */
export const TRAFFIC_SIGNAL_COORDS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly armDirX: -1 | 1;
  readonly armDirZ: -1 | 1;
}> = [
  { x: 996, y: 782, armDirX: -1, armDirZ: 1 },
  { x: 2204, y: 782, armDirX: 1, armDirZ: 1 },
  { x: 996, y: 1858, armDirX: -1, armDirZ: -1 },
  { x: 2204, y: 1858, armDirX: 1, armDirZ: -1 },
];

export type RoadSignKind =
  | "stop"
  | "ped-xing"
  | "speed-30"
  | "keep-right"
  | "puj-loading"
  | "mc-lane"
  | "no-parking";

/** Authentic Philippine LTO/DPWH roadside traffic signs placed on sidewalks outside road lanes. */
export const TRAFFIC_SIGN_SPECS: ReadonlyArray<{
  readonly kind: RoadSignKind;
  readonly x: number;
  readonly y: number;
  readonly rotY: number;
}> = [
  { kind: "ped-xing", x: 1476, y: 778, rotY: 0 },
  { kind: "ped-xing", x: 1724, y: 980, rotY: Math.PI },
  { kind: "speed-30", x: 640, y: 978, rotY: Math.PI / 2 },
  { kind: "keep-right", x: 2520, y: 780, rotY: -Math.PI / 2 },
  { kind: "mc-lane", x: 1960, y: 978, rotY: Math.PI / 2 },
  { kind: "mc-lane", x: 1440, y: 1862, rotY: -Math.PI / 2 },
  { kind: "puj-loading", x: 1180, y: 1660, rotY: 0 },
  { kind: "puj-loading", x: 1430, y: 778, rotY: 0 },
  { kind: "stop", x: 378, y: 980, rotY: Math.PI },
  { kind: "stop", x: 2822, y: 1660, rotY: 0 },
  { kind: "no-parking", x: 822, y: 1660, rotY: 0 },
  { kind: "ped-xing", x: 2470, y: 1862, rotY: Math.PI },
];

export const OUTDOOR_WORLD_BOUNDS: WorldBounds2D = {
  minX: WALL_THICKNESS + AVATAR_RADIUS,
  maxX: WORLD_WIDTH - WALL_THICKNESS - AVATAR_RADIUS,
  minY: WALL_TOP + AVATAR_RADIUS,
  maxY: WORLD_HEIGHT - WALL_THICKNESS - AVATAR_RADIUS,
};
