import { cancelWalkTargets } from "@/lib/world/engine/engine-path-trail";
import { unseatOutdoorPlayer } from "@/lib/world/engine/engine-stations";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { BASKETBALL_COURT_POS, BASKETBALL_HOOP_POS } from "@/lib/world/layout";
import { from3dX, from3dZ, to3dX, to3dZ } from "@/lib/world/three-room";

/**
 * Syncs the player avatar smoothly with fluid 2D NBA × Kuroko movement, drives
 * airborne Meteor Jam dunks directly into the rim, and emits crisp court shockwaves.
 */
export function stepBasketballCourtAvatar(ctx: EngineContext): void {
  const bPose = ctx.activeBasketballPose;
  if (!bPose) return;

  const { selfAvatar } = ctx;
  cancelWalkTargets(ctx);
  if (selfAvatar.sittingAtDeskUserId || selfAvatar.sittingSpot) {
    unseatOutdoorPlayer(ctx);
  }

  const courtX3d = to3dX(BASKETBALL_COURT_POS.x);
  const courtZ3d = to3dZ(BASKETBALL_COURT_POS.y);
  const hoopZ3d = to3dZ(BASKETBALL_HOOP_POS.y) + 0.9;
  let targetX3d = courtX3d + bPose.playerDx;
  let targetZ3d = courtZ3d + bPose.playerDz;

  if (bPose.phase === "dunk") {
    const rush = Math.sin(Math.min(1, bPose.releaseProgress) * Math.PI);
    targetX3d += (courtX3d - targetX3d) * rush * 0.92;
    targetZ3d += (hoopZ3d + 0.32 - targetZ3d) * rush * 0.92;
  }

  selfAvatar.x = from3dX(targetX3d);
  selfAvatar.y = from3dZ(targetZ3d);
  selfAvatar.isMoving = bPose.speedRatio > 0.08;
  selfAvatar.isSprinting = bPose.isSprinting;
  selfAvatar.yaw =
    bPose.phase === "dunk" || bPose.phase === "charge" || bPose.phase === "release"
      ? Math.atan2(courtX3d - targetX3d, hoopZ3d - targetZ3d)
      : bPose.facingYaw;

  if (bPose.ankleBreakSeq !== ctx.lastBasketballAnkleSeq) {
    ctx.lastBasketballAnkleSeq = bPose.ankleBreakSeq;
    if (!ctx.reducedMotion) {
      ctx.vfx.spawnLandingRing(courtX3d + bPose.botDx, 0.045, courtZ3d + bPose.botDz, "#FACC15");
      ctx.basketballCameraShake = Math.max(ctx.basketballCameraShake, 0.22);
    }
  }
  if (bPose.zoneEnterSeq !== ctx.lastBasketballZoneSeq) {
    ctx.lastBasketballZoneSeq = bPose.zoneEnterSeq;
    if (!ctx.reducedMotion) {
      ctx.vfx.spawnLandingRing(targetX3d, 0.045, targetZ3d, bPose.accentHex);
      ctx.basketballCameraShake = Math.max(ctx.basketballCameraShake, 0.28);
    }
  }
  if (bPose.dunkImpactSeq !== ctx.lastBasketballDunkSeq) {
    ctx.lastBasketballDunkSeq = bPose.dunkImpactSeq;
    if (!ctx.reducedMotion) {
      ctx.vfx.spawnLandingRing(courtX3d, 0.045, hoopZ3d, bPose.accentHex);
      ctx.basketballCameraShake = Math.max(ctx.basketballCameraShake, 0.34);
    }
  }
  if (bPose.blockSeq !== ctx.lastBasketballBlockSeq) {
    ctx.lastBasketballBlockSeq = bPose.blockSeq;
    if (!ctx.reducedMotion) {
      ctx.vfx.spawnLandingRing(targetX3d, 0.045, targetZ3d, "#F8FAFC");
      ctx.basketballCameraShake = Math.max(ctx.basketballCameraShake, 0.28);
    }
  }
  if (bPose.stealSeq !== ctx.lastBasketballStealSeq) {
    ctx.lastBasketballStealSeq = bPose.stealSeq;
    if (!ctx.reducedMotion) {
      ctx.vfx.spawnLandingRing(targetX3d, 0.045, targetZ3d, "#22C55E");
      ctx.basketballCameraShake = Math.max(ctx.basketballCameraShake, 0.16);
    }
  }
  if (ctx.lastNearbyKey !== "") {
    ctx.lastNearbyKey = "";
    ctx.currentNearby = null;
    ctx.state.onNearbyChange(null);
  }
}
