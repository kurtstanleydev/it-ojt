import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import type { RacquetLiveFrame } from "@/lib/world/games/racquet-sim";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import { aabbFromCenter, circleHitbox, type WorldHitbox } from "@/lib/world/hitboxes";
import { softBox } from "@/lib/world/model-geometry";
import { createMiniSignTexture, type DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { makeCanvasTexture } from "@/lib/world/three-textures";
import type { HitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export const BADMINTON_COURT_POS = { x: -1340, y: 360 } as const;
export const BADMINTON_INTERACT_POS = { x: -1340, y: 690 } as const;
export const PICKLEBALL_COURT_POS = { x: 4160, y: 3120 } as const;
export const PICKLEBALL_INTERACT_POS = { x: 4160, y: 3420 } as const;

export function isInsidePickleballCourt(wx: number, wy: number): boolean {
  return wx >= 3940 && wx <= 4380 && wy >= 2820 && wy <= 3420;
}

export interface SportsCourtsHandles {
  interactables: THREE.Object3D[];
  applySky: (sky: SkyPalette) => void;
  updateDistanceLod: (camX: number, camZ: number, quality: WorldGraphicsQuality) => void;
  syncRacquetFrame: (frame: RacquetLiveFrame | null) => void;
}

/** 1:1 colliders for net posts, benches, racks & corner floodlights (playable interior stays 100% open). */
export function buildSportsCourtHitboxes(): WorldHitbox[] {
  const { x: bx, y: by } = BADMINTON_COURT_POS;
  const { x: px, y: py } = PICKLEBALL_COURT_POS;
  return [
    circleHitbox(bx - 128, by, 10), circleHitbox(bx + 128, by, 10),
    circleHitbox(bx - 190, by - 294, 12), circleHitbox(bx + 190, by - 294, 12),
    circleHitbox(bx - 190, by + 294, 12), circleHitbox(bx + 190, by + 294, 12),
    aabbFromCenter(bx - 174, by + 16, 28, 96), circleHitbox(bx - 174, by - 92, 14),
    aabbFromCenter(bx + 170, by + 276, 28, 18),
    circleHitbox(px - 130, py, 10), circleHitbox(px + 130, py, 10),
    circleHitbox(px - 182, py - 262, 12), circleHitbox(px + 182, py - 262, 12),
    circleHitbox(px - 182, py + 262, 12), circleHitbox(px + 182, py + 262, 12),
    aabbFromCenter(px + 166, py + 16, 28, 96), aabbFromCenter(px + 166, py - 84, 24, 38),
    aabbFromCenter(px - 162, py + 244, 28, 18),
  ];
}

function createCourtNetTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 128, 64, (ctx) => {
    ctx.clearRect(0, 0, 128, 64);
    ctx.strokeStyle = "rgba(241, 245, 249, 0.85)";
    ctx.lineWidth = 2;
    for (let x = 0; x <= 128; x += 8) { ctx.beginPath(); ctx.moveTo(x, 6); ctx.lineTo(x, 64); ctx.stroke(); }
    for (let y = 8; y <= 64; y += 8) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke(); }
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 128, 7);
  }, { anisotropy, repeatX: 8, repeatY: 1 });
}

function createPickleballTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 64, 64, (ctx) => {
    ctx.fillStyle = "#D9F99D";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "#4D7C0F";
    for (let y = 8; y < 64; y += 16) {
      for (let x = 8; x < 64; x += 16) {
        ctx.beginPath();
        ctx.arc(x + ((y / 16) % 2) * 6, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, { anisotropy });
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

function addCornerFloodlights(
  three: typeof THREE, group: THREE.Group, mats: DistrictMaterials,
  floodLensMat: THREE.MeshStandardMaterial, halfX: number, halfZ: number,
): void {
  const poleGeo = new three.CylinderGeometry(0.05, 0.085, 4.3, 8);
  const baseGeo = new three.CylinderGeometry(0.14, 0.17, 0.24, 8);
  const headGeo = softBox(three, 0.44, 0.14, 0.24, 0.02);
  const lensGeo = new three.PlaneGeometry(0.36, 0.16);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const fx = sx * halfX, fz = sz * halfZ;
      const base = new three.Mesh(baseGeo, mats.concreteMat); base.position.set(fx, 0.12, fz);
      const pole = new three.Mesh(poleGeo, mats.darkIronMat); pole.position.set(fx, 2.25, fz); pole.castShadow = true;
      const head = new three.Mesh(headGeo, mats.steelMat); head.position.set(fx, 4.36, fz); head.lookAt(0, 0.8, 0);
      const lens = new three.Mesh(lensGeo, floodLensMat); lens.position.set(fx * 0.965, 4.28, fz * 0.965); lens.lookAt(0, 0.5, 0);
      group.add(base, pole, head, lens);
    }
  }
}

function addSignboardAndBench(
  three: typeof THREE, group: THREE.Group, mats: DistrictMaterials,
  sign: { x: number; z: number; title: string; sub: string; bg: string; accent: string },
  bench: { x: number; z: number; seatMat: THREE.Material; frameMat: THREE.Material },
  anisotropy: number,
): void {
  const postL = new three.Mesh(new three.CylinderGeometry(0.035, 0.04, 1.55, 7), mats.darkIronMat);
  postL.position.set(sign.x - 0.56, 0.775, sign.z);
  const postR = postL.clone(); postR.position.set(sign.x + 0.56, 0.775, sign.z);
  const housing = new three.Mesh(softBox(three, 1.48, 0.58, 0.08, 0.018), mats.darkIronMat);
  housing.position.set(sign.x, 1.48, sign.z); housing.castShadow = true;
  const signMat = new three.MeshLambertMaterial({
    map: createMiniSignTexture(three, sign.title, sign.sub, sign.bg, sign.accent, anisotropy),
  });
  const front = new three.Mesh(new three.PlaneGeometry(1.4, 0.5), signMat);
  front.position.set(sign.x, 1.48, sign.z + 0.044);
  const back = new three.Mesh(new three.PlaneGeometry(1.4, 0.5), signMat);
  back.position.set(sign.x, 1.48, sign.z - 0.044); back.rotation.y = Math.PI;
  const seat = new three.Mesh(softBox(three, 0.52, 0.08, 2.25, 0.015), bench.seatMat);
  seat.position.set(bench.x, 0.44, bench.z); seat.castShadow = true;
  const legGeo = new three.BoxGeometry(0.46, 0.42, 0.08);
  const legA = new three.Mesh(legGeo, bench.frameMat); legA.position.set(bench.x, 0.21, bench.z - 0.85);
  const legB = new three.Mesh(legGeo, bench.frameMat); legB.position.set(bench.x, 0.21, bench.z + 0.85);
  group.add(postL, postR, housing, front, back, seat, legA, legB);
}

const LW = 0.055;
const BADMINTON_LINES: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, -6.7, 6.1, LW], [0, 6.7, 6.1, LW], [0, -5.94, 6.1, LW], [0, 5.94, 6.1, LW],
  [0, -1.98, 6.1, LW], [0, 1.98, 6.1, LW], [-3.05, 0, LW, 13.4], [3.05, 0, LW, 13.4],
  [-2.59, 0, LW, 13.4], [2.59, 0, LW, 13.4], [0, -4.34, LW, 4.72], [0, 4.34, LW, 4.72],
];
const PICKLEBALL_LINES: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, -6.2, 6.1, LW], [0, 6.2, 6.1, LW], [0, -2.13, 6.1, LW], [0, 2.13, 6.1, LW],
  [-3.05, 0, LW, 12.4], [3.05, 0, LW, 12.4], [0, -4.165, LW, 4.07], [0, 4.165, LW, 4.07],
];

export function buildOutdoorSportsCourts(
  three: typeof THREE, parent: THREE.Object3D, mats: DistrictMaterials,
  proxyKit: HitProxyKit, anisotropy: number,
): SportsCourtsHandles {
  const interactables: THREE.Object3D[] = [];
  const floodLensMat = new three.MeshStandardMaterial({
    color: "#FFFDF5", emissive: "#FEF3C7", emissiveIntensity: 0.25, roughness: 0.22,
  });
  const lineMat = new three.MeshLambertMaterial({
    color: "#F8FAFC", polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  const netMat = new three.MeshLambertMaterial({
    map: createCourtNetTexture(three, anisotropy), transparent: true, opacity: 0.88, side: three.DoubleSide,
  });

  // 1. NW Meadow — OJT Badminton Court (10.0m x 15.2m)
  const bCx = to3dX(BADMINTON_COURT_POS.x), bCz = to3dZ(BADMINTON_COURT_POS.y);
  const badmintonGroup = new three.Group();
  badmintonGroup.position.set(bCx, 0, bCz);
  addCourtPlane(three, badmintonGroup, 10.0, 15.2, 0.028, "#14532D", -1);
  addCourtPlane(three, badmintonGroup, 6.1, 13.4, 0.033, "#059669", -2);
  addLineStrips(three, badmintonGroup, lineMat, BADMINTON_LINES);

  const bPostGeo = new three.CylinderGeometry(0.032, 0.038, 1.55, 8);
  const bPostL = new three.Mesh(bPostGeo, mats.darkIronMat); bPostL.position.set(-3.2, 0.775, 0); bPostL.castShadow = true;
  const bPostR = bPostL.clone(); bPostR.position.set(3.2, 0.775, 0);
  const bNet = new three.Mesh(new three.PlaneGeometry(6.36, 0.76), netMat); bNet.position.set(0, 1.16, 0);
  const standBase = new three.Mesh(new three.CylinderGeometry(0.28, 0.32, 0.14, 10), mats.darkIronMat); standBase.position.set(-4.35, 0.07, -2.3);
  const standPost = new three.Mesh(new three.CylinderGeometry(0.04, 0.04, 0.75, 8), mats.steelMat); standPost.position.set(-4.35, 0.44, -2.3);
  const tubeTray = new three.Mesh(new three.CylinderGeometry(0.24, 0.24, 0.05, 10), mats.steelMat); tubeTray.position.set(-4.35, 0.82, -2.3);
  badmintonGroup.add(bPostL, bPostR, bNet, standBase, standPost, tubeTray);
  for (let i = 0; i < 3; i += 1) {
    const ang = (i / 3) * Math.PI * 2;
    const tube = new three.Mesh(new three.CylinderGeometry(0.042, 0.042, 0.38, 8), mats.whiteMat);
    tube.position.set(-4.35 + Math.cos(ang) * 0.11, 1.02, -2.3 + Math.sin(ang) * 0.11);
    badmintonGroup.add(tube);
  }
  addCornerFloodlights(three, badmintonGroup, mats, floodLensMat, 4.75, 7.35);
  addSignboardAndBench(
    three, badmintonGroup, mats,
    { x: 4.25, z: 6.9, title: "OJT BADMINTON COURT", sub: "SINGLES · SMASH & DROP", bg: "#065F46", accent: "#34D399" },
    { x: -4.35, z: 0.4, seatMat: mats.woodMat, frameMat: mats.darkIronMat },
    anisotropy,
  );
  parent.add(badmintonGroup);
  const badmintonProxy = proxyKit.create("interactKind", "zone", "interactId", "badminton-court", 9.2, 2.2, 14.4, bCx, 1.1, bCz);
  parent.add(badmintonProxy);
  interactables.push(badmintonProxy);

  // 2. SE Meadow — OJT Pickleball Court (9.6m x 13.6m)
  const pCx = to3dX(PICKLEBALL_COURT_POS.x), pCz = to3dZ(PICKLEBALL_COURT_POS.y);
  const pickleballGroup = new three.Group();
  pickleballGroup.position.set(pCx, 0, pCz);
  addCourtPlane(three, pickleballGroup, 9.6, 13.6, 0.028, "#1D4ED8", -1);
  addCourtPlane(three, pickleballGroup, 6.1, 12.4, 0.032, "#0D9488", -2);
  addCourtPlane(three, pickleballGroup, 6.1, 4.26, 0.035, "#FB7185", -3);
  addLineStrips(three, pickleballGroup, lineMat, PICKLEBALL_LINES);

  const pPostGeo = new three.CylinderGeometry(0.034, 0.04, 0.92, 8);
  const pPostL = new three.Mesh(pPostGeo, mats.darkIronMat); pPostL.position.set(-3.25, 0.46, 0); pPostL.castShadow = true;
  const pPostR = pPostL.clone(); pPostR.position.set(3.25, 0.46, 0);
  const pNet = new three.Mesh(new three.PlaneGeometry(6.46, 0.74), netMat); pNet.position.set(0, 0.54, 0);
  const strap = new three.Mesh(new three.BoxGeometry(0.05, 0.88, 0.03), mats.whiteMat); strap.position.set(0, 0.45, 0);
  const pinkMat = new three.MeshLambertMaterial({ color: "#F472B6" });
  const tealMat = new three.MeshLambertMaterial({ color: "#0F766E" });
  const rack = new three.Mesh(softBox(three, 0.32, 0.88, 0.85, 0.02), tealMat); rack.position.set(4.15, 0.44, -2.1);
  pickleballGroup.add(pPostL, pPostR, pNet, strap, rack);
  (["#FB7185", "#2DD4BF", "#FACC15", "#60A5FA"] as const).forEach((hex, idx) => {
    const pad = new three.Mesh(new three.BoxGeometry(0.04, 0.34, 0.16), new three.MeshLambertMaterial({ color: hex }));
    pad.position.set(4.02, 0.96, -2.37 + idx * 0.18);
    pickleballGroup.add(pad);
  });
  addCornerFloodlights(three, pickleballGroup, mats, floodLensMat, 4.55, 6.55);
  addSignboardAndBench(
    three, pickleballGroup, mats,
    { x: -4.05, z: 6.1, title: "OJT PICKLEBALL CLUB", sub: "STAY OUT OF THE KITCHEN!", bg: "#1E3A8A", accent: "#FB7185" },
    { x: 4.15, z: 0.4, seatMat: pinkMat, frameMat: tealMat },
    anisotropy,
  );
  parent.add(pickleballGroup);
  const pickleballProxy = proxyKit.create("interactKind", "zone", "interactId", "pickleball-court", 8.8, 2.0, 12.8, pCx, 1.0, pCz);
  parent.add(pickleballProxy);
  interactables.push(pickleballProxy);

  const optOpts = { liveMaterials: new Set<THREE.Material>([floodLensMat]), keepRootDynamic: true, disposeReplaced: false };
  optimizeStaticSubtree(three, badmintonGroup, optOpts);
  optimizeStaticSubtree(three, pickleballGroup, optOpts);

  // 3. Live 3D Match Visuals (hidden by default -> 0 idle draw calls)
  const matchLiveRoot = new three.Group();
  matchLiveRoot.visible = false;

  const shuttleGroup = new three.Group();
  const cork = new three.Mesh(new three.SphereGeometry(0.064, 10, 8), new three.MeshLambertMaterial({ color: "#FEF3C7" }));
  const skirt = new three.Mesh(new three.CylinderGeometry(0.135, 0.048, 0.19, 10, 1, true), new three.MeshLambertMaterial({ color: "#FFFFFF", side: three.DoubleSide }));
  skirt.position.y = 0.105;
  const band = new three.Mesh(new three.CylinderGeometry(0.058, 0.055, 0.028, 10), new three.MeshLambertMaterial({ color: "#EF4444" }));
  band.position.y = 0.024;
  shuttleGroup.add(cork, skirt, band);

  const pickleMesh = new three.Mesh(
    new three.SphereGeometry(0.095, 12, 10),
    new three.MeshLambertMaterial({ map: createPickleballTexture(three, anisotropy) }),
  );
  const ballShadow = new three.Mesh(
    new three.CircleGeometry(0.18, 12),
    new three.MeshBasicMaterial({ color: "#0F172A", transparent: true, opacity: 0.36, depthWrite: false }),
  );
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.y = 0.048;

  const landingRing = new three.Mesh(
    new three.RingGeometry(0.28, 0.42, 20),
    new three.MeshBasicMaterial({ color: "#FACC15", side: three.DoubleSide, transparent: true, opacity: 0.88 }),
  );
  landingRing.rotation.x = -Math.PI / 2;

  // Stylized Chibi OJT Rival Opponent (matches ACNH villager proportions, batched static body + swinging arm!)
  const makeRacquetEquipment = (accentHex: string) => {
    const rackRoot = new three.Group();
    const badm = new three.Group();
    const bGrip = new three.Mesh(new three.CylinderGeometry(0.017, 0.019, 0.15, 7), mats.darkIronMat);
    bGrip.position.y = 0.075;
    const bShaft = new three.Mesh(new three.CylinderGeometry(0.01, 0.012, 0.3, 6), mats.steelMat);
    bShaft.position.y = 0.28;
    const bRim = new three.Mesh(new three.TorusGeometry(0.135, 0.016, 6, 14), new three.MeshLambertMaterial({ color: accentHex }));
    bRim.scale.set(0.84, 1.15, 1);
    bRim.position.y = 0.56;
    const bString = new three.Mesh(
      new three.CircleGeometry(0.125, 12),
      new three.MeshBasicMaterial({ color: "#F8FAFC", transparent: true, opacity: 0.42, side: three.DoubleSide }),
    );
    bString.scale.set(0.84, 1.15, 1);
    bString.position.y = 0.56;
    badm.add(bGrip, bShaft, bRim, bString);

    const pick = new three.Group();
    const pGrip = new three.Mesh(new three.CylinderGeometry(0.02, 0.022, 0.16, 7), mats.darkIronMat);
    pGrip.position.y = 0.08;
    const pFace = new three.Mesh(softBox(three, 0.22, 0.31, 0.024, 0.03), new three.MeshLambertMaterial({ color: accentHex }));
    pFace.position.y = 0.31;
    const pEdge = new three.Mesh(new three.BoxGeometry(0.23, 0.035, 0.028), mats.whiteMat);
    pEdge.position.y = 0.31;
    pick.add(pGrip, pFace, pEdge);

    rackRoot.add(badm, pick);
    return { rackRoot, badm, pick };
  };

  const oppGroup = new three.Group();
  const oppStatic = new three.Group();
  const oppJerseyMat = new three.MeshLambertMaterial({ color: "#E11D48" });
  const oppShortsMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const oppSkinMat = new three.MeshLambertMaterial({ color: "#F2C6A0" });
  const oppHairMat = new three.MeshLambertMaterial({ color: "#27272A" });
  const oppEyeMat = new three.MeshLambertMaterial({ color: "#111827" });
  for (const sx of [-0.115, 0.115]) {
    const leg = new three.Mesh(new three.CylinderGeometry(0.075, 0.068, 0.28, 8), oppShortsMat);
    leg.position.set(sx, 0.16, 0);
    const shoe = new three.Mesh(softBox(three, 0.13, 0.075, 0.18, 0.02), mats.whiteMat);
    shoe.position.set(sx, 0.04, 0.03);
    oppStatic.add(leg, shoe);
  }
  const oppTorso = new three.Mesh(new three.CylinderGeometry(0.21, 0.26, 0.5, 12), oppJerseyMat);
  oppTorso.position.y = 0.54;
  const oppCollar = new three.Mesh(new three.TorusGeometry(0.18, 0.026, 6, 12), mats.whiteMat);
  oppCollar.rotation.x = Math.PI / 2;
  oppCollar.position.y = 0.79;
  const oppLeftArm = new three.Mesh(new three.CapsuleGeometry(0.055, 0.2, 5, 7), oppJerseyMat);
  oppLeftArm.position.set(-0.27, 0.62, 0.03);
  oppLeftArm.rotation.z = -0.22;
  const oppHead = new three.Mesh(new three.SphereGeometry(0.32, 14, 12), oppSkinMat);
  oppHead.position.y = 1.13;
  const oppHair = new three.Mesh(new three.SphereGeometry(0.335, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), oppHairMat);
  oppHair.position.set(0, 1.15, -0.02);
  const oppBand = new three.Mesh(new three.TorusGeometry(0.322, 0.024, 6, 16), mats.whiteMat);
  oppBand.rotation.x = Math.PI / 2;
  oppBand.position.set(0, 1.24, 0.01);
  for (const ex of [-0.1, 0.1]) {
    const eye = new three.Mesh(new three.SphereGeometry(0.035, 7, 6), oppEyeMat);
    eye.position.set(ex, 1.14, 0.295);
    oppStatic.add(eye);
  }
  oppStatic.add(oppTorso, oppCollar, oppLeftArm, oppHead, oppHair, oppBand);
  optimizeStaticSubtree(three, oppStatic, { keepRootDynamic: true, disposeReplaced: true });
  oppGroup.add(oppStatic);

  const oppRacketPivot = new three.Group();
  oppRacketPivot.position.set(0.29, 0.72, 0.08);
  const oppArmMesh = new three.Mesh(new three.CapsuleGeometry(0.055, 0.2, 5, 7), oppJerseyMat);
  oppArmMesh.position.set(0.02, -0.1, 0.06);
  oppArmMesh.rotation.x = -0.55;
  const oppEq = makeRacquetEquipment("#F43F5E");
  oppEq.rackRoot.position.set(0.04, -0.04, 0.18);
  oppEq.rackRoot.rotation.x = 0.52;
  oppRacketPivot.add(oppArmMesh, oppEq.rackRoot);
  oppGroup.add(oppRacketPivot);

  // Live Player Hand Racquet/Paddle rig (tracks player's screen-right forehand side during match, 0 idle draws!)
  const playerRacketGroup = new three.Group();
  const playerEq = makeRacquetEquipment("#38BDF8");
  playerEq.rackRoot.position.set(-0.36, 0.72, 0.24);
  playerEq.rackRoot.rotation.x = 0.58;
  playerRacketGroup.add(playerEq.rackRoot);

  const playerRing = new three.Mesh(
    new three.RingGeometry(0.38, 0.48, 20),
    new three.MeshBasicMaterial({ color: "#38BDF8", side: three.DoubleSide, transparent: true, opacity: 0.78 }),
  );
  playerRing.rotation.x = -Math.PI / 2;
  matchLiveRoot.add(shuttleGroup, pickleMesh, ballShadow, landingRing, oppGroup, playerRacketGroup, playerRing);
  parent.add(matchLiveRoot);

  const upVec = new three.Vector3(0, 1, 0);
  const velDir = new three.Vector3();
  let activeSport: "badminton" | "pickleball" | null = null;
  const LOD_RADIUS_SQ = 135 * 135;

  return {
    interactables,
    applySky(sky: SkyPalette) {
      floodLensMat.emissiveIntensity = sky.isNight ? 2.4 : sky.phase === "uwian" ? 1.3 : 0.22;
    },
    updateDistanceLod(camX: number, camZ: number, quality: WorldGraphicsQuality) {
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
      if (!matchLiveRoot.visible) matchLiveRoot.visible = true;
      const isBadminton = frame.sport === "badminton";
      const isGuest = frame.perspective === "opponent";
      shuttleGroup.visible = isBadminton;
      pickleMesh.visible = !isBadminton;
      oppEq.badm.visible = isBadminton;
      oppEq.pick.visible = !isBadminton;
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
      }
      ballShadow.position.set(frame.ballX, 0.048, frame.ballZ);
      const sScale = Math.max(0.45, 1.1 - frame.ballY * 0.16);
      ballShadow.scale.setScalar(sScale);

      const selfX = isGuest ? frame.opponentX : frame.playerX;
      const selfZ = isGuest ? frame.opponentZ : frame.playerZ;
      const selfSwing = isGuest ? frame.opponentSwing : frame.playerSwing;
      const rivalX = isGuest ? frame.playerX : frame.opponentX;
      const rivalZ = isGuest ? frame.playerZ : frame.opponentZ;
      const rivalSwing = isGuest ? frame.playerSwing : frame.opponentSwing;

      landingRing.position.set(frame.targetX, 0.055, frame.targetZ);
      playerRing.position.set(selfX, 0.055, selfZ);
      playerRacketGroup.position.set(selfX, 0, selfZ);
      playerRacketGroup.rotation.y = isGuest ? 0 : Math.PI;
      playerEq.rackRoot.rotation.x = selfSwing > 0 ? 0.58 - Math.sin(selfSwing * Math.PI) * 1.45 : 0.58;

      oppGroup.position.set(rivalX, 0, rivalZ);
      oppGroup.rotation.y = isGuest ? Math.PI : 0;
      oppRacketPivot.rotation.x = rivalSwing > 0 ? -Math.sin(rivalSwing * Math.PI) * 1.35 : -0.12;
    },
  };
}
