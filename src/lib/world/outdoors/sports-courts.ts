import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import type { RacquetLiveFrame } from "@/lib/world/games/racquet-sim";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import { aabbFromCenter, circleHitbox, type WorldHitbox } from "@/lib/world/hitboxes";
import { softBox } from "@/lib/world/model-geometry";
import { createMiniSignTexture, type DistrictMaterials } from "@/lib/world/outdoors/district-shared";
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
  buildArticulatedRivalRig,
  buildRacquetEquipment,
  createCourtNetTexture,
  createPickleballTexture,
} from "@/lib/world/outdoors/sports-court-props";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import type { HitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

// Widened NW Meadow Badminton Arena (16.4m x 23.0m) & SE Meadow Pickleball Club (16.4m x 19.6m)
export const BADMINTON_COURT_POS = { x: -1350, y: 290 } as const;
export const BADMINTON_INTERACT_POS = { x: -1350, y: 785 } as const;
export const PICKLEBALL_COURT_POS = { x: 4280, y: 3100 } as const;
export const PICKLEBALL_INTERACT_POS = { x: 3915, y: 3100 } as const;

export function isInsidePickleballCourt(wx: number, wy: number): boolean {
  return wx >= 3952 && wx <= 4608 && wy >= 2708 && wy <= 3492;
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
    // Badminton Arena net posts, 6 stadium masts, dugout, umpire/scoreboard, baseline windscreens & sign
    circleHitbox(bx - 194, by, 10), circleHitbox(bx + 194, by, 10),
    circleHitbox(bx - 314, by - 436, 12), circleHitbox(bx + 314, by - 436, 12),
    circleHitbox(bx - 314, by, 12), circleHitbox(bx + 314, by, 12),
    circleHitbox(bx - 314, by + 436, 12), circleHitbox(bx + 314, by + 436, 12),
    aabbFromCenter(bx - 268, by - 14, 58, 224),
    aabbFromCenter(bx + 260, by - 44, 46, 178),
    aabbFromCenter(bx, by - 450, 440, 14), aabbFromCenter(bx, by + 450, 440, 14),
    aabbFromCenter(bx + 244, by + 424, 62, 18),
    // Pickleball Club net posts, 6 stadium masts, cabana/rack/hopper, umpire/scoreboard, windscreens & sign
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
  three: typeof THREE, group: THREE.Group, w: number, d: number, y: number, color: string, offset: number,
): void {
  const mat = new three.MeshLambertMaterial({
    color, polygonOffset: true, polygonOffsetFactor: offset, polygonOffsetUnits: offset,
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
// Widened Badminton regulation court lines (9.2m x 17.6m -> halfW=4.6, halfL=8.8)
const BADMINTON_LINES: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, -8.8, 9.2, LW], [0, 8.8, 9.2, LW], [0, -7.85, 9.2, LW], [0, 7.85, 9.2, LW],
  [0, -2.5, 9.2, LW], [0, 2.5, 9.2, LW], [-4.6, 0, LW, 17.6], [4.6, 0, LW, 17.6],
  [-3.95, 0, LW, 17.6], [3.95, 0, LW, 17.6], [0, -5.65, LW, 6.3], [0, 5.65, LW, 6.3],
];
// Widened Pickleball court lines (9.2m x 15.6m -> halfW=4.6, halfL=7.8, kitchenZ=2.75)
const PICKLEBALL_LINES: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, -7.8, 9.2, LW], [0, 7.8, 9.2, LW], [0, -2.75, 9.2, LW], [0, 2.75, 9.2, LW],
  [-4.6, 0, LW, 15.6], [4.6, 0, LW, 15.6], [0, -5.275, LW, 5.05], [0, 5.275, LW, 5.05],
];

const TRAIL_LEN = 8;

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
  addCourtPlane(three, badmintonGroup, 16.4, 23.0, 0.028, "#14532D", -1);
  addCourtPlane(three, badmintonGroup, 9.2, 17.6, 0.033, "#059669", -2);
  addLineStrips(three, badmintonGroup, lineMat, BADMINTON_LINES);

  const bPostGeo = new three.CylinderGeometry(0.038, 0.044, 1.62, 8);
  const bPostL = new three.Mesh(bPostGeo, mats.darkIronMat); bPostL.position.set(-4.85, 0.81, 0); bPostL.castShadow = true;
  const bPostR = bPostL.clone(); bPostR.position.set(4.85, 0.81, 0);
  const bBaseL = new three.Mesh(softBox(three, 0.34, 0.12, 0.44, 0.02), mats.steelMat); bBaseL.position.set(-4.85, 0.06, 0);
  const bBaseR = bBaseL.clone(); bBaseR.position.set(4.85, 0.06, 0);
  const bNet = new three.Mesh(new three.PlaneGeometry(9.66, 0.82), netMat); bNet.position.set(0, 1.18, 0);
  badmintonGroup.add(bPostL, bPostR, bBaseL, bBaseR, bNet);
  addWindscreenBackdrop(three, badmintonGroup, mats, -11.25, 10.8, "#064E3B", "#34D399");
  addWindscreenBackdrop(three, badmintonGroup, mats, 11.25, 10.8, "#064E3B", "#34D399");
  addTeamDugoutShelter(three, badmintonGroup, mats, -6.7, 0.2, "#065F46", mats.woodMat);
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
  addCourtPlane(three, pickleballGroup, 16.4, 19.6, 0.028, "#1D4ED8", -1);
  addCourtPlane(three, pickleballGroup, 9.2, 15.6, 0.032, "#0D9488", -2);
  addCourtPlane(three, pickleballGroup, 9.2, 5.5, 0.035, "#FB7185", -3);
  addLineStrips(three, pickleballGroup, lineMat, PICKLEBALL_LINES);

  const pPostGeo = new three.CylinderGeometry(0.038, 0.044, 0.96, 8);
  const pPostL = new three.Mesh(pPostGeo, mats.darkIronMat); pPostL.position.set(-4.9, 0.48, 0); pPostL.castShadow = true;
  const pPostR = pPostL.clone(); pPostR.position.set(4.9, 0.48, 0);
  const pNet = new three.Mesh(new three.PlaneGeometry(9.76, 0.78), netMat); pNet.position.set(0, 0.56, 0);
  const strap = new three.Mesh(new three.BoxGeometry(0.06, 0.9, 0.032), mats.whiteMat); strap.position.set(0, 0.46, 0);
  pickleballGroup.add(pPostL, pPostR, pNet, strap);
  addWindscreenBackdrop(three, pickleballGroup, mats, -9.55, 10.4, "#1E3A8A", "#FB7185");
  addWindscreenBackdrop(three, pickleballGroup, mats, 9.55, 10.4, "#1E3A8A", "#FB7185");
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

  // 3. Live 3D Match Visuals (hidden by default -> 0 idle draw calls!)
  const matchLiveRoot = new three.Group();
  matchLiveRoot.visible = false;

  const shuttleGroup = new three.Group();
  const cork = new three.Mesh(new three.SphereGeometry(0.072, 10, 8), new three.MeshLambertMaterial({ color: "#FEF3C7" }));
  const skirt = new three.Mesh(new three.CylinderGeometry(0.165, 0.056, 0.22, 10, 1, true), new three.MeshLambertMaterial({ color: "#FFFFFF", side: three.DoubleSide }));
  skirt.position.y = 0.12;
  const band = new three.Mesh(new three.CylinderGeometry(0.066, 0.062, 0.032, 10), new three.MeshLambertMaterial({ color: "#EF4444" }));
  band.position.y = 0.028;
  shuttleGroup.add(cork, skirt, band);

  const pickleMesh = new three.Mesh(
    new three.SphereGeometry(0.105, 12, 10),
    new three.MeshLambertMaterial({ map: createPickleballTexture(three, anisotropy) }),
  );
  const ballShadow = new three.Mesh(
    new three.CircleGeometry(0.22, 12),
    new three.MeshBasicMaterial({ color: "#0F172A", transparent: true, opacity: 0.4, depthWrite: false }),
  );
  ballShadow.rotation.x = -Math.PI / 2; ballShadow.position.y = 0.048;

  const landingRingMat = new three.MeshBasicMaterial({ color: "#FACC15", side: three.DoubleSide, transparent: true, opacity: 0.9 });
  const landingRing = new three.Mesh(new three.RingGeometry(0.32, 0.48, 22), landingRingMat);
  landingRing.rotation.x = -Math.PI / 2;

  // Expanding 3D Impact Shockwave Ring (triggers on SMASH / PERFECT!)
  const impactRingMat = new three.MeshBasicMaterial({ color: "#38BDF8", side: three.DoubleSide, transparent: true, opacity: 0, depthWrite: false });
  const impactRing = new three.Mesh(new three.RingGeometry(0.18, 0.34, 20), impactRingMat);
  impactRing.visible = false;

  // Pooled 8-node Ball Trajectory Trail (1 InstancedMesh, hidden on Potato!)
  const trailMat = new three.MeshBasicMaterial({ color: "#F8FAFC", transparent: true, opacity: 0.58, depthWrite: false });
  const trailInst = new three.InstancedMesh(new three.SphereGeometry(0.068, 7, 6), trailMat, TRAIL_LEN);
  trailInst.frustumCulled = false;
  const trailPts = Array.from({ length: TRAIL_LEN }, () => ({ x: 0, y: -10, z: 0 }));
  const trailDummy = new three.Object3D();
  let trailHead = 0;

  const rivalRig = buildArticulatedRivalRig(three, mats);
  const playerRacketGroup = new three.Group();
  const playerEq = buildRacquetEquipment(three, mats, "#38BDF8");
  playerEq.rackRoot.position.set(-0.38, 0.76, 0.24);
  playerEq.rackRoot.rotation.x = 0.58;
  playerRacketGroup.add(playerEq.rackRoot);

  const playerRingMat = new three.MeshBasicMaterial({ color: "#38BDF8", side: three.DoubleSide, transparent: true, opacity: 0.82 });
  const playerRing = new three.Mesh(new three.RingGeometry(0.42, 0.54, 22), playerRingMat);
  playerRing.rotation.x = -Math.PI / 2;

  matchLiveRoot.add(shuttleGroup, pickleMesh, ballShadow, landingRing, impactRing, trailInst, rivalRig.group, playerRacketGroup, playerRing);
  parent.add(matchLiveRoot);

  const upVec = new three.Vector3(0, 1, 0);
  const velDir = new three.Vector3();
  let activeSport: "badminton" | "pickleball" | null = null;
  let cachedQuality: WorldGraphicsQuality = "balanced";
  let prevRivalX = 0, prevRivalZ = 0, rivalStride = 0;
  let lastImpactSeq = 0, lastWallSeq = 0, impactT = 0, wallFlashT = 0;
  const LOD_RADIUS_SQ = 160 * 160;

  return {
    interactables,
    applySky(sky: SkyPalette) {
      floodLensMat.emissiveIntensity = sky.isNight ? 2.5 : sky.phase === "uwian" ? 1.35 : 0.22;
    },
    updateDistanceLod(camX: number, camZ: number, quality: WorldGraphicsQuality) {
      cachedQuality = quality;
      const mult = isPotatoQuality(quality) ? 0.72 : quality === "eco" ? 0.85 : quality === "balanced" ? 1.0 : 1.18;
      const limitSq = LOD_RADIUS_SQ * mult * mult;
      badmintonGroup.visible = activeSport === "badminton" || (camX - bCx) ** 2 + (camZ - bCz) ** 2 <= limitSq;
      pickleballGroup.visible = activeSport === "pickleball" || (camX - pCx) ** 2 + (camZ - pCz) ** 2 <= limitSq;
    },
    syncRacquetFrame(frame: RacquetLiveFrame | null) {
      if (!frame || !frame.active) {
        activeSport = null;
        if (matchLiveRoot.visible) matchLiveRoot.visible = false;
        return;
      }
      activeSport = frame.sport;
      if (!matchLiveRoot.visible) {
        matchLiveRoot.visible = true;
        for (let i = 0; i < TRAIL_LEN; i += 1) { trailPts[i]!.x = frame.ballX; trailPts[i]!.y = frame.ballY; trailPts[i]!.z = frame.ballZ; }
      }
      const isBadminton = frame.sport === "badminton";
      const isGuest = frame.perspective === "opponent";
      shuttleGroup.visible = isBadminton;
      pickleMesh.visible = !isBadminton;
      rivalRig.eq.badm.visible = isBadminton;
      rivalRig.eq.pick.visible = !isBadminton;
      playerEq.badm.visible = isBadminton;
      playerEq.pick.visible = !isBadminton;

      if (isBadminton) {
        shuttleGroup.position.set(frame.ballX, frame.ballY, frame.ballZ);
        if (frame.ballVx * frame.ballVx + frame.ballVy * frame.ballVy + frame.ballVz * frame.ballVz > 0.05) {
          velDir.set(-frame.ballVx, -frame.ballVy, -frame.ballVz).normalize();
          shuttleGroup.quaternion.setFromUnitVectors(upVec, velDir);
        }
      } else {
        pickleMesh.position.set(frame.ballX, frame.ballY, frame.ballZ);
        pickleMesh.rotation.x += frame.ballVz * 0.06;
        pickleMesh.rotation.z -= frame.ballVx * 0.06;
      }
      ballShadow.position.set(frame.ballX, 0.048, frame.ballZ);
      ballShadow.scale.setScalar(Math.max(0.42, 1.15 - frame.ballY * 0.14));

      // Pooled motion trail colored by Racket Rivals Tension or Pickleball Rivals Spin (off on Potato!)
      const showTrail = !isPotatoQuality(cachedQuality) && frame.ballY > 0.18 && (frame.ballVx * frame.ballVx + frame.ballVz * frame.ballVz > 0.8);
      trailInst.visible = showTrail;
      if (showTrail) {
        const trailHex = isBadminton
          ? (frame.tension >= 80 ? 0xf43f5e : frame.tension >= 55 ? 0xf59e0b : frame.tension >= 30 ? 0x38bdf8 : 0xf8fafc)
          : (frame.popUpReady ? 0xfacc15 : frame.spinKind === "topspin" ? 0x38bdf8 : frame.spinKind === "slice" ? 0x34d399 : 0xf8fafc);
        trailMat.color.setHex(trailHex);
        trailHead = (trailHead + 1) % TRAIL_LEN;
        const hp = trailPts[trailHead]!;
        hp.x = frame.ballX; hp.y = frame.ballY; hp.z = frame.ballZ;
        const maxNodes = isLowQuality(cachedQuality) ? 4 : TRAIL_LEN;
        for (let i = 0; i < TRAIL_LEN; i += 1) {
          const p = trailPts[(trailHead - i + TRAIL_LEN) % TRAIL_LEN]!;
          const sc = i < maxNodes ? Math.max(0.01, 1 - i / maxNodes) * (isBadminton ? 0.9 : 1.05) : 0.001;
          trailDummy.position.set(p.x, p.y, p.z);
          trailDummy.scale.setScalar(sc);
          trailDummy.updateMatrix();
          trailInst.setMatrixAt(i, trailDummy.matrix);
        }
        trailInst.instanceMatrix.needsUpdate = true;
      }

      // Impact & Racket Rivals Glass Wall Ricochet shockwave bursts
      if (frame.wallBounceSeq !== lastWallSeq) {
        lastWallSeq = frame.wallBounceSeq;
        wallFlashT = 1;
        if (!isPotatoQuality(cachedQuality)) {
          impactT = 1;
          impactRing.position.set(frame.ballX, Math.max(0.6, frame.ballY), frame.ballZ);
          impactRing.rotation.set(0, Math.PI / 2, 0);
          impactRingMat.color.setHex(0x38bdf8);
          impactRing.visible = true;
        }
      }
      if (wallFlashT > 0) {
        wallFlashT = Math.max(0, wallFlashT - 0.075);
        wallGlowMat.emissiveIntensity = 0.42 + wallFlashT * 2.4;
      } else {
        wallGlowMat.emissiveIntensity = isBadminton ? 0.42 + (frame.tension / 100) * 0.9 : 0.42;
      }

      if (frame.impactSeq !== lastImpactSeq) {
        lastImpactSeq = frame.impactSeq;
        if (!isPotatoQuality(cachedQuality)) {
          impactT = 1;
          impactRing.position.set(frame.ballX, Math.max(0.6, frame.ballY), frame.ballZ);
          impactRing.rotation.set(0, 0, 0);
          impactRingMat.color.setHex(frame.awakenTimer > 0 ? 0xfacc15 : frame.timingGrade === "perfect" ? 0x34d399 : 0xf43f5e);
          impactRing.visible = true;
        }
      }
      if (impactT > 0) {
        impactT = Math.max(0, impactT - 0.085);
        impactRing.scale.setScalar(1 + (1 - impactT) * 3.5);
        impactRingMat.opacity = impactT * 0.88;
        if (impactT <= 0) impactRing.visible = false;
      }

      const selfX = isGuest ? frame.opponentX : frame.playerX;
      const selfZ = isGuest ? frame.opponentZ : frame.playerZ;
      const selfSwing = isGuest ? frame.opponentSwing : frame.playerSwing;
      const selfJump = isGuest ? frame.opponentJumpY : frame.playerJumpY;
      const selfKind = isGuest ? frame.opponentSwingKind : frame.playerSwingKind;
      const rivalX = isGuest ? frame.playerX : frame.opponentX;
      const rivalZ = isGuest ? frame.playerZ : frame.opponentZ;
      const rivalSwing = isGuest ? frame.playerSwing : frame.opponentSwing;
      const rivalJump = isGuest ? frame.playerJumpY : frame.opponentJumpY;
      const rivalKind = isGuest ? frame.playerSwingKind : frame.opponentSwingKind;

      // Landing ring & player Awakening / Spirit / Sweet-Spot aura feedback
      landingRing.position.set(frame.targetX, 0.055, frame.targetZ);
      landingRingMat.color.setHex(frame.popUpReady ? 0xfacc15 : frame.inSweetSpot ? 0x34d399 : 0xf59e0b);
      const pulse = frame.inSweetSpot || frame.popUpReady ? 1.1 + Math.sin(performance.now() * 0.02) * 0.14 : 1;
      landingRing.scale.setScalar(pulse);
      playerRing.position.set(selfX, 0.055, selfZ);
      const auraHex = frame.awakenTimer > 0 ? 0xfacc15
        : frame.spiritArmed ? (frame.spirit === "frost" ? 0x818cf8 : frame.spirit === "slam" ? 0xf59e0b : 0x38bdf8)
          : frame.playerDashT > 0 ? 0x22d3ee
            : frame.inSweetSpot ? 0x34d399 : 0x38bdf8;
      playerRingMat.color.setHex(auraHex);
      playerRing.scale.setScalar(frame.awakenTimer > 0 ? 1.28 : frame.playerDashT > 0 ? 1.18 : 1);

      // Player forehand/backhand + jump-smash racket animation
      playerRacketGroup.position.set(selfX, selfJump, selfZ);
      playerRacketGroup.rotation.y = isGuest ? 0 : Math.PI;
      const handSide = frame.playerSideHand >= 0 ? -1 : 1;
      playerEq.rackRoot.position.set(handSide * 0.38, 0.78 + (selfKind === "smash" ? selfSwing * 0.34 : 0), 0.24);
      const swingArc = Math.sin(selfSwing * Math.PI);
      playerEq.rackRoot.rotation.x = selfSwing > 0 ? (selfKind === "smash" ? -0.35 + swingArc * 2.15 : 0.58 - swingArc * 1.55) : 0.58;
      playerEq.rackRoot.rotation.z = selfSwing > 0 ? handSide * swingArc * 0.55 : handSide * 0.14;

      // Articulated rival stride, body lean, balance arm & overhead smash arc
      const rMove = Math.hypot(rivalX - prevRivalX, rivalZ - prevRivalZ);
      prevRivalX = rivalX; prevRivalZ = rivalZ;
      if (rMove > 0.008) rivalStride += Math.min(0.65, rMove * 2.8);
      const strideSin = rMove > 0.008 ? Math.sin(rivalStride) : 0;
      rivalRig.group.position.set(rivalX, rivalJump, rivalZ);
      rivalRig.group.rotation.y = isGuest ? Math.PI : 0;
      rivalRig.legL.rotation.x = strideSin * 0.62;
      rivalRig.legR.rotation.x = -strideSin * 0.62;
      const rSwingArc = Math.sin(rivalSwing * Math.PI);
      rivalRig.bodyRoot.rotation.y = rivalSwing > 0 ? -rSwingArc * 0.34 : 0;
      rivalRig.bodyRoot.rotation.x = rivalSwing > 0 && rivalKind === "smash" ? rSwingArc * 0.18 : 0;
      rivalRig.leftArmPivot.rotation.x = -strideSin * 0.45 - rSwingArc * 0.4;
      rivalRig.racketPivot.rotation.x = rivalSwing > 0 ? (rivalKind === "smash" ? -1.85 + rSwingArc * 2.35 : -rSwingArc * 1.45) : -0.14;
      rivalRig.racketPivot.rotation.z = rivalSwing > 0 ? rSwingArc * 0.4 : 0.08;
    },
  };
}
