import type { EngineContext } from "@/lib/world/engine/engine-types";
import { GYM_MINIGAME_SPECS } from "@/lib/world/gym-minigames";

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
  const damp = Math.min(1, dt * 10);
  const targetFov =
    ctx.activeShowcase || ctx.activeWorkoutStation ? 46 : isFirstPerson ? 64 : 42;
  const targetNear =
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

  if (ctx.activeWorkoutStation && ctx.activeWorkoutPose) {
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
  } else if (isFirstPerson) {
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
  } else {
    const isArriving = !ctx.activeInterior && ctx.arrivalEndMs > nowMs;
    const zoomDamp = isArriving
      ? Math.min(1, dt * (2.6 + ((nowMs - ctx.arrivalStartMs) / 1650) * 3.5))
      : Math.min(1, dt * 12);
    orbit.yaw += (orbit.targetYaw - orbit.yaw) * (isArriving ? zoomDamp : damp);
    orbit.pitch += (orbit.targetPitch - orbit.pitch) * (isArriving ? zoomDamp : damp);
    const modeDist =
      ctx.state.cameraMode === "close"
        ? Math.min(orbit.targetDistance, 7.6)
        : orbit.targetDistance;
    orbit.distance += (modeDist - orbit.distance) * zoomDamp;

    if (ctx.state.cameraMode === "orbit") {
      if (ctx.activeInterior) {
        desiredTargetScratch.set(0, 1.0, ctx.activeInterior.cameraConfig.orbitLookZ);
      } else {
        desiredTargetScratch.set(0, 0.7, 1.4);
      }
    } else {
      desiredTargetScratch.set(playerWorldX, effectiveGroundY + 1.05, playerWorldZ);
    }
    orbit.lookAt.lerp(desiredTargetScratch, damp);

    const horiz = Math.cos(orbit.pitch) * orbit.distance;
    camera.position.set(
      orbit.lookAt.x + Math.sin(orbit.yaw) * horiz,
      orbit.lookAt.y + Math.sin(orbit.pitch) * orbit.distance,
      orbit.lookAt.z + Math.cos(orbit.yaw) * horiz,
    );
    camera.lookAt(orbit.lookAt);
  }
}
