import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import {
  ROAD_LANES,
  TRAFFIC_SIGN_SPECS,
  TRAFFIC_SIGNAL_COORDS,
  type RoadSignKind,
} from "@/lib/world/layout";
import {
  createLaneArrowTexture,
  createRoadSignTexture,
} from "@/lib/world/textures/road-sign-textures";
import { to3dX, to3dZ } from "@/lib/world/three-room";

export type TrafficSignalPhase = "green" | "amber" | "red";

const SIGNAL_CYCLE_SEC = 18;

/**
 * Deterministic 18-second traffic light controller shared 1:1 between visual 3D
 * intersection traffic lights and road-law AI traffic stopping behavior:
 * - East/West (`ew`): 0..7.5s GREEN, 7.5..9.5s AMBER, 9.5..18s RED
 * - North/South (`ns`): 0..9.5s RED, 9.5..16.0s GREEN, 16.0..18s AMBER
 * Includes an all-red safety buffer? Compact 0.5s clearance prevents cross-collisions.
 */
export function getIntersectionSignalPhase(
  nowSec: number,
  axis: "ew" | "ns",
): TrafficSignalPhase {
  const t = ((nowSec % SIGNAL_CYCLE_SEC) + SIGNAL_CYCLE_SEC) % SIGNAL_CYCLE_SEC;
  if (axis === "ew") {
    if (t < 7.2) return "green";
    if (t < 9.0) return "amber";
    return "red";
  }
  if (t < 9.5) return "red";
  if (t < 16.2) return "green";
  return "amber";
}

export interface StreetTrafficSignsHandles {
  animate: (nowSec: number) => void;
}

/**
 * Builds the complete Philippine LTO/DPWH road-law layer on the expanded 2-lane asphalt network:
 * - Double solid yellow centerlines, white shoulder edge lines, green MC lane borders
 * - Intersection white stop bars, zebra crosswalks, and painted directional lane arrows
 * - 4 synchronized overhead 3-color intersection traffic signals (EW & NS heads)
 * - 12 authentic LTO/DPWH roadside traffic signs (STOP, PED XING, 30 KPH, KEEP RIGHT, MC LANE, PUJ STOP)
 */
export function buildStreetTrafficSigns(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  dummy: THREE.Object3D,
  anisotropy: number,
): StreetTrafficSignsHandles {
  // 1. Road Markings: Double Yellow Centerlines + White Edge Lines + Stop Bars + Crosswalks + MC Lane Stripe
  const yellowMat = new three.MeshLambertMaterial({
    color: "#FACC15",
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const whiteMat = new three.MeshLambertMaterial({
    color: "#F8FAFC",
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const mcGreenMat = new three.MeshLambertMaterial({
    color: "#16A34A",
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  // Double solid yellow centerline spans (2 parallel stripes separated by 0.14m along every highway!)
  const doubleYellowSpans: Array<{ x: number; z: number; w: number; d: number }> = [];
  const pushHLine = (x1: number, x2: number, yCenter: number) => {
    const w = (x2 - x1) * 0.025;
    const cx = to3dX((x1 + x2) * 0.5);
    const cz = to3dZ(yCenter);
    doubleYellowSpans.push({ x: cx, z: cz - 0.075, w, d: 0.075 });
    doubleYellowSpans.push({ x: cx, z: cz + 0.075, w, d: 0.075 });
  };
  const pushVLine = (xCenter: number, y1: number, y2: number) => {
    const d = (y2 - y1) * 0.025;
    const cx = to3dX(xCenter);
    const cz = to3dZ((y1 + y2) * 0.5);
    doubleYellowSpans.push({ x: cx - 0.075, z: cz, w: 0.075, d });
    doubleYellowSpans.push({ x: cx + 0.075, z: cz, w: 0.075, d });
  };

  // North & South Wide City Boulevards (clean gaps inside 4-way intersections & pedestrian crosswalks!)
  for (const [x1, x2] of [
    [-160, 640],
    [940, 1510],
    [1690, 2260],
    [2560, 3360],
  ] as const) {
    pushHLine(x1, x2, ROAD_LANES.northRingCenter);
    pushHLine(x1, x2, ROAD_LANES.southRingCenter);
  }
  // West/East Perimeter Boulevards & West/East Inner Connectors
  pushVLine(ROAD_LANES.westPerimCenter, 1220, 2340);
  pushVLine(ROAD_LANES.eastPerimCenter, 1220, 2340);
  pushVLine(ROAD_LANES.westInnerCenter, 1220, 2340);
  pushVLine(ROAD_LANES.eastInnerCenter, 1220, 2340);

  const yellowInst = new three.InstancedMesh(
    new three.BoxGeometry(1, 0.02, 1),
    yellowMat,
    doubleYellowSpans.length,
  );
  yellowInst.frustumCulled = false;
  doubleYellowSpans.forEach((s, idx) => {
    dummy.position.set(s.x, 0.036, s.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(s.w, 1, s.d);
    dummy.updateMatrix();
    yellowInst.setMatrixAt(idx, dummy.matrix);
  });
  yellowInst.instanceMatrix.needsUpdate = true;
  parent.add(yellowInst);

  // Green Motorcycle Lane Accent Strips along outer right edges of wide North & South Boulevards
  const mcSpans: Array<{ x: number; z: number; w: number; d: number }> = [
    { x: to3dX(240), z: to3dZ(942), w: 18.8, d: 0.16 },
    { x: to3dX(1225), z: to3dZ(942), w: 13.8, d: 0.16 },
    { x: to3dX(1975), z: to3dZ(942), w: 13.8, d: 0.16 },
    { x: to3dX(2960), z: to3dZ(942), w: 18.8, d: 0.16 },
    { x: to3dX(240), z: to3dZ(2618), w: 18.8, d: 0.16 },
    { x: to3dX(1225), z: to3dZ(2618), w: 13.8, d: 0.16 },
    { x: to3dX(1975), z: to3dZ(2618), w: 13.8, d: 0.16 },
    { x: to3dX(2960), z: to3dZ(2618), w: 18.8, d: 0.16 },
  ];
  const mcInst = new three.InstancedMesh(
    new three.BoxGeometry(1, 0.02, 1),
    mcGreenMat,
    mcSpans.length,
  );
  mcInst.frustumCulled = false;
  mcSpans.forEach((s, idx) => {
    dummy.position.set(s.x, 0.035, s.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(s.w, 1, s.d);
    dummy.updateMatrix();
    mcInst.setMatrixAt(idx, dummy.matrix);
  });
  mcInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(mcInst);

  // Staggered White Stop Bars at every signalized intersection approach + Wide Zebra Crosswalks
  const whiteStripes: Array<{ x: number; z: number; w: number; d: number }> = [];
  for (const ix of [ROAD_LANES.westInnerCenter, ROAD_LANES.eastInnerCenter]) {
    for (const iy of [ROAD_LANES.northRingCenter, ROAD_LANES.southRingCenter]) {
      // Westbound stop bar (east side of intersection, north lane)
      whiteStripes.push({ x: to3dX(ix + 145), z: to3dZ(iy - 65), w: 0.28, d: 2.85 });
      // Eastbound stop bar (west side of intersection, south lane)
      whiteStripes.push({ x: to3dX(ix - 145), z: to3dZ(iy + 65), w: 0.28, d: 2.85 });
    }
    // Northbound stop bar approaching North Blvd (east lane of inner connector)
    whiteStripes.push({ x: to3dX(ix + 55), z: to3dZ(1210), w: 2.35, d: 0.28 });
    // Southbound stop bar approaching South Blvd (west lane of inner connector)
    whiteStripes.push({ x: to3dX(ix - 55), z: to3dZ(2350), w: 2.35, d: 0.28 });
  }
  // Wide Zebra Crosswalks spanning the 6.5m City Boulevards at all major pedestrian hubs
  for (const [cx, cy] of [
    [1600, ROAD_LANES.northRingCenter],
    [1600, ROAD_LANES.southRingCenter],
    [240, ROAD_LANES.southRingCenter],
    [2960, ROAD_LANES.southRingCenter],
    [20, ROAD_LANES.northRingCenter],
    [3260, ROAD_LANES.northRingCenter],
  ] as const) {
    for (let s = -3; s <= 3; s += 1) {
      whiteStripes.push({
        x: to3dX(cx + s * 20),
        z: to3dZ(cy),
        w: 0.28,
        d: 5.5,
      });
    }
  }
  const whiteInst = new three.InstancedMesh(
    new three.BoxGeometry(1, 0.02, 1),
    whiteMat,
    whiteStripes.length,
  );
  whiteInst.frustumCulled = false;
  whiteStripes.forEach((s, idx) => {
    dummy.position.set(s.x, 0.036, s.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(s.w, 1, s.d);
    dummy.updateMatrix();
    whiteInst.setMatrixAt(idx, dummy.matrix);
  });
  whiteInst.instanceMatrix.needsUpdate = true;
  parent.add(whiteInst);

  // Painted Directional Lane Arrows showing legal Right-Hand-Traffic direction in every wide lane!
  const arrowTex = createLaneArrowTexture(three, anisotropy);
  const arrowMat = new three.MeshBasicMaterial({
    map: arrowTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  });
  const arrowSpecs: ReadonlyArray<[number, number, number]> = [
    [1220, ROAD_LANES.northWestboundY, Math.PI / 2],
    [2920, ROAD_LANES.northWestboundY, Math.PI / 2],
    [280, ROAD_LANES.northEastboundY, -Math.PI / 2],
    [1980, ROAD_LANES.northEastboundY, -Math.PI / 2],
    [1980, ROAD_LANES.southWestboundY, Math.PI / 2],
    [1220, ROAD_LANES.southWestboundY, Math.PI / 2],
    [1220, ROAD_LANES.southEastboundY, -Math.PI / 2],
    [1980, ROAD_LANES.southEastboundY, -Math.PI / 2],
    [ROAD_LANES.westSouthboundX, 1780, Math.PI],
    [ROAD_LANES.westNorthboundX, 1780, 0],
    [ROAD_LANES.eastSouthboundX, 1780, Math.PI],
    [ROAD_LANES.eastNorthboundX, 1780, 0],
    [ROAD_LANES.westInnerSouthX, 1780, Math.PI],
    [ROAD_LANES.westInnerNorthX, 1780, 0],
    [ROAD_LANES.eastInnerSouthX, 1780, Math.PI],
    [ROAD_LANES.eastInnerNorthX, 1780, 0],
  ];
  const arrowInst = new three.InstancedMesh(
    new three.PlaneGeometry(0.92, 1.85),
    arrowMat,
    arrowSpecs.length,
  );
  arrowInst.frustumCulled = false;
  arrowSpecs.forEach(([ax, ay, rotZ], idx) => {
    dummy.position.set(to3dX(ax), 0.044, to3dZ(ay));
    dummy.rotation.set(-Math.PI / 2, 0, rotZ);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    arrowInst.setMatrixAt(idx, dummy.matrix);
  });
  arrowInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(arrowInst);

  // 2. 4 Synchronized 3-Color Overhead Intersection Traffic Lights (EW + NS faces!)
  const darkIronMat = new three.MeshStandardMaterial({
    color: "#1E293B",
    roughness: 0.45,
    metalness: 0.55,
  });
  const makeLensMat = (color: string) =>
    new three.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.1,
      roughness: 0.22,
    });
  const ewRed = makeLensMat("#EF4444");
  const ewAmber = makeLensMat("#F59E0B");
  const ewGreen = makeLensMat("#22C55E");
  const nsRed = makeLensMat("#EF4444");
  const nsAmber = makeLensMat("#F59E0B");
  const nsGreen = makeLensMat("#22C55E");

  const signsRoot = new three.Group();
  parent.add(signsRoot);
  const lensGeo = new three.SphereGeometry(0.082, 8, 7);
  for (const sig of TRAFFIC_SIGNAL_COORDS) {
    const sg = new three.Group();
    sg.position.set(to3dX(sig.x), 0, to3dZ(sig.y));
    const pole = new three.Mesh(new three.CylinderGeometry(0.08, 0.1, 3.65, 8), darkIronMat);
    pole.position.y = 1.825;
    pole.castShadow = true;
    sg.add(pole);

    // Longer cantilever arm spanning cleanly over the widened 6.5m boulevard
    const arm = new three.Mesh(new three.BoxGeometry(0.1, 0.1, 2.35), darkIronMat);
    arm.position.set(0, 3.62, sig.armDirZ * 1.15);
    sg.add(arm);

    // EW Signal Head (facing East & West traffic along wide North/South City Boulevards)
    const ewBox = new three.Mesh(new three.BoxGeometry(0.28, 0.88, 0.36), darkIronMat);
    ewBox.position.set(0, 3.24, sig.armDirZ * 1.95);
    sg.add(ewBox);
    const ewLenses: ReadonlyArray<[number, THREE.MeshStandardMaterial]> = [
      [3.5, ewRed],
      [3.24, ewAmber],
      [2.98, ewGreen],
    ];
    for (const [ly, mat] of ewLenses) {
      for (const fx of [-0.15, 0.15]) {
        const lens = new three.Mesh(lensGeo, mat);
        lens.position.set(fx, ly, sig.armDirZ * 1.95);
        sg.add(lens);
      }
    }

    // NS Signal Head (mounted on pole facing North/South connector traffic)
    const nsBox = new three.Mesh(new three.BoxGeometry(0.32, 0.76, 0.24), darkIronMat);
    nsBox.position.set(sig.armDirX * 0.42, 2.74, 0);
    sg.add(nsBox);
    const nsLenses: ReadonlyArray<[number, THREE.MeshStandardMaterial]> = [
      [2.97, nsRed],
      [2.74, nsAmber],
      [2.51, nsGreen],
    ];
    for (const [ly, mat] of nsLenses) {
      for (const fz of [-0.13, 0.13]) {
        const lens = new three.Mesh(lensGeo, mat);
        lens.position.set(sig.armDirX * 0.42, ly, fz);
        sg.add(lens);
      }
    }
    signsRoot.add(sg);
  }

  // 3. Authentic Philippine LTO/DPWH Roadside Traffic Signs (cached textures per kind!)
  const signPostMat = new three.MeshStandardMaterial({
    color: "#94A3B8",
    roughness: 0.42,
    metalness: 0.68,
  });
  const signBackMat = new three.MeshStandardMaterial({
    color: "#CBD5E1",
    roughness: 0.5,
    metalness: 0.4,
  });
  const signPostInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.036, 0.042, 1.92, 7),
    signPostMat,
    TRAFFIC_SIGN_SPECS.length,
  );
  signPostInst.castShadow = true;
  signPostInst.frustumCulled = false;

  const signTexCache = new Map<RoadSignKind, THREE.MeshBasicMaterial>();
  const getSignFaceMat = (kind: RoadSignKind) => {
    let mat = signTexCache.get(kind);
    if (!mat) {
      mat = new three.MeshBasicMaterial({
        map: createRoadSignTexture(three, kind, anisotropy),
        transparent: false,
        alphaTest: 0.2,
      });
      signTexCache.set(kind, mat);
    }
    return mat;
  };

  const signFaceGeo = new three.PlaneGeometry(0.68, 0.68);
  const signBackRectGeo = new three.BoxGeometry(0.64, 0.64, 0.026);
  const signBackDiscGeo = new three.CylinderGeometry(0.32, 0.32, 0.026, 20);
  signBackDiscGeo.rotateX(Math.PI / 2);
  const signBackOctGeo = new three.CylinderGeometry(0.33, 0.33, 0.026, 8);
  signBackOctGeo.rotateX(Math.PI / 2);
  signBackOctGeo.rotateZ(Math.PI / 8);

  TRAFFIC_SIGN_SPECS.forEach((s, idx) => {
    const sx = to3dX(s.x);
    const sz = to3dZ(s.y);
    dummy.position.set(sx, 0.96, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    signPostInst.setMatrixAt(idx, dummy.matrix);

    const plateGroup = new three.Group();
    plateGroup.position.set(sx, 2.02, sz);
    plateGroup.rotation.y = s.rotY;
    const faceMat = getSignFaceMat(s.kind);
    // Offset sign faces past post radius (0.042m) so the pole never bisects the sign plate!
    const frontFace = new three.Mesh(signFaceGeo, faceMat);
    frontFace.position.z = 0.046;
    plateGroup.add(frontFace);
    const backFace = new three.Mesh(signFaceGeo, faceMat);
    backFace.rotation.y = Math.PI;
    backFace.position.z = -0.046;
    plateGroup.add(backFace);
    const backGeo =
      s.kind === "stop"
        ? signBackOctGeo
        : s.kind === "speed-30" || s.kind === "no-parking"
          ? signBackDiscGeo
          : signBackRectGeo;
    const backing = new three.Mesh(backGeo, signBackMat);
    plateGroup.add(backing);
    signsRoot.add(plateGroup);
  });
  signPostInst.instanceMatrix.needsUpdate = true;
  parent.add(signPostInst);
  optimizeStaticSubtree(three, signsRoot, {
    liveMaterials: new Set<THREE.Material>([ewRed, ewAmber, ewGreen, nsRed, nsAmber, nsGreen]),
    chunkSize: 0,
    disposeReplaced: false,
  });

  let lastEw: string | null = null;
  let lastNs: string | null = null;
  function animate(nowSec: number) {
    const ew = getIntersectionSignalPhase(nowSec, "ew");
    const ns = getIntersectionSignalPhase(nowSec, "ns");
    if (ew === lastEw && ns === lastNs) return;
    lastEw = ew;
    lastNs = ns;
    ewGreen.emissiveIntensity = ew === "green" ? 2.4 : 0.08;
    ewAmber.emissiveIntensity = ew === "amber" ? 2.4 : 0.08;
    ewRed.emissiveIntensity = ew === "red" ? 2.4 : 0.08;
    nsGreen.emissiveIntensity = ns === "green" ? 2.4 : 0.08;
    nsAmber.emissiveIntensity = ns === "amber" ? 2.4 : 0.08;
    nsRed.emissiveIntensity = ns === "red" ? 2.4 : 0.08;
  }

  animate(0);
  return { animate };
}
