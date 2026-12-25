import type * as THREE from "three";
import { stepPickleballGlamSelf, updatePandesalSpatialAudioTick } from "@/lib/world/engine/engine-activities";
import { updateDynamicSunShadow } from "@/lib/world/engine/engine-lighting";
import { endShowcase, getOrCreateRig, syncStoreCarryProp, syncTableFoodProps } from "@/lib/world/engine/engine-props";
import { stepRemoteAvatars } from "@/lib/world/engine/engine-remote-avatars";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { handleJeepneyArrival } from "@/lib/world/engine/engine-vehicles";
import { MOTORCYCLE_MODEL_SPECS } from "@/lib/world/outdoors/street-motorcycles";
import { MOTO_DRIVETRAIN_SPECS } from "@/lib/world/vehicles/motorcycle-physics";
import { AVATAR_RADIUS, getGroundElevation, getMemberAccentColor, OFFICE_FLOOR_Y, resolveAvatarMovement, WORLD_ZONES } from "@/lib/world/layout";
import { resolveWalkingVehicleCollisions } from "@/lib/world/vehicles/vehicle-hitboxes";
import { MOTO_MONTAGE_SHOTS } from "@/lib/world/vehicles/moto-montage";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import { updateWorldSpatialAmbience } from "@/lib/world/sfx";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import type { WorldShowcasePropId } from "@/lib/world/types";

const EMPTY_SHOWCASE_ITEMS: readonly WorldShowcasePropId[] = [];
const WORLD_ZONES_BY_ID = new Map(WORLD_ZONES.map((z) => [z.id, z]));

export function stepAvatarsAndAmbient(
  ctx: EngineContext,
  dt: number,
  nowMs: number,
  nowSec: number,
  wallNowMs: number,
  isFirstPerson: boolean,
) {
  const {
    currentUser, selfAvatar, interiorPlayer, activeRigIdsScratch, labelAnchorsScratch,
    avatarRigs, room, desks3d, shops, outdoors, vfx, rippleMesh, rippleMat, reducedMotion,
  } = ctx;

  activeRigIdsScratch.clear();
  activeRigIdsScratch.add(currentUser.id);
  labelAnchorsScratch.length = 0;

  // Dedicated full-scale Karting GP or Pro Basketball Arena owns the scene (0 overworld overhead!)
  if (ctx.activeKartArena && ctx.activeKartFrame) {
    for (const rig of avatarRigs.values()) rig.root.visible = false;
    for (const entry of ctx.remoteBikeMeshes.values()) entry.built.group.visible = false;
    if (rippleMesh.visible) rippleMesh.visible = false;
    const kp = ctx.activeKartFrame.player; ctx.framePlayerX = kp.x; ctx.framePlayerZ = kp.z; ctx.frameGroundY = 0;
    updateDynamicSunShadow(ctx, kp.x, kp.z, nowMs);
    if (nowMs - ctx.lastSpatialAudioMs >= 100) { ctx.lastSpatialAudioMs = nowMs; updatePandesalSpatialAudioTick(ctx, kp.x, kp.z, kp.yaw); }
    vfx.update(dt, reducedMotion); return;
  }
  const bball = Boolean(ctx.activeBasketballArena && (ctx.activeFullCourtFrame?.active || ctx.activeBasketballPose?.active));
  const badm = Boolean(ctx.activeBadmintonArena && ctx.activeRacquetFrame?.active);
  if (bball || badm) {
    for (const rig of avatarRigs.values()) rig.root.visible = false;
    for (const entry of ctx.remoteBikeMeshes.values()) entry.built.group.visible = false;
    if (rippleMesh.visible) rippleMesh.visible = false;
    if (bball) {
      ctx.activeBasketballArena!.animate(nowSec, dt, reducedMotion, ctx.activeQuality);
      const fc = ctx.activeFullCourtFrame?.active ? ctx.activeFullCourtFrame : null;
      ctx.framePlayerX = fc ? fc.cameraFocusDx : ctx.activeBasketballPose!.playerDx; ctx.framePlayerZ = fc ? fc.cameraFocusDz : ctx.activeBasketballPose!.playerDz;
    } else { ctx.activeBadmintonArena!.animate(nowSec, dt, reducedMotion, ctx.activeQuality); ctx.framePlayerX = ctx.activeRacquetFrame!.playerX; ctx.framePlayerZ = ctx.activeRacquetFrame!.playerZ; }
    ctx.frameGroundY = 0; updateDynamicSunShadow(ctx, 0, 0, nowMs); vfx.update(dt, reducedMotion); return;
  }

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

  const targetSelfGroundY = ctx.activeInterior || ctx.activeBasketballArena
    ? 0
    : getGroundElevation(selfAvatar.x, selfAvatar.y);
  ctx.selfGroundY += (targetSelfGroundY - ctx.selfGroundY) * Math.min(1, dt * 18);
  const hideSelfForGame =
    Boolean(ctx.activeInterior && ctx.activeBoxingPose?.active) ||
    Boolean(!ctx.activeInterior && ctx.activeFullCourtFrame?.active) ||
    Boolean(!ctx.activeInterior && ctx.activeKartFrame);
  const pickleballGlamSelf = stepPickleballGlamSelf(ctx);
  const hideSelfForFpv =
    (isFirstPerson &&
      !ctx.activeShowcase &&
      !ctx.activeWorkoutStation &&
      !ctx.activeBasketballPose &&
      !ctx.activeStoreVisual?.isPhotoOpMode) ||
    Boolean(ctx.motoMontage && MOTO_MONTAGE_SHOTS[ctx.motoMontage.shotIndex]?.hideRider);
  selfRig.root.visible = !hideSelfForFpv && !hideSelfForGame;
  const playerWorldX = ctx.activeInterior ? interiorPlayer.x : to3dX(selfAvatar.x);
  const playerWorldZ = ctx.activeInterior ? interiorPlayer.z : to3dZ(selfAvatar.y);
  const playerYaw = ctx.activeInterior ? interiorPlayer.yaw : selfAvatar.yaw;
  const effectiveGroundY = ctx.activeInterior
    ? ctx.activeWorkoutStation?.id === "gym-boxing-ring"
      ? 0.38
      : 0
    : ctx.selfGroundY;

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
  const vehicleSeatYOffset = activeVehicle
    ? activeVehicle.kind === "jeepney"
      ? 0.56 + (ctx.outdoors.getJeepneyState().elevationY ?? 0)
      : activeVehicle.humpState.elevationY
    : 0;
  let vehiclePose: typeof ctx.selfVehiclePoseScratch | null = null;
  if (activeVehicle) {
    const vp = ctx.selfVehiclePoseScratch;
    if (activeVehicle.kind === "jeepney") {
      vp.kind = "jeepney-passenger";
      vp.lean = 0;
      vp.speedNorm = ctx.outdoors.getJeepneyState().moving ? 0.7 : 0;
    } else {
      vp.kind = MOTORCYCLE_MODEL_SPECS[activeVehicle.model].stance === "sport"
        ? "motorcycle-sport"
        : "motorcycle-scooter";
      vp.lean = activeVehicle.drivetrain.leanAngle;
      vp.speedNorm = Math.min(
        1,
        Math.abs(activeVehicle.drivetrain.speedKph) / MOTO_DRIVETRAIN_SPECS[activeVehicle.model].maxKph,
      );
    }
    vehiclePose = vp;
  }

  // Subtle head look-at toward nearby NPC, shopkeeper, or interactable station (zero allocations!)
  let lookTargetYaw: number | null = null;
  if (!activeVehicle && !ctx.activeWorkoutStation && !ctx.activeBasketballPose) {
    let lookDx = 0;
    let lookDz = 0;
    let hasLook = false;
    if (ctx.activeInterior) {
      lookDx = ctx.activeInterior.keeperPos.x - playerWorldX;
      lookDz = ctx.activeInterior.keeperPos.z - playerWorldZ;
      hasLook = lookDx * lookDx + lookDz * lookDz <= 4.6 * 4.6;
    } else if (ctx.currentNearby) {
      const nb = ctx.currentNearby;
      if (nb.kind === "npc") {
        const proxies = ctx.townNpcs.interactables;
        for (let i = 0; i < proxies.length; i += 1) {
          const proxy = proxies[i]!;
          if (proxy.userData.interactId === nb.id) {
            lookDx = proxy.position.x - playerWorldX;
            lookDz = proxy.position.z - playerWorldZ;
            hasLook = true;
            break;
          }
        }
      } else if (nb.kind === "zone") {
        const zone = WORLD_ZONES_BY_ID.get(nb.id as (typeof WORLD_ZONES)[number]["id"]);
        if (zone) {
          lookDx = to3dX(zone.interactPoint.x) - playerWorldX;
          lookDz = to3dZ(zone.interactPoint.y) - playerWorldZ;
          hasLook = lookDx * lookDx + lookDz * lookDz <= 4.5 * 4.5;
        }
      }
    }
    if (hasLook && lookDx * lookDx + lookDz * lookDz > 0.08) {
      let relYaw = Math.atan2(lookDx, lookDz) - playerYaw;
      while (relYaw > Math.PI) relYaw -= Math.PI * 2;
      while (relYaw < -Math.PI) relYaw += Math.PI * 2;
      if (Math.abs(relYaw) < 1.35) lookTargetYaw = relYaw;
    }
  }

  const rf = !ctx.activeInterior && ctx.activeRacquetFrame?.active ? ctx.activeRacquetFrame : null;
  if (rf) { const rp = ctx.racquetPoseScratch, g = rf.perspective === "opponent"; rp.awakenBurstT = g ? 0 : rf.awakenBurstT; rp.diveSlideT = g ? 0 : rf.diveSlideT; rp.isSelfSet = rf.isSelfSet; rp.tension = rf.tension; rp.emoteT = g ? 0 : rf.playerEmoteT; rp.bubbleActive = !g && rf.playerBubbleTimer > 0; }
  selfRig.root.position.set(playerWorldX, effectiveGroundY + vehicleSeatYOffset, playerWorldZ);
  selfRig.root.rotation.y = hideSelfForFpv ? ctx.fpCam.yaw : playerYaw;
  const sp = ctx.selfPoseScratch;
  sp.isMoving = selfAvatar.isMoving;
  sp.isSprinting = selfAvatar.isSprinting;
  sp.walkPhase = selfAvatar.walkPhase;
  sp.jumpY = selfAvatar.jumpY;
  sp.jumpVy = selfAvatar.jumpVy;
  sp.landingSquash = ctx.selfLandingSquash;
  sp.turnRate = playerTurnRate;
  sp.lookTargetYaw = lookTargetYaw;
  sp.isSittingDesk = !ctx.activeInterior && Boolean(selfAvatar.sittingAtDeskUserId);
  sp.isSittingSpot = ctx.activeInterior ? (interiorPlayer.seatedStation ? "lounge" : null) : selfAvatar.sittingSpot;
  sp.activeEmote = selfEmote;
  sp.showcaseAnim = ctx.activeShowcase?.anim ?? null;
  sp.showcaseTime = showcaseSec;
  sp.workoutPose = ctx.activeWorkoutPose;
  sp.basketballPose = !ctx.activeInterior ? ctx.activeBasketballPose : null;
  sp.racquetPose = rf ? ctx.racquetPoseScratch : null;
  sp.vehiclePose = vehiclePose;
  sp.carryKind = activeCarry;
  sp.storeAction = ctx.activeStoreVisual?.activeAction ?? null;
  sp.storeActionTime = storeActionSec;
  sp.activeActivity = ctx.state.selfActivity ?? null;
  sp.pickleballGlam = pickleballGlamSelf;
  sp.nowSec = nowSec;
  sp.dt = dt;
  sp.reducedMotion = reducedMotion;
  selfRig.updatePose(sp);

  const suppressHudLabels =
    Boolean(ctx.activeBasketballPose?.active) ||
    Boolean(ctx.activeFullCourtFrame?.active) ||
    Boolean(ctx.activeBoxingPose?.active) ||
    Boolean(ctx.activeRacquetFrame?.active) ||
    Boolean(ctx.activeKartFrame) ||
    Boolean(ctx.motoMontage);
  if (!hideSelfForFpv && !hideSelfForGame && !suppressHudLabels) {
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
    if (nowMs - ctx.lastSpatialAudioMs >= 100) {
      ctx.lastSpatialAudioMs = nowMs;
      const audioYaw = isFirstPerson ? ctx.fpCam.yaw + Math.PI : ctx.orbit.yaw;
      updateWorldSpatialAmbience({
        listenerX3d: playerWorldX,
        listenerZ3d: playerWorldZ,
        listenerYaw: audioYaw,
        isInterior: true,
        isRidingVehicle: false,
      });
      updatePandesalSpatialAudioTick(ctx, playerWorldX, playerWorldZ, audioYaw);
    }
    ctx.activeInterior.animate(
      nowSec,
      dt,
      interiorPlayer.x,
      interiorPlayer.z,
      reducedMotion,
    );
    if (!ctx.activeBoxingPose?.active) {
      labelAnchorsScratch.push({
        id: `keeper-${ctx.activeInterior.shopId}`,
        worldX: ctx.activeInterior.keeperPos.x,
        worldY: 1.82,
        worldZ: ctx.activeInterior.keeperPos.z,
        firstName: ctx.activeInterior.keeperName,
        avatarUrl: null,
        isSelf: false,
        isOnline: false,
        isClockedIn: false,
        isNpc: true,
        chatText:
          ctx.keeperChatText && wallNowMs < ctx.keeperChatExpiresAt
            ? ctx.keeperChatText
            : null,
        emote: null,
      });
    }
    for (const [id, rig] of avatarRigs.entries()) {
      if (id !== currentUser.id) rig.root.visible = false;
    }
    stepRemoteAvatars(ctx, dt, nowMs, nowSec, wallNowMs, playerWorldX, playerWorldZ);
    for (const [id, rig] of avatarRigs.entries()) {
      if (id !== currentUser.id && !ctx.remoteAvatarsRef.current.has(id)) {
        ctx.scene.remove(rig.root);
        rig.dispose();
        avatarRigs.delete(id);
      }
    }
  } else {
    for (const [id, rig] of avatarRigs.entries()) {
      if (id !== currentUser.id) rig.root.visible = true;
    }

    stepRemoteAvatars(ctx, dt, nowMs, nowSec, wallNowMs, playerWorldX, playerWorldZ);

    const deskTick = ctx.frameCounter % 3 === 0 || ctx.frameCounter <= 2;
    for (const desk of ctx.state.desks) {
      if (!desk.memberId || activeRigIdsScratch.has(desk.memberId)) continue;
      const m = ctx.state.memberById.get(desk.memberId);
      if (!m || m.shiftStatus !== "clocked_in") continue;
      activeRigIdsScratch.add(m.id);
      const rig = getOrCreateRig(
        ctx,
        m.id,
        m.worldStyle ?? {
          shirtColor: getMemberAccentColor(m.id),
          skinColor: "#F5D0B5",
          accessory: m.percentComplete >= 100 ? "crown" : "headphones",
        },
        true,
      );
      rig.root.position.set(to3dX(desk.seatX), OFFICE_FLOOR_Y, to3dZ(desk.seatY));
      rig.root.rotation.y = Math.PI;
      if (deskTick) {
        const dp = ctx.deskPoseScratch;
        dp.nowSec = nowSec;
        dp.reducedMotion = reducedMotion;
        rig.updatePose(dp);
      }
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

    const potato = isPotatoQuality(ctx.activeQuality);
    const inCourtMatch = Boolean(rf);
    if (!inCourtMatch) {
      if (!potato) {
        for (const led of room.serverLeds) led.mesh.visible = Math.sin(nowSec * led.speed + led.phase) > -0.25;
      }
      if (room.reviewBeacon.visible && !reducedMotion && !potato) {
        room.reviewBeacon.scale.setScalar(0.85 + Math.sin(nowSec * 5.2) * 0.25);
      }
      desks3d.animate(nowSec, dt, reducedMotion, potato, ctx.activeDeskShowcase?.memberId ?? null);
      if (!reducedMotion && !potato) {
        for (const trophy of desks3d.trophies) {
          trophy.rotation.y = nowSec * 1.4;
          trophy.position.y = 0.38 + Math.sin(nowSec * 3) * 0.04;
        }
        for (const bee of shops.mascotBees) {
          bee.rotation.y = Math.sin(nowSec * 1.8) * 0.2;
          bee.position.y = 0.16 + Math.abs(Math.sin(nowSec * 3.2)) * 0.04;
        }
        if (!isLowQuality(ctx.activeQuality)) {
          room.ceilingFanPivot.rotation.y += dt * 1.15;
          for (const fan of shops.gymFanBlades) fan.rotation.y += dt * 4.5;
        }
      }
      if (!potato) {
        ctx.steamAcc += dt;
        if (ctx.steamAcc >= 0.85) { ctx.steamAcc = 0; room.spawnSteam(1); }
        for (const s of room.steamPool) {
          if (!s.active) continue;
          s.age += dt;
          if (s.age >= s.maxAge) { s.active = false; s.mesh.visible = false; continue; }
          s.mesh.position.y += 0.55 * dt;
          s.mesh.position.x += s.vx * dt;
          s.mesh.position.z += s.vz * dt;
          const t = s.age / s.maxAge;
          s.mesh.scale.setScalar(1 + t * 1.25);
          (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.48;
        }
      } else {
        for (const s of room.steamPool) {
          if (s.active) { s.active = false; s.mesh.visible = false; }
        }
      }
    }

    if (ctx.activeBasketballArena) {
      for (const [id, rig] of avatarRigs) {
        if (id !== currentUser.id) rig.root.visible = false;
      }
      ctx.activeBasketballArena.animate(nowSec, dt, reducedMotion, ctx.activeQuality);
      updateDynamicSunShadow(ctx, 0, -5, nowMs);
    } else {
      outdoors.syncBasketballMode(ctx.activeBasketballPose);
      outdoors.syncFullCourtFrame(ctx.activeFullCourtFrame);
      updateDynamicSunShadow(ctx, playerWorldX, playerWorldZ, nowMs);
      const listenerYaw = isFirstPerson ? ctx.fpCam.yaw + Math.PI : ctx.orbit.yaw;
      const { arrivedStop, drama } = outdoors.animate(
        nowSec, dt, ctx.currentSky.isNight, reducedMotion,
        playerWorldX, playerWorldZ, Boolean(ctx.activeVehicle), listenerYaw, false, inCourtMatch,
      );
      if (arrivedStop) handleJeepneyArrival(ctx, arrivedStop);
      if (!inCourtMatch && nowMs - ctx.lastSpatialAudioMs >= 100) {
        ctx.lastSpatialAudioMs = nowMs;
        const jeep = outdoors.getJeepneyState();
        updateWorldSpatialAmbience({
          listenerX3d: playerWorldX, listenerZ3d: playerWorldZ, listenerYaw,
          isInterior: false, isRidingVehicle: Boolean(ctx.activeVehicle),
          traffic: { x3d: jeep.x3d, z3d: jeep.z3d, vx3d: Math.sin(jeep.yaw) * 7.5, vz3d: Math.cos(jeep.yaw) * 7.5, moving: jeep.moving },
        });
        updatePandesalSpatialAudioTick(ctx, playerWorldX, playerWorldZ, listenerYaw);
      }
      if (!inCourtMatch) {
        if (ctx.frameCounter % 10 === 0) shops.updateDistanceLod(playerWorldX, playerWorldZ, ctx.activeQuality);
        ctx.townNpcs.animate(nowSec, dt, wallNowMs, reducedMotion, drama, playerWorldX, playerWorldZ, ctx.activeQuality, ctx.currentSky.phase);
      }
    }
    // Post-traffic pushout ensures moving vehicles/NPCs never clip into a player on the frame they advance
    if (
      !ctx.activeVehicle &&
      !ctx.activeBasketballPose &&
      !ctx.activeKartFrame &&
      !ctx.activeRacquetFrame?.active &&
      !selfAvatar.sittingAtDeskUserId &&
      !selfAvatar.sittingSpot
    ) {
      const postVeh = resolveWalkingVehicleCollisions(
        selfAvatar.x, selfAvatar.y, AVATAR_RADIUS,
        outdoors.getRideableBikes(), outdoors.getRoamingMotoObstacles(),
        outdoors.getJeepneyState(), outdoors.getExtraJeepObstacles(), ctx.townNpcs.getNpcObstacles(),
      );
      if (postVeh.bumped) {
        const safe = resolveAvatarMovement(postVeh.x, postVeh.y, 0, 0, ctx.hitboxGrid);
        selfAvatar.x = safe.x; selfAvatar.y = safe.y;
        const nx3 = to3dX(safe.x); const nz3 = to3dZ(safe.y);
        ctx.framePlayerX = nx3; ctx.framePlayerZ = nz3;
        selfRig.root.position.set(nx3, effectiveGroundY, nz3);
      }
    }
    if (!suppressHudLabels) {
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
