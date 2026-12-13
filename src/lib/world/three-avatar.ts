import type * as THREE from "three";
import { updateAvatarPose } from "@/lib/world/avatar/avatar-animation";
import { buildAvatarRigParts } from "@/lib/world/avatar/avatar-rig-builder";
import type {
  AvatarAnimState,
  AvatarPoseOptions,
  AvatarSharedKit,
  CreateAvatarRigOptions,
  ThreeAvatarRig,
} from "@/lib/world/avatar/avatar-types";
import { buildAvatarAccessory } from "@/lib/world/avatar-accessories";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type { WorldAccessoryId, WorldAvatarStyle } from "@/lib/world/types";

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
  };
  let currentAccessory: WorldAccessoryId = style.accessory;

  function applyStyle(nextStyle: WorldAvatarStyle) {
    parts.shirtMat.color.set(nextStyle.shirtColor);
    parts.skinMat.color.set(nextStyle.skinColor);
    if (nextStyle.accessory !== currentAccessory) {
      disposeObject3DTree(three, parts.accessoryGroup);
      parts.accessoryGroup.add(buildAvatarAccessory(three, nextStyle.accessory));
      currentAccessory = nextStyle.accessory;
    }
  }

  function updatePose(poseOpts: AvatarPoseOptions) {
    updateAvatarPose(parts, animState, poseOpts);
  }

  function dispose() {
    disposeObject3DTree(three, parts.accessoryGroup);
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
