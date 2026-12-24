import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import { aabbFromCenter, circleHitbox, type WorldHitbox } from "@/lib/world/hitboxes";
import { softBox } from "@/lib/world/model-geometry";
import { createMiniSignTexture, type DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import {
  addKartCircuitGrandstandAndPitProps,
  buildSculptedGoKartMesh,
  makeBoostPadTexture,
  type BuiltGoKartRig,
} from "@/lib/world/outdoors/karting-models";
import type { RoadWaypoint } from "@/lib/world/outdoors/road-loops";
import type { SkyPalette } from "@/lib/world/sky";
import { from3dX, from3dZ, SCALE_3D, to3dX, to3dZ } from "@/lib/world/studio/room-types";
import { createSoftRadialTexture, makeCanvasTexture } from "@/lib/world/three-textures";
import type { HitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";

export type { BuiltGoKartRig } from "@/lib/world/outdoors/karting-models";
export { buildSculptedGoKartMesh } from "@/lib/world/outdoors/karting-models";

// Full-slot West Meadow Grand Prix Circuit (6.4m wide smooth GP ribbon, zero self-intersection!)
export const KARTING_TRACK_POS = { x: -1245, y: 1780 } as const;
export const KARTING_PIT_POS = { x: -644, y: 1780 } as const;
export const KARTING_TRACK_HALF_WIDTH = 128;

/** 16-point smooth CCW Grand Prix loop (strictly positive inner curb advance on all 96 segments -> 0% glitches!). */
export const KARTING_TRACK_WAYPOINTS: readonly RoadWaypoint[] = [
  { wx: -845, wy: 1780 }, { wx: -845, wy: 1590 }, { wx: -935, wy: 1410 }, { wx: -1125, wy: 1325 },
  { wx: -1345, wy: 1325 }, { wx: -1540, wy: 1390 }, { wx: -1650, wy: 1545 }, { wx: -1655, wy: 1735 },
  { wx: -1650, wy: 1920 }, { wx: -1610, wy: 2095 }, { wx: -1480, wy: 2215 }, { wx: -1290, wy: 2245 },
  { wx: -1095, wy: 2235 }, { wx: -930, wy: 2155 }, { wx: -855, wy: 2010 }, { wx: -845, wy: 1895 },
] as const;

/** Shared 96-point Catmull-Rom spline used 1:1 by BOTH the 3D asphalt ribbon AND `kart-physics.ts`! */
export function buildKartSplineWaypoints(): readonly RoadWaypoint[] {
  const wp = KARTING_TRACK_WAYPOINTS;
  const n = wp.length;
  const out: RoadWaypoint[] = [];
  for (let i = 0; i < n; i += 1) {
    const [p0, p1, p2, p3] = [wp[(i - 1 + n) % n]!, wp[i]!, wp[(i + 1) % n]!, wp[(i + 2) % n]!];
    for (let s = 0; s < 6; s += 1) {
      const t = s / 6;
      const t2 = t * t;
      const t3 = t2 * t;
      const wx = 0.5 * (2 * p1.wx + (-p0.wx + p2.wx) * t + (2 * p0.wx - 5 * p1.wx + 4 * p2.wx - p3.wx) * t2 + (-p0.wx + 3 * p1.wx - 3 * p2.wx + p3.wx) * t3);
      const wy = 0.5 * (2 * p1.wy + (-p0.wy + p2.wy) * t + (2 * p0.wy - 5 * p1.wy + 4 * p2.wy - p3.wy) * t2 + (-p0.wy + 3 * p1.wy - 3 * p2.wy + p3.wy) * t3);
      out.push({ wx, wy });
    }
  }
  return out;
}

export const KARTING_SPLINE_WAYPOINTS: readonly RoadWaypoint[] = buildKartSplineWaypoints();

export interface KartBoostPadSpec {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
}

function buildKartBoostPads(): readonly KartBoostPadSpec[] {
  const pts = KARTING_SPLINE_WAYPOINTS;
  const count = pts.length;
  return [21, 71].map((idx) => {
    const prev = pts[(idx - 1 + count) % count]!;
    const cur = pts[idx % count]!;
    const nxt = pts[(idx + 1) % count]!;
    const dx = to3dX(nxt.wx) - to3dX(prev.wx);
    const dz = to3dZ(nxt.wy) - to3dZ(prev.wy);
    return { x: to3dX(cur.wx), z: to3dZ(cur.wy), yaw: Math.atan2(dx, dz) };
  });
}

export const KARTING_BOOST_PADS: readonly KartBoostPadSpec[] = buildKartBoostPads();

const GANTRY_LEGS: readonly (readonly [number, number])[] = [[-992, 1780], [-698, 1780]];
const PIT_CENTER_WX = -558;
const PIT_POSTS: readonly (readonly [number, number])[] = [[-598, 1645], [-518, 1645], [-598, 1915], [-518, 1915]];
const INFIELD_STAND_POS = { wx: -1205, wy: 1610 } as const;
const FLOODLIGHTS: readonly (readonly [number, number])[] = [[-1790, 1220], [-645, 1220], [-1790, 2340], [-645, 2340]];

function computeOuterTireBarriers(): readonly (readonly [number, number, boolean])[] {
  const pts = KARTING_SPLINE_WAYPOINTS;
  const count = pts.length;
  const out: Array<readonly [number, number, boolean]> = [];
  const barrierOffsetM = KARTING_TRACK_HALF_WIDTH * SCALE_3D + 0.72;
  let lastPlaced = -4;
  for (let i = 0; i < count; i += 1) {
    if (i - lastPlaced < 3) continue;
    const [prev, cur, nxt] = [pts[(i - 1 + count) % count]!, pts[i]!, pts[(i + 1) % count]!];
    const [dx1, dz1] = [to3dX(cur.wx) - to3dX(prev.wx), to3dZ(cur.wy) - to3dZ(prev.wy)];
    const [dx2, dz2] = [to3dX(nxt.wx) - to3dX(cur.wx), to3dZ(nxt.wy) - to3dZ(cur.wy)];
    const cross = dx1 * dz2 - dz1 * dx2;
    const turn = Math.abs(cross) / ((Math.hypot(dx1, dz1) || 1) * (Math.hypot(dx2, dz2) || 1));
    if (turn < 0.045 || cross >= 0) continue;
    const [tx, tz] = [dx1 + dx2, dz1 + dz2];
    const tLen = Math.hypot(tx, tz) || 1;
    const wx = Math.round(from3dX(to3dX(cur.wx) + (-tz / tLen) * barrierOffsetM));
    const wy = Math.round(from3dZ(to3dZ(cur.wy) + (tx / tLen) * barrierOffsetM));
    if (wx > -680 || wx < -1795 || wy < 1210 || wy > 2352) continue;
    out.push([wx, wy, out.length % 2 === 0]);
    lastPlaced = i;
  }
  return out;
}

const TIRE_BARRIERS = computeOuterTireBarriers();

export interface KartingCircuitHandles {
  interactables: THREE.Object3D[];
  applySky: (sky: SkyPalette) => void;
  updateDistanceLod: (camX: number, camZ: number, quality: WorldGraphicsQuality) => void;
  syncKartRaceFrame: (frame: KartRaceLiveFrame | null) => void;
  getPlayerKartRig: () => BuiltGoKartRig;
}

/** 1:1 colliders for outer tire barriers, gantry legs, pit bay, grandstand & floodlights. */
export function buildKartingTrackHitboxes(): WorldHitbox[] {
  const out: WorldHitbox[] = [];
  for (const [wx, wy] of TIRE_BARRIERS) out.push(circleHitbox(wx, wy, 14));
  for (const [gx, gy] of GANTRY_LEGS) out.push(circleHitbox(gx, gy, 11));
  for (const [px, py] of PIT_POSTS) out.push(circleHitbox(px, py, 9));
  for (const [fx, fy] of FLOODLIGHTS) out.push(circleHitbox(fx, fy, 11));
  out.push(aabbFromCenter(PIT_CENTER_WX, 1780, 82, 240));
  out.push(aabbFromCenter(INFIELD_STAND_POS.wx - 24, INFIELD_STAND_POS.wy, 98, 256));
  return out;
}

function makeTrackTex(three: typeof THREE, anisotropy: number) {
  const tex = makeCanvasTexture(three, 256, 256, (ctx) => {
    ctx.fillStyle = "#262B34"; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 360; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.08)";
      ctx.fillRect((i * 73) % 256, (i * 137) % 256, 3, 3);
    }
    ctx.fillStyle = "rgba(15,18,24,0.22)"; ctx.fillRect(66, 0, 30, 256); ctx.fillRect(160, 0, 30, 256);
    ctx.fillStyle = "#F1F5F9"; ctx.fillRect(4, 0, 7, 256); ctx.fillRect(245, 0, 7, 256);
  }, { anisotropy });
  tex.wrapS = three.ClampToEdgeWrapping; tex.wrapT = three.RepeatWrapping;
  return tex;
}

function makeCheckeredTex(three: typeof THREE, anisotropy: number) {
  return makeCanvasTexture(three, 256, 64, (ctx) => {
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 16; c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? "#F8FAFC" : "#0F172A";
        ctx.fillRect(c * 16, r * 16, 16, 16);
      }
    }
  }, { anisotropy });
}

function buildRibbonAndCurbs(three: typeof THREE, anisotropy: number) {
  const ring = KARTING_SPLINE_WAYPOINTS.map((p) => ({ x: to3dX(p.wx), z: to3dZ(p.wy) }));
  const count = ring.length;
  const halfW = KARTING_TRACK_HALF_WIDTH * SCALE_3D;
  const rxA = new Float32Array(count); const rzA = new Float32Array(count);
  const turnA = new Float32Array(count); const arcA = new Float32Array(count + 1);
  for (let i = 0; i < count; i += 1) {
    const [prev, cur, nxt] = [ring[(i - 1 + count) % count]!, ring[i]!, ring[(i + 1) % count]!];
    const [dx1, dz1, dx2, dz2] = [cur.x - prev.x, cur.z - prev.z, nxt.x - cur.x, nxt.z - cur.z];
    const tLen = Math.hypot(dx1 + dx2, dz1 + dz2) || 1;
    rxA[i] = -(dz1 + dz2) / tLen; rzA[i] = (dx1 + dx2) / tLen;
    turnA[i] = Math.abs((dx1 * dz2 - dz1 * dx2) / ((Math.hypot(dx1, dz1) || 1) * (Math.hypot(dx2, dz2) || 1)));
    arcA[i + 1] = arcA[i]! + Math.hypot(dx2, dz2);
  }

  const pos: number[] = []; const norm: number[] = []; const uvs: number[] = []; const idx: number[] = [];
  for (let i = 0; i <= count; i += 1) {
    const k = i % count; const p = ring[k]!; const v = arcA[i]! * 0.3;
    pos.push(p.x - rxA[k]! * halfW, 0.03, p.z - rzA[k]! * halfW, p.x + rxA[k]! * halfW, 0.03, p.z + rzA[k]! * halfW);
    norm.push(0, 1, 0, 0, 1, 0); uvs.push(0, v, 1, v);
    if (i < count) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }

  const cPos: number[] = []; const cNorm: number[] = []; const cCol: number[] = []; const cIdx: number[] = [];
  let cv = 0;
  for (let i = 0; i < count; i += 1) {
    const nxt = (i + 1) % count;
    if (Math.max(turnA[i]!, turnA[nxt]!) < 0.036) continue;
    const [p0, p1] = [ring[i]!, ring[nxt]!];
    const [cr, cg, cb] = i % 2 === 0 ? [0.86, 0.15, 0.15] : [0.97, 0.98, 0.99];
    for (const s of [-1, 1] as const) {
      const a0 = (halfW + 0.02) * s; const b0 = (halfW + 0.4) * s;
      cPos.push(
        p0.x + rxA[i]! * a0, 0.036, p0.z + rzA[i]! * a0, p0.x + rxA[i]! * b0, 0.036, p0.z + rzA[i]! * b0,
        p1.x + rxA[nxt]! * a0, 0.036, p1.z + rzA[nxt]! * a0, p1.x + rxA[nxt]! * b0, 0.036, p1.z + rzA[nxt]! * b0,
      );
      for (let v = 0; v < 4; v += 1) { cNorm.push(0, 1, 0); cCol.push(cr, cg, cb); }
      cIdx.push(...(s > 0 ? [cv, cv + 1, cv + 2, cv + 1, cv + 3, cv + 2] : [cv, cv + 2, cv + 1, cv + 1, cv + 2, cv + 3]));
      cv += 4;
    }
  }

  const trackGeo = new three.BufferGeometry();
  trackGeo.setAttribute("position", new three.Float32BufferAttribute(pos, 3));
  trackGeo.setAttribute("normal", new three.Float32BufferAttribute(norm, 3));
  trackGeo.setAttribute("uv", new three.Float32BufferAttribute(uvs, 2));
  trackGeo.setIndex(idx);
  const trackMesh = new three.Mesh(trackGeo, new three.MeshStandardMaterial({ map: makeTrackTex(three, anisotropy), roughness: 0.85, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  trackMesh.receiveShadow = true; trackMesh.userData.isFloor = true;

  const curbGeo = new three.BufferGeometry();
  curbGeo.setAttribute("position", new three.Float32BufferAttribute(cPos, 3));
  curbGeo.setAttribute("normal", new three.Float32BufferAttribute(cNorm, 3));
  curbGeo.setAttribute("color", new three.Float32BufferAttribute(cCol, 3));
  curbGeo.setIndex(cIdx);
  const curbMesh = new three.Mesh(curbGeo, new three.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  curbMesh.receiveShadow = true;
  return { trackMesh, curbMesh };
}

const SPARK_COUNT = 12;

/** Builds the widened West Meadow Go-Kart Circuit, 5-light F1 gantry, boost pads, grandstand, Pit Bay & live race rigs. */
export function buildKartingCircuit(
  three: typeof THREE, parent: THREE.Object3D, mats: DistrictMaterials, proxyKit: HitProxyKit, anisotropy: number,
): KartingCircuitHandles {
  const kartGroup = new three.Group();
  const staticGroup = new three.Group();
  kartGroup.add(staticGroup);
  parent.add(kartGroup);

  const { trackMesh, curbMesh } = buildRibbonAndCurbs(three, anisotropy);
  staticGroup.add(trackMesh, curbMesh);

  // Start/Finish checkered strip, painted staggered F1 starting grid boxes & 5-light overhead truss gantry
  const sfX = to3dX(KARTING_TRACK_WAYPOINTS[0]!.wx);
  const sfZ = to3dZ(KARTING_TRACK_WAYPOINTS[0]!.wy);
  const sfPlane = new three.Mesh(
    new three.PlaneGeometry(KARTING_TRACK_HALF_WIDTH * 2 * SCALE_3D, 1.04),
    new three.MeshLambertMaterial({ map: makeCheckeredTex(three, anisotropy), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
  );
  sfPlane.rotation.x = -Math.PI / 2; sfPlane.position.set(sfX, 0.042, sfZ);
  staticGroup.add(sfPlane);

  const gridLineMat = new three.MeshLambertMaterial({ color: "#F8FAFC", polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  for (const [gxOff, gzOff] of [[-1.35, 1.85], [1.35, 3.35], [-0.55, 4.85]] as const) {
    const bar = new three.Mesh(new three.PlaneGeometry(1.5, 0.14), gridLineMat);
    bar.rotation.x = -Math.PI / 2; bar.position.set(sfX + gxOff, 0.042, sfZ + gzOff);
    staticGroup.add(bar);
  }

  // 2 Glowing Asphalt Turbo Boost Chevron Pads (1:1 aligned with `KARTING_BOOST_PADS`!)
  const padTex = makeBoostPadTexture(three, anisotropy);
  const boostPadMat = new three.MeshStandardMaterial({
    map: padTex, emissive: "#38BDF8", emissiveMap: padTex, emissiveIntensity: 0.72, roughness: 0.35,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  for (const pad of KARTING_BOOST_PADS) {
    const padMesh = new three.Mesh(new three.PlaneGeometry(2.3, 4.2), boostPadMat);
    padMesh.rotation.order = "YXZ";
    // PlaneGeometry +Y maps to -Z after rotation.x = -PI/2; +PI aligns chevron tips strictly forward!
    padMesh.rotation.y = pad.yaw + Math.PI;
    padMesh.rotation.x = -Math.PI / 2;
    padMesh.position.set(pad.x, 0.044, pad.z);
    staticGroup.add(padMesh);
  }

  const startLightMats = [0, 1, 2, 3, 4].map(
    () => new three.MeshStandardMaterial({ color: "#EF4444", emissive: "#EF4444", emissiveIntensity: 0.3, roughness: 0.25 }),
  );
  for (const [lx, ly] of GANTRY_LEGS) {
    const leg = new three.Mesh(new three.CylinderGeometry(0.12, 0.14, 3.8, 8), mats.darkIronMat);
    leg.position.set(to3dX(lx), 1.9, to3dZ(ly)); leg.castShadow = true;
    staticGroup.add(leg);
  }
  const gantrySpan = (GANTRY_LEGS[1]![0] - GANTRY_LEGS[0]![0]) * SCALE_3D;
  const beam = new three.Mesh(new three.BoxGeometry(gantrySpan + 0.35, 0.24, 0.28), mats.jeepRedMat);
  beam.position.set(sfX, 3.72, sfZ);
  const boardBack = new three.Mesh(new three.BoxGeometry(5.6, 0.92, 0.2), mats.darkIronMat);
  boardBack.position.set(sfX, 4.34, sfZ);
  const gTex = createMiniSignTexture(three, "OJT GRAND PRIX CIRCUIT", "6.4M GP TRACK · 3 LAPS · TURBO PADS", "#0F172A", "#EF4444", anisotropy);
  const gFace = new three.MeshStandardMaterial({ map: gTex, emissive: "#FFFFFF", emissiveMap: gTex, emissiveIntensity: 0.36, roughness: 0.35 });
  const gFront = new three.Mesh(new three.PlaneGeometry(5.46, 0.8), gFace); gFront.position.set(sfX, 4.34, sfZ + 0.105);
  const gBack = new three.Mesh(new three.PlaneGeometry(5.46, 0.8), gFace); gBack.position.set(sfX, 4.34, sfZ - 0.105); gBack.rotation.y = Math.PI;
  staticGroup.add(beam, boardBack, gFront, gBack);
  ([-1.2, -0.6, 0, 0.6, 1.2] as const).forEach((ox, idx) => {
    const lamp = new three.Mesh(new three.SphereGeometry(0.115, 8, 8), startLightMats[idx]!);
    lamp.position.set(sfX + ox, 3.42, sfZ + 0.16);
    staticGroup.add(lamp);
  });

  // Instanced Red/White Outer Tire-Stack Barriers (1 draw call)
  const tireInst = new three.InstancedMesh(new three.CylinderGeometry(0.35, 0.37, 0.29, 10), new three.MeshLambertMaterial({ color: "#FFFFFF" }), TIRE_BARRIERS.length * 2);
  tireInst.frustumCulled = false; tireInst.receiveShadow = true;
  const dummy = new three.Object3D();
  const redCol = new three.Color("#DC2626"); const whiteCol = new three.Color("#F8FAFC");
  let ti = 0;
  for (const [wx, wy, isRed] of TIRE_BARRIERS) {
    for (let layer = 0; layer < 2; layer += 1) {
      dummy.position.set(to3dX(wx), 0.145 + layer * 0.28, to3dZ(wy));
      dummy.rotation.set(0, layer * 0.6, 0); dummy.updateMatrix();
      tireInst.setMatrixAt(ti, dummy.matrix);
      tireInst.setColorAt(ti, (layer === 0 ? isRed : !isRed) ? redCol : whiteCol);
      ti += 1;
    }
  }
  tireInst.instanceMatrix.needsUpdate = true;
  if (tireInst.instanceColor) tireInst.instanceColor.needsUpdate = true;
  kartGroup.add(tireInst);

  // Separated Pit Bay Garage, Infield Grandstand & 4 Night Floodlights
  const pitCx = to3dX(PIT_CENTER_WX); const pitCz = to3dZ(1780);
  const pitPad = new three.Mesh(new three.BoxGeometry(2.55, 0.04, 7.6), mats.concreteMat);
  pitPad.position.set(pitCx, 0.02, pitCz); pitPad.receiveShadow = true;
  const pitRoof = new three.Mesh(new three.BoxGeometry(2.35, 0.14, 7.6), mats.whiteMat);
  pitRoof.position.set(pitCx, 2.54, pitCz); pitRoof.rotation.z = -0.05; pitRoof.castShadow = true;
  const pitTrim = new three.Mesh(new three.BoxGeometry(0.09, 0.26, 7.64), mats.jeepRedMat);
  pitTrim.position.set(pitCx - 1.16, 2.48, pitCz);
  const pTex = createMiniSignTexture(three, "PIT BAY GARAGE", "CLICK TO RACE · 3-LAP GP", "#0F172A", "#F59E0B", anisotropy);
  const pitSign = new three.Mesh(new three.PlaneGeometry(3.4, 0.56), new three.MeshStandardMaterial({ map: pTex, emissive: "#FFFFFF", emissiveMap: pTex, emissiveIntensity: 0.34, roughness: 0.35 }));
  pitSign.position.set(pitCx - 1.22, 2.5, pitCz); pitSign.rotation.y = -Math.PI / 2;
  staticGroup.add(pitPad, pitRoof, pitTrim, pitSign);
  for (const [px, py] of PIT_POSTS) {
    const post = new three.Mesh(new three.CylinderGeometry(0.065, 0.075, 2.52, 7), mats.steelMat);
    post.position.set(to3dX(px), 1.26, to3dZ(py));
    staticGroup.add(post);
  }
  addKartCircuitGrandstandAndPitProps(three, staticGroup, mats, to3dX(INFIELD_STAND_POS.wx), to3dZ(INFIELD_STAND_POS.wy), pitCx, pitCz);

  const floodLensMat = new three.MeshStandardMaterial({ color: "#FFFDF5", emissive: "#FEF3C7", emissiveIntensity: 0.45, roughness: 0.2 });
  for (const [fx, fy] of FLOODLIGHTS) {
    const [fpx, fpz] = [to3dX(fx), to3dZ(fy)];
    const fPole = new three.Mesh(new three.CylinderGeometry(0.065, 0.105, 4.9, 7), mats.darkIronMat); fPole.position.set(fpx, 2.45, fpz);
    const fHead = new three.Mesh(softBox(three, 0.72, 0.16, 0.28, 0.02), mats.darkIronMat); fHead.position.set(fpx, 4.92, fpz);
    const fLens = new three.Mesh(new three.PlaneGeometry(0.6, 0.2), floodLensMat); fLens.position.set(fpx, 4.83, fpz); fLens.rotation.x = Math.PI / 2;
    staticGroup.add(fPole, fHead, fLens);
  }

  optimizeStaticSubtree(three, staticGroup, {
    liveMaterials: new Set<THREE.Material>([floodLensMat, boostPadMat, ...startLightMats]),
    mergeVertexColors: true, keepRootDynamic: true, disposeReplaced: false,
  });

  // 3 Parked Pit Display Karts (batched into minimal static draws!) + Lazy Race Rigs (0 idle boot cost)
  const sharedShadow = createSoftRadialTexture(three, "rgba(10,14,22,0.58)", "rgba(10,14,22,0)");
  const pitDisplayGroup = new three.Group();
  const raceKartsGroup = new three.Group();
  raceKartsGroup.visible = false;
  kartGroup.add(pitDisplayGroup, raceKartsGroup);

  for (const [body, accent, num, wy] of [
    ["#EF4444", "#FFFFFF", "01", 1695], ["#2563EB", "#38BDF8", "07", 1780], ["#F59E0B", "#111827", "12", 1865],
  ] as const) {
    const parked = buildSculptedGoKartMesh(three, body, accent, num, false, anisotropy, sharedShadow);
    parked.group.position.set(pitCx - 0.06, 0.04, to3dZ(wy));
    parked.group.rotation.y = -Math.PI / 2;
    pitDisplayGroup.add(parked.group);
  }
  optimizeStaticSubtree(three, pitDisplayGroup, {
    mergeVertexColors: true,
    keepRootDynamic: true,
    disposeReplaced: false,
  });

  let playerRig: BuiltGoKartRig | null = null;
  let rivalRigs: BuiltGoKartRig[] = [];
  let sparkMat: THREE.MeshBasicMaterial | null = null;
  let sparkInst: THREE.InstancedMesh | null = null;
  const ensureRaceKarts = () => {
    if (playerRig) return;
    playerRig = buildSculptedGoKartMesh(three, "#EF4444", "#FFFFFF", "01", true, anisotropy, sharedShadow);
    rivalRigs = [
      buildSculptedGoKartMesh(three, "#2563EB", "#38BDF8", "07", true, anisotropy, sharedShadow),
      buildSculptedGoKartMesh(three, "#F59E0B", "#111827", "12", true, anisotropy, sharedShadow),
    ];
    sparkMat = new three.MeshBasicMaterial({ color: "#38BDF8", transparent: true, opacity: 0.9 });
    sparkInst = new three.InstancedMesh(new three.BoxGeometry(0.055, 0.055, 0.24), sparkMat, SPARK_COUNT);
    sparkInst.frustumCulled = false; sparkInst.visible = false;
    raceKartsGroup.add(playerRig.group, rivalRigs[0]!.group, rivalRigs[1]!.group, sparkInst);
  };

  const pitProxy = proxyKit.create("interactKind", "zone", "interactId", "karting-court", 4.2, 2.7, 7.8, pitCx, 1.35, pitCz);
  const gantryProxy = proxyKit.create("interactKind", "zone", "interactId", "karting-court", 7.4, 4.6, 2.2, sfX, 2.3, sfZ);
  kartGroup.add(pitProxy, gantryProxy);

  const trackCx = to3dX(KARTING_TRACK_POS.x); const trackCz = to3dZ(KARTING_TRACK_POS.y);
  const radiusSq = 175 * 175;
  let raceActive = false;
  let cachedQuality: WorldGraphicsQuality = "balanced";

  const poseRig = (
    rig: BuiltGoKartRig, x: number, y: number, z: number, yaw: number, steer: number,
    spin: number, roll: number, pitch: number, boost: number, stage: 0 | 1 | 2 | 3,
  ) => {
    rig.group.position.set(x, 0.03 + y, z);
    rig.group.rotation.y = yaw;
    rig.bodyPivot.rotation.z = roll;
    rig.bodyPivot.rotation.x = pitch;
    rig.steerWheelPivot.rotation.z = -steer * 1.45;
    if (rig.driverHeadPivot) {
      rig.driverHeadPivot.rotation.y = steer * 0.55;
      rig.driverHeadPivot.rotation.z = -steer * 0.26;
    }
    for (let i = 0; i < rig.frontWheels.length; i += 1) { rig.frontWheels[i]!.rotation.y = steer; rig.frontWheels[i]!.rotation.x = spin; }
    for (let i = 0; i < rig.rearWheels.length; i += 1) rig.rearWheels[i]!.rotation.x = spin;
    rig.setBoostIntensity(boost, stage);
  };

  return {
    interactables: [pitProxy, gantryProxy],
    applySky(sky) {
      floodLensMat.emissiveIntensity = sky.isNight ? 2.6 : sky.phase === "uwian" ? 1.45 : 0.35;
      boostPadMat.emissiveIntensity = sky.isNight ? 1.35 : 0.72;
    },
    updateDistanceLod(camX, camZ, quality) {
      cachedQuality = quality;
      if (raceActive) { kartGroup.visible = true; return; }
      const mult = isPotatoQuality(quality) ? 0.78 : quality === "eco" ? 0.9 : 1.15;
      kartGroup.visible = (camX - trackCx) ** 2 + (camZ - trackCz) ** 2 <= radiusSq * mult * mult;
    },
    syncKartRaceFrame(frame) {
      if (!frame) {
        raceActive = false; raceKartsGroup.visible = false; pitDisplayGroup.visible = true;
        if (sparkInst) sparkInst.visible = false;
        for (const m of startLightMats) { m.color.setHex(0xef4444); m.emissive.setHex(0xef4444); m.emissiveIntensity = 0.3; }
        return;
      }
      ensureRaceKarts();
      raceActive = true; kartGroup.visible = true; pitDisplayGroup.visible = false; raceKartsGroup.visible = true;
      if (frame.status === "countdown") {
        const lit = frame.countdownSec <= 0.6 ? 5 : frame.countdownSec <= 1.2 ? 4 : frame.countdownSec <= 1.8 ? 3 : frame.countdownSec <= 2.4 ? 2 : 1;
        for (let i = 0; i < 5; i += 1) {
          const m = startLightMats[i]!;
          m.color.setHex(0xef4444); m.emissive.setHex(0xef4444);
          m.emissiveIntensity = i < lit ? 2.6 : 0.2;
        }
      } else {
        for (const m of startLightMats) { m.color.setHex(0x22c55e); m.emissive.setHex(0x22c55e); m.emissiveIntensity = 2.1; }
      }
      const boostT = frame.boostActive ? 1 : frame.turboStage > 0 ? 0.52 + frame.driftCharge * 0.42 : frame.driftCharge * 0.38;
      poseRig(
        playerRig!, frame.player.x, frame.player.hopY, frame.player.z, frame.player.visualYaw,
        frame.player.steerAngle, frame.player.wheelSpin, frame.player.bodyRoll, frame.player.bodyPitch, boostT, frame.turboStage,
      );
      for (let i = 0; i < rivalRigs.length; i += 1) {
        const rv = frame.rivals[i];
        if (rv) poseRig(rivalRigs[i]!, rv.x, rv.hopY, rv.z, rv.visualYaw, rv.steerAngle, rv.wheelSpin, rv.bodyRoll, rv.bodyPitch, rv.boostActive ? 0.9 : 0, 1);
      }

      // Dynamic Rear-Tire Drift Sparks (zero-GC pooled InstancedMesh, off on Potato!)
      const showSparks = !isPotatoQuality(cachedQuality) && frame.isDrifting && frame.driftCharge > 0.14;
      if (sparkInst && sparkMat) {
        sparkInst.visible = showSparks;
        if (showSparks) {
          sparkMat.color.setHex(frame.turboStage === 3 ? 0xc084fc : frame.turboStage === 2 ? 0xf97316 : frame.turboStage === 1 ? 0x38bdf8 : 0xfef08a);
          const now = performance.now() * 0.018;
          const sinY = Math.sin(frame.player.visualYaw); const cosY = Math.cos(frame.player.visualYaw);
          for (let i = 0; i < SPARK_COUNT; i += 1) {
            const side = i % 2 === 0 ? -0.58 : 0.58;
            const phase = (now + i * 0.73) % 1;
            const lx = side + Math.sin(i * 4.1) * phase * 0.35;
            const lz = -0.62 - phase * 1.15;
            const ly = 0.08 + phase * (0.28 + frame.turboStage * 0.1);
            dummy.position.set(frame.player.x + lx * cosY + lz * sinY, ly, frame.player.z - lx * sinY + lz * cosY);
            dummy.rotation.set(-0.25, frame.player.visualYaw + (i % 2 === 0 ? -0.18 : 0.18), 0);
            dummy.scale.setScalar(Math.max(0.1, (1 - phase) * (0.7 + frame.turboStage * 0.25)));
            dummy.updateMatrix();
            sparkInst.setMatrixAt(i, dummy.matrix);
          }
          sparkInst.instanceMatrix.needsUpdate = true;
        }
      }
    },
    getPlayerKartRig: () => { ensureRaceKarts(); return playerRig!; },
  };
}
