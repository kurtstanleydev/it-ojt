import type * as THREE from "three";
import type { RacquetLiveFrame } from "@/lib/world/games/racquet-types";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import {
  buildAimChevronGeometry,
  buildDashGhostGeometry,
  buildLightningBoltGeometry,
} from "@/lib/world/outdoors/sports-court-props";
import type { WorldGraphicsQuality } from "@/lib/world/types";

const GHOST_COUNT = 3;
const ZEPHYR_RINGS = 3;
const FROST_SHARDS = 6;

interface GhostSlot {
  x: number; y: number; z: number; yaw: number; tiltX: number; tiltZ: number;
  age: number; maxAge: number; gold: boolean;
}
interface ShardSlot {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  spin: number; age: number; maxAge: number;
}

export interface RacquetSpiritVfxController {
  root: THREE.Group;
  reset: () => void;
  sync: (
    frame: RacquetLiveFrame, dt: number, nowSec: number, quality: WorldGraphicsQuality,
    selfX: number, selfZ: number, selfJump: number, rivalX: number, rivalZ: number,
  ) => void;
}

/**
 * Zero-GC Racket Rivals 3D Spirit Ultimates, Dive/Air-Dash Ghost Afterimages,
 * Diegetic Court Aim Beacon, Golden Self-Set "SPIKE RING", and Awakening Pillar Burst.
 * Strictly 0 draws when idle or off-court, and safely AgX-calibrated (0% clipped whites).
 */
export function createRacquetSpiritVfx(
  three: typeof THREE,
  parent: THREE.Object3D,
): RacquetSpiritVfxController {
  const root = new three.Group();
  const makeMat = (color: string, opacity: number, additive = false, doubleSide = true) =>
    new three.MeshBasicMaterial({
      color, opacity, transparent: true, depthWrite: false,
      side: doubleSide ? three.DoubleSide : three.FrontSide,
      blending: additive ? three.AdditiveBlending : three.NormalBlending,
    });

  // 1. 3 Pooled Dive-Dash & Air-Dash Ghost Afterimages (1 InstancedMesh, off on Potato!)
  const ghostInst = new three.InstancedMesh(buildDashGhostGeometry(three), makeMat("#FFFFFF", 0.44, true, false), GHOST_COUNT);
  ghostInst.frustumCulled = false;
  ghostInst.visible = false;
  const ghosts: GhostSlot[] = Array.from({ length: GHOST_COUNT }, () => ({
    x: 0, y: -10, z: 0, yaw: 0, tiltX: 0, tiltZ: 0, age: 1, maxAge: 0.28, gold: false,
  }));

  // 2. Diegetic 3D Court Aim Beacon (Badminton shot-placement chevron + ring)
  const aimGroup = new three.Group();
  aimGroup.visible = false;
  const aimMat = makeMat("#38BDF8", 0.62);
  const aimChevron = new three.Mesh(buildAimChevronGeometry(three), aimMat);
  const aimRing = new three.Mesh(new three.RingGeometry(0.32, 0.4, 20), aimMat);
  aimRing.rotation.x = -Math.PI / 2;
  aimRing.position.z = 0.06;
  aimGroup.add(aimChevron, aimRing);

  // 3. Golden Self-Set "SPIKE RING" (pulsing double ground ring + aerial strike-height halo)
  const spikeRingGroup = new three.Group();
  spikeRingGroup.visible = false;
  const spikeOuter = new three.Mesh(new three.RingGeometry(0.62, 0.76, 26), makeMat("#FACC15", 0.82));
  spikeOuter.rotation.x = -Math.PI / 2;
  const spikeInner = new three.Mesh(new three.RingGeometry(0.3, 0.42, 22), makeMat("#F59E0B", 0.74));
  spikeInner.rotation.x = -Math.PI / 2;
  spikeInner.position.y = 0.005;
  const spikeHalo = new three.Mesh(new three.TorusGeometry(0.46, 0.032, 6, 20), makeMat("#FDE047", 0.56, true));
  spikeHalo.rotation.x = Math.PI / 2;
  spikeRingGroup.add(spikeOuter, spikeInner, spikeHalo);

  // 4A. Zephyr Curve ("curve"): 3 spinning cyan/emerald wind-vortex rings spiraling along shuttle flight
  const zephyrMat = makeMat("#2DD4BF", 0.62, true, false);
  const zephyrInst = new three.InstancedMesh(new three.TorusGeometry(0.34, 0.034, 6, 18), zephyrMat, ZEPHYR_RINGS);
  zephyrInst.frustumCulled = false;
  zephyrInst.visible = false;

  // 4B. Frost Freeze ("frost"): 6 crystalline octahedron shards + glowing frost-hex ring around slowed rival
  const frostShardInst = new three.InstancedMesh(new three.OctahedronGeometry(0.14, 0), makeMat("#7DD3FC", 0.8, true, false), FROST_SHARDS);
  frostShardInst.frustumCulled = false;
  frostShardInst.visible = false;
  const frostShards: ShardSlot[] = Array.from({ length: FROST_SHARDS }, () => ({
    x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, age: 1, maxAge: 0.6,
  }));

  const frostHexGroup = new three.Group();
  frostHexGroup.visible = false;
  const frostHexMat = makeMat("#818CF8", 0.72);
  const frostHexOuter = new three.Mesh(new three.RingGeometry(0.66, 0.84, 6), frostHexMat);
  frostHexOuter.rotation.x = -Math.PI / 2;
  const frostHexInnerMat = makeMat("#BAE6FD", 0.52, true);
  const frostHexInner = new three.Mesh(new three.RingGeometry(0.42, 0.54, 6), frostHexInnerMat);
  frostHexInner.rotation.x = -Math.PI / 2;
  frostHexInner.position.y = 0.008;
  frostHexGroup.add(frostHexOuter, frostHexInner);

  // 4C. Thunder Slam ("slam"): vertical golden lightning bolt pillar (y=0..10m) + shockwave crater ring
  const thunderGroup = new three.Group();
  thunderGroup.visible = false;
  const thunderBoltMat = makeMat("#FACC15", 0.76, true);
  const thunderBolt = new three.Mesh(buildLightningBoltGeometry(three), thunderBoltMat);
  const thunderCoreMat = makeMat("#FDE047", 0.36, true);
  const thunderCore = new three.Mesh(new three.CylinderGeometry(0.065, 0.16, 10, 8, 1, true), thunderCoreMat);
  thunderCore.position.y = 5.0;
  const thunderCraterMat = makeMat("#F59E0B", 0.78, true);
  const thunderCrater = new three.Mesh(new three.RingGeometry(0.24, 0.58, 24), thunderCraterMat);
  thunderCrater.rotation.x = -Math.PI / 2;
  thunderCrater.position.y = 0.07;
  thunderGroup.add(thunderBolt, thunderCore, thunderCrater);

  // 5. Awakening Overdrive Pillar Burst ([2] activation: translucent golden aura beam + starburst ground ring)
  const awakenGroup = new three.Group();
  awakenGroup.visible = false;
  const awakenBeamMat = makeMat("#F59E0B", 0.28, true);
  const awakenBeam = new three.Mesh(new three.CylinderGeometry(0.36, 0.48, 8.0, 14, 1, true), awakenBeamMat);
  awakenBeam.position.y = 4.0;
  const awakenCoreMat = makeMat("#FDE047", 0.24, true);
  const awakenCore = new three.Mesh(new three.CylinderGeometry(0.12, 0.2, 8.0, 10, 1, true), awakenCoreMat);
  awakenCore.position.y = 4.0;
  const awakenBurstRingMat = makeMat("#FACC15", 0.72, true);
  const awakenBurstRing = new three.Mesh(new three.RingGeometry(0.32, 0.74, 16), awakenBurstRingMat);
  awakenBurstRing.rotation.x = -Math.PI / 2;
  awakenBurstRing.position.y = 0.075;
  awakenGroup.add(awakenBeam, awakenCore, awakenBurstRing);

  root.add(ghostInst, aimGroup, spikeRingGroup, zephyrInst, frostShardInst, frostHexGroup, thunderGroup, awakenGroup);
  parent.add(root);

  const dummy = new three.Object3D();
  const tmpColor = new three.Color();
  const velDir = new three.Vector3();
  const upVec = new three.Vector3(0, 0, 1);
  const ringQuat = new three.Quaternion();

  let ghostCursor = 0, ghostSpawnAcc = 0, lastSpiritSeq = 0, lastAwakenSeq = 0;
  let initialized = false, zephyrT = 0, thunderT = 0, awakenPillarT = 0;

  function reset(): void {
    initialized = false;
    ghostSpawnAcc = 0; zephyrT = 0; thunderT = 0; awakenPillarT = 0;
    for (let i = 0; i < GHOST_COUNT; i += 1) ghosts[i]!.age = 1;
    for (let i = 0; i < FROST_SHARDS; i += 1) frostShards[i]!.age = 1;
    ghostInst.visible = aimGroup.visible = spikeRingGroup.visible = zephyrInst.visible = false;
    frostShardInst.visible = frostHexGroup.visible = thunderGroup.visible = awakenGroup.visible = false;
  }

  function spawnFrostShards(x: number, z: number): void {
    for (let i = 0; i < FROST_SHARDS; i += 1) {
      const sh = frostShards[i]!;
      const ang = (Math.PI * 2 * i) / FROST_SHARDS + 0.25;
      sh.x = x + Math.cos(ang) * 0.25; sh.y = 0.65 + (i % 3) * 0.26; sh.z = z + Math.sin(ang) * 0.25;
      sh.vx = Math.cos(ang) * (2.6 + (i % 2) * 0.85);
      sh.vy = 2.4 + (i % 3) * 0.7;
      sh.vz = Math.sin(ang) * (2.6 + ((i + 1) % 2) * 0.85);
      sh.spin = 6 + i * 1.4; sh.age = 0; sh.maxAge = 0.52 + (i % 2) * 0.14;
    }
    frostShardInst.visible = true;
  }

  return {
    root,
    reset,
    sync(frame, dt, nowSec, quality, selfX, selfZ, selfJump, rivalX, rivalZ) {
      const potato = isPotatoQuality(quality);
      const low = isLowQuality(quality);
      const isBadminton = frame.sport === "badminton";
      const isGuest = frame.perspective === "opponent";

      if (!initialized) {
        initialized = true;
        lastSpiritSeq = frame.spiritFxSeq;
        lastAwakenSeq = frame.awakenBurstSeq;
      }

      // 1. Diegetic 3D Court Aim Beacon (Badminton rallies)
      const showAim = isBadminton && frame.phase === "rally";
      aimGroup.visible = showAim;
      if (showAim) {
        aimGroup.position.set(frame.playerAimX, 0.06, frame.playerAimZ);
        aimGroup.rotation.y = isGuest ? Math.PI : 0;
        const aimHex = frame.awakenTimer > 0 ? 0xfacc15
          : frame.spiritArmed ? (frame.spirit === "frost" ? 0x818cf8 : frame.spirit === "slam" ? 0xf59e0b : 0x2dd4bf)
            : frame.playerCharge > 0.12 ? 0xf59e0b : 0x38bdf8;
        aimMat.color.setHex(aimHex);
        aimMat.opacity = potato ? 0.5 : 0.56 + Math.sin(nowSec * 8) * 0.12;
        aimGroup.scale.setScalar(0.96 + (frame.playerCharge > 0.12 ? frame.playerCharge * 0.26 : Math.sin(nowSec * 9) * 0.06));
      }

      // 2. Golden Self-Set "SPIKE RING" under high popped shuttle
      const showSpikeRing = isBadminton && frame.phase === "rally" && frame.isSelfSet;
      spikeRingGroup.visible = showSpikeRing;
      if (showSpikeRing) {
        spikeRingGroup.position.set(frame.ballX, 0.062, frame.ballZ);
        spikeOuter.scale.setScalar(1 + Math.sin(nowSec * 16) * 0.11);
        spikeInner.scale.setScalar(Math.max(0.55, Math.min(1.25, 0.65 + frame.setWindowTimer * 0.42)));
        spikeHalo.visible = !potato;
        if (!potato) {
          spikeHalo.position.y = Math.max(0.28, frame.ballY - 0.14);
          spikeHalo.rotation.z = nowSec * 5.2;
          spikeHalo.scale.setScalar(0.92 + Math.sin(nowSec * 14) * 0.12);
        }
      }

      if (potato) {
        ghostInst.visible = zephyrInst.visible = frostShardInst.visible = false;
        frostHexGroup.visible = thunderGroup.visible = awakenGroup.visible = false;
        lastSpiritSeq = frame.spiritFxSeq;
        lastAwakenSeq = frame.awakenBurstSeq;
        return;
      }

      // 3. Pooled Dive-Dash & Air-Dash Ghost Afterimages
      if (frame.playerDashT > 0 || frame.diveSlideT > 0) {
        ghostSpawnAcc += dt;
        if (ghostSpawnAcc >= (low ? 0.065 : 0.044)) {
          ghostSpawnAcc = 0;
          const g = ghosts[ghostCursor]!;
          ghostCursor = (ghostCursor + 1) % GHOST_COUNT;
          g.x = selfX; g.y = selfJump; g.z = selfZ;
          g.yaw = isGuest ? 0 : Math.PI;
          g.tiltX = frame.diveSlideT > 0 ? 0.56 : 0.28;
          g.tiltZ = -frame.playerDashDirX * (isGuest ? -0.35 : 0.35);
          g.age = 0; g.maxAge = 0.28; g.gold = frame.awakenTimer > 0;
          ghostInst.visible = true;
        }
      } else {
        ghostSpawnAcc = 0.05;
      }

      if (ghostInst.visible) {
        let alive = 0;
        for (let i = 0; i < GHOST_COUNT; i += 1) {
          const g = ghosts[i]!;
          if (g.age < g.maxAge) {
            g.age += dt;
            const k = Math.max(0, 1 - g.age / g.maxAge);
            dummy.position.set(g.x, g.y + (1 - k) * 0.06, g.z);
            dummy.rotation.set(g.tiltX * k, g.yaw, g.tiltZ * k);
            dummy.scale.set(0.92 + k * 0.14, 0.94 + k * 0.1, 0.82 + k * 0.16);
            tmpColor.setHex(g.gold ? 0xf59e0b : 0x22d3ee).multiplyScalar(k * 0.85);
            ghostInst.setColorAt(i, tmpColor);
            alive += 1;
          } else {
            dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001);
          }
          dummy.updateMatrix();
          ghostInst.setMatrixAt(i, dummy.matrix);
        }
        ghostInst.instanceMatrix.needsUpdate = true;
        if (ghostInst.instanceColor) ghostInst.instanceColor.needsUpdate = true;
        if (alive === 0) ghostInst.visible = false;
      }

      // 4. Signature Spirit Ultimate Triggers
      if (frame.spiritFxSeq !== lastSpiritSeq) {
        lastSpiritSeq = frame.spiritFxSeq;
        if (frame.lastSpiritUsed === "curve") { zephyrT = 1.15; zephyrInst.visible = true; }
        else if (frame.lastSpiritUsed === "frost") spawnFrostShards(frame.spiritFxX, frame.spiritFxZ);
        else if (frame.lastSpiritUsed === "slam") {
          thunderT = 0.65;
          thunderGroup.position.set(frame.spiritFxX, 0, frame.spiritFxZ);
          thunderGroup.visible = true;
        }
      }

      // 4A. Zephyr Curve Vortex Rings
      if (zephyrT > 0) {
        zephyrT = Math.max(0, zephyrT - dt);
        if (zephyrT <= 0 || frame.phase !== "rally") {
          zephyrT = 0; zephyrInst.visible = false;
        } else {
          const spdSq = frame.ballVx * frame.ballVx + frame.ballVy * frame.ballVy + frame.ballVz * frame.ballVz;
          if (spdSq > 0.25) velDir.set(frame.ballVx, frame.ballVy, frame.ballVz).normalize();
          else velDir.set(0, 0, -1);
          ringQuat.setFromUnitVectors(upVec, velDir);
          const fade = Math.min(1, zephyrT / 0.35);
          zephyrMat.opacity = 0.58 * fade;
          const activeRings = low ? 2 : ZEPHYR_RINGS;
          for (let i = 0; i < ZEPHYR_RINGS; i += 1) {
            if (i < activeRings) {
              const off = i * 0.44, sp = nowSec * (11 + i * 3) + i * 2.1;
              dummy.position.set(
                frame.ballX - velDir.x * off + Math.cos(sp) * 0.08,
                Math.max(0.18, frame.ballY - velDir.y * off + Math.sin(sp) * 0.08),
                frame.ballZ - velDir.z * off,
              );
              dummy.quaternion.copy(ringQuat);
              dummy.rotateZ(sp);
              dummy.scale.setScalar((1.08 - i * 0.22) * (0.72 + fade * 0.34));
            } else {
              dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001);
            }
            dummy.updateMatrix();
            zephyrInst.setMatrixAt(i, dummy.matrix);
          }
          zephyrInst.instanceMatrix.needsUpdate = true;
        }
      }

      // 4B. Frost Shards + Chilled Rival Frost-Hex Ring
      if (frostShardInst.visible) {
        let alive = 0;
        for (let i = 0; i < FROST_SHARDS; i += 1) {
          const sh = frostShards[i]!;
          if (sh.age < sh.maxAge) {
            sh.age += dt; sh.vy -= 7.8 * dt;
            sh.x += sh.vx * dt; sh.y = Math.max(0.08, sh.y + sh.vy * dt); sh.z += sh.vz * dt;
            const k = Math.max(0.001, 1 - sh.age / sh.maxAge);
            dummy.position.set(sh.x, sh.y, sh.z);
            dummy.rotation.set(sh.age * sh.spin, sh.age * sh.spin * 0.7, 0);
            dummy.scale.set(k * 0.85, k * 1.65, k * 0.85);
            alive += 1;
          } else {
            dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001);
          }
          dummy.updateMatrix();
          frostShardInst.setMatrixAt(i, dummy.matrix);
        }
        frostShardInst.instanceMatrix.needsUpdate = true;
        if (alive === 0) frostShardInst.visible = false;
      }

      frostHexGroup.visible = frame.opponentSlowTimer > 0;
      if (frostHexGroup.visible) {
        frostHexGroup.position.set(rivalX, 0.068, rivalZ);
        const a = Math.min(1, frame.opponentSlowTimer / 0.45);
        frostHexOuter.rotation.z = nowSec * 1.4;
        frostHexInner.rotation.z = -nowSec * 2.4;
        frostHexMat.opacity = 0.68 * a;
        frostHexInnerMat.opacity = 0.48 * a;
        frostHexGroup.scale.setScalar(0.96 + Math.sin(nowSec * 10) * 0.06);
      }

      // 4C. Thunder Slam Vertical Lightning Pillar + Shockwave Crater
      if (thunderT > 0) {
        thunderT = Math.max(0, thunderT - dt);
        if (thunderT <= 0) thunderGroup.visible = false;
        else {
          const prog = 1 - thunderT / 0.65;
          const boltAlpha = Math.max(0, 1 - prog * 1.9);
          thunderBolt.visible = thunderCore.visible = boltAlpha > 0.02;
          if (thunderBolt.visible) {
            thunderBolt.rotation.y = Math.floor(nowSec * 36) * 1.1;
            const wSc = 0.68 + boltAlpha * 0.42;
            thunderBolt.scale.set(wSc, 1, wSc);
            thunderCore.scale.set(wSc * 0.85, 1, wSc * 0.85);
            thunderBoltMat.opacity = boltAlpha * 0.74;
            thunderCoreMat.opacity = boltAlpha * 0.36;
          }
          thunderCrater.scale.setScalar(0.75 + prog * 4.4);
          thunderCraterMat.opacity = (1 - prog) * 0.76;
        }
      }

      // 5. Awakening Overdrive Pillar Burst ([2])
      if (frame.awakenBurstSeq !== lastAwakenSeq) {
        lastAwakenSeq = frame.awakenBurstSeq;
        awakenPillarT = 0.62;
        awakenGroup.visible = true;
      }
      if (awakenPillarT > 0) {
        awakenPillarT = Math.max(0, awakenPillarT - dt);
        if (awakenPillarT <= 0) awakenGroup.visible = false;
        else {
          const p = 1 - awakenPillarT / 0.62;
          awakenGroup.position.set(selfX, 0, selfZ);
          const rad = Math.max(0.08, p < 0.25 ? 0.5 + (p / 0.25) * 0.68 : 1.18 * (1 - (p - 0.25) / 0.75));
          awakenBeam.scale.set(rad, 1, rad);
          awakenCore.scale.set(rad * 0.72, 1, rad * 0.72);
          awakenBeam.rotation.y = nowSec * 5.2;
          const fade = 1 - p;
          awakenBeamMat.opacity = fade * 0.28;
          awakenCoreMat.opacity = fade * 0.22;
          awakenBurstRing.scale.setScalar(0.85 + p * 3.8);
          awakenBurstRing.rotation.z = nowSec * 4.5;
          awakenBurstRingMat.opacity = fade * 0.72;
        }
      }
    },
  };
}
