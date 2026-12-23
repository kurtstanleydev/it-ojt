/**
 * Zero-GC Pre-Race 3-2-1 Grid Intro Montage camera director for Karting Grand Prix.
 * Choreographs a 3-shot motorsport broadcast intro during `status === "countdown"`:
 * - 3.0s -> 2.0s: Low sweeping flyover down the 6-kart starting grid & start gantry
 * - 2.0s -> 1.0s: Front-3/4 hero close-up orbit around the player's kart & driver
 * - 1.0s -> 0.0s: Smooth ease-out swoop directly into chase-cam lock for a seamless GO! launch
 */
import type * as THREE from "three";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-snapshot";

export interface KartIntroCameraOut {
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

const _introOut: KartIntroCameraOut = {
  camX: 0, camY: 2.75, camZ: 0,
  lookX: 0, lookY: 0.85, lookZ: 0,
  upX: 0, upY: 1, upZ: 0,
  fov: 46,
};

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - (1 - c) * (1 - c) * (1 - c);
}

/** Computes zero-GC pre-race 3-2-1 intro camera pose from `frame.countdownSec` (`3.0 -> 0.0`). */
export function computeKartIntroCameraInto(
  out: KartIntroCameraOut,
  frame: KartRaceLiveFrame,
  aspect: number,
  reducedMotion: boolean,
): void {
  const p = frame.player;
  const isPortrait = aspect < 0.95;
  const baseFov = isPortrait ? 54 : 46;
  const distScale = isPortrait ? 1.15 : 1.0;
  const sinY = Math.sin(p.yaw);
  const cosY = Math.cos(p.yaw);
  const rightX = cosY;
  const rightZ = -sinY;
  const elevY = p.elevationY;
  const chaseBack = 5.7 * distScale;
  const chaseCamX = p.x - sinY * chaseBack;
  const chaseCamY = elevY + (isPortrait ? 3.2 : 2.75);
  const chaseCamZ = p.z - cosY * chaseBack;
  const chaseLookX = p.x + sinY * 5.2;
  const chaseLookY = elevY + 0.85;
  const chaseLookZ = p.z + cosY * 5.2;

  if (reducedMotion) {
    out.camX = chaseCamX; out.camY = chaseCamY; out.camZ = chaseCamZ;
    out.lookX = chaseLookX; out.lookY = chaseLookY; out.lookZ = chaseLookZ;
    out.upX = 0; out.upY = 1; out.upZ = 0;
    out.fov = baseFov;
    return;
  }

  const cd = Math.max(0, Math.min(3.0, frame.countdownSec));
  let roll = 0;

  if (cd > 2.0) {
    // Shot 1 (3..2): Sweeping grid flyover from ahead of the front row back toward the player
    const u = (3.0 - cd) / 1.0;
    const lead = (22.0 - u * 11.5) * distScale;
    const side = (-4.8 + u * 2.2) * distScale;
    out.camX = p.x + sinY * lead + rightX * side;
    out.camY = elevY + 4.4 - u * 1.65;
    out.camZ = p.z + cosY * lead + rightZ * side;
    out.lookX = p.x + sinY * (8.0 - u * 5.5);
    out.lookY = elevY + 0.95;
    out.lookZ = p.z + cosY * (8.0 - u * 5.5);
    out.fov = baseFov + 4;
    roll = -0.06 * (1 - u);
  } else if (cd > 1.0) {
    // Shot 2 (2..1): Low hero front-3/4 orbit around the player's kart & revving engine
    const u = (2.0 - cd) / 1.0;
    const angle = p.yaw + 0.42 + u * 1.15;
    const rad = (3.35 + u * 0.45) * distScale;
    out.camX = p.x + Math.sin(angle) * rad;
    out.camY = elevY + 1.05 + u * 0.35;
    out.camZ = p.z + Math.cos(angle) * rad;
    out.lookX = p.x + sinY * 0.35;
    out.lookY = elevY + 0.62;
    out.lookZ = p.z + cosY * 0.35;
    out.fov = baseFov - 2;
    roll = 0.05 * Math.sin(u * Math.PI);
  } else {
    // Shot 3 (1..GO!): Smooth ease-out swoop straight into exact chase-cam lock!
    const e = easeOutCubic(1.0 - cd);
    const startAngle = p.yaw + 1.57;
    const startX = p.x + Math.sin(startAngle) * 3.8 * distScale;
    const startY = elevY + 1.4;
    const startZ = p.z + Math.cos(startAngle) * 3.8 * distScale;
    out.camX = startX + (chaseCamX - startX) * e;
    out.camY = startY + (chaseCamY - startY) * e;
    out.camZ = startZ + (chaseCamZ - startZ) * e;
    out.lookX = p.x + sinY * (0.35 + (5.2 - 0.35) * e);
    out.lookY = elevY + 0.62 + (0.85 - 0.62) * e;
    out.lookZ = p.z + cosY * (0.35 + (5.2 - 0.35) * e);
    out.fov = baseFov - 2 + 2 * e;
    roll = 0;
  }

  out.upX = Math.sin(roll);
  out.upY = Math.cos(roll);
  out.upZ = 0;
}

/** Applies the live 3-2-1 pre-race Grid Intro Montage camera to the Three.js camera (zero-GC). */
export function applyKartIntroMontageCamera(
  camera: THREE.PerspectiveCamera,
  lookAtOut: THREE.Vector3,
  frame: KartRaceLiveFrame,
  dt: number,
  reducedMotion: boolean,
): void {
  computeKartIntroCameraInto(_introOut, frame, camera.aspect, reducedMotion);
  if (Math.abs(camera.fov - _introOut.fov) > 0.12 || Math.abs(camera.near - 0.25) > 0.02) {
    camera.fov += (_introOut.fov - camera.fov) * Math.min(1, dt * 10);
    camera.near = 0.25;
    camera.updateProjectionMatrix();
  }
  camera.up.set(_introOut.upX, _introOut.upY, _introOut.upZ);
  camera.position.set(_introOut.camX, _introOut.camY, _introOut.camZ);
  lookAtOut.set(_introOut.lookX, _introOut.lookY, _introOut.lookZ);
  camera.lookAt(lookAtOut);
}
