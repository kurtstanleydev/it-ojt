import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { buildAvatarFaceDetails } from "@/lib/world/avatar/avatar-face-meshes";
import { buildAvatarHairGroup } from "@/lib/world/avatar/avatar-hair-meshes";
import type { ResolvedWorldAvatarStyle } from "@/lib/world/avatar/avatar-style-catalog";
import { buildAvatarAccessory } from "@/lib/world/avatar-accessories";

export {
  buildAvatarBodyFeatures,
  createCurvedTorsoGeometry,
} from "@/lib/world/avatar/avatar-body-meshes";
export { buildAvatarHairGroup } from "@/lib/world/avatar/avatar-hair-meshes";
export {
  buildWheelchairRig,
  type BuiltWheelchairRig,
} from "@/lib/world/avatar/avatar-wheelchair";

/**
 * Builds combined head feature customizations (12 hairstyles, headgear, layered
 * eyewear, eye styles, chin sculpting, facial hair, and face extras) cleanly batched.
 */
export function buildAvatarHeadFeatures(
  three: typeof THREE,
  style: ResolvedWorldAvatarStyle,
  skinMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new three.Group();

  g.add(buildAvatarHairGroup(three, style));
  if (style.accessory !== "none") {
    if (!(style.accessory === "glasses" && style.eyewear !== "none")) {
      const acc = buildAvatarAccessory(three, style.accessory, true);
      if (style.hairStyle === "afro") {
        if (
          style.accessory === "crown" ||
          style.accessory === "sprout" ||
          style.accessory === "ribbon" ||
          style.accessory === "sunhat" ||
          style.accessory === "cat-ears"
        ) {
          acc.position.y += 0.16;
        } else if (style.accessory === "headphones") {
          acc.scale.set(1.18, 1.14, 1.14);
          acc.position.y += 0.04;
        }
      }
      g.add(acc);
    }
  }

  const faceDetails = buildAvatarFaceDetails(three, style, skinMat);
  g.add(faceDetails);

  const liveRoots = new Set<THREE.Object3D>();
  const femLips = faceDetails.getObjectByName("avatar-fem-lips");
  if (femLips) liveRoots.add(femLips);

  optimizeStaticSubtree(three, g, {
    liveRoots,
    liveMaterials: new Set<THREE.Material>([skinMat]),
    keepRootDynamic: true,
    disposeReplaced: true,
  });
  return g;
}
