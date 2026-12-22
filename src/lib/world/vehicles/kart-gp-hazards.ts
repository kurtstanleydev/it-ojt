/**
 * Pure zero-GC math & data definitions for dynamic Karting GP track obstacles & aerial rings:
 * - Oscillating Track Sweepers (`GpSweeperSpec`) gliding smoothly across the 12.4m road
 * - Aerial Boost Rings (`GpAirRingSpec`) suspended past Jump Ramps for airborne speed bursts
 * - Pulsing Biome Hazards (`GpPulseHazardSpec`) with clear telegraph warning before activation
 *
 * Shared 1:1 between physics (`kart-physics.ts` / `kart-rivals-hazards.ts`) and 3D `InstancedMesh`
 * rendering (`karting-gp-props.ts`) with ZERO runtime imports and ZERO array cloning.
 */

export interface GpSweeperSpec {
  readonly cx: number;
  readonly cz: number;
  readonly rx: number;
  readonly rz: number;
  readonly yaw: number;
  readonly amplitude: number;
  readonly speedRad: number;
  readonly phase: number;
  readonly radius: number;
}

export interface GpSweeperPosOut {
  x: number;
  z: number;
  lateral: number;
  velDir: number;
}

export interface GpAirRingSpec {
  readonly x: number;
  readonly z: number;
  readonly y: number;
  readonly yaw: number;
  readonly radius: number;
}

export interface GpPulseHazardSpec {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly radius: number;
  readonly periodSec: number;
  readonly activeDurSec: number;
  readonly warnDurSec: number;
  readonly phaseOffsetSec: number;
}

export type GpPulsePhase = "idle" | "warn" | "active";

export interface GpPulseEvalOut {
  phase: GpPulsePhase;
  active: boolean;
  intensity: number;
}

export interface GpCrusherSpec {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly halfWidth: number;
  readonly periodSec: number;
  readonly downDurSec: number;
  readonly warnDurSec: number;
  readonly phaseOffsetSec: number;
}

export type GpCrusherPhase = "up" | "warn" | "down";

export interface GpCrusherEvalOut {
  phase: GpCrusherPhase;
  heightY: number;
  crushing: boolean;
  warnIntensity: number;
}

export interface GpCoinSlot {
  readonly id: number;
  readonly x: number;
  readonly z: number;
  readonly y?: number;
}

export interface GpSpringPadSpec {
  readonly x: number;
  readonly z: number;
  readonly y: number;
  readonly yaw: number;
  readonly radius: number;
  /** Lateral bounce direction (-1 left, +1 right) when struck without shield/star. */
  readonly bounceDir: -1 | 1;
}

export const GP_AIR_RING_HEIGHT_M = 2.1;
export const GP_AIR_RING_RADIUS_M = 2.75;
export const GP_AIR_RING_MIN_AIR_Y = 0.48;
export const GP_SWEEPER_CLEAR_AIR_Y = 0.72;

/** Analytically evaluates a Track Sweeper's world `(x, z)` position at `elapsedSec` (zero allocations). */
export function evalSweeperWorldPosInto(
  spec: GpSweeperSpec,
  elapsedSec: number,
  out: GpSweeperPosOut,
): GpSweeperPosOut {
  const angle = elapsedSec * spec.speedRad + spec.phase;
  const lat = Math.sin(angle) * spec.amplitude;
  out.x = spec.cx + spec.rx * lat;
  out.z = spec.cz + spec.rz * lat;
  out.lateral = lat;
  out.velDir = Math.cos(angle) * spec.speedRad * spec.amplitude;
  return out;
}

/** Evaluates whether a periodic Pulsing Biome Hazard is currently active at `elapsedSec`. */
export function isPulseHazardActive(spec: GpPulseHazardSpec, elapsedSec: number): boolean {
  const period = Math.max(0.5, spec.periodSec);
  const t = ((elapsedSec + spec.phaseOffsetSec) % period + period) % period;
  return t < spec.activeDurSec;
}

/** Evaluates full telegraph/active phase and smooth 0..1 intensity for 3D rings & physics (zero GC). */
export function evalPulseHazardInto(
  spec: GpPulseHazardSpec,
  elapsedSec: number,
  out: GpPulseEvalOut,
): GpPulseEvalOut {
  const period = Math.max(0.5, spec.periodSec);
  const t = ((elapsedSec + spec.phaseOffsetSec) % period + period) % period;
  if (t < spec.activeDurSec) {
    const edgeIn = Math.min(1, t / 0.14);
    const edgeOut = Math.min(1, (spec.activeDurSec - t) / 0.18);
    out.phase = "active";
    out.active = true;
    out.intensity = Math.max(0.35, Math.min(edgeIn, edgeOut));
    return out;
  }
  const warnStart = period - spec.warnDurSec;
  if (t >= warnStart && spec.warnDurSec > 0) {
    const u = Math.max(0, Math.min(1, (t - warnStart) / spec.warnDurSec));
    const blink = 0.55 + 0.45 * Math.sin(u * Math.PI * 6);
    out.phase = "warn";
    out.active = false;
    out.intensity = (0.35 + u * 0.65) * blink;
    return out;
  }
  out.phase = "idle";
  out.active = false;
  out.intensity = 0;
  return out;
}

/** Builds a sweeper specification centered on a spline point with exact unit right-lateral vector. */
export function buildSweeperSpec(
  cx: number,
  cz: number,
  tangentDx: number,
  tangentDz: number,
  amplitude: number,
  speedRad: number,
  phase: number,
  radius = 1.05,
): GpSweeperSpec {
  const tLen = Math.hypot(tangentDx, tangentDz) || 1;
  return {
    cx,
    cz,
    rx: -tangentDz / tLen,
    rz: tangentDx / tLen,
    yaw: Math.atan2(tangentDx, tangentDz),
    amplitude,
    speedRad,
    phase,
    radius,
  };
}

/** Builds an Aerial Boost Ring mounted `forwardOffsetM` ahead of a Jump Ramp along its launch tangent. */
export function buildAirRingAfterRamp(
  rampX: number,
  rampZ: number,
  rampYaw: number,
  forwardOffsetM = 10.6,
  baseY = 0,
): GpAirRingSpec {
  return {
    x: rampX + Math.sin(rampYaw) * forwardOffsetM,
    z: rampZ + Math.cos(rampYaw) * forwardOffsetM,
    y: baseY + GP_AIR_RING_HEIGHT_M,
    yaw: rampYaw,
    radius: GP_AIR_RING_RADIUS_M,
  };
}

export const GP_CRUSHER_UP_Y = 4.6;
export const GP_CRUSHER_DOWN_Y = 0.08;

/** Analytically evaluates a Thwomp-style Overhead Crusher Barrier's height & hazard phase (zero GC). */
export function evalCrusherInto(
  spec: GpCrusherSpec,
  elapsedSec: number,
  out: GpCrusherEvalOut,
): GpCrusherEvalOut {
  const period = Math.max(1.2, spec.periodSec);
  const t = ((elapsedSec + spec.phaseOffsetSec) % period + period) % period;
  const slamTime = 0.18;
  const liftTime = 0.55;
  if (t < spec.downDurSec) {
    out.phase = "down";
    out.crushing = true;
    out.warnIntensity = 1;
    if (t < slamTime) {
      const u = t / slamTime;
      out.heightY = GP_CRUSHER_UP_Y + (GP_CRUSHER_DOWN_Y - GP_CRUSHER_UP_Y) * (u * u);
    } else if (t > spec.downDurSec - liftTime) {
      const u = (t - (spec.downDurSec - liftTime)) / liftTime;
      out.heightY = GP_CRUSHER_DOWN_Y + (GP_CRUSHER_UP_Y - GP_CRUSHER_DOWN_Y) * u;
      if (u > 0.35) out.crushing = false;
    } else {
      out.heightY = GP_CRUSHER_DOWN_Y;
    }
    return out;
  }
  const warnStart = period - spec.warnDurSec;
  if (t >= warnStart && spec.warnDurSec > 0) {
    const u = Math.max(0, Math.min(1, (t - warnStart) / spec.warnDurSec));
    out.phase = "warn";
    out.crushing = false;
    out.warnIntensity = 0.45 + 0.55 * Math.abs(Math.sin(u * Math.PI * 5));
    // Subtle telegraph shudder right before slamming down
    out.heightY = GP_CRUSHER_UP_Y - Math.sin(u * Math.PI * 6) * 0.16;
    return out;
  }
  out.phase = "up";
  out.crushing = false;
  out.warnIntensity = 0;
  out.heightY = GP_CRUSHER_UP_Y;
  return out;
}
