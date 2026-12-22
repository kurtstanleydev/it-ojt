import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import { addGpAdventureSetpieces } from "@/lib/world/outdoors/karting-gp-adventure";
import {
  addGpPitComplexAndLandmarks,
  addGpStartGantryStructure,
} from "@/lib/world/outdoors/karting-gp-arena-structures";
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
  makeGpAsphaltTex,
  makeGpCheckeredTex,
  makeGpGroundTex,
  makeGpRunoffTex,
} from "@/lib/world/outdoors/karting-gp-textures";
import type { SkyPalette } from "@/lib/world/sky";
import { createAsphaltBumpTexture, createSoftRadialTexture } from "@/lib/world/three-textures";
import { disposeObject3DTree, enableInstancedFrustumCulling } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import {
  getKartTrackSpec,
  type KartTrackId,
  type KartTrackSpec,
} from "@/lib/world/vehicles/kart-gp-tracks";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";
import {
  getKartChassisSpec,
  KART_CHASSIS_IDS,
  type KartChassisId,
} from "@/lib/world/vehicles/kart-roster";
import { getWinnerPoseFromFrame } from "@/lib/world/vehicles/kart-winner-montage";

export interface BuiltKartGpArena {
  readonly trackId: KartTrackId;
  readonly kartId: KartChassisId;
  readonly root: THREE.Group;
  readonly syncFrame: (frame: KartRaceLiveFrame | null) => void;
  readonly applySky: (sky: SkyPalette) => void;
  readonly setQuality: (quality: WorldGraphicsQuality) => void;
  readonly dispose: () => void;
}

const SPARK_COUNT = 14;
const CONFETTI_COUNT = 44;
const START_LIGHT_OFFSETS = [-1.6, -0.8, 0, 0.8, 1.6] as const;

function buildGpRibbonAndCurbs(three: typeof THREE, track: KartTrackSpec, anisotropy: number) {
  const ring = track.splinePoints;
  const count = ring.length;
  const ys = track.loop.pointsY;
  const hws = track.loop.halfWidths;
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
  const wallPos: number[] = []; const wallNorm: number[] = []; const wallIdx: number[] = [];
  let wv = 0;
  for (let i = 0; i <= count; i += 1) {
    const k = i % count; const p = ring[k]!; const v = arcA[i]! * 0.19;
    const py = ys[k] ?? 0; const hw = hws[k] ?? track.trackHalfWidth;
    pos.push(p.x - rxA[k]! * hw, py + 0.03, p.z - rzA[k]! * hw, p.x + rxA[k]! * hw, py + 0.03, p.z + rzA[k]! * hw);
    norm.push(0, 1, 0, 0, 1, 0); uvs.push(0, v, 1, v);
    if (i < count) {
      idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      const nxt = (i + 1) % count;
      const py2 = ys[nxt] ?? 0;
      if (py > 0.25 || py2 > 0.25) {
        const hw2 = hws[nxt] ?? track.trackHalfWidth;
        const p2 = ring[nxt]!;
        const railH = 0.88;
        for (const s of [-1, 1] as const) {
          const edge0 = hw + 0.72;
          const edge1 = hw2 + 0.72;
          const x0 = p.x + rxA[k]! * edge0 * s; const z0 = p.z + rzA[k]! * edge0 * s;
          const x1 = p2.x + rxA[nxt]! * edge1 * s; const z1 = p2.z + rzA[nxt]! * edge1 * s;
          // Outer viaduct skirt + raised 0.88m safety parapet guardrail (both faces visible from track!)
          wallPos.push(x0, py + railH, z0, x0, 0, z0, x1, py2 + railH, z1, x1, 0, z1);
          for (let q = 0; q < 4; q += 1) wallNorm.push(rxA[k]! * s, 0, rzA[k]! * s);
          wallIdx.push(...(s > 0 ? [wv, wv + 1, wv + 2, wv + 1, wv + 3, wv + 2] : [wv, wv + 2, wv + 1, wv + 1, wv + 2, wv + 3]));
          wv += 4;
          // Inner facing guardrail wall facing inward toward the asphalt so drivers clearly see bridge boundaries
          wallPos.push(x0, py + railH, z0, x0, py + 0.02, z0, x1, py2 + railH, z1, x1, py2 + 0.02, z1);
          for (let q = 0; q < 4; q += 1) wallNorm.push(-rxA[k]! * s, 0, -rzA[k]! * s);
          wallIdx.push(...(s > 0 ? [wv, wv + 2, wv + 1, wv + 1, wv + 2, wv + 3] : [wv, wv + 1, wv + 2, wv + 1, wv + 3, wv + 2]));
          wv += 4;
        }
      }
    }
  }

  const cPos: number[] = []; const cNorm: number[] = []; const cCol: number[] = []; const cIdx: number[] = [];
  let cv = 0;
  for (let i = 0; i < count; i += 1) {
    const nxt = (i + 1) % count;
    if (Math.max(turnA[i]!, turnA[nxt]!) < 0.022) continue;
    const [p0, p1] = [ring[i]!, ring[nxt]!];
    const [y0, y1] = [ys[i] ?? 0, ys[nxt] ?? 0];
    const [hw0, hw1] = [hws[i] ?? track.trackHalfWidth, hws[nxt] ?? track.trackHalfWidth];
    const [cr, cg, cb] = i % 2 === 0 ? track.curbColorA : track.curbColorB;
    for (const s of [-1, 1] as const) {
      const a0 = (hw0 + 0.02) * s; const b0 = (hw0 + 0.65) * s;
      const a1 = (hw1 + 0.02) * s; const b1 = (hw1 + 0.65) * s;
      cPos.push(
        p0.x + rxA[i]! * a0, y0 + 0.038, p0.z + rzA[i]! * a0, p0.x + rxA[i]! * b0, y0 + 0.038, p0.z + rzA[i]! * b0,
        p1.x + rxA[nxt]! * a1, y1 + 0.038, p1.z + rzA[nxt]! * a1, p1.x + rxA[nxt]! * b1, y1 + 0.038, p1.z + rzA[nxt]! * b1,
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
  const trackBump = createAsphaltBumpTexture(three, anisotropy);
  trackBump.wrapS = three.RepeatWrapping;
  trackBump.wrapT = three.RepeatWrapping;
  const trackMesh = new three.Mesh(trackGeo, new three.MeshStandardMaterial({
    map: makeGpAsphaltTex(three, track.biome, anisotropy),
    bumpMap: trackBump,
    bumpScale: track.biome === "neon" ? 0.012 : 0.024,
    roughness: track.biome === "neon" ? 0.4 : 0.82,
    metalness: track.biome === "neon" ? 0.24 : 0.05,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  trackMesh.receiveShadow = true;

  let viaductMesh: THREE.Mesh | null = null;
  if (wallPos.length > 0) {
    const wGeo = new three.BufferGeometry();
    wGeo.setAttribute("position", new three.Float32BufferAttribute(wallPos, 3));
    wGeo.setAttribute("normal", new three.Float32BufferAttribute(wallNorm, 3));
    wGeo.setIndex(wallIdx);
    const vColor = track.biome === "neon" ? "#334155" : track.biome === "volcano" ? "#57413D" : "#7C8BA1";
    viaductMesh = new three.Mesh(wGeo, new three.MeshLambertMaterial({ color: vColor }));
  }

  const curbGeo = new three.BufferGeometry();
  curbGeo.setAttribute("position", new three.Float32BufferAttribute(cPos, 3));
  curbGeo.setAttribute("normal", new three.Float32BufferAttribute(cNorm, 3));
  curbGeo.setAttribute("color", new three.Float32BufferAttribute(cCol, 3));
  curbGeo.setIndex(cIdx);
  const curbMesh = new three.Mesh(curbGeo, new three.MeshLambertMaterial({
    vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  }));
  curbMesh.receiveShadow = true;

  const tirePts: Array<{ x: number; y: number; z: number; isRed: boolean }> = [];
  let lastT = -3;
  for (let i = 0; i < count; i += 1) {
    if (i - lastT < 2 || turnA[i]! < 0.032 || (ys[i] ?? 0) > 0.35) continue;
    const prev = ring[(i - 1 + count) % count]!; const cur = ring[i]!; const nxt = ring[(i + 1) % count]!;
    const cross = (cur.x - prev.x) * (nxt.z - cur.z) - (cur.z - prev.z) * (nxt.x - cur.x);
    const side = cross >= 0 ? -1 : 1;
    const off = (hws[i] ?? track.trackHalfWidth) + 2.8;
    tirePts.push({ x: cur.x + rxA[i]! * off * side, y: 0, z: cur.z + rzA[i]! * off * side, isRed: tirePts.length % 2 === 0 });
    lastT = i;
  }
  return { trackMesh, viaductMesh, curbMesh, tirePts };
}

/** Builds a full-scale 1.5–1.95 km, 12.4m wide OJT Grand Prix Arena for any of the 8 circuits. */
export function buildFullScaleKartGpArena(
  three: typeof THREE,
  initialQuality: WorldGraphicsQuality,
  anisotropy: number,
  trackId: KartTrackId = "ojt-international",
  kartId: KartChassisId = "apex-f1",
): BuiltKartGpArena {
  const track = getKartTrackSpec(trackId);
  const root = new three.Group();
  const staticGroup = new three.Group();
  root.add(staticGroup);
  const dummy = new three.Object3D();

  // Enlarged ground plane (1120 × 1080) centered cleanly beneath the expanded 1.5–1.85 km circuits
  const ground = new three.Mesh(
    new three.PlaneGeometry(1120, 1080),
    new three.MeshLambertMaterial({ map: makeGpGroundTex(three, track.biome, anisotropy) }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(-90, 0, 0);
  ground.receiveShadow = true;
  staticGroup.add(ground);

  const { trackMesh, viaductMesh, curbMesh, tirePts } = buildGpRibbonAndCurbs(three, track, anisotropy);
  staticGroup.add(trackMesh, curbMesh);
  if (viaductMesh) staticGroup.add(viaductMesh);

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
    new three.PlaneGeometry(track.trackHalfWidth * 2, 1.55),
    new three.MeshLambertMaterial({ map: makeGpCheckeredTex(three, anisotropy), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
  );
  sfPlane.rotation.x = -Math.PI / 2; sfPlane.position.set(sfX, 0.045, sfZ);
  staticGroup.add(sfPlane);

  // Widened staggered 6-Kart F1 U-shaped starting grid boxes matching `createInitialRivals` (±3.2m lanes)
  const gridMat = new three.MeshLambertMaterial({ color: "#F8FAFC", polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  for (const [gxOff, gzOff] of [[-3.2, 3.8], [3.2, 7.0], [-3.2, 10.2], [3.2, 13.4], [-3.2, 16.6], [3.2, 19.8]] as const) {
    const bar = new three.Mesh(new three.PlaneGeometry(2.2, 0.2), gridMat);
    bar.rotation.x = -Math.PI / 2; bar.position.set(sfX + gxOff, 0.045, sfZ + gzOff);
    staticGroup.add(bar);
    for (const side of [-1.02, 1.02] as const) {
      const tick = new three.Mesh(new three.PlaneGeometry(0.16, 1.05), gridMat);
      tick.rotation.x = -Math.PI / 2;
      tick.position.set(sfX + gxOff + side, 0.045, sfZ + gzOff + 0.56);
      staticGroup.add(tick);
    }
  }

  const padTex = makeBoostPadTexture(three, anisotropy);
  const boostPadMat = new three.MeshStandardMaterial({
    map: padTex, emissive: "#38BDF8", emissiveMap: padTex, emissiveIntensity: 0.72, roughness: 0.35,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  });
  for (const pad of track.boostPads) {
    const padMesh = new three.Mesh(new three.PlaneGeometry(3.2, 5.4), boostPadMat);
    padMesh.rotation.order = "YXZ"; padMesh.rotation.y = pad.yaw + Math.PI; padMesh.rotation.x = -Math.PI / 2;
    padMesh.position.set(pad.x, (pad.y ?? 0) + 0.046, pad.z);
    staticGroup.add(padMesh);
  }

  addGpStaticObstacles(three, staticGroup, track, anisotropy);
  addGpAdventureSetpieces(three, staticGroup, track);
  const { lightY, lightZ } = addGpStartGantryStructure(three, staticGroup, track, anisotropy);

  const floodLensMat = new three.MeshStandardMaterial({ color: "#FFFDF5", emissive: "#FEF3C7", emissiveIntensity: 0.4, roughness: 0.2 });
  addGpPitComplexAndLandmarks(three, staticGroup, track, floodLensMat, anisotropy);

  optimizeStaticSubtree(three, staticGroup, {
    liveMaterials: new Set<THREE.Material>([floodLensMat, boostPadMat]),
    mergeVertexColors: true, keepRootDynamic: true, disposeReplaced: true,
  });

  // Single 1-draw InstancedMesh for all 5 F1 Start Lights (updated via `setColorAt`, saving 4 draw calls!)
  const startLightInst = new three.InstancedMesh(
    new three.SphereGeometry(0.17, 8, 8),
    new three.MeshBasicMaterial({ color: "#FFFFFF", toneMapped: false }),
    5,
  );
  const lightLitRed = new three.Color(0xff2424);
  const lightDimRed = new three.Color(0x450a0a);
  const lightGreen = new three.Color(0x22ff66);
  for (let i = 0; i < 5; i += 1) {
    dummy.position.set(sfX + START_LIGHT_OFFSETS[i]!, lightY, lightZ);
    dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    startLightInst.setMatrixAt(i, dummy.matrix);
    startLightInst.setColorAt(i, lightDimRed);
  }
  startLightInst.instanceMatrix.needsUpdate = true;
  if (startLightInst.instanceColor) startLightInst.instanceColor.needsUpdate = true;
  enableInstancedFrustumCulling(startLightInst);
  root.add(startLightInst);

  // Frustum-culled Instanced Tire Walls matching biome curb palette
  const tireInst = new three.InstancedMesh(new three.CylinderGeometry(0.44, 0.46, 0.38, 10), new three.MeshLambertMaterial({ color: "#FFFFFF" }), Math.max(2, tirePts.length * 2));
  tireInst.receiveShadow = true;
  const colA = new three.Color().setRGB(track.curbColorA[0], track.curbColorA[1], track.curbColorA[2]);
  const colB = new three.Color().setRGB(track.curbColorB[0], track.curbColorB[1], track.curbColorB[2]);
  let ti = 0;
  for (const tp of tirePts) {
    for (let layer = 0; layer < 2; layer += 1) {
      dummy.position.set(tp.x, tp.y + 0.19 + layer * 0.37, tp.z);
      dummy.rotation.set(0, layer * 0.6, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
      tireInst.setMatrixAt(ti, dummy.matrix);
      tireInst.setColorAt(ti, (layer === 0 ? tp.isRed : !tp.isRed) ? colA : colB);
      ti += 1;
    }
  }
  tireInst.instanceMatrix.needsUpdate = true;
  if (tireInst.instanceColor) tireInst.instanceColor.needsUpdate = true;
  enableInstancedFrustumCulling(tireInst);
  root.add(tireInst);

  const sceneryGroup = buildBiomePerimeterScenery(three, root, track, dummy, anisotropy);
  const trackProps = createGpTrackPropsController(three, root, track, anisotropy, initialQuality);

  const sharedShadow = createSoftRadialTexture(three, "rgba(10,14,22,0.58)", "rgba(10,14,22,0)");
  const playerSpec = getKartChassisSpec(kartId);
  const rivalChassisIds = KART_CHASSIS_IDS.filter((id) => id !== playerSpec.id).slice(0, 5);
  const playerRig = buildSculptedGoKartMesh(
    three, playerSpec.bodyHex, playerSpec.accentHex, playerSpec.numberText, true, anisotropy, sharedShadow, playerSpec.id,
  );
  const rivalRigs: BuiltGoKartRig[] = rivalChassisIds.map((rId) => {
    const rSpec = getKartChassisSpec(rId);
    return buildSculptedGoKartMesh(
      three, rSpec.bodyHex, rSpec.accentHex, rSpec.numberText, true, anisotropy, sharedShadow, rSpec.id,
    );
  });
  const sparkMat = new three.MeshBasicMaterial({ color: "#38BDF8", transparent: true, opacity: 0.9 });
  const sparkInst = new three.InstancedMesh(new three.BoxGeometry(0.06, 0.06, 0.28), sparkMat, SPARK_COUNT);
  sparkInst.frustumCulled = false; sparkInst.visible = false;

  // 1-draw celebratory 3D Victory Confetti burst (hidden during racing -> 0 draws in race, visible only in Winner Montage!)
  const confettiInst = new three.InstancedMesh(
    new three.PlaneGeometry(0.16, 0.1),
    new three.MeshBasicMaterial({ color: "#FFFFFF", side: three.DoubleSide }),
    CONFETTI_COUNT,
  );
  const confettiPalette = [
    new three.Color("#FACC15"), new three.Color("#38BDF8"),
    new three.Color("#F43F5E"), new three.Color("#F8FAFC"), new three.Color("#34D399"),
  ];
  for (let i = 0; i < CONFETTI_COUNT; i += 1) {
    confettiInst.setColorAt(i, confettiPalette[i % confettiPalette.length]!);
  }
  if (confettiInst.instanceColor) confettiInst.instanceColor.needsUpdate = true;
  confettiInst.frustumCulled = false;
  confettiInst.visible = false;

  root.add(playerRig.group, sparkInst, confettiInst);
  for (const rig of rivalRigs) root.add(rig.group);

  let quality = initialQuality;
  sceneryGroup.visible = !isPotatoQuality(quality);
  let lastLightMask = -1;

  const poseRig = (
    rig: BuiltGoKartRig, x: number, y: number, z: number, yaw: number, steer: number,
    spin: number, roll: number, pitch: number, trickRoll: number, boost: number, stage: 0 | 1 | 2 | 3,
    starActive: boolean, dizzy: number, nowSec: number, idx: number,
  ) => {
    rig.group.position.set(x, 0.03 + y, z);
    rig.group.rotation.y = yaw;
    rig.bodyPivot.rotation.z = roll + trickRoll;
    rig.bodyPivot.rotation.x = pitch;
    rig.steerWheelPivot.rotation.z = -steer * 1.45;
    if (rig.driverHeadPivot) {
      const normalY = steer * 0.55;
      const normalZ = -steer * 0.26;
      if (dizzy > 0.005) {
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
    rig.setStarOverdrive(starActive, nowSec);
  };

  return {
    trackId: track.id,
    kartId: playerSpec.id,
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
      if (isLowQuality(quality)) confettiInst.visible = false;
    },
    syncFrame(frame) {
      if (!frame) return;
      const nowSec = performance.now() * 0.001;
      const lightMask = frame.status === "countdown"
        ? (frame.countdownSec <= 0.6 ? 5 : frame.countdownSec <= 1.2 ? 4 : frame.countdownSec <= 1.8 ? 3 : frame.countdownSec <= 2.4 ? 2 : 1)
        : 6;
      if (lightMask !== lastLightMask) {
        lastLightMask = lightMask;
        for (let i = 0; i < 5; i += 1) {
          startLightInst.setColorAt(i, lightMask === 6 ? lightGreen : i < lightMask ? lightLitRed : lightDimRed);
        }
        if (startLightInst.instanceColor) startLightInst.instanceColor.needsUpdate = true;
      }
      const isVictory = frame.status === "finished";
      const winnerIsPlayer = frame.winnerRivalIndex < 0;
      const boostT = isVictory && winnerIsPlayer
        ? 0.78 + Math.sin(nowSec * 6) * 0.18
        : frame.boostActive ? 1 : frame.turboStage > 0 ? 0.54 + frame.driftCharge * 0.42 : frame.driftCharge * 0.38;
      poseRig(
        playerRig, frame.player.x, frame.player.elevationY + frame.player.hopY, frame.player.z, frame.player.visualYaw,
        frame.player.steerAngle, frame.player.wheelSpin, frame.player.bodyRoll, frame.player.bodyPitch,
        frame.player.trickRoll, boostT, isVictory && winnerIsPlayer ? 2 : frame.turboStage, frame.player.starActive, frame.player.dizzyIntensity, nowSec, 0,
      );
      for (let i = 0; i < rivalRigs.length; i += 1) {
        const rv = frame.rivals[i];
        const rig = rivalRigs[i]!;
        rig.group.visible = Boolean(rv);
        const isWinningRival = isVictory && frame.winnerRivalIndex === i;
        if (rv) poseRig(rig, rv.x, rv.elevationY + rv.hopY, rv.z, rv.visualYaw, rv.steerAngle, rv.wheelSpin, rv.bodyRoll, rv.bodyPitch, 0, isWinningRival ? 0.85 : rv.boostActive ? 0.9 : 0, isWinningRival ? 2 : 1, rv.starActive, rv.dizzyIntensity, nowSec, i + 1);
      }
      trackProps.syncFrame(frame);

      const showConfetti = isVictory && !isLowQuality(quality);
      confettiInst.visible = showConfetti;
      if (showConfetti) {
        const wp = getWinnerPoseFromFrame(frame);
        for (let i = 0; i < CONFETTI_COUNT; i += 1) {
          const cycle = (nowSec * (0.48 + (i % 5) * 0.08) + i * 0.173) % 1;
          const angle = i * 2.39996 + nowSec * 1.4;
          const rad = 0.85 + ((i * 37) % 100) * 0.028;
          const cy = wp.elevationY + 3.6 * (1 - cycle) + 0.25;
          dummy.position.set(
            wp.x + Math.cos(angle) * rad,
            cy,
            wp.z + Math.sin(angle) * rad,
          );
          dummy.rotation.set(nowSec * 4.5 + i, nowSec * 3.1 + i * 1.7, nowSec * 5.2 - i);
          dummy.scale.setScalar(0.85 + (i % 3) * 0.22);
          dummy.updateMatrix();
          confettiInst.setMatrixAt(i, dummy.matrix);
        }
        confettiInst.instanceMatrix.needsUpdate = true;
      }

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
          const ly = frame.player.elevationY + 0.08 + phase * (0.28 + frame.turboStage * 0.11);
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
