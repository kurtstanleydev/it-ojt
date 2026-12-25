import { playMotoHornSfx, playMotoHumpThumpSfx, playMotoStarterSfx, playSignalTickSfx, playTireSkidSfx, stopMotoAudio } from "@/lib/world/audio/moto-audio-engine";
import { stopMotoMontage } from "@/lib/world/engine/engine-moto-montage";
import { cancelWalkTargets, spawnDust } from "@/lib/world/engine/engine-path-trail";
import { endShowcase } from "@/lib/world/engine/engine-props";
import { broadcastCurrentMove } from "@/lib/world/engine/engine-remote-avatars";
import { unseatOutdoorPlayer } from "@/lib/world/engine/engine-stations";
import type { ActiveVehicleState, EngineContext } from "@/lib/world/engine/engine-types";
import { cycleActiveJeepneyLivery, emitVehicleHudState, setActiveMotorcycleDriveMode, shiftActiveMotorcycleGear, syncActiveMotorcycleAudio, toggleActiveMotorcycleFeature, toggleActiveMotorcycleHighBeam, toggleActiveMotorcycleShiftAssist, toggleActiveMotorcycleSignal } from "@/lib/world/engine/engine-vehicle-hud";
import { AVATAR_RADIUS, PETRO_STATION_POS, resolveAvatarMovement, type JeepneyRouteStop, type NearbyInteractable } from "@/lib/world/layout";
import { MOTORCYCLE_MODEL_SPECS } from "@/lib/world/outdoors/street-motorcycles";
import { hideMotoUnderglow, stepMotorcycleGrindExtras } from "@/lib/world/outdoors/moto-underglow";
import { triggerWorldHaptic } from "@/lib/world/game-feel";
import { playVehicleHornSfx, playWorldChime } from "@/lib/world/sfx";
import { from3dX, from3dZ, SCALE_3D, to3dX, to3dZ } from "@/lib/world/three-room";
import type { WorldZoneId } from "@/lib/world/types";
import { createInitialMotoDrivetrain, MOTO_DRIVETRAIN_SPECS, stepMotoDrivetrain } from "@/lib/world/vehicles/motorcycle-physics";
import { resolveRidingMotorcycleCollisions } from "@/lib/world/vehicles/vehicle-hitboxes";
import { createHumpSuspensionState, stepVehicleHumpSuspension } from "@/lib/world/vehicles/speed-hump-physics";

export {
  cycleActiveJeepneyLivery,
  emitVehicleHudState,
  setActiveMotorcycleDriveMode,
  shiftActiveMotorcycleGear,
  toggleActiveMotorcycleFeature,
  toggleActiveMotorcycleHighBeam,
  toggleActiveMotorcycleShiftAssist,
  toggleActiveMotorcycleSignal,
};

export function mountMotorcycle(ctx: EngineContext, bikeId: string): boolean {
  if (ctx.activeInterior || ctx.activeBasketballPose) return false;
  if (ctx.activeVehicle) dismountVehicle(ctx);
  if (ctx.selfAvatar.sittingAtDeskUserId || ctx.selfAvatar.sittingSpot) {
    unseatOutdoorPlayer(ctx);
  }
  endShowcase(ctx);
  cancelWalkTargets(ctx);

  const claimed = ctx.outdoors.claimMotorcycle(bikeId);
  if (!claimed) return false;

  const drivetrain = createInitialMotoDrivetrain(claimed.model);
  ctx.selfAvatar.x = claimed.wx;
  ctx.selfAvatar.y = claimed.wy;
  ctx.selfAvatar.yaw = claimed.yaw;
  ctx.selfAvatar.isMoving = false;
  ctx.fpCam.yaw = claimed.yaw;
  ctx.fpCam.targetYaw = claimed.yaw;
  ctx.fpCam.pitch = -0.05;
  ctx.fpCam.targetPitch = -0.05;
  ctx.selfAvatar.chatText =
    claimed.model === "sportsbike"
      ? "R15M started! WASD drive, SPACE drift, E/Q shift, V POV!"
      : claimed.model === "tricycle"
        ? "Sakay na! OJT-TODA 125! WASD drive, H Pot-Pot horn, V POV!"
        : `Riding ${claimed.displayName}! SPACE to drift-brake, V for POV!`;
  ctx.selfAvatar.chatExpiresAt = Date.now() + 4000;

  const active: ActiveVehicleState = {
    kind: "motorcycle",
    bikeId: claimed.id,
    model: claimed.model,
    entry: claimed,
    drivetrain,
    humpState: createHumpSuspensionState(),
    prevSignalBlink: false,
    lastSkidMs: 0,
  };
  ctx.activeVehicle = active;
  playMotoStarterSfx(MOTO_DRIVETRAIN_SPECS[claimed.model].starterType);
  spawnDust(ctx, claimed.wx, claimed.wy, 4);
  emitVehicleHudState(ctx, true);
  broadcastCurrentMove(ctx, true);
  return true;
}

export function boardJeepney(
  ctx: EngineContext,
  dest: WorldZoneId | "cruise",
  summonToStopId?: WorldZoneId,
): void {
  if (ctx.activeInterior || ctx.activeBasketballPose) return;
  if (ctx.activeVehicle?.kind === "motorcycle") dismountVehicle(ctx);
  if (ctx.selfAvatar.sittingAtDeskUserId || ctx.selfAvatar.sittingSpot) {
    unseatOutdoorPlayer(ctx);
  }
  endShowcase(ctx);
  cancelWalkTargets(ctx);

  const jeepState = ctx.outdoors.boardJeepney(dest, summonToStopId);
  ctx.activeVehicle = { kind: "jeepney", destinationId: jeepState.destinationId };
  ctx.selfAvatar.x = jeepState.wx;
  ctx.selfAvatar.y = jeepState.wy;
  ctx.selfAvatar.yaw = jeepState.yaw;
  ctx.selfAvatar.isMoving = false;
  ctx.selfAvatar.chatText =
    dest === "cruise"
      ? "Sakay na! Bayan Ring Cruise!"
      : `Bayad po! Going to ${jeepState.destinationLabel ?? "destination"}!`;
  ctx.selfAvatar.chatExpiresAt = Date.now() + 4200;
  playVehicleHornSfx("jeep");
  emitVehicleHudState(ctx, true);
  broadcastCurrentMove(ctx, true);
}

export function setJeepneyDestination(ctx: EngineContext, dest: WorldZoneId | "cruise"): void {
  if (ctx.activeVehicle?.kind !== "jeepney") {
    boardJeepney(ctx, dest);
    return;
  }
  const st = ctx.outdoors.setJeepneyDestination(dest);
  ctx.activeVehicle.destinationId = st.destinationId;
  ctx.selfAvatar.chatText =
    dest === "cruise"
      ? "Cruising the Bayan Ring!"
      : `Para next at ${st.destinationLabel ?? "stop"}!`;
  ctx.selfAvatar.chatExpiresAt = Date.now() + 3400;
  playWorldChime(680);
  emitVehicleHudState(ctx, true);
}

export function dismountVehicle(
  ctx: EngineContext,
  overrideDrop?: { wx: number; wy: number; message?: string },
): void {
  const v = ctx.activeVehicle;
  if (!v) return;
  stopMotoMontage(ctx, false);
  cancelWalkTargets(ctx);
  stopMotoAudio();
  ctx.virtualThrottle = 0; ctx.virtualBrake = 0; ctx.virtualDrift = 0; ctx.virtualSteer = 0;

  if (v.kind === "motorcycle") {
    const bikeX = ctx.selfAvatar.x;
    const bikeY = ctx.selfAvatar.y;
    const bikeYaw = ctx.selfAvatar.yaw;
    ctx.outdoors.parkMotorcycle(v.bikeId, bikeX, bikeY, bikeYaw);

    const sideDx = Math.cos(bikeYaw) * 44;
    const sideDy = -Math.sin(bikeYaw) * 44;
    const safe = resolveAvatarMovement(bikeX, bikeY, sideDx, sideDy, ctx.hitboxGrid);
    ctx.selfAvatar.x = safe.x;
    ctx.selfAvatar.y = safe.y;
    ctx.selfAvatar.isMoving = false;
    ctx.selfAvatar.chatText = `Parked ${v.entry.displayName}`;
    ctx.selfAvatar.chatExpiresAt = Date.now() + 2800;
    hideMotoUnderglow(v.entry.rig.group);
    ctx.activeVehicle = null;
    playWorldChime(560);
    spawnDust(ctx, safe.x, safe.y, 4);
    emitVehicleHudState(ctx, true);
    broadcastCurrentMove(ctx, true);
    return;
  }

  const drop = overrideDrop ?? ctx.outdoors.alightJeepney();
  const safe = resolveAvatarMovement(drop.wx, drop.wy, 0, 0, ctx.hitboxGrid);
  ctx.selfAvatar.x = safe.x;
  ctx.selfAvatar.y = safe.y;
  ctx.selfAvatar.isMoving = false;
  ctx.selfAvatar.chatText = overrideDrop?.message ?? "Para po! Salamat Boss!";
  ctx.selfAvatar.chatExpiresAt = Date.now() + 3800;
  ctx.activeVehicle = null;
  playWorldChime(780);
  spawnDust(ctx, safe.x, safe.y, 5);
  emitVehicleHudState(ctx, true);
  broadcastCurrentMove(ctx, true);
}

export function handleJeepneyArrival(ctx: EngineContext, stop: JeepneyRouteStop): void {
  if (ctx.activeVehicle?.kind !== "jeepney") return;
  dismountVehicle(ctx, {
    wx: stop.dropX,
    wy: stop.dropY,
    message: `Para po! Arrived at ${stop.label}!`,
  });
}

export function honkActiveVehicle(ctx: EngineContext): void {
  const v = ctx.activeVehicle;
  if (!v) return;
  if (v.kind === "motorcycle") {
    playMotoHornSfx(v.model);
    ctx.selfAvatar.chatText = v.model === "tricycle" ? "Pot-pot! Special trip!" : "Beep beep!";
  } else {
    playVehicleHornSfx("jeep");
    ctx.selfAvatar.chatText = "Pot-pot! Bayan Jeepney!";
  }
  ctx.selfAvatar.chatExpiresAt = Date.now() + 2200;
  triggerWorldHaptic("horn", ctx.reducedMotion);
  ctx.outdoors.reactToPlayerHorn(to3dX(ctx.selfAvatar.x), to3dZ(ctx.selfAvatar.y));
}

export function findNearestVehicleInteractable(ctx: EngineContext): NearbyInteractable | null {
  if (ctx.activeInterior || ctx.activeVehicle || ctx.activeBasketballPose) return null;
  const px = ctx.selfAvatar.x;
  const py = ctx.selfAvatar.y;
  let best: NearbyInteractable | null = null;

  for (const bike of ctx.outdoors.getRideableBikes()) {
    if (bike.claimed) continue;
    let d = Math.hypot(px - bike.wx, py - bike.wy);
    if (bike.model === "tricycle") {
      const scD = Math.hypot(px - (bike.wx - 33 * Math.cos(bike.yaw)), py - (bike.wy + 33 * Math.sin(bike.yaw)));
      if (scD < d) d = scD;
    }
    if (d <= 92 && (!best || d < best.dist)) {
      best = {
        kind: "bike",
        id: bike.id,
        label: `Ride ${bike.displayName}`,
        hint: MOTORCYCLE_MODEL_SPECS[bike.model].category,
        dist: d,
      };
    }
  }

  const jeep = ctx.outdoors.getJeepneyState();
  const jd = Math.hypot(px - jeep.wx, py - jeep.wy);
  if (jd <= 152 && (!best || jd < best.dist)) {
    best = {
      kind: "jeepney",
      id: "bayan-jeepney",
      label: "Board BAYAN Jeepney",
      hint: "Ride Ring Route",
      dist: jd,
    };
  }
  return best;
}

/**
 * Steps realistic motorcycle controls (WASD + SPACE handbrake drift + mobile pedals),
 * oriented 2-circle vehicle hitboxes, Petro-OJT auto-refuel, 3D visuals & acoustic engine synth!
 */
export function stepActiveVehicleSim(
  ctx: EngineContext,
  dt: number,
  nowMs: number,
  vx: number,
  vy: number,
  mag: number,
): boolean {
  const v = ctx.activeVehicle;
  if (!v) return false;
  const { selfAvatar } = ctx;

  if (v.kind === "jeepney") {
    const j = ctx.outdoors.getJeepneyState();
    const cosY = Math.cos(j.yaw);
    const sinY = Math.sin(j.yaw);
    const worldX3 = j.x3d - 0.42 * cosY - 0.34 * sinY;
    const worldZ3 = j.z3d + 0.42 * sinY - 0.34 * cosY;
    selfAvatar.x = from3dX(worldX3);
    selfAvatar.y = from3dZ(worldZ3);
    selfAvatar.yaw = j.yaw + Math.PI * 0.5;
    selfAvatar.isMoving = false;
    ctx.currentNearby = null;
    if (ctx.lastNearbyKey !== "") {
      ctx.lastNearbyKey = "";
      ctx.state.onNearbyChange(null);
    }
    if (ctx.state.onPlayerPosChange && nowMs - ctx.lastReportedPosMs >= 160) {
      ctx.lastReportedPosX = selfAvatar.x;
      ctx.lastReportedPosY = selfAvatar.y;
      ctx.lastReportedPosMs = nowMs;
      ctx.state.onPlayerPosChange({ x: selfAvatar.x, y: selfAvatar.y });
    }
    emitVehicleHudState(ctx);
    broadcastCurrentMove(ctx, false);
    return true;
  }

  const k = ctx.keys;
  let throttle = Math.max(k.has("w") || k.has("arrowup") ? 1 : 0, ctx.virtualThrottle);
  let brake = Math.max(k.has("s") || k.has("arrowdown") ? 1 : 0, ctx.virtualBrake);
  const driftBrake = Math.max(k.has(" ") ? 1 : 0, ctx.virtualDrift);
  const bomba = Math.max(k.has("b") ? 1 : 0, ctx.virtualBomba);
  const keySteer = (k.has("a") || k.has("arrowleft") ? 1 : 0) - (k.has("d") || k.has("arrowright") ? 1 : 0);
  let steer = Math.max(-1, Math.min(1, keySteer + ctx.virtualSteer));

  // Fallback for minimap click-to-drive only if no keyboard/pedal input is pressed
  if (throttle === 0 && brake === 0 && driftBrake === 0 && bomba === 0 && Math.abs(steer) < 0.05 && ctx.walkTarget && mag > 0.08) {
    const desiredYaw = Math.atan2(vx, vy);
    let diff = desiredYaw - selfAvatar.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    steer = Math.max(-1, Math.min(1, diff * 1.4));
    if (Math.abs(diff) > Math.PI * 0.72 && v.drivetrain.speedKph > 12) brake = 0.85;
    else throttle = Math.min(1, mag);
  }

  const d = v.drivetrain;
  const prevX = selfAvatar.x;
  const prevY = selfAvatar.y;
  const stepRes = stepMotoDrivetrain(d, { throttle, brake, driftBrake, bomba, steer, dt, nowMs, yawDeltaRad: 0 });
  if (bomba > 0.1) {
    ctx.sprintDustAcc += dt;
    if (ctx.sprintDustAcc > 0.09) {
      ctx.sprintDustAcc = 0;
      spawnDust(ctx, selfAvatar.x - Math.sin(selfAvatar.yaw) * 28, selfAvatar.y - Math.cos(selfAvatar.yaw) * 28, 1);
    }
    if (nowMs - v.lastSkidMs > 1300) {
      v.lastSkidMs = nowMs;
      ctx.outdoors.reactToPlayerHorn(to3dX(selfAvatar.x), to3dZ(selfAvatar.y));
    }
  }
  if (stepRes.hardBraking && nowMs - v.lastSkidMs > 380) {
    v.lastSkidMs = nowMs;
    playTireSkidSfx();
    spawnDust(ctx, selfAvatar.x, selfAvatar.y, 2);
  }

  const yawDelta = stepRes.steerRateRad * dt;
  selfAvatar.yaw += yawDelta;
  // Lock First-Person helmet & 3rd-person chase camera 1:1 with motorcycle turns (zero turn lag!)
  if (Math.abs(yawDelta) > 1e-6) {
    ctx.fpCam.targetYaw += yawDelta;
    ctx.fpCam.yaw += yawDelta;
    if (!ctx.dragState && (ctx.state.cameraMode === "follow" || ctx.state.cameraMode === "close")) {
      ctx.orbit.targetYaw += yawDelta * 0.92;
      ctx.orbit.yaw += yawDelta * 0.72;
    }
  }
  if (d.turnSignal === "left" || d.turnSignal === "right") {
    d.signalTurnAccum += Math.abs(yawDelta);
    if (d.signalTurnAccum > 1.35 && Math.abs(steer) < 0.15) {
      d.turnSignal = "off";
      d.signalTurnAccum = 0;
    }
  }
  if (d.signalBlinkOn !== v.prevSignalBlink) {
    v.prevSignalBlink = d.signalBlinkOn;
    if (d.turnSignal !== "off") playSignalTickSfx(d.signalBlinkOn);
  }

  const worldSpd = stepRes.worldSpeedPx;
  if (Math.abs(worldSpd) > 2) {
    // Drift slip angle slides travel vector sideways while chassis counter-steers!
    const travelYaw = selfAvatar.yaw - d.driftAngle * 0.62;
    const moveDx = Math.sin(travelYaw) * worldSpd * dt;
    const moveDy = Math.cos(travelYaw) * worldSpd * dt;

    const coll = resolveRidingMotorcycleCollisions(
      selfAvatar.x, selfAvatar.y, moveDx, moveDy, selfAvatar.yaw, v.bikeId,
      ctx.hitboxGrid, ctx.outdoors.getRideableBikes(), ctx.outdoors.getRoamingMotoObstacles(),
      ctx.outdoors.getJeepneyState(), ctx.outdoors.getExtraJeepObstacles(),
      ctx.townNpcs.getNpcObstacles(), v.model === "tricycle",
    );

    const movedDist = Math.hypot(coll.x - selfAvatar.x, coll.y - selfAvatar.y);
    selfAvatar.x = coll.x;
    selfAvatar.y = coll.y;
    selfAvatar.isMoving = movedDist > 0.35;

    if (coll.hitVehicle || coll.hitWorld) {
      const impactDrop = coll.hitVehicle ? 0.56 : 0.72;
      if (d.speedKph > 24 && nowMs - v.lastSkidMs > 450) {
        v.lastSkidMs = nowMs;
        playTireSkidSfx();
        triggerWorldHaptic("bump", ctx.reducedMotion);
        ctx.vehicleBumpShake = Math.max(ctx.vehicleBumpShake, coll.hitVehicle ? 0.24 : 0.16);
        spawnDust(ctx, selfAvatar.x, selfAvatar.y, 3);
        if (coll.hitVehicle) ctx.outdoors.reactToPlayerHorn(to3dX(selfAvatar.x), to3dZ(selfAvatar.y));
      }
      d.speedKph *= impactDrop;
    }

    // Track Mode Lap Trigger when crossing Petro-OJT North Expressway line (x=1600, y < -700)
    if (
      d.rideMode === "TRACK" &&
      selfAvatar.y < -700 &&
      ((prevX < 1600 && selfAvatar.x >= 1600) || (prevX > 1600 && selfAvatar.x <= 1600)) &&
      d.lapSec > 10
    ) {
      if (d.bestLapSec === null || d.lapSec < d.bestLapSec) {
        d.bestLapSec = d.lapSec;
      }
      ctx.selfAvatar.chatText = `Lap ${d.lapSec.toFixed(1)}s! Best ${d.bestLapSec.toFixed(1)}s`;
      ctx.selfAvatar.chatExpiresAt = Date.now() + 3400;
      d.lapSec = 0;
      playWorldChime(880);
    }

    const spin = dt * worldSpd * SCALE_3D * 4.2;
    v.entry.rig.frontWheel.rotation.x += spin;
    v.entry.rig.rearWheel.rotation.x += spin;
    if (d.isDrifting || d.speedKph > 52) {
      ctx.sprintDustAcc += dt;
      const interval = d.isDrifting ? 0.045 : 0.12;
      if (ctx.sprintDustAcc > interval) {
        ctx.sprintDustAcc = 0;
        spawnDust(ctx, selfAvatar.x, selfAvatar.y, d.isDrifting ? 2 : 1);
      }
    }
    const sinY = Math.sin(selfAvatar.yaw);
    const cosY = Math.cos(selfAvatar.yaw);
    selfAvatar.facing = Math.abs(sinY) > Math.abs(cosY) ? (sinY > 0 ? "right" : "left") : cosY > 0 ? "down" : "up";
    broadcastCurrentMove(ctx, false, Math.sin(travelYaw) * worldSpd, Math.cos(travelYaw) * worldSpd);
  } else {
    const push = resolveRidingMotorcycleCollisions(
      selfAvatar.x, selfAvatar.y, 0, 0, selfAvatar.yaw, v.bikeId,
      ctx.hitboxGrid, ctx.outdoors.getRideableBikes(), ctx.outdoors.getRoamingMotoObstacles(),
      ctx.outdoors.getJeepneyState(), ctx.outdoors.getExtraJeepObstacles(),
      ctx.townNpcs.getNpcObstacles(), v.model === "tricycle",
    );
    if (push.hitVehicle) { selfAvatar.x = push.x; selfAvatar.y = push.y; }
    if (selfAvatar.isMoving) {
      selfAvatar.isMoving = false;
      broadcastCurrentMove(ctx, true);
    }
  }

  // Petro-OJT 24/7 Gas Station Auto-Refuel when pulling slowly into fuel pumps!
  if (
    d.fuelPct < 96 &&
    Math.abs(d.speedKph) < 18 &&
    Math.hypot(selfAvatar.x - PETRO_STATION_POS.x, selfAvatar.y - (PETRO_STATION_POS.y - 45)) < 175
  ) {
    d.fuelPct = 100;
    ctx.selfAvatar.chatText = "Full tank 100% at Petro-OJT!";
    ctx.selfAvatar.chatExpiresAt = Date.now() + 3200;
    playWorldChime(820);
  }

  const humpRes = stepVehicleHumpSuspension(
    v.humpState, selfAvatar.x, selfAvatar.y, selfAvatar.yaw, d.speedKph, dt, nowMs,
    v.model === "tricycle" ? 26 : 22,
  );
  if (humpRes.speedScrubMult < 0.999) d.speedKph *= humpRes.speedScrubMult;
  if (humpRes.frontHit || humpRes.rearHit) {
    playMotoHumpThumpSfx(humpRes.impactIntensity, humpRes.rearHit && !humpRes.frontHit);
    triggerWorldHaptic(humpRes.impactIntensity > 0.42 ? "bump" : "tap", ctx.reducedMotion);
    if (humpRes.impactIntensity > 0.35) {
      ctx.vehicleBumpShake = Math.max(ctx.vehicleBumpShake, humpRes.impactIntensity * 0.2);
      spawnDust(ctx, selfAvatar.x, selfAvatar.y, 1);
    }
  }

  const bx = to3dX(selfAvatar.x);
  const bz = to3dZ(selfAvatar.y);
  v.entry.wx = selfAvatar.x; v.entry.wy = selfAvatar.y; v.entry.yaw = selfAvatar.yaw;
  const rig = v.entry.rig;
  rig.group.position.set(bx, humpRes.elevationY, bz);
  rig.group.rotation.y = selfAvatar.yaw + d.driftAngle * 0.45;
  rig.frontForkPivot.rotation.y = d.steerAngle;
  rig.bodyPivot.rotation.z = v.model === "tricycle" ? d.leanAngle * 0.14 : d.leanAngle;
  rig.bodyPivot.rotation.x = -d.pitchAngle - humpRes.pitchRad;
  rig.bodyPivot.position.y =
    !ctx.reducedMotion && bomba > 0.1
      ? Math.sin(nowMs * 0.11) * 0.014
      : !ctx.reducedMotion && Math.abs(d.speedKph) > 3
        ? Math.abs(Math.sin(nowMs * 0.025)) * (0.008 + (Math.abs(d.speedKph) / 145) * 0.01)
        : !ctx.reducedMotion && !d.issStandby
          ? Math.sin(nowMs * 0.04) * 0.003
          : 0;
  rig.taillightMat.emissiveIntensity = d.braking ? 3.4 : 0.65;
  rig.headlightMat.emissiveIntensity = d.highBeam ? 3.6 : ctx.currentSky.isNight ? 2.2 : 1.1;
  const showBeam = d.highBeam || ctx.currentSky.isNight || ctx.currentSky.phase === "uwian";
  rig.headlightBeamMesh.visible = showBeam;
  if (showBeam) {
    rig.headlightBeamMat.opacity = d.highBeam ? 0.68 : ctx.currentSky.isNight ? 0.42 : 0.24;
    rig.headlightBeamMesh.scale.set(d.highBeam ? 1.35 : 1, d.highBeam ? 1.55 : 1, 1);
  }
  const leftLit = (d.turnSignal === "left" || d.turnSignal === "hazard") && d.signalBlinkOn;
  const rightLit = (d.turnSignal === "right" || d.turnSignal === "hazard") && d.signalBlinkOn;
  rig.leftSignalMat.emissiveIntensity = leftLit ? 3.2 : 0.1;
  rig.rightSignalMat.emissiveIntensity = rightLit ? 3.2 : 0.1;
  stepMotorcycleGrindExtras(ctx.three, rig.group, ctx.currentSky.isNight, prevX, prevY, selfAvatar.x, selfAvatar.y, d.speedKph, nowMs);

  syncActiveMotorcycleAudio(ctx, stepRes);

  ctx.currentNearby = null;
  if (ctx.lastNearbyKey !== "") {
    ctx.lastNearbyKey = "";
    ctx.state.onNearbyChange(null);
  }
  if (
    ctx.state.onPlayerPosChange &&
    nowMs - ctx.lastReportedPosMs >= 140 &&
    Math.hypot(selfAvatar.x - ctx.lastReportedPosX, selfAvatar.y - ctx.lastReportedPosY) >= AVATAR_RADIUS * 0.6
  ) {
    ctx.lastReportedPosX = selfAvatar.x;
    ctx.lastReportedPosY = selfAvatar.y;
    ctx.lastReportedPosMs = nowMs;
    ctx.state.onPlayerPosChange({ x: selfAvatar.x, y: selfAvatar.y });
  }
  emitVehicleHudState(ctx);
  return true;
}
