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
 * Pure zero-GC Badminton (Racket Rivals) & Pickleball camera solver supporting 3 presets:
 * - `dynamic` (default): tracks court depth, clears the 2.25m baseline windscreen,
 *   frames Self-Set + Jump-Spike aerial leaps, applies Awakening zoom-snap & Dive-Slide sway.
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
  const selfSwingKind = isGuest ? r.opponentSwingKind : r.playerSwingKind;
  const selfJump = isGuest ? r.opponentJumpY : r.playerJumpY;
  const highBallLift = Math.max(0, Math.min(3.4, r.ballY - 1.45));

  // Racket Rivals kinetic envelopes (all NaN-safe, zero allocations!)
  const awBurstNorm = isGuest ? 0 : Math.max(0, Math.min(1, (r.awakenBurstT ?? 0) / 0.65));
  const awZoom = Math.sin(awBurstNorm * Math.PI);
  const jumpApex = selfJump > 0.25 ? Math.min(1.25, selfJump - 0.12) : 0;
  const setFrame = !isGuest && r.isSelfSet ? 1 : 0;
  const diveNorm = isGuest ? 0 : Math.max(0, Math.min(1, (r.diveSlideT ?? 0) / 0.32));
  const diveSway = Math.sin(diveNorm * Math.PI);
  const diveLatX = r.playerDashDirX * diveSway;
  const bubbleGuardOn = !isGuest && r.playerBubbleTimer > 0 ? 1 : 0;
  const airSpikePunch = selfJump > 0.25 && selfSwing > 0.45 && selfSwingKind === "smash" ? 4.8 : 0;

  const baseFov =
    mode === "court-low"
      ? (isPortrait ? 62 : 49)
      : mode === "broadcast"
        ? (isPortrait ? 57 : 45)
        : (isPortrait ? 60 : isWide ? 44 : 47);

  // Awakening activation pulls FOV tightly inward before snapping wide into golden Overdrive!
  const awakenFov = r.awakenTimer > 0 ? 5.0 * (1 - awZoom * 0.7) : 0;
  const fovPunch =
    awakenFov -
    awZoom * 5.6 +
    (r.playerDashT > 0 ? 3.2 : 0) +
    diveSway * 2.6 +
    airSpikePunch +
    (selfSwing > 0.55 && selfSwingKind === "smash" ? 3.5 : 0) +
    (setFrame > 0 ? 1.8 : 0) +
    bubbleGuardOn * 1.4 -
    r.playerCharge * 2.4;
  out.fov = baseFov + fovPunch;

  if (mode === "broadcast") {
    const distZ = (isBadminton ? 13.0 : 11.6) * (isPortrait ? 1.18 : 1.0) - awZoom * 0.9;
    out.camX = r.courtCenterX + localSelfX * 0.28 + localBallX * 0.14 + diveLatX * 0.32;
    out.camY = (isBadminton ? 7.1 : 6.45) * (isPortrait ? 1.12 : 1.0) + highBallLift * 0.16 + jumpApex * 0.22 + setFrame * 0.18;
    out.camZ = r.courtCenterZ + sideSign * distZ;
    out.lookX = r.courtCenterX + localBallX * 0.26 + localSelfX * 0.12 + diveLatX * 0.2;
    out.lookY = 1.05 + highBallLift * 0.34 + jumpApex * 0.28 + setFrame * 0.26;
    out.lookZ = r.courtCenterZ - sideSign * (isBadminton ? 0.9 : 0.7) + sideSign * localBallZ * 0.12;
    return out;
  }

  if (mode === "court-low") {
    const windscreenZ = isBadminton ? 10.6 : 8.9;
    const rawBackZ = Math.max(
      5.2,
      Math.min(isBadminton ? 11.8 : 10.6, localSelfZ + (isPortrait ? 5.2 : 4.35) + setFrame * 0.48 - awZoom * 1.35),
    );
    const clearanceBoost = Math.max(0, (rawBackZ - windscreenZ) * 0.85);
    out.camX = r.courtCenterX + localSelfX * 0.74 + localBallX * 0.1 + diveLatX * 0.62;
    out.camY = Math.max(
      2.62,
      (isPortrait ? 3.35 : 2.9) + clearanceBoost + highBallLift * 0.18 + jumpApex * 0.42 + setFrame * 0.26 - diveSway * 0.2 - awZoom * 0.24,
    );
    out.camZ = r.courtCenterZ + sideSign * rawBackZ;
    out.lookX = r.courtCenterX + localSelfX * 0.38 + localBallX * 0.34 + diveLatX * 0.38;
    out.lookY = 1.28 + highBallLift * 0.42 + jumpApex * 0.52 + setFrame * 0.4;
    out.lookZ = r.courtCenterZ - sideSign * (isBadminton ? 2.4 : 2.0) + sideSign * Math.min(2.5, localSelfZ * 0.25);
    return out;
  }

  // Default "dynamic": court-depth tracking + smooth windscreen clearance + Jump-Spike / Awaken / Dive kinetic framing
  const maxZ = isBadminton ? 12.6 : 11.2;
  const minZ = isBadminton ? 7.9 : 7.0;
  const depthBack = localSelfZ + (isBadminton ? 4.85 : 4.45) * (isPortrait ? 1.24 : 1.0) + setFrame * 0.42 - awZoom * 1.45;
  const clampedZ = Math.max(minZ - awZoom * 1.2, Math.min(maxZ * (isPortrait ? 1.16 : 1.0), depthBack));
  const windscreenZ = isBadminton ? 10.6 : 8.9;
  const clearanceBoost = Math.max(0, (clampedZ - windscreenZ) * 0.56);
  out.camX = r.courtCenterX + localSelfX * 0.52 + localBallX * 0.14 + diveLatX * 0.58;
  out.camY = Math.max(
    2.65,
    (isBadminton ? 4.45 : 4.05) * (isPortrait ? 1.14 : 1.0) + clearanceBoost + highBallLift * 0.18 + jumpApex * 0.36 + setFrame * 0.24 - diveSway * 0.22 - awZoom * 0.26,
  );
  out.camZ = r.courtCenterZ + sideSign * clampedZ;
  out.lookX = r.courtCenterX + localSelfX * 0.24 + localBallX * 0.32 + diveLatX * 0.34;
  out.lookY = 1.12 + highBallLift * 0.36 + jumpApex * 0.46 + setFrame * 0.38;
  out.lookZ = r.courtCenterZ - sideSign * (isBadminton ? 1.25 : 0.95) + sideSign * (localSelfZ * 0.16 + localBallZ * 0.12);
  return out;
}
