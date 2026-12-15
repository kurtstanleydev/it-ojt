import type * as THREE from "three";
import { ROAD_LANES } from "@/lib/world/layout";
import {
  createPhStreetSignTexture,
  type PhWallSignKind,
} from "@/lib/world/outdoors/ph-street-textures";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { makeFrontSignBox } from "@/lib/world/three-utils";

export interface PhStreetSignSpec {
  readonly kind: PhWallSignKind;
  readonly x: number;
  readonly y: number;
  readonly rotY: number;
}

/** Authentic Philippine barangay & street sign coordinates (shared 1:1 with colliders). */
export const PH_STREET_SIGN_SPECS: readonly PhStreetSignSpec[] = [
  { kind: "bawal-umihi", x: 2710, y: 886, rotY: 0 },
  { kind: "bawal-umihi", x: -130, y: 2348, rotY: 0 },
  { kind: "bawal-basura", x: 1006, y: 2672, rotY: Math.PI },
  { kind: "bawal-basura", x: 2194, y: 2672, rotY: Math.PI },
  { kind: "tow-away", x: 505, y: 886, rotY: 0 },
  { kind: "tow-away", x: 2695, y: 2348, rotY: 0 },
  { kind: "vulcanizing", x: 665, y: 650, rotY: 0 },
  { kind: "humps-ahead", x: 648, y: 1440, rotY: Math.PI / 2 },
  { kind: "humps-ahead", x: 2552, y: 2060, rotY: -Math.PI / 2 },
];

/**
 * Builds Manila-style urban sidewalk & road details:
 * - Alternating Yellow & Black painted "No Parking" MMDA sidewalk curb blocks (2 InstancedMeshes)
 * - Cast-iron concrete storm-drain grates along boulevard gutters (`balancedGroup`)
 * - Raised asphalt speed humps ("HUMPS") with yellow chevron stripes (2 InstancedMeshes)
 * - 9 authentic Philippine street & barangay notices on galvanized poles
 */
export function buildPhUrbanRoadProps(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  dummy: THREE.Object3D,
  anisotropy: number,
): void {
  // 1. Alternating Yellow & Black Painted Concrete Curbs along North & South City Boulevards
  const curbYellowMat = new three.MeshLambertMaterial({ color: "#FACC15" });
  const curbBlackMat = new three.MeshLambertMaterial({ color: "#18181B" });
  const yellowCurbs: Array<{ x: number; z: number; len: number }> = [];
  const blackCurbs: Array<{ x: number; z: number; len: number }> = [];

  const addPaintedCurbRun = (xStart: number, xEnd: number, yWorld: number) => {
    const segPx = 56; // 1.4m alternating yellow/black paint bands
    let toggle = true;
    for (let x = xStart; x < xEnd - 12; x += segPx) {
      const x2 = Math.min(xEnd, x + segPx);
      const entry = {
        x: to3dX((x + x2) * 0.5),
        z: to3dZ(yWorld),
        len: (x2 - x) * 0.025,
      };
      if (toggle) yellowCurbs.push(entry);
      else blackCurbs.push(entry);
      toggle = !toggle;
    }
  };

  // North Blvd north curb (clear of Gym, Studio & Seven Evelyn drives)
  addPaintedCurbRun(-450, -78, 918);
  addPaintedCurbRun(118, 1482, 918);
  addPaintedCurbRun(1718, 3162, 918);
  addPaintedCurbRun(3358, 3650, 918);
  // North Blvd south curb (mid-blocks)
  addPaintedCurbRun(-190, 670, 1182);
  addPaintedCurbRun(910, 1372, 1182);
  addPaintedCurbRun(1828, 2290, 1182);
  addPaintedCurbRun(2530, 3390, 1182);
  // South Blvd north & south curbs
  addPaintedCurbRun(910, 1512, 2378);
  addPaintedCurbRun(1688, 2290, 2378);
  addPaintedCurbRun(-450, 1462, 2642);
  addPaintedCurbRun(1738, 3650, 2642);

  const curbGeo = new three.BoxGeometry(1, 0.018, 0.29);
  const yCurbInst = new three.InstancedMesh(curbGeo, curbYellowMat, yellowCurbs.length);
  const bCurbInst = new three.InstancedMesh(curbGeo, curbBlackMat, blackCurbs.length);
  yCurbInst.frustumCulled = false;
  bCurbInst.frustumCulled = false;
  yellowCurbs.forEach((c, i) => {
    dummy.position.set(c.x, 0.068, c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(c.len, 1, 1);
    dummy.updateMatrix();
    yCurbInst.setMatrixAt(i, dummy.matrix);
  });
  blackCurbs.forEach((c, i) => {
    dummy.position.set(c.x, 0.068, c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(c.len, 1, 1);
    dummy.updateMatrix();
    bCurbInst.setMatrixAt(i, dummy.matrix);
  });
  yCurbInst.instanceMatrix.needsUpdate = true;
  bCurbInst.instanceMatrix.needsUpdate = true;
  parent.add(yCurbInst, bCurbInst);

  // 2. Boulevard Storm-Drain Grates flush in concrete gutters (Balanced/High only)
  const grateCoords: Array<[number, number]> = [];
  for (const gx of [-80, 420, 1100, 2100, 2780, 3280]) {
    grateCoords.push([gx, 932], [gx, 1168], [gx, 2392], [gx, 2628]);
  }
  const grateMat = new three.MeshLambertMaterial({ color: "#334155" });
  const grateInst = new three.InstancedMesh(
    new three.BoxGeometry(0.76, 0.025, 0.42),
    grateMat,
    grateCoords.length,
  );
  grateInst.frustumCulled = false;
  grateCoords.forEach(([gx, gy], i) => {
    dummy.position.set(to3dX(gx), 0.03, to3dZ(gy));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    grateInst.setMatrixAt(i, dummy.matrix);
  });
  grateInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(grateInst);

  // 3. Raised Asphalt Speed Humps ("HUMPS") w/ Yellow Warning Stripes (2 draw calls!)
  const humps: ReadonlyArray<{ x: number; y: number; w: number; d: number; horiz: boolean }> = [
    { x: ROAD_LANES.westInnerCenter, y: 1480, w: 5.3, d: 0.72, horiz: true },
    { x: ROAD_LANES.westInnerCenter, y: 2080, w: 5.3, d: 0.72, horiz: true },
    { x: ROAD_LANES.eastInnerCenter, y: 1480, w: 5.3, d: 0.72, horiz: true },
    { x: ROAD_LANES.eastInnerCenter, y: 2080, w: 5.3, d: 0.72, horiz: true },
    { x: 1340, y: ROAD_LANES.northRingCenter, w: 0.72, d: 6.3, horiz: false },
    { x: 1860, y: ROAD_LANES.northRingCenter, w: 0.72, d: 6.3, horiz: false },
  ];
  const humpBodyMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const humpInst = new three.InstancedMesh(
    new three.BoxGeometry(1, 0.08, 1),
    humpBodyMat,
    humps.length,
  );
  humpInst.frustumCulled = false;
  humpInst.receiveShadow = true;
  const stripePositions: Array<{ x: number; z: number; w: number; d: number }> = [];
  humps.forEach((h, i) => {
    const hx = to3dX(h.x);
    const hz = to3dZ(h.y);
    dummy.position.set(hx, 0.04, hz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(h.w, 1, h.d);
    dummy.updateMatrix();
    humpInst.setMatrixAt(i, dummy.matrix);
    const count = h.horiz ? 6 : 7;
    for (let s = 0; s < count; s += 1) {
      const frac = -0.4 + (0.8 * s) / (count - 1);
      if (h.horiz) {
        stripePositions.push({ x: hx + frac * h.w, z: hz, w: 0.34, d: h.d * 0.96 });
      } else {
        stripePositions.push({ x: hx, z: hz + frac * h.d, w: h.w * 0.96, d: 0.34 });
      }
    }
  });
  humpInst.instanceMatrix.needsUpdate = true;
  const humpStripeInst = new three.InstancedMesh(
    new three.BoxGeometry(1, 0.015, 1),
    curbYellowMat,
    stripePositions.length,
  );
  humpStripeInst.frustumCulled = false;
  stripePositions.forEach((sp, i) => {
    dummy.position.set(sp.x, 0.084, sp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(sp.w, 1, sp.d);
    dummy.updateMatrix();
    humpStripeInst.setMatrixAt(i, dummy.matrix);
  });
  humpStripeInst.instanceMatrix.needsUpdate = true;
  parent.add(humpInst, humpStripeInst);

  // 4. Authentic Philippine Street & Barangay Notices ("BAWAL UMIHI", "TOW-AWAY", "VULCANIZING", "HUMPS AHEAD")
  const poleMat = new three.MeshStandardMaterial({ color: "#94A3B8", roughness: 0.4, metalness: 0.6 });
  const signBackMat = new three.MeshLambertMaterial({ color: "#475569" });
  const texCache = new Map<PhWallSignKind, THREE.CanvasTexture>();
  const getTex = (kind: PhWallSignKind) => {
    let t = texCache.get(kind);
    if (!t) {
      t = createPhStreetSignTexture(three, kind, anisotropy);
      texCache.set(kind, t);
    }
    return t;
  };

  const poleInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.036, 0.044, 2.05, 7),
    poleMat,
    PH_STREET_SIGN_SPECS.length,
  );
  poleInst.castShadow = true;
  poleInst.frustumCulled = false;

  PH_STREET_SIGN_SPECS.forEach((spec, idx) => {
    const sx = to3dX(spec.x);
    const sz = to3dZ(spec.y);
    dummy.position.set(sx, 1.025, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);

    const board = makeFrontSignBox(three, 0.88, 0.6, 0.05, getTex(spec.kind), signBackMat, 0.14);
    board.position.set(sx, 1.84, sz);
    board.rotation.y = spec.rotY;
    board.castShadow = true;
    parent.add(board);
  });
  poleInst.instanceMatrix.needsUpdate = true;
  parent.add(poleInst);
}
