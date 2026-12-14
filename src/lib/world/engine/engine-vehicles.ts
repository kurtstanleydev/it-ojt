import {
  playMotoShiftPopSfx,
  playMotoStarterSfx,
  playSignalTickSfx,
  playTireSkidSfx,
  stopMotoAudio,
  updateMotoAudio,
} from "@/lib/world/audio/moto-audio-engine";
import { cancelWalkTargets, spawnDust } from "@/lib/world/engine/engine-path-trail";
import { endShowcase } from "@/lib/world/engine/engine-props";
import { unseatOutdoorPlayer } from "@/lib/world/engine/engine-stations";
import type { ActiveVehicleState, EngineContext } from "@/lib/world/engine/engine-types";
import {
  emitVehicleHudState,
  shiftActiveMotorcycleGear,
  toggleActiveMotorcycleFeature,
  toggleActiveMotorcycleHighBeam,
  toggleActiveMotorcycleShiftAssist,
  toggleActiveMotorcycleSignal,
} from "@/lib/world/engine/engine-vehicle-hud";
import {
  AVATAR_RADIUS,
  resolveAvatarMovement,
  type JeepneyRouteStop,
  type NearbyInteractable,
} from "@/lib/world/layout";
import { MOTORCYCLE_MODEL_SPECS } from "@/lib/world/outdoors/street-motorcycles";
import { playVehicleHornSfx, playWorldChime } from "@/lib/world/sfx";
import { from3dX, from3dZ, SCALE_3D, to3dX, to3dZ } from "@/lib/world/three-room";
import type { WorldZoneId } from "@/lib/world/types";
import {
  createInitialMotoDrivetrain,
  MOTO_DRIVETRAIN_SPECS,
  stepMotoDrivetrain,
} from "@/lib/world/vehicles/motorcycle-physics";

export {
  emitVehicleHudState,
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
  ctx.selfAvatar.chatText =
    claimed.model === "sportsbike"
      ? "R15M started! E/Q to shift 6-speed!"
      : `Riding ${claimed.displayName}!`;
  ctx.selfAvatar.chatExpiresAt = Date.now() + 3800;

  const active: ActiveVehicleState = {
    kind: "motorcycle",
    bikeId: claimed.id,
    model: claimed.model,
    entry: claimed,
    drivetrain,
    prevSignalBlink: false,
    lastSkidMs: 0,
  };
  ctx.activeVehicle = active;
  playMotoStarterSfx(claimed.model === "pcx" || claimed.model === "click160");
  spawnDust(ctx, claimed.wx, claimed.wy, 4);
  emitVehicleHudState(ctx, true);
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
  cancelWalkTargets(ctx);
  stopMotoAudio();

  if (v.kind === "motorcycle") {
    const bikeX = ctx.selfAvatar.x;
    const bikeY = ctx.selfAvatar.y;
    const bikeYaw = ctx.selfAvatar.yaw;
    ctx.outdoors.parkMotorcycle(v.bikeId, bikeX, bikeY, bikeYaw);

    const sideDx = Math.cos(bikeYaw) * 34;
    const sideDy = -Math.sin(bikeYaw) * 34;
    const safe = resolveAvatarMovement(bikeX, bikeY, sideDx, sideDy, ctx.hitboxGrid);
    ctx.selfAvatar.x = safe.x;
    ctx.selfAvatar.y = safe.y;
    ctx.selfAvatar.isMoving = false;
    ctx.selfAvatar.chatText = `Parked ${v.entry.displayName}`;
    ctx.selfAvatar.chatExpiresAt = Date.now() + 2800;
    ctx.activeVehicle = null;
    playWorldChime(560);
    spawnDust(ctx, safe.x, safe.y, 4);
    emitVehicleHudState(ctx, true);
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
    playVehicleHornSfx("moto");
    ctx.selfAvatar.chatText = "Beep beep!";
  } else {
    playVehicleHornSfx("jeep");
    ctx.selfAvatar.chatText = "Pot-pot! Bayan Jeepney!";
  }
  ctx.selfAvatar.chatExpiresAt = Date.now() + 2200;
  ctx.outdoors.reactToPlayerHorn(to3dX(ctx.selfAvatar.x), to3dZ(ctx.selfAvatar.y));
}

export function findNearestVehicleInteractable(ctx: EngineContext): NearbyInteractable | null {
  if (ctx.activeInterior || ctx.activeVehicle || ctx.activeBasketballPose) return null;
  const px = ctx.selfAvatar.x;
  const py = ctx.selfAvatar.y;
  let best: NearbyInteractable | null = null;

  for (const bike of ctx.outdoors.getRideableBikes()) {
    if (bike.claimed) continue;
    const d = Math.hypot(px - bike.wx, py - bike.wy);
    if (d <= 84 && (!best || d < best.dist)) {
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
  if (jd <= 148 && (!best || jd < best.dist)) {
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
 * Steps realistic motorcycle throttle/brake/handlebar steering, 6-speed/CVT/YECVT drivetrain,
 * dynamic vehicle bump hitboxes, 3D fork steering, suspension pitch & engine synth audio!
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
    return true;
  }

  const k = ctx.keys;
  let throttle = k.has("w") || k.has("arrowup") ? 1 : 0;
  let brake = k.has("s") || k.has("arrowdown") ? 1 : 0;
  let steer = (k.has("a") || k.has("arrowleft") ? 1 : 0) - (k.has("d") || k.has("arrowright") ? 1 : 0);

  if (throttle === 0 && brake === 0 && steer === 0 && mag > 0.08) {
    const desiredYaw = Math.atan2(vx, vy);
    let diff = desiredYaw - selfAvatar.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    steer = Math.max(-1, Math.min(1, diff * 1.4));
    if (Math.abs(diff) > Math.PI * 0.72 && v.drivetrain.speedKph > 12) brake = 0.85;
    else throttle = Math.min(1, mag);
  }

  const d = v.drivetrain;
  const stepRes = stepMotoDrivetrain(d, { throttle, brake, steer, dt, nowMs, yawDeltaRad: 0 });

  if (stepRes.issWokeUp) playMotoStarterSfx(true);
  if (stepRes.autoShifted && d.speedKph > 15) {
    playMotoShiftPopSfx(true);
    spawnDust(ctx, selfAvatar.x, selfAvatar.y, 1);
  }
  if (stepRes.hardBraking && nowMs - v.lastSkidMs > 380) {
    v.lastSkidMs = nowMs;
    playTireSkidSfx();
    spawnDust(ctx, selfAvatar.x, selfAvatar.y, 2);
  }

  const yawDelta = stepRes.steerRateRad * dt;
  selfAvatar.yaw += yawDelta;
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
    const moveDx = Math.sin(selfAvatar.yaw) * worldSpd * dt;
    const moveDy = Math.cos(selfAvatar.yaw) * worldSpd * dt;
    const moved = resolveAvatarMovement(selfAvatar.x, selfAvatar.y, moveDx, moveDy, ctx.hitboxGrid);

    // Dynamic vehicle-to-vehicle bump collision against unclaimed parked bikes & live Bayan Jeepney!
    let nextX = moved.x;
    let nextY = moved.y;
    let bumpedVehicle = false;
    for (const other of ctx.outdoors.getRideableBikes()) {
      if (other.claimed || other.id === v.bikeId) continue;
      const dist = Math.hypot(nextX - other.wx, nextY - other.wy);
      if (dist < 44 && dist > 0.1) {
        const push = (44 - dist) / dist;
        nextX += (nextX - other.wx) * push;
        nextY += (nextY - other.wy) * push;
        bumpedVehicle = true;
      }
    }
    const jeep = ctx.outdoors.getJeepneyState();
    const jDist = Math.hypot(nextX - jeep.wx, nextY - jeep.wy);
    if (jDist < 74 && jDist > 0.1) {
      const push = (74 - jDist) / jDist;
      nextX += (nextX - jeep.wx) * push;
      nextY += (nextY - jeep.wy) * push;
      bumpedVehicle = true;
    }

    const movedDist = Math.hypot(nextX - selfAvatar.x, nextY - selfAvatar.y);
    selfAvatar.x = nextX;
    selfAvatar.y = nextY;
    selfAvatar.isMoving = movedDist > 0.35;
    if (bumpedVehicle || movedDist < Math.abs(worldSpd) * dt * 0.35) d.speedKph *= 0.48;

    const spin = dt * worldSpd * SCALE_3D * 4.2;
    v.entry.rig.frontWheel.rotation.x += spin;
    v.entry.rig.rearWheel.rotation.x += spin;
    if (d.speedKph > 48) {
      ctx.sprintDustAcc += dt;
      if (ctx.sprintDustAcc > 0.12) {
        ctx.sprintDustAcc = 0;
        spawnDust(ctx, selfAvatar.x, selfAvatar.y, 1);
      }
    }
    ctx.state.onBroadcastMove({
      x: selfAvatar.x,
      y: selfAvatar.y,
      facing:
        Math.abs(Math.sin(selfAvatar.yaw)) > Math.abs(Math.cos(selfAvatar.yaw))
          ? Math.sin(selfAvatar.yaw) > 0
            ? "right"
            : "left"
          : Math.cos(selfAvatar.yaw) > 0
            ? "down"
            : "up",
      sittingAtDeskUserId: null,
      sittingSpot: null,
    });
  } else {
    selfAvatar.isMoving = false;
  }

  const bx = to3dX(selfAvatar.x);
  const bz = to3dZ(selfAvatar.y);
  v.entry.wx = selfAvatar.x;
  v.entry.wy = selfAvatar.y;
  v.entry.yaw = selfAvatar.yaw;
  const rig = v.entry.rig;
  rig.group.position.set(bx, 0, bz);
  rig.group.rotation.y = selfAvatar.yaw;
  rig.frontForkPivot.rotation.y = d.steerAngle;
  rig.bodyPivot.rotation.z = d.leanAngle;
  rig.bodyPivot.rotation.x = -d.pitchAngle;
  rig.bodyPivot.position.y =
    !ctx.reducedMotion && Math.abs(d.speedKph) > 3
      ? Math.abs(Math.sin(nowMs * 0.025)) * (0.008 + (Math.abs(d.speedKph) / 145) * 0.01)
      : !ctx.reducedMotion && !d.issStandby
        ? Math.sin(nowMs * 0.04) * 0.003
        : 0;
  rig.taillightMat.emissiveIntensity = d.braking ? 3.2 : 0.65;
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

  const dtSpec = MOTO_DRIVETRAIN_SPECS[v.model];
  updateMotoAudio({
    model: v.model,
    rpm: d.rpm,
    redlineRpm: dtSpec.redlineRpm,
    throttle: d.throttle,
    vvaActive: d.vvaActive,
    issStandby: d.issStandby,
  });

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
