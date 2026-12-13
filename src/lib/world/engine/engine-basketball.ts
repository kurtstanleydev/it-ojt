import { cancelWalkTargets } from "@/lib/world/engine/engine-path-trail";
import { unseatOutdoorPlayer } from "@/lib/world/engine/engine-stations";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { BASKETBALL_COURT_POS, BASKETBALL_HOOP_POS } from "@/lib/world/layout";
import { from3dX, from3dZ, to3dX, to3dZ } from "@/lib/world/three-room";

/**
 * Locks the player avatar onto the active Kuroko Half-Court spot, drives Meteor Jam
 * forward to the rim, and triggers zero-allocation Ankle Breaker / Zone VFX bursts.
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
    targetZ3d += (hoopZ3d + 0.35 - targetZ3d) * rush * 0.92;
  }

  selfAvatar.x = from3dX(targetX3d);
  selfAvatar.y = from3dZ(targetZ3d);
  selfAvatar.isMoving = false;
  selfAvatar.yaw = Math.atan2(courtX3d - targetX3d, hoopZ3d - targetZ3d);

  if (bPose.ankleBreakSeq !== ctx.lastBasketballAnkleSeq) {
    ctx.lastBasketballAnkleSeq = bPose.ankleBreakSeq;
    if (!ctx.reducedMotion) {
      const dx3 = courtX3d + bPose.defenderDx;
      const dz3 = courtZ3d + bPose.defenderDz;
      ctx.vfx.spawnLandingRing(dx3, 0.04, dz3, "#FACC15");
      ctx.vfx.spawnEmoteBurst(dx3, 0.04, dz3, "help");
    }
  }
  if (bPose.zoneEnterSeq !== ctx.lastBasketballZoneSeq) {
    ctx.lastBasketballZoneSeq = bPose.zoneEnterSeq;
    if (!ctx.reducedMotion) {
      ctx.vfx.spawnLandingRing(targetX3d, 0.04, targetZ3d, bPose.accentHex);
      ctx.vfx.spawnEmoteBurst(targetX3d, 0.04, targetZ3d, "focus");
    }
  }
  if (ctx.lastNearbyKey !== "") {
    ctx.lastNearbyKey = "";
    ctx.currentNearby = null;
    ctx.state.onNearbyChange(null);
  }
}
