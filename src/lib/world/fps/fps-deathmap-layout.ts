import type { FpsTeamId } from "@/lib/world/fps/fps-types";

/**
 * Single-source 90m x 90m (`-45..+45`) CS 1.6 `cs_deathmap` arena blueprint.
 * Pure data (zero `three` imports): drives 3D meshes, analytical AABB collision,
 * bullet occlusion raycasts, ramp elevation, spawns, pickups, and bot waypoints 1:1.
 */
export const FPS_ARENA_HALF_SIZE = 45;
export const FPS_CATWALK_Y = 3.2;

export type FpsBlockKind =
  | "perimeter"
  | "sandstone"
  | "concrete"
  | "crate"
  | "catwalk"
  | "pillar"
  | "tunnel_roof";

export interface FpsBoxObstacle {
  readonly id: string;
  readonly kind: FpsBlockKind;
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface FpsRampSurface {
  readonly id: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly yLow: number;
  readonly yHigh: number;
  /** Axis along which the ramp rises toward yHigh. */
  readonly riseDir: "+z" | "-z" | "+x" | "-x";
}

export interface FpsSpawnPoint {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly team: Exclude<FpsTeamId, "ffa">;
}

export interface FpsPickupAnchor {
  readonly id: string;
  readonly kind: "awp" | "medkit" | "armor" | "ammo";
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface FpsBotWaypoint {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly neighbors: readonly number[];
}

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

const S = FPS_ARENA_HALF_SIZE;
const CW = FPS_CATWALK_Y;

export const FPS_DEATHMAP_BOXES: readonly FpsBoxObstacle[] = [
  // 1. Perimeter Compound Walls (90m x 90m, 6.2m tall)
  box("wall-n", "perimeter", 0, -S - 0.75, S * 2 + 3, 1.5, 6.2),
  box("wall-s", "perimeter", 0, S + 0.75, S * 2 + 3, 1.5, 6.2),
  box("wall-w", "perimeter", -S - 0.75, 0, 1.5, S * 2 + 3, 6.2),
  box("wall-e", "perimeter", S + 0.75, 0, 1.5, S * 2 + 3, 6.2),

  // 2. North & South Spawn Bunker Dividers (anti-spawn-camp shields with 3 exit lanes)
  box("base-n-l", "sandstone", -14, -31, 14, 2.2, 3.6),
  box("base-n-r", "sandstone", 14, -31, 14, 2.2, 3.6),
  box("base-n-mid", "concrete", 0, -34, 7.5, 2.0, 2.8),
  box("base-s-l", "sandstone", -14, 31, 14, 2.2, 3.6),
  box("base-s-r", "sandstone", 14, 31, 14, 2.2, 3.6),
  box("base-s-mid", "concrete", 0, 34, 7.5, 2.0, 2.8),

  // 3. Central Crossfire Courtyard (4 angled-feel sandstone L-walls + center monument pedestal)
  box("mid-pedestal", "concrete", 0, 0, 4.6, 4.6, 1.15),
  box("mid-pillar-nw", "pillar", -9.5, -9.5, 2.6, 2.6, 4.6),
  box("mid-pillar-ne", "pillar", 9.5, -9.5, 2.6, 2.6, 4.6),
  box("mid-pillar-sw", "pillar", -9.5, 9.5, 2.6, 2.6, 4.6),
  box("mid-pillar-se", "pillar", 9.5, 9.5, 2.6, 2.6, 4.6),
  box("mid-wall-n", "sandstone", 0, -16.5, 9.5, 1.8, 2.4),
  box("mid-wall-s", "sandstone", 0, 16.5, 9.5, 1.8, 2.4),

  // 4. Elevated Sniper Catwalks & Towers (West at x=-26, East at x=+26, deck top at y=3.2m)
  box("catwalk-w-deck", "catwalk", -26, 0, 6.4, 22, 0.55, CW - 0.55),
  box("catwalk-e-deck", "catwalk", 26, 0, 6.4, 22, 0.55, CW - 0.55),
  // Catwalk inner low parapets (chest-high sniper cover with center gap!)
  box("catwalk-w-parapet-n", "concrete", -23.1, -6.5, 0.6, 7.5, 1.1, CW),
  box("catwalk-w-parapet-s", "concrete", -23.1, 6.5, 0.6, 7.5, 1.1, CW),
  box("catwalk-e-parapet-n", "concrete", 23.1, -6.5, 0.6, 7.5, 1.1, CW),
  box("catwalk-e-parapet-s", "concrete", 23.1, 6.5, 0.6, 7.5, 1.1, CW),
  // Catwalk support columns (open underpass below catwalks!)
  box("catwalk-w-col-n", "pillar", -28.4, -9.5, 1.2, 1.2, CW - 0.55),
  box("catwalk-w-col-s", "pillar", -28.4, 9.5, 1.2, 1.2, CW - 0.55),
  box("catwalk-e-col-n", "pillar", 28.4, -9.5, 1.2, 1.2, CW - 0.55),
  box("catwalk-e-col-s", "pillar", 28.4, 9.5, 1.2, 1.2, CW - 0.55),

  // 5. Outer Flanking Covered Tunnels (Far West x=-38, Far East x=+38)
  box("tunnel-w-inner-n", "sandstone", -34, -14, 1.8, 13, 3.8),
  box("tunnel-w-inner-s", "sandstone", -34, 14, 1.8, 13, 3.8),
  box("tunnel-w-roof", "tunnel_roof", -39.5, 0, 11.2, 34, 0.55, 3.8),
  box("tunnel-e-inner-n", "sandstone", 34, -14, 1.8, 13, 3.8),
  box("tunnel-e-inner-s", "sandstone", 34, 14, 1.8, 13, 3.8),
  box("tunnel-e-roof", "tunnel_roof", 39.5, 0, 11.2, 34, 0.55, 3.8),

  // 6. Iconic CS Wooden Supply Crate Clusters (jiggle-peek & double-stack cover)
  box("crate-c-w", "crate", -5.8, 0, 2.2, 2.2, 2.1),
  box("crate-c-e", "crate", 5.8, 0, 2.2, 2.2, 2.1),
  box("crate-nw-1", "crate", -16.5, -18.5, 2.6, 2.6, 2.2),
  box("crate-nw-2", "crate", -14.0, -17.8, 2.0, 2.0, 1.3),
  box("crate-ne-1", "crate", 16.5, -18.5, 2.6, 2.6, 2.2),
  box("crate-ne-2", "crate", 14.0, -17.8, 2.0, 2.0, 1.3),
  box("crate-sw-1", "crate", -16.5, 18.5, 2.6, 2.6, 2.2),
  box("crate-sw-2", "crate", -14.0, 17.8, 2.0, 2.0, 1.3),
  box("crate-se-1", "crate", 16.5, 18.5, 2.6, 2.6, 2.2),
  box("crate-se-2", "crate", 14.0, 17.8, 2.0, 2.0, 1.3),
  box("crate-mid-nw", "crate", -15.5, -3.8, 2.2, 2.2, 1.6),
  box("crate-mid-se", "crate", 15.5, 3.8, 2.2, 2.2, 1.6),
  box("crate-tun-w", "crate", -39.5, 0, 2.4, 2.4, 1.45),
  box("crate-tun-e", "crate", 39.5, 0, 2.4, 2.4, 1.45),
  box("crate-base-n-w", "crate", -28, -36, 2.4, 2.4, 1.8),
  box("crate-base-n-e", "crate", 28, -36, 2.4, 2.4, 1.8),
  box("crate-base-s-w", "crate", -28, 36, 2.4, 2.4, 1.8),
  box("crate-base-s-e", "crate", 28, 36, 2.4, 2.4, 1.8),
];

export const FPS_DEATHMAP_RAMPS: readonly FpsRampSurface[] = [
  // West Catwalk North & South Ramps
  { id: "ramp-w-n", minX: -28.8, maxX: -23.2, minZ: -20.5, maxZ: -11.0, yLow: 0, yHigh: CW, riseDir: "+z" },
  { id: "ramp-w-s", minX: -28.8, maxX: -23.2, minZ: 11.0, maxZ: 20.5, yLow: 0, yHigh: CW, riseDir: "-z" },
  // East Catwalk North & South Ramps
  { id: "ramp-e-n", minX: 23.2, maxX: 28.8, minZ: -20.5, maxZ: -11.0, yLow: 0, yHigh: CW, riseDir: "+z" },
  { id: "ramp-e-s", minX: 23.2, maxX: 28.8, minZ: 11.0, maxZ: 20.5, yLow: 0, yHigh: CW, riseDir: "-z" },
];

export const FPS_DEATHMAP_SPAWNS: readonly FpsSpawnPoint[] = [
  // Alpha (South Compound, facing North / -Z -> yaw = Math.PI)
  { id: "sp-a1", x: 0, y: 0, z: 39, yaw: Math.PI, team: "alpha" },
  { id: "sp-a2", x: -16, y: 0, z: 39, yaw: Math.PI, team: "alpha" },
  { id: "sp-a3", x: 16, y: 0, z: 39, yaw: Math.PI, team: "alpha" },
  { id: "sp-a4", x: -36, y: 0, z: 34, yaw: Math.PI * 0.85, team: "alpha" },
  { id: "sp-a5", x: 36, y: 0, z: 34, yaw: -Math.PI * 0.85, team: "alpha" },
  { id: "sp-a6", x: 0, y: 0, z: 24, yaw: Math.PI, team: "alpha" },
  // Bravo (North Compound, facing South / +Z -> yaw = 0)
  { id: "sp-b1", x: 0, y: 0, z: -39, yaw: 0, team: "bravo" },
  { id: "sp-b2", x: -16, y: 0, z: -39, yaw: 0, team: "bravo" },
  { id: "sp-b3", x: 16, y: 0, z: -39, yaw: 0, team: "bravo" },
  { id: "sp-b4", x: -36, y: 0, z: -34, yaw: Math.PI * 0.15, team: "bravo" },
  { id: "sp-b5", x: 36, y: 0, z: -34, yaw: -Math.PI * 0.15, team: "bravo" },
  { id: "sp-b6", x: 0, y: 0, z: -24, yaw: 0, team: "bravo" },
];

export const FPS_DEATHMAP_PICKUPS: readonly FpsPickupAnchor[] = [
  { id: "pk-mid-awp", kind: "awp", x: 0, y: 1.25, z: 0 },
  { id: "pk-w-med", kind: "medkit", x: -26, y: CW, z: 0 },
  { id: "pk-e-med", kind: "medkit", x: 26, y: CW, z: 0 },
  { id: "pk-w-arm", kind: "armor", x: -39.5, y: 0, z: -8 },
  { id: "pk-e-arm", kind: "armor", x: 39.5, y: 0, z: 8 },
  { id: "pk-n-med", kind: "medkit", x: 0, y: 0, z: -22 },
  { id: "pk-s-med", kind: "medkit", x: 0, y: 0, z: 22 },
  { id: "pk-n-ammo", kind: "ammo", x: -16, y: 0, z: -13 },
  { id: "pk-s-ammo", kind: "ammo", x: 16, y: 0, z: 13 },
];

export const FPS_BOT_WAYPOINTS: readonly FpsBotWaypoint[] = [
  { id: 0, x: 0, y: 0, z: 38, neighbors: [1, 2, 3] },
  { id: 1, x: -20, y: 0, z: 25, neighbors: [0, 4, 12, 20] },
  { id: 2, x: 0, y: 0, z: 23, neighbors: [0, 1, 3, 5] },
  { id: 3, x: 20, y: 0, z: 25, neighbors: [0, 7, 13, 22] },
  { id: 4, x: -16, y: 0, z: 9, neighbors: [1, 5, 9] },
  { id: 5, x: 0, y: 0, z: 9, neighbors: [2, 4, 7, 10] },
  { id: 6, x: -26, y: CW, z: 0, neighbors: [20, 21] },
  { id: 7, x: 16, y: 0, z: 9, neighbors: [3, 5, 11] },
  { id: 8, x: 26, y: CW, z: 0, neighbors: [22, 23] },
  { id: 9, x: -16, y: 0, z: -9, neighbors: [4, 10, 14] },
  { id: 10, x: 0, y: 0, z: -9, neighbors: [5, 9, 11, 16] },
  { id: 11, x: 16, y: 0, z: -9, neighbors: [7, 10, 15] },
  { id: 12, x: -39.5, y: 0, z: 16, neighbors: [1, 17] },
  { id: 13, x: 39.5, y: 0, z: 16, neighbors: [3, 18] },
  { id: 14, x: -20, y: 0, z: -25, neighbors: [9, 16, 17, 19, 21] },
  { id: 15, x: 20, y: 0, z: -25, neighbors: [11, 16, 18, 19, 23] },
  { id: 16, x: 0, y: 0, z: -23, neighbors: [10, 14, 15, 19] },
  { id: 17, x: -39.5, y: 0, z: -16, neighbors: [12, 14] },
  { id: 18, x: 39.5, y: 0, z: -16, neighbors: [13, 15] },
  { id: 19, x: 0, y: 0, z: -38, neighbors: [14, 15, 16] },
  // Dedicated Ramp Foot Entries (prevents bots from bumping ramp sides!)
  { id: 20, x: -26, y: 0, z: 21.8, neighbors: [1, 6] },
  { id: 21, x: -26, y: 0, z: -21.8, neighbors: [14, 6] },
  { id: 22, x: 26, y: 0, z: 21.8, neighbors: [3, 8] },
  { id: 23, x: 26, y: 0, z: -21.8, neighbors: [15, 8] },
];

export interface FpsBuyZone {
  readonly id: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly team: "alpha" | "bravo" | "any";
}

export const FPS_DEATHMAP_BUY_ZONES: readonly FpsBuyZone[] = [
  { id: "dm-bz-south", minX: -38, maxX: 38, minZ: 28, maxZ: 44, team: "alpha" },
  { id: "dm-bz-north", minX: -38, maxX: 38, minZ: -44, maxZ: -28, team: "bravo" },
];
