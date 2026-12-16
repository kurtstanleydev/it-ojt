import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import { softBox } from "@/lib/world/model-geometry";
import { createMiniSignTexture } from "@/lib/world/outdoors/district-shared";
import {
  buildSculptedGoKartMesh,
  makeBoostPadTexture,
  type BuiltGoKartRig,
} from "@/lib/world/outdoors/karting-models";
import {
  addGpStaticObstacles,
  createGpTrackPropsController,
} from "@/lib/world/outdoors/karting-gp-props";
import {
  makeChevronBoardTex,
  makeGpAsphaltTex,
  makeGpCheckeredTex,
  makeGpGravelTex,
  makeGpMeadowTex,
  makeGpPitGraffitiTex,
} from "@/lib/world/outdoors/karting-gp-textures";
import type { SkyPalette } from "@/lib/world/sky";
import { createSoftRadialTexture } from "@/lib/world/three-textures";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import {
  GP_BOOST_PADS,
  GP_CURB_OUTER_M,
  GP_GRAVEL_TRAPS,
  GP_SPLINE_POINTS,
  GP_START_FINISH_POS,
  GP_TRACK_HALF_WIDTH_M,
} from "@/lib/world/vehicles/kart-gp-layout";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";

export interface BuiltKartGpArena {
  readonly root: THREE.Group;
  readonly syncFrame: (frame: KartRaceLiveFrame | null) => void;
  readonly applySky: (sky: SkyPalette) => void;
  readonly setQuality: (quality: WorldGraphicsQuality) => void;
  readonly dispose: () => void;
}

const SPARK_COUNT = 14;

function buildGpRibbonAndCurbs(three: typeof THREE, anisotropy: number) {
  const ring = GP_SPLINE_POINTS;
  const count = ring.length;
  const halfW = GP_TRACK_HALF_WIDTH_M;
  const curbOut = GP_CURB_OUTER_M;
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
    const k = i % count; const p = ring[k]!; const v = arcA[i]! * 0.22;
    pos.push(p.x - rxA[k]! * halfW, 0.03, p.z - rzA[k]! * halfW, p.x + rxA[k]! * halfW, 0.03, p.z + rzA[k]! * halfW);
    norm.push(0, 1, 0, 0, 1, 0); uvs.push(0, v, 1, v);
    if (i < count) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }

  const cPos: number[] = []; const cNorm: number[] = []; const cCol: number[] = []; const cIdx: number[] = [];
  let cv = 0;
  for (let i = 0; i < count; i += 1) {
    const nxt = (i + 1) % count;
    if (Math.max(turnA[i]!, turnA[nxt]!) < 0.024) continue;
    const [p0, p1] = [ring[i]!, ring[nxt]!];
    const [cr, cg, cb] = i % 2 === 0 ? [0.86, 0.14, 0.14] : [0.97, 0.98, 0.99];
    for (const s of [-1, 1] as const) {
      const a0 = (halfW + 0.02) * s; const b0 = curbOut * s;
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
  const trackMesh = new three.Mesh(trackGeo, new three.MeshStandardMaterial({
    map: makeGpAsphaltTex(three, anisotropy), roughness: 0.84, metalness: 0.05,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  trackMesh.receiveShadow = true;

  const curbGeo = new three.BufferGeometry();
  curbGeo.setAttribute("position", new three.Float32BufferAttribute(cPos, 3));
  curbGeo.setAttribute("normal", new three.Float32BufferAttribute(cNorm, 3));
  curbGeo.setAttribute("color", new three.Float32BufferAttribute(cCol, 3));
  curbGeo.setIndex(cIdx);
  const curbMesh = new three.Mesh(curbGeo, new three.MeshLambertMaterial({
    vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  }));
  curbMesh.receiveShadow = true;

  const tirePts: Array<{ x: number; z: number; isRed: boolean }> = [];
  let lastT = -3;
  for (let i = 0; i < count; i += 1) {
    if (i - lastT < 2 || turnA[i]! < 0.036) continue;
    const prev = ring[(i - 1 + count) % count]!; const cur = ring[i]!; const nxt = ring[(i + 1) % count]!;
    const cross = (cur.x - prev.x) * (nxt.z - cur.z) - (cur.z - prev.z) * (nxt.x - cur.x);
    const side = cross >= 0 ? -1 : 1;
    const off = GP_CURB_OUTER_M + 1.85;
    tirePts.push({ x: cur.x + rxA[i]! * off * side, z: cur.z + rzA[i]! * off * side, isRed: tirePts.length % 2 === 0 });
    lastT = i;
  }
  return { trackMesh, curbMesh, tirePts };
}

function addGpPitComplexAndLandmarks(
  three: typeof THREE, staticGroup: THREE.Group, floodLensMat: THREE.MeshStandardMaterial, anisotropy: number,
) {
  const ironMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const redMat = new three.MeshLambertMaterial({ color: "#DC2626" });
  const whiteMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const concreteMat = new three.MeshLambertMaterial({ color: "#64748B" });
  const slateMat = new three.MeshLambertMaterial({ color: "#334155" });
  const goldMat = new three.MeshLambertMaterial({ color: "#F59E0B" });

  // East Pit Lane Apron + Pit Wall w/ Pinoy Graffiti + 4 Pit Garages flanking x = 104
  const apron = new three.Mesh(new three.PlaneGeometry(13, 52), new three.MeshLambertMaterial({ color: "#3B424F", polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  apron.rotation.x = -Math.PI / 2; apron.position.set(116.8, 0.02, 16); apron.receiveShadow = true;
  const pitWall = new three.Mesh(softBox(three, 0.58, 1.32, 48, 0.05), whiteMat);
  pitWall.position.set(110.6, 0.66, 16); pitWall.castShadow = true;
  const wallStripe = new three.Mesh(new three.BoxGeometry(0.62, 0.18, 48), redMat);
  wallStripe.position.set(110.6, 1.18, 16);
  // Pinoy street graffiti decal painted on track-facing West face (-X) of the Pit Wall!
  const pitGraf = new three.Mesh(
    new three.PlaneGeometry(24, 1.12),
    new three.MeshLambertMaterial({
      map: makeGpPitGraffitiTex(three, anisotropy),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
  );
  pitGraf.rotation.y = -Math.PI / 2;
  pitGraf.position.set(110.28, 0.62, 14);
  staticGroup.add(apron, pitWall, wallStripe, pitGraf);

  for (let b = 0; b < 4; b += 1) {
    const gz = -1 + b * 11.0;
    const bay = new three.Mesh(softBox(three, 6.8, 4.4, 9.6, 0.08), slateMat);
    bay.position.set(121.2, 2.2, gz); bay.castShadow = true;
    const roof = new three.Mesh(softBox(three, 8.2, 0.28, 10.0, 0.04), whiteMat);
    roof.position.set(120.5, 4.5, gz);
    const fascia = new three.Mesh(new three.BoxGeometry(0.18, 0.54, 10.0), redMat);
    fascia.position.set(116.4, 4.4, gz);
    staticGroup.add(bay, roof, fascia);
  }

  // Main Infield Grandstand + Winner's Podium facing East Pit Straight (x = 91.5, z = 14)
  for (let t = 0; t < 4; t += 1) {
    const bench = new three.Mesh(softBox(three, 0.95, 0.48, 28, 0.04), t % 2 === 0 ? ironMat : redMat);
    bench.position.set(91.4 - t * 0.98, 0.26 + t * 0.5, 14); bench.castShadow = true;
    staticGroup.add(bench);
  }
  const standRoof = new three.Mesh(softBox(three, 5.2, 0.18, 29, 0.04), whiteMat);
  standRoof.position.set(89.8, 4.8, 14); standRoof.rotation.z = -0.1; standRoof.castShadow = true;
  staticGroup.add(standRoof);
  for (const pz of [0.5, 14, 27.5]) {
    const post = new three.Mesh(new three.CylinderGeometry(0.13, 0.15, 4.8, 8), ironMat);
    post.position.set(88.2, 2.4, pz); staticGroup.add(post);
  }
  const p1 = new three.Mesh(softBox(three, 1.5, 1.05, 1.6, 0.04), goldMat); p1.position.set(93.8, 0.52, -3.5);
  const p2 = new three.Mesh(softBox(three, 1.35, 0.75, 1.4, 0.04), whiteMat); p2.position.set(93.8, 0.38, -5.1);
  const p3 = new three.Mesh(softBox(three, 1.35, 0.5, 1.4, 0.04), concreteMat); p3.position.set(93.8, 0.25, -1.9);
  staticGroup.add(p1, p2, p3);

  // Overhead Pedestrian Skybridge spanning the 165m South Turbo Chute (x = -4, z = 114)
  for (const bz of [105.5, 122.5]) {
    const tower = new three.Mesh(softBox(three, 1.5, 5.8, 1.5, 0.06), ironMat);
    tower.position.set(-4, 2.9, bz); tower.castShadow = true; staticGroup.add(tower);
  }
  const span = new three.Mesh(softBox(three, 1.9, 1.4, 18.2, 0.06), whiteMat);
  span.position.set(-4, 5.5, 114); span.castShadow = true;
  const brTex = createMiniSignTexture(three, "OJT GRAND PRIX · 1.1KM", "SECTOR 2 · TURBO CHUTE", "#0F172A", "#38BDF8", anisotropy);
  const brMat = new three.MeshStandardMaterial({ map: brTex, emissive: "#FFFFFF", emissiveMap: brTex, emissiveIntensity: 0.28, roughness: 0.35 });
  const brWest = new three.Mesh(new three.PlaneGeometry(14.8, 1.12), brMat);
  brWest.position.set(-4.97, 5.5, 114); brWest.rotation.y = -Math.PI / 2;
  const brEast = new three.Mesh(new three.PlaneGeometry(14.8, 1.12), brMat);
  brEast.position.set(-3.03, 5.5, 114); brEast.rotation.y = Math.PI / 2;
  staticGroup.add(span, brWest, brEast);

  // Corner Warning Chevron Boards at Turn 1, NW Hairpin, South Sweeper & Parabolica
  const chevTex = makeChevronBoardTex(three, anisotropy);
  const chevMat = new three.MeshLambertMaterial({ map: chevTex });
  for (const [cx, cz, ry] of [
    [101, -114, -0.58], [-173, -58, 1.55], [-157, 92, 1.12], [122, 82, -2.35],
  ] as const) {
    const board = new three.Mesh(new three.BoxGeometry(6.2, 1.35, 0.16), ironMat);
    board.position.set(cx, 1.45, cz); board.rotation.y = ry;
    const face = new three.Mesh(new three.PlaneGeometry(5.9, 1.16), chevMat);
    face.position.set(cx + Math.sin(ry) * 0.09, 1.45, cz + Math.cos(ry) * 0.09); face.rotation.y = ry;
    staticGroup.add(board, face);
  }

  // 10 Stadium Floodlights around the 1.1km perimeter
  for (const [fx, fz] of [
    [114, -50], [114, 52], [44, -142], [-46, -138], [-154, -118],
    [-174, -36], [-156, 94], [-60, 134], [48, 132], [114, 108],
  ] as const) {
    const pole = new three.Mesh(new three.CylinderGeometry(0.15, 0.22, 10.2, 7), ironMat);
    pole.position.set(fx, 5.1, fz);
    const head = new three.Mesh(softBox(three, 1.55, 0.28, 0.6, 0.04), ironMat);
    head.position.set(fx, 10.25, fz);
    const lens = new three.Mesh(new three.PlaneGeometry(1.32, 0.45), floodLensMat);
    lens.position.set(fx, 10.1, fz); lens.rotation.x = Math.PI / 2;
    staticGroup.add(pole, head, lens);
  }
}

function buildPerimeterTrees(three: typeof THREE, parent: THREE.Group, dummy: THREE.Object3D): THREE.Group {
  const treeGroup = new three.Group();
  const coords: Array<readonly [number, number, number]> = [];
  for (let i = 0; i < 64; i += 1) {
    const a = (i / 64) * Math.PI * 2;
    const r = i % 2 === 0 ? 1.04 : 1.18;
    const x = -22 + Math.cos(a) * 184 * r;
    const z = 4 + Math.sin(a) * 162 * r;
    const nearGravel = GP_GRAVEL_TRAPS.some((g) => Math.hypot(x - g.x, z - g.z) < Math.max(g.w, g.d) * 0.65 + 5);
    const nearTrack = GP_SPLINE_POINTS.some((p) => Math.hypot(x - p.x, z - p.z) < 16);
    if (nearGravel || nearTrack) continue;
    coords.push([x, z, 0.95 + (i % 4) * 0.18]);
  }
  const trunks = new three.InstancedMesh(new three.CylinderGeometry(0.26, 0.38, 3.6, 7), new three.MeshLambertMaterial({ color: "#7C4A2D" }), coords.length);
  const crowns = new three.InstancedMesh(new three.ConeGeometry(2.6, 5.4, 7), new three.MeshLambertMaterial({ color: "#2D7A3E" }), coords.length);
  trunks.frustumCulled = false; crowns.frustumCulled = false;
  coords.forEach(([x, z, sc], i) => {
    dummy.position.set(x, 1.8 * sc, z); dummy.rotation.set(0, i * 0.7, 0); dummy.scale.setScalar(sc); dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 4.9 * sc, z); dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
  });
  trunks.instanceMatrix.needsUpdate = true; crowns.instanceMatrix.needsUpdate = true;
  treeGroup.add(trunks, crowns);
  parent.add(treeGroup);
  return treeGroup;
}

/** Dedicated full-scale (~1.1km, 9.4m wide) OJT Grand Prix Arena mounted lazily when racing (0 idle overworld draws). */
export function buildFullScaleKartGpArena(
  three: typeof THREE, initialQuality: WorldGraphicsQuality, anisotropy: number,
): BuiltKartGpArena {
  const root = new three.Group();
  const staticGroup = new three.Group();
  root.add(staticGroup);
  const dummy = new three.Object3D();

  const ground = new three.Mesh(
    new three.PlaneGeometry(720, 680),
    new three.MeshLambertMaterial({ map: makeGpMeadowTex(three, anisotropy) }),
  );
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  staticGroup.add(ground);

  const { trackMesh, curbMesh, tirePts } = buildGpRibbonAndCurbs(three, anisotropy);
  staticGroup.add(trackMesh, curbMesh);

  const gravelMat = new three.MeshLambertMaterial({
    map: makeGpGravelTex(three, anisotropy), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  for (const g of GP_GRAVEL_TRAPS) {
    const trap = new three.Mesh(new three.PlaneGeometry(g.w, g.d), gravelMat);
    trap.rotation.order = "YXZ"; trap.rotation.y = g.rotY; trap.rotation.x = -Math.PI / 2;
    trap.position.set(g.x, 0.016, g.z); trap.receiveShadow = true;
    staticGroup.add(trap);
  }

  // Start/Finish Checkered Line, 4 F1 Staggered Grid Boxes & 5-Light Overhead Gantry at (104, 24)
  const sfX = GP_START_FINISH_POS.x;
  const sfZ = GP_START_FINISH_POS.z;
  const sfPlane = new three.Mesh(
    new three.PlaneGeometry(GP_TRACK_HALF_WIDTH_M * 2, 1.45),
    new three.MeshLambertMaterial({ map: makeGpCheckeredTex(three, anisotropy), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
  );
  sfPlane.rotation.x = -Math.PI / 2; sfPlane.position.set(sfX, 0.045, sfZ);
  staticGroup.add(sfPlane);

  const gridMat = new three.MeshLambertMaterial({ color: "#F8FAFC", polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  for (const [gxOff, gzOff] of [[-1.9, 3.6], [1.9, 6.9], [-1.9, 10.2], [1.9, 13.5]] as const) {
    const bar = new three.Mesh(new three.PlaneGeometry(1.95, 0.18), gridMat);
    bar.rotation.x = -Math.PI / 2; bar.position.set(sfX + gxOff, 0.045, sfZ + gzOff);
    staticGroup.add(bar);
  }

  // 6 Forward-Facing Glowing Turbo Boost Pads
  const padTex = makeBoostPadTexture(three, anisotropy);
  const boostPadMat = new three.MeshStandardMaterial({
    map: padTex, emissive: "#38BDF8", emissiveMap: padTex, emissiveIntensity: 0.72, roughness: 0.35,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  for (const pad of GP_BOOST_PADS) {
    const padMesh = new three.Mesh(new three.PlaneGeometry(2.9, 5.2), boostPadMat);
    padMesh.rotation.order = "YXZ"; padMesh.rotation.y = pad.yaw + Math.PI; padMesh.rotation.x = -Math.PI / 2;
    padMesh.position.set(pad.x, 0.046, pad.z);
    staticGroup.add(padMesh);
  }

  // 2 Jump Ramps & 5 Oil Slicks batched cleanly into staticGroup
  addGpStaticObstacles(three, staticGroup, anisotropy);

  const startLightMats = [0, 1, 2, 3, 4].map(
    () => new three.MeshStandardMaterial({ color: "#EF4444", emissive: "#EF4444", emissiveIntensity: 0.3, roughness: 0.25 }),
  );
  const gantryIron = new three.MeshLambertMaterial({ color: "#1E293B" });
  const gantryRed = new three.MeshLambertMaterial({ color: "#DC2626" });
  for (const lx of [sfX - 5.5, sfX + 5.5]) {
    const leg = new three.Mesh(new three.CylinderGeometry(0.17, 0.2, 4.8, 8), gantryIron);
    leg.position.set(lx, 2.4, sfZ); leg.castShadow = true; staticGroup.add(leg);
  }
  const beam = new three.Mesh(new three.BoxGeometry(11.6, 0.32, 0.36), gantryRed);
  beam.position.set(sfX, 4.7, sfZ);
  const board = new three.Mesh(new three.BoxGeometry(7.8, 1.2, 0.24), gantryIron);
  board.position.set(sfX, 5.45, sfZ);
  const gTex = createMiniSignTexture(three, "OJT GRAND PRIX CIRCUIT", "1.1KM CHAMPIONSHIP · 3 LAPS", "#0F172A", "#EF4444", anisotropy);
  const gFace = new three.MeshStandardMaterial({ map: gTex, emissive: "#FFFFFF", emissiveMap: gTex, emissiveIntensity: 0.34, roughness: 0.35 });
  const gFront = new three.Mesh(new three.PlaneGeometry(7.6, 1.04), gFace); gFront.position.set(sfX, 5.45, sfZ + 0.13);
  const gBack = new three.Mesh(new three.PlaneGeometry(7.6, 1.04), gFace); gBack.position.set(sfX, 5.45, sfZ - 0.13); gBack.rotation.y = Math.PI;
  staticGroup.add(beam, board, gFront, gBack);
  ([-1.6, -0.8, 0, 0.8, 1.6] as const).forEach((ox, idx) => {
    const lamp = new three.Mesh(new three.SphereGeometry(0.15, 8, 8), startLightMats[idx]!);
    lamp.position.set(sfX + ox, 4.3, sfZ + 0.2); staticGroup.add(lamp);
  });

  const floodLensMat = new three.MeshStandardMaterial({ color: "#FFFDF5", emissive: "#FEF3C7", emissiveIntensity: 0.4, roughness: 0.2 });
  addGpPitComplexAndLandmarks(three, staticGroup, floodLensMat, anisotropy);

  optimizeStaticSubtree(three, staticGroup, {
    liveMaterials: new Set<THREE.Material>([floodLensMat, boostPadMat, ...startLightMats]),
    mergeVertexColors: true, keepRootDynamic: true, disposeReplaced: true,
  });

  // Instanced Red/White Tire Walls, Perimeter Trees & Dynamic Track Props (Cones, `?` Boxes, Bananas, Shells, Shields)
  const tireInst = new three.InstancedMesh(new three.CylinderGeometry(0.42, 0.44, 0.36, 10), new three.MeshLambertMaterial({ color: "#FFFFFF" }), tirePts.length * 2);
  tireInst.frustumCulled = false; tireInst.receiveShadow = true;
  const redCol = new three.Color("#DC2626"); const whiteCol = new three.Color("#F8FAFC");
  let ti = 0;
  for (const tp of tirePts) {
    for (let layer = 0; layer < 2; layer += 1) {
      dummy.position.set(tp.x, 0.18 + layer * 0.35, tp.z);
      dummy.rotation.set(0, layer * 0.6, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
      tireInst.setMatrixAt(ti, dummy.matrix);
      tireInst.setColorAt(ti, (layer === 0 ? tp.isRed : !tp.isRed) ? redCol : whiteCol);
      ti += 1;
    }
  }
  tireInst.instanceMatrix.needsUpdate = true;
  if (tireInst.instanceColor) tireInst.instanceColor.needsUpdate = true;
  root.add(tireInst);
  const treeGroup = buildPerimeterTrees(three, root, dummy);
  const trackProps = createGpTrackPropsController(three, root, anisotropy);

  const sharedShadow = createSoftRadialTexture(three, "rgba(10,14,22,0.58)", "rgba(10,14,22,0)");
  const playerRig = buildSculptedGoKartMesh(three, "#EF4444", "#FFFFFF", "01", true, anisotropy, sharedShadow);
  const rivalRigs: BuiltGoKartRig[] = [
    buildSculptedGoKartMesh(three, "#2563EB", "#38BDF8", "07", true, anisotropy, sharedShadow),
    buildSculptedGoKartMesh(three, "#F59E0B", "#111827", "12", true, anisotropy, sharedShadow),
    buildSculptedGoKartMesh(three, "#10B981", "#ECFDF5", "23", true, anisotropy, sharedShadow),
  ];
  const sparkMat = new three.MeshBasicMaterial({ color: "#38BDF8", transparent: true, opacity: 0.9 });
  const sparkInst = new three.InstancedMesh(new three.BoxGeometry(0.06, 0.06, 0.28), sparkMat, SPARK_COUNT);
  sparkInst.frustumCulled = false; sparkInst.visible = false;
  root.add(playerRig.group, rivalRigs[0]!.group, rivalRigs[1]!.group, rivalRigs[2]!.group, sparkInst);

  let quality = initialQuality;
  treeGroup.visible = !isPotatoQuality(quality);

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
    root,
    applySky(sky) {
      floodLensMat.emissiveIntensity = sky.isNight ? 2.8 : sky.phase === "uwian" ? 1.5 : 0.35;
      boostPadMat.emissiveIntensity = sky.isNight ? 1.45 : 0.72;
    },
    setQuality(nextQuality) {
      quality = nextQuality;
      treeGroup.visible = !isPotatoQuality(quality);
      if (isPotatoQuality(quality)) sparkInst.visible = false;
    },
    syncFrame(frame) {
      if (!frame) return;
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
      const boostT = frame.boostActive ? 1 : frame.turboStage > 0 ? 0.54 + frame.driftCharge * 0.42 : frame.driftCharge * 0.38;
      poseRig(
        playerRig, frame.player.x, frame.player.hopY, frame.player.z, frame.player.visualYaw,
        frame.player.steerAngle, frame.player.wheelSpin, frame.player.bodyRoll, frame.player.bodyPitch, boostT, frame.turboStage,
      );
      for (let i = 0; i < rivalRigs.length; i += 1) {
        const rv = frame.rivals[i];
        const rig = rivalRigs[i]!;
        rig.group.visible = Boolean(rv);
        if (rv) poseRig(rig, rv.x, rv.hopY, rv.z, rv.visualYaw, rv.steerAngle, rv.wheelSpin, rv.bodyRoll, rv.bodyPitch, rv.boostActive ? 0.9 : 0, 1);
      }
      trackProps.syncFrame(frame);

      const showSparks = !isPotatoQuality(quality) && frame.isDrifting && frame.driftCharge > 0.14;
      sparkInst.visible = showSparks;
      if (showSparks) {
        sparkMat.color.setHex(frame.turboStage === 3 ? 0xc084fc : frame.turboStage === 2 ? 0xf97316 : frame.turboStage === 1 ? 0x38bdf8 : 0xfef08a);
        const now = performance.now() * 0.018;
        const sinY = Math.sin(frame.player.visualYaw); const cosY = Math.cos(frame.player.visualYaw);
        for (let i = 0; i < SPARK_COUNT; i += 1) {
          const side = i % 2 === 0 ? -0.58 : 0.58;
          const phase = (now + i * 0.73) % 1;
          const lx = side + Math.sin(i * 4.1) * phase * 0.35;
          const lz = -0.62 - phase * 1.25;
          const ly = 0.08 + phase * (0.28 + frame.turboStage * 0.11);
          dummy.position.set(frame.player.x + lx * cosY + lz * sinY, ly, frame.player.z - lx * sinY + lz * cosY);
          dummy.rotation.set(-0.25, frame.player.visualYaw + (i % 2 === 0 ? -0.18 : 0.18), 0);
          dummy.scale.setScalar(Math.max(0.1, (1 - phase) * (0.72 + frame.turboStage * 0.25)));
          dummy.updateMatrix();
          sparkInst.setMatrixAt(i, dummy.matrix);
        }
        sparkInst.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      disposeObject3DTree(three, root);
    },
  };
}
