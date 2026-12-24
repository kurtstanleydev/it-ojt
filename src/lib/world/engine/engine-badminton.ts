import { applyRenderQuality, applySkyMood, updateDynamicSunShadow } from "@/lib/world/engine/engine-lighting";
import { cancelWalkTargets } from "@/lib/world/engine/engine-path-trail";
import { broadcastCurrentMove } from "@/lib/world/engine/engine-remote-avatars";
import { unseatOutdoorPlayer } from "@/lib/world/engine/engine-stations";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { dismountVehicle } from "@/lib/world/engine/engine-vehicles";
import type { RacquetLiveFrame } from "@/lib/world/games/racquet-types";
import { buildFullScaleBadmintonArena } from "@/lib/world/outdoors/badminton-arena";
import { BADMINTON_COURT_POS } from "@/lib/world/outdoors/sports-courts";
import { setWorldSoundtrackDuck } from "@/lib/world/sfx";

export function ensureBadmintonArena(ctx: EngineContext): void {
  if (ctx.activeBadmintonArena || ctx.activeInterior || ctx.isDestroyed) return;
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
  const arena = buildFullScaleBadmintonArena(ctx.three, ctx.activeQuality, ctx.maxAniso);
  ctx.scene.add(arena.root);
  ctx.activeBadmintonArena = arena;
  ctx.sceneBgColor.set("#0B1324");
  ctx.scene.background = ctx.sceneBgColor;
  ctx.sceneFog.color.set("#0B1324");
  ctx.sceneFog.near = 42;
  ctx.sceneFog.far = 115;
  ctx.lastShadowAnchorX = 9999;
  ctx.lastShadowBakeMs = 0;
  updateDynamicSunShadow(ctx, 0, 0, performance.now());
  setWorldSoundtrackDuck(true);
}

export function teardownBadmintonArena(ctx: EngineContext): void {
  if (!ctx.activeBadmintonArena) return;
  ctx.scene.remove(ctx.activeBadmintonArena.root);
  ctx.activeBadmintonArena.dispose();
  ctx.activeBadmintonArena = null;
  ctx.outdoorRoot.visible = true;
  for (const entry of ctx.remoteBikeMeshes.values()) entry.built.group.visible = true;
  ctx.selfAvatar.x = BADMINTON_COURT_POS.x;
  ctx.selfAvatar.y = BADMINTON_COURT_POS.y;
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
  broadcastCurrentMove(ctx, true);
}

export function handleSetRacquetFrame(ctx: EngineContext, frame: RacquetLiveFrame | null): void {
  ctx.activeRacquetFrame = frame;
  if (frame?.active && frame.sport === "badminton") {
    ensureBadmintonArena(ctx);
    ctx.outdoors.syncRacquetFrame(null);
    ctx.activeBadmintonArena?.syncFrame(frame, ctx.activeQuality);
    return;
  }
  if (ctx.activeBadmintonArena) {
    teardownBadmintonArena(ctx);
  }
  ctx.outdoors.syncRacquetFrame(frame);
}
