import { applyActivityCamera } from "@/lib/world/engine/engine-activities";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { GYM_MINIGAME_SPECS } from "@/lib/world/gym-minigames";
import { BASKETBALL_COURT_POS } from "@/lib/world/layout";
import { computeDeskShowcaseCameraInto } from "@/lib/world/studio/desk-showcase-camera";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { computeMontageCameraPoseInto } from "@/lib/world/vehicles/moto-montage";
import { MOTO_DRIVETRAIN_SPECS } from "@/lib/world/vehicles/motorcycle-physics";

const montagePoseScratch = {
  x3d: 0, y3d: 0, z3d: 0, yaw: 0, lean: 0, speedKph: 0, maxKph: 120, isSport: false,
};

export function stepCamera(
  ctx: EngineContext,
  dt: number,
  nowMs: number,
  isFirstPerson: boolean,
) {
  const {
    camera,
    orbit,
    fpCam,
    desiredTargetScratch,
    selfAvatar,
    interiorPlayer,
    reducedMotion,
    framePlayerX: playerWorldX,
    framePlayerZ: playerWorldZ,
    frameGroundY: effectiveGroundY,
    frameShowcaseSec: showcaseSec,
  } = ctx;

  // Damped 3D Camera — supports Wii-Style Gym Action Camera, Close-Up Item Showcase, Interior Diorama, Orbit, Follow, Close & First-Person!
  if (ctx.vehicleBumpShake > 0) {
    ctx.vehicleBumpShake = Math.max(0, ctx.vehicleBumpShake - dt * 1.8);
  }
  const damp = Math.min(1, dt * 10);
  const fcPose = !ctx.activeInterior ? ctx.activeFullCourtFrame : null;
  const bPose = !ctx.activeInterior && !fcPose?.active ? ctx.activeBasketballPose : null;
  const boxPose = ctx.activeInterior ? ctx.activeBoxingPose : null;
  const v = !ctx.activeInterior ? ctx.activeVehicle : null;
  if (applyActivityCamera(ctx, dt)) return;
  if (!ctx.activeInterior && ctx.activeDeskShowcase) {
    const ds = ctx.activeDeskShowcase;
    const center = ctx.desks3d.getDeskCenter3d(ds.memberId);
    if (center) {
      const cam = computeDeskShowcaseCameraInto(
        ctx.deskShowcaseCamScratch,
        center.cx,
        center.cz,
        ds.preset,
        ds.yawOffset,
        ds.pitchOffset,
        camera.aspect,
      );
      if (Math.abs(camera.fov - cam.fov) > 0.12 || Math.abs(camera.near - 0.2) > 0.02) {
        camera.fov += (cam.fov - camera.fov) * Math.min(1, dt * 9);
        camera.near = 0.2;
        camera.updateProjectionMatrix();
      }
      camera.up.set(0, 1, 0);
      const alpha = 1 - Math.exp(-8.5 * dt);
      camera.position.lerp(desiredTargetScratch.set(cam.camX, cam.camY, cam.camZ), alpha);
      orbit.lookAt.lerp(desiredTargetScratch.set(cam.lookX, cam.lookY, cam.lookZ), 1 - Math.exp(-10.5 * dt));
      camera.lookAt(orbit.lookAt);
      return;
    }
  }
  if (ctx.motoMontage && v?.kind === "motorcycle") {
    montagePoseScratch.x3d = playerWorldX;
    montagePoseScratch.y3d = v.humpState.elevationY;
    montagePoseScratch.z3d = playerWorldZ;
    montagePoseScratch.yaw = selfAvatar.yaw + v.drivetrain.driftAngle * 0.45;
    montagePoseScratch.lean = v.drivetrain.leanAngle;
    montagePoseScratch.speedKph = v.drivetrain.speedKph;
    montagePoseScratch.maxKph = MOTO_DRIVETRAIN_SPECS[v.model].maxKph;
    montagePoseScratch.isSport = v.model === "sportsbike";
    const cam = ctx.montageCamScratch;
    computeMontageCameraPoseInto(cam, ctx.motoMontage, montagePoseScratch, reducedMotion);
    if (Math.abs(camera.fov - cam.fov) > 0.12 || Math.abs(camera.near - 0.2) > 0.02) {
      camera.fov += (cam.fov - camera.fov) * Math.min(1, dt * 14);
      camera.near = 0.2;
      camera.updateProjectionMatrix();
    }
    camera.up.set(cam.upX, cam.upY, cam.upZ);
    camera.position.set(cam.camX, cam.camY, cam.camZ);
    desiredTargetScratch.set(cam.lookX, cam.lookY, cam.lookZ);
    camera.lookAt(desiredTargetScratch);
    return;
  }
  const motoFovBoost =
    v?.kind === "motorcycle"
      ? Math.min(11, (Math.abs(v.drivetrain.speedKph) / 145) * 11.5)
      : v?.kind === "jeepney"
        ? 4
        : 0;
  const targetFov = fcPose?.active
    ? fcPose.ball.kind === "shot" && fcPose.ball.shotKind === "dunk"
      ? 47
      : 45
    : boxPose?.active
      ? 42
      : bPose
        ? bPose.inZone
          ? 49
          : bPose.phase === "dunk"
            ? 47
            : 44
        : ctx.activeShowcase || ctx.activeWorkoutStation
          ? 46
          : isFirstPerson
            ? 64 + motoFovBoost
            : 42 + motoFovBoost;
  const targetNear =
    fcPose?.active ||
    boxPose?.active ||
    bPose ||
    ctx.activeShowcase ||
    ctx.activeWorkoutStation ||
    isFirstPerson ||
    ctx.activeInterior
      ? 0.25
      : 0.8;
  if (
    Math.abs(camera.fov - targetFov) > 0.15 ||
    Math.abs(camera.near - targetNear) > 0.02
  ) {
    camera.fov += (targetFov - camera.fov) * damp;
    camera.near = targetNear;
    camera.updateProjectionMatrix();
  }

  if (fcPose?.active) {
    // EA Sports / NBA Live Mobile East Sideline Broadcast Camera (North Hoop RIGHT, South Hoop LEFT!)
    camera.up.set(0, 1, 0);
    const courtX3d = to3dX(BASKETBALL_COURT_POS.x);
    const courtZ3d = to3dZ(BASKETBALL_COURT_POS.y);
    const focusZ = Math.max(-2.1, Math.min(5.2, fcPose.cameraFocusDz));
    const isDunk = fcPose.ball.kind === "shot" && fcPose.ball.shotKind === "dunk";

    let shakeX = 0;
    let shakeY = 0;
    if (ctx.basketballCameraShake > 0) {
      ctx.basketballCameraShake = Math.max(0, ctx.basketballCameraShake - dt);
      if (!reducedMotion) {
        const amp = ctx.basketballCameraShake * 0.28;
        shakeX = Math.sin(nowMs * 0.068) * amp;
        shakeY = Math.cos(nowMs * 0.084) * amp * 0.7;
      }
    }

    camera.position.lerp(
      desiredTargetScratch.set(
        courtX3d + (isDunk ? 7.8 : 9.4) + shakeX,
        (isDunk ? 4.2 : 5.3) + shakeY,
        courtZ3d + focusZ * 0.78 + 0.35,
      ),
      Math.min(1, dt * 6.5),
    );
    desiredTargetScratch.set(
      courtX3d - 0.35 + fcPose.cameraFocusDx * 0.18,
      isDunk ? 1.45 : 0.95,
      courtZ3d + focusZ * 0.85,
    );
    orbit.lookAt.lerp(desiredTargetScratch, Math.min(1, dt * 8.5));
    camera.lookAt(orbit.lookAt);
  } else if (boxPose?.active) {
    // Stick N Move Side-View Broadcast Ring Camera (Blue left facing right, Red right facing left!)
    camera.up.set(0, 1, 0);
    const midX = (boxPose.blue.ringX + boxPose.red.ringX) * 0.5;
    const amp = reducedMotion ? 0 : boxPose.cameraShake * 0.24;
    const shakeX = Math.sin(nowMs * 0.075) * amp;
    const shakeY = Math.cos(nowMs * 0.092) * amp * 0.7;
    const isDramatic =
      boxPose.blue.activeMove === "special" ||
      boxPose.red.activeMove === "special" ||
      boxPose.blue.phase === "ko" ||
      boxPose.red.phase === "ko";
    camera.position.lerp(
      desiredTargetScratch.set(
        boxPose.ringCenterX + midX * 0.38 + shakeX,
        boxPose.deckY + (isDramatic ? 1.18 : 1.28) + shakeY,
        boxPose.ringCenterZ + (isDramatic ? 3.85 : 4.35),
      ),
      Math.min(1, dt * 8),
    );
    desiredTargetScratch.set(
      boxPose.ringCenterX + midX * 0.45,
      boxPose.deckY + 0.96,
      boxPose.ringCenterZ,
    );
    orbit.lookAt.lerp(desiredTargetScratch, Math.min(1, dt * 10));
    camera.lookAt(orbit.lookAt);
  } else if (bPose) {
    camera.up.set(0, 1, 0);
    // True NBA Landscape Broadcast (default) + 2K Behind Camera tracking the live ball action!
    const courtX3d = to3dX(BASKETBALL_COURT_POS.x);
    const courtZ3d = to3dZ(BASKETBALL_COURT_POS.y);
    const isDunk = bPose.phase === "dunk" || bPose.botPhase === "dunk";
    const isHighArc = bPose.phase === "release" && bPose.styleId === "midorima";

    const focusX = bPose.looseBallActive
      ? bPose.looseBallDx
      : bPose.possession === "bot"
        ? bPose.botDx * 0.65 + bPose.playerDx * 0.35
        : bPose.playerDx * 0.72 + bPose.botDx * 0.28;
    const focusZ = bPose.looseBallActive
      ? bPose.looseBallDz
      : bPose.possession === "bot"
        ? bPose.botDz * 0.65 + bPose.playerDz * 0.35
        : bPose.playerDz * 0.72 + bPose.botDz * 0.28;

    let shakeX = 0;
    let shakeY = 0;
    if (ctx.basketballCameraShake > 0) {
      ctx.basketballCameraShake = Math.max(0, ctx.basketballCameraShake - dt);
      if (!reducedMotion) {
        const amp = ctx.basketballCameraShake * 0.28;
        shakeX = Math.sin(nowMs * 0.068) * amp;
        shakeY = Math.cos(nowMs * 0.084) * amp * 0.7;
      }
    }

    if (bPose.camView === "broadcast") {
      // NBA TV Landscape Sideline View framed cleanly around the widened 7.8m x 7.4m half-court!
      const camX = courtX3d + (isDunk ? 6.6 : 7.85) + focusX * 0.22 + shakeX;
      const camY = (isDunk ? 3.55 : isHighArc ? 4.75 : bPose.inZone ? 4.05 : 4.35) + shakeY;
      const camZ = courtZ3d + 1.25 + focusZ * 0.26;
      camera.position.lerp(
        desiredTargetScratch.set(camX, camY, camZ),
        Math.min(1, dt * 7.2),
      );
      desiredTargetScratch.set(
        courtX3d - 0.15 + focusX * 0.22,
        isDunk ? 1.55 : isHighArc ? 1.85 : 1.02,
        courtZ3d - 0.65 + focusZ * 0.24,
      );
    } else {
      // Classic Behind-the-Back NBA 2K Half-Court View
      const camX = courtX3d + focusX * 0.42 + shakeX;
      const camY = (isDunk ? 3.85 : isHighArc ? 5.25 : bPose.inZone ? 4.75 : 5.1) + shakeY;
      const camZ = courtZ3d + (isDunk ? 5.35 : 6.65) + Math.max(0, focusZ) * 0.34;
      camera.position.lerp(
        desiredTargetScratch.set(camX, camY, camZ),
        Math.min(1, dt * 7.5),
      );
      desiredTargetScratch.set(
        courtX3d + focusX * 0.25,
        isDunk ? 1.55 : isHighArc ? 1.75 : 0.98,
        courtZ3d - 0.58 + focusZ * 0.16,
      );
    }
    orbit.lookAt.lerp(desiredTargetScratch, Math.min(1, dt * 9.2));
    camera.lookAt(orbit.lookAt);
  } else if (ctx.activeWorkoutStation && ctx.activeWorkoutPose) {
    const spec = GYM_MINIGAME_SPECS[ctx.activeWorkoutPose.kind];
    const camX = playerWorldX + spec.cameraOffset[0];
    const camY = spec.cameraOffset[1];
    const camZ = playerWorldZ + spec.cameraOffset[2];
    camera.position.lerp(
      desiredTargetScratch.set(camX, camY, camZ),
      Math.min(1, dt * 7),
    );
    desiredTargetScratch.set(
      playerWorldX + spec.cameraLookOffset[0],
      spec.cameraLookOffset[1],
      playerWorldZ + spec.cameraLookOffset[2],
    );
    orbit.lookAt.lerp(desiredTargetScratch, Math.min(1, dt * 9));
    camera.lookAt(orbit.lookAt);
  } else if (ctx.activeInterior && ctx.activeStoreVisual?.isPhotoOpMode) {
    // Dedicated Jabili Bee Photo-Op Stage camera framing both your villager & Jabili Bee!
    camera.position.lerp(
      desiredTargetScratch.set(playerWorldX - 1.05, 1.66, playerWorldZ + 2.55),
      Math.min(1, dt * 7),
    );
    desiredTargetScratch.set(playerWorldX + 0.7, 1.04, playerWorldZ);
    orbit.lookAt.lerp(desiredTargetScratch, Math.min(1, dt * 9));
    camera.lookAt(orbit.lookAt);
  } else if (ctx.activeShowcase) {
    const heroCamX = playerWorldX + Math.sin(showcaseSec * 0.45) * 0.45;
    const heroCamY = effectiveGroundY + 1.58;
    const heroCamZ = ctx.activeInterior
      ? Math.min(ctx.activeInterior.bounds.maxZ + 0.1, playerWorldZ + 2.95)
      : playerWorldZ + 3.15;
    camera.position.lerp(
      desiredTargetScratch.set(heroCamX, heroCamY, heroCamZ),
      Math.min(1, dt * 7),
    );
    desiredTargetScratch.set(
      playerWorldX,
      effectiveGroundY + 1.18,
      playerWorldZ + 0.12,
    );
    orbit.lookAt.lerp(desiredTargetScratch, Math.min(1, dt * 10));
    camera.lookAt(orbit.lookAt);
  } else if (isFirstPerson && v?.kind === "motorcycle") {
    // True First-Person Helmet Cockpit POV looking right over the articulated 3D handlebars & windscreen!
    const bikeYaw = selfAvatar.yaw + v.drivetrain.driftAngle * 0.45;
    if (!ctx.dragState) {
      let yDiff = bikeYaw - fpCam.targetYaw;
      while (yDiff > Math.PI) yDiff -= Math.PI * 2;
      while (yDiff < -Math.PI) yDiff += Math.PI * 2;
      const alignRate = Math.min(1, dt * (v.drivetrain.speedKph > 3 ? 9.5 : 5.5));
      fpCam.targetYaw += yDiff * alignRate;
      const desiredPitch = -0.075 - v.drivetrain.pitchAngle * 0.45 + v.humpState.pitchRad * 0.65;
      fpCam.targetPitch += (desiredPitch - fpCam.targetPitch) * Math.min(1, dt * 8);
    }
    fpCam.yaw += (fpCam.targetYaw - fpCam.yaw) * Math.min(1, dt * 16);
    fpCam.pitch += (fpCam.targetPitch - fpCam.pitch) * Math.min(1, dt * 16);

    const isSport = v.model === "sportsbike";
    const seatFwd = isSport ? -0.08 : -0.14;
    const bumpY =
      !reducedMotion && ctx.vehicleBumpShake > 0
        ? Math.sin(nowMs * 0.082) * ctx.vehicleBumpShake * 0.22
        : 0;
    const eyeY =
      effectiveGroundY +
      (isSport ? 1.24 : 1.35) +
      bumpY +
      (reducedMotion ? 0 : Math.sin(nowMs * 0.025) * 0.006 * Math.min(1, Math.abs(v.drivetrain.speedKph) / 80));
    const camX = playerWorldX + Math.sin(bikeYaw) * seatFwd;
    const camZ = playerWorldZ + Math.cos(bikeYaw) * seatFwd;
    const cosP = Math.cos(fpCam.pitch);

    // Subtle natural helmet banking roll into corners!
    const bankRoll = reducedMotion ? 0 : v.drivetrain.leanAngle * 0.42;
    camera.up.set(Math.sin(bankRoll) * Math.cos(fpCam.yaw), Math.cos(bankRoll), -Math.sin(bankRoll) * Math.sin(fpCam.yaw));
    camera.position.set(camX, eyeY, camZ);
    desiredTargetScratch.set(
      camX + Math.sin(fpCam.yaw) * cosP * 10,
      eyeY + Math.sin(fpCam.pitch) * 10,
      camZ + Math.cos(fpCam.yaw) * cosP * 10,
    );
    camera.lookAt(desiredTargetScratch);
  } else if (isFirstPerson) {
    camera.up.set(0, 1, 0);
    fpCam.yaw += (fpCam.targetYaw - fpCam.yaw) * Math.min(1, dt * 14);
    fpCam.pitch += (fpCam.targetPitch - fpCam.pitch) * Math.min(1, dt * 14);
    const isSeated = ctx.activeInterior
      ? Boolean(interiorPlayer.seatedStation)
      : Boolean(selfAvatar.sittingAtDeskUserId || selfAvatar.sittingSpot);
    const walkBob =
      selfAvatar.isMoving && !reducedMotion && !isSeated
        ? Math.abs(Math.sin(selfAvatar.walkPhase)) * 0.055
        : 0;
    const eyeY =
      effectiveGroundY + (isSeated ? 0.94 : 1.32) + selfAvatar.jumpY + walkBob;
    const cosP = Math.cos(fpCam.pitch);

    camera.position.set(playerWorldX, eyeY, playerWorldZ);
    desiredTargetScratch.set(
      playerWorldX + Math.sin(fpCam.yaw) * cosP * 6,
      eyeY + Math.sin(fpCam.pitch) * 6,
      playerWorldZ + Math.cos(fpCam.yaw) * cosP * 6,
    );
    camera.lookAt(desiredTargetScratch);
  } else if (ctx.state.isOnboarding && !ctx.activeInterior) {
    camera.up.set(0, 1, 0);
    if (!reducedMotion) {
      orbit.targetYaw += dt * 0.16;
    }
    orbit.yaw += (orbit.targetYaw - orbit.yaw) * Math.min(1, dt * 4);
    orbit.pitch += (0.58 - orbit.pitch) * Math.min(1, dt * 4);
    orbit.distance += (27 - orbit.distance) * Math.min(1, dt * 3.5);
    desiredTargetScratch.set(playerWorldX, effectiveGroundY + 1.4, playerWorldZ);
    orbit.lookAt.lerp(desiredTargetScratch, Math.min(1, dt * 5));
    const bumpY =
      !reducedMotion && ctx.vehicleBumpShake > 0
        ? Math.sin(nowMs * 0.082) * ctx.vehicleBumpShake * 0.28
        : 0;
    const horiz = Math.cos(orbit.pitch) * orbit.distance;
    camera.position.set(
      orbit.lookAt.x + Math.sin(orbit.yaw) * horiz,
      orbit.lookAt.y + Math.sin(orbit.pitch) * orbit.distance + bumpY,
      orbit.lookAt.z + Math.cos(orbit.yaw) * horiz,
    );
    camera.lookAt(orbit.lookAt);
  } else {
    camera.up.set(0, 1, 0);
    // Smooth chase camera alignment behind active motorcycle while cruising forward (zero camera fighting!)
    if (
      v?.kind === "motorcycle" &&
      !ctx.dragState &&
      (ctx.state.cameraMode === "follow" || ctx.state.cameraMode === "close") &&
      v.drivetrain.speedKph > 4
    ) {
      const chaseYaw = selfAvatar.yaw + Math.PI;
      let yDiff = chaseYaw - orbit.targetYaw;
      while (yDiff > Math.PI) yDiff -= Math.PI * 2;
      while (yDiff < -Math.PI) yDiff += Math.PI * 2;
      const alignRate = Math.min(1, dt * (1.8 + (v.drivetrain.speedKph / 145) * 3.4));
      orbit.targetYaw += yDiff * alignRate;
    }

    if (!ctx.notifiedReady && !ctx.activeInterior) {
      // Hold poised at arrival vantage while warming shaders, shadows & LOD behind the arrival curtain
      desiredTargetScratch.set(playerWorldX, effectiveGroundY + 1.05, playerWorldZ);
      orbit.lookAt.copy(desiredTargetScratch);
      const horiz = Math.cos(orbit.pitch) * orbit.distance;
      camera.position.set(
        orbit.lookAt.x + Math.sin(orbit.yaw) * horiz,
        orbit.lookAt.y + Math.sin(orbit.pitch) * orbit.distance,
        orbit.lookAt.z + Math.cos(orbit.yaw) * horiz,
      );
      camera.lookAt(orbit.lookAt);
      return;
    }

    const isArriving = !ctx.activeInterior && ctx.arrivalEndMs > nowMs;
    const arrivalDur = Math.max(1, ctx.arrivalEndMs - ctx.arrivalStartMs);
    const zoomDamp = isArriving
      ? Math.min(1, dt * (2.8 + ((nowMs - ctx.arrivalStartMs) / arrivalDur) * 3.6))
      : Math.min(1, dt * 12);
    orbit.yaw += (orbit.targetYaw - orbit.yaw) * (isArriving ? zoomDamp : damp);
    orbit.pitch += (orbit.targetPitch - orbit.pitch) * (isArriving ? zoomDamp : damp);
    const modeDist =
      ctx.state.cameraMode === "close"
        ? Math.min(orbit.targetDistance, 7.6)
        : v?.kind === "motorcycle"
          ? Math.min(orbit.targetDistance, 11.5 + (Math.abs(v.drivetrain.speedKph) / 145) * 2.4)
          : v?.kind === "jeepney"
            ? Math.max(orbit.targetDistance, 14.5)
            : orbit.targetDistance;
    orbit.distance += (modeDist - orbit.distance) * zoomDamp;

    if (ctx.state.cameraMode === "orbit") {
      if (ctx.activeInterior) {
        desiredTargetScratch.set(0, 1.0, ctx.activeInterior.cameraConfig.orbitLookZ);
      } else {
        desiredTargetScratch.set(0, 0.7, 1.4);
      }
    } else if (v?.kind === "motorcycle") {
      const lookAhead = Math.min(2.6, (Math.max(0, v.drivetrain.speedKph) / 145) * 2.6);
      desiredTargetScratch.set(
        playerWorldX + Math.sin(selfAvatar.yaw) * lookAhead,
        effectiveGroundY + 1.02,
        playerWorldZ + Math.cos(selfAvatar.yaw) * lookAhead,
      );
    } else {
      desiredTargetScratch.set(playerWorldX, effectiveGroundY + 1.05, playerWorldZ);
    }
    orbit.lookAt.lerp(desiredTargetScratch, damp);

    const bumpY =
      !reducedMotion && ctx.vehicleBumpShake > 0
        ? Math.sin(nowMs * 0.082) * ctx.vehicleBumpShake * 0.28
        : 0;
    const horiz = Math.cos(orbit.pitch) * orbit.distance;
    camera.position.set(
      orbit.lookAt.x + Math.sin(orbit.yaw) * horiz,
      orbit.lookAt.y + Math.sin(orbit.pitch) * orbit.distance + bumpY,
      orbit.lookAt.z + Math.cos(orbit.yaw) * horiz,
    );
    camera.lookAt(orbit.lookAt);
  }
}
