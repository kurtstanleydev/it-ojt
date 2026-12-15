import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import { aabbFromCenter, circleHitbox, type WorldHitbox } from "@/lib/world/hitboxes";
import { softBox } from "@/lib/world/model-geometry";
import { createMiniSignTexture, type DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import type { RoadWaypoint } from "@/lib/world/outdoors/road-loops";
import type { SkyPalette } from "@/lib/world/sky";
import { from3dX, from3dZ, SCALE_3D, to3dX, to3dZ } from "@/lib/world/three-room";
import { createSoftRadialTexture, makeCanvasTexture } from "@/lib/world/three-textures";
import type { HitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";

export const KARTING_TRACK_POS = { x: -1200, y: 1780 } as const;
export const KARTING_PIT_POS = { x: -652, y: 1780 } as const;
export const KARTING_TRACK_HALF_WIDTH = 100;

/** 14-point CCW sweeping chicane loop cleanly inside West Meadow (`x: -1720..-720, y: 1290..2270`). */
export const KARTING_TRACK_WAYPOINTS: readonly RoadWaypoint[] = [
  { wx: -820, wy: 1780 }, { wx: -820, wy: 1525 }, { wx: -915, wy: 1410 }, { wx: -1140, wy: 1390 },
  { wx: -1410, wy: 1405 }, { wx: -1580, wy: 1495 }, { wx: -1600, wy: 1645 }, { wx: -1460, wy: 1765 },
  { wx: -1465, wy: 1875 }, { wx: -1590, wy: 1995 }, { wx: -1545, wy: 2135 }, { wx: -1345, wy: 2180 },
  { wx: -1020, wy: 2175 }, { wx: -840, wy: 2055 },
] as const;

/** Shared 84-point Catmull-Rom spline used 1:1 by BOTH the 3D asphalt ribbon AND `kart-physics.ts`! */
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

const GANTRY_LEGS: readonly (readonly [number, number])[] = [[-938, 1780], [-702, 1780]];
const PIT_CENTER_WX = -562;
const PIT_POSTS: readonly (readonly [number, number])[] = [[-600, 1650], [-520, 1650], [-600, 1910], [-520, 1910]];
const FLOODLIGHTS: readonly (readonly [number, number])[] = [[-1710, 1300], [-670, 1300], [-1710, 2260], [-670, 2260]];

function computeOuterTireBarriers(): readonly (readonly [number, number, boolean])[] {
  const pts = KARTING_SPLINE_WAYPOINTS;
  const count = pts.length;
  const out: Array<readonly [number, number, boolean]> = [];
  const barrierOffsetM = KARTING_TRACK_HALF_WIDTH * SCALE_3D + 0.92;
  let lastPlaced = -4;
  for (let i = 0; i < count; i += 1) {
    if (i - lastPlaced < 3) continue;
    const prev = pts[(i - 1 + count) % count]!;
    const cur = pts[i]!;
    const nxt = pts[(i + 1) % count]!;
    const [dx1, dz1] = [to3dX(cur.wx) - to3dX(prev.wx), to3dZ(cur.wy) - to3dZ(prev.wy)];
    const [dx2, dz2] = [to3dX(nxt.wx) - to3dX(cur.wx), to3dZ(nxt.wy) - to3dZ(cur.wy)];
    const cross = dx1 * dz2 - dz1 * dx2;
    const turn = Math.abs(cross) / ((Math.hypot(dx1, dz1) || 1) * (Math.hypot(dx2, dz2) || 1));
    if (turn < 0.05) continue;
    // Place strictly on the OUTER side of left-hand CCW turns (cross < 0 -> right vector `(dz, -dx)` points outward!)
    if (cross >= 0) continue;
    const tx = dx1 + dx2;
    const tz = dz1 + dz2;
    const tLen = Math.hypot(tx, tz) || 1;
    const outX = to3dX(cur.wx) + (-tz / tLen) * barrierOffsetM;
    const outZ = to3dZ(cur.wy) + (tx / tLen) * barrierOffsetM;
    const wx = Math.round(from3dX(outX));
    const wy = Math.round(from3dZ(outZ));
    // Keep pit lane, gantry & West Perim road clear
    if (wx > -680 || wx < -1760 || wy < 1245 || wy > 2320) continue;
    out.push([wx, wy, out.length % 2 === 0]);
    lastPlaced = i;
  }
  return out;
}

const TIRE_BARRIERS = computeOuterTireBarriers();

export interface BuiltGoKartRig {
  readonly group: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly frontWheels: readonly THREE.Group[];
  readonly rearWheels: readonly THREE.Group[];
  readonly boostGlowMat: THREE.MeshStandardMaterial;
  readonly setBoostIntensity: (t: number, stage?: 0 | 1 | 2) => void;
}

export interface KartingCircuitHandles {
  interactables: THREE.Object3D[];
  applySky: (sky: SkyPalette) => void;
  updateDistanceLod: (camX: number, camZ: number, quality: WorldGraphicsQuality) => void;
  syncKartRaceFrame: (frame: KartRaceLiveFrame | null) => void;
  getPlayerKartRig: () => BuiltGoKartRig;
}

/** 1:1 colliders for outer tire barriers, gantry legs, pit posts, parked pit karts & floodlights. */
export function buildKartingTrackHitboxes(): WorldHitbox[] {
  const out: WorldHitbox[] = [];
  for (const [wx, wy] of TIRE_BARRIERS) out.push(circleHitbox(wx, wy, 15));
  for (const [gx, gy] of GANTRY_LEGS) out.push(circleHitbox(gx, gy, 11));
  for (const [px, py] of PIT_POSTS) out.push(circleHitbox(px, py, 9));
  for (const [fx, fy] of FLOODLIGHTS) out.push(circleHitbox(fx, fy, 11));
  out.push(aabbFromCenter(PIT_CENTER_WX, 1780, 74, 212));
  return out;
}

function place(parent: THREE.Object3D, mesh: THREE.Mesh, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, cast = false) {
  mesh.position.set(x, y, z);
  if (rx) mesh.rotation.x = rx;
  if (ry) mesh.rotation.y = ry;
  if (rz) mesh.rotation.z = rz;
  if (cast) mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeNumberTex(three: typeof THREE, num: string, accent: string, anisotropy: number) {
  return makeCanvasTexture(three, 128, 96, (ctx) => {
    ctx.fillStyle = "#F8FAFC"; ctx.fillRect(0, 0, 128, 96);
    ctx.strokeStyle = accent; ctx.lineWidth = 10; ctx.strokeRect(5, 5, 118, 86);
    ctx.fillStyle = "#0F172A"; ctx.font = "900 58px ui-monospace, SFMono-Regular, monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(num, 64, 52, 108);
  }, { anisotropy });
}

function makeTrackTex(three: typeof THREE, anisotropy: number) {
  const tex = makeCanvasTexture(three, 256, 256, (ctx) => {
    ctx.fillStyle = "#262B34"; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 360; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.08)";
      ctx.fillRect((i * 73) % 256, (i * 137) % 256, 3, 3);
    }
    ctx.fillStyle = "rgba(15,18,24,0.24)"; ctx.fillRect(72, 0, 28, 256); ctx.fillRect(156, 0, 28, 256);
    ctx.fillStyle = "#F1F5F9"; ctx.fillRect(4, 0, 8, 256); ctx.fillRect(244, 0, 8, 256);
  }, { anisotropy });
  tex.wrapS = three.ClampToEdgeWrapping;
  tex.wrapT = three.RepeatWrapping;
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

/** Sculpted low-slung 3D racing Go-Kart rig oriented forward along `+Z` (`<= 12` draws per kart). */
export function buildSculptedGoKartMesh(
  three: typeof THREE, bodyHex: string, accentHex: string, numberText: string,
  includeDriver: boolean, anisotropy: number, sharedShadowTex?: THREE.CanvasTexture,
): BuiltGoKartRig {
  const group = new three.Group();
  const bodyPivot = new three.Group();
  group.add(bodyPivot);

  const shadowTex = sharedShadowTex ?? createSoftRadialTexture(three, "rgba(10,14,22,0.56)", "rgba(10,14,22,0)");
  place(group, new three.Mesh(new three.PlaneGeometry(1.38, 1.98), new three.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })), 0, 0.038, 0, -Math.PI / 2);

  const bodyMat = new three.MeshStandardMaterial({ color: bodyHex, roughness: 0.2, metalness: 0.5 });
  const accentMat = new three.MeshStandardMaterial({ color: accentHex, roughness: 0.2, metalness: 0.5 });
  const alloyMat = new three.MeshStandardMaterial({ color: "#CBD5E1", roughness: 0.2, metalness: 0.8 });
  const darkMat = new three.MeshLambertMaterial({ color: "#18181B" });
  const gunMat = new three.MeshLambertMaterial({ color: "#334155" });
  const seatMat = new three.MeshLambertMaterial({ color: "#27272A" });
  const boostGlowMat = new three.MeshStandardMaterial({ color: "#38BDF8", emissive: "#38BDF8", emissiveIntensity: 0.12, roughness: 0.2, metalness: 0.25 });

  // Chassis pan, wrap-around bumpers, sidepods, nose cone & front number plate
  place(bodyPivot, new three.Mesh(softBox(three, 0.72, 0.09, 1.48, 0.025), darkMat), 0, 0.145, 0, 0, 0, 0, true);
  place(bodyPivot, new three.Mesh(softBox(three, 1.06, 0.13, 0.14, 0.045), darkMat), 0, 0.16, 0.76);
  place(bodyPivot, new three.Mesh(softBox(three, 1.12, 0.14, 0.14, 0.045), darkMat), 0, 0.17, -0.78);
  const podGeo = softBox(three, 0.22, 0.2, 0.86, 0.055);
  const stripeGeo = new three.BoxGeometry(0.032, 0.06, 0.72);
  for (const sx of [-0.42, 0.42]) {
    place(bodyPivot, new three.Mesh(podGeo, bodyMat), sx, 0.22, -0.02, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(stripeGeo, accentMat), sx + Math.sign(sx) * 0.1, 0.24, -0.02);
  }
  place(bodyPivot, new three.Mesh(softBox(three, 0.48, 0.22, 0.58, 0.06), bodyMat), 0, 0.26, 0.46, 0.24, 0, 0, true);
  place(bodyPivot, new three.Mesh(softBox(three, 0.9, 0.06, 0.18, 0.02), accentMat), 0, 0.19, 0.68);
  place(bodyPivot, new three.Mesh(new three.PlaneGeometry(0.3, 0.22), new three.MeshLambertMaterial({ map: makeNumberTex(three, numberText, accentHex, anisotropy) })), 0, 0.368, 0.54, -Math.PI * 0.34);

  // Engine cowling, twin exhausts, rear wing w/ endplates, boost bar, seat & steering wheel
  place(bodyPivot, new three.Mesh(softBox(three, 0.34, 0.24, 0.3, 0.035), alloyMat), 0.2, 0.28, -0.44);
  place(bodyPivot, new three.Mesh(softBox(three, 0.62, 0.18, 0.36, 0.045), bodyMat), 0, 0.29, -0.56);
  const strutGeo = new three.BoxGeometry(0.05, 0.24, 0.12);
  const endplateGeo = new three.BoxGeometry(0.035, 0.16, 0.26);
  const pipeGeo = new three.CylinderGeometry(0.035, 0.042, 0.24, 8);
  for (const s of [-1, 1]) {
    place(bodyPivot, new three.Mesh(strutGeo, gunMat), s * 0.28, 0.44, -0.66);
    place(bodyPivot, new three.Mesh(endplateGeo, bodyMat), s * 0.48, 0.56, -0.68);
    place(bodyPivot, new three.Mesh(pipeGeo, alloyMat), s * 0.14, 0.24, -0.78, Math.PI / 2);
  }
  place(bodyPivot, new three.Mesh(softBox(three, 0.96, 0.05, 0.22, 0.018), accentMat), 0, 0.56, -0.68, -0.14);
  place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.48, 0.08, 0.075), boostGlowMat), 0, 0.24, -0.84);
  place(bodyPivot, new three.Mesh(softBox(three, 0.42, 0.38, 0.12, 0.04), seatMat), 0, 0.35, -0.26, -0.22);
  place(bodyPivot, new three.Mesh(softBox(three, 0.42, 0.09, 0.38, 0.03), seatMat), 0, 0.21, -0.08);
  place(bodyPivot, new three.Mesh(new three.CylinderGeometry(0.024, 0.028, 0.46, 7), gunMat), 0, 0.36, 0.28, -0.68);
  place(bodyPivot, new three.Mesh(new three.TorusGeometry(0.11, 0.022, 6, 12), darkMat), 0, 0.5, 0.16, 0.55);

  if (includeDriver) {
    const suitMat = new three.MeshLambertMaterial({ color: bodyHex });
    const stripeMat = new three.MeshLambertMaterial({ color: accentHex });
    const visorMat = new three.MeshStandardMaterial({ color: "#0F172A", roughness: 0.2, metalness: 0.8 });
    place(bodyPivot, new three.Mesh(softBox(three, 0.36, 0.36, 0.24, 0.06), suitMat), 0, 0.46, -0.14, -0.16);
    place(bodyPivot, new three.Mesh(new three.BoxGeometry(0.08, 0.34, 0.255), stripeMat), 0, 0.46, -0.14, -0.16);
    const armGeo = new three.CylinderGeometry(0.042, 0.038, 0.32, 7);
    for (const s of [-1, 1]) place(bodyPivot, new three.Mesh(armGeo, suitMat), s * 0.18, 0.49, 0.02, Math.PI * 0.42, 0, -s * 0.24);
    place(bodyPivot, new three.Mesh(new three.SphereGeometry(0.18, 12, 10), accentMat), 0, 0.79, -0.14, 0, 0, 0, true);
    place(bodyPivot, new three.Mesh(new three.TorusGeometry(0.172, 0.022, 6, 14, Math.PI), suitMat), 0, 0.795, -0.14, 0, Math.PI / 2);
    place(bodyPivot, new three.Mesh(softBox(three, 0.26, 0.095, 0.12, 0.025), visorMat), 0, 0.79, 0.0);
  }

  const rimMat = new three.MeshLambertMaterial({ color: "#CBD5E1" });
  const hubMat = new three.MeshLambertMaterial({ color: "#334155" });
  const buildWheel = (r: number, w: number, x: number, z: number): THREE.Group => {
    const pivot = new three.Group();
    pivot.position.set(x, r, z);
    place(pivot, new three.Mesh(new three.CylinderGeometry(r, r, w, 12), darkMat), 0, 0, 0, 0, 0, Math.PI / 2);
    place(pivot, new three.Mesh(new three.CylinderGeometry(r * 0.56, r * 0.56, w + 0.016, 10), rimMat), 0, 0, 0, 0, 0, Math.PI / 2);
    place(pivot, new three.Mesh(new three.CylinderGeometry(r * 0.24, r * 0.24, w + 0.026, 8), hubMat), 0, 0, 0, 0, 0, Math.PI / 2);
    optimizeStaticSubtree(three, pivot, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
    group.add(pivot);
    return pivot;
  };
  const frontWheels = [buildWheel(0.155, 0.16, -0.53, 0.48), buildWheel(0.155, 0.16, 0.53, 0.48)];
  const rearWheels = [buildWheel(0.175, 0.22, -0.57, -0.48), buildWheel(0.175, 0.22, 0.57, -0.48)];

  optimizeStaticSubtree(three, bodyPivot, {
    liveMaterials: new Set<THREE.Material>([boostGlowMat]),
    mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true,
  });

  const setBoostIntensity = (t: number, stage?: 0 | 1 | 2) => {
    const c = Math.max(0, Math.min(1, t));
    const hex = stage === 2 || (stage === undefined && c > 0.65) ? 0xf97316 : 0x38bdf8;
    boostGlowMat.color.setHex(hex);
    boostGlowMat.emissive.setHex(hex);
    boostGlowMat.emissiveIntensity = 0.12 + c * 2.4;
  };
  return { group, bodyPivot, frontWheels, rearWheels, boostGlowMat, setBoostIntensity };
}

function buildRibbonAndCurbs(three: typeof THREE, anisotropy: number) {
  const ring = KARTING_SPLINE_WAYPOINTS.map((p) => ({ x: to3dX(p.wx), z: to3dZ(p.wy) }));
  const count = ring.length;
  const halfW = KARTING_TRACK_HALF_WIDTH * SCALE_3D;
  const rxA = new Float32Array(count);
  const rzA = new Float32Array(count);
  const turnA = new Float32Array(count);
  const arcA = new Float32Array(count + 1);
  for (let i = 0; i < count; i += 1) {
    const [prev, cur, nxt] = [ring[(i - 1 + count) % count]!, ring[i]!, ring[(i + 1) % count]!];
    const [dx1, dz1, dx2, dz2] = [cur.x - prev.x, cur.z - prev.z, nxt.x - cur.x, nxt.z - cur.z];
    const tLen = Math.hypot(dx1 + dx2, dz1 + dz2) || 1;
    rxA[i] = -(dz1 + dz2) / tLen;
    rzA[i] = (dx1 + dx2) / tLen;
    turnA[i] = Math.abs((dx1 * dz2 - dz1 * dx2) / ((Math.hypot(dx1, dz1) || 1) * (Math.hypot(dx2, dz2) || 1)));
    arcA[i + 1] = arcA[i]! + Math.hypot(dx2, dz2);
  }

  const pos: number[] = []; const norm: number[] = []; const uvs: number[] = []; const idx: number[] = [];
  for (let i = 0; i <= count; i += 1) {
    const k = i % count;
    const p = ring[k]!;
    const v = arcA[i]! * 0.34;
    pos.push(p.x - rxA[k]! * halfW, 0.032, p.z - rzA[k]! * halfW, p.x + rxA[k]! * halfW, 0.032, p.z + rzA[k]! * halfW);
    norm.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, v, 1, v);
    if (i < count) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }

  const cPos: number[] = []; const cNorm: number[] = []; const cCol: number[] = []; const cIdx: number[] = [];
  let cv = 0;
  for (let i = 0; i < count; i += 1) {
    const nxt = (i + 1) % count;
    if (Math.max(turnA[i]!, turnA[nxt]!) < 0.048) continue;
    const [p0, p1] = [ring[i]!, ring[nxt]!];
    const [cr, cg, cb] = i % 2 === 0 ? [0.86, 0.15, 0.15] : [0.97, 0.98, 0.99];
    for (const s of [-1, 1] as const) {
      const a0 = halfW * s; const b0 = (halfW + 0.38) * s;
      cPos.push(
        p0.x + rxA[i]! * a0, 0.038, p0.z + rzA[i]! * a0, p0.x + rxA[i]! * b0, 0.038, p0.z + rzA[i]! * b0,
        p1.x + rxA[nxt]! * a0, 0.038, p1.z + rzA[nxt]! * a0, p1.x + rxA[nxt]! * b0, 0.038, p1.z + rzA[nxt]! * b0,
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
  const trackMesh = new three.Mesh(trackGeo, new three.MeshStandardMaterial({ map: makeTrackTex(three, anisotropy), roughness: 0.85, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  trackMesh.receiveShadow = true; trackMesh.userData.isFloor = true;

  const curbGeo = new three.BufferGeometry();
  curbGeo.setAttribute("position", new three.Float32BufferAttribute(cPos, 3));
  curbGeo.setAttribute("normal", new three.Float32BufferAttribute(cNorm, 3));
  curbGeo.setAttribute("color", new three.Float32BufferAttribute(cCol, 3));
  curbGeo.setIndex(cIdx);
  const curbMesh = new three.Mesh(curbGeo, new three.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  curbMesh.receiveShadow = true;
  return { trackMesh, curbMesh };
}

/** Builds the West Meadow Go-Kart Circuit, Start/Finish gantry, tire barriers, Pit Bay & live race rigs. */
export function buildKartingCircuit(
  three: typeof THREE, parent: THREE.Object3D, mats: DistrictMaterials, proxyKit: HitProxyKit, anisotropy: number,
): KartingCircuitHandles {
  const kartGroup = new three.Group();
  const staticGroup = new three.Group();
  kartGroup.add(staticGroup);
  parent.add(kartGroup);

  const { trackMesh, curbMesh } = buildRibbonAndCurbs(three, anisotropy);
  staticGroup.add(trackMesh, curbMesh);

  // Start/Finish checkered strip, overhead gantry & 3 sequential F1 countdown lights
  const sfX = to3dX(KARTING_TRACK_WAYPOINTS[0]!.wx);
  const sfZ = to3dZ(KARTING_TRACK_WAYPOINTS[0]!.wy);
  place(staticGroup, new three.Mesh(
    new three.PlaneGeometry(KARTING_TRACK_HALF_WIDTH * 2 * SCALE_3D, 0.92),
    new three.MeshLambertMaterial({ map: makeCheckeredTex(three, anisotropy), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
  ), sfX, 0.041, sfZ, -Math.PI / 2);

  const startLightMats = [0, 1, 2].map(
    () => new three.MeshStandardMaterial({ color: "#EF4444", emissive: "#EF4444", emissiveIntensity: 0.35, roughness: 0.25 }),
  );
  for (const [lx, ly] of GANTRY_LEGS) {
    place(staticGroup, new three.Mesh(new three.CylinderGeometry(0.11, 0.13, 3.4, 8), mats.darkIronMat), to3dX(lx), 1.7, to3dZ(ly), 0, 0, 0, true);
  }
  const gantrySpan = (GANTRY_LEGS[1]![0] - GANTRY_LEGS[0]![0]) * SCALE_3D;
  place(staticGroup, new three.Mesh(new three.BoxGeometry(gantrySpan + 0.3, 0.22, 0.24), mats.jeepRedMat), sfX, 3.32, sfZ);
  place(staticGroup, new three.Mesh(new three.BoxGeometry(4.6, 0.84, 0.18), mats.darkIronMat), sfX, 3.92, sfZ);
  const gTex = createMiniSignTexture(three, "OJT KARTING CIRCUIT", "3-LAP GRAND PRIX", "#0F172A", "#EF4444", anisotropy);
  const gFace = new three.MeshStandardMaterial({ map: gTex, emissive: "#FFFFFF", emissiveMap: gTex, emissiveIntensity: 0.34, roughness: 0.35 });
  place(staticGroup, new three.Mesh(new three.PlaneGeometry(4.48, 0.74), gFace), sfX, 3.92, sfZ + 0.095);
  place(staticGroup, new three.Mesh(new three.PlaneGeometry(4.48, 0.74), gFace), sfX, 3.92, sfZ - 0.095, 0, Math.PI);
  ([-0.68, 0, 0.68] as const).forEach((ox, idx) => {
    place(staticGroup, new three.Mesh(new three.SphereGeometry(0.115, 8, 8), startLightMats[idx]!), sfX + ox, 3.06, sfZ + 0.14);
  });

  // Instanced Red/White Outer Tire-Stack Barriers (1 draw call, strictly outside outer spline edge!)
  const tireInst = new three.InstancedMesh(new three.CylinderGeometry(0.35, 0.37, 0.29, 10), new three.MeshLambertMaterial({ color: "#FFFFFF" }), TIRE_BARRIERS.length * 2);
  tireInst.frustumCulled = false; tireInst.receiveShadow = true;
  const dummy = new three.Object3D();
  const redCol = new three.Color("#DC2626");
  const whiteCol = new three.Color("#F8FAFC");
  let ti = 0;
  for (const [wx, wy, isRed] of TIRE_BARRIERS) {
    for (let layer = 0; layer < 2; layer += 1) {
      dummy.position.set(to3dX(wx), 0.145 + layer * 0.28, to3dZ(wy));
      dummy.rotation.set(0, layer * 0.6, 0);
      dummy.updateMatrix();
      tireInst.setMatrixAt(ti, dummy.matrix);
      tireInst.setColorAt(ti, (layer === 0 ? isRed : !isRed) ? redCol : whiteCol);
      ti += 1;
    }
  }
  tireInst.instanceMatrix.needsUpdate = true;
  if (tireInst.instanceColor) tireInst.instanceColor.needsUpdate = true;
  kartGroup.add(tireInst);

  // Cleanly Separated Motorsport Pit Bay Canopy (2.0m clear east of gantry leg!) + 4 Night Floodlights
  const pitCx = to3dX(PIT_CENTER_WX);
  const pitCz = to3dZ(1780);
  const pitPad = place(staticGroup, new three.Mesh(new three.BoxGeometry(2.45, 0.04, 7.0), mats.concreteMat), pitCx, 0.02, pitCz);
  pitPad.receiveShadow = true;
  place(staticGroup, new three.Mesh(new three.BoxGeometry(2.25, 0.14, 7.0), mats.whiteMat), pitCx, 2.52, pitCz, 0, 0, -0.05, true);
  place(staticGroup, new three.Mesh(new three.BoxGeometry(0.09, 0.26, 7.04), mats.jeepRedMat), pitCx - 1.12, 2.46, pitCz);
  const pTex = createMiniSignTexture(three, "PIT BAY GARAGE", "CLICK TO RACE · 3 LAPS", "#0F172A", "#F59E0B", anisotropy);
  place(staticGroup, new three.Mesh(new three.PlaneGeometry(3.2, 0.56), new three.MeshStandardMaterial({ map: pTex, emissive: "#FFFFFF", emissiveMap: pTex, emissiveIntensity: 0.34, roughness: 0.35 })), pitCx - 1.18, 2.48, pitCz, 0, -Math.PI / 2);
  for (const [px, py] of PIT_POSTS) place(staticGroup, new three.Mesh(new three.CylinderGeometry(0.065, 0.075, 2.5, 7), mats.steelMat), to3dX(px), 1.25, to3dZ(py));

  const floodLensMat = new three.MeshStandardMaterial({ color: "#FFFDF5", emissive: "#FEF3C7", emissiveIntensity: 0.45, roughness: 0.2 });
  for (const [fx, fy] of FLOODLIGHTS) {
    const [fpx, fpz] = [to3dX(fx), to3dZ(fy)];
    place(staticGroup, new three.Mesh(new three.CylinderGeometry(0.06, 0.1, 4.5, 7), mats.darkIronMat), fpx, 2.25, fpz);
    place(staticGroup, new three.Mesh(softBox(three, 0.65, 0.16, 0.28, 0.02), mats.darkIronMat), fpx, 4.52, fpz);
    place(staticGroup, new three.Mesh(new three.PlaneGeometry(0.54, 0.2), floodLensMat), fpx, 4.43, fpz, Math.PI / 2);
  }

  optimizeStaticSubtree(three, staticGroup, {
    liveMaterials: new Set<THREE.Material>([floodLensMat, ...startLightMats]),
    mergeVertexColors: true, keepRootDynamic: true, disposeReplaced: false,
  });

  // 3 Parked Pit Display Karts + 3 Active Race Karts (hidden mutually so zero duplicates)
  const sharedShadow = createSoftRadialTexture(three, "rgba(10,14,22,0.56)", "rgba(10,14,22,0)");
  const pitDisplayGroup = new three.Group();
  const raceKartsGroup = new three.Group();
  raceKartsGroup.visible = false;
  kartGroup.add(pitDisplayGroup, raceKartsGroup);

  for (const [body, accent, num, wy] of [
    ["#EF4444", "#FFFFFF", "01", 1700], ["#2563EB", "#38BDF8", "07", 1780], ["#F59E0B", "#111827", "12", 1860],
  ] as const) {
    const parked = buildSculptedGoKartMesh(three, body, accent, num, false, anisotropy, sharedShadow);
    parked.group.position.set(pitCx - 0.04, 0.04, to3dZ(wy));
    parked.group.rotation.y = -Math.PI / 2;
    pitDisplayGroup.add(parked.group);
  }
  const playerRig = buildSculptedGoKartMesh(three, "#EF4444", "#FFFFFF", "01", true, anisotropy, sharedShadow);
  const rivalRigs = [
    buildSculptedGoKartMesh(three, "#2563EB", "#38BDF8", "07", true, anisotropy, sharedShadow),
    buildSculptedGoKartMesh(three, "#F59E0B", "#111827", "12", true, anisotropy, sharedShadow),
  ];
  raceKartsGroup.add(playerRig.group, rivalRigs[0]!.group, rivalRigs[1]!.group);

  const pitProxy = proxyKit.create("interactKind", "zone", "interactId", "karting-court", 3.4, 2.6, 6.8, pitCx, 1.3, pitCz);
  kartGroup.add(pitProxy);

  const trackCx = to3dX(KARTING_TRACK_POS.x);
  const trackCz = to3dZ(KARTING_TRACK_POS.y);
  const radiusSq = 155 * 155;
  let raceActive = false;

  const poseRig = (rig: BuiltGoKartRig, x: number, z: number, yaw: number, steer: number, spin: number, boost: number, stage: 0 | 1 | 2) => {
    rig.group.position.set(x, 0.03, z);
    rig.group.rotation.y = yaw;
    for (let i = 0; i < rig.frontWheels.length; i += 1) { rig.frontWheels[i]!.rotation.y = steer; rig.frontWheels[i]!.rotation.x = spin; }
    for (let i = 0; i < rig.rearWheels.length; i += 1) rig.rearWheels[i]!.rotation.x = spin;
    rig.setBoostIntensity(boost, stage);
  };

  return {
    interactables: [pitProxy],
    applySky(sky) { floodLensMat.emissiveIntensity = sky.isNight ? 2.6 : sky.phase === "uwian" ? 1.45 : 0.35; },
    updateDistanceLod(camX, camZ, quality) {
      if (raceActive) { kartGroup.visible = true; return; }
      const mult = isPotatoQuality(quality) ? 0.72 : quality === "eco" ? 0.85 : 1.05;
      const dx = camX - trackCx; const dz = camZ - trackCz;
      kartGroup.visible = dx * dx + dz * dz <= radiusSq * mult * mult;
    },
    syncKartRaceFrame(frame) {
      if (!frame) {
        raceActive = false; raceKartsGroup.visible = false; pitDisplayGroup.visible = true;
        for (const m of startLightMats) { m.color.setHex(0xef4444); m.emissive.setHex(0xef4444); m.emissiveIntensity = 0.35; }
        return;
      }
      raceActive = true; kartGroup.visible = true; pitDisplayGroup.visible = false; raceKartsGroup.visible = true;
      if (frame.status === "countdown") {
        const litCount = frame.countdownSec <= 1 ? 3 : frame.countdownSec <= 2 ? 2 : 1;
        for (let i = 0; i < 3; i += 1) {
          const m = startLightMats[i]!;
          m.color.setHex(0xef4444); m.emissive.setHex(0xef4444);
          m.emissiveIntensity = i < litCount ? 2.5 : 0.2;
        }
      } else {
        for (const m of startLightMats) { m.color.setHex(0x22c55e); m.emissive.setHex(0x22c55e); m.emissiveIntensity = 2.0; }
      }
      const boostT = frame.boostActive ? 1 : frame.turboStage > 0 ? 0.55 + frame.driftCharge * 0.35 : frame.driftCharge * 0.4;
      poseRig(playerRig, frame.player.x, frame.player.z, frame.player.visualYaw, frame.player.steerAngle, frame.player.wheelSpin, boostT, frame.turboStage);
      for (let i = 0; i < rivalRigs.length; i += 1) {
        const rv = frame.rivals[i];
        if (rv) poseRig(rivalRigs[i]!, rv.x, rv.z, rv.visualYaw, rv.steerAngle, rv.wheelSpin, rv.boostActive ? 0.85 : 0, 1);
      }
    },
    getPlayerKartRig: () => playerRig,
  };
}
