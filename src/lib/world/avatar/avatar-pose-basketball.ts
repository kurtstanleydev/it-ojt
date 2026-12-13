import { setAvatarFaceExpression } from "@/lib/world/avatar/avatar-pose-special";
import type { AvatarRigParts } from "@/lib/world/avatar/avatar-types";
import type { BasketballLivePose } from "@/lib/world/basketball/kuroko-types";

export function applyBasketballPose(
  parts: AvatarRigParts,
  pose: BasketballLivePose,
  nowSec: number,
  reducedMotion: boolean,
): void {
  const {
    bodyGroup,
    headGroup,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    zoneEyeGroup,
    zoneAuraGroup,
    zoneFxMat,
    zoneAuraMat,
  } = parts;

  // Toggle Kuroko "The Zone" glowing eye lightning trails & floor aura
  if (pose.inZone) {
    zoneFxMat.color.set(pose.accentHex);
    zoneAuraMat.color.set(pose.trailHex);
    zoneEyeGroup.visible = true;
    zoneAuraGroup.visible = true;
    const crackle = reducedMotion ? 1 : 0.88 + Math.abs(Math.sin(nowSec * 26)) * 0.32;
    zoneEyeGroup.scale.set(1, crackle, crackle);
    zoneEyeGroup.rotation.z = reducedMotion ? 0 : Math.sin(nowSec * 22) * 0.08;
    zoneAuraGroup.rotation.y = reducedMotion ? 0 : nowSec * 3.8;
    const auraPulse = reducedMotion ? 1 : 0.94 + Math.sin(nowSec * 9) * 0.08;
    zoneAuraGroup.scale.set(auraPulse, 0.9 + Math.sin(nowSec * 12) * 0.16, auraPulse);
  } else {
    zoneEyeGroup.visible = false;
    zoneAuraGroup.visible = false;
  }

  setAvatarFaceExpression(parts, pose.phase === "celebrate" ? "happy" : "focus");

  if (pose.phase === "charge") {
    const c = Math.max(0, Math.min(1, pose.chargeRatio));
    bodyGroup.position.set(0, -0.09 + c * 0.14, 0);
    bodyGroup.rotation.x = 0.12 - c * 0.14;
    leftLegPivot.rotation.x = -0.22;
    rightLegPivot.rotation.x = 0.24;
    leftArmPivot.rotation.x = -1.25 - c * 1.15;
    rightArmPivot.rotation.x = -1.32 - c * 1.2;
    leftArmPivot.rotation.z = -0.22;
    rightArmPivot.rotation.z = 0.22;
    headGroup.rotation.x = -0.18 - c * 0.12;
  } else if (pose.phase === "dunk") {
    const p = Math.max(0, Math.min(1, pose.releaseProgress));
    const jumpArc = reducedMotion ? 0.8 : Math.sin(p * Math.PI) * 1.78;
    const slamSwing = p > 0.52 ? (p - 0.52) / 0.48 : 0;
    bodyGroup.position.set(0, jumpArc, 0);
    bodyGroup.rotation.x = 0.22 + slamSwing * 0.28;
    leftLegPivot.rotation.x = -0.58;
    rightLegPivot.rotation.x = 0.48;
    rightArmPivot.rotation.x = -Math.PI * 1.05 + slamSwing * 1.55;
    rightArmPivot.rotation.z = -0.18;
    leftArmPivot.rotation.x = -0.6;
    leftArmPivot.rotation.z = 0.55;
    headGroup.rotation.x = -0.15 + slamSwing * 0.35;
  } else if (pose.phase === "fadeaway") {
    const p = Math.max(0, Math.min(1, pose.releaseProgress));
    const jumpArc = reducedMotion ? 0.35 : Math.sin(p * Math.PI) * 0.78;
    bodyGroup.position.set(0, jumpArc, -jumpArc * 0.22);
    bodyGroup.rotation.x = -0.46 * Math.sin(p * Math.PI);
    bodyGroup.rotation.z = 0.3 * Math.sin(p * Math.PI);
    leftLegPivot.rotation.x = 0.35;
    rightLegPivot.rotation.x = -0.45;
    rightArmPivot.rotation.x = -Math.PI * 0.92;
    rightArmPivot.rotation.z = -0.32;
    leftArmPivot.rotation.x = -0.75;
    leftArmPivot.rotation.z = 0.4;
  } else if (pose.phase === "release") {
    const p = Math.max(0, Math.min(1, pose.releaseProgress));
    const jumpArc = reducedMotion ? 0.25 : Math.sin(p * Math.PI) * 0.62;
    bodyGroup.position.set(0, jumpArc, 0);
    bodyGroup.rotation.x = -0.06;
    leftLegPivot.rotation.x = 0.14;
    rightLegPivot.rotation.x = -0.14;
    rightArmPivot.rotation.x = -Math.PI * 0.94;
    rightArmPivot.rotation.z = 0.08;
    leftArmPivot.rotation.x = -Math.PI * 0.78;
    leftArmPivot.rotation.z = -0.12;
    headGroup.rotation.x = -0.24;
  } else if (pose.phase === "crossover") {
    const snap = Math.sin(pose.crossoverProgress * Math.PI);
    bodyGroup.position.set(0, -0.08, 0);
    bodyGroup.rotation.x = 0.22;
    bodyGroup.rotation.z = -pose.crossoverDir * 0.32 * snap;
    leftLegPivot.rotation.x = -0.42 * snap;
    rightLegPivot.rotation.x = 0.42 * snap;
    rightArmPivot.rotation.x = -0.85;
    rightArmPivot.rotation.z = pose.crossoverDir * 0.48 * snap;
    leftArmPivot.rotation.x = -0.65;
    leftArmPivot.rotation.z = 0.42;
    if (pose.isVanishing && !reducedMotion) {
      const shimmer = 0.78 + Math.sin(nowSec * 36) * 0.18;
      bodyGroup.scale.set(shimmer, 1, shimmer);
    }
  } else if (pose.phase === "celebrate") {
    const hop = reducedMotion ? 0 : Math.abs(Math.sin(nowSec * 7.5)) * 0.18;
    bodyGroup.position.set(0, hop, 0);
    leftArmPivot.rotation.x = -Math.PI * 0.88;
    rightArmPivot.rotation.x = -Math.PI * 0.88;
    leftArmPivot.rotation.z = 0.32;
    rightArmPivot.rotation.z = -0.32;
  } else {
    const beat = reducedMotion ? 0.5 : Math.sin(nowSec * (pose.inZone ? 11 : 7.5));
    bodyGroup.position.set(0, -0.05 + Math.abs(beat) * 0.04, 0);
    bodyGroup.rotation.x = 0.12;
    leftLegPivot.rotation.x = -0.2;
    rightLegPivot.rotation.x = 0.22;
    rightArmPivot.rotation.x = -0.85 + beat * 0.32;
    rightArmPivot.rotation.z = -0.18;
    leftArmPivot.rotation.x = -0.55;
    leftArmPivot.rotation.z = 0.42;
    headGroup.rotation.x = -0.1;
  }
}
