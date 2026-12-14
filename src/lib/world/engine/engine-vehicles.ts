import {
  cancelWalkTargets,
  spawnDust,
  syncOutdoorPathTrail,
} from "@/lib/world/engine/engine-path-trail";
import { endShowcase } from "@/lib/world/engine/engine-props";
import { unseatOutdoorPlayer } from "@/lib/world/engine/engine-stations";
import type {
  ActiveVehicleState,
  EngineContext,
} from "@/lib/world/engine/engine-types";
import {
  AVATAR_RADIUS,
  resolveAvatarMovement,
  type JeepneyRouteStop,
  type NearbyInteractable,
} from "@/lib/world/layout";
import { MOTORCYCLE_MODEL_SPECS } from "@/lib/world/outdoors/street-motorcycles";
import { playVehicleHornSfx, playWorldChime } from "@/lib/world/sfx";
import { from3dX, from3dZ, SCALE_3D, to3dX, to3dZ } from "@/lib/world/three-room";
import type { WorldVehicleHudState, WorldZoneId } from "@/lib/world/types";

function buildHudState(ctx: EngineContext): WorldVehicleHudState | null {
  const v = ctx.activeVehicle;
  if (!v) return null;
  if (v.kind === "motorcycle") {
    const spec = MOTORCYCLE_MODEL_SPECS[v.model];
    const kph = Math.min(68, Math.round((Math.abs(v.speed) / spec.topSpeed) * (spec.stance === "sport" ? 58 : 44)));
    return {
      kind: "motorcycle",
      label: spec.displayName,
      sublabel: spec.category,
      speedKph: kph,
      modelId: v.model,
    };
  }
  const j = ctx.outdoors.getJeepneyState();
  return {
    kind: "jeepney",
    label: "BAYAN Jeepney",
    sublabel: j.destinationLabel ? `To ${j.destinationLabel}` : "Island Ring Loop",
    speedKph: j.moving ? 28 : 0,
    jeepDestinationId: j.destinationId,
    jeepDestinationLabel: j.destinationLabel,
    jeepDistanceRemainingM: j.distanceRemainingM,
  };
}

export function emitVehicleHudState(ctx: EngineContext, force = false): void {
  const now = performance.now();
  if (!force && now - ctx.lastVehicleHudMs < 160) return;
  ctx.lastVehicleHudMs = now;
  ctx.state.onVehicleChange?.(buildHudState(ctx));
}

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

  ctx.selfAvatar.x = claimed.wx;
  ctx.selfAvatar.y = claimed.wy;
  ctx.selfAvatar.yaw = claimed.yaw;
  ctx.selfAvatar.isMoving = false;
  ctx.selfAvatar.chatText = `Riding ${claimed.displayName}!`;
  ctx.selfAvatar.chatExpiresAt = Date.now() + 3400;

  const active: ActiveVehicleState = {
    kind: "motorcycle",
    bikeId: claimed.id,
    model: claimed.model,
    entry: claimed,
    speed: 0,
    steerLean: 0,
    braking: false,
  };
  ctx.activeVehicle = active;
  playWorldChime(740);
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
  if (ctx.activeVehicle?.kind === "motorcycle") {
    dismountVehicle(ctx);
  }
  if (ctx.selfAvatar.sittingAtDeskUserId || ctx.selfAvatar.sittingSpot) {
    unseatOutdoorPlayer(ctx);
  }
  endShowcase(ctx);
  cancelWalkTargets(ctx);

  const jeepState = ctx.outdoors.boardJeepney(dest, summonToStopId);
  ctx.activeVehicle = {
    kind: "jeepney",
    destinationId: jeepState.destinationId,
  };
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

export function setJeepneyDestination(
  ctx: EngineContext,
  dest: WorldZoneId | "cruise",
): void {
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

  if (v.kind === "motorcycle") {
    const bikeX = ctx.selfAvatar.x;
    const bikeY = ctx.selfAvatar.y;
    const bikeYaw = ctx.selfAvatar.yaw;
    ctx.outdoors.parkMotorcycle(v.bikeId, bikeX, bikeY, bikeYaw);

    // Step player safely off to the left side of the parked bike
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

  // Disembarking from BAYAN Jeepney!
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

/** Finds nearest rideable parked motorcycle or live roaming BAYAN Jeepney for the [E] prompt. */
export function findNearestVehicleInteractable(
  ctx: EngineContext,
): NearbyInteractable | null {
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
 * Steps active motorcycle riding physics or live Bayan Jeepney passenger riding.
 * Returns `true` when the vehicle consumed this frame's outdoor player simulation.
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
    // Place avatar visibly seated inside the open right passenger bench of the Sarao Jeepney!
    // In Jeepney local space (+Z forward, -X right bench): bench is at local x = -0.44, z = -0.35
    const cosY = Math.cos(j.yaw);
    const sinY = Math.sin(j.yaw);
    const seatLocalX = -0.42;
    const seatLocalZ = -0.34;
    const worldX3 = j.x3d + seatLocalX * cosY + seatLocalZ * sinY;
    const worldZ3 = j.z3d - seatLocalX * sinY + seatLocalZ * cosY;

    selfAvatar.x = from3dX(worldX3);
    selfAvatar.y = from3dZ(worldZ3);
    // Face inward toward the opposite bench across the cabin (+90 deg from Jeep forward!)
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

  // Motorcycle Riding Physics (smooth throttle, responsive steering, banking lean & wheel spin!)
  const spec = MOTORCYCLE_MODEL_SPECS[v.model];
  const boosting = ctx.keys.has("shift");
  const maxSpd = spec.topSpeed * (boosting ? 1.16 : 1);

  let targetSpeed = 0;
  let steerDelta = 0;
  if (mag > 0.05) {
    ctx.arrivalEndMs = 0;
    const desiredYaw = Math.atan2(vx, vy);
    let diff = desiredYaw - selfAvatar.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    steerDelta = diff;

    // Responsive motorcycle turning rate scaled by movement
    const turnGain = Math.min(1, dt * (v.speed > 80 ? 7.8 : 11.5));
    selfAvatar.yaw += diff * turnGain;
    targetSpeed = maxSpd * Math.max(0.38, Math.cos(Math.min(Math.PI * 0.45, Math.abs(diff))));
  }

  const isBraking = targetSpeed < v.speed - 45;
  v.braking = isBraking;
  const accelRate = isBraking ? spec.accel * 1.45 : spec.accel;
  if (v.speed < targetSpeed) {
    v.speed = Math.min(targetSpeed, v.speed + accelRate * dt);
  } else {
    v.speed = Math.max(targetSpeed, v.speed - accelRate * dt);
  }

  if (v.speed > 4) {
    const moveDx = Math.sin(selfAvatar.yaw) * v.speed * dt;
    const moveDy = Math.cos(selfAvatar.yaw) * v.speed * dt;
    const moved = resolveAvatarMovement(
      selfAvatar.x,
      selfAvatar.y,
      moveDx,
      moveDy,
      ctx.hitboxGrid,
    );
    const movedDist = Math.hypot(moved.x - selfAvatar.x, moved.y - selfAvatar.y);
    selfAvatar.x = moved.x;
    selfAvatar.y = moved.y;
    selfAvatar.isMoving = movedDist > 0.35;
    if (movedDist < v.speed * dt * 0.35) {
      v.speed *= 0.65;
    }

    if (ctx.walkTarget) {
      ctx.lastTrailSyncDist += movedDist;
      if (ctx.lastTrailSyncDist >= 42) {
        ctx.lastTrailSyncDist = 0;
        syncOutdoorPathTrail(
          ctx,
          selfAvatar.x,
          selfAvatar.y,
          ctx.walkTarget.waypoints,
          ctx.walkTarget.index,
        );
      }
    }

    // Tire spin + speed dust trail
    const spin = dt * v.speed * SCALE_3D * 4.2;
    v.entry.rig.frontWheel.rotation.x += spin;
    v.entry.rig.rearWheel.rotation.x += spin;
    if (v.speed > 280) {
      ctx.sprintDustAcc += dt;
      if (ctx.sprintDustAcc > 0.14) {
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

  // Smooth motorcycle corner lean & 3D mesh lock!
  const speedRatio = Math.min(1, v.speed / spec.topSpeed);
  const targetLean = Math.max(-0.34, Math.min(0.34, -steerDelta * 0.36 * (0.35 + speedRatio * 0.65)));
  v.steerLean += (targetLean - v.steerLean) * Math.min(1, dt * 10);

  const bx = to3dX(selfAvatar.x);
  const bz = to3dZ(selfAvatar.y);
  v.entry.wx = selfAvatar.x;
  v.entry.wy = selfAvatar.y;
  v.entry.yaw = selfAvatar.yaw;
  v.entry.rig.group.position.set(bx, 0, bz);
  v.entry.rig.group.rotation.y = selfAvatar.yaw;
  v.entry.rig.bodyPivot.rotation.z = v.steerLean;
  v.entry.rig.bodyPivot.position.y =
    !ctx.reducedMotion && v.speed > 20 ? Math.abs(Math.sin(nowMs * 0.022)) * 0.012 : 0;
  v.entry.rig.taillightMat.emissiveIntensity = v.braking ? 2.6 : 0.6;

  // Hide pedestrian nearby prompts while actively riding (except shops so you know where to stop!)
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
