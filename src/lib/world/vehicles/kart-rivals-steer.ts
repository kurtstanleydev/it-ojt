/**
 * Zero-GC steering, obstacle avoidance & racing-line aim solver for AI Rivals.
 * Extracted from `kart-rivals-ai.ts` so both modules stay strictly under 500 LOC.
 *
 * Covers:
 * - Split-island divider clearance (rivals never clip through solid center islands!)
 * - Laser barrier gates, sweepers, overhead crushers, oil slicks & deployed traps
 *   (bananas, oil bombs, spring traps, fake boxes, fireworks)
 * - Opportunistic aim for jump ramps, boost pads, slalom gates & hairpin shortcuts
 */
import {
  evalCrusherInto,
  evalSweeperWorldPosInto,
  type GpCrusherEvalOut,
  type GpSweeperPosOut,
} from "@/lib/world/vehicles/kart-gp-hazards";
import type { GpLoopSample } from "@/lib/world/vehicles/kart-gp-layout";
import { evalLaserGatePhase } from "@/lib/world/vehicles/kart-gp-nonlinear";
import type { KartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import type { KartBananaHazard, KartOilBombHazard } from "@/lib/world/vehicles/kart-items";
import type { AiRivalInternal, RivalStepItemPools } from "@/lib/world/vehicles/kart-rivals-ai";

const _swPos: GpSweeperPosOut = { x: 0, z: 0, lateral: 0, velDir: 0 };
const _crusherEval: GpCrusherEvalOut = { phase: "up", heightY: 4.6, crushing: false, warnIntensity: 0 };

export interface RivalSteerOut {
  hazardSteer: number;
  aimBias: number;
}

/** Computes desired lateral hazard-avoidance lane and opportunity aim bias for an AI rival (zero-GC). */
export function computeRivalSteerBiasInto(
  rv: AiRivalInternal,
  track: KartTrackSpec,
  sample: GpLoopSample,
  bananas: readonly KartBananaHazard[],
  oilBombs: readonly KartOilBombHazard[] | undefined,
  extras: RivalStepItemPools | undefined,
  isPro: boolean,
  isApex: boolean,
  simTimeSec: number,
  out: RivalSteerOut,
): void {
  let hazardSteer = 0;
  let aimBias = 0;
  const rx = -Math.cos(sample.yaw);
  const rz = Math.sin(sample.yaw);

  // 1. ALL difficulties avoid solid Split-Island center dividers so rivals never clip through them
  const islands = track.nonLinear.splitIslands;
  for (let i = 0; i < islands.length; i += 1) {
    const isl = islands[i]!;
    const dx = rv.x - isl.x;
    const dz = rv.z - isl.z;
    if (dx * dx + dz * dz < (isl.halfLen + 11) ** 2) {
      const side = rv.laneOffset >= 0 ? 1 : -1;
      hazardSteer = side * (isl.halfWidth + 3.1);
      break;
    }
  }

  // 2. Pro / Apex active hazard & trap avoidance
  if (hazardSteer === 0 && isPro) {
    for (let s = 0; s < track.sweepers.length; s += 1) {
      const sw = track.sweepers[s]!;
      evalSweeperWorldPosInto(sw, simTimeSec + 0.35, _swPos);
      if ((rv.x - _swPos.x) ** 2 + (rv.z - _swPos.z) ** 2 < 18 * 18) {
        hazardSteer = _swPos.lateral >= 0 ? -4.8 : 4.8;
        break;
      }
    }
    if (hazardSteer === 0) {
      for (let c = 0; c < track.crushers.length; c += 1) {
        const cr = track.crushers[c]!;
        if ((rv.x - cr.x) ** 2 + (rv.z - cr.z) ** 2 < 17 * 17) {
          evalCrusherInto(cr, simTimeSec + 0.35, _crusherEval);
          if (_crusherEval.crushing || _crusherEval.warnIntensity > 0.35) {
            hazardSteer = rv.laneOffset >= 0 ? 5.2 : -5.2;
            break;
          }
        }
      }
    }
    if (hazardSteer === 0) {
      for (let b = 0; b < bananas.length; b += 1) {
        const ban = bananas[b]!;
        if (!ban.active) continue;
        if ((rv.x - ban.x) ** 2 + (rv.z - ban.z) ** 2 < 11 * 11) {
          hazardSteer = rv.laneOffset >= 0 ? -3.6 : 3.6;
          break;
        }
      }
    }
    if (hazardSteer === 0 && oilBombs) {
      for (let i = 0; i < oilBombs.length; i += 1) {
        const ob = oilBombs[i]!;
        if (!ob.active) continue;
        if ((rv.x - ob.x) ** 2 + (rv.z - ob.z) ** 2 < 12 * 12) {
          hazardSteer = rv.laneOffset >= 0 ? -4.2 : 4.2;
          break;
        }
      }
    }
    if (hazardSteer === 0 && extras?.springTraps) {
      for (let i = 0; i < extras.springTraps.length; i += 1) {
        const sp = extras.springTraps[i]!;
        if (!sp.active) continue;
        if ((rv.x - sp.x) ** 2 + (rv.z - sp.z) ** 2 < 10 * 10) {
          hazardSteer = rv.laneOffset >= 0 ? -3.8 : 3.8;
          break;
        }
      }
    }
    if (hazardSteer === 0 && extras?.fakeBoxes) {
      for (let i = 0; i < extras.fakeBoxes.length; i += 1) {
        const fb = extras.fakeBoxes[i]!;
        if (!fb.active) continue;
        if ((rv.x - fb.x) ** 2 + (rv.z - fb.z) ** 2 < 10 * 10) {
          hazardSteer = rv.laneOffset >= 0 ? -3.8 : 3.8;
          break;
        }
      }
    }
    if (hazardSteer === 0) {
      for (let o = 0; o < track.oilSlicks.length; o += 1) {
        const oil = track.oilSlicks[o]!;
        if ((rv.x - oil.x) ** 2 + (rv.z - oil.z) ** 2 < 11 * 11) {
          hazardSteer = rv.laneOffset >= 0 ? -3.5 : 3.5;
          break;
        }
      }
    }
    // Slow slightly if approaching an active laser gate without shield/star
    const lasers = track.nonLinear.laserGates;
    for (let i = 0; i < lasers.length; i += 1) {
      const lg = lasers[i]!;
      if ((rv.x - lg.x) ** 2 + (rv.z - lg.z) ** 2 < 10 * 10) {
        if (evalLaserGatePhase(lg, simTimeSec) === "active" && rv.shieldTimer <= 0 && rv.starTimer <= 0 && rv.airY < 0.8) {
          rv.speedKph *= 0.88;
        }
        break;
      }
    }

    // 3. Opportunity aiming: Slalom Gates, Jump Ramps & Boost Pads
    if (hazardSteer === 0) {
      const slaloms = track.nonLinear.slalomGates;
      for (let i = 0; i < slaloms.length; i += 1) {
        const sg = slaloms[i]!;
        const dx = sg.x - sample.x;
        const dz = sg.z - sample.z;
        if (dx * dx + dz * dz < 22 * 22 && (isApex || (i + rv.lanePhase) % 2 < 1)) {
          aimBias = ((dx * rx + dz * rz) - rv.laneOffset) * 0.85;
          break;
        }
      }
      if (aimBias === 0) {
        for (let r = 0; r < track.jumpRamps.length; r += 1) {
          const ramp = track.jumpRamps[r]!;
          const dx = ramp.x - sample.x;
          const dz = ramp.z - sample.z;
          if (dx * dx + dz * dz < 20 * 20) {
            aimBias = (dx * rx + dz * rz) - rv.laneOffset;
            break;
          }
        }
      }
      if (aimBias === 0) {
        for (let p = 0; p < track.boostPads.length; p += 1) {
          const pad = track.boostPads[p]!;
          const dx = pad.x - sample.x;
          const dz = pad.z - sample.z;
          if (dx * dx + dz * dz < 16 * 16) {
            aimBias = ((dx * rx + dz * rz) - rv.laneOffset) * 0.78;
            break;
          }
        }
      }
    }
  }

  out.hazardSteer = hazardSteer;
  out.aimBias = aimBias;
}
