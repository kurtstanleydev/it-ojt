import type * as THREE from "three";
import { updateAvatarPose } from "@/lib/world/avatar/avatar-animation";
import {
  buildAvatarBodyFeatures,
  buildAvatarHeadFeatures,
  buildWheelchairRig,
} from "@/lib/world/avatar/avatar-custom-meshes";
import { buildAvatarRigParts } from "@/lib/world/avatar/avatar-rig-builder";
import {
  avatarStyleMeshKey,
  resolveAvatarStyle,
} from "@/lib/world/avatar/avatar-style-catalog";
import type {
  AvatarAnimState,
  AvatarPoseOptions,
  AvatarSharedKit,
  CreateAvatarRigOptions,
  ThreeAvatarRig,
} from "@/lib/world/avatar/avatar-types";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type { WorldAvatarStyle } from "@/lib/world/types";

export { createAvatarSharedKit } from "@/lib/world/avatar/avatar-kit";
export type {
  AvatarPoseOptions,
  AvatarSharedKit,
  CreateAvatarRigOptions,
  ThreeAvatarRig,
} from "@/lib/world/avatar/avatar-types";

let avatarSeedCounter = 0;

export function createThreeAvatarRig(
  three: typeof THREE,
  kit: AvatarSharedKit,
  style: WorldAvatarStyle,
  opts?: CreateAvatarRigOptions,
): ThreeAvatarRig {
  const parts = buildAvatarRigParts(three, kit, style, opts);
  const animState: AvatarAnimState = {
    blinkOffset: (avatarSeedCounter++ * 1.37) % 3.8,
    moveBlend: 0,
    smoothTurnLean: 0,
    smoothLookYaw: 0,
    packBounceY: 0,
    packBounceVy: 0,
    lanyardSwing: 0,
    lanyardSwingVel: 0,
  };
  const protectedMats = new Set<THREE.Material>([
    parts.skinMat,
    parts.shirtMat,
    parts.pantsMat,
  ]);
  let currentMeshKey = avatarStyleMeshKey(parts.resolvedStyle);

  function applyStyle(nextStyle: WorldAvatarStyle) {
    const resolved = resolveAvatarStyle(nextStyle);
    parts.resolvedStyle = resolved;
    parts.shirtMat.color.set(resolved.shirtColor);
    parts.skinMat.color.set(resolved.skinColor);
    parts.pantsMat.color.set(resolved.pantsColor);
    parts.shoeMat.color.set(resolved.shoeColor);

    const targetTorsoGeo =
      resolved.posture === "hunchback"
        ? parts.kit.kubaTorsoGeo
        : resolved.posture === "slouch"
          ? parts.kit.slouchTorsoGeo
          : parts.kit.torsoGeo;
    if (parts.torso.geometry !== targetTorsoGeo) {
      parts.torso.geometry = targetTorsoGeo;
    }
    const targetHeadGeo = parts.kit.headGeos[resolved.chinStyle];
    if (parts.head.geometry !== targetHeadGeo) {
      parts.head.geometry = targetHeadGeo;
    }

    const isSando = resolved.outfitStyle === "sando";
    if (parts.leftSleeveMesh) {
      parts.leftSleeveMesh.material = isSando ? parts.skinMat : parts.shirtMat;
    }
    if (parts.rightSleeveMesh) {
      parts.rightSleeveMesh.material = isSando ? parts.skinMat : parts.shirtMat;
    }
    if (parts.leftArmCuffMesh) parts.leftArmCuffMesh.visible = !isSando;
    if (parts.rightArmCuffMesh) parts.rightArmCuffMesh.visible = !isSando;

    const nextKey = avatarStyleMeshKey(resolved);
    if (nextKey !== currentMeshKey) {
      currentMeshKey = nextKey;

      disposeObject3DTree(three, parts.accessoryGroup, true, protectedMats);
      parts.accessoryGroup.add(
        buildAvatarHeadFeatures(three, resolved, parts.skinMat),
      );

      disposeObject3DTree(three, parts.bodyFeatureGroup, true, protectedMats);
      parts.bodyFeatureGroup.add(
        buildAvatarBodyFeatures(three, resolved, parts.shirtMat, parts.pantsMat),
      );

      disposeObject3DTree(three, parts.wheelchairMount);
      if (resolved.mobility === "wheelchair") {
        const wc = buildWheelchairRig(three, resolved.wheelchairColor);
        parts.wheelchairMount.add(wc.group);
        parts.wheelchair = wc;
      } else {
        parts.wheelchair = null;
      }
    }
  }

  function updatePose(poseOpts: AvatarPoseOptions) {
    updateAvatarPose(parts, animState, poseOpts);
  }

  function dispose() {
    // Detach BEFORE parent scene disposal so shared kit geometries/materials/shadowTex are never disposed.
    parts.root.removeFromParent();
    disposeObject3DTree(three, parts.accessoryGroup, true, protectedMats);
    disposeObject3DTree(three, parts.bodyFeatureGroup, true, protectedMats);
    disposeObject3DTree(three, parts.wheelchairMount);
    for (const m of parts.ownedMats) m.dispose();
    for (const g of parts.ownedGeos) g.dispose();
  }

  return {
    root: parts.root,
    bodyGroup: parts.bodyGroup,
    showcaseMount: parts.showcaseMount,
    leftHandMount: parts.leftHandMount,
    rightHandMount: parts.rightHandMount,
    applyStyle,
    updatePose,
    dispose,
  };
}
