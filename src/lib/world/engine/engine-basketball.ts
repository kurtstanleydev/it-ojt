import type { FullCourtLiveFrame } from "@/lib/world/basketball/fullcourt-types";
import { COURT_RIM_DZ } from "@/lib/world/basketball/kuroko-styles";
import type { BasketballLivePose, BasketballShotLaunch } from "@/lib/world/basketball/kuroko-types";
import { applyRenderQuality, applySkyMood, updateDynamicSunShadow } from "@/lib/world/engine/engine-lighting";
import { cancelWalkTargets } from "@/lib/world/engine/engine-path-trail";
import { broadcastCurrentMove } from "@/lib/world/engine/engine-remote-avatars";
import { unseatOutdoorPlayer } from "@/lib/world/engine/engine-stations";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { dismountVehicle } from "@/lib/world/engine/engine-vehicles";
import { BASKETBALL_COURT_POS } from "@/lib/world/layout";
import { buildFullScaleBasketballArena } from "@/lib/world/outdoors/basketball-arena";
import { setWorldSoundtrackDuck } from "@/lib/world/sfx";
import { from3dX, from3dZ } from "@/lib/world/three-room";

export function ensureBasketballArena(ctx: EngineContext): void {
  if (ctx.activeBasketballArena || ctx.activeInterior || ctx.isDestroyed) return;
  if (ctx.activeVehicle) dismountVehicle(ctx);
  if (ctx.selfAvatar.sittingAtDeskUserId || ctx.selfAvatar.sittingSpot) unseatOutdoorPlayer(ctx);
  cancelWalkTargets(ctx);
  ctx.currentNearby = null;
  if (ctx.lastNearbyKey !== "") {
    ctx.lastNearbyKey = "";
    ctx.state.onNearbyChange(null);
  }
  if (!ctx.savedOutdoorOrbit) {
    ctx.savedOutdoorOrbit = {
      yaw: ctx.orbit.yaw,
      pitch: ctx.orbit.pitch,
      distance: ctx.orbit.distance,
    };
  }
  ctx.outdoorRoot.visible = false;
  for (const entry of ctx.remoteBikeMeshes.values()) entry.built.group.visible = false;
  const arena = buildFullScaleBasketballArena(ctx.three, ctx.activeQuality, ctx.maxAniso);
  ctx.scene.add(arena.root);
  ctx.activeBasketballArena = arena;
  ctx.sceneBgColor.set("#161E31");
  ctx.scene.background = ctx.sceneBgColor;
  ctx.sceneFog.color.set("#161E31");
  ctx.sceneFog.near = 48;
  ctx.sceneFog.far = 125;
  ctx.lastShadowAnchorX = 9999;
  ctx.lastShadowBakeMs = 0;
  updateDynamicSunShadow(ctx, 0, 0, performance.now());
  setWorldSoundtrackDuck(true);
}

export function teardownBasketballArena(ctx: EngineContext): void {
  ctx.activeBasketballPose = null;
  ctx.activeFullCourtFrame = null;
  ctx.basketballCameraShake = 0;
  ctx.outdoors.syncBasketballMode(null);
  ctx.outdoors.syncFullCourtFrame(null);

  if (ctx.activeBasketballArena) {
    ctx.scene.remove(ctx.activeBasketballArena.root);
    ctx.activeBasketballArena.dispose();
    ctx.activeBasketballArena = null;
    ctx.outdoorRoot.visible = true;
    for (const entry of ctx.remoteBikeMeshes.values()) entry.built.group.visible = true;
    ctx.selfAvatar.x = BASKETBALL_COURT_POS.x;
    ctx.selfAvatar.y = BASKETBALL_COURT_POS.y;
    ctx.selfAvatar.yaw = 0;
    ctx.selfAvatar.isMoving = false;
    if (ctx.savedOutdoorOrbit) {
      ctx.orbit.yaw = ctx.savedOutdoorOrbit.yaw;
      ctx.orbit.targetYaw = ctx.savedOutdoorOrbit.yaw;
      ctx.orbit.pitch = ctx.savedOutdoorOrbit.pitch;
      ctx.orbit.targetPitch = ctx.savedOutdoorOrbit.pitch;
      ctx.orbit.distance = ctx.savedOutdoorOrbit.distance;
      ctx.orbit.targetDistance = ctx.savedOutdoorOrbit.distance;
      ctx.savedOutdoorOrbit = null;
    }
    if (!ctx.isDestroyed) {
      applyRenderQuality(ctx, ctx.activeQuality);
      applySkyMood(ctx, ctx.state.skyMood, true);
    }
    setWorldSoundtrackDuck(false);
  }
  broadcastCurrentMove(ctx, true);
}

export function handleSetBasketballPose(ctx: EngineContext, pose: BasketballLivePose | null): void {
  if (pose?.active) {
    ensureBasketballArena(ctx);
    ctx.activeBasketballPose = pose;
    ctx.activeBasketballArena?.syncBasketballMode(pose);
  } else {
    ctx.activeBasketballPose = null;
    ctx.activeBasketballArena?.syncBasketballMode(null);
    ctx.outdoors.syncBasketballMode(null);
  }
}

export function handleSetFullCourtFrame(ctx: EngineContext, frame: FullCourtLiveFrame | null): void {
  if (frame?.active) {
    ensureBasketballArena(ctx);
    ctx.activeFullCourtFrame = frame;
    ctx.activeBasketballArena?.syncFullCourtFrame(frame);
    if (frame.cameraShakeSeq > ctx.lastFullCourtShakeSeq) {
      ctx.lastFullCourtShakeSeq = frame.cameraShakeSeq;
      ctx.basketballCameraShake = Math.max(ctx.basketballCameraShake, frame.cameraShakePower);
    }
  } else {
    ctx.activeFullCourtFrame = null;
    ctx.activeBasketballArena?.syncFullCourtFrame(null);
    ctx.outdoors.syncFullCourtFrame(null);
  }
}

export function handleLaunchKurokoShot(ctx: EngineContext, shot: BasketballShotLaunch): void {
  if (ctx.activeInterior) return;
  if (ctx.activeBasketballArena) {
    ctx.activeBasketballArena.launchKurokoShot(shot);
    if (!ctx.reducedMotion && shot.made && (shot.shotKind === "meteor-jam" || shot.inZone || shot.perfect)) {
      ctx.vfx.spawnLandingRing(0, 0.045, COURT_RIM_DZ, shot.accentHex);
    }
    return;
  }
  ctx.outdoors.launchKurokoShot(shot);
}

/**
 * Syncs the player avatar smoothly with fluid 2D NBA × Kuroko movement inside the
 * dedicated Pro Basketball Arena (centered at world origin 0, 0, 0).
 */
export function stepBasketballCourtAvatar(ctx: EngineContext): void {
  const bPose = ctx.activeBasketballPose;
  if (!bPose) return;

  const { selfAvatar } = ctx;
  cancelWalkTargets(ctx);
  if (selfAvatar.sittingAtDeskUserId || selfAvatar.sittingSpot) {
    unseatOutdoorPlayer(ctx);
  }

  let targetX3d = bPose.playerDx;
  let targetZ3d = bPose.playerDz;
  const hoopZ3d = COURT_RIM_DZ;

  if (bPose.phase === "dunk") {
    const rush = Math.sin(Math.min(1, bPose.releaseProgress) * Math.PI);
    targetX3d += (0 - targetX3d) * rush * 0.92;
    targetZ3d += (hoopZ3d + 0.45 - targetZ3d) * rush * 0.92;
  }

  selfAvatar.x = from3dX(targetX3d);
  selfAvatar.y = from3dZ(targetZ3d);
  selfAvatar.isMoving = bPose.speedRatio > 0.08;
  selfAvatar.isSprinting = bPose.isSprinting;
  selfAvatar.yaw =
    bPose.phase === "dunk" || bPose.phase === "charge" || bPose.phase === "release"
      ? Math.atan2(-targetX3d, hoopZ3d - targetZ3d)
      : bPose.facingYaw;

  if (bPose.ankleBreakSeq !== ctx.lastBasketballAnkleSeq) {
    ctx.lastBasketballAnkleSeq = bPose.ankleBreakSeq;
    if (!ctx.reducedMotion) {
      ctx.vfx.spawnLandingRing(bPose.botDx, 0.045, bPose.botDz, "#FACC15");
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
      ctx.vfx.spawnLandingRing(0, 0.045, hoopZ3d, bPose.accentHex);
      ctx.basketballCameraShake = Math.max(ctx.basketballCameraShake, 0.36);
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
