import { sampleSpeedHumpInto, type SpeedHumpSample } from "@/lib/world/layout/layout-street-anchors";

export interface VehicleHumpSuspensionState {
  /** Spring-damped extra chassis vertical displacement (meters) on top of geometric axle height. */
  bounceY: number;
  bounceVy: number;
  /** Resulting chassis pitch (radians; + lifts nose up, - dips nose down). */
  pitchRad: number;
  /** Resulting total chassis elevation (meters). */
  elevationY: number;
  lastFrontHump: number;
  lastRearHump: number;
  lastThumpMs: number;
}

export interface VehicleHumpStepResult {
  elevationY: number;
  pitchRad: number;
  frontHit: boolean;
  rearHit: boolean;
  /** Normalized jolt intensity in [0..1] based on speed when crossing a hump. */
  impactIntensity: number;
  /** Multiplicative speed scrub applied on impact (1.0 when slow/not hitting; <1 when speeding over hump). */
  speedScrubMult: number;
}

// Reused scratch structs keep rAF vehicle hump physics strictly zero-GC.
const FRONT_SAMPLE_SCRATCH: SpeedHumpSample = { heightM: 0, humpIndex: -1 };
const REAR_SAMPLE_SCRATCH: SpeedHumpSample = { heightM: 0, humpIndex: -1 };
const STEP_RESULT_SCRATCH: VehicleHumpStepResult = {
  elevationY: 0,
  pitchRad: 0,
  frontHit: false,
  rearHit: false,
  impactIntensity: 0,
  speedScrubMult: 1,
};

export function createHumpSuspensionState(): VehicleHumpSuspensionState {
  return {
    bounceY: 0,
    bounceVy: 0,
    pitchRad: 0,
    elevationY: 0,
    lastFrontHump: -1,
    lastRearHump: -1,
    lastThumpMs: 0,
  };
}

/**
 * Simulates real 2-axle (front + rear wheel) traversal over parabolic speed humps:
 * - Geometric axle elevation + front-to-rear chassis pitch tilt
 * - Speed-dependent spring suspension hop & rebound
 * - Realistic traffic-calming speed scrub & jolt triggers when hitting humps fast (>30 kph)
 */
export function stepVehicleHumpSuspension(
  state: VehicleHumpSuspensionState,
  wx: number,
  wy: number,
  yaw: number,
  speedKph: number,
  dt: number,
  nowMs: number,
  halfWheelbasePx = 22,
): VehicleHumpStepResult {
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const front = sampleSpeedHumpInto(wx + sinY * halfWheelbasePx, wy + cosY * halfWheelbasePx, FRONT_SAMPLE_SCRATCH);
  const rear = sampleSpeedHumpInto(wx - sinY * halfWheelbasePx, wy - cosY * halfWheelbasePx, REAR_SAMPLE_SCRATCH);

  const absKph = Math.abs(speedKph);
  const frontHit = front.humpIndex !== -1 && front.humpIndex !== state.lastFrontHump && absKph > 4;
  const rearHit = rear.humpIndex !== -1 && rear.humpIndex !== state.lastRearHump && absKph > 4;
  state.lastFrontHump = front.humpIndex;
  state.lastRearHump = rear.humpIndex;

  let impactIntensity = 0;
  let speedScrubMult = 1;

  if (frontHit || rearHit) {
    impactIntensity = Math.min(1, Math.max(0.18, (absKph - 6) / 62));
    // Launch subtle upward suspension hop when hitting a speed hump quickly
    if (absKph > 26) {
      const hopBoost = Math.min(1.55, ((absKph - 24) / 70) * 1.45);
      state.bounceVy = Math.max(state.bounceVy, hopBoost);
      // Real traffic-calming effect: flying over a speed hump scrubs excess speed cleanly
      if (frontHit && absKph > 32) {
        const excess = Math.min(1, (absKph - 32) / 85);
        speedScrubMult = 1 - (0.1 + excess * 0.14);
      }
    } else {
      // Gentle low-speed suspension compression
      state.bounceVy += 0.25;
    }
    state.lastThumpMs = nowMs;
  }

  // Critically-damped suspension spring (rebound + settle to 0)
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));
  const stiffness = 130;
  const damping = 15;
  state.bounceVy += (-state.bounceY * stiffness - state.bounceVy * damping) * clampedDt;
  state.bounceY = Math.max(-0.04, Math.min(0.24, state.bounceY + state.bounceVy * clampedDt));
  if (Math.abs(state.bounceY) < 0.0005 && Math.abs(state.bounceVy) < 0.002) {
    state.bounceY = 0;
    state.bounceVy = 0;
  }

  const baseY = (front.heightM + rear.heightM) * 0.5;
  const wheelbaseM = (halfWheelbasePx * 2) / 40;
  // +pitchRad = nose up as front wheel climbs hump, -pitchRad = nose down as rear wheel climbs
  const targetPitch =
    Math.atan2(front.heightM - rear.heightM, Math.max(0.5, wheelbaseM)) * 1.35 +
    (frontHit ? impactIntensity * 0.08 : rearHit ? -impactIntensity * 0.06 : 0);
  state.pitchRad += (targetPitch - state.pitchRad) * Math.min(1, clampedDt * 22);
  state.elevationY = Math.max(0, baseY + state.bounceY);

  STEP_RESULT_SCRATCH.elevationY = state.elevationY;
  STEP_RESULT_SCRATCH.pitchRad = state.pitchRad;
  STEP_RESULT_SCRATCH.frontHit = frontHit;
  STEP_RESULT_SCRATCH.rearHit = rearHit;
  STEP_RESULT_SCRATCH.impactIntensity = impactIntensity;
  STEP_RESULT_SCRATCH.speedScrubMult = speedScrubMult;
  return STEP_RESULT_SCRATCH;
}
