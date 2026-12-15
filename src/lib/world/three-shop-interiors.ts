import type * as THREE from "three";
import type { BoxingLivePose } from "@/lib/world/games/boxing-sim";
import type { SpatialHitboxGrid, WorldHitbox } from "@/lib/world/hitboxes";
import type { ShopInteriorBounds } from "@/lib/world/layout";
import type { AvatarSharedKit, ThreeAvatarRig } from "@/lib/world/three-avatar";
import type {
  GymMinigameId,
  GymWorkoutLiveState,
  StoreLiveVisualState,
  StoreStationActionId,
  WorldGraphicsQuality,
  WorldShopInteriorInfo,
  WorldShopZoneId,
} from "@/lib/world/types";

export interface ShopInteriorStation {
  id: string;
  kind: "counter" | "seat" | "exit" | "workout" | "experience";
  minigameId?: GymMinigameId;
  experienceAction?: StoreStationActionId;
  label: string;
  hint: string;
  interactX: number;
  interactZ: number;
  seatX?: number;
  seatZ?: number;
  seatYaw?: number;
  tableX?: number;
  tableY?: number;
  tableZ?: number;
  actionX?: number;
  actionZ?: number;
  actionYaw?: number;
  unseatX?: number;
  unseatZ?: number;
  /** Optional XZ arena bounds so large stations (e.g. Boxing Ring) trigger cleanly from any side. */
  interactBounds?: { minX: number; maxX: number; minZ: number; maxZ: number; padding?: number };
}

/** Distance from interior player `(x, z)` to a station (`<= limit` triggers interact prompt). */
export function getInteriorStationDistance(
  x: number,
  z: number,
  st: ShopInteriorStation,
): { dist: number; limit: number } {
  const b = st.interactBounds;
  if (!b) return { dist: Math.hypot(x - st.interactX, z - st.interactZ), limit: 2.25 };
  const dx = x < b.minX ? b.minX - x : x > b.maxX ? x - b.maxX : 0;
  const dz = z < b.minZ ? b.minZ - z : z > b.maxZ ? z - b.maxZ : 0;
  return { dist: Math.hypot(dx, dz), limit: b.padding ?? 1.85 };
}

export interface ShopInteriorCameraConfig {
  readonly defaultDist: number;
  readonly compactDist: number;
  readonly minDist: number;
  readonly maxDist: number;
  readonly shadowSpan: number;
  readonly shadowFar: number;
  readonly orbitLookZ: number;
}

export interface BuiltShopInterior {
  shopId: WorldShopZoneId;
  meta: WorldShopInteriorInfo;
  bounds: ShopInteriorBounds;
  cameraConfig: ShopInteriorCameraConfig;
  root: THREE.Group;
  floorMesh: THREE.Mesh;
  interactables: THREE.Object3D[];
  hitboxes: WorldHitbox[];
  hitboxGrid: SpatialHitboxGrid;
  stations: ShopInteriorStation[];
  keeperRig: ThreeAvatarRig;
  keeperPos: { x: number; z: number };
  keeperName: string;
  sceneBg: string;
  fogColor: string;
  ambientHex: string;
  ambientIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  sunIntensity: number;
  setQuality: (quality: WorldGraphicsQuality) => void;
  applyWorkoutPose?: (
    workout: GymWorkoutLiveState | null,
    dt: number,
  ) => { overridePlayerPos?: { x: number; z: number } } | void;
  applyStoreVisual?: (visual: StoreLiveVisualState | null, dt: number) => void;
  applyBoxingPose?: (pose: BoxingLivePose | null) => void;
  animate: (
    nowSec: number,
    dt: number,
    playerX: number,
    playerZ: number,
    reducedMotion: boolean,
  ) => void;
  dispose: () => void;
}

export function preloadShopInterior(shopId: WorldShopZoneId): void {
  if (shopId === "gym") void import("@/lib/world/interiors/moby-gym");
  else if (shopId === "jabili") void import("@/lib/world/interiors/jabili");
  else if (shopId === "seven-evelyn") void import("@/lib/world/interiors/seven-evelyn");
  else void import("@/lib/world/interiors/starsbak");
}

/**
 * Lazy code-split shop interior loader: each flagship interior + its custom textures
 * only downloads during the doorway iris wipe — zero initial /world JS/RAM overhead!
 */
export async function loadShopInterior(
  three: typeof THREE,
  shopId: WorldShopZoneId,
  avatarKit: AvatarSharedKit,
  anisotropy: number,
): Promise<BuiltShopInterior> {
  if (shopId === "gym") {
    const { buildMobyGymInterior } = await import("@/lib/world/interiors/moby-gym");
    return buildMobyGymInterior(three, avatarKit, anisotropy);
  }
  if (shopId === "jabili") {
    const { buildJabiliInterior } = await import("@/lib/world/interiors/jabili");
    return buildJabiliInterior(three, avatarKit, anisotropy);
  }
  if (shopId === "seven-evelyn") {
    const { buildSevenEvelynInterior } = await import("@/lib/world/interiors/seven-evelyn");
    return buildSevenEvelynInterior(three, avatarKit, anisotropy);
  }
  const { buildStarsbakInterior } = await import("@/lib/world/interiors/starsbak");
  return buildStarsbakInterior(three, avatarKit, anisotropy);
}
