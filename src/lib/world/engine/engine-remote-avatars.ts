import { isMaleAvatarStyle } from "@/lib/world/avatar/avatar-pickleball-glam";
import { spawnDust, spawnDust3d } from "@/lib/world/engine/engine-path-trail";
import {
  clearRemoteBikeMesh,
  getOrCreateRemoteBikeMesh,
  getOrCreateRig,
} from "@/lib/world/engine/engine-props";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { getGroundElevation } from "@/lib/world/layout";
import { MOTORCYCLE_MODEL_SPECS } from "@/lib/world/outdoors/street-motorcycles";
import { isInsidePickleballCourt } from "@/lib/world/outdoors/sports-courts";
import type { WorldMovePayload } from "@/lib/world/realtime-helpers";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import type { WorldAvatarState, WorldVehicleRideKind } from "@/lib/world/types";
import { MOTO_DRIVETRAIN_SPECS } from "@/lib/world/vehicles/motorcycle-physics";

const REMOTE_LABEL_MAX_DIST_SQ = 46 * 46;
const REMOTE_VFX_MAX_DIST_SQ = 28 * 28;
const DEAD_RECKON_MAX_AGE_MS = 180;

export function buildCurrentMovePayload(
  ctx: EngineContext,
  immediate = false,
  vx = 0,
  vy = 0,
): Omit<WorldMovePayload, "userId"> {
  const activeVehicle = !ctx.activeInterior ? ctx.activeVehicle : null;
  let vehicleKind: WorldVehicleRideKind | null = null;
  let vehicleModel: WorldMovePayload["vehicleModel"] = null;
  let vehicleLean = 0;
  let vehicleSpeedNorm = 0;

  if (activeVehicle) {
    if (activeVehicle.kind === "jeepney") {
      vehicleKind = "jeepney-passenger";
      vehicleSpeedNorm = ctx.outdoors.getJeepneyState().moving ? 0.7 : 0;
    } else {
      vehicleKind =
        MOTORCYCLE_MODEL_SPECS[activeVehicle.model].stance === "sport"
          ? "motorcycle-sport"
          : "motorcycle-scooter";
      vehicleModel = activeVehicle.model;
      vehicleLean = activeVehicle.drivetrain.leanAngle;
      vehicleSpeedNorm = Math.min(
        1,
        Math.abs(activeVehicle.drivetrain.speedKph) /
          MOTO_DRIVETRAIN_SPECS[activeVehicle.model].maxKph,
      );
    }
  }

  return {
    x: ctx.selfAvatar.x,
    y: ctx.selfAvatar.y,
    facing: ctx.selfAvatar.facing,
    yaw: ctx.activeInterior ? ctx.interiorPlayer.yaw : ctx.selfAvatar.yaw,
    vx,
    vy,
    jumpSeq: ctx.selfAvatar.jumpSeq,
    jumpVy: ctx.selfAvatar.jumpVy,
    isSprinting: ctx.selfAvatar.isSprinting,
    sittingAtDeskUserId: ctx.activeInterior ? null : ctx.selfAvatar.sittingAtDeskUserId,
    sittingSpot: ctx.activeInterior ? null : ctx.selfAvatar.sittingSpot,
    activeShopId: ctx.activeInterior?.shopId ?? null,
    interiorX: ctx.activeInterior ? ctx.interiorPlayer.x : undefined,
    interiorZ: ctx.activeInterior ? ctx.interiorPlayer.z : undefined,
    interiorSeated: ctx.activeInterior ? Boolean(ctx.interiorPlayer.seatedStation) : false,
    activeActivity: ctx.activeBoxingPose?.active
      ? "boxing"
      : ctx.activeWorkoutStation
        ? "workout"
        : ctx.activeBasketballPose?.active || ctx.activeFullCourtFrame?.active
          ? "basketball"
          : (ctx.state.selfActivity ?? null),
    vehicleKind,
    vehicleModel,
    vehicleLean,
    vehicleSpeedNorm,
    immediate,
  };
}

export function broadcastCurrentMove(
  ctx: EngineContext,
  immediate = false,
  vx = 0,
  vy = 0,
): void {
  ctx.state.onBroadcastMove(buildCurrentMovePayload(ctx, immediate, vx, vy));
}

function stepRemoteJumpPhysics(
  ctx: EngineContext,
  remote: WorldAvatarState,
  dt: number,
  worldX: number,
  worldY: number,
  worldZ: number,
  nearPlayer: boolean,
): void {
  if (remote.landingSquash > 0) {
    remote.landingSquash = Math.max(0, remote.landingSquash - dt * 6.5);
  }
  if (remote.jumpY > 0 || remote.jumpVy !== 0) {
    remote.jumpY += remote.jumpVy * dt;
    remote.jumpVy -= 18 * dt;
    if (remote.jumpY <= 0) {
      remote.jumpY = 0;
      remote.jumpVy = 0;
      remote.landingSquash = 1;
      if (nearPlayer && !ctx.reducedMotion) {
        if (ctx.activeInterior) {
          spawnDust3d(ctx, worldX, 0.06, worldZ, 3);
        } else {
          spawnDust(ctx, remote.x, remote.y, 3);
        }
        ctx.vfx.spawnLandingRing(worldX, worldY, worldZ);
      }
    }
  }
}

function smoothYaw(current: number, target: number, dt: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, dt * 14);
}

/**
 * Steps and renders all remote players in the active realm (same shop interior or outdoors)
 * with smooth dead-reckoning interpolation, real 60fps jump physics, sprint cadence,
 * synced motorcycles, and distance-culled nametags/VFX for high concurrent headcounts.
 */
export function stepRemoteAvatars(
  ctx: EngineContext,
  dt: number,
  nowMs: number,
  nowSec: number,
  wallNowMs: number,
  playerWorldX: number,
  playerWorldZ: number,
): void {
  const activeShopId = ctx.activeInterior?.shopId ?? null;
  const activeRemoteBikeIds = ctx.activeRemoteBikeIdsScratch;
  activeRemoteBikeIds.clear();
  const boxingBlueId = ctx.activeBoxingPose?.active ? ctx.activeBoxingPose.blue.id : null;
  const boxingRedId = ctx.activeBoxingPose?.active ? ctx.activeBoxingPose.red.id : null;
  const fullCourtPlayers = !activeShopId && ctx.activeFullCourtFrame?.active ? ctx.activeFullCourtFrame.players : null;
  const shopPositions: Array<{ x: number; z: number }> = activeShopId
    ? [{ x: playerWorldX, z: playerWorldZ }]
    : [];

  for (const remote of ctx.remoteAvatarsRef.current.values()) {
    const sameRealm = (remote.activeShopId ?? null) === activeShopId;
    const inActiveBoxing =
      activeShopId === "gym" &&
      (remote.userId === boxingBlueId || remote.userId === boxingRedId);
    const inActiveHoops = Boolean(
      fullCourtPlayers && fullCourtPlayers.some((fp) => fp.id === remote.userId),
    );
    if (!sameRealm || inActiveBoxing || inActiveHoops) {
      const existingRig = ctx.avatarRigs.get(remote.userId);
      if (existingRig) existingRig.root.visible = false;
      continue;
    }

    ctx.activeRigIdsScratch.add(remote.userId);
    const rig = getOrCreateRig(ctx, remote.userId, remote.style);
    rig.root.visible = true;

    const netAgeMs = remote.lastNetMs > 0 ? Math.max(0, nowMs - remote.lastNetMs) : 999;
    const predictSec =
      netAgeMs < DEAD_RECKON_MAX_AGE_MS ? Math.min(0.12, netAgeMs / 1000) : 0;

    let wx3d: number;
    let wy3d: number;
    let wz3d: number;

    if (activeShopId) {
      const predX = remote.targetInteriorX + remote.vx * predictSec;
      const predZ = remote.targetInteriorZ + remote.vy * predictSec;
      const dx = predX - remote.interiorX;
      const dz = predZ - remote.interiorZ;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.025) {
        const factor = Math.min(1, dt * 13);
        remote.interiorX += dx * factor;
        remote.interiorZ += dz * factor;
        remote.isMoving = dist > 0.08 && !remote.interiorSeated;
        if (remote.isMoving) {
          remote.walkPhase += dt * (remote.isSprinting ? 17 : 12.5);
        }
      } else {
        remote.isMoving = false;
      }
      remote.yaw = smoothYaw(remote.yaw, remote.targetYaw, dt);
      wx3d = remote.interiorX;
      wy3d = 0;
      wz3d = remote.interiorZ;
      // Soft visual separation inside shops so standing teammates never overlap into one mesh
      if (!remote.interiorSeated) {
        for (let i = 0; i < shopPositions.length; i += 1) {
          const other = shopPositions[i]!;
          const sx = wx3d - other.x;
          const sz = wz3d - other.z;
          const sd = Math.hypot(sx, sz);
          if (sd < 0.68) {
            const push = 0.68 - sd;
            if (sd > 0.001) {
              wx3d += (sx / sd) * push;
              wz3d += (sz / sd) * push;
            } else {
              wx3d += 0.68;
            }
          }
        }
      }
      shopPositions.push({ x: wx3d, z: wz3d });
    } else {
      const predX = remote.targetX + remote.vx * predictSec;
      const predY = remote.targetY + remote.vy * predictSec;
      const dx = predX - remote.x;
      const dy = predY - remote.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.7) {
        const factor = Math.min(1, dt * 13);
        remote.x += dx * factor;
        remote.y += dy * factor;
        remote.isMoving = dist > 2.2 && !remote.vehicleKind && !remote.sittingAtDeskUserId;
        if (remote.isMoving) {
          remote.walkPhase += dt * (remote.isSprinting ? 17 : 12.5);
        }
      } else {
        remote.isMoving = false;
      }
      remote.yaw = remote.sittingAtDeskUserId
        ? Math.PI
        : smoothYaw(remote.yaw, remote.targetYaw, dt);
      wx3d = to3dX(remote.x);
      wy3d = getGroundElevation(remote.x, remote.y);
      wz3d = to3dZ(remote.y);
    }

    const dCamSq =
      (wx3d - playerWorldX) * (wx3d - playerWorldX) +
      (wz3d - playerWorldZ) * (wz3d - playerWorldZ);
    const nearVfx = dCamSq <= REMOTE_VFX_MAX_DIST_SQ;

    stepRemoteJumpPhysics(ctx, remote, dt, wx3d, wy3d, wz3d, nearVfx);

    const remoteEmote =
      remote.emote && wallNowMs < remote.emoteExpiresAt ? remote.emote : null;

    const vehicleSeatYOffset = remote.vehicleKind === "jeepney-passenger" ? 0.56 : 0;
    const isMoto =
      !activeShopId &&
      (remote.vehicleKind === "motorcycle-scooter" ||
        remote.vehicleKind === "motorcycle-sport") &&
      remote.vehicleModel !== null;

    if (isMoto && remote.vehicleModel) {
      activeRemoteBikeIds.add(remote.userId);
      const bike = getOrCreateRemoteBikeMesh(ctx, remote.userId, remote.vehicleModel);
      bike.group.position.set(wx3d, wy3d, wz3d);
      bike.group.rotation.y = remote.yaw;
      bike.bodyPivot.rotation.z = remote.vehicleLean;
      const spin = dt * remote.vehicleSpeedNorm * 16;
      bike.frontWheel.rotation.x += spin;
      bike.rearWheel.rotation.x += spin;
    }

    rig.root.position.set(wx3d, wy3d + vehicleSeatYOffset, wz3d);
    rig.root.rotation.y = remote.yaw;
    rig.updatePose({
      isMoving: remote.isMoving,
      isSprinting: remote.isSprinting,
      walkPhase: remote.walkPhase,
      jumpY: remote.jumpY,
      jumpVy: remote.jumpVy,
      landingSquash: remote.landingSquash,
      isSittingDesk: !activeShopId && Boolean(remote.sittingAtDeskUserId),
      isSittingSpot: activeShopId
        ? remote.interiorSeated
          ? "lounge"
          : null
        : remote.sittingSpot,
      activeEmote: remoteEmote,
      activeActivity: remote.activeActivity ?? null,
      pickleballGlam:
        !activeShopId &&
        !remote.vehicleKind &&
        isMaleAvatarStyle(remote.style) &&
        (isInsidePickleballCourt(remote.x, remote.y) || remote.activeActivity === "pickleball"),
      vehiclePose:
        !activeShopId && remote.vehicleKind
          ? {
              kind: remote.vehicleKind,
              lean: remote.vehicleLean,
              speedNorm: remote.vehicleSpeedNorm,
            }
          : null,
      nowSec,
      dt,
      reducedMotion: ctx.reducedMotion,
    });

    if (activeShopId || dCamSq <= REMOTE_LABEL_MAX_DIST_SQ) {
      const snap = ctx.state.memberById.get(remote.userId);
      ctx.labelAnchorsScratch.push({
        id: remote.userId,
        worldX: wx3d,
        worldY: wy3d + vehicleSeatYOffset + 1.82 + remote.jumpY,
        worldZ: wz3d,
        firstName: remote.firstName,
        avatarUrl: remote.avatarUrl,
        isSelf: false,
        isOnline: true,
        isClockedIn: snap?.shiftStatus === "clocked_in",
        chatText:
          remote.chatText && wallNowMs < remote.chatExpiresAt
            ? remote.chatText
            : null,
        emote: remoteEmote,
      });
    }
  }

  for (const bikeUserId of ctx.remoteBikeMeshes.keys()) {
    if (!activeRemoteBikeIds.has(bikeUserId)) {
      clearRemoteBikeMesh(ctx, bikeUserId);
    }
  }
}
