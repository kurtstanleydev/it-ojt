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
  buildBiomePerimeterScenery,
  createGpTrackPropsController,
} from "@/lib/world/outdoors/karting-gp-props";
import {
  makeChevronBoardTex,
  makeGpAsphaltTex,
  makeGpCheckeredTex,
  makeGpGroundTex,
  makeGpPitGraffitiTex,
  makeGpRunoffTex,
} from "@/lib/world/outdoors/karting-gp-textures";
import type { SkyPalette } from "@/lib/world/sky";
import { createSoftRadialTexture } from "@/lib/world/three-textures";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import {
  getKartTrackSpec,
  type KartTrackId,
  type KartTrackSpec,
} from "@/lib/world/vehicles/kart-gp-tracks";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";

export interface BuiltKartGpArena {
  readonly trackId: KartTrackId;
  readonly root: THREE.Group;
  readonly syncFrame: (frame: KartRaceLiveFrame | null) => void;
  readonly applySky: (sky: SkyPalette) => void;
  readonly setQuality: (quality: WorldGraphicsQuality) => void;
  readonly dispose: () => void;
}

const SPARK_COUNT = 14;

function buildGpRibbonAndCurbs(three: typeof THREE, track: KartTrackSpec, anisotropy: number) {
  const ring = track.splinePoints;
  const count = ring.length;
  const halfW = track.trackHalfWidth;
  const curbOut = track.curbOuter;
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
    const [cr, cg, cb] = i % 2 === 0 ? track.curbColorA : track.curbColorB;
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
    map: makeGpAsphaltTex(three, track.biome, anisotropy),
    roughness: track.biome === "neon" ? 0.42 : 0.84,
    metalness: track.biome === "neon" ? 0.22 : 0.05,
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
    const off = track.wallHalfWidth + 0.46;
    tirePts.push({ x: cur.x + rxA[i]! * off * side, z: cur.z + rzA[i]! * off * side, isRed: tirePts.length % 2 === 0 });
    lastT = i;
  }
  return { trackMesh, curbMesh, tirePts };
}

function addGpPitComplexAndLandmarks(
  three: typeof THREE,
  staticGroup: THREE.Group,
  track: KartTrackSpec,
  floodLensMat: THREE.MeshStandardMaterial,
  anisotropy: number,
) {
  const ironMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const accentMat = new three.MeshLambertMaterial({ color: track.accentHex });
  const whiteMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const concreteMat = new three.MeshLambertMaterial({ color: "#64748B" });
  const slateMat = new three.MeshLambertMaterial({ color: track.biome === "heritage" ? "#A8825E" : "#334155" });
  const goldMat = new three.MeshLambertMaterial({ color: "#F59E0B" });

  // East Pit Lane Apron + Pit Wall w/ Pinoy Graffiti + 4 Pit Garages aligned 1:1 with wallHalfWidth (`104 + 8.4`)
  const apron = new three.Mesh(new three.PlaneGeometry(11.6, 52), new three.MeshLambertMaterial({ color: "#3B424F", polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  apron.rotation.x = -Math.PI / 2; apron.position.set(118.4, 0.02, 16); apron.receiveShadow = true;
  const pitWall = new three.Mesh(softBox(three, 0.58, 1.32, 48, 0.05), whiteMat);
  pitWall.position.set(113.1, 0.66, 16); pitWall.castShadow = true;
  const wallStripe = new three.Mesh(new three.BoxGeometry(0.62, 0.18, 48), accentMat);
  wallStripe.position.set(113.1, 1.18, 16);
  const pitGraf = new three.Mesh(
    new three.PlaneGeometry(24, 1.12),
    new three.MeshLambertMaterial({
      map: makeGpPitGraffitiTex(three, track.pitGraffiti, anisotropy),
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
    }),
  );
  pitGraf.rotation.y = -Math.PI / 2;
  pitGraf.position.set(112.78, 0.62, 14);
  staticGroup.add(apron, pitWall, wallStripe, pitGraf);

  for (let b = 0; b < 4; b += 1) {
    const gz = -1 + b * 11.0;
    const bay = new three.Mesh(softBox(three, 6.8, 4.4, 9.6, 0.08), slateMat);
    bay.position.set(122.6, 2.2, gz); bay.castShadow = true;
    const roof = new three.Mesh(softBox(three, 8.2, 0.28, 10.0, 0.04), whiteMat);
    roof.position.set(121.9, 4.5, gz);
    const fascia = new three.Mesh(new three.BoxGeometry(0.18, 0.54, 10.0), accentMat);
    fascia.position.set(117.8, 4.4, gz);
    staticGroup.add(bay, roof, fascia);
  }

  // Main Infield Grandstand + Winner's Podium facing East Pit Straight
  for (let t = 0; t < 4; t += 1) {
    const bench = new three.Mesh(softBox(three, 0.95, 0.48, 28, 0.04), t % 2 === 0 ? ironMat : accentMat);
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

  // Oriented Pedestrian Skybridge spanning `track.skybridgeSpot` cleanly on ALL 6 circuits!
  const sbGroup = new three.Group();
  sbGroup.position.set(track.skybridgeSpot.x, 0, track.skybridgeSpot.z);
  sbGroup.rotation.y = track.skybridgeSpot.yaw;
  for (const sx of [-8.4, 8.4] as const) {
    const tower = new three.Mesh(softBox(three, 1.5, 5.8, 1.5, 0.06), ironMat);
    tower.position.set(sx, 2.9, 0); tower.castShadow = true; sbGroup.add(tower);
  }
  const span = new three.Mesh(softBox(three, 18.2, 1.4, 1.9, 0.06), whiteMat);
  span.position.set(0, 5.5, 0); span.castShadow = true;
  const brTex = createMiniSignTexture(three, track.skybridgeTitle, track.skybridgeSub, "#0F172A", track.accentHex, anisotropy);
  const brMat = new three.MeshStandardMaterial({ map: brTex, emissive: "#FFFFFF", emissiveMap: brTex, emissiveIntensity: 0.34, roughness: 0.35 });
  const brFront = new three.Mesh(new three.PlaneGeometry(14.8, 1.12), brMat);
  brFront.position.set(0, 5.5, 0.97);
  const brBack = new three.Mesh(new three.PlaneGeometry(14.8, 1.12), brMat);
  brBack.position.set(0, 5.5, -0.97); brBack.rotation.y = Math.PI;
  sbGroup.add(span, brFront, brBack);
  staticGroup.add(sbGroup);

  // Corner Warning Chevron Boards auto-placed outside the 4 sharpest turns
  const chevTex = makeChevronBoardTex(three, anisotropy);
  const chevMat = new three.MeshLambertMaterial({ map: chevTex });
  for (const c of track.chevronSpots) {
    const board = new three.Mesh(new three.BoxGeometry(6.2, 1.35, 0.16), ironMat);
    board.position.set(c.x, 1.45, c.z); board.rotation.y = c.yaw;
    const face = new three.Mesh(new three.PlaneGeometry(5.9, 1.16), chevMat);
    face.position.set(c.x + Math.sin(c.yaw) * 0.09, 1.45, c.z + Math.cos(c.yaw) * 0.09); face.rotation.y = c.yaw;
    staticGroup.add(board, face);
  }

  // Stadium Floodlights cleanly outside the perimeter
  for (const fl of track.floodlightSpots) {
    const pole = new three.Mesh(new three.CylinderGeometry(0.15, 0.22, 10.2, 7), ironMat);
    pole.position.set(fl.x, 5.1, fl.z);
    const head = new three.Mesh(softBox(three, 1.55, 0.28, 0.6, 0.04), ironMat);
    head.position.set(fl.x, 10.25, fl.z);
    const lens = new three.Mesh(new three.PlaneGeometry(1.32, 0.45), floodLensMat);
    lens.position.set(fl.x, 10.1, fl.z); lens.rotation.x = Math.PI / 2;
    staticGroup.add(pole, head, lens);
  }
}

/** Builds a dedicated full-scale 1.0–1.15 km OJT Grand Prix Arena for any of the 6 circuits (0 idle overworld draws). */
export function buildFullScaleKartGpArena(
  three: typeof THREE,
  initialQuality: WorldGraphicsQuality,
  anisotropy: number,
  trackId: KartTrackId = "ojt-international",
): BuiltKartGpArena {
  const track = getKartTrackSpec(trackId);
  const root = new three.Group();
  const staticGroup = new three.Group();
  root.add(staticGroup);
  const dummy = new three.Object3D();

  const ground = new three.Mesh(
    new three.PlaneGeometry(760, 720),
    new three.MeshLambertMaterial({ map: makeGpGroundTex(three, track.biome, anisotropy) }),
  );
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  staticGroup.add(ground);

  const { trackMesh, curbMesh, tirePts } = buildGpRibbonAndCurbs(three, track, anisotropy);
  staticGroup.add(trackMesh, curbMesh);

  const runoffTex = makeGpRunoffTex(three, track.biome, anisotropy);
  const runoffMat = track.biome === "volcano"
    ? new three.MeshStandardMaterial({
        map: runoffTex, emissive: "#EA580C", emissiveMap: runoffTex, emissiveIntensity: 0.72, roughness: 0.45,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      })
    : new three.MeshLambertMaterial({
        map: runoffTex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      });
  for (const g of track.gravelTraps) {
    const trap = new three.Mesh(new three.PlaneGeometry(g.w, g.d), runoffMat);
    trap.rotation.order = "YXZ"; trap.rotation.y = g.rotY; trap.rotation.x = -Math.PI / 2;
    trap.position.set(g.x, 0.016, g.z); trap.receiveShadow = true;
    staticGroup.add(trap);
  }

  const sfX = track.startFinishPos.x;
  const sfZ = track.startFinishPos.z;
  const sfPlane = new three.Mesh(
    new three.PlaneGeometry(track.trackHalfWidth * 2, 1.45),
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

  const padTex = makeBoostPadTexture(three, anisotropy);
  const boostPadMat = new three.MeshStandardMaterial({
    map: padTex, emissive: "#38BDF8", emissiveMap: padTex, emissiveIntensity: 0.72, roughness: 0.35,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  for (const pad of track.boostPads) {
    const padMesh = new three.Mesh(new three.PlaneGeometry(2.9, 5.2), boostPadMat);
    padMesh.rotation.order = "YXZ"; padMesh.rotation.y = pad.yaw + Math.PI; padMesh.rotation.x = -Math.PI / 2;
    padMesh.position.set(pad.x, 0.046, pad.z);
    staticGroup.add(padMesh);
  }

  addGpStaticObstacles(three, staticGroup, track, anisotropy);

  const startLightMats = [0, 1, 2, 3, 4].map(
    () => new three.MeshStandardMaterial({ color: "#EF4444", emissive: "#EF4444", emissiveIntensity: 0.3, roughness: 0.25 }),
  );
  const gantryIron = new three.MeshLambertMaterial({ color: "#1E293B" });
  const gantryAccent = new three.MeshLambertMaterial({ color: track.accentHex });
  for (const lx of [sfX - 5.5, sfX + 5.5]) {
    const leg = new three.Mesh(new three.CylinderGeometry(0.17, 0.2, 4.8, 8), gantryIron);
    leg.position.set(lx, 2.4, sfZ); leg.castShadow = true; staticGroup.add(leg);
  }
  const beam = new three.Mesh(new three.BoxGeometry(11.6, 0.32, 0.36), gantryAccent);
  beam.position.set(sfX, 4.7, sfZ);
  const board = new three.Mesh(new three.BoxGeometry(7.8, 1.2, 0.24), gantryIron);
  board.position.set(sfX, 5.45, sfZ);
  const gTex = createMiniSignTexture(three, track.gantryTitle, track.gantrySubtitle, "#0F172A", track.accentHex, anisotropy);
  const gFace = new three.MeshStandardMaterial({ map: gTex, emissive: "#FFFFFF", emissiveMap: gTex, emissiveIntensity: 0.38, roughness: 0.35 });
  const gFront = new three.Mesh(new three.PlaneGeometry(7.6, 1.04), gFace); gFront.position.set(sfX, 5.45, sfZ + 0.13);
  const gBack = new three.Mesh(new three.PlaneGeometry(7.6, 1.04), gFace); gBack.position.set(sfX, 5.45, sfZ - 0.13); gBack.rotation.y = Math.PI;
  staticGroup.add(beam, board, gFront, gBack);
  ([-1.6, -0.8, 0, 0.8, 1.6] as const).forEach((ox, idx) => {
    const lamp = new three.Mesh(new three.SphereGeometry(0.15, 8, 8), startLightMats[idx]!);
    lamp.position.set(sfX + ox, 4.3, sfZ + 0.2); staticGroup.add(lamp);
  });

  const floodLensMat = new three.MeshStandardMaterial({ color: "#FFFDF5", emissive: "#FEF3C7", emissiveIntensity: 0.4, roughness: 0.2 });
  addGpPitComplexAndLandmarks(three, staticGroup, track, floodLensMat, anisotropy);

  optimizeStaticSubtree(three, staticGroup, {
    liveMaterials: new Set<THREE.Material>([floodLensMat, boostPadMat, ...startLightMats]),
    mergeVertexColors: true, keepRootDynamic: true, disposeReplaced: true,
  });

  // Instanced Tire Walls matching biome curb palette + Biome Perimeter Scenery + Dynamic Track Props
  const tireInst = new three.InstancedMesh(new three.CylinderGeometry(0.42, 0.44, 0.36, 10), new three.MeshLambertMaterial({ color: "#FFFFFF" }), Math.max(2, tirePts.length * 2));
  tireInst.frustumCulled = false; tireInst.receiveShadow = true;
  const colA = new three.Color().setRGB(track.curbColorA[0], track.curbColorA[1], track.curbColorA[2]);
  const colB = new three.Color().setRGB(track.curbColorB[0], track.curbColorB[1], track.curbColorB[2]);
  let ti = 0;
  for (const tp of tirePts) {
    for (let layer = 0; layer < 2; layer += 1) {
      dummy.position.set(tp.x, 0.18 + layer * 0.35, tp.z);
      dummy.rotation.set(0, layer * 0.6, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
      tireInst.setMatrixAt(ti, dummy.matrix);
      tireInst.setColorAt(ti, (layer === 0 ? tp.isRed : !tp.isRed) ? colA : colB);
      ti += 1;
    }
  }
  tireInst.instanceMatrix.needsUpdate = true;
  if (tireInst.instanceColor) tireInst.instanceColor.needsUpdate = true;
  root.add(tireInst);

  const sceneryGroup = buildBiomePerimeterScenery(three, root, track, dummy);
  const trackProps = createGpTrackPropsController(three, root, track, anisotropy, initialQuality);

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
  sceneryGroup.visible = !isPotatoQuality(quality);

  const poseRig = (
    rig: BuiltGoKartRig, x: number, y: number, z: number, yaw: number, steer: number,
    spin: number, roll: number, pitch: number, boost: number, stage: 0 | 1 | 2 | 3,
    dizzy: number, nowSec: number, idx: number,
  ) => {
    rig.group.position.set(x, 0.03 + y, z);
    rig.group.rotation.y = yaw;
    rig.bodyPivot.rotation.z = roll;
    rig.bodyPivot.rotation.x = pitch;
    rig.steerWheelPivot.rotation.z = -steer * 1.45;
    if (rig.driverHeadPivot) {
      const normalY = steer * 0.55;
      const normalZ = -steer * 0.26;
      if (dizzy > 0.005) {
        // Smoothly blend cartoon dazed figure-8 head wobble & nod with normal steering lean
        const wobbleY = Math.sin(nowSec * 10.5 + idx) * 0.58;
        const wobbleZ = Math.sin(nowSec * 14.2 + idx * 1.7) * 0.44;
        const wobbleX = Math.cos(nowSec * 11.4 + idx) * 0.24;
        rig.driverHeadPivot.rotation.y = normalY * (1 - dizzy) + wobbleY * dizzy;
        rig.driverHeadPivot.rotation.z = normalZ * (1 - dizzy) + wobbleZ * dizzy;
        rig.driverHeadPivot.rotation.x = wobbleX * dizzy;
      } else {
        rig.driverHeadPivot.rotation.y = normalY;
        rig.driverHeadPivot.rotation.z = normalZ;
        rig.driverHeadPivot.rotation.x = 0;
      }
    }
    for (let i = 0; i < rig.frontWheels.length; i += 1) { rig.frontWheels[i]!.rotation.y = steer; rig.frontWheels[i]!.rotation.x = spin; }
    for (let i = 0; i < rig.rearWheels.length; i += 1) rig.rearWheels[i]!.rotation.x = spin;
    rig.setBoostIntensity(boost, stage);
  };

  return {
    trackId: track.id,
    root,
    applySky(sky) {
      const neonNight = track.biome === "neon" || sky.isNight;
      floodLensMat.emissiveIntensity = neonNight ? 2.8 : sky.phase === "uwian" ? 1.5 : 0.35;
      boostPadMat.emissiveIntensity = neonNight ? 1.45 : 0.72;
    },
    setQuality(nextQuality) {
      quality = nextQuality;
      sceneryGroup.visible = !isPotatoQuality(quality);
      trackProps.setQuality(quality);
      if (isPotatoQuality(quality)) sparkInst.visible = false;
    },
    syncFrame(frame) {
      if (!frame) return;
      const nowSec = performance.now() * 0.001;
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
        frame.player.steerAngle, frame.player.wheelSpin, frame.player.bodyRoll, frame.player.bodyPitch,
        boostT, frame.turboStage, frame.player.dizzyIntensity, nowSec, 0,
      );
      for (let i = 0; i < rivalRigs.length; i += 1) {
        const rv = frame.rivals[i];
        const rig = rivalRigs[i]!;
        rig.group.visible = Boolean(rv);
        if (rv) poseRig(rig, rv.x, rv.hopY, rv.z, rv.visualYaw, rv.steerAngle, rv.wheelSpin, rv.bodyRoll, rv.bodyPitch, rv.boostActive ? 0.9 : 0, 1, rv.dizzyIntensity, nowSec, i + 1);
      }
      trackProps.syncFrame(frame);

      const showSparks = !isPotatoQuality(quality) && !frame.player.spinning && frame.isDrifting && frame.driftCharge > 0.14;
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
