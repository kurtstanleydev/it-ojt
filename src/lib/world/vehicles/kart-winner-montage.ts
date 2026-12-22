/**
 * Pure zero-GC 3D Winner Montage camera director for Karting Grand Prix.
 * Automatically activates when `frame.status === "finished"`, locks onto the
 * actual race winner (player or winning rival), and cycles through 5 beat-synced
 * motorsport broadcast camera angles with smooth Dutch roll and FOV ramps.
 */
import type * as THREE from "three";
import type { KartPoseFrame, KartRaceLiveFrame } from "@/lib/world/vehicles/kart-snapshot";

export type KartWinnerShotId =
  | "hero-orbit"
  | "front-roller"
  | "fpv-swoop"
  | "wheel-pan"
  | "victory-crane";

export interface KartWinnerShotSpec {
  readonly id: KartWinnerShotId;
  readonly code: string;
  readonly label: string;
  readonly durationSec: number;
  readonly baseFov: number;
}

export const KART_WINNER_MONTAGE_BPM = 126;
export const KART_WINNER_BEAT_SEC = 60 / KART_WINNER_MONTAGE_BPM;

export const KART_WINNER_SHOTS: readonly KartWinnerShotSpec[] = [
  { id: "hero-orbit", code: "01", label: "HERO ORBIT", durationSec: KART_WINNER_BEAT_SEC * 6, baseFov: 46 },
  { id: "front-roller", code: "02", label: "FRONT ROLLER", durationSec: KART_WINNER_BEAT_SEC * 6, baseFov: 44 },
  { id: "fpv-swoop", code: "03", label: "FPV SWOOP", durationSec: KART_WINNER_BEAT_SEC * 6, baseFov: 58 },
  { id: "wheel-pan", code: "04", label: "LOW ASPHALT", durationSec: KART_WINNER_BEAT_SEC * 6, baseFov: 50 },
  { id: "victory-crane", code: "05", label: "VICTORY CRANE", durationSec: KART_WINNER_BEAT_SEC * 6, baseFov: 48 },
] as const;

export interface KartWinnerMontageState {
  active: boolean;
  elapsedSec: number;
  shotIndex: number;
  shotElapsedSec: number;
  shotSide: 1 | -1;
  cutFlash: number;
  cutSeq: number;
}

export interface KartWinnerCameraOut {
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
}

export function createKartWinnerMontageState(): KartWinnerMontageState {
  return {
    active: false,
    elapsedSec: 0,
    shotIndex: 0,
    shotElapsedSec: 0,
    shotSide: 1,
    cutFlash: 0,
    cutSeq: 0,
  };
}

export function createKartWinnerCameraOut(): KartWinnerCameraOut {
  return {
    camX: 0, camY: 2.2, camZ: 4,
    lookX: 0, lookY: 0.7, lookZ: 0,
    upX: 0, upY: 1, upZ: 0,
    fov: 46,
  };
}

/** Resolves the live 3D pose of the actual race winner (player if P1 or TT, else winning rival). */
export function getWinnerPoseFromFrame(frame: KartRaceLiveFrame): KartPoseFrame {
  if (frame.winnerRivalIndex >= 0 && frame.rivals[frame.winnerRivalIndex]) {
    return frame.rivals[frame.winnerRivalIndex]!;
  }
  return frame.player;
}

export function startKartWinnerMontage(state: KartWinnerMontageState, reducedMotion: boolean): void {
  state.active = true;
  state.elapsedSec = 0;
  state.shotIndex = 0;
  state.shotElapsedSec = 0;
  state.shotSide = 1;
  state.cutFlash = reducedMotion ? 0 : 0.7;
  state.cutSeq += 1;
}

export function resetKartWinnerMontage(state: KartWinnerMontageState): void {
  state.active = false;
  state.elapsedSec = 0;
  state.shotIndex = 0;
  state.shotElapsedSec = 0;
  state.cutFlash = 0;
}

export function skipKartWinnerMontageShot(
  state: KartWinnerMontageState,
  reducedMotion = false,
): KartWinnerShotSpec {
  state.shotIndex = (state.shotIndex + 1) % KART_WINNER_SHOTS.length;
  state.shotElapsedSec = 0;
  state.shotSide = state.shotSide === 1 ? -1 : 1;
  state.cutFlash = reducedMotion ? 0 : 0.72;
  state.cutSeq += 1;
  return KART_WINNER_SHOTS[state.shotIndex]!;
}

export function stepKartWinnerMontage(
  state: KartWinnerMontageState,
  rawDt: number,
  reducedMotion: boolean,
): KartWinnerShotSpec {
  const dt = Math.max(0, Math.min(0.08, rawDt));
  if (!state.active) startKartWinnerMontage(state, reducedMotion);
  state.elapsedSec += dt;
  state.shotElapsedSec += dt;
  state.cutFlash = Math.max(0, state.cutFlash - dt * 4.8);
  let spec = KART_WINNER_SHOTS[state.shotIndex]!;
  if (state.shotElapsedSec >= spec.durationSec) {
    state.shotElapsedSec -= spec.durationSec;
    spec = skipKartWinnerMontageShot(state, reducedMotion);
  }
  return spec;
}

/** Computes zero-GC world camera position, target, rolled up vector & FOV for the active winner shot. */
export function computeKartWinnerCameraInto(
  out: KartWinnerCameraOut,
  state: KartWinnerMontageState,
  pose: KartPoseFrame,
  aspect: number,
  reducedMotion: boolean,
): void {
  const spec = KART_WINNER_SHOTS[state.shotIndex] ?? KART_WINNER_SHOTS[0]!;
  const u = Math.max(0, Math.min(1, state.shotElapsedSec / Math.max(0.2, spec.durationSec)));
  const yaw = pose.yaw;
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const rightX = cosY;
  const rightZ = -sinY;
  const side = state.shotSide;
  const baseY = pose.elevationY + pose.hopY;
  const isPortrait = aspect < 0.95;
  const distScale = isPortrait ? 1.18 : 1.0;

  let roll = 0;

  if (spec.id === "hero-orbit") {
    // Low dramatic 165° hero sweep around the winner's front-3/4 silhouette
    const sweep = reducedMotion ? 0.55 : -0.65 + u * 2.55;
    const angle = yaw + side * sweep;
    const radius = (3.45 - Math.sin(u * Math.PI) * 0.45) * distScale;
    out.camX = pose.x + Math.sin(angle) * radius;
    out.camY = baseY + 1.05 + Math.sin(u * Math.PI) * 0.25;
    out.camZ = pose.z + Math.cos(angle) * radius;
    out.lookX = pose.x;
    out.lookY = baseY + 0.56;
    out.lookZ = pose.z;
    roll = reducedMotion ? 0 : side * 0.08 * Math.sin(u * Math.PI);
  } else if (spec.id === "front-roller") {
    // Iconic rolling camera-car shot ahead looking back at the winner's nose & helmet
    const lead = (4.1 - u * 0.65) * distScale;
    const lat = side * (1.55 - u * 0.85) * distScale;
    out.camX = pose.x + sinY * lead + rightX * lat;
    out.camY = baseY + 0.84 + Math.sin(u * Math.PI) * 0.16;
    out.camZ = pose.z + cosY * lead + rightZ * lat;
    out.lookX = pose.x;
    out.lookY = baseY + 0.58;
    out.lookZ = pose.z;
    roll = reducedMotion ? 0 : side * 0.09;
  } else if (spec.id === "fpv-swoop") {
    // Acro broadcast drone diving down behind the winning kart into its exhaust wake
    const ease = 1 - (1 - u) * (1 - u);
    const back = (6.4 - ease * 3.1) * distScale;
    const lat = side * (2.2 * (1 - ease) - 0.35) * distScale;
    out.camX = pose.x - sinY * back + rightX * lat;
    out.camY = baseY + 3.6 - ease * 2.25;
    out.camZ = pose.z - cosY * back + rightZ * lat;
    out.lookX = pose.x + sinY * 1.4;
    out.lookY = baseY + 0.62;
    out.lookZ = pose.z + cosY * 1.4;
    roll = reducedMotion ? 0 : side * (1 - ease) * 0.18;
  } else if (spec.id === "wheel-pan") {
    // Tight low-asphalt side-tracking pan showcasing tires, suspension & sidepods
    const fwdOff = (-0.8 + u * 1.65) * distScale;
    const lat = side * (2.45 - u * 0.25) * distScale;
    out.camX = pose.x + sinY * fwdOff + rightX * lat;
    out.camY = baseY + 0.46 + u * 0.16;
    out.camZ = pose.z + cosY * fwdOff + rightZ * lat;
    out.lookX = pose.x + sinY * 0.3;
    out.lookY = baseY + 0.48;
    out.lookZ = pose.z + cosY * 0.3;
    roll = reducedMotion ? 0 : -side * 0.1;
  } else {
    // Rising heroic wide-angle victory crane shot sweeping above the circuit
    const angle = yaw + side * (0.4 + u * 1.25);
    const radius = (4.6 + u * 2.2) * distScale;
    out.camX = pose.x - Math.sin(angle) * radius;
    out.camY = baseY + 1.8 + u * 2.9;
    out.camZ = pose.z - Math.cos(angle) * radius;
    out.lookX = pose.x + sinY * 1.2;
    out.lookY = baseY + 0.65;
    out.lookZ = pose.z + cosY * 1.2;
    roll = 0;
  }

  // Orthonormal rolled up vector
  let fx = out.lookX - out.camX;
  let fy = out.lookY - out.camY;
  let fz = out.lookZ - out.camZ;
  const fLen = Math.hypot(fx, fy, fz) || 1;
  fx /= fLen; fy /= fLen; fz /= fLen;
  let rx = -fz;
  let rz = fx;
  const rLen = Math.hypot(rx, rz) || 1;
  rx /= rLen; rz /= rLen;
  const ux = -fy * rz;
  const uy = rz * fx - rx * fz;
  const uz = fy * rx;
  const cosR = Math.cos(roll);
  const sinR = Math.sin(roll);
  out.upX = ux * cosR + rx * sinR;
  out.upY = uy * cosR;
  out.upZ = uz * cosR + rz * sinR;
  out.fov = spec.baseFov + (isPortrait ? 6 : 0) + (reducedMotion ? 0 : Math.sin(u * Math.PI) * 3.5);
}

// Shared live singleton runtime for the active browser karting session (keeps EngineContext slim!)
const _liveMontage = createKartWinnerMontageState();
const _liveCamOut = createKartWinnerCameraOut();

export function getActiveKartWinnerMontage(): Readonly<KartWinnerMontageState> {
  return _liveMontage;
}

export function startActiveKartWinnerMontage(reducedMotion = false): void {
  startKartWinnerMontage(_liveMontage, reducedMotion);
}

export function resetActiveKartWinnerMontage(): void {
  resetKartWinnerMontage(_liveMontage);
}

export function skipActiveKartWinnerMontageShot(reducedMotion = false): KartWinnerShotSpec {
  return skipKartWinnerMontageShot(_liveMontage, reducedMotion);
}

/** Steps & applies the live 3D Winner Montage camera directly to Three.js camera (zero-GC). */
export function applyKartWinnerMontageCamera(
  camera: THREE.PerspectiveCamera,
  lookAtOut: THREE.Vector3,
  frame: KartRaceLiveFrame,
  dt: number,
  reducedMotion: boolean,
): void {
  stepKartWinnerMontage(_liveMontage, dt, reducedMotion);
  const winnerPose = getWinnerPoseFromFrame(frame);
  computeKartWinnerCameraInto(_liveCamOut, _liveMontage, winnerPose, camera.aspect, reducedMotion);
  if (Math.abs(camera.fov - _liveCamOut.fov) > 0.12 || Math.abs(camera.near - 0.22) > 0.02) {
    camera.fov += (_liveCamOut.fov - camera.fov) * Math.min(1, dt * 10);
    camera.near = 0.22;
    camera.updateProjectionMatrix();
  }
  camera.up.set(_liveCamOut.upX, _liveCamOut.upY, _liveCamOut.upZ);
  camera.position.set(_liveCamOut.camX, _liveCamOut.camY, _liveCamOut.camZ);
  lookAtOut.set(_liveCamOut.lookX, _liveCamOut.lookY, _liveCamOut.lookZ);
  camera.lookAt(lookAtOut);
}
