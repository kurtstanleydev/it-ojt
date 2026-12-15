import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import type { AvatarRigParts } from "@/lib/world/avatar/avatar-types";
import type { WorldAvatarStyle } from "@/lib/world/types";

export const PICKLEBALL_GLAM_CALLOUTS = [
  "Serve na, mare!",
  "Slayyy dink shot!",
  "Out 'yan, sis!",
  "Kembot muna bago rally!",
  "Stay out of the Kitchen, besh!",
] as const;

export function isMaleAvatarStyle(style?: Pick<WorldAvatarStyle, "genderStyle"> | null): boolean {
  return style?.genderStyle !== "feminine";
}

export interface PickleballGlamOverlay {
  readonly skirtGroup: THREE.Group;
  readonly bowGroup: THREE.Group;
}

/**
 * Builds the non-destructive Pickleball court glam overlay (hot-pink pleated tennis skirt
 * with white trim & rear waist bow + pastel glam vest + oversized perched pink hair bow
 * + rosy cheek blushes). Hidden by default (`visible = false` -> 0 idle draws), toggled
 * live when a male avatar steps onto the SE Meadow Pickleball court and reverted cleanly on exit.
 */
export function buildPickleballGlamOverlay(
  three: typeof THREE,
  ownedGeos: THREE.BufferGeometry[],
  ownedMats: THREE.Material[],
): PickleballGlamOverlay {
  const hotPinkMat = new three.MeshLambertMaterial({ color: "#EC4899" });
  const pastelPinkMat = new three.MeshLambertMaterial({ color: "#F472B6" });
  const blushMat = new three.MeshLambertMaterial({ color: "#FB7185" });
  const whiteMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  const goldMat = new three.MeshLambertMaterial({ color: "#FDE047" });

  // 1. Flared pleated pink tennis skirt + white hem band + pastel glam top wrap + rear waist bow
  // Sized slightly proud of base torso (`r ~ 0.305`) & scaled live by `(buildWidth, 1, buildDepth)` so zero clipping!
  const skirtGroup = new three.Group();
  skirtGroup.name = "pickleball-glam-skirt";

  const skirt = new three.Mesh(new three.CylinderGeometry(0.285, 0.455, 0.3, 18, 1, false), hotPinkMat);
  skirt.position.set(0, 0.335, 0);
  skirtGroup.add(skirt);

  const hemStripe = new three.Mesh(new three.TorusGeometry(0.432, 0.023, 6, 18), whiteMat);
  hemStripe.rotation.x = Math.PI / 2;
  hemStripe.position.set(0, 0.205, 0);
  skirtGroup.add(hemStripe);

  const waistBand = new three.Mesh(new three.TorusGeometry(0.296, 0.028, 6, 18), whiteMat);
  waistBand.rotation.x = Math.PI / 2;
  waistBand.position.set(0, 0.475, 0);
  skirtGroup.add(waistBand);

  const cropBand = new three.Mesh(new three.CylinderGeometry(0.242, 0.308, 0.3, 16), pastelPinkMat);
  cropBand.position.set(0, 0.635, 0);
  skirtGroup.add(cropBand);

  const neckline = new three.Mesh(new three.TorusGeometry(0.232, 0.02, 6, 16), whiteMat);
  neckline.rotation.x = Math.PI / 2;
  neckline.position.set(0, 0.775, 0);
  skirtGroup.add(neckline);

  // Cute twin bow loops at the rear waist
  for (const side of [-1, 1] as const) {
    const loop = new three.Mesh(new three.SphereGeometry(0.068, 8, 6), pastelPinkMat);
    loop.scale.set(1.25, 0.72, 0.55);
    loop.position.set(side * 0.078, 0.47, -0.305);
    loop.rotation.z = side * 0.25;
    skirtGroup.add(loop);
  }
  const waistKnot = new three.Mesh(new three.SphereGeometry(0.044, 7, 6), goldMat);
  waistKnot.position.set(0, 0.47, -0.312);
  skirtGroup.add(waistKnot);

  optimizeStaticSubtree(three, skirtGroup, {
    keepRootDynamic: true,
    disposeReplaced: true,
    outCreatedGeos: ownedGeos,
    outCreatedMats: ownedMats,
  });
  skirtGroup.visible = false;

  // 2. Oversized pink hair ribbon bow perched cleanly above all hair styles + rosy glam blushes
  const bowGroup = new three.Group();
  bowGroup.name = "pickleball-glam-bow";

  const headband = new three.Mesh(new three.TorusGeometry(0.368, 0.025, 6, 18, Math.PI), pastelPinkMat);
  headband.position.set(0, 0.085, 0.03);
  bowGroup.add(headband);

  for (const side of [-1, 1] as const) {
    const wing = new three.Mesh(new three.SphereGeometry(0.12, 9, 7), hotPinkMat);
    wing.scale.set(1.42, 0.8, 0.5);
    wing.position.set(side * 0.135, 0.495, 0.085);
    wing.rotation.z = side * 0.26;
    bowGroup.add(wing);

    const ribbonTail = new three.Mesh(new three.BoxGeometry(0.056, 0.165, 0.022), pastelPinkMat);
    ribbonTail.position.set(side * 0.088, 0.39, 0.075);
    ribbonTail.rotation.z = -side * 0.22;
    bowGroup.add(ribbonTail);

    // Rosy glam cheek blush ovals
    const blush = new three.Mesh(new three.SphereGeometry(0.046, 8, 6), blushMat);
    blush.scale.set(1.25, 0.68, 0.32);
    blush.position.set(side * 0.185, -0.058, 0.298);
    blush.rotation.y = side * 0.46;
    bowGroup.add(blush);
  }
  const bowKnot = new three.Mesh(new three.SphereGeometry(0.06, 8, 6), whiteMat);
  bowKnot.position.set(0, 0.485, 0.118);
  bowGroup.add(bowKnot);

  optimizeStaticSubtree(three, bowGroup, {
    keepRootDynamic: true,
    disposeReplaced: true,
    outCreatedGeos: ownedGeos,
    outCreatedMats: ownedMats,
  });
  bowGroup.visible = false;

  return { skirtGroup, bowGroup };
}

/**
 * Applies the playful exaggerated hip-sway "kumekembot" runway strut & idle animation
 * when a male avatar is inside the Pickleball court!
 * Note: leftArmPivot is at `-X` (flares outward with negative `rz`), rightArmPivot is at `+X` (flares outward with positive `rz`).
 */
export function applyPickleballKembotPose(
  parts: AvatarRigParts,
  nowSec: number,
  walkPhase: number,
  isMoving: boolean,
  reducedMotion: boolean,
): void {
  const { bodyGroup, headGroup, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot } = parts;
  if (reducedMotion) return;

  const beat = isMoving ? walkPhase * 1.15 : nowSec * 6.4;
  const sway = Math.sin(beat);
  const pop = Math.cos(beat);
  const amp = isMoving ? 1.0 : 0.78;

  // Unmistakable dramatic side-to-side hip sway ("kumekembot") + runway bounce!
  bodyGroup.position.x = sway * 0.082 * amp;
  bodyGroup.position.y += Math.abs(sway) * 0.058 * amp;
  bodyGroup.rotation.z = sway * 0.24 * amp;
  bodyGroup.rotation.y = pop * 0.28 * amp;

  // Playful counter-tilt head toss
  headGroup.rotation.z = -sway * 0.18 * amp;
  headGroup.rotation.y += -pop * 0.14 * amp;

  // Sassy flared runway arms (properly flared OUTWARD away from torso — never clipping into belly!)
  leftArmPivot.rotation.x = -0.32 + sway * 0.22;
  leftArmPivot.rotation.z = -0.46 - Math.abs(sway) * 0.16;
  rightArmPivot.rotation.x = -0.78 - sway * 0.28;
  rightArmPivot.rotation.z = 0.54 + Math.abs(pop) * 0.2;

  // Catwalk cross-step leg accent
  if (isMoving) {
    leftLegPivot.rotation.z = -0.09 + sway * 0.08;
    rightLegPivot.rotation.z = 0.09 + sway * 0.08;
  } else {
    leftLegPivot.rotation.x = -0.12 + sway * 0.1;
    rightLegPivot.rotation.x = 0.12 - sway * 0.1;
    leftLegPivot.rotation.z = -0.06;
    rightLegPivot.rotation.z = 0.06;
  }
}
