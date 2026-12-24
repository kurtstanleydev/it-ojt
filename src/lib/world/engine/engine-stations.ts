import {
  applyInteriorLighting,
  applySkyMood,
  teardownInterior,
} from "@/lib/world/engine/engine-lighting";
import {
  cancelWalkTargets,
  placeRipple,
  placeRipple3d,
  spawnDust,
  spawnDust3d,
  syncInteriorPathTrail,
  syncOutdoorPathTrail,
} from "@/lib/world/engine/engine-path-trail";
import {
  clearTableFoodProps,
  endShowcase,
  mountWorkoutHandProps,
} from "@/lib/world/engine/engine-props";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import {
  boardJeepney,
  dismountVehicle,
  mountMotorcycle,
} from "@/lib/world/engine/engine-vehicles";
import {
  CAMPFIRE_SEAT,
  CAMPFIRE_UNSEAT,
  getGroundElevation,
  OUTDOOR_WORLD_BOUNDS,
  STUDIO_LOUNGE_SEAT,
  STUDIO_LOUNGE_UNSEAT,
  toInteriorWorldBounds,
  WORLD_ZONES,
  type NearbyInteractable,
} from "@/lib/world/layout";
import { WorldPathfinder } from "@/lib/world/pathfinding";
import { computeShopSpawnOffset } from "@/lib/world/realtime-helpers";
import { broadcastCurrentMove } from "@/lib/world/engine/engine-remote-avatars";
import { triggerWorldHaptic } from "@/lib/world/game-feel";
import { playJumpBoing } from "@/lib/world/sfx";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import {
  loadShopInterior,
  type ShopInteriorStation,
} from "@/lib/world/three-shop-interiors";
import type { WorldShopZoneId } from "@/lib/world/types";

export function setSitting(
  ctx: EngineContext,
  deskUserId: string | null,
  spot: "lounge" | "campfire" | null,
) {
  ctx.selfAvatar.sittingAtDeskUserId = deskUserId;
  ctx.selfAvatar.sittingSpot = spot;
  ctx.state.onSittingChange(Boolean(deskUserId || spot));
  broadcastCurrentMove(ctx, true);
}

export function unseatInteriorPlayer(ctx: EngineContext) {
  const st = ctx.interiorPlayer.seatedStation;
  if (!st) return;
  if (st.unseatX !== undefined && st.unseatZ !== undefined) {
    ctx.interiorPlayer.x = st.unseatX;
    ctx.interiorPlayer.z = st.unseatZ;
  }
  ctx.interiorPlayer.seatedStation = null;
  clearTableFoodProps(ctx);
  ctx.state.onInteriorSeatChange?.(null);
  ctx.state.onSittingChange(false);
  broadcastCurrentMove(ctx, true);
}

export function unseatOutdoorPlayer(ctx: EngineContext) {
  if (ctx.selfAvatar.sittingAtDeskUserId) {
    const desk = ctx.state.desks.find(
      (d) => d.memberId === ctx.selfAvatar.sittingAtDeskUserId,
    );
    if (desk) {
      ctx.selfAvatar.x = desk.interactX;
      ctx.selfAvatar.y = desk.interactY;
    }
    setSitting(ctx, null, null);
    return;
  }
  if (ctx.selfAvatar.sittingSpot === "lounge") {
    ctx.selfAvatar.x = STUDIO_LOUNGE_UNSEAT.x;
    ctx.selfAvatar.y = STUDIO_LOUNGE_UNSEAT.y;
    setSitting(ctx, null, null);
    return;
  }
  if (ctx.selfAvatar.sittingSpot === "campfire") {
    ctx.selfAvatar.x = CAMPFIRE_UNSEAT.x;
    ctx.selfAvatar.y = CAMPFIRE_UNSEAT.y;
    setSitting(ctx, null, null);
  }
}

export function triggerJump(ctx: EngineContext) {
  if (ctx.selfAvatar.jumpY > 0.02) return;
  if (ctx.interiorPlayer.seatedStation) {
    unseatInteriorPlayer(ctx);
  }
  if (ctx.selfAvatar.sittingAtDeskUserId || ctx.selfAvatar.sittingSpot) {
    unseatOutdoorPlayer(ctx);
  }
  ctx.selfAvatar.jumpVy = 5.6;
  ctx.selfAvatar.jumpSeq += 1;
  if (ctx.activeInterior) {
    spawnDust3d(ctx, ctx.interiorPlayer.x, 0.06, ctx.interiorPlayer.z, 4);
  } else {
    spawnDust(ctx, ctx.selfAvatar.x, ctx.selfAvatar.y, 4);
  }
  playJumpBoing();
  triggerWorldHaptic("jump", ctx.reducedMotion);
  broadcastCurrentMove(ctx, true);
}

export function startOutdoorWalk(
  ctx: EngineContext,
  goalX: number,
  goalY: number,
  thenInteract?: NearbyInteractable,
) {
  if (ctx.selfAvatar.sittingAtDeskUserId || ctx.selfAvatar.sittingSpot) {
    unseatOutdoorPlayer(ctx);
  }
  const waypoints = ctx.outdoorPathfinder.findPath(
    ctx.selfAvatar.x,
    ctx.selfAvatar.y,
    goalX,
    goalY,
  );
  const finalPt = waypoints[waypoints.length - 1];
  if (!finalPt) {
    cancelWalkTargets(ctx);
    return;
  }
  ctx.walkStuckSec = 0;
  ctx.lastTrailSyncDist = 0;
  ctx.walkTarget = {
    waypoints,
    index: 0,
    goalX: finalPt.x,
    goalY: finalPt.y,
    repathed: false,
    thenInteract,
  };
  placeRipple(ctx, finalPt.x, finalPt.y);
  syncOutdoorPathTrail(ctx, ctx.selfAvatar.x, ctx.selfAvatar.y, waypoints, 0);
}

export function startInteriorWalk(
  ctx: EngineContext,
  goalX: number,
  goalZ: number,
  thenStation?: ShopInteriorStation,
) {
  if (!ctx.activeInterior || !ctx.interiorPathfinder) return;
  if (ctx.interiorPlayer.seatedStation) unseatInteriorPlayer(ctx);
  const waypoints = ctx.interiorPathfinder.findPath(
    ctx.interiorPlayer.x,
    ctx.interiorPlayer.z,
    goalX,
    goalZ,
  );
  const finalPt = waypoints[waypoints.length - 1];
  if (!finalPt) {
    cancelWalkTargets(ctx);
    return;
  }
  ctx.walkStuckSec = 0;
  ctx.lastTrailSyncDist = 0;
  ctx.interiorWalkTarget = {
    waypoints,
    index: 0,
    goalX: finalPt.x,
    goalZ: finalPt.y,
    repathed: false,
    thenStation,
  };
  placeRipple3d(ctx, finalPt.x, 0.03, finalPt.y);
  syncInteriorPathTrail(ctx, ctx.interiorPlayer.x, ctx.interiorPlayer.z, waypoints, 0);
}

export function actOnInteriorStation(
  ctx: EngineContext,
  station: ShopInteriorStation,
) {
  if (!ctx.activeInterior) return;
  if (station.kind === "exit") {
    if (!ctx.interiorExitTriggered) {
      ctx.interiorExitTriggered = true;
      ctx.state.onRequestExitShop?.();
    }
    return;
  }
  if (station.kind === "workout" && station.minigameId) {
    endShowcase(ctx);
    cancelWalkTargets(ctx);
    if (ctx.interiorPlayer.seatedStation) unseatInteriorPlayer(ctx);
    if (station.actionX !== undefined && station.actionZ !== undefined) {
      ctx.interiorPlayer.x = station.actionX;
      ctx.interiorPlayer.z = station.actionZ;
      ctx.interiorPlayer.yaw = station.actionYaw ?? 0;
    }
    ctx.activeWorkoutStation = station;
    ctx.activeWorkoutPose = {
      kind: station.minigameId,
      phase: 0,
      intensity: 0,
      side: 0,
      impactSeq: 0,
      trackProgress: 0,
    };
    ctx.lastWorkoutImpactSeq = 0;
    if (
      station.minigameId === "dumbbell-curl" ||
      station.minigameId === "incline-db-press"
    ) {
      mountWorkoutHandProps(ctx, "dumbbells");
    } else if (station.minigameId === "boxing-bag") {
      mountWorkoutHandProps(ctx, "gloves");
    }
    ctx.state.onStartGymMinigame?.(station.minigameId);
    broadcastCurrentMove(ctx, true);
    return;
  }
  if (station.kind === "experience" && station.experienceAction) {
    endShowcase(ctx);
    cancelWalkTargets(ctx);
    if (ctx.interiorPlayer.seatedStation) unseatInteriorPlayer(ctx);
    if (station.actionX !== undefined && station.actionZ !== undefined) {
      ctx.interiorPlayer.x = station.actionX;
      ctx.interiorPlayer.z = station.actionZ;
      ctx.interiorPlayer.yaw = station.actionYaw ?? 0;
    }
    if (station.experienceAction === "gym-boxing-ring") {
      ctx.activeWorkoutStation = station;
    }
    ctx.state.onStoreStationAction?.(station.experienceAction, station.label);
    broadcastCurrentMove(ctx, true);
    return;
  }
  if (
    station.kind === "seat" &&
    station.seatX !== undefined &&
    station.seatZ !== undefined
  ) {
    if (ctx.interiorPlayer.seatedStation?.id === station.id) {
      unseatInteriorPlayer(ctx);
    } else {
      ctx.interiorPlayer.x = station.seatX;
      ctx.interiorPlayer.z = station.seatZ;
      ctx.interiorPlayer.yaw = station.seatYaw ?? 0;
      ctx.interiorPlayer.seatedStation = station;
      ctx.state.onInteriorSeatChange?.(station.id);
      ctx.state.onSittingChange(true);
      broadcastCurrentMove(ctx, true);
    }
    return;
  }
  ctx.state.onInteract({
    kind: "zone",
    id: ctx.activeInterior.shopId,
    label: ctx.activeInterior.meta.title,
    hint: station.hint,
    dist: 0,
  });
}

export async function enterShop(ctx: EngineContext, shopId: WorldShopZoneId) {
  if (ctx.activeVehicle) dismountVehicle(ctx);
  const token = ++ctx.interiorLoadToken;
  endShowcase(ctx);
  cancelWalkTargets(ctx);
  ctx.arrivalEndMs = 0;
  if (ctx.selfAvatar.sittingAtDeskUserId || ctx.selfAvatar.sittingSpot) {
    setSitting(ctx, null, null);
  }
  if (!ctx.activeInterior) {
    ctx.savedOutdoorOrbit = {
      yaw: ctx.orbit.targetYaw,
      pitch: ctx.orbit.targetPitch,
      distance: ctx.orbit.targetDistance,
    };
  }
  const built = await loadShopInterior(ctx.three, shopId, ctx.avatarKit, ctx.maxAniso);
  if (ctx.isDestroyed || token !== ctx.interiorLoadToken) {
    built.dispose();
    return;
  }
  teardownInterior(ctx);
  ctx.outdoorRoot.visible = false;
  built.setQuality(ctx.activeQuality);
  ctx.scene.add(built.root);
  ctx.activeInterior = built;
  ctx.interiorPathfinder = new WorldPathfinder(
    built.hitboxGrid,
    toInteriorWorldBounds(built.bounds),
    0.35,
    0.36,
  );

  const spawnSpread = computeShopSpawnOffset(ctx.currentUser.id);
  ctx.interiorPlayer.x = Math.max(
    built.bounds.minX + 1.1,
    Math.min(built.bounds.maxX - 1.1, built.bounds.spawnX + spawnSpread),
  );
  ctx.interiorPlayer.z = built.bounds.spawnZ;
  ctx.interiorPlayer.yaw = Math.PI;
  ctx.interiorPlayer.seatedStation = null;
  cancelWalkTargets(ctx);
  ctx.interiorExitLockedUntilMs = performance.now() + 950;
  ctx.interiorExitTriggered = false;
  ctx.keeperChatText = built.meta.greeting;
  ctx.keeperChatExpiresAt = Date.now() + 2800;

  ctx.orbit.yaw = 0;
  ctx.orbit.targetYaw = 0;
  ctx.orbit.pitch = 0.56;
  ctx.orbit.targetPitch = 0.56;
  const shopDist = ctx.isCompactDevice
    ? built.cameraConfig.compactDist
    : built.cameraConfig.defaultDist;
  ctx.orbit.distance = shopDist;
  ctx.orbit.targetDistance = shopDist;
  ctx.orbit.lookAt.set(0, 1.0, built.cameraConfig.orbitLookZ);
  ctx.fpCam.yaw = Math.PI;
  ctx.fpCam.targetYaw = Math.PI;
  ctx.fpCam.pitch = -0.02;
  ctx.fpCam.targetPitch = -0.02;

  applyInteriorLighting(ctx, built);
  if (typeof ctx.renderer.compileAsync === "function") {
    await Promise.race([
      ctx.renderer.compileAsync(ctx.scene, ctx.camera).catch(() => {}),
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, 220);
      }),
    ]);
  }
  ctx.lastNearbyKey = "";
  ctx.state.onShopInteriorChange?.(built.meta);
  broadcastCurrentMove(ctx, true);
  ctx.state.onRequestPeerSync?.();
}

export function exitShop(ctx: EngineContext) {
  ctx.interiorLoadToken += 1;
  if (!ctx.activeInterior) return;
  const prevShopId = ctx.activeInterior.shopId;
  endShowcase(ctx);
  teardownInterior(ctx);
  ctx.state.onSittingChange(false);
  ctx.outdoorRoot.visible = true;
  ctx.interiorExitTriggered = false;

  const zone = WORLD_ZONES.find((z) => z.id === prevShopId);
  if (zone) {
    ctx.selfAvatar.x = zone.interactPoint.x;
    ctx.selfAvatar.y = Math.min(
      OUTDOOR_WORLD_BOUNDS.maxY - 6,
      zone.interactPoint.y + 8,
    );
    ctx.selfAvatar.yaw = 0;
    ctx.selfAvatar.facing = "down";
  }
  if (ctx.savedOutdoorOrbit) {
    ctx.orbit.yaw = ctx.savedOutdoorOrbit.yaw;
    ctx.orbit.targetYaw = ctx.savedOutdoorOrbit.yaw;
    ctx.orbit.pitch = ctx.savedOutdoorOrbit.pitch;
    ctx.orbit.targetPitch = ctx.savedOutdoorOrbit.pitch;
    ctx.orbit.distance = ctx.savedOutdoorOrbit.distance;
    ctx.orbit.targetDistance = ctx.savedOutdoorOrbit.distance;
    ctx.savedOutdoorOrbit = null;
  }
  ctx.orbit.lookAt.set(
    to3dX(ctx.selfAvatar.x),
    getGroundElevation(ctx.selfAvatar.x, ctx.selfAvatar.y) + 1.05,
    to3dZ(ctx.selfAvatar.y),
  );
  ctx.fpCam.yaw = 0;
  ctx.fpCam.targetYaw = 0;
  applySkyMood(ctx, ctx.state.skyMood);
  ctx.lastNearbyKey = "";
  ctx.state.onShopInteriorChange?.(null);
  broadcastCurrentMove(ctx, true);
  ctx.state.onRequestPeerSync?.();
}

export function toggleSitAtMyDesk(ctx: EngineContext) {
  if (ctx.activeVehicle) dismountVehicle(ctx);
  if (ctx.activeInterior) {
    if (ctx.interiorPlayer.seatedStation) {
      unseatInteriorPlayer(ctx);
      return;
    }
    exitShop(ctx);
  }
  if (ctx.selfAvatar.sittingAtDeskUserId || ctx.selfAvatar.sittingSpot) {
    unseatOutdoorPlayer(ctx);
    return;
  }
  const myDesk = ctx.state.desks.find((d) => d.memberId === ctx.currentUser.id);
  if (!myDesk) return;
  cancelWalkTargets(ctx);
  ctx.selfAvatar.x = myDesk.seatX;
  ctx.selfAvatar.y = myDesk.seatY;
  ctx.selfAvatar.yaw = Math.PI;
  ctx.selfAvatar.facing = "up";
  setSitting(ctx, ctx.currentUser.id, null);
}

export function sitOnLounge(ctx: EngineContext) {
  if (ctx.activeVehicle) dismountVehicle(ctx);
  if (ctx.activeInterior) exitShop(ctx);
  cancelWalkTargets(ctx);
  if (ctx.selfAvatar.sittingSpot === "lounge") {
    unseatOutdoorPlayer(ctx);
    return;
  }
  ctx.selfAvatar.x = STUDIO_LOUNGE_SEAT.x;
  ctx.selfAvatar.y = STUDIO_LOUNGE_SEAT.y;
  ctx.selfAvatar.yaw = 0;
  ctx.selfAvatar.facing = "down";
  setSitting(ctx, null, "lounge");
}

export function sitAtCampfire(ctx: EngineContext) {
  if (ctx.activeVehicle) dismountVehicle(ctx);
  if (ctx.activeInterior) exitShop(ctx);
  cancelWalkTargets(ctx);
  if (ctx.selfAvatar.sittingSpot === "campfire") {
    unseatOutdoorPlayer(ctx);
    return;
  }
  ctx.selfAvatar.x = CAMPFIRE_SEAT.x;
  ctx.selfAvatar.y = CAMPFIRE_SEAT.y;
  ctx.selfAvatar.yaw = 0;
  ctx.selfAvatar.facing = "down";
  setSitting(ctx, null, "campfire");
}

export function triggerNearbyInteract(ctx: EngineContext) {
  const nearby = ctx.currentNearby;
  if (ctx.activeInterior && nearby) {
    const st = ctx.activeInterior.stations.find((s) => s.id === nearby.id);
    if (st) actOnInteriorStation(ctx, st);
    return;
  }
  if (!nearby) return;
  if (nearby.kind === "npc") {
    ctx.townNpcs.talkToNpc(
      nearby.id,
      ctx.selfAvatar.x,
      ctx.selfAvatar.y,
      ctx.currentSky.phase,
    );
    ctx.state.onInteract(nearby);
    return;
  }
  if (nearby.kind === "bike") {
    mountMotorcycle(ctx, nearby.id);
    return;
  }
  if (nearby.kind === "jeepney") {
    boardJeepney(ctx, "cruise");
    return;
  }
  if (nearby.kind === "zone" && nearby.id === "lounge") {
    sitOnLounge(ctx);
    return;
  }
  ctx.state.onInteract(nearby);
}
