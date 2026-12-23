/**
 * Zero-GC track obstacle, aerial ring, sweeper, overhead crusher & pulse-hazard collision resolution,
 * plus backward-compatible re-exports of the rival AI racing brain from `kart-rivals-ai.ts`.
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
import type { KartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";

export {
  createInitialRivals,
  resolveRivalPackSpacing,
  stepRivalKart,
  type AiRivalInternal,
  type KartRaceDifficulty,
  type RivalStepItemPools,
} from "@/lib/world/vehicles/kart-rivals-ai";

const _swPos: GpSweeperPosOut = { x: 0, z: 0, lateral: 0, velDir: 0 };
const _crusherEval: GpCrusherEvalOut = { phase: "up", heightY: 4.6, crushing: false, warnIntensity: 0 };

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
 * Pulsing Biome Hazards, Overhead Crushers, Spring Pads, Oil Slicks & Chicane Cones
 * (strictly zero-GC when `out` is supplied).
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
      const minD = Math.min(sw.radius, 0.88) + 0.78;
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
    if (Math.abs(lx) <= cr.halfWidth + 0.65 && Math.abs(lz) <= 1.85 && airY <= _crusherEval.heightY + 1.0) {
      if (shielded) res.crusherShieldBlocked = true;
      else res.hitCrusher = true;
      break;
    }
  }

  // 4. Grounded Jump Ramps (exact 3.6m x 4.6m oriented box), Spring Launch Pads, Oil Slicks & Chicane Cones
  if (airY <= 0.04) {
    for (let i = 0; i < track.jumpRamps.length; i += 1) {
      const r = track.jumpRamps[i]!;
      const dx = x - r.x;
      const dz = z - r.z;
      const c = Math.cos(r.yaw);
      const s = Math.sin(r.yaw);
      if (Math.abs(dx * c - dz * s) <= 2.1 && Math.abs(dx * s + dz * c) <= 2.55) {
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
      const minD = Math.min(c.radius, 0.48) + 0.62;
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
