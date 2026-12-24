import { stopMotoAudio } from "@/lib/world/audio/moto-audio-engine";
import { stopPandesalAudio } from "@/lib/world/audio/pandesal-audio";
import { clearTransientInputs } from "@/lib/world/engine/engine-input";
import {
  applyInteriorLighting, applyRenderQuality, applySkyMood, teardownInterior,
} from "@/lib/world/engine/engine-lighting";
import { cancelWalkTargets, placeRipple, spawnDust } from "@/lib/world/engine/engine-path-trail";
import {
  clearRacquetHandProp, endShowcase, getOrCreateRig, stopActiveWorkout, syncRacquetHandProp,
} from "@/lib/world/engine/engine-props";
import { broadcastCurrentMove, buildCurrentMovePayload } from "@/lib/world/engine/engine-remote-avatars";
import {
  actOnInteriorStation, enterShop, exitShop, sitAtCampfire, sitOnLounge, startInteriorWalk,
  startOutdoorWalk, toggleSitAtMyDesk, triggerJump, triggerNearbyInteract, unseatInteriorPlayer, unseatOutdoorPlayer,
} from "@/lib/world/engine/engine-stations";
import { restartKartRace, startKartRace, stopKartRace } from "@/lib/world/engine/engine-activities";
import { handleSetRacquetFrame, teardownBadmintonArena } from "@/lib/world/engine/engine-badminton";
import {
  handleLaunchKurokoShot, handleSetBasketballPose, handleSetFullCourtFrame, teardownBasketballArena,
} from "@/lib/world/engine/engine-basketball";
import { createFpsHandleMethods, stopFpsMatch } from "@/lib/world/engine/engine-fps";
import {
  nextMotoMontageShot, stopMotoMontage, toggleMotoMontage, toggleMotoMontageMute,
} from "@/lib/world/engine/engine-moto-montage";
import {
  boardJeepney, cycleActiveJeepneyLivery, dismountVehicle, honkActiveVehicle, mountMotorcycle,
  setActiveMotorcycleDriveMode, setJeepneyDestination, shiftActiveMotorcycleGear,
  toggleActiveMotorcycleFeature, toggleActiveMotorcycleHighBeam, toggleActiveMotorcycleShiftAssist,
  toggleActiveMotorcycleSignal,
} from "@/lib/world/engine/engine-vehicles";
import type { EngineContext, World3DEngineState, World3DHandle } from "@/lib/world/engine/engine-types";
import {
  AVATAR_RADIUS, BASKETBALL_HOOP_POS, buildWorldHitboxGrid, getGroundElevation, OUTDOOR_WORLD_BOUNDS, WORLD_ZONES,
} from "@/lib/world/layout";
import { generateNpcReplyToMessage } from "@/lib/world/npc/town-npc-dialogs";
import type { NpcBondActionKind } from "@/lib/world/npc/town-npc-relationships";
import { WorldPathfinder } from "@/lib/world/pathfinding";
import { getManilaClockParts, getSkyPalette } from "@/lib/world/sky";
import { playDeskCustomizeSfx } from "@/lib/world/sfx-desk";
import type { DeskShowcasePreset } from "@/lib/world/studio/desk-showcase-camera";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { preloadShopInterior } from "@/lib/world/three-shop-interiors";
import { buildShowcaseProp } from "@/lib/world/three-showcase-props";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type { BasketballLivePose, BasketballShotLaunch } from "@/lib/world/basketball/kuroko-types";
import type {
  GymWorkoutLiveState, StoreLiveVisualState, WorldEmoteId, WorldShopZoneId,
  WorldShowcaseAnim, WorldShowcasePropId, WorldZoneId,
} from "@/lib/world/types";

export function createWorld3DHandle(ctx: EngineContext): World3DHandle {
  const handle: World3DHandle = {
    say(text: string, fromUserChat = false) {
      ctx.selfAvatar.chatText = text;
      ctx.selfAvatar.chatExpiresAt = Date.now() + 6500;
      if (!fromUserChat) return;
      if (ctx.activeInterior) {
        const reply = generateNpcReplyToMessage(
          ctx.activeInterior.keeperName,
          ctx.activeInterior.shopId,
          text,
          ctx.currentSky.phase,
          Date.now(),
        );
        ctx.keeperChatText = reply.text;
        ctx.keeperChatExpiresAt = Date.now() + 5800;
      } else {
        ctx.townNpcs.handlePlayerChat(
          text,
          ctx.selfAvatar.x,
          ctx.selfAvatar.y,
          ctx.currentSky.phase,
        );
      }
    },
    setKeeperSpeech(text: string) {
      ctx.keeperChatText = text;
      ctx.keeperChatExpiresAt = Date.now() + 5500;
    },
    interactNpc(npcId: string, action: NpcBondActionKind) {
      return ctx.townNpcs.interactWithNpc(
        npcId,
        action,
        ctx.selfAvatar.x,
        ctx.selfAvatar.y,
        ctx.currentSky.phase,
      );
    },
    getNpcLiveStates() {
      return ctx.townNpcs.getAllNpcLiveStates();
    },
    emote(emote: WorldEmoteId) {
      ctx.selfAvatar.emote = emote;
      ctx.selfAvatar.emoteExpiresAt = Date.now() + 3600;
      const ex = ctx.activeInterior ? ctx.interiorPlayer.x : to3dX(ctx.selfAvatar.x);
      const ey = ctx.activeInterior ? 0 : getGroundElevation(ctx.selfAvatar.x, ctx.selfAvatar.y);
      const ez = ctx.activeInterior ? ctx.interiorPlayer.z : to3dZ(ctx.selfAvatar.y);
      if (!ctx.reducedMotion) ctx.vfx.spawnEmoteBurst(ex, ey, ez, emote);
      if (!ctx.activeInterior) {
        ctx.townNpcs.onPlayerEmote(emote, ctx.selfAvatar.x, ctx.selfAvatar.y);
      }
      if (emote === "cheer" || emote === "uwian") triggerJump(ctx);
    },
    playItemShowcase(prop: WorldShowcasePropId, anim: WorldShowcaseAnim) {
      endShowcase(ctx);
      cancelWalkTargets(ctx);
      if (ctx.interiorPlayer.seatedStation) {
        unseatInteriorPlayer(ctx);
      }
      if (ctx.selfAvatar.sittingAtDeskUserId || ctx.selfAvatar.sittingSpot) {
        unseatOutdoorPlayer(ctx);
      }
      const rig = getOrCreateRig(ctx, ctx.currentUser.id, ctx.state.selfStyle);
      const built = buildShowcaseProp(ctx.three, prop);
      rig.showcaseMount.add(built.group);
      ctx.selfAvatar.yaw = 0;
      ctx.interiorPlayer.yaw = 0;
      ctx.selfAvatar.facing = "down";
      if (ctx.activeInterior) {
        ctx.keeperChatText =
          ctx.activeInterior.shopId === "gym"
            ? "Awesome form! Keep crushing it!"
            : ctx.activeInterior.shopId === "jabili"
              ? "Bida ang saya! Enjoy your hot Jabili meal!"
              : ctx.activeInterior.shopId === "seven-evelyn"
                ? "Thank you po! Open 24/7 whenever you need fuel!"
                : "Enjoy! Come back anytime!";
        ctx.keeperChatExpiresAt = Date.now() + 4200;
      }
      ctx.activeShowcase = {
        built,
        anim,
        startMs: performance.now(),
        durationMs: 2700,
      };
    },
    preloadShop(shopId: WorldShopZoneId) { preloadShopInterior(shopId); },
    enterShop(shopId: WorldShopZoneId) { return enterShop(ctx, shopId); },
    exitShop() { exitShop(ctx); },
    walkToInteriorStation(stationId: string) {
      if (!ctx.activeInterior) return;
      stopActiveWorkout(ctx, true);
      if (ctx.interiorPlayer.seatedStation) unseatInteriorPlayer(ctx);
      const st = ctx.activeInterior.stations.find((s) => s.id === stationId);
      if (!st) return;
      const dist = Math.hypot(ctx.interiorPlayer.x - st.interactX, ctx.interiorPlayer.z - st.interactZ);
      if (dist < 1.35) actOnInteriorStation(ctx, st);
      else startInteriorWalk(ctx, st.interactX, st.interactZ, st);
    },
    setGymWorkoutPose(pose: GymWorkoutLiveState | null) { ctx.activeWorkoutPose = pose; },
    setBoxingPose(pose) {
      ctx.activeBoxingPose = pose;
      ctx.activeInterior?.applyBoxingPose?.(pose);
    },
    finishGymWorkout() {
      ctx.activeBoxingPose = null;
      ctx.activeInterior?.applyBoxingPose?.(null);
      stopActiveWorkout(ctx, true);
      broadcastCurrentMove(ctx, true);
    },
    setStoreVisual(visual: StoreLiveVisualState | null) {
      ctx.activeStoreVisual = visual;
      if (visual && visual.actionSeq !== ctx.lastStoreActionSeq) {
        ctx.lastStoreActionSeq = visual.actionSeq;
        ctx.storeActionStartMs = performance.now();
      }
    },
    jump() { triggerJump(ctx); },
    setVirtualMove(dx: number, dy: number) {
      ctx.virtualMove.x = dx;
      ctx.virtualMove.y = dy;
      if (Math.hypot(dx, dy) > 0.05) cancelWalkTargets(ctx);
    },
    setMotoControl(patch) {
      if (patch.throttle !== undefined) ctx.virtualThrottle = patch.throttle;
      if (patch.brake !== undefined) ctx.virtualBrake = patch.brake;
      if (patch.drift !== undefined) ctx.virtualDrift = patch.drift;
      if (patch.steer !== undefined) ctx.virtualSteer = patch.steer;
      if (patch.bomba !== undefined) ctx.virtualBomba = patch.bomba;
      cancelWalkTargets(ctx);
    },
    toggleSitAtMyDesk() { toggleSitAtMyDesk(ctx); },
    sitOnLounge() { sitOnLounge(ctx); },
    sitAtCampfire() { sitAtCampfire(ctx); },
    focusMemberDesk(memberId: string) {
      if (ctx.activeInterior) exitShop(ctx);
      const desk = ctx.state.desks.find((d) => d.memberId === memberId);
      if (!desk) return;
      startOutdoorWalk(ctx, desk.interactX, desk.interactY);
    },
    setDeskShowcase(opts: { memberId: string; preset?: DeskShowcasePreset } | null) {
      if (!opts) { ctx.activeDeskShowcase = null; return; }
      if (ctx.activeInterior) exitShop(ctx);
      cancelWalkTargets(ctx);
      const nextPreset = opts.preset ?? ctx.activeDeskShowcase?.preset ?? "hero";
      ctx.activeDeskShowcase = { memberId: opts.memberId, preset: nextPreset, yawOffset: 0, pitchOffset: 0 };
      if (ctx.renderer.shadowMap.enabled) ctx.renderer.shadowMap.needsUpdate = true;
    },
    boopMemberDesk(memberId: string) {
      const fx = ctx.desks3d.boopDesk(memberId);
      if (!fx) return;
      ctx.vfx.spawnDeskSparkle(fx.sparkX, fx.sparkY, fx.sparkZ, fx.sparkColor, fx.sparkCount);
      playDeskCustomizeSfx("boop");
    },
    spawnAtDeskIndex(deskIndex: number) {
      if (ctx.activeInterior) exitShop(ctx);
      if (ctx.activeVehicle) dismountVehicle(ctx);
      const desk = ctx.state.desks.find((d) => d.index === deskIndex) ?? ctx.state.desks[0];
      if (!desk) return;
      cancelWalkTargets(ctx);
      ctx.selfAvatar.x = desk.interactX;
      ctx.selfAvatar.y = desk.interactY;
      ctx.selfAvatar.yaw = 0;
      ctx.selfAvatar.facing = "down";
      ctx.selfAvatar.sittingAtDeskUserId = null;
      ctx.selfAvatar.sittingSpot = null;
      ctx.arrivalEndMs = ctx.reducedMotion ? 0 : performance.now() + 1400;
      ctx.orbit.targetYaw = 0.22;
      ctx.orbit.targetPitch = 0.66;
      ctx.orbit.targetDistance = ctx.defaultDist;
      spawnDust(ctx, ctx.selfAvatar.x, ctx.selfAvatar.y, 5);
      broadcastCurrentMove(ctx, true);
    },
    walkToZone(zoneId: string) {
      if (ctx.activeInterior) exitShop(ctx);
      const zone = WORLD_ZONES.find((z) => z.id === zoneId);
      if (!zone) return;
      startOutdoorWalk(ctx, zone.interactPoint.x, zone.interactPoint.y);
    },
    walkToPoint(wx: number, wy: number) {
      if (ctx.activeInterior) exitShop(ctx);
      const cx = Math.max(OUTDOOR_WORLD_BOUNDS.minX + 6, Math.min(OUTDOOR_WORLD_BOUNDS.maxX - 6, wx));
      const cy = Math.max(OUTDOOR_WORLD_BOUNDS.minY + 6, Math.min(OUTDOOR_WORLD_BOUNDS.maxY - 6, wy));
      startOutdoorWalk(ctx, cx, cy);
    },
    teleportToZone(zoneId: string) {
      if (ctx.activeVehicle) dismountVehicle(ctx);
      if (ctx.activeInterior) exitShop(ctx);
      if (ctx.selfAvatar.sittingAtDeskUserId || ctx.selfAvatar.sittingSpot) {
        unseatOutdoorPlayer(ctx);
      }
      const zone = WORLD_ZONES.find((z) => z.id === zoneId);
      if (!zone) return;
      cancelWalkTargets(ctx);
      ctx.selfAvatar.x = zone.interactPoint.x;
      ctx.selfAvatar.y = zone.interactPoint.y;
      ctx.selfAvatar.yaw = 0;
      ctx.selfAvatar.facing = "down";
      ctx.orbit.lookAt.set(
        to3dX(ctx.selfAvatar.x),
        getGroundElevation(ctx.selfAvatar.x, ctx.selfAvatar.y) + 1.05,
        to3dZ(ctx.selfAvatar.y),
      );
      spawnDust(ctx, ctx.selfAvatar.x, ctx.selfAvatar.y, 6);
      placeRipple(ctx, ctx.selfAvatar.x, ctx.selfAvatar.y);
      ctx.lastReportedPosX = ctx.selfAvatar.x;
      ctx.lastReportedPosY = ctx.selfAvatar.y;
      ctx.state.onPlayerPosChange?.({ x: ctx.selfAvatar.x, y: ctx.selfAvatar.y });
      broadcastCurrentMove(ctx, true);
    },
    shootBasketball() {
      if (ctx.activeInterior) return { made: false, points: 2 as const, streak: 0 };
      const px = to3dX(ctx.selfAvatar.x);
      const pz = to3dZ(ctx.selfAvatar.y);
      const hx = to3dX(BASKETBALL_HOOP_POS.x);
      const hz = to3dZ(BASKETBALL_HOOP_POS.y);
      ctx.selfAvatar.yaw = Math.atan2(hx - px, hz - pz);
      triggerJump(ctx);
      const res = ctx.outdoors.shootBasketball(px, pz);
      if (res.made && !ctx.reducedMotion) {
        ctx.vfx.spawnEmoteBurst(hx, 2.52, hz + 0.9, "cheer");
      }
      return res;
    },
    setBasketballPose(pose: BasketballLivePose | null) { handleSetBasketballPose(ctx, pose); },
    setFullCourtFrame(frame) { handleSetFullCourtFrame(ctx, frame); },
    launchKurokoShot(shot: BasketballShotLaunch) { handleLaunchKurokoShot(ctx, shot); },
    finishBasketballMatch() { teardownBasketballArena(ctx); },
    setRacquetFrame(frame) {
      if (frame?.active && !ctx.activeRacquetFrame?.active) {
        if (ctx.activeVehicle) dismountVehicle(ctx);
        if (ctx.selfAvatar.sittingAtDeskUserId || ctx.selfAvatar.sittingSpot) unseatOutdoorPlayer(ctx);
        cancelWalkTargets(ctx);
        ctx.lastRacquetImpactSeq = frame.impactSeq;
        ctx.lastRacquetWallSeq = frame.wallBounceSeq;
        ctx.prevRacquetJumpY = 0;
        ctx.prevRacquetDashT = 0;
        ctx.racquetCameraShake = 0;
      }
      if (!frame?.active && ctx.activeRacquetFrame?.active) {
        ctx.selfAvatar.jumpY = 0;
        ctx.racquetCameraShake = 0;
      }
      syncRacquetHandProp(ctx, frame?.active && frame.sport !== "badminton" ? frame.sport : null);
      handleSetRacquetFrame(ctx, frame);
    },
    startKartRace(config) { if (ctx.activeInterior) exitShop(ctx); startKartRace(ctx, config); },
    restartKartRace(config) { restartKartRace(ctx, config); },
    stopKartRace() { stopKartRace(ctx); },
    setKartControl(patch) {
      if (patch.throttle !== undefined) ctx.kartTouch.throttle = patch.throttle;
      if (patch.brake !== undefined) ctx.kartTouch.brake = patch.brake;
      if (patch.drift !== undefined) ctx.kartTouch.drift = patch.drift;
      if (patch.steer !== undefined) ctx.kartTouch.steer = patch.steer;
      if (patch.useItem !== undefined) ctx.kartTouch.useItem = patch.useItem;
      if (patch.useAbility !== undefined) ctx.kartTouch.useAbility = patch.useAbility;
    },
    ...createFpsHandleMethods(ctx, () => exitShop(ctx)),
    mountMotorcycle(bikeId: string) { if (ctx.activeInterior) exitShop(ctx); mountMotorcycle(ctx, bikeId); },
    boardJeepney(dest: WorldZoneId | "cruise", summonToStopId?: WorldZoneId) {
      if (ctx.activeInterior) exitShop(ctx);
      boardJeepney(ctx, dest, summonToStopId);
    },
    setJeepneyDestination(dest: WorldZoneId | "cruise") { setJeepneyDestination(ctx, dest); },
    cycleJeepneyLivery() { cycleActiveJeepneyLivery(ctx); },
    dismountVehicle() { dismountVehicle(ctx); },
    honkVehicle() { honkActiveVehicle(ctx); },
    setVehicleDriveMode(mode) { setActiveMotorcycleDriveMode(ctx, mode); },
    shiftVehicleGear(delta) { shiftActiveMotorcycleGear(ctx, delta); },
    toggleVehicleShiftAssist() { toggleActiveMotorcycleShiftAssist(ctx); },
    toggleVehicleFeature() { toggleActiveMotorcycleFeature(ctx); },
    toggleVehicleSignal(dir) { toggleActiveMotorcycleSignal(ctx, dir); },
    toggleVehicleHighBeam() { toggleActiveMotorcycleHighBeam(ctx); },
    toggleMotoMontage() { toggleMotoMontage(ctx); },
    nextMotoMontageShot() { nextMotoMontageShot(ctx); },
    toggleMotoMontageMute() { toggleMotoMontageMute(ctx); },
    stopMotoMontage() { stopMotoMontage(ctx, true); },
    getCanvasElement() { return ctx.isDestroyed ? null : ctx.renderer.domElement; },
    spawnCoffeeSteamBurst() { ctx.room.spawnSteam(8); },
    triggerPondSplash() { ctx.outdoors.triggerPondSplash(); },
    triggerNearbyInteract() { triggerNearbyInteract(ctx); },
    zoomBy(delta: number) {
      ctx.arrivalEndMs = 0;
      const maxD = ctx.activeInterior ? ctx.activeInterior.cameraConfig.maxDist : 56;
      const minD = ctx.activeInterior ? ctx.activeInterior.cameraConfig.minDist : 5;
      ctx.orbit.targetDistance = Math.max(minD, Math.min(maxD, ctx.orbit.targetDistance + delta));
    },
    resetCamera() {
      if (ctx.activeInterior) {
        ctx.orbit.targetYaw = 0;
        ctx.orbit.targetPitch = 0.56;
        ctx.orbit.targetDistance = ctx.isCompactDevice
          ? ctx.activeInterior.cameraConfig.compactDist
          : ctx.activeInterior.cameraConfig.defaultDist;
        ctx.fpCam.targetYaw = ctx.interiorPlayer.yaw;
        ctx.fpCam.targetPitch = -0.02;
        return;
      }
      ctx.orbit.targetYaw = 0.22;
      ctx.orbit.targetPitch = 0.68;
      ctx.orbit.targetDistance = ctx.defaultDist;
      ctx.fpCam.targetYaw = ctx.selfAvatar.yaw;
      ctx.fpCam.targetPitch = -0.04;
    },
    capturePostcard(title: string) {
      ctx.renderer.render(ctx.scene, ctx.camera);
      const out = document.createElement("canvas");
      const pad = 28;
      const footer = 56;
      out.width = ctx.renderer.domElement.width + pad * 2;
      out.height = ctx.renderer.domElement.height + pad + footer;
      const canvasCtx = out.getContext("2d");
      if (!canvasCtx) return;
      try {
        canvasCtx.fillStyle = "#FFFDF8";
        canvasCtx.fillRect(0, 0, out.width, out.height);
        canvasCtx.drawImage(ctx.renderer.domElement, pad, pad);
        canvasCtx.fillStyle = "#1E293B";
        canvasCtx.font = `600 ${Math.max(16, Math.round(out.width * 0.018))}px ui-sans-serif, system-ui, sans-serif`;
        canvasCtx.fillText(`${title} · OJT World 3D`, pad, out.height - 20);
        canvasCtx.fillStyle = "#64748B";
        canvasCtx.textAlign = "right";
        canvasCtx.fillText(getManilaClockParts().formatted, out.width - pad, out.height - 20);
        const link = document.createElement("a");
        link.download = "ojt-world-postcard.png";
        link.href = out.toDataURL("image/png");
        link.click();
      } finally { out.width = 0; out.height = 0; }
    },
    getLiveBroadcastSnapshot() {
      return {
        ...buildCurrentMovePayload(ctx, false),
        style: ctx.state.selfStyle,
      };
    },
  };
  return handle;
}

export function updateEngineState(ctx: EngineContext, next: World3DEngineState) {
  const prevMood = ctx.state.skyMood;
  const prevSoundscape = ctx.state.soundscape;
  const prevQuality = ctx.state.renderSettings.quality;
  const prevCorkCount = ctx.state.corkboardCount;
  const prevUnread = ctx.state.unreadNotificationsCount;
  const prevPending = ctx.state.pendingReviewCount;
  const prevDesks = ctx.state.desks;
  const prevMembers = ctx.state.members;
  const prevActivity = ctx.state.selfActivity ?? null;
  const wasModalOpen = ctx.state.isModalOpen;
  const wasOccluded = Boolean(ctx.state.isBackgroundOccluded);
  ctx.state = next;
  ctx.selfAvatar.style = next.selfStyle;

  if (next.soundscape !== prevSoundscape) ctx.outdoors.setRaining(next.soundscape === "rain");
  if (next.isModalOpen && !wasModalOpen) clearTransientInputs(ctx);
  if (wasOccluded && !next.isBackgroundOccluded) ctx.lastRenderMs = 0;
  if ((next.selfActivity ?? null) !== prevActivity) broadcastCurrentMove(ctx, true);
  if (next.desks !== prevDesks) {
    ctx.hitboxGrid = buildWorldHitboxGrid(next.desks);
    ctx.outdoorPathfinder = new WorldPathfinder(ctx.hitboxGrid, OUTDOOR_WORLD_BOUNDS, 28, AVATAR_RADIUS);
  }
  if (next.members !== prevMembers) {
    const prevById = new Map(prevMembers.map((m) => [m.id, m]));
    let deskGeomChanged = false;
    for (const m of next.members) {
      const prev = prevById.get(m.id);
      if (!prev || prev.deskStyle !== m.deskStyle) {
        const fx = ctx.desks3d.updateDeskStyle(m.id, m.deskStyle, m.shiftStatus);
        if (fx && prev) ctx.vfx.spawnDeskSparkle(fx.sparkX, fx.sparkY, fx.sparkZ, fx.sparkColor, fx.sparkCount);
        deskGeomChanged = true;
      } else if (prev.shiftStatus !== m.shiftStatus) {
        ctx.desks3d.updateDeskStatus(m.id, m.shiftStatus);
      }
    }
    if (deskGeomChanged && ctx.renderer.shadowMap.enabled) {
      ctx.renderer.shadowMap.needsUpdate = true;
    }
  }
  if (next.unreadNotificationsCount !== prevUnread) ctx.outdoors.setMailboxUnread(next.unreadNotificationsCount > 0);
  if (next.pendingReviewCount !== prevPending) ctx.room.reviewBeacon.visible = next.isAdmin && next.pendingReviewCount > 0;
  if (next.renderSettings.quality !== prevQuality) {
    if (ctx.pendingQualityRafId !== 0) window.cancelAnimationFrame(ctx.pendingQualityRafId);
    const targetQuality = next.renderSettings.quality;
    const targetMood = next.skyMood;
    ctx.pendingQualityRafId = window.requestAnimationFrame(() => {
      ctx.pendingQualityRafId = 0;
      if (ctx.isDestroyed) return;
      applyRenderQuality(ctx, targetQuality);
      if (ctx.activeInterior) applyInteriorLighting(ctx, ctx.activeInterior, true);
      else applySkyMood(ctx, targetMood, true);
    });
  } else if (next.skyMood !== prevMood) {
    if (ctx.activeInterior) ctx.currentSky = getSkyPalette(next.skyMood);
    else applySkyMood(ctx, next.skyMood, true, true);
  }
  if (next.corkboardCount !== prevCorkCount) ctx.room.syncCorkCount(next.corkboardCount);
}

export function destroyEngine(
  ctx: EngineContext,
  teardown: {
    detachInputs: () => void;
    resizeObserver: ResizeObserver;
    intersectionObserver: IntersectionObserver;
    handleVisibilityChange: () => void;
  },
) {
  ctx.isDestroyed = true;
  ctx.interiorLoadToken += 1;
  window.cancelAnimationFrame(ctx.rafId);
  if (ctx.pendingQualityRafId !== 0) {
    window.cancelAnimationFrame(ctx.pendingQualityRafId);
    ctx.pendingQualityRafId = 0;
  }
  document.removeEventListener("visibilitychange", teardown.handleVisibilityChange);
  teardown.resizeObserver.disconnect();
  teardown.intersectionObserver.disconnect();
  teardown.detachInputs();
  ctx.projector.dispose();

  endShowcase(ctx);
  clearRacquetHandProp(ctx);
  teardownInterior(ctx);
  ctx.sunLight.shadow.dispose();
  ctx.envCache.dispose();
  ctx.vfx.dispose();
  ctx.townNpcs.dispose();
  stopKartRace(ctx);
  teardownBasketballArena(ctx);
  teardownBadmintonArena(ctx);
  stopFpsMatch(ctx);
  stopMotoMontage(ctx, false);
  stopMotoAudio();
  stopPandesalAudio();
  for (const rig of ctx.avatarRigs.values()) rig.dispose();
  ctx.avatarRigs.clear();
  for (const entry of ctx.remoteBikeMeshes.values()) {
    disposeObject3DTree(ctx.three, entry.built.group);
  }
  ctx.remoteBikeMeshes.clear();
  ctx.avatarKit.dispose();

  // Deduplicated exhaustive VRAM sweep (handles Mesh + InstancedMesh + emissiveMap!)
  disposeObject3DTree(ctx.three, ctx.scene, false);

  ctx.renderer.dispose();
  ctx.renderer.domElement.remove();
}
