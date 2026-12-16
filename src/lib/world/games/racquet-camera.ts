import type { RacquetLiveFrame } from "@/lib/world/games/racquet-types";

export interface RacquetCameraPoseOut {
  camX: number;
  camY: number;
  camZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  fov: number;
}

export function createRacquetCameraPoseOut(): RacquetCameraPoseOut {
  return { camX: 0, camY: 5, camZ: 10, lookX: 0, lookY: 1, lookZ: 0, fov: 47 };
}

/**
 * Pure zero-GC Badminton & Pickleball camera solver supporting 3 presets:
 * - `dynamic` (default): tracks player court depth (zooming into Kitchen net play,
 *   rising smoothly over the 2.25m baseline windscreen), tracks high clears & jump-smashes,
 *   and applies punchy Awakening/Smash/Dash FOV kicks.
 * - `broadcast`: elevated tactical full-court broadcast camera with subtle rally pan.
 * - `court-low`: immersive Racket Rivals third-person action chase cam.
 */
export function computeRacquetCameraPoseInto(
  out: RacquetCameraPoseOut,
  r: RacquetLiveFrame,
  aspect: number,
): RacquetCameraPoseOut {
  const isGuest = r.perspective === "opponent";
  const sideSign = isGuest ? -1 : 1;
  const isPortrait = aspect < 0.95;
  const isWide = aspect > 1.85;
  const isBadminton = r.sport === "badminton";
  const mode = r.cameraMode;
  const localSelfX = (isGuest ? r.opponentX : r.playerX) - r.courtCenterX;
  const localSelfZ = ((isGuest ? r.opponentZ : r.playerZ) - r.courtCenterZ) * sideSign;
  const localBallX = r.ballX - r.courtCenterX;
  const localBallZ = (r.ballZ - r.courtCenterZ) * sideSign;
  const selfSwing = isGuest ? r.opponentSwing : r.playerSwing;
  const highBallLift = Math.max(0, Math.min(3.4, r.ballY - 1.45));

  const baseFov =
    mode === "court-low"
      ? (isPortrait ? 62 : 49)
      : mode === "broadcast"
        ? (isPortrait ? 57 : 45)
        : (isPortrait ? 60 : isWide ? 44 : 47);
  const fovPunch =
    (r.awakenTimer > 0 ? 4.2 : 0) +
    (r.playerDashT > 0 ? 3.2 : 0) +
    (selfSwing > 0.55 && r.playerSwingKind === "smash" ? 3.5 : 0) -
    r.playerCharge * 2.2;
  out.fov = baseFov + fovPunch;

  if (mode === "broadcast") {
    const distZ = (isBadminton ? 13.0 : 11.6) * (isPortrait ? 1.18 : 1.0);
    out.camX = r.courtCenterX + localSelfX * 0.28 + localBallX * 0.14;
    out.camY = (isBadminton ? 7.1 : 6.45) * (isPortrait ? 1.12 : 1.0) + highBallLift * 0.14;
    out.camZ = r.courtCenterZ + sideSign * distZ;
    out.lookX = r.courtCenterX + localBallX * 0.26 + localSelfX * 0.12;
    out.lookY = 1.05 + highBallLift * 0.34;
    out.lookZ = r.courtCenterZ - sideSign * (isBadminton ? 0.9 : 0.7) + sideSign * localBallZ * 0.12;
    return out;
  }

  if (mode === "court-low") {
    const windscreenZ = isBadminton ? 10.6 : 8.9;
    const rawBackZ = Math.max(5.8, Math.min(isBadminton ? 11.8 : 10.6, localSelfZ + (isPortrait ? 5.2 : 4.35)));
    const clearanceBoost = Math.max(0, (rawBackZ - windscreenZ) * 0.85);
    out.camX = r.courtCenterX + localSelfX * 0.74 + localBallX * 0.1;
    out.camY = (isPortrait ? 3.35 : 2.9) + clearanceBoost + highBallLift * 0.18;
    out.camZ = r.courtCenterZ + sideSign * rawBackZ;
    out.lookX = r.courtCenterX + localSelfX * 0.38 + localBallX * 0.34;
    out.lookY = 1.28 + highBallLift * 0.42;
    out.lookZ = r.courtCenterZ - sideSign * (isBadminton ? 2.4 : 2.0) + sideSign * Math.min(2.5, localSelfZ * 0.25);
    return out;
  }

  // Default "dynamic": court-depth tracking + smooth baseline windscreen clearance
  const maxZ = isBadminton ? 12.6 : 11.2;
  const minZ = isBadminton ? 7.9 : 7.0;
  const depthBack = localSelfZ + (isBadminton ? 4.85 : 4.45) * (isPortrait ? 1.24 : 1.0);
  const clampedZ = Math.max(minZ, Math.min(maxZ * (isPortrait ? 1.16 : 1.0), depthBack));
  const windscreenZ = isBadminton ? 10.6 : 8.9;
  const clearanceBoost = Math.max(0, (clampedZ - windscreenZ) * 0.56);
  out.camX = r.courtCenterX + localSelfX * 0.52 + localBallX * 0.14;
  out.camY = (isBadminton ? 4.45 : 4.05) * (isPortrait ? 1.14 : 1.0) + clearanceBoost + highBallLift * 0.18;
  out.camZ = r.courtCenterZ + sideSign * clampedZ;
  out.lookX = r.courtCenterX + localSelfX * 0.24 + localBallX * 0.32;
  out.lookY = 1.12 + highBallLift * 0.36;
  out.lookZ = r.courtCenterZ - sideSign * (isBadminton ? 1.25 : 0.95) + sideSign * (localSelfZ * 0.16 + localBallZ * 0.12);
  return out;
}
