/**
 * Zero-GC 3D visuals for expanded Karting GP mechanics:
 * - Spinning 3D Golden Track Coins (1 InstancedMesh draw)
 * - Overhead Thwomp Crusher Drop-Blocks + Warning Floor Pads (2 InstancedMesh draws)
 * - Dynamic Oil Bomb Puddles (1 InstancedMesh draw, hidden when empty)
 * - Winged Spiny Blue Leader Shell (1 vertex-colored mesh, hidden when inactive)
 * - Coin Magnet Aura Ring (1 ring mesh, hidden when inactive)
 */
import type * as THREE from "three";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import { softBox } from "@/lib/world/model-geometry";
import { makeGpCrusherHazardTex, makeGpOilSlickTex } from "@/lib/world/outdoors/karting-gp-textures";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import {
  evalCrusherInto,
  type GpCrusherEvalOut,
} from "@/lib/world/vehicles/kart-gp-hazards";
import { projectOntoGpLoopInto, type GpProjectionOut } from "@/lib/world/vehicles/kart-gp-layout";
import type { KartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import {
  MAX_KART_FAKE_BOXES,
  MAX_KART_FIREWORKS,
  MAX_KART_OIL_BOMBS,
  MAX_KART_SPRING_TRAPS,
} from "@/lib/world/vehicles/kart-items";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";
import { getKartChassisSpec } from "@/lib/world/vehicles/kart-roster";

export interface GpExtraPropsHandles {
  readonly sync: (frame: KartRaceLiveFrame, tSec: number) => void;
  readonly setQuality: (quality: WorldGraphicsQuality) => void;
}

const _crusherOut: GpCrusherEvalOut = { phase: "up", heightY: 4.6, crushing: false, warnIntensity: 0 };
const _elevProj: GpProjectionOut = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cy: 0, cz: 0 };

function createGoldenCoinGeometry(three: typeof THREE): THREE.BufferGeometry {
  const geo = new three.CylinderGeometry(0.46, 0.46, 0.14, 14);
  geo.rotateZ(Math.PI / 2);
  const pos = geo.attributes.position!;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const r = Math.hypot(pos.getY(i), pos.getZ(i));
    const rim = r > 0.36;
    col[i * 3] = rim ? 0.99 : 0.96;
    col[i * 3 + 1] = rim ? 0.86 : 0.72;
    col[i * 3 + 2] = rim ? 0.24 : 0.08;
  }
  geo.setAttribute("color", new three.BufferAttribute(col, 3));
  return geo;
}

function createSpringCoilGeometry(three: typeof THREE, radius: number, topR: number, height: number): THREE.BufferGeometry {
  const geo = new three.LatheGeometry([
    new three.Vector2(0.02, 0.0), new three.Vector2(radius, 0.02),
    new three.Vector2(radius * 0.72, height * 0.22), new three.Vector2(radius * 0.96, height * 0.38),
    new three.Vector2(radius * 0.72, height * 0.56), new three.Vector2(radius * 0.96, height * 0.74),
    new three.Vector2(topR, height * 0.86), new three.Vector2(topR, height), new three.Vector2(0.02, height),
  ], 12);
  const pos = geo.attributes.position!;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    const isCap = y >= height * 0.82;
    const isBase = y <= height * 0.1;
    col[i * 3] = isCap ? 0.99 : isBase ? 0.2 : 0.85;
    col[i * 3 + 1] = isCap ? 0.45 : isBase ? 0.22 : 0.88;
    col[i * 3 + 2] = isCap ? 0.09 : isBase ? 0.28 : 0.92;
  }
  geo.setAttribute("color", new three.BufferAttribute(col, 3));
  return geo;
}

function createFireworkRocketGeometry(three: typeof THREE): THREE.BufferGeometry {
  const geo = new three.LatheGeometry([
    new three.Vector2(0.02, -0.7), new three.Vector2(0.42, -0.68),
    new three.Vector2(0.24, -0.45), new three.Vector2(0.26, 0.24),
    new three.Vector2(0.32, 0.3), new three.Vector2(0.14, 0.62), new three.Vector2(0.01, 0.82),
  ], 10);
  geo.rotateX(Math.PI / 2);
  const pos = geo.attributes.position!;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const z = pos.getZ(i);
    const nose = z > 0.26;
    const fin = z < -0.42;
    col[i * 3] = nose || fin ? 0.96 : 0.98;
    col[i * 3 + 1] = nose ? 0.22 : fin ? 0.78 : 0.96;
    col[i * 3 + 2] = nose ? 0.22 : fin ? 0.1 : 0.98;
  }
  geo.setAttribute("color", new three.BufferAttribute(col, 3));
  return geo;
}

function createBlueShellMesh(three: typeof THREE): THREE.Mesh {
  const geo = new three.LatheGeometry([
    new three.Vector2(0.01, 0.0), new three.Vector2(0.68, 0.04), new three.Vector2(0.76, 0.16),
    new three.Vector2(0.7, 0.34), new three.Vector2(0.48, 0.56), new three.Vector2(0.22, 0.68), new three.Vector2(0.01, 0.72),
  ], 14);
  const pos = geo.attributes.position!;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    const rim = y < 0.2;
    const spike = y > 0.52;
    col[i * 3] = rim || spike ? 0.98 : 0.08;
    col[i * 3 + 1] = rim || spike ? 0.99 : 0.52;
    col[i * 3 + 2] = rim || spike ? 1.0 : 0.98;
  }
  geo.setAttribute("color", new three.BufferAttribute(col, 3));
  const mesh = new three.Mesh(
    geo,
    new three.MeshStandardMaterial({
      vertexColors: true,
      emissive: "#0284C7",
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.25,
    }),
  );
  mesh.visible = false;
  mesh.frustumCulled = false;
  return mesh;
}

export function createGpExtraPropsController(
  three: typeof THREE,
  root: THREE.Group,
  track: KartTrackSpec,
  anisotropy: number,
  initialQuality: WorldGraphicsQuality,
): GpExtraPropsHandles {
  const dummy = new three.Object3D();
  const colorScratch = new three.Color();
  let quality = initialQuality;

  // 1. Spinning 3D Golden Coins (1 draw)
  const coinCount = Math.max(1, track.coinSlots.length);
  const coinInst = new three.InstancedMesh(
    createGoldenCoinGeometry(three),
    new three.MeshStandardMaterial({
      vertexColors: true,
      emissive: "#F59E0B",
      emissiveIntensity: 0.34,
      roughness: 0.22,
      metalness: 0.72,
    }),
    coinCount,
  );
  coinInst.frustumCulled = false;

  // 2. Overhead Thwomp Crusher Drop-Blocks + Warning Floor Pads (2 draws)
  const crusherCount = Math.max(1, track.crushers.length);
  const crusherInst = new three.InstancedMesh(
    new three.BoxGeometry(1, 1.55, 2.5),
    new three.MeshStandardMaterial({
      map: makeGpCrusherHazardTex(three, anisotropy),
      roughness: 0.45,
      metalness: 0.35,
    }),
    crusherCount,
  );
  crusherInst.frustumCulled = false;
  crusherInst.visible = track.crushers.length > 0;

  const crusherPadInst = new three.InstancedMesh(
    new three.PlaneGeometry(1, 2.9),
    new three.MeshBasicMaterial({
      color: "#FFFFFF",
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
    crusherCount,
  );
  crusherPadInst.frustumCulled = false;
  crusherPadInst.visible = track.crushers.length > 0;
  // Precompute track surface elevation Y at every coin & crusher slot (zero GC during sync!)
  const coinElev = new Float32Array(coinCount);
  for (let i = 0; i < track.coinSlots.length; i += 1) {
    const slot = track.coinSlots[i]!;
    projectOntoGpLoopInto(track.loop, slot.x, slot.z, _elevProj);
    coinElev[i] = _elevProj.cy ?? 0;
  }
  const crusherElev = new Float32Array(crusherCount);
  track.crushers.forEach((cr, i) => {
    projectOntoGpLoopInto(track.loop, cr.x, cr.z, _elevProj);
    crusherElev[i] = _elevProj.cy ?? 0;
    dummy.rotation.order = "YXZ";
    dummy.position.set(cr.x, crusherElev[i]! + 0.048, cr.z);
    dummy.rotation.set(-Math.PI / 2, cr.yaw, 0);
    dummy.scale.set(cr.halfWidth * 2, 1, 1);
    dummy.updateMatrix();
    crusherPadInst.setMatrixAt(i, dummy.matrix);
    crusherPadInst.setColorAt(i, colorScratch.setHex(0x1e293b));
  });
  crusherPadInst.instanceMatrix.needsUpdate = true;
  if (crusherPadInst.instanceColor) crusherPadInst.instanceColor.needsUpdate = true;

  // 2b. Track Spring Launch Pads (1 vertex-colored draw, sculpted 3D helical coil springs!)
  const spCount = Math.max(1, track.springPads.length);
  const springPadInst = new three.InstancedMesh(
    createSpringCoilGeometry(three, 1.32, 1.18, 0.44),
    new three.MeshStandardMaterial({ vertexColors: true, emissive: "#F59E0B", emissiveIntensity: 0.32, roughness: 0.28, metalness: 0.35 }),
    spCount,
  );
  springPadInst.visible = track.springPads.length > 0;
  track.springPads.forEach((sp, i) => {
    dummy.rotation.order = "XYZ";
    dummy.position.set(sp.x, sp.y + 0.03, sp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    springPadInst.setMatrixAt(i, dummy.matrix);
  });
  springPadInst.instanceMatrix.needsUpdate = true;

  // 3. Dynamic Hazards (Oil Bombs, Sculpted Firework Rockets, Fake Item Boxes, Coil Spring Traps — 0 draws when empty!)
  const oilBombInst = new three.InstancedMesh(
    new three.CircleGeometry(1, 18),
    new three.MeshStandardMaterial({
      map: makeGpOilSlickTex(three, anisotropy),
      transparent: true, roughness: 0.12, metalness: 0.38, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    }),
    MAX_KART_OIL_BOMBS,
  );
  oilBombInst.frustumCulled = false; oilBombInst.visible = false;

  const fireworkInst = new three.InstancedMesh(
    createFireworkRocketGeometry(three),
    new three.MeshStandardMaterial({ vertexColors: true, emissive: "#F97316", emissiveIntensity: 0.55, roughness: 0.22, metalness: 0.25 }),
    MAX_KART_FIREWORKS,
  );
  fireworkInst.frustumCulled = false; fireworkInst.visible = false;

  const fakeBoxInst = new three.InstancedMesh(
    softBox(three, 1.16, 1.16, 1.16, 0.12),
    new three.MeshStandardMaterial({ color: "#DC2626", emissive: "#F43F5E", emissiveIntensity: 0.72, transparent: true, opacity: 0.86, roughness: 0.18 }),
    MAX_KART_FAKE_BOXES,
  );
  fakeBoxInst.frustumCulled = false; fakeBoxInst.visible = false;

  const springTrapInst = new three.InstancedMesh(
    createSpringCoilGeometry(three, 1.02, 0.94, 0.38),
    new three.MeshStandardMaterial({ vertexColors: true, emissive: "#EC4899", emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.3 }),
    MAX_KART_SPRING_TRAPS,
  );
  springTrapInst.frustumCulled = false; springTrapInst.visible = false;

  // 4. Winged Spiny Blue Shell + Coin Magnet Aura Ring + Superpower Shockwave Burst (0 draws when inactive!)
  const blueShellMesh = createBlueShellMesh(three);
  const magnetRingMesh = new three.Mesh(
    new three.RingGeometry(1.5, 2.05, 24),
    new three.MeshBasicMaterial({
      color: "#E879F9",
      transparent: true,
      opacity: 0.58,
      side: three.DoubleSide,
      depthWrite: false,
      blending: three.AdditiveBlending,
      toneMapped: false,
    }),
  );
  magnetRingMesh.rotation.x = -Math.PI / 2;
  magnetRingMesh.visible = false;
  magnetRingMesh.frustumCulled = false;

  const abilityWaveMat = new three.MeshBasicMaterial({
    color: "#FACC15",
    transparent: true,
    opacity: 0.82,
    side: three.DoubleSide,
    depthWrite: false,
    blending: three.AdditiveBlending,
    toneMapped: false,
  });
  const abilityWaveMesh = new three.Mesh(new three.RingGeometry(0.9, 1.85, 28), abilityWaveMat);
  abilityWaveMesh.rotation.x = -Math.PI / 2;
  abilityWaveMesh.visible = false;
  abilityWaveMesh.frustumCulled = false;
  let lastAbilitySeq = -1;
  let abilityWaveStartSec = -10;
  const oilHints = new Int16Array(MAX_KART_OIL_BOMBS).fill(-1);
  const fwHints = new Int16Array(MAX_KART_FIREWORKS).fill(-1);
  const fbHints = new Int16Array(MAX_KART_FAKE_BOXES).fill(-1);
  const spHints = new Int16Array(MAX_KART_SPRING_TRAPS).fill(-1);

  root.add(coinInst, crusherInst, crusherPadInst, springPadInst, oilBombInst, fireworkInst, fakeBoxInst, springTrapInst, blueShellMesh, magnetRingMesh, abilityWaveMesh);

  return {
    setQuality(nextQuality) {
      quality = nextQuality;
      if (isPotatoQuality(quality)) {
        magnetRingMesh.visible = false;
        abilityWaveMesh.visible = false;
      }
    },
    sync(frame, tSec) {
      // 1. Coins
      dummy.rotation.order = "YXZ";
      for (let i = 0; i < track.coinSlots.length; i += 1) {
        const slot = track.coinSlots[i]!;
        const active = frame.items.coinsActive[i] !== false;
        if (active) {
          dummy.position.set(slot.x, coinElev[i]! + 0.72 + Math.sin(tSec * 3.4 + i * 0.7) * 0.14, slot.z);
          dummy.rotation.set(0, tSec * 3.1 + i * 0.5, 0);
          dummy.scale.setScalar(1);
        } else {
          dummy.position.set(slot.x, -8, slot.z);
          dummy.scale.setScalar(0.001);
        }
        dummy.updateMatrix();
        coinInst.setMatrixAt(i, dummy.matrix);
      }
      coinInst.instanceMatrix.needsUpdate = true;

      // 2. Crushers
      const raceSec = Math.max(frame.totalRaceSec, frame.simTimeSec);
      for (let i = 0; i < track.crushers.length; i += 1) {
        const cr = track.crushers[i]!;
        evalCrusherInto(cr, raceSec, _crusherOut);
        dummy.rotation.order = "YXZ";
        dummy.position.set(cr.x, crusherElev[i]! + _crusherOut.heightY + 0.78, cr.z);
        dummy.rotation.set(0, cr.yaw, 0);
        dummy.scale.set(cr.halfWidth * 2, 1, 1);
        dummy.updateMatrix();
        crusherInst.setMatrixAt(i, dummy.matrix);

        const padHex = _crusherOut.phase === "down"
          ? 0xef4444
          : _crusherOut.phase === "warn"
            ? 0xfacc15
            : 0x1e293b;
        crusherPadInst.setColorAt(i, colorScratch.setHex(padHex));
      }
      if (track.crushers.length > 0) {
        crusherInst.instanceMatrix.needsUpdate = true;
        if (crusherPadInst.instanceColor) crusherPadInst.instanceColor.needsUpdate = true;
      }

      // 3. Oil Bombs
      const bombs = frame.items.oilBombs;
      oilBombInst.visible = bombs.length > 0;
      if (oilBombInst.visible) {
        dummy.rotation.order = "XYZ";
        for (let i = 0; i < MAX_KART_OIL_BOMBS; i += 1) {
          const ob = bombs[i];
          if (ob) {
            projectOntoGpLoopInto(track.loop, ob.x, ob.z, _elevProj, oilHints[i]);
            oilHints[i] = _elevProj.segIndex ?? -1;
            dummy.position.set(ob.x, (_elevProj.cy ?? 0) + 0.052, ob.z);
            dummy.rotation.set(-Math.PI / 2, 0, i * 0.9);
            dummy.scale.setScalar(ob.radius);
          } else {
            oilHints[i] = -1;
            dummy.position.set(0, -10, 0);
            dummy.scale.setScalar(0.001);
          }
          dummy.updateMatrix();
          oilBombInst.setMatrixAt(i, dummy.matrix);
        }
        oilBombInst.instanceMatrix.needsUpdate = true;
      }

      // 3b. Firework Rockets, Fake Boxes & Spring Traps
      dummy.rotation.order = "YXZ";
      const fws = frame.items.fireworks;
      fireworkInst.visible = fws.length > 0;
      if (fireworkInst.visible) {
        for (let i = 0; i < MAX_KART_FIREWORKS; i += 1) {
          const fw = fws[i];
          if (fw) {
            projectOntoGpLoopInto(track.loop, fw.x, fw.z, _elevProj, fwHints[i]);
            fwHints[i] = _elevProj.segIndex ?? -1;
            dummy.position.set(fw.x, (_elevProj.cy ?? 0) + 0.65, fw.z);
            dummy.rotation.set(0, fw.yaw, tSec * 8); dummy.scale.setScalar(1);
          } else { fwHints[i] = -1; dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001); }
          dummy.updateMatrix(); fireworkInst.setMatrixAt(i, dummy.matrix);
        }
        fireworkInst.instanceMatrix.needsUpdate = true;
      }
      const fbs = frame.items.fakeBoxes;
      fakeBoxInst.visible = fbs.length > 0;
      if (fakeBoxInst.visible) {
        for (let i = 0; i < MAX_KART_FAKE_BOXES; i += 1) {
          const fb = fbs[i];
          if (fb) {
            projectOntoGpLoopInto(track.loop, fb.x, fb.z, _elevProj, fbHints[i]);
            fbHints[i] = _elevProj.segIndex ?? -1;
            dummy.position.set(fb.x, (_elevProj.cy ?? 0) + 0.95 + Math.sin(tSec * 3 + i) * 0.12, fb.z);
            dummy.rotation.set(0.6, tSec * 2 + i, 0.78); dummy.scale.setScalar(1);
          } else { fbHints[i] = -1; dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001); }
          dummy.updateMatrix(); fakeBoxInst.setMatrixAt(i, dummy.matrix);
        }
        fakeBoxInst.instanceMatrix.needsUpdate = true;
      }
      const sps = frame.items.springTraps;
      springTrapInst.visible = sps.length > 0;
      if (springTrapInst.visible) {
        for (let i = 0; i < MAX_KART_SPRING_TRAPS; i += 1) {
          const sp = sps[i];
          if (sp) {
            projectOntoGpLoopInto(track.loop, sp.x, sp.z, _elevProj, spHints[i]);
            spHints[i] = _elevProj.segIndex ?? -1;
            dummy.position.set(sp.x, (_elevProj.cy ?? 0) + 0.14, sp.z);
            dummy.rotation.set(0, tSec * 2, 0); dummy.scale.setScalar(1);
          } else { spHints[i] = -1; dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001); }
          dummy.updateMatrix(); springTrapInst.setMatrixAt(i, dummy.matrix);
        }
        springTrapInst.instanceMatrix.needsUpdate = true;
      }

      // 4. Spiny Blue Shell
      const bs = frame.items.blueShell;
      blueShellMesh.visible = bs.active;
      if (bs.active) {
        blueShellMesh.position.set(bs.x, bs.y, bs.z);
        blueShellMesh.rotation.set(bs.diving ? 0.45 : 0, tSec * 12, 0);
        const s = bs.diving ? 1.25 : 1.05;
        blueShellMesh.scale.setScalar(s);
      }

      // 5. Coin Magnet Ring
      const showMag = !isPotatoQuality(quality) && frame.player.magnetActive;
      magnetRingMesh.visible = showMag;
      if (showMag) {
        magnetRingMesh.position.set(frame.player.x, frame.player.elevationY + 0.14 + frame.player.hopY, frame.player.z);
        magnetRingMesh.rotation.z = tSec * 3.8;
        const pulse = 1.0 + Math.sin(tSec * 8) * 0.16;
        magnetRingMesh.scale.setScalar(pulse);
      }

      // 6. Signature Superpower [Q] 3D Expanding Shockwave + Active Aura Ring
      if (frame.status === "countdown") {
        lastAbilitySeq = frame.items.abilitySeq;
        abilityWaveStartSec = -10;
      } else if (lastAbilitySeq === -1) {
        lastAbilitySeq = frame.items.abilitySeq;
      } else if (frame.items.abilitySeq > lastAbilitySeq) {
        lastAbilitySeq = frame.items.abilitySeq;
        abilityWaveStartSec = tSec;
      }
      const waveAge = tSec - abilityWaveStartSec;
      const showWave = !isPotatoQuality(quality) && ((waveAge >= 0 && waveAge < 0.72) || frame.items.abilityActiveTimer > 0);
      abilityWaveMesh.visible = showWave;
      if (showWave) {
        const spec = getKartChassisSpec(frame.kartId);
        abilityWaveMesh.position.set(frame.player.x, frame.player.elevationY + 0.24 + frame.player.hopY, frame.player.z);
        abilityWaveMesh.rotation.z = -tSec * 5.2;
        if (waveAge >= 0 && waveAge < 0.72) {
          const u = waveAge / 0.72;
          abilityWaveMesh.scale.setScalar(1.0 + u * 4.8);
          abilityWaveMat.opacity = Math.max(0.08, (1 - u) * 0.88);
          abilityWaveMat.color.set(spec.accentHex);
        } else {
          abilityWaveMesh.scale.setScalar(1.18 + Math.sin(tSec * 12) * 0.14);
          abilityWaveMat.opacity = 0.48;
          abilityWaveMat.color.set(spec.bodyHex);
        }
      }
    },
  };
}
