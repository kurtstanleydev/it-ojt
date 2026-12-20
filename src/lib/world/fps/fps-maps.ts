import {
  FPS_CANYON_BOXES,
  FPS_CANYON_BUY_ZONES,
  FPS_CANYON_HALF_X,
  FPS_CANYON_HALF_Z,
  FPS_CANYON_PICKUPS,
  FPS_CANYON_RAMPS,
  FPS_CANYON_SPAWNS,
  FPS_CANYON_WAYPOINTS,
} from "@/lib/world/fps/fps-canyon-layout";
import {
  FPS_ARENA_HALF_SIZE,
  FPS_BOT_WAYPOINTS,
  FPS_DEATHMAP_BOXES,
  FPS_DEATHMAP_BUY_ZONES,
  FPS_DEATHMAP_PICKUPS,
  FPS_DEATHMAP_RAMPS,
  FPS_DEATHMAP_SPAWNS,
  type FpsBotWaypoint,
  type FpsBoxObstacle,
  type FpsBuyZone,
  type FpsPickupAnchor,
  type FpsRampSurface,
  type FpsSpawnPoint,
} from "@/lib/world/fps/fps-deathmap-layout";
import type { FpsMapId, FpsTeamId } from "@/lib/world/fps/fps-types";

export interface FpsMapDefinition {
  readonly id: FpsMapId;
  readonly name: string;
  readonly code: string;
  readonly subtitle: string;
  readonly halfX: number;
  readonly halfZ: number;
  readonly theme: "desert" | "canyon";
  readonly boxes: readonly FpsBoxObstacle[];
  readonly ramps: readonly FpsRampSurface[];
  readonly spawns: readonly FpsSpawnPoint[];
  readonly buyZones: readonly FpsBuyZone[];
  readonly pickups: readonly FpsPickupAnchor[];
  readonly waypoints: readonly FpsBotWaypoint[];
}

export const FPS_MAPS: Readonly<Record<FpsMapId, FpsMapDefinition>> = {
  cs_deathmap: {
    id: "cs_deathmap",
    name: "Desert Compound",
    code: "cs_deathmap",
    subtitle: "90m × 90m · Catwalks, Tunnels & Crates",
    halfX: FPS_ARENA_HALF_SIZE,
    halfZ: FPS_ARENA_HALF_SIZE,
    theme: "desert",
    boxes: FPS_DEATHMAP_BOXES,
    ramps: FPS_DEATHMAP_RAMPS,
    spawns: FPS_DEATHMAP_SPAWNS,
    buyZones: FPS_DEATHMAP_BUY_ZONES,
    pickups: FPS_DEATHMAP_PICKUPS,
    waypoints: FPS_BOT_WAYPOINTS,
  },
  cs_canyon: {
    id: "cs_canyon",
    name: "Canyon Fortress",
    code: "cs_canyon",
    subtitle: "72m × 60m · Grass Courtyard, Sniper Tower & Bunkers",
    halfX: FPS_CANYON_HALF_X,
    halfZ: FPS_CANYON_HALF_Z,
    theme: "canyon",
    boxes: FPS_CANYON_BOXES,
    ramps: FPS_CANYON_RAMPS,
    spawns: FPS_CANYON_SPAWNS,
    buyZones: FPS_CANYON_BUY_ZONES,
    pickups: FPS_CANYON_PICKUPS,
    waypoints: FPS_CANYON_WAYPOINTS,
  },
};

export const FPS_MAP_LIST: readonly FpsMapDefinition[] = [
  FPS_MAPS.cs_deathmap,
  FPS_MAPS.cs_canyon,
];

let activeMap: FpsMapDefinition = FPS_MAPS.cs_deathmap;

export function getActiveFpsMap(): FpsMapDefinition {
  return activeMap;
}

export function setActiveFpsMap(mapId: FpsMapId | undefined): FpsMapDefinition {
  activeMap = mapId && FPS_MAPS[mapId] ? FPS_MAPS[mapId] : FPS_MAPS.cs_deathmap;
  return activeMap;
}

/** Checks if a player stands inside a valid Classic CS Buy Zone for their team (any zone in FFA). */
export function isPointInFpsBuyZone(x: number, z: number, team: FpsTeamId): boolean {
  const zones = activeMap.buyZones;
  for (let i = 0; i < zones.length; i += 1) {
    const bz = zones[i]!;
    if (team !== "ffa" && bz.team !== "any" && bz.team !== team) continue;
    if (x >= bz.minX && x <= bz.maxX && z >= bz.minZ && z <= bz.maxZ) return true;
  }
  return false;
}
