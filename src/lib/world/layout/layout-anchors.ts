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

export const MOBY_GYM_INTERIOR_BOUNDS: ShopInteriorBounds = {
  ...FLAGSHIP_INTERIOR_BOUNDS,
  maxX: 15.25,
};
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

// Massively Expanded PH Coastal City & Expressway Blueprint (8400 x 5800 -> 210m x 145m!)
// Downtown OJT Studio stays centered at x=1600 while blocks & avenues expand with true urban spacing.
export const WORLD_MIN_X = -2600;
export const WORLD_MAX_X = 5800;
export const WORLD_MIN_Y = -1500;
export const WORLD_MAX_Y = 4300;
export const WORLD_WIDTH = WORLD_MAX_X - WORLD_MIN_X;
export const WORLD_HEIGHT = WORLD_MAX_Y - WORLD_MIN_Y;

// Uniform studio origin offset keeping the 7-OJT cottage interior & 1:1 hitboxes locked together
export const STUDIO_OX = 700; // shifts cottage center x=900 -> x=1600
export const STUDIO_OY = 60; // shifts cottage top y=110 -> y=170 (spacious north garden)

// Centered North OJT Studio Cottage footprint (1040 x 484) + Attached East Playroom Wing (280 x 400)
export const OFFICE_LEFT = 380 + STUDIO_OX;
export const OFFICE_RIGHT = 1420 + STUDIO_OX;
export const OFFICE_TOP = 110 + STUDIO_OY;
export const OFFICE_BOTTOM = 594 + STUDIO_OY;
export const PLAYROOM_LEFT = OFFICE_RIGHT;
export const PLAYROOM_RIGHT = OFFICE_RIGHT + 280;
export const PLAYROOM_TOP = OFFICE_TOP + 30;
export const PLAYROOM_BOTTOM = OFFICE_BOTTOM - 54;
export const UNO_TABLE_POS = { x: PLAYROOM_LEFT + 132, y: PLAYROOM_TOP + 112 } as const;
export const TTT_TABLE_POS = { x: PLAYROOM_LEFT + 132, y: PLAYROOM_BOTTOM - 104 } as const;
export const WALL_TOP = 64;
export const WALL_THICKNESS = 48;
export const AVATAR_RADIUS = 15;
export const WALK_SPEED = 255;
export const SPRINT_MULTIPLIER = 1.55;

// Single source of truth for major outdoor landmark anchors (shared by 3D builders, hitboxes & engine)
export const TOWN_CENTER_X = 1600;
export const TOWN_CENTER_Y = 1100;
export const WISHING_POND_POS = { x: 1600, y: 1520 } as const;
export const CAMPFIRE_POS = { x: 1600, y: 2040 } as const;
export const CAMPFIRE_SEAT = { x: 1600, y: 1975 } as const;
export const CAMPFIRE_UNSEAT = { x: 1600, y: 1935 } as const;
export const JEEPNEY_TERMINAL_POS = { x: 1130, y: 1740 } as const;
export const BASKETBALL_COURT_POS = { x: 2070, y: 1730 } as const;
export const BASKETBALL_HOOP_POS = { x: 2070, y: 1592 } as const;
export const PETRO_STATION_POS = { x: 1600, y: -360 } as const;
export const DRIFT_ARENA_POS = { x: -1140, y: 1780 } as const;
export const BIKER_TAMBAYAN_POS = { x: 4340, y: 1780 } as const;

// Wide 2-Lane Outer Coastal Expressway (300px = 7.5m wide, 186m N/S straights for 115-145 KPH!)
export const EXPRESS_LANES = {
  northTop: -1060,
  northCenter: -910,
  northBottom: -760,
  northWestboundY: -985,
  northEastboundY: -835,

  southTop: 3540,
  southCenter: 3690,
  southBottom: 3840,
  southWestboundY: 3615,
  southEastboundY: 3765,

  westLeft: -2120,
  westCenter: -1970,
  westRight: -1820,
  westSouthboundX: -2045,
  westNorthboundX: -1895,

  eastLeft: 5020,
  eastCenter: 5170,
  eastRight: 5320,
  eastSouthboundX: 5095,
  eastNorthboundX: 5245,

  nwLinkLeft: -880,
  nwLinkCenter: -750,
  nwLinkRight: -620,
  neLinkLeft: 3820,
  neLinkCenter: 3950,
  neLinkRight: 4080,
  southBridgeLeft: 1470,
  southBridgeCenter: 1600,
  southBridgeRight: 1730,
} as const;
export const SHOP_CENTERS = {
  gym: { x: 20, y: 460 },
  "seven-evelyn": { x: 3260, y: 460 },
  jabili: { x: 240, y: 1680 },
  starsbak: { x: 2960, y: 1680 },
} as const;

export const SHOP_EXTERIOR_SCALES = {
  gym: { x: 1.32, y: 1.14, z: 1.28 },
  "seven-evelyn": { x: 1.32, y: 1.14, z: 1.28 },
  jabili: { x: 1.24, y: 1.14, z: 1.24 },
  starsbak: { x: 1.24, y: 1.14, z: 1.24 },
} as const;

// Wide 2-Lane Right-Hand-Traffic City Boulevards (260px = 6.5m) & Inner Avenues (220px = 5.5m)
export const ROAD_LANES = {
  northRingTop: 920,
  northRingCenter: 1050,
  northRingBottom: 1180,
  northWestboundY: 985, // Going West (-X) -> right-hand lane is North half (3.25m wide)
  northEastboundY: 1115, // Going East (+X) -> right-hand lane is South half (3.25m wide)

  southRingTop: 2380,
  southRingCenter: 2510,
  southRingBottom: 2640,
  southWestboundY: 2445, // Going West (-X) -> right-hand lane is North half
  southEastboundY: 2575, // Going East (+X) -> right-hand lane is South half

  westPerimLeft: -460,
  westPerimCenter: -330,
  westPerimRight: -200,
  westSouthboundX: -395, // Going South (+Y) -> right-hand lane is West half
  westNorthboundX: -265, // Going North (-Y) -> right-hand lane is East half

  eastPerimLeft: 3400,
  eastPerimCenter: 3530,
  eastPerimRight: 3660,
  eastSouthboundX: 3465, // Going South (+Y) -> right-hand lane is West half
  eastNorthboundX: 3595, // Going North (-Y) -> right-hand lane is East half

  westInnerLeft: 680,
  westInnerCenter: 790,
  westInnerRight: 900,
  westInnerSouthX: 735,
  westInnerNorthX: 845,

  eastInnerLeft: 2300,
  eastInnerCenter: 2410,
  eastInnerRight: 2520,
  eastInnerSouthX: 2355,
  eastInnerNorthX: 2465,
} as const;

// 5-Bike Showcase Moto Bay stalls + 2 perimeter curbside bikes + OJT-TODA Rideable Tricycle!
export const MOTO_BAY_STALLS: ReadonlyArray<{
  readonly id: string;
  readonly model: "pcx" | "aerox" | "click160" | "nmax" | "sportsbike" | "tricycle";
  readonly wx: number;
  readonly wy: number;
  readonly rotY: number;
  readonly bayLabel: string;
}> = [
  { id: "bike-pcx", model: "pcx", wx: 982, wy: 2000, rotY: 0, bayLabel: "Bayan Moto Bay" },
  { id: "bike-aerox", model: "aerox", wx: 1056, wy: 2000, rotY: 0, bayLabel: "Bayan Moto Bay" },
  { id: "bike-click160", model: "click160", wx: 1130, wy: 2000, rotY: 0, bayLabel: "Bayan Moto Bay" },
  { id: "bike-nmax", model: "nmax", wx: 1204, wy: 2000, rotY: 0, bayLabel: "Bayan Moto Bay" },
  { id: "bike-sport", model: "sportsbike", wx: 1278, wy: 2000, rotY: 0, bayLabel: "Bayan Moto Bay" },
  { id: "bike-staff-click", model: "click160", wx: 842, wy: 580, rotY: 0, bayLabel: "Staff Parking" },
  { id: "bike-sev-aerox", model: "aerox", wx: 3040, wy: 640, rotY: 0, bayLabel: "Seven Evelyn Curb" },
  { id: "toda-trike-1", model: "tricycle", wx: 1030, wy: 2138, rotY: Math.PI / 2, bayLabel: "OJT-TODA Terminal" },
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
    roadX: 1130,
    roadY: ROAD_LANES.southEastboundY,
    dropX: 1130,
    dropY: 2334,
  },
  {
    id: "campfire",
    label: "Campfire Park",
    district: "South Meadow",
    roadX: 1600,
    roadY: ROAD_LANES.southEastboundY,
    dropX: 1600,
    dropY: 2334,
  },
  {
    id: "basketball-court",
    label: "Full-Court Park",
    district: "East Block",
    roadX: 2070,
    roadY: ROAD_LANES.southEastboundY,
    dropX: 2070,
    dropY: 2334,
  },
  {
    id: "starsbak",
    label: "Starsbak Cafe",
    district: "SE Boulevard",
    roadX: 2960,
    roadY: ROAD_LANES.southEastboundY,
    dropX: 2960,
    dropY: 2334,
  },
  {
    id: "seven-evelyn",
    label: "Seven Evelyn",
    district: "NE Corner",
    roadX: 3260,
    roadY: ROAD_LANES.northWestboundY,
    dropX: 3260,
    dropY: 856,
  },
  {
    id: "mailbox",
    label: "OJT Studio Porch",
    district: "North Campus",
    roadX: 1600,
    roadY: ROAD_LANES.northWestboundY,
    dropX: 1600,
    dropY: 856,
  },
  {
    id: "fountain",
    label: "Wishing Plaza",
    district: "Town Center",
    roadX: 1600,
    roadY: ROAD_LANES.northWestboundY,
    dropX: 1600,
    dropY: 1236,
  },
  {
    id: "gym",
    label: "Moby Gym",
    district: "NW Corner",
    roadX: 20,
    roadY: ROAD_LANES.northWestboundY,
    dropX: 20,
    dropY: 856,
  },
  {
    id: "jabili",
    label: "Jabili",
    district: "SW Boulevard",
    roadX: 240,
    roadY: ROAD_LANES.southEastboundY,
    dropX: 240,
    dropY: 2334,
  },
];

// Unified floor heights (eliminates all floating glitches & shadow acne!)
export const GROUND_Y = 0;
export const OFFICE_FLOOR_Y = 0.1;
export const PORCH_FLOOR_Y = 0.06;

export function getGroundElevation(wx: number, wy: number): number {
  if (
    (wx >= OFFICE_LEFT &&
      wx <= OFFICE_RIGHT &&
      wy >= OFFICE_TOP &&
      wy <= OFFICE_BOTTOM) ||
    (wx >= PLAYROOM_LEFT &&
      wx <= PLAYROOM_RIGHT &&
      wy >= PLAYROOM_TOP &&
      wy <= PLAYROOM_BOTTOM)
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
  { x: 145, y: 888, armDirZ: 1, hasTransformer: true },
  { x: 630, y: 888, armDirZ: 1 },
  { x: 1260, y: 888, armDirZ: 1 },
  { x: 1940, y: 888, armDirZ: 1, hasTransformer: true },
  { x: 2570, y: 888, armDirZ: 1 },
  { x: 3055, y: 888, armDirZ: 1 },
  { x: 145, y: 2672, armDirZ: -1 },
  { x: 630, y: 2672, armDirZ: -1, hasTransformer: true },
  { x: 1260, y: 2672, armDirZ: -1 },
  { x: 1940, y: 2672, armDirZ: -1 },
  { x: 2570, y: 2672, armDirZ: -1, hasTransformer: true },
  { x: 3055, y: 2672, armDirZ: -1 },
];

/** 4 synchronized intersection traffic light poles at the major 4-way boulevard junctions. */
export const TRAFFIC_SIGNAL_COORDS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly armDirX: -1 | 1;
  readonly armDirZ: -1 | 1;
}> = [
  { x: 924, y: 892, armDirX: -1, armDirZ: 1 },
  { x: 2276, y: 892, armDirX: 1, armDirZ: 1 },
  { x: 924, y: 2668, armDirX: -1, armDirZ: -1 },
  { x: 2276, y: 2668, armDirX: 1, armDirZ: -1 },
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
  { kind: "ped-xing", x: 1476, y: 888, rotY: 0 },
  { kind: "ped-xing", x: 1724, y: 1212, rotY: Math.PI },
  { kind: "speed-30", x: 460, y: 1210, rotY: Math.PI / 2 },
  { kind: "keep-right", x: 2820, y: 890, rotY: -Math.PI / 2 },
  { kind: "mc-lane", x: 1960, y: 1210, rotY: Math.PI / 2 },
  { kind: "mc-lane", x: 1440, y: 2670, rotY: -Math.PI / 2 },
  { kind: "puj-loading", x: 1054, y: 2348, rotY: 0 },
  { kind: "puj-loading", x: 1350, y: 888, rotY: 0 },
  { kind: "stop", x: -168, y: 1212, rotY: Math.PI },
  { kind: "stop", x: 3368, y: 2348, rotY: 0 },
  { kind: "no-parking", x: 560, y: 2348, rotY: 0 },
  { kind: "ped-xing", x: 2790, y: 2670, rotY: Math.PI },
];

/** Outer Coastal Expressway solar lamp & utility pole anchors (1:1 shared with colliders). */
export const OUTER_LAMP_COORDS: ReadonlyArray<{ readonly x: number; readonly y: number }> = [
  { x: -1680, y: -1100 },
  { x: -880, y: -1100 },
  { x: -80, y: -1100 },
  { x: 760, y: -1100 },
  { x: 2440, y: -1100 },
  { x: 3280, y: -1100 },
  { x: 4080, y: -1100 },
  { x: 4880, y: -1100 },
  { x: -1680, y: 3880 },
  { x: -880, y: 3880 },
  { x: -80, y: 3880 },
  { x: 760, y: 3880 },
  { x: 2440, y: 3880 },
  { x: 3280, y: 3880 },
  { x: 4080, y: 3880 },
  { x: 4880, y: 3880 },
  { x: -2160, y: 180 },
  { x: -2160, y: 1780 },
  { x: -2160, y: 3080 },
  { x: 5360, y: 180 },
  { x: 5360, y: 1780 },
  { x: 5360, y: 3080 },
];

export const OUTDOOR_WORLD_BOUNDS: WorldBounds2D = {
  minX: WORLD_MIN_X + WALL_THICKNESS + AVATAR_RADIUS,
  maxX: WORLD_MAX_X - WALL_THICKNESS - AVATAR_RADIUS,
  minY: WORLD_MIN_Y + WALL_TOP + AVATAR_RADIUS,
  maxY: WORLD_MAX_Y - WALL_THICKNESS - AVATAR_RADIUS,
};

/** Returns the human-readable OJT Island district / highway name for MiniMap & NMAX Garmin TFT. */
export function getWorldDistrictName(x: number, y: number): string {
  if (x >= OFFICE_LEFT && x <= OFFICE_RIGHT && y >= OFFICE_TOP && y <= OFFICE_BOTTOM) return "OJT Studio";
  if (x >= PLAYROOM_LEFT && x <= PLAYROOM_RIGHT && y >= PLAYROOM_TOP && y <= PLAYROOM_BOTTOM) return "Studio Playroom";
  if (Math.abs(x - PETRO_STATION_POS.x) <= 320 && Math.abs(y - PETRO_STATION_POS.y) <= 240) {
    return "Petro-OJT 24/7";
  }
  if (x >= -1760 && x <= -520 && y >= 1220 && y <= 2340) return "Motorpark Drift";
  if (x >= 3720 && x <= 4960 && y >= 1220 && y <= 2340) return "Biker Tambayan";
  if (y <= -700) return "North Coastal Expwy";
  if (y >= 3480) return "South Baywalk Expwy";
  if (x <= -1780) return "West Sunset Blvd";
  if (x >= 4980) return "East Marina Ave";
  if (x >= 620 && x <= 940 && y >= 430 && y <= 730) return "Staff Parking";
  if (x >= 2680 && x <= 2860 && y >= 560 && y <= 760) return "Security Gate";
  if (y >= 2680 && y < 3480) return "Seaside Boardwalk";
  if (y >= ROAD_LANES.northRingTop && y <= ROAD_LANES.northRingBottom) return "North City Blvd";
  if (y >= ROAD_LANES.southRingTop && y <= ROAD_LANES.southRingBottom) return "South City Blvd";
  if (x >= -260 && x < 340 && y >= 160 && y < 880) return "Moby Gym";
  if (x > 2960 && x <= 3580 && y >= 160 && y < 880) return "Seven Evelyn";
  if (x >= -180 && x <= 660 && y >= 1200 && y <= 2360) return "Jabili Plaza";
  if (x >= 2540 && x <= 3380 && y >= 1200 && y <= 2360) return "Starsbak District";
  if (x >= 920 && x <= 1360 && y >= 1200 && y <= 2360) return "Bayan Terminal";
  if (x >= 1840 && x <= 2280 && y >= 1200 && y <= 2360) return "Basketball Park";
  if (x >= 1380 && x <= 1820 && y >= 1800 && y <= 2360) return "Campfire Park";
  if (x >= 1380 && x <= 1820 && y >= 1200 && y < 1800) return "Wishing Plaza";
  return "City Ring";
}
