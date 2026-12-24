import { applyActivityCamera } from "@/lib/world/engine/engine-activities";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { GYM_MINIGAME_SPECS } from "@/lib/world/gym-minigames";
import { computeDeskShowcaseCameraInto } from "@/lib/world/studio/desk-showcase-camera";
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
  const sprintFovBoost =
    isFirstPerson && !v && selfAvatar.isMoving && selfAvatar.isSprinting ? 5.5 : 0;
  const motoFovBoost =
    v?.kind === "motorcycle"
      ? Math.min(11, (Math.abs(v.drivetrain.speedKph) / 145) * 11.5)
      : v?.kind === "jeepney"
        ? 3.5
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
            ? 74 + motoFovBoost + sprintFovBoost
            : 42 + motoFovBoost;
  const targetNear =
    isFirstPerson
      ? 0.12
      : fcPose?.active ||
          boxPose?.active ||
          bPose ||
          ctx.activeShowcase ||
          ctx.activeWorkoutStation ||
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
    // Dedicated Pro Arena Full-Court Camera (Broadcast Sideline + 2K Behind-the-Back!)
    camera.up.set(0, 1, 0);
    const focusZ = Math.max(-7.8, Math.min(7.8, fcPose.cameraFocusDz));
    const isDunk = fcPose.ball.kind === "shot" && fcPose.ball.shotKind === "dunk";

    let shakeX = 0;
    let shakeY = 0;
    if (ctx.basketballCameraShake > 0) {
      ctx.basketballCameraShake = Math.max(0, ctx.basketballCameraShake - dt);
      if (!reducedMotion) {
        const amp = ctx.basketballCameraShake * 0.3;
        shakeX = Math.sin(nowMs * 0.068) * amp;
        shakeY = Math.cos(nowMs * 0.084) * amp * 0.7;
      }
    }

    if (fcPose.camView === "2k") {
      // Classic NBA 2K Behind-the-Action Camera tracking North/South flow
      const camX = fcPose.cameraFocusDx * 0.45 + shakeX;
      const camY = (isDunk ? 5.6 : 6.8) + shakeY;
      const camZ = focusZ + (isDunk ? 9.8 : 11.8);
      camera.position.lerp(desiredTargetScratch.set(camX, camY, camZ), Math.min(1, dt * 6.5));
      desiredTargetScratch.set(fcPose.cameraFocusDx * 0.28, isDunk ? 1.85 : 1.15, focusZ - 2.4);
    } else {
      // Pro NBA Broadcast East Sideline Camera (North Hoop RIGHT, South Hoop LEFT!)
      camera.position.lerp(
        desiredTargetScratch.set(
          (isDunk ? 13.8 : 16.2) + shakeX,
          (isDunk ? 6.6 : 8.2) + shakeY,
          focusZ * 0.78,
        ),
        Math.min(1, dt * 6.5),
      );
      desiredTargetScratch.set(
        -0.4 + fcPose.cameraFocusDx * 0.22,
        isDunk ? 1.85 : 1.15,
        focusZ * 0.86,
      );
    }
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
    // Dedicated Pro Arena Half-Court Camera (Broadcast Sideline + 2K Behind-the-Back)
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
        const amp = ctx.basketballCameraShake * 0.3;
        shakeX = Math.sin(nowMs * 0.068) * amp;
        shakeY = Math.cos(nowMs * 0.084) * amp * 0.7;
      }
    }

    if (bPose.camView === "broadcast") {
      const camX = (isDunk ? 11.4 : 13.6) + focusX * 0.2 + shakeX;
      const camY = (isDunk ? 5.2 : isHighArc ? 6.8 : bPose.inZone ? 5.8 : 6.3) + shakeY;
      const camZ = -5.6 + focusZ * 0.26;
      camera.position.lerp(desiredTargetScratch.set(camX, camY, camZ), Math.min(1, dt * 7.2));
      desiredTargetScratch.set(
        -0.25 + focusX * 0.22,
        isDunk ? 1.95 : isHighArc ? 2.2 : 1.25,
        -7.4 + focusZ * 0.24,
      );
    } else {
      const camX = focusX * 0.44 + shakeX;
      const camY = (isDunk ? 5.4 : isHighArc ? 7.2 : bPose.inZone ? 6.4 : 6.8) + shakeY;
      const camZ = (isDunk ? -0.4 : 1.8) + Math.max(-5.5, focusZ + 5.5) * 0.36;
      camera.position.lerp(desiredTargetScratch.set(camX, camY, camZ), Math.min(1, dt * 7.5));
      desiredTargetScratch.set(
        focusX * 0.28,
        isDunk ? 1.95 : isHighArc ? 2.15 : 1.25,
        -7.8 + focusZ * 0.2,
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
    // True First-Person Helmet Cockpit POV with Pointer-Lock free-look & natural apex turn-in anticipation
    const bikeYaw = selfAvatar.yaw + v.drivetrain.driftAngle * 0.45;
    const isPointerLocked = document.pointerLockElement === ctx.renderer.domElement;
    if (!ctx.dragState && !isPointerLocked) {
      const apexAnticipation = reducedMotion ? 0 : -v.drivetrain.smoothedSteer * Math.min(1, Math.abs(v.drivetrain.speedKph) / 55) * 0.14;
      let yDiff = bikeYaw + apexAnticipation - fpCam.targetYaw;
      while (yDiff > Math.PI) yDiff -= Math.PI * 2;
      while (yDiff < -Math.PI) yDiff += Math.PI * 2;
      const alignRate = Math.min(1, dt * (Math.abs(v.drivetrain.speedKph) > 16 ? 3.2 : 1.4));
      fpCam.targetYaw += yDiff * alignRate;
      const desiredPitch = -0.055 - v.drivetrain.pitchAngle * 0.42 + v.humpState.pitchRad * 0.6;
      fpCam.targetPitch += (desiredPitch - fpCam.targetPitch) * Math.min(1, dt * 4.5);
    }
    const fpAlpha = 1 - Math.exp(-18 * dt);
    fpCam.yaw += (fpCam.targetYaw - fpCam.yaw) * fpAlpha;
    fpCam.pitch += (fpCam.targetPitch - fpCam.pitch) * fpAlpha;

    const isSport = v.model === "sportsbike";
    const seatFwd = isSport ? 0.04 : -0.02;
    const bumpY =
      !reducedMotion && ctx.vehicleBumpShake > 0
        ? Math.sin(nowMs * 0.082) * ctx.vehicleBumpShake * 0.18
        : 0;
    const eyeY =
      effectiveGroundY +
      (isSport ? 1.28 : 1.38) +
      bumpY +
      (reducedMotion ? 0 : Math.sin(nowMs * 0.025) * 0.005 * Math.min(1, Math.abs(v.drivetrain.speedKph) / 85));
    const camX = playerWorldX + Math.sin(bikeYaw) * seatFwd;
    const camZ = playerWorldZ + Math.cos(bikeYaw) * seatFwd;
    const cosP = Math.cos(fpCam.pitch);

    // Subtle natural helmet banking roll into corners!
    const bankRoll = reducedMotion ? 0 : v.drivetrain.leanAngle * 0.36;
    camera.up.set(Math.sin(bankRoll) * Math.cos(fpCam.yaw), Math.cos(bankRoll), -Math.sin(bankRoll) * Math.sin(fpCam.yaw));
    camera.position.set(camX, eyeY, camZ);
    desiredTargetScratch.set(
      camX + Math.sin(fpCam.yaw) * cosP * 10,
      eyeY + Math.sin(fpCam.pitch) * 10,
      camZ + Math.cos(fpCam.yaw) * cosP * 10,
    );
    camera.lookAt(desiredTargetScratch);
  } else if (isFirstPerson && v?.kind === "jeepney") {
    // True First-Person BAYAN Jeepney Passenger Seat POV looking out the windshield & side rail
    const jeepYaw = selfAvatar.yaw;
    if (!ctx.dragState && document.pointerLockElement !== ctx.renderer.domElement) {
      let yDiff = jeepYaw - fpCam.targetYaw;
      while (yDiff > Math.PI) yDiff -= Math.PI * 2;
      while (yDiff < -Math.PI) yDiff += Math.PI * 2;
      fpCam.targetYaw += yDiff * Math.min(1, dt * 3.8);
      fpCam.targetPitch += (-0.04 - fpCam.targetPitch) * Math.min(1, dt * 4.5);
    }
    fpCam.yaw += (fpCam.targetYaw - fpCam.yaw) * Math.min(1, dt * 16);
    fpCam.pitch += (fpCam.targetPitch - fpCam.pitch) * Math.min(1, dt * 16);

    const idleHum = reducedMotion ? 0 : Math.sin(nowMs * 0.022) * 0.008;
    const eyeY = effectiveGroundY + 1.54 + idleHum;
    const benchSide = 0.42;
    const camX = playerWorldX + Math.cos(jeepYaw) * benchSide;
    const camZ = playerWorldZ - Math.sin(jeepYaw) * benchSide;
    const cosP = Math.cos(fpCam.pitch);
    camera.up.set(0, 1, 0);
    camera.position.set(camX, eyeY, camZ);
    desiredTargetScratch.set(
      camX + Math.sin(fpCam.yaw) * cosP * 10,
      eyeY + Math.sin(fpCam.pitch) * 10,
      camZ + Math.cos(fpCam.yaw) * cosP * 10,
    );
    camera.lookAt(desiredTargetScratch);
  } else if (isFirstPerson) {
    // Natural First-Person walking & seated camera with smooth figure-8 gait, landing cushion, and subtle strafe bank
    const fpAlpha = 1 - Math.exp(-20 * dt);
    fpCam.yaw += (fpCam.targetYaw - fpCam.yaw) * fpAlpha;
    fpCam.pitch += (fpCam.targetPitch - fpCam.pitch) * fpAlpha;
    const isSeated = ctx.activeInterior
      ? Boolean(interiorPlayer.seatedStation)
      : Boolean(selfAvatar.sittingAtDeskUserId || selfAvatar.sittingSpot);
    const movingOnFoot = selfAvatar.isMoving && !reducedMotion && !isSeated && selfAvatar.jumpY <= 0.01;
    const bobAmp = selfAvatar.isSprinting ? 0.046 : 0.028;
    const bobY = movingOnFoot ? -Math.cos(selfAvatar.walkPhase * 2) * bobAmp : 0;
    const bobSide = movingOnFoot ? Math.sin(selfAvatar.walkPhase) * bobAmp * 0.55 : 0;
    const landDip = reducedMotion ? 0 : -ctx.selfLandingSquash * 0.14;
    const eyeY = effectiveGroundY + (isSeated ? 1.08 : 1.56) + selfAvatar.jumpY + bobY + landDip;

    const sinY = Math.sin(fpCam.yaw);
    const cosY = Math.cos(fpCam.yaw);
    const camX = playerWorldX + cosY * bobSide;
    const camZ = playerWorldZ - sinY * bobSide;
    const cosP = Math.cos(fpCam.pitch);

    // Subtle natural banking roll when strafing left/right
    const strafeInput = (ctx.keys.has("d") || ctx.keys.has("arrowright") ? 1 : 0) - (ctx.keys.has("a") || ctx.keys.has("arrowleft") ? 1 : 0);
    const bankRoll = movingOnFoot ? -strafeInput * 0.018 : 0;
    camera.up.set(Math.sin(bankRoll) * cosY, Math.cos(bankRoll), -Math.sin(bankRoll) * sinY);
    camera.position.set(camX, eyeY, camZ);
    desiredTargetScratch.set(
      camX + sinY * cosP * 8,
      eyeY + Math.sin(fpCam.pitch) * 8,
      camZ + cosY * cosP * 8,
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
