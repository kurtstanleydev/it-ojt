/**
 * Pure real-time Motorcycle Montage Edit director (#motoedit / #speedrampedit).
 * Zero per-frame allocations: beat-locked 128 BPM shot sequencer, velocity
 * speed-ramp curves (slow-mo hero glide -> whip-snap beat cut), and 6 dynamic
 * cinematic camera rigs (low-asphalt, front roller, FPV dive, 360 orbit,
 * roadside flyby pan, and wide helmet chin POV).
 */

export type MotoMontageShotId =
  | "low-asphalt"
  | "front-roller"
  | "fpv-dive"
  | "orbit-360"
  | "flyby-pan"
  | "cockpit-pov";

export interface MotoMontageShotSpec {
  readonly id: MotoMontageShotId;
  readonly code: string;
  readonly label: string;
  readonly beats: number;
  readonly baseFov: number;
  readonly hideRider: boolean;
}

export const MOTO_MONTAGE_BPM = 128;
export const MOTO_MONTAGE_BEAT_SEC = 60 / MOTO_MONTAGE_BPM;

export const MOTO_MONTAGE_SHOTS: readonly MotoMontageShotSpec[] = [
  { id: "low-asphalt", code: "01", label: "LOW ASPHALT", beats: 4, baseFov: 54, hideRider: false },
  { id: "front-roller", code: "02", label: "FRONT ROLLER", beats: 4, baseFov: 46, hideRider: false },
  { id: "fpv-dive", code: "03", label: "FPV DIVE", beats: 4, baseFov: 64, hideRider: false },
  { id: "orbit-360", code: "04", label: "360 ORBIT", beats: 4, baseFov: 50, hideRider: false },
  { id: "flyby-pan", code: "05", label: "FLYBY PAN", beats: 4, baseFov: 40, hideRider: false },
  { id: "cockpit-pov", code: "06", label: "CHIN POV", beats: 4, baseFov: 72, hideRider: true },
] as const;

export interface MotoMontagePoseSample {
  x3d: number;
  y3d: number;
  z3d: number;
  yaw: number;
  lean: number;
  speedKph: number;
  maxKph: number;
  isSport: boolean;
}

export interface MotoMontageSavedPose {
  wx: number;
  wy: number;
  yaw: number;
  speedKph: number;
}

export interface MotoMontageRuntimeState {
  active: boolean;
  autoCruise: boolean;
  muted: boolean;
  bikeLabel: string;
  loopDist: number;
  cruiseTargetKph: number;
  savedPose: MotoMontageSavedPose | null;
  elapsedSec: number;
  shotIndex: number;
  shotElapsedSec: number;
  shotSide: 1 | -1;
  timeScale: number;
  cutFlash: number;
  beatPulse: number;
  lastBeatIndex: number;
  lastHudEmitMs: number;
  flybyX3d: number;
  flybyY3d: number;
  flybyZ3d: number;
  cutSeq: number;
}

export interface MotoMontageCameraOut {
  camX: number;
  camY: number;
  camZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  upX: number;
  upY: number;
  upZ: number;
  fov: number;
  hideRider: boolean;
}

export function createMotoMontageCameraOut(): MotoMontageCameraOut {
  return {
    camX: 0, camY: 2, camZ: 4,
    lookX: 0, lookY: 1, lookZ: 0,
    upX: 0, upY: 1, upZ: 0,
    fov: 50, hideRider: false,
  };
}

/**
 * Velocity speed-ramp curve modeled after viral #speedrampedit bike reels:
 * - Fast post-cut entry whip (1.85x -> 0.34x over first 14% of shot)
 * - Silky slow-motion hero glide (0.32x -> 0.42x across middle 58%)
 * - Aggressive exponential whip-ramp into the next beat cut (0.42x -> 2.25x over final 28%)
 */
export function evaluateMontageVelocityScale(u: number, reducedMotion: boolean): number {
  if (reducedMotion) return 1;
  const clamped = u < 0 ? 0 : u > 1 ? 1 : u;
  if (clamped < 0.14) {
    const t = clamped / 0.14;
    const ease = 1 - (1 - t) * (1 - t);
    return 1.85 - ease * 1.51;
  }
  if (clamped < 0.72) {
    const t = (clamped - 0.14) / 0.58;
    return 0.34 + t * 0.08;
  }
  const t = (clamped - 0.72) / 0.28;
  return 0.42 + t * t * 1.83;
}

function anchorFlybyCamera(state: MotoMontageRuntimeState, pose: MotoMontagePoseSample): void {
  const sinY = Math.sin(pose.yaw);
  const cosY = Math.cos(pose.yaw);
  const speedFactor = Math.max(0.65, Math.min(1.45, Math.abs(pose.speedKph) / 72));
  const lead = 10.5 * speedFactor;
  const side = 2.85 * state.shotSide;
  state.flybyX3d = pose.x3d + sinY * lead + cosY * side;
  state.flybyY3d = pose.y3d + 0.78;
  state.flybyZ3d = pose.z3d + cosY * lead - sinY * side;
}

export function createMotoMontageState(
  bikeLabel: string,
  autoCruise: boolean,
  savedPose: MotoMontageSavedPose | null,
  initialPose: MotoMontagePoseSample,
  initialLoopDist: number,
  cruiseTargetKph: number,
): MotoMontageRuntimeState {
  const st: MotoMontageRuntimeState = {
    active: true,
    autoCruise,
    muted: false,
    bikeLabel,
    loopDist: initialLoopDist,
    cruiseTargetKph,
    savedPose,
    elapsedSec: 0,
    shotIndex: 0,
    shotElapsedSec: 0,
    shotSide: 1,
    timeScale: 1,
    cutFlash: 0.72,
    beatPulse: 1,
    lastBeatIndex: 0,
    lastHudEmitMs: 0,
    flybyX3d: initialPose.x3d,
    flybyY3d: initialPose.y3d + 0.8,
    flybyZ3d: initialPose.z3d,
    cutSeq: 1,
  };
  anchorFlybyCamera(st, initialPose);
  return st;
}

export function skipMotoMontageShot(
  state: MotoMontageRuntimeState,
  pose: MotoMontagePoseSample,
  reducedMotion: boolean,
): MotoMontageShotSpec {
  state.shotIndex = (state.shotIndex + 1) % MOTO_MONTAGE_SHOTS.length;
  state.shotElapsedSec = 0;
  state.shotSide = state.shotSide === 1 ? -1 : 1;
  state.cutFlash = reducedMotion ? 0 : 0.82;
  state.cutSeq += 1;
  const spec = MOTO_MONTAGE_SHOTS[state.shotIndex]!;
  if (spec.id === "flyby-pan") {
    anchorFlybyCamera(state, pose);
  }
  state.timeScale = evaluateMontageVelocityScale(0, reducedMotion);
  return spec;
}

export interface MotoMontageStepResult {
  didCut: boolean;
  didBeat: boolean;
  beatIndex: number;
  shot: MotoMontageShotSpec;
  shotProgress: number;
}

const STEP_RESULT_SCRATCH: MotoMontageStepResult = {
  didCut: false,
  didBeat: false,
  beatIndex: 0,
  shot: MOTO_MONTAGE_SHOTS[0]!,
  shotProgress: 0,
};

export function stepMotoMontage(
  state: MotoMontageRuntimeState,
  rawDt: number,
  pose: MotoMontagePoseSample,
  reducedMotion: boolean,
): MotoMontageStepResult {
  const safeDt = Math.max(0, Math.min(0.08, rawDt));
  state.elapsedSec += safeDt;
  state.shotElapsedSec += safeDt;
  state.cutFlash = Math.max(0, state.cutFlash - safeDt * 5.4);

  const beatIndex = Math.floor(state.elapsedSec / MOTO_MONTAGE_BEAT_SEC);
  const didBeat = beatIndex !== state.lastBeatIndex;
  if (didBeat) {
    state.lastBeatIndex = beatIndex;
    state.beatPulse = 1;
  } else {
    state.beatPulse = Math.max(0, state.beatPulse - safeDt * 4.4);
  }

  let spec = MOTO_MONTAGE_SHOTS[state.shotIndex]!;
  const shotDur = spec.beats * MOTO_MONTAGE_BEAT_SEC;
  let didCut = false;
  if (state.shotElapsedSec >= shotDur) {
    state.shotElapsedSec -= shotDur;
    spec = skipMotoMontageShot(state, pose, reducedMotion);
    didCut = true;
  }

  const nextDur = spec.beats * MOTO_MONTAGE_BEAT_SEC;
  const u = Math.max(0, Math.min(1, state.shotElapsedSec / Math.max(0.1, nextDur)));
  state.timeScale = evaluateMontageVelocityScale(u, reducedMotion);

  STEP_RESULT_SCRATCH.didCut = didCut;
  STEP_RESULT_SCRATCH.didBeat = didBeat;
  STEP_RESULT_SCRATCH.beatIndex = beatIndex;
  STEP_RESULT_SCRATCH.shot = spec;
  STEP_RESULT_SCRATCH.shotProgress = u;
  return STEP_RESULT_SCRATCH;
}

/**
 * Computes exact zero-GC world camera position, look target, Dutch-rolled up vector,
 * and dynamic FOV for the currently active motorcycle montage shot.
 */
export function computeMontageCameraPoseInto(
  out: MotoMontageCameraOut,
  state: MotoMontageRuntimeState,
  pose: MotoMontagePoseSample,
  reducedMotion: boolean,
): void {
  const spec = MOTO_MONTAGE_SHOTS[state.shotIndex]!;
  const shotDur = spec.beats * MOTO_MONTAGE_BEAT_SEC;
  const u = Math.max(0, Math.min(1, state.shotElapsedSec / Math.max(0.1, shotDur)));
  const sinY = Math.sin(pose.yaw);
  const cosY = Math.cos(pose.yaw);
  const rightX = cosY;
  const rightZ = -sinY;
  const side = state.shotSide;
  const speedNorm = Math.min(1, Math.abs(pose.speedKph) / Math.max(35, pose.maxKph));
  const rampFovBoost = reducedMotion ? 0 : Math.max(0, state.timeScale - 1) * 5.2;
  const microShake =
    reducedMotion || state.timeScale < 0.7
      ? 0
      : Math.sin(state.elapsedSec * 46) * 0.012 * speedNorm;

  let roll = 0;
  out.hideRider = spec.hideRider;

  if (spec.id === "low-asphalt") {
    // Low road-skimming swingarm whip shot looking forward across the rear tire & silhouette
    const back = 2.65 + (1 - u) * 0.55;
    const lat = side * (1.32 - u * 0.24);
    out.camX = pose.x3d - sinY * back + rightX * lat;
    out.camY = pose.y3d + 0.42 + u * 0.14 + microShake;
    out.camZ = pose.z3d - cosY * back + rightZ * lat;
    out.lookX = pose.x3d + sinY * 1.1;
    out.lookY = pose.y3d + 0.72;
    out.lookZ = pose.z3d + cosY * 1.1;
    roll = reducedMotion ? 0 : -side * 0.13;
  } else if (spec.id === "front-roller") {
    // Iconic rolling car-rig shot positioned ahead-and-angled looking back into the headlights
    const lead = 4.25 - u * 0.65;
    const lat = side * (1.75 - u * 0.85);
    out.camX = pose.x3d + sinY * lead + rightX * lat;
    out.camY = pose.y3d + 0.88 + Math.sin(u * Math.PI) * 0.18 + microShake;
    out.camZ = pose.z3d + cosY * lead + rightZ * lat;
    out.lookX = pose.x3d;
    out.lookY = pose.y3d + 0.74;
    out.lookZ = pose.z3d;
    roll = reducedMotion ? 0 : side * 0.09 + pose.lean * 0.25;
  } else if (spec.id === "fpv-dive") {
    // Acro FPV chase drone swooping down into the bike's slipstream with dynamic corner roll
    const ease = 1 - (1 - u) * (1 - u);
    const back = 6.2 - ease * 3.15;
    const lat = side * (2.25 * (1 - ease) - 0.35);
    out.camX = pose.x3d - sinY * back + rightX * lat;
    out.camY = pose.y3d + 3.85 - ease * 2.45 + microShake;
    out.camZ = pose.z3d - cosY * back + rightZ * lat;
    out.lookX = pose.x3d + sinY * 1.8;
    out.lookY = pose.y3d + 0.82;
    out.lookZ = pose.z3d + cosY * 1.8;
    roll = reducedMotion ? 0 : side * (1 - ease) * 0.24 + pose.lean * 0.55;
  } else if (spec.id === "orbit-360") {
    // Insta360 invisible-stick whip orbit sweeping ~210° around the bike
    const angle = pose.yaw + side * (-1.15 + u * 3.65);
    const radius = 3.25 - Math.sin(u * Math.PI) * 0.52;
    out.camX = pose.x3d + Math.sin(angle) * radius;
    out.camY = pose.y3d + 1.18 - u * 0.38;
    out.camZ = pose.z3d + Math.cos(angle) * radius;
    out.lookX = pose.x3d;
    out.lookY = pose.y3d + 0.78;
    out.lookZ = pose.z3d;
    roll = reducedMotion ? 0 : side * 0.08 * Math.sin(u * Math.PI);
  } else if (spec.id === "flyby-pan") {
    // Anchored roadside tripod panning as the motorcycle blasts past into the distance
    out.camX = state.flybyX3d;
    out.camY = state.flybyY3d;
    out.camZ = state.flybyZ3d;
    out.lookX = pose.x3d + sinY * 0.45;
    out.lookY = pose.y3d + 0.76;
    out.lookZ = pose.z3d + cosY * 0.45;
    roll = 0;
  } else {
    // Wide-angle GoPro helmet chin-mount POV looking over bars & windscreen
    const seatFwd = pose.isSport ? -0.05 : -0.12;
    out.camX = pose.x3d + sinY * seatFwd;
    out.camY = pose.y3d + (pose.isSport ? 1.24 : 1.34) + microShake * 0.6;
    out.camZ = pose.z3d + cosY * seatFwd;
    out.lookX = out.camX + sinY * 12;
    out.lookY = out.camY - 0.88;
    out.lookZ = out.camZ + cosY * 12;
    roll = reducedMotion ? 0 : pose.lean * 0.62;
  }

  // Convert roll around camera forward vector into orthonormal up vector
  let fx = out.lookX - out.camX;
  let fy = out.lookY - out.camY;
  let fz = out.lookZ - out.camZ;
  const fLen = Math.hypot(fx, fy, fz) || 1;
  fx /= fLen; fy /= fLen; fz /= fLen;
  // Local camera right = normalize(forward x worldUp)
  let rx = -fz;
  let rz = fx;
  const rLen = Math.hypot(rx, rz) || 1;
  rx /= rLen; rz /= rLen;
  // Camera true up = right x forward (world-aligned vertical axis perpendicular to forward)
  const ux = -fy * rz;
  const uy = rz * fx - rx * fz;
  const uz = fy * rx;
  const cosR = Math.cos(roll);
  const sinR = Math.sin(roll);
  out.upX = ux * cosR + rx * sinR;
  out.upY = uy * cosR;
  out.upZ = uz * cosR + rz * sinR;
  out.fov = spec.baseFov + speedNorm * 5.5 + rampFovBoost;
}
