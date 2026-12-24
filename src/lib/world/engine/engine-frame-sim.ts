import type * as THREE from "three";
import {
  findNearbyPandesalInteractable,
  stepActiveKartRaceSim,
  stepActiveRacquetSim,
} from "@/lib/world/engine/engine-activities";
import { stepBasketballCourtAvatar } from "@/lib/world/engine/engine-basketball";
import {
  cancelWalkTargets,
  spawnDust,
  spawnDust3d,
  syncInteriorPathTrail,
  syncOutdoorPathTrail,
} from "@/lib/world/engine/engine-path-trail";
import { endShowcase } from "@/lib/world/engine/engine-props";
import { broadcastCurrentMove } from "@/lib/world/engine/engine-remote-avatars";
import {
  actOnInteriorStation,
  sitOnLounge,
  unseatInteriorPlayer,
  unseatOutdoorPlayer,
} from "@/lib/world/engine/engine-stations";
import {
  boardJeepney,
  findNearestVehicleInteractable,
  mountMotorcycle,
  stepActiveVehicleSim,
} from "@/lib/world/engine/engine-vehicles";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { triggerWorldHaptic } from "@/lib/world/game-feel";
import {
  AVATAR_RADIUS,
  findNearestInteractable,
  getGroundElevation,
  isOnInteriorExitMat,
  resolveAvatarMovement,
  resolveInteriorMovement,
  SPRINT_MULTIPLIER,
  WALK_SPEED,
  type NearbyInteractable,
} from "@/lib/world/layout";
import { playWorldFootstep } from "@/lib/world/sfx";
import { SCALE_3D, to3dX, to3dZ } from "@/lib/world/three-room";
import { getInteriorStationDistance } from "@/lib/world/three-shop-interiors";
import { resolveWalkingVehicleCollisions } from "@/lib/world/vehicles/vehicle-hitboxes";

export function stepSimulation(
  ctx: EngineContext,
  dt: number,
  nowMs: number,
): boolean {
  const { selfAvatar, interiorPlayer, keys, virtualMove, orbit, fpCam } = ctx;

  // Jump spring physics + landing squash-and-stretch impulse
  if (ctx.selfLandingSquash > 0) {
    ctx.selfLandingSquash = Math.max(0, ctx.selfLandingSquash - dt * 6.5);
  }
  if (selfAvatar.jumpY > 0 || selfAvatar.jumpVy !== 0) {
    selfAvatar.jumpY += selfAvatar.jumpVy * dt;
    selfAvatar.jumpVy -= 18 * dt;
    if (selfAvatar.jumpY <= 0) {
      selfAvatar.jumpY = 0; selfAvatar.jumpVy = 0; ctx.selfLandingSquash = 1;
      triggerWorldHaptic("land", ctx.reducedMotion);
      if (ctx.activeInterior) {
        spawnDust3d(ctx, interiorPlayer.x, 0.06, interiorPlayer.z, 4);
        if (!ctx.reducedMotion) ctx.vfx.spawnLandingRing(interiorPlayer.x, 0, interiorPlayer.z);
      } else {
        spawnDust(ctx, selfAvatar.x, selfAvatar.y, 4);
        if (!ctx.reducedMotion) {
          ctx.vfx.spawnLandingRing(to3dX(selfAvatar.x), getGroundElevation(selfAvatar.x, selfAvatar.y), to3dZ(selfAvatar.y));
        }
      }
    }
  }

  // Camera-relative keyboard + mobile thumbstick movement
  let inputX = virtualMove.x;
  let inputZ = virtualMove.y;
  if (keys.has("w") || keys.has("arrowup")) inputZ -= 1;
  if (keys.has("s") || keys.has("arrowdown")) inputZ += 1;
  if (keys.has("a") || keys.has("arrowleft")) inputX -= 1;
  if (keys.has("d") || keys.has("arrowright")) inputX += 1;

  const sprinting = keys.has("shift");
  selfAvatar.isSprinting = sprinting;

  let vx = 0;
  let vy = 0;
  const isFirstPerson = ctx.state.cameraMode === "first-person";
  if (isFirstPerson && !ctx.wasFirstPerson) {
    fpCam.yaw = ctx.activeInterior ? interiorPlayer.yaw : selfAvatar.yaw;
    fpCam.targetYaw = fpCam.yaw;
    fpCam.pitch = -0.04;
    fpCam.targetPitch = -0.04;
  }
  ctx.wasFirstPerson = isFirstPerson;

  if (Math.hypot(inputX, inputZ) > 0.05) {
    if (isFirstPerson) {
      const forward = -inputZ;
      const strafe = inputX;
      const sinY = Math.sin(fpCam.yaw);
      const cosY = Math.cos(fpCam.yaw);
      vx = forward * sinY - strafe * cosY;
      vy = forward * cosY + strafe * sinY;
    } else {
      const cos = Math.cos(orbit.yaw);
      const sin = Math.sin(orbit.yaw);
      vx = inputX * cos + inputZ * sin;
      vy = -inputX * sin + inputZ * cos;
    }
  } else if (ctx.activeInterior && ctx.interiorWalkTarget) {
    const iTarget = ctx.interiorWalkTarget;
    while (iTarget.index < iTarget.waypoints.length - 1) {
      const wp = iTarget.waypoints[iTarget.index];
      if (wp && Math.hypot(wp.x - interiorPlayer.x, wp.y - interiorPlayer.z) <= 0.38) {
        iTarget.index += 1;
        syncInteriorPathTrail(
          ctx,
          interiorPlayer.x,
          interiorPlayer.z,
          iTarget.waypoints,
          iTarget.index,
        );
      } else {
        break;
      }
    }
    const curWp = iTarget.waypoints[iTarget.index];
    if (curWp) {
      const dx = curWp.x - interiorPlayer.x;
      const dz = curWp.y - interiorPlayer.z;
      const dist = Math.hypot(dx, dz);
      const isFinal = iTarget.index === iTarget.waypoints.length - 1;
      if (isFinal && dist <= 0.24) {
        const pendingSt = iTarget.thenStation;
        cancelWalkTargets(ctx);
        if (pendingSt) actOnInteriorStation(ctx, pendingSt);
      } else if (dist > 1e-4) {
        vx = dx / dist;
        vy = dz / dist;
      }
    }
  } else if (!ctx.activeInterior && ctx.walkTarget) {
    const oTarget = ctx.walkTarget;
    while (oTarget.index < oTarget.waypoints.length - 1) {
      const wp = oTarget.waypoints[oTarget.index];
      if (wp && Math.hypot(wp.x - selfAvatar.x, wp.y - selfAvatar.y) <= 18) {
        oTarget.index += 1;
        syncOutdoorPathTrail(
          ctx,
          selfAvatar.x,
          selfAvatar.y,
          oTarget.waypoints,
          oTarget.index,
        );
      } else {
        break;
      }
    }
    const curWp = oTarget.waypoints[oTarget.index];
    if (curWp) {
      const dx = curWp.x - selfAvatar.x;
      const dy = curWp.y - selfAvatar.y;
      const dist = Math.hypot(dx, dy);
      const isFinal = oTarget.index === oTarget.waypoints.length - 1;
      if (isFinal && dist <= (ctx.activeVehicle ? 22 : 10)) {
        const pending = oTarget.thenInteract;
        cancelWalkTargets(ctx);
        if (pending) {
          if (pending.kind === "bike") mountMotorcycle(ctx, pending.id);
          else if (pending.kind === "jeepney") boardJeepney(ctx, "cruise");
          else if (pending.kind === "npc") {
            ctx.townNpcs.talkToNpc(pending.id, selfAvatar.x, selfAvatar.y, ctx.currentSky.phase);
            ctx.state.onInteract(pending);
          } else if (pending.kind === "zone" && pending.id === "lounge") sitOnLounge(ctx);
          else ctx.state.onInteract(pending);
        }
      } else if (dist > 1e-4) {
        vx = dx / dist;
        vy = dy / dist;
      }
    }
  }

  const mag = Math.hypot(vx, vy);
  if (ctx.activeInterior) {
    const activeInterior = ctx.activeInterior;
    if (ctx.activeWorkoutStation) {
      selfAvatar.isMoving = false;
      const equipRes = activeInterior.applyWorkoutPose?.(ctx.activeWorkoutPose, dt);
      if (equipRes?.overridePlayerPos) {
        interiorPlayer.x = equipRes.overridePlayerPos.x;
        interiorPlayer.z = equipRes.overridePlayerPos.z;
      }
      if (
        ctx.activeWorkoutPose &&
        ctx.activeWorkoutPose.impactSeq !== ctx.lastWorkoutImpactSeq
      ) {
        ctx.lastWorkoutImpactSeq = ctx.activeWorkoutPose.impactSeq;
        spawnDust3d(ctx, interiorPlayer.x, 0.14, interiorPlayer.z, 3);
      }
    } else {
      activeInterior.applyWorkoutPose?.(null, dt);
      activeInterior.applyStoreVisual?.(ctx.activeStoreVisual, dt);
      if (mag > 0.01 && !ctx.activeStoreVisual?.isPhotoOpMode) {
        if (ctx.activeShowcase) endShowcase(ctx);
        if (interiorPlayer.seatedStation) {
          unseatInteriorPlayer(ctx);
        }
        const speed3d = WALK_SPEED * SCALE_3D * (sprinting ? SPRINT_MULTIPLIER : 1);
        const moved = resolveInteriorMovement(
          interiorPlayer.x,
          interiorPlayer.z,
          (vx / mag) * speed3d * dt,
          (vy / mag) * speed3d * dt,
          activeInterior.hitboxGrid,
          0.36,
          activeInterior.bounds,
        );
        const movedDist = Math.hypot(
          moved.x - interiorPlayer.x,
          moved.z - interiorPlayer.z,
        );
        interiorPlayer.x = moved.x;
        interiorPlayer.z = moved.z;
        selfAvatar.isMoving = movedDist > 0.008;
        if (selfAvatar.isMoving) {
          ctx.walkStuckSec = 0;
          if (ctx.interiorWalkTarget) {
            ctx.lastTrailSyncDist += movedDist;
            if (ctx.lastTrailSyncDist >= 0.7) {
              ctx.lastTrailSyncDist = 0;
              syncInteriorPathTrail(
                ctx,
                interiorPlayer.x,
                interiorPlayer.z,
                ctx.interiorWalkTarget.waypoints,
                ctx.interiorWalkTarget.index,
              );
            }
          }
          selfAvatar.walkPhase += dt * (sprinting ? 17 : 12.5);
          const stepIdx = Math.floor(selfAvatar.walkPhase / Math.PI);
          if (stepIdx !== ctx.lastStepCount) {
            ctx.lastStepCount = stepIdx;
            playWorldFootstep(selfAvatar.x, selfAvatar.y, activeInterior.shopId, sprinting, 0, stepIdx);
          }
          const desiredYaw = Math.atan2(vx, vy);
          let diff = desiredYaw - interiorPlayer.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          interiorPlayer.yaw += diff * Math.min(1, dt * 14);
          selfAvatar.facing =
            Math.abs(vx) > Math.abs(vy)
              ? vx > 0
                ? "right"
                : "left"
              : vy > 0
                ? "down"
                : "up";
          broadcastCurrentMove(ctx, false, (vx / mag) * speed3d, (vy / mag) * speed3d);
          if (
            nowMs > ctx.interiorExitLockedUntilMs &&
            !ctx.interiorExitTriggered &&
            isOnInteriorExitMat(
              interiorPlayer.x,
              interiorPlayer.z,
              activeInterior.bounds,
            )
          ) {
            ctx.interiorExitTriggered = true;
            ctx.state.onRequestExitShop?.();
          }
        } else if (ctx.interiorWalkTarget) {
          ctx.walkStuckSec += dt;
          if (ctx.walkStuckSec > 0.28) {
            if (!ctx.interiorWalkTarget.repathed && ctx.interiorPathfinder) {
              const retry = ctx.interiorPathfinder.findPath(
                interiorPlayer.x,
                interiorPlayer.z,
                ctx.interiorWalkTarget.goalX,
                ctx.interiorWalkTarget.goalZ,
              );
              if (retry.length > 0) {
                ctx.interiorWalkTarget = {
                  ...ctx.interiorWalkTarget,
                  waypoints: retry,
                  index: 0,
                  repathed: true,
                };
                ctx.walkStuckSec = 0;
                syncInteriorPathTrail(
                  ctx,
                  interiorPlayer.x,
                  interiorPlayer.z,
                  retry,
                  0,
                );
              } else {
                cancelWalkTargets(ctx);
              }
            } else {
              cancelWalkTargets(ctx);
            }
          }
        }
      } else if (selfAvatar.isMoving) {
        selfAvatar.isMoving = false;
        broadcastCurrentMove(ctx, true);
      }
    }

    // Find nearest interactive station inside the shop (hidden while seated, in mini-game, or photo-op)
    let nearestSt: NearbyInteractable | null = null;
    if (!interiorPlayer.seatedStation && !ctx.activeWorkoutStation && !ctx.activeStoreVisual?.isPhotoOpMode) {
      for (const st of activeInterior.stations) {
        const { dist: d, limit } = getInteriorStationDistance(interiorPlayer.x, interiorPlayer.z, st);
        if (d <= limit && (!nearestSt || d < nearestSt.dist)) {
          nearestSt = {
            kind: "zone",
            id: st.id,
            label: st.label,
            hint: st.hint,
            dist: d,
          };
        }
      }
    }
    ctx.currentNearby = nearestSt;
    const nearbyKey = nearestSt ? `int:${nearestSt.id}` : "";
    if (nearbyKey !== ctx.lastNearbyKey) {
      ctx.lastNearbyKey = nearbyKey;
      ctx.state.onNearbyChange(nearestSt);
    }
  } else if (ctx.activeBasketballPose) {
    stepBasketballCourtAvatar(ctx);
  } else if (stepActiveKartRaceSim(ctx, dt, nowMs) || stepActiveRacquetSim(ctx, dt)) {
    // Active Go-Kart race or Badminton/Pickleball match owns outdoor position!
  } else if (stepActiveVehicleSim(ctx, dt, nowMs, vx, vy, mag)) {
    // Active motorcycle or live Bayan Jeepney handled movement & HUD sync!
  } else {
    if (mag > 0.01) {
      ctx.arrivalEndMs = 0;
      if (ctx.activeShowcase) endShowcase(ctx);
      if (selfAvatar.sittingAtDeskUserId || selfAvatar.sittingSpot) {
        unseatOutdoorPlayer(ctx);
      }
      const speed = WALK_SPEED * (sprinting ? SPRINT_MULTIPLIER : 1);
      const movedStatic = resolveAvatarMovement(
        selfAvatar.x, selfAvatar.y, (vx / mag) * speed * dt, (vy / mag) * speed * dt, ctx.hitboxGrid,
      );
      const movedVeh = resolveWalkingVehicleCollisions(
        movedStatic.x, movedStatic.y, AVATAR_RADIUS,
        ctx.outdoors.getRideableBikes(), ctx.outdoors.getRoamingMotoObstacles(),
        ctx.outdoors.getJeepneyState(), ctx.outdoors.getExtraJeepObstacles(), ctx.townNpcs.getNpcObstacles(),
      );
      const moved = movedVeh.bumped
        ? resolveAvatarMovement(movedVeh.x, movedVeh.y, 0, 0, ctx.hitboxGrid)
        : movedVeh;
      const movedDist = Math.hypot(moved.x - selfAvatar.x, moved.y - selfAvatar.y);
      selfAvatar.x = moved.x;
      selfAvatar.y = moved.y;
      selfAvatar.isMoving = movedDist > 0.25;
      if (selfAvatar.isMoving) {
        ctx.walkStuckSec = 0;
        if (ctx.walkTarget) {
          ctx.lastTrailSyncDist += movedDist;
          if (ctx.lastTrailSyncDist >= 38) {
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
        selfAvatar.walkPhase += dt * (sprinting ? 17 : 12.5);
        const stepIdx = Math.floor(selfAvatar.walkPhase / Math.PI);
        if (stepIdx !== ctx.lastStepCount) {
          ctx.lastStepCount = stepIdx;
          playWorldFootstep(selfAvatar.x, selfAvatar.y, null, sprinting, ctx.outdoors.getWetness(), stepIdx);
        }
        if (sprinting) {
          ctx.sprintDustAcc += dt;
          if (ctx.sprintDustAcc > 0.16) {
            ctx.sprintDustAcc = 0;
            spawnDust(ctx, selfAvatar.x, selfAvatar.y, 1);
          }
        }
        const desiredYaw = Math.atan2(vx, vy);
        let diff = desiredYaw - selfAvatar.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        selfAvatar.yaw += diff * Math.min(1, dt * 14);
        selfAvatar.facing =
          Math.abs(vx) > Math.abs(vy)
            ? vx > 0
              ? "right"
              : "left"
            : vy > 0
              ? "down"
              : "up";
        broadcastCurrentMove(ctx, false, (vx / mag) * speed, (vy / mag) * speed);
      } else if (ctx.walkTarget) {
        ctx.walkStuckSec += dt;
        if (ctx.walkStuckSec > 0.28) {
          if (!ctx.walkTarget.repathed) {
            const retry = ctx.outdoorPathfinder.findPath(
              selfAvatar.x,
              selfAvatar.y,
              ctx.walkTarget.goalX,
              ctx.walkTarget.goalY,
            );
            if (retry.length > 0) {
              ctx.walkTarget = {
                ...ctx.walkTarget,
                waypoints: retry,
                index: 0,
                repathed: true,
              };
              ctx.walkStuckSec = 0;
              syncOutdoorPathTrail(ctx, selfAvatar.x, selfAvatar.y, retry, 0);
            } else {
              cancelWalkTargets(ctx);
            }
          } else {
            cancelWalkTargets(ctx);
          }
        }
      }
    } else {
      if (selfAvatar.isMoving) {
        selfAvatar.isMoving = false;
        broadcastCurrentMove(ctx, true);
      }
      if (!selfAvatar.sittingAtDeskUserId && !selfAvatar.sittingSpot) {
        const pushed = resolveWalkingVehicleCollisions(
          selfAvatar.x, selfAvatar.y, AVATAR_RADIUS,
          ctx.outdoors.getRideableBikes(), ctx.outdoors.getRoamingMotoObstacles(),
          ctx.outdoors.getJeepneyState(), ctx.outdoors.getExtraJeepObstacles(), ctx.townNpcs.getNpcObstacles(),
        );
        if (pushed.bumped) {
          const safe = resolveAvatarMovement(pushed.x, pushed.y, 0, 0, ctx.hitboxGrid);
          selfAvatar.x = safe.x;
          selfAvatar.y = safe.y;
        }
      }
    }

    const stationNearest = findNearestInteractable(selfAvatar.x, selfAvatar.y, ctx.state.desks, ctx.state.memberById);
    const vehicleNearest = findNearestVehicleInteractable(ctx);
    const pandesalNearest = findNearbyPandesalInteractable(ctx);
    const npcNearest = ctx.townNpcs.findNearestNpc(selfAvatar.x, selfAvatar.y);
    let nearest = stationNearest;
    if (vehicleNearest && (!nearest || vehicleNearest.dist < nearest.dist)) nearest = vehicleNearest;
    if (pandesalNearest && (!nearest || pandesalNearest.dist < nearest.dist)) nearest = pandesalNearest;
    if (npcNearest && (!nearest || npcNearest.dist < nearest.dist)) nearest = npcNearest;
    ctx.currentNearby = nearest;
    const nearbyKey = nearest ? `${nearest.kind}:${nearest.id}` : "";
    if (nearbyKey !== ctx.lastNearbyKey) {
      ctx.lastNearbyKey = nearbyKey;
      ctx.state.onNearbyChange(nearest);
    }

    if (
      ctx.state.onPlayerPosChange &&
      nowMs - ctx.lastReportedPosMs >= 320 &&
      Math.hypot(
        selfAvatar.x - ctx.lastReportedPosX,
        selfAvatar.y - ctx.lastReportedPosY,
      ) >= 36
    ) {
      ctx.lastReportedPosX = selfAvatar.x;
      ctx.lastReportedPosY = selfAvatar.y;
      ctx.lastReportedPosMs = nowMs;
      ctx.state.onPlayerPosChange({ x: selfAvatar.x, y: selfAvatar.y });
    }

    for (const [id, ring] of ctx.desks3d.highlightRings.entries()) {
      const mat = ring.material as THREE.MeshBasicMaterial;
      const active =
        ctx.hoveredDeskId === id || (nearest?.kind === "desk" && nearest.id === id);
      const target = active ? 0.78 : 0;
      if (Math.abs(target - mat.opacity) > 0.002) {
        mat.opacity += (target - mat.opacity) * Math.min(1, dt * 12);
      } else {
        mat.opacity = target;
      }
      ring.visible = mat.opacity > 0.01;
    }
  }

  return isFirstPerson;
}
