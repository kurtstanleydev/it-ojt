/**
 * Pure zero-GC Karting GP collision, bounce, eased 720° spinout & dizzy stun helpers
 * shared by `kart-physics.ts` for wall crashes, car-to-car bumps, and hazard hits.
 */
import type { GpProjectionOut } from "@/lib/world/vehicles/kart-gp-layout";
import { isInsideShortcutCorridor } from "@/lib/world/vehicles/kart-gp-nonlinear";
import type { KartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import type { KartCollisionKind } from "@/lib/world/vehicles/kart-items";
import type { AiRivalInternal, KartTrackObstaclesOut } from "@/lib/world/vehicles/kart-rivals-hazards";

export { createKartHazardTargetBuffer, type KartHazardTargetBuffer } from "@/lib/world/vehicles/kart-powerups";

export interface KartCollisionActorState {
  status: "countdown" | "racing" | "finished";
  totalRaceSec: number;
  x: number;
  z: number;
  yaw: number;
  speedKph: number;
  hopT: number;
  hopY: number;
  airY: number;
  isDrifting: boolean;
  driftDir: -1 | 0 | 1;
  driftCharge: number;
  turboStage: 0 | 1 | 2 | 3;
  boostTimer: number;
  spinOutTimer: number;
  spinOutDuration: number;
  spinOutDir: -1 | 1;
  crashSpinTimer: number;
  crashSpinDuration: number;
  crashSpinDir: -1 | 1;
  dizzyTimer: number;
  shieldTimer: number;
  starTimer?: number;
  invulnTimer?: number;
  coins?: number;
  heavyBumper?: boolean;
  wallHitCooldown: number;
  bumpCooldown: number;
  launchGraceTimer: number;
  collisionSeq: number;
  lastCollisionKind: KartCollisionKind | null;
  eventBanner: string | null;
  eventBannerTimer: number;
}

function wrapAngleRad(a: number): number {
  let d = a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Smooth ease-out 720° (2 full spins) yaw offset that launches crisply on impact
 * and decelerates cleanly back to 0 rad facing forward with zero end snap.
 */
export function computeEasedSpinYaw(timer: number, duration: number, dir: -1 | 1): number {
  if (timer <= 0 || duration <= 0) return 0;
  const u = Math.max(0, Math.min(1, 1 - timer / duration));
  const eased = 1 - Math.pow(1 - u, 2.2);
  return eased * Math.PI * 4 * dir;
}

/** Smooth 0..1 dizzy intensity envelope (1.0 during full stun, smooth fade in final 0.35s). */
export function computeDizzyIntensity(dizzyTimer: number): number {
  if (dizzyTimer <= 0) return 0;
  return Math.min(1, dizzyTimer / 0.35);
}

/** Triggers a hard hazard spinout (banana/shell/oil/zap) that cancels drift & locks steering briefly. */
export function triggerPlayerSpinOut(
  state: KartCollisionActorState,
  spinDur: number,
  dizzyDur: number,
  dir: -1 | 1,
  kind: KartCollisionKind,
  bannerText?: string,
): void {
  state.spinOutDuration = Math.max(spinDur, 0.35);
  state.spinOutTimer = state.spinOutDuration;
  state.spinOutDir = dir;
  state.dizzyTimer = Math.max(state.dizzyTimer, dizzyDur);
  state.invulnTimer = Math.max(state.invulnTimer ?? 0, state.spinOutDuration + 1.4);
  state.hopT = Math.max(state.hopT, 0.72);
  state.hopY = Math.sin(state.hopT * Math.PI) * 0.16;
  state.isDrifting = false;
  state.driftDir = 0;
  state.driftCharge = 0;
  state.turboStage = 0;
  state.boostTimer = 0;
  state.collisionSeq += 1;
  state.lastCollisionKind = kind;
  if (typeof state.coins === "number" && state.coins > 0) {
    state.coins = Math.max(0, state.coins - 3);
  }
  if (bannerText) {
    state.eventBanner = bannerText;
    state.eventBannerTimer = 1.05;
  }
}

/** Triggers a kinetic wall/car collision spinout + overhead dizzy stun, cancelling drift & boost. */
export function triggerPlayerCrashSpin(
  state: KartCollisionActorState,
  spinDur: number,
  dizzyDur: number,
  dir: -1 | 1,
  kind: KartCollisionKind,
  bannerText?: string,
): void {
  state.crashSpinDuration = Math.max(spinDur, 0.35);
  state.crashSpinTimer = state.crashSpinDuration;
  state.crashSpinDir = dir;
  state.dizzyTimer = Math.max(state.dizzyTimer, dizzyDur);
  state.invulnTimer = Math.max(state.invulnTimer ?? 0, state.crashSpinDuration + 1.4);
  state.hopT = Math.max(state.hopT, 0.72);
  state.hopY = Math.sin(state.hopT * Math.PI) * 0.16;
  state.isDrifting = false;
  state.driftDir = 0;
  state.driftCharge = 0;
  state.turboStage = 0;
  state.boostTimer = 0;
  state.collisionSeq += 1;
  state.lastCollisionKind = kind;
  if (typeof state.coins === "number" && state.coins > 0) {
    state.coins = Math.max(0, state.coins - 3);
  }
  if (bannerText) {
    state.eventBanner = bannerText;
    state.eventBannerTimer = 1.05;
  }
}

/** Triggers a rival AI kart spinout + overhead dizzy stun. */
export function triggerRivalSpinOut(
  rv: AiRivalInternal,
  spinDur: number,
  dizzyDur: number,
  dir: -1 | 1,
): void {
  rv.spinOutDuration = Math.max(spinDur, 0.35);
  rv.spinOutTimer = Math.max(rv.spinOutTimer, rv.spinOutDuration);
  rv.spinOutDir = dir;
  rv.dizzyTimer = Math.max(rv.dizzyTimer, dizzyDur);
}

/** Clamps `(state.x, state.z)` radially back to `targetDist` from `(proj.cx, proj.cz)` (exact on straights AND corner vertices). */
function placeAtTrackOffset(
  state: KartCollisionActorState,
  proj: GpProjectionOut,
  targetDist: number,
  sign: -1 | 1,
): void {
  const dx = state.x - proj.cx;
  const dz = state.z - proj.cz;
  const dist = Math.hypot(dx, dz);
  if (dist > 1e-5) {
    const scale = targetDist / dist;
    state.x = proj.cx + dx * scale;
    state.z = proj.cz + dz * scale;
  } else {
    state.x = proj.cx - Math.cos(proj.segYaw) * targetDist * sign;
    state.z = proj.cz + Math.sin(proj.segYaw) * targetDist * sign;
  }
}

/**
 * Effective barrier half-width at the current spline projection:
 * - On elevated viaducts (`cy > 0.35m`), clamps strictly inside the visible bridge guardrail (`halfWidth + 0.72m`)
 *   so karts can NEVER drive off an elevated deck onto the ground plane below!
 * - On flat ground sections, allows full off-road runoff shoulder up to `track.wallHalfWidth`.
 */
export function getEffectiveWallHalfWidth(track: KartTrackSpec, proj: GpProjectionOut, x?: number, z?: number): number {
  const cy = proj.cy ?? 0;
  if (cy > 0.35) {
    const roadHw = proj.halfWidth ?? track.trackHalfWidth;
    return Math.min(track.wallHalfWidth, roadHw + 0.72);
  }
  if (x !== undefined && z !== undefined && isInsideShortcutCorridor(track.nonLinear.shortcuts, x, z)) {
    return track.wallHalfWidth + 6.5;
  }
  return track.wallHalfWidth;
}

/**
 * Resolves outer/inner barrier wall collisions:
 * - Moderate/high-speed impacts (>= 18 kph, including gravel runoffs) bounce inward, align slightly toward track, and trigger spinout + dizzy stars.
 * - Cooldown (1.45s) prevents infinite wall-trap loops while still firmly keeping the kart inside the track.
 */
export function resolvePlayerWallCollision(
  state: KartCollisionActorState,
  track: KartTrackSpec,
  proj: GpProjectionOut,
  throttle: number,
  dt: number,
): boolean {
  const wallLimit = getEffectiveWallHalfWidth(track, proj, state.x, state.z);
  const absLat = Math.abs(proj.lateral);
  if (absLat <= wallLimit) return false;

  const sign: -1 | 1 = proj.lateral >= 0 ? 1 : -1;
  const impactSpeed = Math.abs(state.speedKph);
  const canCrashSpin =
    state.status === "racing" &&
    state.wallHitCooldown <= 0 &&
    state.spinOutTimer <= 0 &&
    state.crashSpinTimer <= 0 &&
    impactSpeed >= 18;

  const isInvincible = state.shieldTimer > 0 || (state.starTimer ?? 0) > 0;
  if (canCrashSpin && !isInvincible) {
    // Bounce slightly off the wall and nudge heading gently back toward track flow
    placeAtTrackOffset(state, proj, wallLimit - 0.85, sign);
    state.yaw += wrapAngleRad(proj.segYaw - state.yaw) * 0.38;
    state.speedKph *= 0.38;
    state.wallHitCooldown = 2.25;
    triggerPlayerCrashSpin(state, 0.68, 1.85, sign, "wall", "WALL CRASH!");
    return true;
  }

  // Soft clamp / shield deflection when creeping slowly or inside crash cooldown
  placeAtTrackOffset(state, proj, wallLimit, sign);
  if (canCrashSpin && isInvincible) {
    state.wallHitCooldown = 0.8;
    state.speedKph *= 0.86;
    state.eventBanner = (state.starTimer ?? 0) > 0 ? "STAR DEFLECT!" : "SHIELD BOUNCE!";
    state.eventBannerTimer = 0.85;
    return true;
  }
  const scrubbed = state.speedKph * Math.max(0.55, 1 - 1.75 * dt);
  state.speedKph = throttle > 0.2 ? Math.max(Math.min(state.speedKph, 26), scrubbed) : scrubbed;
  return false;
}

/** Hard post-bump barrier clamp so kart-to-kart shoves can never push the player past the visible track wall. */
export function clampPlayerInsideTrackWall(
  state: KartCollisionActorState,
  track: KartTrackSpec,
  proj: GpProjectionOut,
): void {
  const wallLimit = getEffectiveWallHalfWidth(track, proj, state.x, state.z);
  if (Math.abs(proj.lateral) <= wallLimit) return;
  const sign: -1 | 1 = proj.lateral >= 0 ? 1 : -1;
  placeAtTrackOffset(state, proj, wallLimit, sign);
}

/**
 * Resolves kart-to-kart collisions with physical separation + mutual spinout & dizzy confusion stars.
 * Respects shields (shield bash) and uses cooldowns so karts separate cleanly without sticky re-triggers.
 * Returns `true` whenever overlap separation displaced the player kart (including soft separation during
 * bump cooldown, launch grace, or low speed) so callers always re-clamp the player inside track barriers.
 */
export function resolvePlayerRivalBump(
  state: KartCollisionActorState,
  rv: AiRivalInternal,
  minSep: number,
): boolean {
  const dx = state.x - rv.x;
  const dz = state.z - rv.z;
  const dSq = dx * dx + dz * dz;
  if (dSq >= minSep * minSep || Math.abs(state.airY - rv.airY) >= 0.7) {
    return false;
  }

  let d: number;
  let nx: number;
  let nz: number;
  if (dSq > 1e-5) {
    d = Math.sqrt(dSq);
    nx = dx / d;
    nz = dz / d;
  } else {
    // Exact center-to-center overlap: separate laterally away from rival's track side
    const fallbackSign = rv.laneOffset > 0 ? -1 : 1;
    d = 0;
    nx = -Math.cos(rv.yaw) * fallbackSign;
    nz = Math.sin(rv.yaw) * fallbackSign;
  }
  const overlap = minSep - d;
  state.x += nx * overlap * 0.72;
  state.z += nz * overlap * 0.72;

  // Push rival slightly in the opposite lateral direction so karts separate cleanly
  const lateralDot = -Math.cos(rv.yaw) * (-nx) + Math.sin(rv.yaw) * (-nz);
  const spinDir: -1 | 1 = lateralDot >= 0 ? 1 : -1;
  rv.laneOffset = Math.max(-6.6, Math.min(6.6, rv.laneOffset + lateralDot * overlap * 0.65));

  const movingFast = Math.max(Math.abs(state.speedKph), Math.abs(rv.speedKph)) >= 22;
  const canTrigger =
    state.status === "racing" &&
    state.launchGraceTimer <= 0 &&
    state.bumpCooldown <= 0 &&
    rv.bumpCooldown <= 0 &&
    movingFast;

  if (!canTrigger) {
    state.speedKph *= 0.94;
    return true;
  }

  state.bumpCooldown = 2.25;
  rv.bumpCooldown = 2.25;

  const playerInv = state.shieldTimer > 0 || (state.starTimer ?? 0) > 0;
  const rivalInv = rv.shieldTimer > 0 || rv.starTimer > 0;
  if ((playerInv || state.heavyBumper) && !rivalInv) {
    rv.speedKph *= 0.52;
    triggerRivalSpinOut(rv, 0.88, 2.0, -spinDir as -1 | 1);
    state.eventBanner = (state.starTimer ?? 0) > 0 ? "STAR SMASH!" : state.heavyBumper && !playerInv ? "HEAVY BASH!" : "SHIELD BASH!";
    state.eventBannerTimer = 0.95;
    state.collisionSeq += 1;
    state.lastCollisionKind = "kart";
    return true;
  }

  if (rivalInv && !playerInv) {
    state.speedKph *= 0.42;
    triggerPlayerCrashSpin(state, 0.65, 1.8, spinDir, "kart", "KART BUMP!");
    return true;
  }

  // Mutual kart collision: both karts spin out with dizzy stars & confusion swirl!
  state.x += nx * 0.42;
  state.z += nz * 0.42;
  state.speedKph *= 0.42;
  rv.speedKph *= 0.6;
  triggerPlayerCrashSpin(state, 0.65, 1.8, spinDir, "kart", "KART BUMP!");
  triggerRivalSpinOut(rv, 0.82, 1.95, -spinDir as -1 | 1);
  return true;
}

export interface KartTrackObstacleActor extends KartCollisionActorState {
  airVy: number;
  boostPeakKph: number;
  driftCharge: number;
  smoothedSteer: number;
  oilCooldown: number;
  rampCooldown: number;
  sweeperCooldown: number;
  airRingCooldown: number;
  pulseCooldown: number;
  crusherCooldown?: number;
  springPadCooldown?: number;
}

/** Applies resolved ramp, aerial ring, sweeper, pulse hazard, oil slick & cone hits to the player kart. */
export function applyPlayerTrackObstacleHits(
  state: KartTrackObstacleActor,
  track: KartTrackSpec,
  obs: KartTrackObstaclesOut,
  isSpinLocked: boolean,
): void {
  if (obs.hitAirRing && state.airRingCooldown <= 0) {
    state.airRingCooldown = 1.6;
    state.boostTimer = Math.max(state.boostTimer, 2.05);
    state.boostPeakKph = Math.max(state.boostPeakKph, 138);
    state.speedKph = Math.max(state.speedKph, 132);
    state.driftCharge = 1;
    state.eventBanner = "AERIAL RING BOOST!";
    state.eventBannerTimer = 1.2;
  }
  if (obs.hitRamp && state.rampCooldown <= 0) {
    state.airVy = 7.4;
    state.rampCooldown = 1.8;
    state.eventBanner = "BIG AIR!";
    state.eventBannerTimer = 0.85;
  }
  if (obs.sweeperShieldSmash && state.sweeperCooldown <= 0) {
    state.sweeperCooldown = 0.65;
    state.speedKph = Math.max(state.speedKph, 108);
    state.eventBanner = "SHIELD SMASH!";
    state.eventBannerTimer = 0.95;
  } else if (obs.hitSweeper) {
    state.x += obs.sweeperPushX ?? 0;
    state.z += obs.sweeperPushZ ?? 0;
    if (state.sweeperCooldown <= 0 && !isSpinLocked) {
      state.sweeperCooldown = 2.25;
      state.speedKph *= 0.44;
      const dir: -1 | 1 = (obs.sweeperVelDir ?? 1) >= 0 ? 1 : -1;
      triggerPlayerSpinOut(state, 0.76, 1.85, dir, "hazard", "SWEEPER HIT!");
    }
  }
  if (obs.pulseShieldBlocked && state.pulseCooldown <= 0) {
    state.pulseCooldown = 1.2;
    state.eventBanner = "SHIELD GUARD!";
    state.eventBannerTimer = 0.85;
  } else if (obs.hitPulse && state.pulseCooldown <= 0 && !isSpinLocked) {
    state.pulseCooldown = 2.25;
    state.speedKph *= 0.48;
    triggerPlayerSpinOut(state, 0.72, 1.75, state.smoothedSteer >= 0 ? 1 : -1, "hazard", track.pulseHazardBanner);
  }
  if (obs.crusherShieldBlocked && (state.crusherCooldown ?? 0) <= 0) {
    state.crusherCooldown = 1.2;
    state.eventBanner = (state.starTimer ?? 0) > 0 ? "STAR SMASH!" : "SHIELD GUARD!";
    state.eventBannerTimer = 0.85;
  } else if (obs.hitCrusher && (state.crusherCooldown ?? 0) <= 0 && !isSpinLocked && (state.invulnTimer ?? 0) <= 0) {
    state.crusherCooldown = 2.25;
    state.speedKph *= 0.36;
    triggerPlayerSpinOut(state, 0.84, 1.95, state.smoothedSteer >= 0 ? 1 : -1, "hazard", "CRUSHED!");
  }
  if (obs.hitSpringPad && (state.springPadCooldown ?? 0) <= 0 && (state.invulnTimer ?? 0) <= 0) {
    state.springPadCooldown = 1.8;
    state.airVy = Math.max(state.airVy, 8.2);
    state.speedKph *= 0.72;
    triggerPlayerSpinOut(state, 0.56, 1.35, obs.springBounceDir ?? 1, "hazard", "SPRING LAUNCH!");
  }
  if (obs.hitOil && state.oilCooldown <= 0 && (state.invulnTimer ?? 0) <= 0) {
    state.oilCooldown = 2.4;
    state.speedKph *= 0.52;
    triggerPlayerSpinOut(state, 0.78, 1.85, state.smoothedSteer >= 0 ? 1 : -1, "hazard", "OIL SLIP!");
  }
  if (obs.hitCone) {
    const pushScale = state.heavyBumper || (state.starTimer ?? 0) > 0 ? 0.25 : 1.0;
    state.x += obs.conePushX * pushScale;
    state.z += obs.conePushZ * pushScale;
    state.speedKph *= state.heavyBumper || (state.starTimer ?? 0) > 0 ? 0.97 : 0.88;
  }
}
