import type * as THREE from "three";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import {
  createExtrudedQuestionMarkGeometry,
  createGpDizzyHeadFx,
  createGpItemBoxVisuals,
} from "@/lib/world/outdoors/karting-gp-fx";
import { createGpItemVfxController } from "@/lib/world/outdoors/karting-gp-item-vfx";
import { createGpNonLinearPropsController } from "@/lib/world/outdoors/karting-gp-nonlinear-props";
import { createGpExtraPropsController } from "@/lib/world/outdoors/karting-gp-props-extra";
import { makeGpOilSlickTex } from "@/lib/world/outdoors/karting-gp-textures";
export {
  addGpStaticObstacles,
  buildBiomePerimeterScenery,
} from "@/lib/world/outdoors/karting-gp-arena-structures";
import { enableInstancedFrustumCulling } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import {
  evalPulseHazardInto,
  evalSweeperWorldPosInto,
  type GpPulseEvalOut,
  type GpSweeperPosOut,
} from "@/lib/world/vehicles/kart-gp-hazards";
import { projectOntoGpLoopInto, type GpProjectionOut } from "@/lib/world/vehicles/kart-gp-layout";
import type { KartTrackBiome, KartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import { MAX_KART_BANANAS, MAX_KART_SHELLS } from "@/lib/world/vehicles/kart-items";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";

export interface GpTrackPropsController {
  readonly syncFrame: (frame: KartRaceLiveFrame) => void;
  readonly setQuality: (quality: WorldGraphicsQuality) => void;
}

const _swPos: GpSweeperPosOut = { x: 0, z: 0, lateral: 0, velDir: 0 };
const _pulseOut: GpPulseEvalOut = { phase: "idle", active: false, intensity: 0 };
const _propElev: GpProjectionOut = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cy: 0, cz: 0 };

const PULSE_ACTIVE_HEX: Record<KartTrackBiome, number> = {
  volcano: 0xff4500,
  neon: 0xec4899,
  coastal: 0x06b6d4,
  touge: 0xd97706,
  heritage: 0xf43f5e,
  meadow: 0xa855f7,
};

/** Single vertex-colored 1-draw geometry for biome-themed Oscillating Track Sweepers. */
function createBiomeSweeperGeometry(three: typeof THREE, biome: KartTrackBiome): THREE.BufferGeometry {
  let geo: THREE.BufferGeometry;
  if (biome === "touge") {
    geo = new three.CylinderGeometry(0.68, 0.72, 2.1, 10);
    geo.rotateX(Math.PI / 2);
  } else if (biome === "volcano") {
    geo = new three.IcosahedronGeometry(1.02, 0);
  } else if (biome === "neon") {
    geo = new three.LatheGeometry([
      new three.Vector2(0.02, 0.25), new three.Vector2(0.95, 0.5),
      new three.Vector2(1.08, 0.76), new three.Vector2(0.7, 1.08), new three.Vector2(0.02, 1.18),
    ], 12);
  } else {
    geo = new three.LatheGeometry([
      new three.Vector2(0.02, 0.0), new three.Vector2(0.76, 0.04),
      new three.Vector2(0.84, 0.45), new three.Vector2(0.84, 0.95),
      new three.Vector2(0.76, 1.32), new three.Vector2(0.02, 1.36),
    ], 12);
  }
  const pos = geo.attributes.position!;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    const z = pos.getZ(i);
    let r = 0.92; let g = 0.22; let b = 0.2;
    if (biome === "touge") {
      const endCap = Math.abs(z) > 0.96;
      r = endCap ? 0.78 : 0.38; g = endCap ? 0.62 : 0.24; b = endCap ? 0.4 : 0.14;
    } else if (biome === "volcano") {
      const hot = (i % 3 === 0) || y < 0.05;
      r = hot ? 0.99 : 0.19; g = hot ? 0.42 : 0.16; b = hot ? 0.06 : 0.18;
    } else if (biome === "neon") {
      const band = y > 0.62 && y < 0.88;
      r = band ? 0.08 : 0.16; g = band ? 0.88 : 0.18; b = band ? 0.98 : 0.34;
    } else if (biome === "coastal") {
      const stripe = y > 0.48 && y < 0.88;
      r = stripe ? 0.98 : 0.97; g = stripe ? 0.98 : 0.45; b = stripe ? 0.96 : 0.09;
    } else if (biome === "heritage") {
      const stripe = y > 0.45 && y < 0.88;
      r = stripe ? 0.96 : 0.82; g = stripe ? 0.8 : 0.12; b = stripe ? 0.18 : 0.24;
    } else {
      const stripe = y > 0.46 && y < 0.88;
      r = stripe ? 0.98 : 0.9; g = stripe ? 0.98 : 0.16; b = stripe ? 0.98 : 0.16;
    }
    col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
  }
  geo.setAttribute("color", new three.BufferAttribute(col, 3));
  return geo;
}

/** Single vertex-colored 1-draw geometry for weighted Chicane Cones with crisp white reflective band. */
function createReflectiveConeGeometry(three: typeof THREE): THREE.BufferGeometry {
  const geo = new three.LatheGeometry([
    new three.Vector2(0.02, 0.0), new three.Vector2(0.4, 0.0), new three.Vector2(0.4, 0.08),
    new three.Vector2(0.32, 0.1), new three.Vector2(0.24, 0.4), new three.Vector2(0.16, 0.64),
    new three.Vector2(0.06, 0.92), new three.Vector2(0.01, 0.94),
  ], 10);
  const pos = geo.attributes.position!;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    if (y <= 0.09) { col[i * 3] = 0.15; col[i * 3 + 1] = 0.16; col[i * 3 + 2] = 0.2; }
    else if (y >= 0.42 && y <= 0.66) { col[i * 3] = 0.98; col[i * 3 + 1] = 0.99; col[i * 3 + 2] = 1.0; }
    else { col[i * 3] = 0.98; col[i * 3 + 1] = 0.45; col[i * 3 + 2] = 0.09; }
  }
  geo.setAttribute("color", new three.BufferAttribute(col, 3));
  return geo;
}

/**
 * Instanced track props & live hazards:
 * - Frustum-culled Oil Slicks (1 draw!), 1-draw Chicane Cones, Sweeper Guide Strips & Aerial Boost Rings
 * - Live Oscillating Track Sweepers (1 draw) & Periodic Pulsing Biome Hazards (1–2 draws)
 * - Mario-Kart `?` Item Boxes + Shatter FX, Dizzy Head Halos, Bananas, Shells & Shields
 */
export function createGpTrackPropsController(
  three: typeof THREE,
  root: THREE.Group,
  track: KartTrackSpec,
  anisotropy: number,
  initialQuality: WorldGraphicsQuality = "balanced",
): GpTrackPropsController {
  const dummy = new three.Object3D();
  const colorScratch = new three.Color();
  let quality = initialQuality;

  // 1. Instanced Glossy Oil Slicks (1 frustum-culled draw instead of 6–8 transparent meshes!)
  const oilCount = Math.max(1, track.oilSlicks.length);
  const oilInst = new three.InstancedMesh(
    new three.CircleGeometry(1, 18),
    new three.MeshStandardMaterial({
      map: makeGpOilSlickTex(three, anisotropy),
      transparent: true, roughness: 0.14, metalness: 0.32, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    }),
    oilCount,
  );
  track.oilSlicks.forEach((oil, i) => {
    projectOntoGpLoopInto(track.loop, oil.x, oil.z, _propElev);
    dummy.position.set(oil.x, (_propElev.cy ?? 0) + 0.048, oil.z);
    dummy.rotation.set(-Math.PI / 2, 0, i * 0.8);
    dummy.scale.setScalar(oil.radius);
    dummy.updateMatrix();
    oilInst.setMatrixAt(i, dummy.matrix);
  });
  oilInst.instanceMatrix.needsUpdate = true;
  enableInstancedFrustumCulling(oilInst);
  root.add(oilInst);

  // 2. Single-draw Vertex-Colored Slalom Chicane Cones (frustum-culled!)
  const coneCount = Math.max(1, track.chicaneCones.length);
  const coneInst = new three.InstancedMesh(
    createReflectiveConeGeometry(three),
    new three.MeshLambertMaterial({ vertexColors: true }),
    coneCount,
  );
  track.chicaneCones.forEach((c, i) => {
    projectOntoGpLoopInto(track.loop, c.x, c.z, _propElev);
    dummy.position.set(c.x, (_propElev.cy ?? 0) + 0.032, c.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    coneInst.setMatrixAt(i, dummy.matrix);
  });
  coneInst.instanceMatrix.needsUpdate = true;
  enableInstancedFrustumCulling(coneInst);
  root.add(coneInst);

  // 3. Elevated Dual-Tone Aerial Boost Rings past every Jump Ramp (1 vertex-colored frustum-culled draw!)
  const ringCount = Math.max(1, track.airRings.length);
  const ringGeo = new three.TorusGeometry(2.12, 0.19, 10, 24);
  const rPos = ringGeo.attributes.position!;
  const rCol = new Float32Array(rPos.count * 3);
  for (let i = 0; i < rPos.count; i += 1) {
    const rad = Math.hypot(rPos.getX(i), rPos.getY(i));
    const inner = rad < 2.02;
    rCol[i * 3] = inner ? 0.22 : 0.99;
    rCol[i * 3 + 1] = inner ? 0.78 : 0.82;
    rCol[i * 3 + 2] = inner ? 0.98 : 0.08;
  }
  ringGeo.setAttribute("color", new three.BufferAttribute(rCol, 3));
  const airRingInst = new three.InstancedMesh(
    ringGeo,
    new three.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    ringCount,
  );
  track.airRings.forEach((ring, i) => {
    dummy.position.set(ring.x, ring.y, ring.z);
    dummy.rotation.set(0, ring.yaw, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    airRingInst.setMatrixAt(i, dummy.matrix);
  });
  airRingInst.instanceMatrix.needsUpdate = true;
  enableInstancedFrustumCulling(airRingInst);
  root.add(airRingInst);

  // 4. Oscillating Track Sweepers (static guide strip + 1-draw live biome sweeper mesh)
  const swCount = Math.max(1, track.sweepers.length);
  const swRailInst = new three.InstancedMesh(
    new three.PlaneGeometry(1, 0.34),
    new three.MeshLambertMaterial({ color: "#FACC15", polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    swCount,
  );
  const swElev = new Float32Array(swCount);
  track.sweepers.forEach((sw, i) => {
    projectOntoGpLoopInto(track.loop, sw.cx, sw.cz, _propElev);
    swElev[i] = _propElev.cy ?? 0;
    dummy.rotation.order = "YXZ";
    dummy.position.set(sw.cx, swElev[i]! + 0.044, sw.cz);
    dummy.rotation.set(-Math.PI / 2, sw.yaw, 0);
    dummy.scale.set(sw.amplitude * 2 + 1.4, 1, 1);
    dummy.updateMatrix();
    swRailInst.setMatrixAt(i, dummy.matrix);
  });
  swRailInst.instanceMatrix.needsUpdate = true;
  enableInstancedFrustumCulling(swRailInst);
  const sweeperInst = new three.InstancedMesh(
    createBiomeSweeperGeometry(three, track.biome),
    new three.MeshLambertMaterial({ vertexColors: true }),
    swCount,
  );
  sweeperInst.frustumCulled = false;
  root.add(swRailInst, sweeperInst);

  // 5. Periodic Pulsing Biome Hazards (1 base disc + 1 telegraph/active rising ring)
  const pulseCount = Math.max(1, track.pulseHazards.length);
  const pulseBaseInst = new three.InstancedMesh(
    new three.CircleGeometry(1, 20),
    new three.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    pulseCount,
  );
  pulseBaseInst.frustumCulled = false;
  const pulseRingInst = new three.InstancedMesh(
    new three.RingGeometry(0.68, 1.0, 20),
    new three.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.88, side: three.DoubleSide, depthWrite: false, toneMapped: false }),
    pulseCount,
  );
  pulseRingInst.frustumCulled = false;
  pulseRingInst.visible = false;
  const pulseElev = new Float32Array(pulseCount);
  track.pulseHazards.forEach((ph, i) => {
    projectOntoGpLoopInto(track.loop, ph.x, ph.z, _propElev);
    pulseElev[i] = _propElev.cy ?? 0;
    dummy.rotation.order = "XYZ";
    dummy.position.set(ph.x, pulseElev[i]! + 0.052, ph.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.setScalar(ph.radius);
    dummy.updateMatrix();
    pulseBaseInst.setMatrixAt(i, dummy.matrix);
    pulseBaseInst.setColorAt(i, colorScratch.setHex(0x334155));
  });
  pulseBaseInst.instanceMatrix.needsUpdate = true;
  if (pulseBaseInst.instanceColor) pulseBaseInst.instanceColor.needsUpdate = true;
  root.add(pulseBaseInst, pulseRingInst);

  // 6. Mario-Kart `?` Item Boxes, Dizzy Head Halos, Coins, Crushers, Blue Shell, Bananas, Shells & Shields
  const sharedQuestionGeo = createExtrudedQuestionMarkGeometry(three);
  const itemBoxFx = createGpItemBoxVisuals(three, root, track.itemBoxSlots, anisotropy, initialQuality, sharedQuestionGeo, track.loop);
  const dizzyFx = createGpDizzyHeadFx(three, root, initialQuality, sharedQuestionGeo);
  const extraProps = createGpExtraPropsController(three, root, track, anisotropy, initialQuality);
  const nonLinearProps = createGpNonLinearPropsController(three, root, track, initialQuality);

  const bananaGeo = new three.LatheGeometry([
    new three.Vector2(0.01, 0.0), new three.Vector2(0.56, 0.02), new three.Vector2(0.48, 0.08),
    new three.Vector2(0.32, 0.2), new three.Vector2(0.18, 0.42), new three.Vector2(0.12, 0.62),
    new three.Vector2(0.06, 0.74), new three.Vector2(0.01, 0.78),
  ], 12);
  const bPos = bananaGeo.attributes.position!;
  const bCol = new Float32Array(bPos.count * 3);
  for (let i = 0; i < bPos.count; i += 1) {
    const y = bPos.getY(i);
    const stem = y > 0.62;
    const tip = y < 0.05;
    bCol[i * 3] = stem ? 0.32 : tip ? 0.52 : 0.99;
    bCol[i * 3 + 1] = stem ? 0.2 : tip ? 0.36 : 0.85;
    bCol[i * 3 + 2] = stem ? 0.08 : tip ? 0.08 : 0.1;
  }
  bananaGeo.setAttribute("color", new three.BufferAttribute(bCol, 3));
  const bananaInst = new three.InstancedMesh(bananaGeo, new three.MeshLambertMaterial({ vertexColors: true }), MAX_KART_BANANAS);
  bananaInst.frustumCulled = false; bananaInst.visible = false;
  root.add(bananaInst);

  const shellGeo = new three.LatheGeometry([
    new three.Vector2(0.01, 0.0), new three.Vector2(0.6, 0.02), new three.Vector2(0.68, 0.11),
    new three.Vector2(0.62, 0.19), new three.Vector2(0.58, 0.32), new three.Vector2(0.42, 0.48),
    new three.Vector2(0.2, 0.56), new three.Vector2(0.01, 0.58),
  ], 14);
  const sPos = shellGeo.attributes.position!;
  const sCol = new Float32Array(sPos.count * 3);
  for (let i = 0; i < sPos.count; i += 1) {
    const y = sPos.getY(i);
    const rim = y < 0.18;
    const ridge = y > 0.3 && y < 0.36;
    sCol[i * 3] = rim ? 0.97 : ridge ? 0.99 : 0.92;
    sCol[i * 3 + 1] = rim ? 0.97 : ridge ? 0.86 : 0.14;
    sCol[i * 3 + 2] = rim ? 0.98 : ridge ? 0.86 : 0.16;
  }
  shellGeo.setAttribute("color", new three.BufferAttribute(sCol, 3));
  const shellInst = new three.InstancedMesh(shellGeo, new three.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.15 }), MAX_KART_SHELLS);
  shellInst.frustumCulled = false; shellInst.visible = false;
  root.add(shellInst);

  const shieldInst = new three.InstancedMesh(
    new three.IcosahedronGeometry(1.38, 1),
    new three.MeshBasicMaterial({ color: "#38BDF8", transparent: true, opacity: 0.34, wireframe: true, depthWrite: false }),
    6,
  );
  shieldInst.frustumCulled = false; shieldInst.visible = false;
  root.add(shieldInst);
  const itemVfx = createGpItemVfxController(three, root, initialQuality);

  let prevMs = 0;
  const activePulseHex = PULSE_ACTIVE_HEX[track.biome];
  const banHints = new Int16Array(MAX_KART_BANANAS).fill(-1);
  const shellHints = new Int16Array(MAX_KART_SHELLS).fill(-1);

  return {
    setQuality(nextQuality) {
      quality = nextQuality;
      if (isPotatoQuality(quality)) pulseRingInst.visible = false;
      itemBoxFx.setQuality(nextQuality);
      dizzyFx.setQuality(nextQuality);
      extraProps.setQuality(nextQuality);
      nonLinearProps.setQuality(nextQuality);
      itemVfx.setQuality(nextQuality);
    },
    syncFrame(frame) {
      const nowMs = performance.now();
      const dt = prevMs > 0 ? Math.min(0.06, Math.max(0.004, (nowMs - prevMs) * 0.001)) : 0.016;
      prevMs = nowMs;
      const tSec = nowMs * 0.001;
      const raceSec = Math.max(frame.totalRaceSec, frame.simTimeSec);
      const t = tSec * 2.6;

      itemBoxFx.sync(frame, tSec, dt);
      itemVfx.sync(frame, tSec);
      dizzyFx.sync(frame, tSec, dt);
      extraProps.sync(frame, tSec);
      nonLinearProps.sync(frame, tSec);

      // Sync Oscillating Track Sweepers 1:1 with physics (`raceSec`)
      dummy.rotation.order = "YXZ";
      for (let i = 0; i < track.sweepers.length; i += 1) {
        const sw = track.sweepers[i]!;
        evalSweeperWorldPosInto(sw, raceSec, _swPos);
        const yBase = swElev[i]! + (track.biome === "volcano" ? 0.98 : track.biome === "touge" ? 0.72 : track.biome === "neon" ? 0.35 + Math.sin(tSec * 5 + i) * 0.14 : 0.04);
        dummy.position.set(_swPos.x, yBase, _swPos.z);
        if (track.biome === "touge") dummy.rotation.set(0, sw.yaw, -_swPos.lateral * 1.4);
        else if (track.biome === "volcano") dummy.rotation.set(_swPos.lateral * 1.1, sw.yaw, -_swPos.lateral * 1.2);
        else dummy.rotation.set(0, sw.yaw + raceSec * 2.4, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        sweeperInst.setMatrixAt(i, dummy.matrix);
      }
      sweeperInst.instanceMatrix.needsUpdate = true;

      // Sync Pulsing Biome Hazards 1:1 with physics (`raceSec`)
      let anyPulseRing = false;
      const allowPulseRing = !isPotatoQuality(quality);
      dummy.rotation.order = "XYZ";
      for (let i = 0; i < track.pulseHazards.length; i += 1) {
        const ph = track.pulseHazards[i]!;
        evalPulseHazardInto(ph, raceSec, _pulseOut);
        if (_pulseOut.phase === "active") {
          pulseBaseInst.setColorAt(i, colorScratch.setHex(activePulseHex));
          if (allowPulseRing) {
            anyPulseRing = true;
            dummy.position.set(ph.x, pulseElev[i]! + 0.2 + _pulseOut.intensity * 0.55, ph.z);
            dummy.rotation.set(-Math.PI / 2, 0, tSec * 3 + i);
            dummy.scale.setScalar(ph.radius * (0.85 + _pulseOut.intensity * 0.25));
            dummy.updateMatrix();
            pulseRingInst.setMatrixAt(i, dummy.matrix);
            pulseRingInst.setColorAt(i, colorScratch.setHex(activePulseHex));
          }
        } else if (_pulseOut.phase === "warn") {
          pulseBaseInst.setColorAt(i, colorScratch.setHex(0xfacc15));
          if (allowPulseRing) {
            anyPulseRing = true;
            dummy.position.set(ph.x, pulseElev[i]! + 0.1, ph.z);
            dummy.rotation.set(-Math.PI / 2, 0, -tSec * 2 + i);
            dummy.scale.setScalar(ph.radius * (0.72 + _pulseOut.intensity * 0.28));
            dummy.updateMatrix();
            pulseRingInst.setMatrixAt(i, dummy.matrix);
            pulseRingInst.setColorAt(i, colorScratch.setHex(0xfde047));
          }
        } else {
          pulseBaseInst.setColorAt(i, colorScratch.setHex(0x334155));
          if (allowPulseRing) {
            dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001); dummy.updateMatrix();
            pulseRingInst.setMatrixAt(i, dummy.matrix);
          }
        }
      }
      if (pulseBaseInst.instanceColor) pulseBaseInst.instanceColor.needsUpdate = true;
      pulseRingInst.visible = anyPulseRing;
      if (anyPulseRing) {
        pulseRingInst.instanceMatrix.needsUpdate = true;
        if (pulseRingInst.instanceColor) pulseRingInst.instanceColor.needsUpdate = true;
      }

      const bans = frame.items.bananas;
      bananaInst.visible = bans.length > 0;
      if (bananaInst.visible) {
        for (let i = 0; i < MAX_KART_BANANAS; i += 1) {
          const b = bans[i];
          if (b) {
            projectOntoGpLoopInto(track.loop, b.x, b.z, _propElev, banHints[i]);
            banHints[i] = _propElev.segIndex ?? -1;
            dummy.position.set(b.x, (_propElev.cy ?? 0) + 0.04, b.z);
            dummy.rotation.set(0.06, i * 1.1, 0.05); dummy.scale.setScalar(1);
          } else { banHints[i] = -1; dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001); }
          dummy.updateMatrix(); bananaInst.setMatrixAt(i, dummy.matrix);
        }
        bananaInst.instanceMatrix.needsUpdate = true;
      }

      const shells = frame.items.shells;
      shellInst.visible = shells.length > 0;
      if (shellInst.visible) {
        for (let i = 0; i < MAX_KART_SHELLS; i += 1) {
          const sh = shells[i];
          if (sh) {
            projectOntoGpLoopInto(track.loop, sh.x, sh.z, _propElev, shellHints[i]);
            shellHints[i] = _propElev.segIndex ?? -1;
            dummy.position.set(sh.x, (_propElev.cy ?? 0) + 0.06, sh.z);
            dummy.rotation.set(0, t * 7 + i, 0); dummy.scale.setScalar(1);
          } else { shellHints[i] = -1; dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001); }
          dummy.updateMatrix(); shellInst.setMatrixAt(i, dummy.matrix);
        }
        shellInst.instanceMatrix.needsUpdate = true;
      }

      let anyShield = false;
      for (let i = 0; i < 6; i += 1) {
        const pose = i === 0 ? frame.player : frame.rivals[i - 1];
        if (pose && pose.shielded) {
          anyShield = true;
          dummy.position.set(pose.x, pose.elevationY + 0.72 + pose.hopY, pose.z);
          dummy.rotation.set(0, t * 1.5, 0); dummy.scale.setScalar(1 + Math.sin(t * 4.5 + i) * 0.04);
        } else { dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001); }
        dummy.updateMatrix(); shieldInst.setMatrixAt(i, dummy.matrix);
      }
      shieldInst.visible = anyShield;
      if (anyShield) shieldInst.instanceMatrix.needsUpdate = true;
    },
  };
}
