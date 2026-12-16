/**
 * Rival AI racing brain & track obstacle collision stepping across all 6 GP circuits.
 */
import { sampleGpLoop, type GpLoopSample } from "@/lib/world/vehicles/kart-gp-layout";
import type { KartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import {
  rollKartItemForPosition,
  spawnKartBanana,
  spawnKartShell,
  type KartBananaHazard,
  type KartItemBoxState,
  type KartItemKind,
  type KartShellProjectile,
} from "@/lib/world/vehicles/kart-items";

export type KartRaceDifficulty = "club" | "pro" | "apex";

export interface AiRivalInternal {
  id: string;
  arcDist: number;
  laneOffset: number;
  baseLane: number;
  lanePhase: number;
  baseKph: number;
  cornerSkill: number;
  speedKph: number;
  lap: number;
  passedMid: boolean;
  finished: boolean;
  finishSec: number;
  x: number;
  z: number;
  yaw: number;
  steerAngle: number;
  wheelSpin: number;
  boostTimer: number;
  bodyRoll: number;
  airY: number;
  airVy: number;
  spinOutTimer: number;
  spinOutDuration: number;
  spinOutDir: -1 | 1;
  dizzyTimer: number;
  bumpCooldown: number;
  shieldTimer: number;
  heldItem: KartItemKind | null;
  itemUseTimer: number;
  prevPeakTurn: number;
}

const _rvSample: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };

export function stepRivalKart(
  rv: AiRivalInternal,
  track: KartTrackSpec,
  playerProg: number,
  difficulty: KartRaceDifficulty,
  itemBoxes: KartItemBoxState[],
  bananas: KartBananaHazard[],
  shells: KartShellProjectile[],
  dt: number,
  raceSec: number,
): void {
  const loop = track.loop;
  const len = loop.totalLength;
  const isApex = difficulty === "apex";
  const isPro = difficulty === "pro" || isApex;

  if (rv.boostTimer > 0) rv.boostTimer = Math.max(0, rv.boostTimer - dt);
  if (rv.shieldTimer > 0) rv.shieldTimer = Math.max(0, rv.shieldTimer - dt);
  if (rv.spinOutTimer > 0) rv.spinOutTimer = Math.max(0, rv.spinOutTimer - dt);
  if (rv.dizzyTimer > 0) rv.dizzyTimer = Math.max(0, rv.dizzyTimer - dt);
  if (rv.bumpCooldown > 0) rv.bumpCooldown = Math.max(0, rv.bumpCooldown - dt);

  if (rv.airY > 0 || rv.airVy > 0) {
    rv.airY += rv.airVy * dt;
    rv.airVy -= 18.5 * dt;
    if (rv.airY <= 0) {
      rv.airY = 0;
      rv.airVy = 0;
      rv.boostTimer = Math.max(rv.boostTimer, 0.85);
    }
  }

  sampleGpLoop(loop, rv.arcDist, _rvSample);

  for (let p = 0; p < track.boostPads.length; p += 1) {
    const pad = track.boostPads[p]!;
    if ((rv.x - pad.x) ** 2 + (rv.z - pad.z) ** 2 < 3.1 * 3.1 && rv.boostTimer <= 0) {
      rv.boostTimer = isApex ? 1.35 : 1.15;
    }
  }
  if (rv.airY <= 0.02) {
    for (let r = 0; r < track.jumpRamps.length; r += 1) {
      const ramp = track.jumpRamps[r]!;
      if ((rv.x - ramp.x) ** 2 + (rv.z - ramp.z) ** 2 < 2.9 * 2.9) {
        rv.airVy = 7.0;
        break;
      }
    }
  }

  if (!rv.heldItem && !rv.finished) {
    for (let i = 0; i < itemBoxes.length; i += 1) {
      const box = itemBoxes[i]!;
      if (box.respawnTimer > 0) continue;
      if ((rv.x - box.x) ** 2 + (rv.z - box.z) ** 2 <= 2.3 * 2.3) {
        box.respawnTimer = 5.0;
        if (isPro) {
          const rvArc = !rv.passedMid && rv.arcDist > len * 0.75 ? rv.arcDist - len : rv.arcDist;
          const rvProg = (rv.lap - 1) * len + rvArc;
          const approxPos: 1 | 2 | 3 | 4 = rvProg >= playerProg ? 1 : 3;
          rv.heldItem = rollKartItemForPosition(approxPos, raceSec * 7 + i * 13);
          rv.itemUseTimer = isApex ? 1.4 : 2.3;
        }
        break;
      }
    }
  } else if (rv.heldItem && !rv.finished && rv.spinOutTimer <= 0) {
    rv.itemUseTimer -= dt;
    if (rv.itemUseTimer <= 0) {
      const item = rv.heldItem;
      rv.heldItem = null;
      if (item === "nitro") rv.boostTimer = Math.max(rv.boostTimer, 1.45);
      else if (item === "shield") rv.shieldTimer = 5.5;
      else if (item === "banana") spawnKartBanana(bananas, rv.id, rv.x, rv.z, rv.yaw);
      else if (item === "shell") spawnKartShell(shells, rv.id, rv.arcDist, rv.laneOffset, rv.x, rv.z, rv.yaw);
    }
  }

  const curTurn = _rvSample.turnRate;
  sampleGpLoop(loop, rv.arcDist + 14, _rvSample);
  const peakTurn = Math.max(Math.abs(curTurn), Math.abs(_rvSample.turnRate));
  if (isPro && rv.prevPeakTurn > 0.042 && peakTurn < 0.024 && rv.boostTimer <= 0 && rv.spinOutTimer <= 0) {
    rv.boostTimer = isApex ? 1.15 : 0.78;
  }
  rv.prevPeakTurn = peakTurn;

  const cornerSlow = Math.min(isApex ? 18 : 24, peakTurn * 330 * rv.cornerSkill);
  const rvArc = !rv.passedMid && rv.arcDist > len * 0.75 ? rv.arcDist - len : rv.arcDist;
  const gap = playerProg - ((rv.lap - 1) * len + rvArc);
  const rubber = isApex
    ? Math.max(-2.5, Math.min(12.5, gap * 0.16))
    : isPro
      ? Math.max(-3.5, Math.min(10.0, gap * 0.13))
      : Math.max(-5.0, Math.min(7.0, gap * 0.1));
  const boostBonus = rv.boostTimer > 0 ? (isApex ? 22 : 18) : 0;
  const targetKph = rv.finished
    ? 36
    : rv.spinOutTimer > 0
      ? 26
      : Math.max(54, rv.baseKph - cornerSlow + rubber + boostBonus);
  const accel = targetKph > rv.speedKph ? (isApex ? 56 : isPro ? 48 : 40) : 64;
  rv.speedKph += Math.max(-accel * dt, Math.min(accel * dt, targetKph - rv.speedKph));

  const prevArc = rv.arcDist;
  const stepM = rv.speedKph * 0.235 * dt;
  rv.arcDist = (rv.arcDist + stepM) % len;
  if (rv.arcDist > len * 0.35 && rv.arcDist < len * 0.75) rv.passedMid = true;
  if (rv.passedMid && prevArc > len * 0.8 && rv.arcDist < len * 0.2) {
    rv.passedMid = false;
    if (rv.lap < 3) rv.lap += 1;
    else if (!rv.finished) {
      rv.finished = true;
      rv.finishSec = raceSec;
    }
  }

  sampleGpLoop(loop, rv.arcDist, _rvSample);
  let oilDodge = 0;
  if (isPro) {
    for (let o = 0; o < track.oilSlicks.length; o += 1) {
      const oil = track.oilSlicks[o]!;
      if ((rv.x - oil.x) ** 2 + (rv.z - oil.z) ** 2 < 9.5 * 9.5) {
        oilDodge = rv.laneOffset >= 0 ? -2.4 : 2.4;
        break;
      }
    }
  }
  const apexBias = Math.max(-3.1, Math.min(3.1, -_rvSample.turnRate * 48));
  const weave = Math.sin(raceSec * 0.48 + rv.lanePhase) * (isApex ? 0.35 : isPro ? 0.5 : 0.85);
  const desiredLane = Math.max(-3.4, Math.min(3.4, rv.baseLane * 0.42 + apexBias + weave + oilDodge));
  rv.laneOffset += (desiredLane - rv.laneOffset) * Math.min(1, dt * (isApex ? 4.2 : isPro ? 3.4 : 2.3));
  rv.x = _rvSample.x - Math.cos(_rvSample.yaw) * rv.laneOffset;
  rv.z = _rvSample.z + Math.sin(_rvSample.yaw) * rv.laneOffset;
  rv.yaw = _rvSample.yaw;
  rv.steerAngle = Math.max(-0.46, Math.min(0.46, _rvSample.turnRate * 5.8));
  rv.bodyRoll += (-rv.steerAngle * 0.25 - rv.bodyRoll) * Math.min(1, dt * 8);
  rv.wheelSpin += stepM / 0.185;
}

export interface KartTrackObstaclesOut {
  hitOil: boolean;
  conePushX: number;
  conePushZ: number;
  hitCone: boolean;
  hitRamp: boolean;
}

/** Checks grounded kart collisions with active track jump ramps, oil slicks & chicane cones (zero-GC when `out` supplied). */
export function resolveKartTrackObstacles(
  track: KartTrackSpec,
  x: number,
  z: number,
  airY: number,
  shielded: boolean,
  boosting: boolean,
  out?: KartTrackObstaclesOut,
): KartTrackObstaclesOut {
  const res: KartTrackObstaclesOut = out ?? {
    hitOil: false,
    conePushX: 0,
    conePushZ: 0,
    hitCone: false,
    hitRamp: false,
  };
  res.hitOil = false;
  res.conePushX = 0;
  res.conePushZ = 0;
  res.hitCone = false;
  res.hitRamp = false;

  if (airY <= 0.04) {
    for (let i = 0; i < track.jumpRamps.length; i += 1) {
      const r = track.jumpRamps[i]!;
      if ((x - r.x) ** 2 + (z - r.z) ** 2 <= 2.9 * 2.9) {
        res.hitRamp = true;
        break;
      }
    }
    if (!shielded && !boosting) {
      for (let i = 0; i < track.oilSlicks.length; i += 1) {
        const o = track.oilSlicks[i]!;
        if ((x - o.x) ** 2 + (z - o.z) ** 2 <= (o.radius + 0.35) ** 2) {
          res.hitOil = true;
          break;
        }
      }
    }
    for (let i = 0; i < track.chicaneCones.length; i += 1) {
      const c = track.chicaneCones[i]!;
      const dx = x - c.x;
      const dz = z - c.z;
      const minD = c.radius + 0.72;
      const dSq = dx * dx + dz * dz;
      if (dSq > 1e-5 && dSq < minD * minD) {
        const d = Math.sqrt(dSq);
        res.conePushX += (dx / d) * (minD - d) * 0.75;
        res.conePushZ += (dz / d) * (minD - d) * 0.75;
        res.hitCone = true;
      }
    }
  }

  return res;
}
