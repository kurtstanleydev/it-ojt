/**
 * Mario-Kart-grade 3D Item Box visuals: translucent iridescent rainbow prism cube tilted on its
 * bottom vertex + glowing 3D `?` suspended right in the middle + rainbow crystal shatter explosion
 * + elastic spring respawn pop-in — strictly zero-GC per frame & scaled across all 4 GPU tiers.
 */
import type * as THREE from "three";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import { softBox } from "@/lib/world/model-geometry";
import { makeGpItemBoxTex } from "@/lib/world/outdoors/karting-gp-textures";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import type { GpItemBoxSlot, PrecomputedGpLoop } from "@/lib/world/vehicles/kart-gp-layout";
import { projectOntoGpLoopInto, type GpProjectionOut } from "@/lib/world/vehicles/kart-gp-layout";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";

export {
  createDizzySpiralGeometry,
  createFivePointStarGeometry,
  createGpDizzyHeadFx,
  type GpDizzyHeadFxHandles,
} from "@/lib/world/outdoors/karting-gp-dizzy-fx";

const CORNER_TILT_X = Math.atan(1 / Math.SQRT2); // ~35.26° exact cube corner balance
const CORNER_TILT_Z = Math.PI / 4; // 45° diagonal symmetry
const MAX_SHATTER_BURSTS = 4;
const SHARDS_PER_BURST = 12;
const SHATTER_LIFE_SEC = 0.58;
const FLASH_LIFE_SEC = 0.36;
const RESPAWN_POP_SEC = 0.48;

const SHARD_HEX_PALETTE = [
  0x38bdf8, 0xf472b6, 0xfde047, 0x34d399, 0xa78bfa, 0xfb923c,
] as const;

/** Elastic spring overshoot curve (`0 -> 1.24 -> 0.94 -> 1.0`) for item box respawn pop-in. */
export function evalItemBoxRespawnScale(ageSec: number): number {
  if (ageSec <= 0) return 0.01;
  if (ageSec >= RESPAWN_POP_SEC) return 1;
  const u = ageSec / RESPAWN_POP_SEC;
  if (u < 0.58) {
    const t = u / 0.58;
    return 0.04 + 1.2 * (1 - Math.pow(1 - t, 3));
  }
  const t = (u - 0.58) / 0.42;
  return 1 + Math.cos(t * Math.PI * 1.5) * 0.24 * (1 - t);
}

/** Sculpted bold 3D `?` (hook + dot in a single ExtrudeGeometry) centered at origin. */
export function createExtrudedQuestionMarkGeometry(three: typeof THREE): THREE.BufferGeometry {
  const hook = new three.Shape();
  hook.moveTo(-0.21, 0.11);
  hook.quadraticCurveTo(-0.21, 0.35, 0.01, 0.35);
  hook.quadraticCurveTo(0.24, 0.35, 0.24, 0.15);
  hook.quadraticCurveTo(0.24, 0.01, 0.075, -0.05);
  hook.lineTo(0.075, -0.12);
  hook.lineTo(-0.075, -0.12);
  hook.lineTo(-0.075, -0.01);
  hook.quadraticCurveTo(-0.075, 0.06, 0.04, 0.1);
  hook.quadraticCurveTo(0.1, 0.12, 0.1, 0.165);
  hook.quadraticCurveTo(0.1, 0.225, 0.005, 0.225);
  hook.quadraticCurveTo(-0.085, 0.225, -0.085, 0.11);
  hook.closePath();

  const dot = new three.Shape();
  dot.absarc(0, -0.255, 0.082, 0, Math.PI * 2, false);

  const geo = new three.ExtrudeGeometry([hook, dot], {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 1,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.065);
  geo.computeVertexNormals();
  return geo;
}

export interface GpItemBoxFxHandles {
  readonly sync: (frame: KartRaceLiveFrame, tSec: number, dt: number) => void;
  readonly setQuality: (quality: WorldGraphicsQuality) => void;
}

/** Mario Kart 3D translucent rainbow prism `?` Item Boxes + crystal shatter explosion + pop-in respawn. */
export function createGpItemBoxVisuals(
  three: typeof THREE,
  root: THREE.Group,
  slots: readonly GpItemBoxSlot[],
  anisotropy: number,
  initialQuality: WorldGraphicsQuality,
  sharedQuestionGeo: THREE.BufferGeometry,
  loop?: PrecomputedGpLoop,
): GpItemBoxFxHandles {
  const count = Math.max(1, slots.length);
  const slotElev = new Float32Array(count);
  if (loop) {
    const pOut: GpProjectionOut = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cy: 0, cz: 0 };
    for (let i = 0; i < slots.length; i += 1) {
      projectOntoGpLoopInto(loop, slots[i]!.x, slots[i]!.z, pOut);
      slotElev[i] = pOut.cy ?? 0;
    }
  }
  const dummy = new three.Object3D();
  const colorScratch = new three.Color();
  let quality = initialQuality;

  // 1. Two-pass sorted iridescent rainbow prism shell (BackSide -> inner 3D `?` -> FrontSide, zero sorting flicker!)
  const prismTex = makeGpItemBoxTex(three, anisotropy);
  const shellGeo = softBox(three, 1.18, 1.18, 1.18, 0.13);
  const backShellMat = new three.MeshBasicMaterial({
    map: prismTex,
    color: "#E0F2FE",
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: three.BackSide,
  });
  const backShellInst = new three.InstancedMesh(shellGeo, backShellMat, count);
  backShellInst.frustumCulled = false;
  backShellInst.renderOrder = 1;
  backShellInst.visible = !isPotatoQuality(quality);

  const shellMat = new three.MeshStandardMaterial({
    map: prismTex,
    emissive: "#FFFFFF",
    emissiveMap: prismTex,
    emissiveIntensity: 0.52,
    transparent: true,
    opacity: 0.92,
    roughness: 0.12,
    metalness: 0.28,
    depthWrite: false,
    side: three.FrontSide,
  });
  const shellInst = new three.InstancedMesh(shellGeo, shellMat, count);
  shellInst.frustumCulled = false;
  shellInst.renderOrder = 3;

  // 2. Nested faceted iridescent prism wireframe crystal (hidden on Potato)
  const innerFrameMat = new three.MeshBasicMaterial({
    color: "#7DD3FC",
    transparent: true,
    opacity: 0.34,
    wireframe: true,
    depthWrite: false,
    blending: three.AdditiveBlending,
  });
  const innerFrameInst = new three.InstancedMesh(new three.OctahedronGeometry(0.66, 0), innerFrameMat, count);
  innerFrameInst.frustumCulled = false;
  innerFrameInst.renderOrder = 1;
  innerFrameInst.visible = !isPotatoQuality(quality);

  // 3. Sculpted glowing 3D `?` suspended right IN THE MIDDLE of each cube (tracks viewer so it NEVER looks like `!`)
  const qMat = new three.MeshStandardMaterial({
    color: "#FFFFFF",
    emissive: "#FDE047",
    emissiveIntensity: 0.72,
    roughness: 0.18,
    metalness: 0.14,
  });
  const questionInst = new three.InstancedMesh(sharedQuestionGeo, qMat, count);
  questionInst.frustumCulled = false;
  questionInst.renderOrder = 2;

  // 4. Pulsing holographic additive neon ground halo ring under each active box
  const ringMat = new three.MeshBasicMaterial({
    color: "#38BDF8",
    transparent: true,
    opacity: 0.56,
    side: three.DoubleSide,
    depthWrite: false,
    blending: three.AdditiveBlending,
    toneMapped: false,
  });
  const ringInst = new three.InstancedMesh(new three.RingGeometry(0.62, 0.94, 18), ringMat, count);
  ringInst.frustumCulled = false;

  // 5. Zero-GC Rainbow Crystal Shatter Shards + Additive Shockwave Flash Ring Pool
  const totalShards = MAX_SHATTER_BURSTS * SHARDS_PER_BURST;
  const shardMat = new three.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.96, toneMapped: false });
  const shardInst = new three.InstancedMesh(new three.OctahedronGeometry(0.21, 0), shardMat, totalShards);
  shardInst.frustumCulled = false;
  shardInst.visible = false;
  for (let i = 0; i < totalShards; i += 1) {
    colorScratch.setHex(SHARD_HEX_PALETTE[i % SHARD_HEX_PALETTE.length]!);
    shardInst.setColorAt(i, colorScratch);
  }
  if (shardInst.instanceColor) shardInst.instanceColor.needsUpdate = true;

  const flashMat = new three.MeshBasicMaterial({
    color: "#38BDF8",
    transparent: true,
    opacity: 0.85,
    side: three.DoubleSide,
    depthWrite: false,
    blending: three.AdditiveBlending,
    toneMapped: false,
  });
  const flashInst = new three.InstancedMesh(new three.RingGeometry(0.42, 0.84, 22), flashMat, MAX_SHATTER_BURSTS);
  flashInst.frustumCulled = false;
  flashInst.visible = false;

  root.add(backShellInst, innerFrameInst, questionInst, shellInst, ringInst, shardInst, flashInst);

  const prevActive = new Uint8Array(count);
  prevActive.fill(1);
  const respawnPopAge = new Float32Array(count);
  respawnPopAge.fill(RESPAWN_POP_SEC);

  const burstAge = new Float32Array(MAX_SHATTER_BURSTS);
  burstAge.fill(-1);
  const burstX = new Float32Array(MAX_SHATTER_BURSTS);
  const burstY = new Float32Array(MAX_SHATTER_BURSTS);
  const burstZ = new Float32Array(MAX_SHATTER_BURSTS);
  let nextBurst = 0;

  const spawnShatter = (x: number, y: number, z: number) => {
    if (isPotatoQuality(quality)) return;
    const b = nextBurst % MAX_SHATTER_BURSTS;
    nextBurst += 1;
    burstAge[b] = 0.02;
    burstX[b] = x;
    burstY[b] = y;
    burstZ[b] = z;
  };

  return {
    setQuality(nextQuality) {
      quality = nextQuality;
      const showDetail = !isPotatoQuality(quality);
      backShellInst.visible = showDetail;
      innerFrameInst.visible = showDetail;
      if (!showDetail) {
        shardInst.visible = false;
        flashInst.visible = false;
      }
    },
    sync(frame, tSec, dt) {
      const hue = (tSec * 0.16) % 1;
      colorScratch.setHSL(hue, 0.96, 0.56);
      ringMat.color.copy(colorScratch);
      flashMat.color.copy(colorScratch);
      // Keep shell emissive high-value near-white with gentle prismatic shift so rainbow facets stay vivid!
      colorScratch.setHSL((hue + 0.25) % 1, 0.28, 0.94);
      shellMat.emissive.copy(colorScratch);
      backShellMat.color.copy(colorScratch);

      const isCountdown = frame.status === "countdown";
      if (isCountdown) {
        burstAge.fill(-1);
        shardInst.visible = false;
        flashInst.visible = false;
      }

      const px = frame.player.x;
      const pz = frame.player.z;

      for (let i = 0; i < slots.length; i += 1) {
        const slot = slots[i]!;
        const active = frame.items.itemBoxes[i] !== false;
        if (isCountdown) {
          respawnPopAge[i] = RESPAWN_POP_SEC;
        } else if (prevActive[i] === 1 && !active) {
          spawnShatter(slot.x, slotElev[i]!, slot.z);
        } else if (prevActive[i] === 0 && active) {
          respawnPopAge[i] = 0.001;
        }
        prevActive[i] = active ? 1 : 0;

        if (active) {
          let popScale = 1;
          let spinKick = 0;
          if (respawnPopAge[i]! < RESPAWN_POP_SEC) {
            respawnPopAge[i] = Math.min(RESPAWN_POP_SEC, respawnPopAge[i]! + dt);
            popScale = evalItemBoxRespawnScale(respawnPopAge[i]!);
            spinKick = (1 - respawnPopAge[i]! / RESPAWN_POP_SEC) * Math.PI * 3;
          }
          const bobY = slotElev[i]! + 1.24 + Math.sin(tSec * 2.8 + i * 0.85) * 0.19;

          dummy.rotation.order = "YXZ";
          dummy.position.set(slot.x, bobY, slot.z);
          dummy.rotation.set(CORNER_TILT_X, tSec * 1.45 + i * 0.65 + spinKick, CORNER_TILT_Z);
          dummy.scale.setScalar(popScale);
          dummy.updateMatrix();
          shellInst.setMatrixAt(i, dummy.matrix);
          if (backShellInst.visible) backShellInst.setMatrixAt(i, dummy.matrix);

          if (innerFrameInst.visible) {
            dummy.rotation.set(-CORNER_TILT_X * 0.7, -tSec * 1.9 + i * 0.9, CORNER_TILT_Z * 0.5);
            dummy.scale.setScalar(popScale * (0.96 + Math.sin(tSec * 4.2 + i) * 0.05));
            dummy.updateMatrix();
            innerFrameInst.setMatrixAt(i, dummy.matrix);
          }

          // Face the suspended 3D `?` toward the approaching player with lively Mario-Kart sway (never edge-on `!`)
          const dxP = px - slot.x;
          const dzP = pz - slot.z;
          const faceYaw = dxP * dxP + dzP * dzP > 0.25 ? Math.atan2(dxP, dzP) : slot.yaw + Math.PI;
          dummy.rotation.order = "YXZ";
          dummy.position.set(slot.x, bobY, slot.z);
          dummy.rotation.set(0, faceYaw + Math.sin(tSec * 2.6 + i * 1.1) * 0.28 - spinKick * 0.5, Math.sin(tSec * 3.4 + i) * 0.13);
          dummy.scale.setScalar(popScale * (1.12 + Math.sin(tSec * 4.6 + i) * 0.06));
          dummy.updateMatrix();
          questionInst.setMatrixAt(i, dummy.matrix);

          dummy.rotation.order = "XYZ";
          dummy.position.set(slot.x, slotElev[i]! + 0.06, slot.z);
          dummy.rotation.set(-Math.PI / 2, 0, tSec * 1.1 + i);
          dummy.scale.setScalar(popScale * (0.94 + Math.sin(tSec * 3.2 + i) * 0.1));
          dummy.updateMatrix();
          ringInst.setMatrixAt(i, dummy.matrix);
        } else {
          dummy.rotation.order = "XYZ";
          dummy.position.set(slot.x, -8, slot.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          shellInst.setMatrixAt(i, dummy.matrix);
          questionInst.setMatrixAt(i, dummy.matrix);
          ringInst.setMatrixAt(i, dummy.matrix);
          if (backShellInst.visible) backShellInst.setMatrixAt(i, dummy.matrix);
          if (innerFrameInst.visible) innerFrameInst.setMatrixAt(i, dummy.matrix);
        }
      }
      shellInst.instanceMatrix.needsUpdate = true;
      questionInst.instanceMatrix.needsUpdate = true;
      ringInst.instanceMatrix.needsUpdate = true;
      if (backShellInst.visible) backShellInst.instanceMatrix.needsUpdate = true;
      if (innerFrameInst.visible) innerFrameInst.instanceMatrix.needsUpdate = true;

      if (isPotatoQuality(quality)) return;
      const activeShardsPerBurst = isLowQuality(quality) ? 6 : SHARDS_PER_BURST;
      let anyShard = false;
      let anyFlash = false;
      for (let b = 0; b < MAX_SHATTER_BURSTS; b += 1) {
        const age = burstAge[b]!;
        const baseIdx = b * SHARDS_PER_BURST;
        if (age > 0 && age < SHATTER_LIFE_SEC) {
          const nextAge = age + dt;
          burstAge[b] = nextAge < SHATTER_LIFE_SEC ? nextAge : -1;
          const u = age / SHATTER_LIFE_SEC;
          const bx = burstX[b]!;
          const by = burstY[b]!;
          const bz = burstZ[b]!;
          anyShard = true;
          for (let s = 0; s < SHARDS_PER_BURST; s += 1) {
            if (s >= activeShardsPerBurst) {
              dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001);
            } else {
              const az = (s / activeShardsPerBurst) * Math.PI * 2 + b * 0.7;
              const elev = s % 3 === 0 ? 1.45 : s % 3 === 1 ? 0.45 : -0.25;
              const spd = 4.6 + (s % 4) * 1.1;
              const sx = bx + Math.cos(az) * spd * age;
              const sy = Math.max(by + 0.08, by + 1.24 + (2.6 + elev * 1.7) * age - 5.4 * age * age);
              const sz = bz + Math.sin(az) * spd * age;
              dummy.position.set(sx, sy, sz);
              dummy.rotation.set(age * (7 + s), age * (9 + s * 0.6), age * (5 + s * 0.4));
              dummy.scale.setScalar(Math.max(0.02, (1 - u) * 1.15));
            }
            dummy.updateMatrix();
            shardInst.setMatrixAt(baseIdx + s, dummy.matrix);
          }
          if (age < FLASH_LIFE_SEC) {
            anyFlash = true;
            const fu = age / FLASH_LIFE_SEC;
            dummy.position.set(bx, by + 1.22, bz);
            dummy.rotation.set(-Math.PI / 2, 0, age * 4);
            dummy.scale.setScalar(0.7 + fu * 2.5);
            dummy.updateMatrix();
            flashInst.setMatrixAt(b, dummy.matrix);
          } else {
            dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001); dummy.updateMatrix();
            flashInst.setMatrixAt(b, dummy.matrix);
          }
        } else {
          burstAge[b] = -1;
          dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001); dummy.updateMatrix();
          for (let s = 0; s < SHARDS_PER_BURST; s += 1) shardInst.setMatrixAt(baseIdx + s, dummy.matrix);
          flashInst.setMatrixAt(b, dummy.matrix);
        }
      }
      shardInst.visible = anyShard;
      if (anyShard) shardInst.instanceMatrix.needsUpdate = true;
      flashInst.visible = anyFlash;
      if (anyFlash) flashInst.instanceMatrix.needsUpdate = true;
    },
  };
}
