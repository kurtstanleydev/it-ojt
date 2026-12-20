import type {
  FpsBlockKind,
  FpsBotWaypoint,
  FpsBoxObstacle,
  FpsBuyZone,
  FpsPickupAnchor,
  FpsRampSurface,
  FpsSpawnPoint,
} from "@/lib/world/fps/fps-deathmap-layout";

/**
 * Classic CS 1.6 Canyon Fortress (`cs_canyon`) inspired by iconic desert-canyon
 * courtyard aim/deathmatch maps:
 * - Muted green grass courtyard (`72m x 60m`, x: -36..+36, z: -30..+30)
 * - Stone brick perimeter walls overlooking towering red-rock desert canyon mesas
 * - North & South concrete fort bunkers with 4 recessed firing windows + walkable roof
 * - Iconic tall concrete sniper watchtowers (NW & SE) with windowed top decks + ramps
 * - Blue-grey slate mid divider wall pairs on West & East flanks
 * - Courtyard wooden supply crates + galvanized steel barrels
 */
export const FPS_CANYON_HALF_X = 36;
export const FPS_CANYON_HALF_Z = 30;
export const FPS_CANYON_FORT_ROOF_Y = 3.2;
export const FPS_CANYON_TOWER_Y = 5.4;

function box(
  id: string,
  kind: FpsBlockKind,
  cx: number,
  cz: number,
  w: number,
  d: number,
  h: number,
  yBase = 0,
): FpsBoxObstacle {
  return {
    id,
    kind,
    minX: cx - w * 0.5,
    maxX: cx + w * 0.5,
    minY: yBase,
    maxY: yBase + h,
    minZ: cz - d * 0.5,
    maxZ: cz + d * 0.5,
  };
}

/** Builds a concrete fort bunker face with 4 authentic recessed firing windows + walkable roof! */
function buildWindowedFort(prefix: string, zFace: number, zBack: number): FpsBoxObstacle[] {
  const zMid = (zFace + zBack) * 0.5;
  const depth = Math.abs(zFace - zBack);
  return [
    // Lower window sill wall (waist-high cover across entire fort front)
    box(`${prefix}-sill`, "concrete", 0, zFace, 28, 1.1, 1.15, 0),
    // Upper lintel & parapet cornice above the 4 windows
    box(`${prefix}-lintel`, "concrete", 0, zFace, 28, 1.1, 0.9, 2.3),
    // 5 vertical concrete piers creating 4 open firing windows between them!
    box(`${prefix}-pier-1`, "concrete", -12.8, zFace, 2.4, 1.1, 1.15, 1.15),
    box(`${prefix}-pier-2`, "concrete", -6.4, zFace, 2.0, 1.1, 1.15, 1.15),
    box(`${prefix}-pier-3`, "concrete", 0, zFace, 2.0, 1.1, 1.15, 1.15),
    box(`${prefix}-pier-4`, "concrete", 6.4, zFace, 2.0, 1.1, 1.15, 1.15),
    box(`${prefix}-pier-5`, "concrete", 12.8, zFace, 2.4, 1.1, 1.15, 1.15),
    // Walkable concrete fort roof deck
    box(`${prefix}-roof`, "concrete", 0, zMid, 29.6, depth + 1.4, 0.45, FPS_CANYON_FORT_ROOF_Y - 0.45),
    // Low roof lip parapet for sniping from the bunker roof
    box(`${prefix}-roof-lip`, "concrete", 0, zFace, 29.6, 0.55, 0.55, FPS_CANYON_FORT_ROOF_Y),
  ];
}

/** Builds an iconic tall concrete sniper watchtower with top windowed observation deck. */
function buildSniperTower(prefix: string, cx: number, cz: number): FpsBoxObstacle[] {
  const ty = FPS_CANYON_TOWER_Y;
  return [
    // Solid lower shaft (walkable around outside, climbed via rear ramp)
    box(`${prefix}-shaft`, "concrete", cx, cz, 5.2, 5.2, ty - 0.3, 0),
    // Top sniper deck floor
    box(`${prefix}-deck`, "catwalk", cx, cz, 5.6, 5.6, 0.35, ty - 0.3),
    // Waist-high perimeter cover around top sniper box
    box(`${prefix}-wall-n`, "concrete", cx, cz - 2.55, 5.6, 0.45, 1.05, ty),
    box(`${prefix}-wall-s`, "concrete", cx, cz + 2.55, 5.6, 0.45, 1.05, ty),
    box(`${prefix}-wall-w`, "concrete", cx - 2.55, cz, 0.45, 5.2, 1.05, ty),
    box(`${prefix}-wall-e`, "concrete", cx + 2.55, cz, 0.45, 5.2, 1.05, ty),
    // 4 corner roof posts + flat concrete roof cap (creates wide horizontal sniper slits!)
    box(`${prefix}-post-nw`, "pillar", cx - 2.45, cz - 2.45, 0.55, 0.55, 1.35, ty + 1.05),
    box(`${prefix}-post-ne`, "pillar", cx + 2.45, cz - 2.45, 0.55, 0.55, 1.35, ty + 1.05),
    box(`${prefix}-post-sw`, "pillar", cx - 2.45, cz + 2.45, 0.55, 0.55, 1.35, ty + 1.05),
    box(`${prefix}-post-se`, "pillar", cx + 2.45, cz + 2.45, 0.55, 0.55, 1.35, ty + 1.05),
    box(`${prefix}-cap`, "concrete", cx, cz, 6.0, 6.0, 0.45, ty + 2.4),
  ];
}

const HX = FPS_CANYON_HALF_X;
const HZ = FPS_CANYON_HALF_Z;

export const FPS_CANYON_BOXES: readonly FpsBoxObstacle[] = [
  // 1. Stone Brick Perimeter Courtyard Walls (low enough to showcase towering canyon mesas!)
  box("cyn-wall-n", "perimeter", 0, -HZ - 0.75, HX * 2 + 3, 1.5, 4.2),
  box("cyn-wall-s", "perimeter", 0, HZ + 0.75, HX * 2 + 3, 1.5, 4.2),
  box("cyn-wall-w", "perimeter", -HX - 0.75, 0, 1.5, HZ * 2 + 3, 4.2),
  box("cyn-wall-e", "perimeter", HX + 0.75, 0, 1.5, HZ * 2 + 3, 4.2),

  // 2. North & South Windowed Concrete Fort Bunkers
  ...buildWindowedFort("fort-n", -18.5, -24.5),
  ...buildWindowedFort("fort-s", 18.5, 24.5),

  // 3. Tall Concrete Sniper Watchtowers (NW & SE, matching the iconic tower silhouette!)
  ...buildSniperTower("tower-nw", -18.5, -18.5),
  ...buildSniperTower("tower-se", 18.5, 18.5),

  // 4. Pairs of Blue-Grey Slate Concrete Mid Divider Walls (West & East flanks)
  box("slate-w-1", "sandstone", -22.5, -5.0, 8.2, 1.5, 3.6),
  box("slate-w-2", "sandstone", -22.5, 5.0, 8.2, 1.5, 3.6),
  box("slate-e-1", "sandstone", 22.5, -5.0, 8.2, 1.5, 3.6),
  box("slate-e-2", "sandstone", 22.5, 5.0, 8.2, 1.5, 3.6),

  // 5. Iconic Wooden Supply Crates in front of fort windows & center courtyard
  box("cyn-crate-n1", "crate", -10.5, -10.5, 2.2, 2.2, 2.0),
  box("cyn-crate-n2", "crate", 0, -9.0, 2.2, 2.2, 2.0),
  box("cyn-crate-n3", "crate", 10.5, -10.5, 2.2, 2.2, 2.0),
  box("cyn-crate-s1", "crate", -10.5, 10.5, 2.2, 2.2, 2.0),
  box("cyn-crate-s2", "crate", 0, 9.0, 2.2, 2.2, 2.0),
  box("cyn-crate-s3", "crate", 10.5, 10.5, 2.2, 2.2, 2.0),
  box("cyn-crate-mid-w", "crate", -5.5, 0, 2.0, 2.0, 1.45),
  box("cyn-crate-mid-e", "crate", 5.5, 0, 2.0, 2.0, 1.45),
];

export const FPS_CANYON_RAMPS: readonly FpsRampSurface[] = [
  // Climb onto North & South Fort Bunker Roofs (from outer flanks)
  { id: "cyn-ramp-fn", minX: 14.5, maxX: 20.5, minZ: -25.0, maxZ: -18.2, yLow: 0, yHigh: FPS_CANYON_FORT_ROOF_Y, riseDir: "-x" },
  { id: "cyn-ramp-fs", minX: -20.5, maxX: -14.5, minZ: 18.2, maxZ: 25.0, yLow: 0, yHigh: FPS_CANYON_FORT_ROOF_Y, riseDir: "+x" },
  // Climb onto NW & SE Tall Sniper Watchtowers (from outer rear flank)
  { id: "cyn-ramp-tnw", minX: -27.5, maxX: -21.2, minZ: -20.8, maxZ: -16.2, yLow: 0, yHigh: FPS_CANYON_TOWER_Y, riseDir: "+x" },
  { id: "cyn-ramp-tse", minX: 21.2, maxX: 27.5, minZ: 16.2, maxZ: 20.8, yLow: 0, yHigh: FPS_CANYON_TOWER_Y, riseDir: "-x" },
];

export const FPS_CANYON_SPAWNS: readonly FpsSpawnPoint[] = [
  // Alpha (South Fort & flanks, facing North / -Z)
  { id: "cyn-a1", x: 0, y: 0, z: 26.5, yaw: Math.PI, team: "alpha" },
  { id: "cyn-a2", x: -9.5, y: 0, z: 22.0, yaw: Math.PI, team: "alpha" },
  { id: "cyn-a3", x: 9.5, y: 0, z: 22.0, yaw: Math.PI, team: "alpha" },
  { id: "cyn-a4", x: -29, y: 0, z: 22.0, yaw: Math.PI * 0.9, team: "alpha" },
  { id: "cyn-a5", x: 29, y: 0, z: 22.0, yaw: -Math.PI * 0.9, team: "alpha" },
  { id: "cyn-a6", x: 0, y: FPS_CANYON_FORT_ROOF_Y, z: 21.5, yaw: Math.PI, team: "alpha" },
  // Bravo (North Fort & flanks, facing South / +Z)
  { id: "cyn-b1", x: 0, y: 0, z: -26.5, yaw: 0, team: "bravo" },
  { id: "cyn-b2", x: -9.5, y: 0, z: -22.0, yaw: 0, team: "bravo" },
  { id: "cyn-b3", x: 9.5, y: 0, z: -22.0, yaw: 0, team: "bravo" },
  { id: "cyn-b4", x: -29, y: 0, z: -22.0, yaw: Math.PI * 0.1, team: "bravo" },
  { id: "cyn-b5", x: 29, y: 0, z: -22.0, yaw: -Math.PI * 0.1, team: "bravo" },
  { id: "cyn-b6", x: 0, y: FPS_CANYON_FORT_ROOF_Y, z: -21.5, yaw: 0, team: "bravo" },
];

export const FPS_CANYON_PICKUPS: readonly FpsPickupAnchor[] = [
  { id: "cyn-pk-awp", kind: "awp", x: 0, y: 0, z: 0 },
  { id: "cyn-pk-med-w", kind: "medkit", x: -22.5, y: 0, z: 0 },
  { id: "cyn-pk-med-e", kind: "medkit", x: 22.5, y: 0, z: 0 },
  { id: "cyn-pk-arm-n", kind: "armor", x: 0, y: 0, z: -21.5 },
  { id: "cyn-pk-arm-s", kind: "armor", x: 0, y: 0, z: 21.5 },
  { id: "cyn-pk-ammo-w", kind: "ammo", x: -12, y: 0, z: 0 },
  { id: "cyn-pk-ammo-e", kind: "ammo", x: 12, y: 0, z: 0 },
];

export const FPS_CANYON_WAYPOINTS: readonly FpsBotWaypoint[] = [
  { id: 0, x: 0, y: 0, z: 26, neighbors: [1, 2] },
  { id: 1, x: -15, y: 0, z: 15, neighbors: [0, 3, 4, 8] },
  { id: 2, x: 15, y: 0, z: 15, neighbors: [0, 3, 5, 9] },
  { id: 3, x: 0, y: 0, z: 14, neighbors: [1, 2, 6] },
  { id: 4, x: -14, y: 0, z: 0, neighbors: [1, 6, 8, 10] },
  { id: 5, x: 14, y: 0, z: 0, neighbors: [2, 6, 9, 11] },
  { id: 6, x: 0, y: 0, z: 0, neighbors: [3, 4, 5, 7] },
  { id: 7, x: 0, y: 0, z: -14, neighbors: [6, 10, 11] },
  { id: 8, x: -30, y: 0, z: 0, neighbors: [1, 4, 10] },
  { id: 9, x: 30, y: 0, z: 0, neighbors: [2, 5, 11] },
  { id: 10, x: -15, y: 0, z: -15, neighbors: [4, 7, 8, 12] },
  { id: 11, x: 15, y: 0, z: -15, neighbors: [5, 7, 9, 12] },
  { id: 12, x: 0, y: 0, z: -26, neighbors: [10, 11] },
];

export const FPS_CANYON_BUY_ZONES: readonly FpsBuyZone[] = [
  { id: "cyn-bz-south", minX: -32, maxX: 32, minZ: 18, maxZ: 29, team: "alpha" },
  { id: "cyn-bz-north", minX: -32, maxX: 32, minZ: -29, maxZ: -18, team: "bravo" },
];
