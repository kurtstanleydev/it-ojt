import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import type { RacquetLiveFrame } from "@/lib/world/games/racquet-sim";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import { aabbFromCenter, circleHitbox, type WorldHitbox } from "@/lib/world/hitboxes";
import { softBox } from "@/lib/world/model-geometry";
import { createMiniSignTexture, type DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { createRacquetMatchVisuals } from "@/lib/world/outdoors/racquet-vfx";
import {
  addBadmintonComplexExpansion,
  addPickleballComplexExpansion,
  buildSportsComplexExpansionHitboxes,
} from "@/lib/world/outdoors/sports-complex-slots";
import {
  addPickleballClubCabana,
  addStadiumFloodlights,
  addTeamDugoutShelter,
  addUmpireChairAndScoreboard,
  addWindscreenBackdrop,
  createCourtNetTexture,
} from "@/lib/world/outdoors/sports-court-props";
import type { SkyPalette } from "@/lib/world/sky";
import { createCourtAcrylicTexture } from "@/lib/world/textures/stylized-court-textures";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import type { HitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

// Widened NW Meadow Badminton Arena (16.4m x 23.0m) & East Downtown Pickleball Club (16.4m x 19.6m)
export const BADMINTON_COURT_POS = { x: -1350, y: 290 } as const;
export const BADMINTON_INTERACT_POS = { x: -1350, y: 785 } as const;
export const PICKLEBALL_COURT_POS = { x: 4280, y: 1780 } as const;
export const PICKLEBALL_INTERACT_POS = { x: 3915, y: 1780 } as const;

export function isInsidePickleballCourt(wx: number, wy: number): boolean {
  return (
    wx >= PICKLEBALL_COURT_POS.x - 328 &&
    wx <= PICKLEBALL_COURT_POS.x + 328 &&
    wy >= PICKLEBALL_COURT_POS.y - 392 &&
    wy <= PICKLEBALL_COURT_POS.y + 392
  );
}

export interface SportsCourtsHandles {
  interactables: THREE.Object3D[];
  applySky: (sky: SkyPalette) => void;
  updateDistanceLod: (camX: number, camZ: number, quality: WorldGraphicsQuality) => void;
  syncRacquetFrame: (frame: RacquetLiveFrame | null) => void;
}

/** 1:1 colliders for net posts, dugouts, umpire stands, scoreboards, windscreens & floodlights. */
export function buildSportsCourtHitboxes(): WorldHitbox[] {
  const { x: bx, y: by } = BADMINTON_COURT_POS;
  const { x: px, y: py } = PICKLEBALL_COURT_POS;
  return [
    circleHitbox(bx - 194, by, 10), circleHitbox(bx + 194, by, 10),
    circleHitbox(bx - 314, by - 436, 12), circleHitbox(bx + 314, by - 436, 12),
    circleHitbox(bx - 314, by, 12), circleHitbox(bx + 314, by, 12),
    circleHitbox(bx - 314, by + 436, 12), circleHitbox(bx + 314, by + 436, 12),
    aabbFromCenter(bx - 268, by - 14, 58, 224),
    aabbFromCenter(bx + 260, by - 44, 46, 178),
    aabbFromCenter(bx, by - 450, 440, 14), aabbFromCenter(bx, by + 450, 440, 14),
    aabbFromCenter(bx + 244, by + 424, 62, 18),
    circleHitbox(px - 196, py, 10), circleHitbox(px + 196, py, 10),
    circleHitbox(px - 314, py - 374, 12), circleHitbox(px + 314, py - 374, 12),
    circleHitbox(px + 314, py - 184, 12), circleHitbox(px - 314, py - 184, 12),
    circleHitbox(px - 314, py + 374, 12), circleHitbox(px + 314, py + 374, 12),
    aabbFromCenter(px + 266, py - 10, 62, 232),
    aabbFromCenter(px - 266, py - 192, 46, 168),
    aabbFromCenter(px, py - 382, 424, 14), aabbFromCenter(px, py + 382, 424, 14),
    aabbFromCenter(px - 256, py + 344, 62, 18),
    ...buildSportsComplexExpansionHitboxes(bx, by, px, py),
  ];
}

function addCourtPlane(
  three: typeof THREE, group: THREE.Group, w: number, d: number, y: number, color: string, offset: number, anisotropy: number,
): void {
  const mat = new three.MeshStandardMaterial({
    map: createCourtAcrylicTexture(three, color, anisotropy),
    roughness: 0.86,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: offset,
    polygonOffsetUnits: offset,
  });
  const mesh = new three.Mesh(new three.PlaneGeometry(w, d), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  mesh.userData.isFloor = true;
  group.add(mesh);
}

function addLineStrips(
  three: typeof THREE, group: THREE.Group, mat: THREE.Material, specs: ReadonlyArray<readonly [number, number, number, number]>,
): void {
  for (const [x, z, w, d] of specs) {
    const m = new three.Mesh(new three.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.039, z);
    group.add(m);
  }
}

function addArenaSignboard(
  three: typeof THREE, group: THREE.Group, mats: DistrictMaterials,
  x: number, z: number, title: string, sub: string, bg: string, accent: string, anisotropy: number,
): void {
  const postL = new three.Mesh(new three.CylinderGeometry(0.038, 0.044, 1.65, 7), mats.darkIronMat);
  postL.position.set(x - 0.64, 0.825, z);
  const postR = postL.clone(); postR.position.set(x + 0.64, 0.825, z);
  const housing = new three.Mesh(softBox(three, 1.64, 0.64, 0.09, 0.02), mats.darkIronMat);
  housing.position.set(x, 1.56, z); housing.castShadow = true;
  const signMat = new three.MeshLambertMaterial({
    map: createMiniSignTexture(three, title, sub, bg, accent, anisotropy),
  });
  const front = new three.Mesh(new three.PlaneGeometry(1.56, 0.56), signMat);
  front.position.set(x, 1.56, z + 0.048);
  const back = new three.Mesh(new three.PlaneGeometry(1.56, 0.56), signMat);
  back.position.set(x, 1.56, z - 0.048); back.rotation.y = Math.PI;
  group.add(postL, postR, housing, front, back);
}

const LW = 0.075;
const BADMINTON_LINES: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, -8.8, 9.2, LW], [0, 8.8, 9.2, LW], [0, -7.85, 9.2, LW], [0, 7.85, 9.2, LW],
  [0, -2.5, 9.2, LW], [0, 2.5, 9.2, LW], [-4.6, 0, LW, 17.6], [4.6, 0, LW, 17.6],
  [-3.95, 0, LW, 17.6], [3.95, 0, LW, 17.6], [0, -5.65, LW, 6.3], [0, 5.65, LW, 6.3],
];
const PICKLEBALL_LINES: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, -7.8, 9.2, LW], [0, 7.8, 9.2, LW], [0, -2.75, 9.2, LW], [0, 2.75, 9.2, LW],
  [-4.6, 0, LW, 15.6], [4.6, 0, LW, 15.6], [0, -5.275, LW, 5.05], [0, 5.275, LW, 5.05],
];

export function buildOutdoorSportsCourts(
  three: typeof THREE, parent: THREE.Object3D, mats: DistrictMaterials,
  proxyKit: HitProxyKit, anisotropy: number,
): SportsCourtsHandles {
  const interactables: THREE.Object3D[] = [];
  const floodLensMat = new three.MeshStandardMaterial({
    color: "#FFFDF5", emissive: "#FEF3C7", emissiveIntensity: 0.25, roughness: 0.22,
  });
  const wallGlowMat = new three.MeshStandardMaterial({
    color: "#34D399", emissive: "#38BDF8", emissiveIntensity: 0.42, roughness: 0.28,
  });
  const lineMat = new three.MeshLambertMaterial({
    color: "#F8FAFC", polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  const netMat = new three.MeshLambertMaterial({
    map: createCourtNetTexture(three, anisotropy), transparent: true, opacity: 0.9, side: three.DoubleSide,
  });

  // 1. NW Meadow — Widened OJT Badminton Arena (16.4m x 23.0m)
  const bCx = to3dX(BADMINTON_COURT_POS.x), bCz = to3dZ(BADMINTON_COURT_POS.y);
  const badmintonGroup = new three.Group();
  badmintonGroup.position.set(bCx, 0, bCz);
  addCourtPlane(three, badmintonGroup, 16.4, 23.0, 0.028, "#14532D", -1, anisotropy);
  addCourtPlane(three, badmintonGroup, 9.2, 17.6, 0.033, "#059669", -2, anisotropy);
  addLineStrips(three, badmintonGroup, lineMat, BADMINTON_LINES);

  const bPostGeo = new three.CylinderGeometry(0.038, 0.044, 1.62, 8);
  const bPostL = new three.Mesh(bPostGeo, mats.darkIronMat); bPostL.position.set(-4.85, 0.81, 0); bPostL.castShadow = true;
  const bPostR = bPostL.clone(); bPostR.position.set(4.85, 0.81, 0);
  const bBaseL = new three.Mesh(softBox(three, 0.34, 0.12, 0.44, 0.02), mats.steelMat); bBaseL.position.set(-4.85, 0.06, 0);
  const bBaseR = bBaseL.clone(); bBaseR.position.set(4.85, 0.06, 0);
  const bNet = new three.Mesh(new three.PlaneGeometry(9.66, 0.82), netMat); bNet.position.set(0, 1.18, 0);
  badmintonGroup.add(bPostL, bPostR, bBaseL, bBaseR, bNet);
  addWindscreenBackdrop(three, badmintonGroup, mats, -11.25, 10.8, "#064E3B", "#34D399", anisotropy);
  addWindscreenBackdrop(three, badmintonGroup, mats, 11.25, 10.8, "#064E3B", "#34D399", anisotropy);
  addTeamDugoutShelter(three, badmintonGroup, mats, -6.7, 0.2, "#065F46", mats.woodMat, anisotropy);
  addUmpireChairAndScoreboard(three, badmintonGroup, mats, 6.5, 0.0, true, "#10B981", "OJT BADMINTON", "FIRST TO 7 · LIVE", anisotropy);
  addStadiumFloodlights(three, badmintonGroup, mats, floodLensMat, [[-7.85, -10.9], [7.85, -10.9], [-7.85, 0], [7.85, 0], [-7.85, 10.9], [7.85, 10.9]]);
  addArenaSignboard(three, badmintonGroup, mats, 6.1, 10.6, "OJT BADMINTON ARENA", "RACKET RIVALS · WALL BOUNCE", "#065F46", "#34D399", anisotropy);
  addBadmintonComplexExpansion(three, badmintonGroup, mats, wallGlowMat, anisotropy);
  parent.add(badmintonGroup);
  const badmintonProxy = proxyKit.create("interactKind", "zone", "interactId", "badminton-court", 15.4, 2.4, 22.0, bCx, 1.2, bCz);
  parent.add(badmintonProxy);
  interactables.push(badmintonProxy);

  // 2. SE Meadow — Widened OJT Pickleball Resort Club (16.4m x 19.6m)
  const pCx = to3dX(PICKLEBALL_COURT_POS.x), pCz = to3dZ(PICKLEBALL_COURT_POS.y);
  const pickleballGroup = new three.Group();
  pickleballGroup.position.set(pCx, 0, pCz);
  addCourtPlane(three, pickleballGroup, 16.4, 19.6, 0.028, "#1D4ED8", -1, anisotropy);
  addCourtPlane(three, pickleballGroup, 9.2, 15.6, 0.032, "#0D9488", -2, anisotropy);
  addCourtPlane(three, pickleballGroup, 9.2, 5.5, 0.035, "#FB7185", -3, anisotropy);
  addLineStrips(three, pickleballGroup, lineMat, PICKLEBALL_LINES);

  const pPostGeo = new three.CylinderGeometry(0.038, 0.044, 0.96, 8);
  const pPostL = new three.Mesh(pPostGeo, mats.darkIronMat); pPostL.position.set(-4.9, 0.48, 0); pPostL.castShadow = true;
  const pPostR = pPostL.clone(); pPostR.position.set(4.9, 0.48, 0);
  const pNet = new three.Mesh(new three.PlaneGeometry(9.76, 0.78), netMat); pNet.position.set(0, 0.56, 0);
  const strap = new three.Mesh(new three.BoxGeometry(0.06, 0.9, 0.032), mats.whiteMat); strap.position.set(0, 0.46, 0);
  pickleballGroup.add(pPostL, pPostR, pNet, strap);
  addWindscreenBackdrop(three, pickleballGroup, mats, -9.55, 10.4, "#1E3A8A", "#FB7185", anisotropy);
  addWindscreenBackdrop(three, pickleballGroup, mats, 9.55, 10.4, "#1E3A8A", "#FB7185", anisotropy);
  addPickleballClubCabana(three, pickleballGroup, mats, 6.65, 0.0);
  addUmpireChairAndScoreboard(three, pickleballGroup, mats, -6.65, -3.8, false, "#F472B6", "OJT PICKLEBALL", "STAY OUT OF KITCHEN!", anisotropy);
  addStadiumFloodlights(three, pickleballGroup, mats, floodLensMat, [[-7.85, -9.35], [7.85, -9.35], [7.85, -4.6], [-7.85, -4.6], [-7.85, 9.35], [7.85, 9.35]]);
  addArenaSignboard(three, pickleballGroup, mats, -6.4, 8.6, "OJT PICKLEBALL CLUB", "PICKLEBALL RIVALS · DINK & SPIN", "#1E3A8A", "#FB7185", anisotropy);
  addPickleballComplexExpansion(three, pickleballGroup, mats, anisotropy);
  parent.add(pickleballGroup);
  const pickleballProxy = proxyKit.create("interactKind", "zone", "interactId", "pickleball-court", 15.4, 2.2, 18.6, pCx, 1.1, pCz);
  parent.add(pickleballProxy);
  interactables.push(pickleballProxy);

  const optOpts = { liveMaterials: new Set<THREE.Material>([floodLensMat, wallGlowMat]), keepRootDynamic: true, disposeReplaced: false };
  optimizeStaticSubtree(three, badmintonGroup, optOpts);
  optimizeStaticSubtree(three, pickleballGroup, optOpts);

  // 3. Lazy Live 3D Match Visuals (0 idle boot cost & 0 idle draw calls when exploring!)
  let matchVisuals: ReturnType<typeof createRacquetMatchVisuals> | null = null;
  const ensureMatchVisuals = () => {
    if (!matchVisuals) matchVisuals = createRacquetMatchVisuals(three, parent, mats, wallGlowMat, anisotropy);
    return matchVisuals;
  };

  let activeSport: "badminton" | "pickleball" | null = null;
  let cachedQuality: WorldGraphicsQuality = "balanced";
  const LOD_RADIUS_SQ = 175 * 175;

  return {
    interactables,
    applySky(sky: SkyPalette) {
      floodLensMat.emissiveIntensity = sky.isNight ? 2.5 : sky.phase === "uwian" ? 1.35 : 0.22;
    },
    updateDistanceLod(camX: number, camZ: number, quality: WorldGraphicsQuality) {
      cachedQuality = quality;
      const mult = isPotatoQuality(quality) ? 0.78 : quality === "eco" ? 0.9 : quality === "balanced" ? 1.05 : 1.2;
      const limitSq = LOD_RADIUS_SQ * mult * mult;
      badmintonGroup.visible = activeSport === "badminton" || (camX - bCx) ** 2 + (camZ - bCz) ** 2 <= limitSq;
      pickleballGroup.visible = activeSport === "pickleball" || (camX - pCx) ** 2 + (camZ - pCz) ** 2 <= limitSq;
    },
    syncRacquetFrame(frame: RacquetLiveFrame | null) {
      activeSport = frame?.active ? frame.sport : null;
      if (!frame && !matchVisuals) return;
      ensureMatchVisuals().syncFrame(frame, cachedQuality);
    },
  };
}
