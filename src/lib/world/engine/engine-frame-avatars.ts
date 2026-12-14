import type * as THREE from "three";
import { updateDynamicSunShadow } from "@/lib/world/engine/engine-lighting";
import {
  endShowcase,
  getOrCreateRig,
  syncStoreCarryProp,
  syncTableFoodProps,
} from "@/lib/world/engine/engine-props";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { handleJeepneyArrival } from "@/lib/world/engine/engine-vehicles";
import { MOTORCYCLE_MODEL_SPECS } from "@/lib/world/outdoors/street-motorcycles";
import { MOTO_DRIVETRAIN_SPECS } from "@/lib/world/vehicles/motorcycle-physics";
import {
  getGroundElevation,
  getMemberAccentColor,
  OFFICE_FLOOR_Y,
} from "@/lib/world/layout";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import type { WorldShowcasePropId } from "@/lib/world/types";

const EMPTY_SHOWCASE_ITEMS: readonly WorldShowcasePropId[] = [];

export function stepAvatarsAndAmbient(
  ctx: EngineContext,
  dt: number,
  nowMs: number,
  nowSec: number,
  wallNowMs: number,
  isFirstPerson: boolean,
) {
  const {
    currentUser,
    selfAvatar,
    interiorPlayer,
    activeRigIdsScratch,
    labelAnchorsScratch,
    avatarRigs,
    room,
    desks3d,
    shops,
    outdoors,
    vfx,
    rippleMesh,
    rippleMat,
    reducedMotion,
  } = ctx;

  activeRigIdsScratch.clear();
  activeRigIdsScratch.add(currentUser.id);
  labelAnchorsScratch.length = 0;

  const selfRig = getOrCreateRig(ctx, currentUser.id, ctx.state.selfStyle);
  const selfEmote =
    selfAvatar.emote && wallNowMs < selfAvatar.emoteExpiresAt
      ? selfAvatar.emote
      : null;

  // Update or finish active Animal Crossing close-up item showcase cutscene!
  let showcaseSec = 0;
  if (ctx.activeShowcase) {
    const elapsedMs = nowMs - ctx.activeShowcase.startMs;
    if (elapsedMs >= ctx.activeShowcase.durationMs) {
      endShowcase(ctx);
    } else {
      showcaseSec = elapsedMs / 1000;
      const propItem = ctx.activeShowcase.built.group.children[0];
      if (propItem && !reducedMotion) {
        propItem.rotation.y =
          ctx.activeShowcase.anim === "lift" ? 0 : showcaseSec * 2.8;
      }
      const tNorm = elapsedMs / ctx.activeShowcase.durationMs;
      const sparkles = ctx.activeShowcase.built.sparkles;
      const sparkleCount = sparkles.length;
      for (let idx = 0; idx < sparkleCount; idx += 1) {
        const star = sparkles[idx];
        if (!star) continue;
        const a = (Math.PI * 2 * idx) / sparkleCount + showcaseSec * 2.4;
        const rad = 0.34 + Math.sin(tNorm * Math.PI) * 0.32;
        star.position.set(
          Math.cos(a) * rad,
          0.22 + Math.sin(showcaseSec * 6 + idx) * 0.14,
          Math.sin(a) * rad,
        );
        star.rotation.y = showcaseSec * 5;
        star.scale.setScalar(Math.max(0.01, Math.sin(tNorm * Math.PI) * 1.15));
      }
    }
  }

  const targetSelfGroundY = ctx.activeInterior
    ? 0
    : getGroundElevation(selfAvatar.x, selfAvatar.y);
  ctx.selfGroundY += (targetSelfGroundY - ctx.selfGroundY) * Math.min(1, dt * 18);
  const hideSelfForFpv =
    isFirstPerson &&
    !ctx.activeShowcase &&
    !ctx.activeWorkoutStation &&
    !ctx.activeBasketballPose &&
    !ctx.activeStoreVisual?.isPhotoOpMode;
  selfRig.root.visible = !hideSelfForFpv;
  const playerWorldX = ctx.activeInterior ? interiorPlayer.x : to3dX(selfAvatar.x);
  const playerWorldZ = ctx.activeInterior ? interiorPlayer.z : to3dZ(selfAvatar.y);
  const playerYaw = ctx.activeInterior ? interiorPlayer.yaw : selfAvatar.yaw;
  const effectiveGroundY = ctx.activeInterior ? 0 : ctx.selfGroundY;

  ctx.framePlayerX = playerWorldX;
  ctx.framePlayerZ = playerWorldZ;
  ctx.frameGroundY = effectiveGroundY;
  ctx.frameShowcaseSec = showcaseSec;

  const activeCarry =
    ctx.activeInterior &&
    !ctx.activeWorkoutStation &&
    !interiorPlayer.seatedStation &&
    !ctx.activeShowcase
      ? (ctx.activeStoreVisual?.carry ?? null)
      : null;
  syncStoreCarryProp(ctx, activeCarry, ctx.activeStoreVisual?.carryItemCount ?? 0);
  syncTableFoodProps(
    ctx,
    interiorPlayer.seatedStation,
    ctx.activeStoreVisual?.tableItems ?? EMPTY_SHOWCASE_ITEMS,
    Boolean(ctx.activeStoreVisual?.tableHasEmptyTray),
    Boolean(ctx.activeStoreVisual?.tableHasLaptop),
  );
  const storeActionSec = ctx.activeStoreVisual?.activeAction
    ? (nowMs - ctx.storeActionStartMs) / 1000
    : 0;

  let yawDelta = playerYaw - ctx.prevPlayerYaw;
  while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
  while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
  const playerTurnRate = Math.max(-1, Math.min(1, yawDelta / Math.max(0.008, dt) / 6));
  ctx.prevPlayerYaw = playerYaw;

  const activeVehicle = !ctx.activeInterior ? ctx.activeVehicle : null;
  const vehicleSeatYOffset = activeVehicle?.kind === "jeepney" ? 0.56 : 0;
  const vehiclePose = activeVehicle
    ? activeVehicle.kind === "jeepney"
      ? {
          kind: "jeepney-passenger" as const,
          lean: 0,
          speedNorm: ctx.outdoors.getJeepneyState().moving ? 0.7 : 0,
        }
      : {
          kind:
            MOTORCYCLE_MODEL_SPECS[activeVehicle.model].stance === "sport"
              ? ("motorcycle-sport" as const)
              : ("motorcycle-scooter" as const),
          lean: activeVehicle.drivetrain.leanAngle,
          speedNorm: Math.min(
            1,
            Math.abs(activeVehicle.drivetrain.speedKph) /
              MOTO_DRIVETRAIN_SPECS[activeVehicle.model].maxKph,
          ),
        }
    : null;

  selfRig.root.position.set(playerWorldX, effectiveGroundY + vehicleSeatYOffset, playerWorldZ);
  selfRig.root.rotation.y = hideSelfForFpv ? ctx.fpCam.yaw : playerYaw;
  selfRig.updatePose({
    isMoving: selfAvatar.isMoving,
    isSprinting: selfAvatar.isSprinting,
    walkPhase: selfAvatar.walkPhase,
    jumpY: selfAvatar.jumpY,
    jumpVy: selfAvatar.jumpVy,
    landingSquash: ctx.selfLandingSquash,
    turnRate: playerTurnRate,
    isSittingDesk: !ctx.activeInterior && Boolean(selfAvatar.sittingAtDeskUserId),
    isSittingSpot: ctx.activeInterior
      ? interiorPlayer.seatedStation
        ? "lounge"
        : null
      : selfAvatar.sittingSpot,
    activeEmote: selfEmote,
    showcaseAnim: ctx.activeShowcase?.anim ?? null,
    showcaseTime: showcaseSec,
    workoutPose: ctx.activeWorkoutPose,
    basketballPose: !ctx.activeInterior ? ctx.activeBasketballPose : null,
    vehiclePose,
    carryKind: activeCarry,
    storeAction: ctx.activeStoreVisual?.activeAction ?? null,
    storeActionTime: storeActionSec,
    nowSec,
    dt,
    reducedMotion,
  });

  if (!hideSelfForFpv && !ctx.activeBasketballPose?.active) {
    const liveSelf = ctx.state.memberById.get(currentUser.id);
    labelAnchorsScratch.push({
      id: currentUser.id,
      worldX: playerWorldX,
      worldY: effectiveGroundY + 1.82 + selfAvatar.jumpY,
      worldZ: playerWorldZ,
      firstName: selfAvatar.firstName,
      avatarUrl: selfAvatar.avatarUrl,
      isSelf: true,
      isOnline: true,
      isClockedIn: liveSelf?.shiftStatus === "clocked_in",
      chatText:
        selfAvatar.chatText && wallNowMs < selfAvatar.chatExpiresAt
          ? selfAvatar.chatText
          : null,
      emote: selfEmote,
    });
  }

  if (ctx.activeInterior) {
    ctx.activeInterior.animate(
      nowSec,
      dt,
      interiorPlayer.x,
      interiorPlayer.z,
      reducedMotion,
    );
    labelAnchorsScratch.push({
      id: `keeper-${ctx.activeInterior.shopId}`,
      worldX: ctx.activeInterior.keeperPos.x,
      worldY: 1.82,
      worldZ: ctx.activeInterior.keeperPos.z,
      firstName: ctx.activeInterior.keeperName,
      avatarUrl: null,
      isSelf: false,
      isOnline: true,
      isClockedIn: true,
      chatText:
        ctx.keeperChatText && wallNowMs < ctx.keeperChatExpiresAt
          ? ctx.keeperChatText
          : null,
      emote: null,
    });
    for (const [id, rig] of avatarRigs.entries()) {
      if (id !== currentUser.id) rig.root.visible = false;
    }
  } else {
    for (const [id, rig] of avatarRigs.entries()) {
      if (id !== currentUser.id) rig.root.visible = true;
    }

    for (const remote of ctx.remoteAvatarsRef.current.values()) {
      activeRigIdsScratch.add(remote.userId);
      const dx = remote.targetX - remote.x;
      const dy = remote.targetY - remote.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.8) {
        const factor = Math.min(1, dt * 11);
        remote.x += dx * factor;
        remote.y += dy * factor;
        remote.isMoving = dist > 2.5;
        remote.walkPhase += dt * 12.5;
        remote.yaw = Math.atan2(dx, dy);
      } else {
        remote.isMoving = false;
      }

      const remoteEmote =
        remote.emote && wallNowMs < remote.emoteExpiresAt ? remote.emote : null;
      const remoteGroundY = getGroundElevation(remote.x, remote.y);
      const rig = getOrCreateRig(ctx, remote.userId, remote.style);
      rig.root.position.set(to3dX(remote.x), remoteGroundY, to3dZ(remote.y));
      rig.root.rotation.y = remote.sittingAtDeskUserId ? Math.PI : remote.yaw;
      rig.updatePose({
        isMoving: remote.isMoving,
        isSprinting: false,
        walkPhase: remote.walkPhase,
        jumpY: 0,
        isSittingDesk: Boolean(remote.sittingAtDeskUserId),
        isSittingSpot: remote.sittingSpot,
        activeEmote: remoteEmote,
        nowSec,
        dt,
        reducedMotion,
      });

      const snap = ctx.state.memberById.get(remote.userId);
      labelAnchorsScratch.push({
        id: remote.userId,
        worldX: rig.root.position.x,
        worldY: remoteGroundY + 1.82,
        worldZ: rig.root.position.z,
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

    for (const desk of ctx.state.desks) {
      if (!desk.memberId || activeRigIdsScratch.has(desk.memberId)) continue;
      const m = ctx.state.memberById.get(desk.memberId);
      if (!m || m.shiftStatus !== "clocked_in") continue;
      activeRigIdsScratch.add(m.id);
      const rig = getOrCreateRig(ctx, m.id, {
        shirtColor: getMemberAccentColor(m.id),
        skinColor: "#F5D0B5",
        accessory: m.percentComplete >= 100 ? "crown" : "headphones",
      });
      rig.root.position.set(to3dX(desk.seatX), OFFICE_FLOOR_Y, to3dZ(desk.seatY));
      rig.root.rotation.y = Math.PI;
      rig.updatePose({
        isMoving: false,
        isSprinting: false,
        walkPhase: 0,
        jumpY: 0,
        isSittingDesk: true,
        isSittingSpot: null,
        activeEmote: null,
        nowSec,
        reducedMotion,
      });
      labelAnchorsScratch.push({
        id: m.id,
        worldX: rig.root.position.x,
        worldY: OFFICE_FLOOR_Y + 1.76,
        worldZ: rig.root.position.z,
        firstName: m.firstName,
        avatarUrl: m.avatarUrl,
        isSelf: false,
        isOnline: false,
        isClockedIn: true,
        chatText: null,
        emote: null,
      });
    }

    for (const [id, rig] of avatarRigs.entries()) {
      if (!activeRigIdsScratch.has(id)) {
        ctx.scene.remove(rig.root);
        rig.dispose();
        avatarRigs.delete(id);
      }
    }

    for (const led of room.serverLeds) {
      led.mesh.visible = Math.sin(nowSec * led.speed + led.phase) > -0.25;
    }
    if (room.reviewBeacon.visible && !reducedMotion) {
      const pulse = 0.85 + Math.sin(nowSec * 5.2) * 0.25;
      room.reviewBeacon.scale.setScalar(pulse);
    }
    if (!reducedMotion) {
      for (const trophy of desks3d.trophies) {
        trophy.rotation.y = nowSec * 1.4;
        trophy.position.y = 0.38 + Math.sin(nowSec * 3) * 0.04;
      }
      for (const bee of shops.mascotBees) {
        bee.rotation.y = Math.sin(nowSec * 1.8) * 0.2;
        bee.position.y = 0.16 + Math.abs(Math.sin(nowSec * 3.2)) * 0.04;
      }
      if (ctx.activeQuality !== "eco") {
        room.ceilingFanPivot.rotation.y += dt * 1.15;
        for (const fan of shops.gymFanBlades) {
          fan.rotation.y += dt * 4.5;
        }
      }
    }

    ctx.steamAcc += dt;
    if (ctx.steamAcc >= 0.85) {
      ctx.steamAcc = 0;
      room.spawnSteam(1);
    }
    for (const s of room.steamPool) {
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.maxAge) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      s.mesh.position.y += 0.55 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.z += s.vz * dt;
      const t = s.age / s.maxAge;
      s.mesh.scale.setScalar(1 + t * 1.25);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.48;
    }

    outdoors.syncBasketballMode(ctx.activeBasketballPose);
    updateDynamicSunShadow(ctx, playerWorldX, playerWorldZ);
    const { arrivedStop, drama } = outdoors.animate(
      nowSec,
      dt,
      ctx.currentSky.isNight,
      reducedMotion,
      playerWorldX,
      playerWorldZ,
      Boolean(ctx.activeVehicle),
    );
    if (arrivedStop) {
      handleJeepneyArrival(ctx, arrivedStop);
    }
    ctx.townNpcs.animate(nowSec, dt, wallNowMs, reducedMotion, drama);
    if (!ctx.activeBasketballPose?.active) {
      ctx.townNpcs.appendLabels(labelAnchorsScratch, wallNowMs, playerWorldX, playerWorldZ);
      outdoors.appendTrafficLabels(labelAnchorsScratch, wallNowMs);
    }
  }

  vfx.update(dt, reducedMotion);

  if (ctx.rippleAge < 0.6) {
    ctx.rippleAge += dt;
    const t = Math.min(1, ctx.rippleAge / 0.6);
    rippleMesh.scale.setScalar(0.6 + t * 2.1);
    rippleMat.opacity = (1 - t) * 0.85;
  } else if (rippleMesh.visible) {
    rippleMesh.visible = false;
  }
}
