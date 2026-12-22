/**
 * Rival AI racing brain (wider 12.4m lane racing, active sweeper dodging & ramp/pad aiming)
 * & zero-GC track obstacle/ring/sweeper/pulse-hazard stepping across all 6 GP circuits.
 */
import {
  evalCrusherInto,
  evalSweeperWorldPosInto,
  GP_AIR_RING_MIN_AIR_Y,
  GP_SWEEPER_CLEAR_AIR_Y,
  isPulseHazardActive,
  type GpCrusherEvalOut,
  type GpSweeperPosOut,
} from "@/lib/world/vehicles/kart-gp-hazards";
import { sampleGpLoop, type GpLoopSample, type PrecomputedGpLoop } from "@/lib/world/vehicles/kart-gp-layout";
import type { KartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import {
  rollKartItemForPosition,
  spawnKartBanana,
  spawnKartOilBomb,
  spawnKartShell,
  type KartBananaHazard,
  type KartItemBoxState,
  type KartItemKind,
  type KartOilBombHazard,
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
  y: number;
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
  hazardCooldown: number;
  shieldTimer: number;
  starTimer: number;
  freezeTimer: number;
  heldItem: KartItemKind | null;
  itemUseTimer: number;
  prevPeakTurn: number;
}

const _rvSample: GpLoopSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };
const _swPos: GpSweeperPosOut = { x: 0, z: 0, lateral: 0, velDir: 0 };
const _crusherEval: GpCrusherEvalOut = { phase: "up", heightY: 4.6, crushing: false, warnIntensity: 0 };

export function createInitialRivals(
  loop: PrecomputedGpLoop,
  difficulty: KartRaceDifficulty,
  isTimeTrial: boolean,
): AiRivalInternal[] {
  if (isTimeTrial) return [];
  const len = loop.totalLength;
  const kphBonus = difficulty === "apex" ? 13 : difficulty === "pro" ? 6.5 : 0;
  const skillScale = difficulty === "apex" ? 0.42 : difficulty === "pro" ? 0.62 : 0.88;
  const specs = [
    ["rival-1", len - 3.8, -2.4, -2.0, 0.4, 100.0 + kphBonus, skillScale] as const,
    ["rival-2", len - 7.0, 2.4, 2.0, 1.6, 98.0 + kphBonus, skillScale + 0.05] as const,
    ["rival-3", len - 10.2, -2.4, 0.2, 2.8, 96.0 + kphBonus, skillScale + 0.1] as const,
    ["rival-4", len - 13.4, 2.4, -1.6, 4.0, 94.0 + kphBonus, skillScale + 0.14] as const,
    ["rival-5", len - 16.6, -2.4, 1.6, 5.2, 92.0 + kphBonus, skillScale + 0.18] as const,
  ];
  return specs.map(([id, arc, lane, baseLane, phase, kph, skill]) => {
    sampleGpLoop(loop, arc, _rvSample);
    return {
      id, arcDist: arc, laneOffset: lane, baseLane, lanePhase: phase, baseKph: kph, cornerSkill: skill,
      speedKph: 0, lap: 1, passedMid: false, finished: false, finishSec: 0,
      x: _rvSample.x - Math.cos(_rvSample.yaw) * lane,
      y: _rvSample.y ?? 0,
      z: _rvSample.z + Math.sin(_rvSample.yaw) * lane,
      yaw: _rvSample.yaw,
      steerAngle: 0, wheelSpin: 0, boostTimer: 0, bodyRoll: 0, airY: 0, airVy: 0,
      spinOutTimer: 0, spinOutDuration: 0.85, spinOutDir: 1, dizzyTimer: 0,
      bumpCooldown: 0, hazardCooldown: 0, shieldTimer: 0, starTimer: 0, freezeTimer: 0, heldItem: null, itemUseTimer: 0, prevPeakTurn: 0,
    };
  });
}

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
  oilBombs?: KartOilBombHazard[],
): void {
  const loop = track.loop;
  const len = loop.totalLength;
  const isApex = difficulty === "apex";
  const isPro = difficulty === "pro" || isApex;

  if (rv.boostTimer > 0) rv.boostTimer = Math.max(0, rv.boostTimer - dt);
  if (rv.shieldTimer > 0) rv.shieldTimer = Math.max(0, rv.shieldTimer - dt);
  if (rv.starTimer > 0) rv.starTimer = Math.max(0, rv.starTimer - dt);
  if (rv.freezeTimer > 0) rv.freezeTimer = Math.max(0, rv.freezeTimer - dt);
  if (rv.spinOutTimer > 0) rv.spinOutTimer = Math.max(0, rv.spinOutTimer - dt);
  if (rv.dizzyTimer > 0) rv.dizzyTimer = Math.max(0, rv.dizzyTimer - dt);
  if (rv.bumpCooldown > 0) rv.bumpCooldown = Math.max(0, rv.bumpCooldown - dt);
  if (rv.hazardCooldown > 0) rv.hazardCooldown = Math.max(0, rv.hazardCooldown - dt);

  if (rv.airY > 0 || rv.airVy > 0) {
    rv.airY += rv.airVy * dt;
    rv.airVy -= 18.5 * dt;
    if (rv.airY >= GP_AIR_RING_MIN_AIR_Y) {
      for (let i = 0; i < track.airRings.length; i += 1) {
        const ring = track.airRings[i]!;
        if ((rv.x - ring.x) ** 2 + (rv.z - ring.z) ** 2 <= ring.radius * ring.radius) {
          rv.boostTimer = Math.max(rv.boostTimer, isApex ? 1.5 : 1.25);
          break;
        }
      }
    }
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
        rv.airVy = 7.2;
        break;
      }
    }
  }

  // Sweeper & pulsing hazard impacts on unshielded rivals
  if (!rv.finished && rv.hazardCooldown <= 0 && rv.spinOutTimer <= 0 && rv.airY < GP_SWEEPER_CLEAR_AIR_Y) {
    for (let s = 0; s < track.sweepers.length; s += 1) {
      const sw = track.sweepers[s]!;
      evalSweeperWorldPosInto(sw, raceSec, _swPos);
      const minD = sw.radius + 0.78;
      if ((rv.x - _swPos.x) ** 2 + (rv.z - _swPos.z) ** 2 < minD * minD) {
        rv.hazardCooldown = 2.25;
        if (rv.shieldTimer <= 0) {
          rv.spinOutDuration = 0.76;
          rv.spinOutTimer = 0.76;
          rv.spinOutDir = _swPos.velDir >= 0 ? 1 : -1;
          rv.dizzyTimer = Math.max(rv.dizzyTimer, 1.75);
          rv.speedKph *= 0.52;
        }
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
      if (item === "nitro" || item === "triple-nitro") rv.boostTimer = Math.max(rv.boostTimer, item === "triple-nitro" ? 2.4 : 1.45);
      else if (item === "star" || item === "hyper-jet") { rv.starTimer = 4.5; rv.boostTimer = Math.max(rv.boostTimer, 4.5); }
      else if (item === "warp-portal") { rv.arcDist = (rv.arcDist + 22) % len; rv.boostTimer = Math.max(rv.boostTimer, 1.0); }
      else if (item === "shield" || item === "magnet") rv.shieldTimer = 5.5;
      else if (item === "banana" || item === "fake-box" || item === "spring-trap") spawnKartBanana(bananas, rv.id, rv.x, rv.z, rv.yaw);
      else if (item === "oil-bomb" && oilBombs) spawnKartOilBomb(oilBombs, rv.id, rv.x, rv.z, rv.yaw);
      else if (item === "shell" || item === "blue-shell" || item === "firework") spawnKartShell(shells, rv.id, rv.arcDist, rv.laneOffset, rv.x, rv.z, rv.yaw);
    }
  }

  const curTurn = _rvSample.turnRate;
  sampleGpLoop(loop, rv.arcDist + 16, _rvSample);
  const peakTurn = Math.max(Math.abs(curTurn), Math.abs(_rvSample.turnRate));
  if (isPro && rv.prevPeakTurn > 0.036 && peakTurn < 0.022 && rv.boostTimer <= 0 && rv.spinOutTimer <= 0) {
    rv.boostTimer = isApex ? 1.15 : 0.78;
  }
  rv.prevPeakTurn = peakTurn;

  const cornerSlow = Math.min(isApex ? 18 : 24, peakTurn * 340 * rv.cornerSkill);
  const rvArc = !rv.passedMid && rv.arcDist > len * 0.75 ? rv.arcDist - len : rv.arcDist;
  const gap = playerProg - ((rv.lap - 1) * len + rvArc);
  const rubber = isApex
    ? Math.max(-2.5, Math.min(12.5, gap * 0.16))
    : isPro
      ? Math.max(-3.5, Math.min(10.0, gap * 0.13))
      : Math.max(-5.0, Math.min(7.0, gap * 0.1));
  const boostBonus = rv.boostTimer > 0 ? (isApex ? 22 : 18) : 0;
  const freezeScale = rv.freezeTimer > 0 ? 0.68 : 1;
  const targetKph = rv.finished
    ? 36
    : rv.spinOutTimer > 0
      ? 26
      : Math.max(44, (rv.baseKph - cornerSlow + rubber + boostBonus) * freezeScale);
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
  let hazardSteer = 0;
  let aimBias = 0;
  if (isPro) {
    // Actively dodge moving sweepers across the 12.4m road
    for (let s = 0; s < track.sweepers.length; s += 1) {
      const sw = track.sweepers[s]!;
      evalSweeperWorldPosInto(sw, raceSec + 0.35, _swPos);
      if ((rv.x - _swPos.x) ** 2 + (rv.z - _swPos.z) ** 2 < 17 * 17) {
        hazardSteer = _swPos.lateral >= 0 ? -3.8 : 3.8;
        break;
      }
    }
    if (hazardSteer === 0) {
      for (let o = 0; o < track.oilSlicks.length; o += 1) {
        const oil = track.oilSlicks[o]!;
        if ((rv.x - oil.x) ** 2 + (rv.z - oil.z) ** 2 < 11 * 11) {
          hazardSteer = rv.laneOffset >= 0 ? -3.1 : 3.1;
          break;
        }
      }
    }
    if (hazardSteer === 0) {
      // Aim toward upcoming Jump Ramps or Boost Pads on the wider 12.4m road
      const rx = -Math.cos(_rvSample.yaw);
      const rz = Math.sin(_rvSample.yaw);
      for (let r = 0; r < track.jumpRamps.length; r += 1) {
        const ramp = track.jumpRamps[r]!;
        const dx = ramp.x - _rvSample.x;
        const dz = ramp.z - _rvSample.z;
        if (dx * dx + dz * dz < 20 * 20) {
          aimBias = (dx * rx + dz * rz) - rv.laneOffset;
          break;
        }
      }
      if (aimBias === 0) {
        for (let p = 0; p < track.boostPads.length; p += 1) {
          const pad = track.boostPads[p]!;
          const dx = pad.x - _rvSample.x;
          const dz = pad.z - _rvSample.z;
          if (dx * dx + dz * dz < 16 * 16) {
            aimBias = ((dx * rx + dz * rz) - rv.laneOffset) * 0.7;
            break;
          }
        }
      }
    }
  }
  const apexBias = Math.max(-3.8, Math.min(3.8, -_rvSample.turnRate * 62));
  const weave = Math.sin(raceSec * 0.48 + rv.lanePhase) * (isApex ? 0.4 : isPro ? 0.65 : 1.05);
  const rawLane = hazardSteer !== 0
    ? hazardSteer
    : rv.baseLane * 0.48 + apexBias + weave + aimBias * 0.55;
  const roadHw = (_rvSample.halfWidth ?? track.trackHalfWidth) - 1.1;
  const desiredLane = Math.max(-roadHw, Math.min(roadHw, rawLane));
  rv.laneOffset += (desiredLane - rv.laneOffset) * Math.min(1, dt * (isApex ? 4.4 : isPro ? 3.6 : 2.4));
  rv.x = _rvSample.x - Math.cos(_rvSample.yaw) * rv.laneOffset;
  rv.y = _rvSample.y ?? 0;
  rv.z = _rvSample.z + Math.sin(_rvSample.yaw) * rv.laneOffset;
  rv.yaw = _rvSample.yaw;
  rv.steerAngle = Math.max(-0.46, Math.min(0.46, _rvSample.turnRate * 6.4));
  rv.bodyRoll += (-rv.steerAngle * 0.25 - rv.bodyRoll) * Math.min(1, dt * 8);
  rv.wheelSpin += stepM / 0.185;
}

export interface KartTrackObstaclesOut {
  hitOil: boolean;
  conePushX: number;
  conePushZ: number;
  hitCone: boolean;
  hitRamp: boolean;
  hitAirRing?: boolean;
  hitSweeper?: boolean;
  sweeperShieldSmash?: boolean;
  sweeperPushX?: number;
  sweeperPushZ?: number;
  sweeperVelDir?: number;
  hitPulse?: boolean;
  pulseShieldBlocked?: boolean;
  hitCrusher?: boolean;
  crusherShieldBlocked?: boolean;
  hitSpringPad?: boolean;
  springBounceDir?: -1 | 1;
}

/**
 * Checks kart collisions with Jump Ramps, Aerial Boost Rings, Moving Sweepers,
 * Pulsing Biome Hazards, Oil Slicks & Chicane Cones (strictly zero-GC when `out` supplied).
 */
export function resolveKartTrackObstacles(
  track: KartTrackSpec,
  x: number,
  z: number,
  airY: number,
  shielded: boolean,
  boosting: boolean,
  out?: KartTrackObstaclesOut,
  elapsedSec = 0,
): KartTrackObstaclesOut {
  const res: KartTrackObstaclesOut = out ?? {
    hitOil: false, conePushX: 0, conePushZ: 0, hitCone: false, hitRamp: false,
    hitAirRing: false, hitSweeper: false, sweeperShieldSmash: false,
    sweeperPushX: 0, sweeperPushZ: 0, sweeperVelDir: 1,
    hitPulse: false, pulseShieldBlocked: false, hitCrusher: false, crusherShieldBlocked: false,
    hitSpringPad: false, springBounceDir: 1,
  };
  res.hitOil = false; res.conePushX = 0; res.conePushZ = 0; res.hitCone = false; res.hitRamp = false;
  res.hitAirRing = false; res.hitSweeper = false; res.sweeperShieldSmash = false;
  res.sweeperPushX = 0; res.sweeperPushZ = 0; res.sweeperVelDir = 1;
  res.hitPulse = false; res.pulseShieldBlocked = false;
  res.hitCrusher = false; res.crusherShieldBlocked = false;
  res.hitSpringPad = false; res.springBounceDir = 1;

  // 1. Aerial Boost Rings (airborne past Jump Ramps)
  if (airY >= GP_AIR_RING_MIN_AIR_Y) {
    for (let i = 0; i < track.airRings.length; i += 1) {
      const ring = track.airRings[i]!;
      if ((x - ring.x) ** 2 + (z - ring.z) ** 2 <= ring.radius * ring.radius) {
        res.hitAirRing = true;
        break;
      }
    }
  }

  // 2. Oscillating Track Sweepers (cleared cleanly by launching off ramps!)
  if (airY < GP_SWEEPER_CLEAR_AIR_Y) {
    for (let i = 0; i < track.sweepers.length; i += 1) {
      const sw = track.sweepers[i]!;
      evalSweeperWorldPosInto(sw, elapsedSec, _swPos);
      const dx = x - _swPos.x;
      const dz = z - _swPos.z;
      const minD = sw.radius + 0.82;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD) {
        res.sweeperVelDir = _swPos.velDir >= 0 ? 1 : -1;
        if (shielded) {
          res.sweeperShieldSmash = true;
        } else {
          res.hitSweeper = true;
          if (dSq > 1e-5) {
            const d = Math.sqrt(dSq);
            res.sweeperPushX = (dx / d) * (minD - d + 0.35);
            res.sweeperPushZ = (dz / d) * (minD - d + 0.35);
          } else {
            res.sweeperPushX = sw.rx * (minD + 0.35);
            res.sweeperPushZ = sw.rz * (minD + 0.35);
          }
        }
        break;
      }
    }
  }

  // 3. Periodic Pulsing Biome Hazards (active phase only; cleared cleanly while airborne)
  if (airY <= 0.15) {
    for (let i = 0; i < track.pulseHazards.length; i += 1) {
      const ph = track.pulseHazards[i]!;
      if (!isPulseHazardActive(ph, elapsedSec)) continue;
      if ((x - ph.x) ** 2 + (z - ph.z) ** 2 <= (ph.radius + 0.35) ** 2) {
        if (shielded) res.pulseShieldBlocked = true;
        else res.hitPulse = true;
        break;
      }
    }
  }

  // 3b. Overhead Crusher Drop-Blocks (slam down onto center lane; dodge to outer shoulders or boost past!)
  for (let i = 0; i < track.crushers.length; i += 1) {
    const cr = track.crushers[i]!;
    evalCrusherInto(cr, elapsedSec, _crusherEval);
    if (!_crusherEval.crushing) continue;
    const dx = x - cr.x;
    const dz = z - cr.z;
    const c = Math.cos(cr.yaw);
    const s = Math.sin(cr.yaw);
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    if (Math.abs(lx) <= cr.halfWidth + 0.65 && Math.abs(lz) <= 1.85) {
      if (shielded) res.crusherShieldBlocked = true;
      else res.hitCrusher = true;
      break;
    }
  }

  // 4. Grounded Jump Ramps, Spring Launch Pads, Oil Slicks & Slalom Chicane Cones
  if (airY <= 0.04) {
    for (let i = 0; i < track.jumpRamps.length; i += 1) {
      const r = track.jumpRamps[i]!;
      if ((x - r.x) ** 2 + (z - r.z) ** 2 <= 2.9 * 2.9) {
        res.hitRamp = true;
        break;
      }
    }
    if (!shielded) {
      for (let i = 0; i < track.springPads.length; i += 1) {
        const sp = track.springPads[i]!;
        if ((x - sp.x) ** 2 + (z - sp.z) ** 2 <= (sp.radius + 0.4) ** 2) {
          res.hitSpringPad = true;
          res.springBounceDir = sp.bounceDir;
          break;
        }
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
