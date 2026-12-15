import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import type { BoxingLivePose } from "@/lib/world/games/boxing-sim";
import { SpatialHitboxGrid } from "@/lib/world/hitboxes";
import { toInteriorWorldBounds } from "@/lib/world/layout";
import { animateShopKeeper } from "@/lib/world/interiors/shop-shell";
import { buildGymBoxingArena3d } from "@/lib/world/interiors/moby-gym/gym-boxing-arena-3d";
import {
  buildGymBoxingRing,
  GYM_BOXING_RING_CENTER,
} from "@/lib/world/interiors/moby-gym/gym-boxing-ring";
import { buildGymLockersAndCardio } from "@/lib/world/interiors/moby-gym/gym-cardio-machines";
import {
  buildMobyGymLayoutData,
  MOBY_GYM_CAMERA_CONFIG,
  MOBY_GYM_EXPANDED_BOUNDS,
  MOBY_GYM_META,
} from "@/lib/world/interiors/moby-gym/gym-layout";
import {
  buildGymOverhead,
  buildGymReception,
  createGymShellContext,
} from "@/lib/world/interiors/moby-gym/gym-shell";
import { buildGymWeightsAndTurf } from "@/lib/world/interiors/moby-gym/gym-weights-ring";
import type { AvatarSharedKit } from "@/lib/world/three-avatar";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type { BuiltShopInterior } from "@/lib/world/three-shop-interiors";
import { isLowQuality } from "@/lib/world/graphics-profile";
import type {
  GymWorkoutLiveState,
  WorldGraphicsQuality,
} from "@/lib/world/types";

export {
  buildMobyGymLayoutData,
  GYM_BOXING_RING_CENTER,
  MOBY_GYM_CAMERA_CONFIG,
  MOBY_GYM_EXPANDED_BOUNDS,
  MOBY_GYM_META,
};

export type BuiltMobyGymInterior = BuiltShopInterior & {
  applyBoxingPose: (pose: BoxingLivePose | null) => void;
};

/**
 * Expanded, fully outfitted modern-industrial Moby Gym interior (18.4m x 13.6m):
 * Reception & Protein Bar, Olympic Squat Cage + Platform, Backlit Mirror + 24 Instanced Dumbbells,
 * Dual-Tower Cable Crossover, Emerald Sprint Turf + Push Sled, 3 Treadmills, Air Bike, Rower,
 * Boxing Bag, 8 Instanced Lockers, Stretching Mats & HVLS Fans — lazy-built & disposed cleanly!
 */
export function buildMobyGymInterior(
  three: typeof THREE,
  avatarKit: AvatarSharedKit,
  anisotropy: number,
): BuiltMobyGymInterior {
  const { hitboxes, stations } = buildMobyGymLayoutData();
  const ctx = createGymShellContext(three, anisotropy);
  const { root, balancedGroup, highGroup, floorMesh, interactables } = ctx;

  const { keeperPos, keeperRig } = buildGymReception(ctx, avatarKit);
  const {
    cageX,
    cageZ,
    cableX,
    sledX,
    olyBarGroup,
    cableStacks,
    cablePulleys,
    cableLineL,
    cableLineR,
    sledGroup,
  } = buildGymWeightsAndTurf(ctx);
  const {
    bagPivot,
    tmBeltStripes,
    airWheel,
    rowX,
    rowAccent,
    rowSeat,
    rowHandle,
    rowChain,
  } = buildGymLockersAndCardio(ctx);
  const spinFans = buildGymOverhead(ctx);
  buildGymBoxingRing(ctx);
  const boxingArena = buildGymBoxingArena3d(three, root);

  const gymLive = new Set<THREE.Object3D>([
    balancedGroup,
    highGroup,
    keeperRig.root,
    olyBarGroup,
    ...cableStacks,
    ...cablePulleys,
    cableLineL,
    cableLineR,
    sledGroup,
    bagPivot,
    ...tmBeltStripes,
    airWheel,
    rowAccent,
    rowSeat,
    rowHandle,
    rowChain,
    ...spinFans,
    boxingArena.group,
    ...interactables,
  ]);
  const gymOpt = { liveRoots: gymLive, disposeReplaced: true, ownerRootForDispose: root };
  optimizeStaticSubtree(three, root, gymOpt);
  optimizeStaticSubtree(three, balancedGroup, { ...gymOpt, chunkSize: 6, keepRootDynamic: true });
  optimizeStaticSubtree(three, highGroup, { ...gymOpt, chunkSize: 6, keepRootDynamic: true });

  const hitboxGrid = new SpatialHitboxGrid(
    hitboxes,
    toInteriorWorldBounds(MOBY_GYM_EXPANDED_BOUNDS),
    2.0,
  );

  let activeQuality: WorldGraphicsQuality = "balanced";
  let activeBoxingPose: BoxingLivePose | null = null;
  let bagSwingAngle = 0;
  let bagSwingVel = 0;
  let lastImpactSeq = 0;

  function applyBoxingPose(pose: BoxingLivePose | null) {
    activeBoxingPose = pose;
    if (!pose || !pose.active) {
      boxingArena.updateBoxingPose(null, 0, 0, false);
    }
  }

  function setQuality(quality: WorldGraphicsQuality) {
    activeQuality = quality;
    balancedGroup.visible = !isLowQuality(quality);
    highGroup.visible = quality === "high";
  }

  const cableTargetScratch = new three.Vector3();

  function orientCable(
    line: THREE.Mesh,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
  ) {
    line.visible = true;
    line.position.set(ax, ay, az);
    cableTargetScratch.set(bx, by, bz);
    line.lookAt(cableTargetScratch);
    const dist = Math.hypot(bx - ax, by - ay, bz - az);
    line.scale.set(1, 1, Math.max(0.05, dist));
  }

  function applyWorkoutPose(workout: GymWorkoutLiveState | null, dt: number) {
    // Reset all animated equipment smoothly back to rest position when idle
    if (!workout) {
      olyBarGroup.position.x += (cageX - olyBarGroup.position.x) * Math.min(1, dt * 10);
      olyBarGroup.position.y += (1.38 - olyBarGroup.position.y) * Math.min(1, dt * 10);
      olyBarGroup.position.z += (cageZ - 0.45 - olyBarGroup.position.z) * Math.min(1, dt * 10);
      sledGroup.position.z += (0.35 - sledGroup.position.z) * Math.min(1, dt * 6);
      rowSeat.position.z += (4.78 - rowSeat.position.z) * Math.min(1, dt * 8);
      rowHandle.position.set(rowX, 0.66, 4.04);
      orientCable(rowChain, rowX, 0.56, 3.75, rowX, 0.66, 4.04);
      cableLineL.visible = false;
      cableLineR.visible = false;
      for (const s of cableStacks) s.position.y += (0.68 - s.position.y) * Math.min(1, dt * 10);
      for (const p of cablePulleys) p.position.y += (1.55 - p.position.y) * Math.min(1, dt * 10);
      lastImpactSeq = 0;
      return;
    }

    cableLineL.visible = false;
    cableLineR.visible = false;

    if (workout.kind === "squat-bench") {
      // Barbell Bench Press: real 3D Olympic barbell lowers to chest & presses to lockout right in the villager's hands!
      const lift = Math.max(0, Math.min(1, workout.phase));
      const targetY = 0.96 + lift * 0.3;
      const targetZ = -4.98;
      olyBarGroup.position.x += (cageX - olyBarGroup.position.x) * Math.min(1, dt * 16);
      olyBarGroup.position.y += (targetY - olyBarGroup.position.y) * Math.min(1, dt * 18);
      olyBarGroup.position.z += (targetZ - olyBarGroup.position.z) * Math.min(1, dt * 16);
    } else if (workout.kind === "boxing-bag") {
      if (workout.impactSeq !== lastImpactSeq) {
        lastImpactSeq = workout.impactSeq;
        bagSwingVel = 4.5 + workout.intensity * 4.0;
      }
    } else if (workout.kind === "turf-sled") {
      // Prowler Sled Push: sled & villager sprint together North across 5M turf with hands gripping the orange poles!
      const sledZ = 2.4 - Math.max(0, Math.min(1, workout.trackProgress)) * 3.4;
      sledGroup.position.z += (sledZ - sledGroup.position.z) * Math.min(1, dt * 12);
      return { overridePlayerPos: { x: sledX, z: sledGroup.position.z + 0.66 } };
    } else if (workout.kind === "ergo-row") {
      // Indoor Rowing Ergometer: villager glides cleanly ON TOP of the Concept2 seat while pulling the handle & chain!
      const pull = Math.max(0, Math.min(1, workout.phase));
      const targetSeatZ = 4.34 + pull * 0.52;
      rowSeat.position.z += (targetSeatZ - rowSeat.position.z) * Math.min(1, dt * 14);
      const handleZ = rowSeat.position.z - 0.38 + pull * 0.24;
      const handleY = 0.72 + pull * 0.08;
      rowHandle.position.set(rowX, handleY, handleZ);
      orientCable(rowChain, rowX, 0.56, 3.75, rowX, handleY, handleZ);
      rowAccent.rotation.x += dt * (4 + workout.intensity * 10);
      return { overridePlayerPos: { x: rowX, z: rowSeat.position.z } };
    } else if (workout.kind === "cable-fly") {
      // Cable Crossover Chest Fly (rotated N-S): taut steel cables pull both weight stacks UP as arms sweep inward!
      const sq = Math.max(0, Math.min(1, workout.phase));
      const pulleyY = 1.55 - sq * 0.22;
      for (const s of cableStacks) s.position.y = 0.68 + sq * 0.88;
      for (const p of cablePulleys) p.position.y = pulleyY;
      const handZ = 0.54 - sq * 0.38;
      const handY = 0.92 + sq * 0.06;
      const handX = -3.35 + 0.14 + sq * 0.24;
      orientCable(cableLineL, cableX, pulleyY, -1.57, handX, handY, -handZ);
      orientCable(cableLineR, cableX, pulleyY, 1.57, handX, handY, handZ);
    } else if (workout.kind === "treadmill-run") {
      const beltSpeed = 0.65 + workout.intensity * 2.1;
      for (const stMesh of tmBeltStripes) {
        stMesh.position.z += beltSpeed * dt;
        if (stMesh.position.z > 5.42) stMesh.position.z -= 1.56;
      }
      airWheel.rotation.z -= dt * (4 + workout.intensity * 10);
    }
  }

  function animate(
    nowSec: number,
    dt: number,
    playerX: number,
    playerZ: number,
    reducedMotion: boolean,
  ) {
    animateShopKeeper(keeperRig, keeperPos, playerX, playerZ, nowSec, dt, reducedMotion);
    boxingArena.updateBoxingPose(activeBoxingPose, dt, nowSec, reducedMotion, activeQuality);

    // Spring-damper physics on the heavy punching bag (recoils realistically on punches!)
    if (!reducedMotion) {
      const springAccel = -26 * bagSwingAngle - 4.2 * bagSwingVel;
      bagSwingVel += springAccel * dt;
      bagSwingAngle = Math.max(-0.55, Math.min(0.55, bagSwingAngle + bagSwingVel * dt));
      const idleSway = activeQuality === "high" ? Math.sin(nowSec * 1.9) * 0.035 : 0;
      bagPivot.rotation.z = bagSwingAngle + idleSway;

      if (!isLowQuality(activeQuality)) {
        airWheel.rotation.z -= dt * 2.2;
      }
      if (activeQuality === "high") {
        for (const f of spinFans) f.rotation.y += dt * 2.8;
      }
    }
  }

  function dispose() {
    boxingArena.dispose();
    keeperRig.dispose();
    disposeObject3DTree(three, root);
  }

  return {
    shopId: "gym",
    meta: MOBY_GYM_META,
    bounds: MOBY_GYM_EXPANDED_BOUNDS,
    cameraConfig: MOBY_GYM_CAMERA_CONFIG,
    root,
    floorMesh,
    interactables,
    hitboxes,
    hitboxGrid,
    stations,
    keeperRig,
    keeperPos,
    keeperName: MOBY_GYM_META.keeperName,
    sceneBg: "#151E2E",
    fogColor: "#151E2E",
    ambientHex: "#F1F5F9",
    ambientIntensity: 0.86,
    hemiSkyHex: "#E0F2FE",
    hemiGroundHex: "#475569",
    hemiIntensity: 1.12,
    sunIntensity: 1.15,
    setQuality,
    applyWorkoutPose,
    applyBoxingPose,
    animate,
    dispose,
  };
}
