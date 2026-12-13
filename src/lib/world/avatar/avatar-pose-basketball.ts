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
    bodyGroup.position.set(0, -0.1 + c * 0.18, 0);
    bodyGroup.rotation.set(0.12 - c * 0.16, 0, 0);
    leftLegPivot.rotation.x = -0.22;
    rightLegPivot.rotation.x = 0.24;
    leftArmPivot.rotation.set(-1.28 - c * 1.15, 0, -0.2);
    rightArmPivot.rotation.set(-1.35 - c * 1.2, 0, 0.2);
    headGroup.rotation.x = -0.18 - c * 0.12;
  } else if (pose.phase === "dunk") {
    const p = Math.max(0, Math.min(1, pose.releaseProgress));
    const jumpArc = reducedMotion ? 0.85 : Math.sin(p * Math.PI) * 1.92;
    const slamSwing = p > 0.48 ? (p - 0.48) / 0.52 : 0;
    bodyGroup.position.set(0, jumpArc, 0);
    bodyGroup.rotation.set(0.24 + slamSwing * 0.3, 0, 0);
    leftLegPivot.rotation.x = -0.62;
    rightLegPivot.rotation.x = 0.52;
    rightArmPivot.rotation.set(-Math.PI * 1.08 + slamSwing * 1.65, 0, -0.16);
    leftArmPivot.rotation.set(-0.62, 0, 0.58);
    headGroup.rotation.x = -0.16 + slamSwing * 0.38;
  } else if (pose.phase === "fadeaway") {
    const p = Math.max(0, Math.min(1, pose.releaseProgress));
    const lift = Math.sin(p * Math.PI);
    const jumpArc = reducedMotion ? 0.35 : lift * 0.84;
    bodyGroup.position.set(0, jumpArc, -jumpArc * 0.26);
    bodyGroup.rotation.set(-0.48 * lift, 0, 0.28 * lift);
    leftLegPivot.rotation.x = 0.36;
    rightLegPivot.rotation.x = -0.46;
    rightArmPivot.rotation.set(-Math.PI * 0.94, 0, -0.32);
    leftArmPivot.rotation.set(-0.75, 0, 0.4);
  } else if (pose.phase === "release") {
    const p = Math.max(0, Math.min(1, pose.releaseProgress));
    const jumpArc = reducedMotion ? 0.25 : Math.sin(p * Math.PI) * 0.68;
    bodyGroup.position.set(0, jumpArc, 0);
    bodyGroup.rotation.set(-0.08, 0, 0);
    leftLegPivot.rotation.x = 0.16;
    rightLegPivot.rotation.x = -0.16;
    rightArmPivot.rotation.set(-Math.PI * 0.96, 0, 0.08);
    leftArmPivot.rotation.set(-Math.PI * 0.78, 0, -0.12);
    headGroup.rotation.x = -0.24;
  } else if (pose.phase === "crossover") {
    const snap = Math.sin(pose.crossoverProgress * Math.PI);
    bodyGroup.position.set(0, -0.11, 0);
    bodyGroup.rotation.set(0.28, 0, -pose.crossoverDir * 0.36 * snap);
    leftLegPivot.rotation.x = -0.48 * snap;
    rightLegPivot.rotation.x = 0.48 * snap;
    rightArmPivot.rotation.set(-0.88, 0, pose.crossoverDir * 0.52 * snap);
    leftArmPivot.rotation.set(-0.7, 0, 0.45);
    if (pose.isVanishing && !reducedMotion) {
      const shimmer = 0.74 + Math.sin(nowSec * 38) * 0.22;
      bodyGroup.scale.set(shimmer, 1, shimmer);
    }
  } else if (pose.phase === "celebrate") {
    const hop = reducedMotion ? 0 : Math.abs(Math.sin(nowSec * 7.5)) * 0.18;
    bodyGroup.position.set(0, hop, 0);
    leftArmPivot.rotation.set(-Math.PI * 0.88, 0, 0.32);
    rightArmPivot.rotation.set(-Math.PI * 0.88, 0, -0.32);
  } else {
    // Fluid 360° NBA stride + active hand dribble synced to speedRatio & dribbleHand
    const speed = pose.speedRatio;
    const cadence = (pose.inZone ? 11.5 : 7.8) + speed * 4.8;
    const beat = reducedMotion ? 0.4 : Math.sin(nowSec * cadence);
    const stride = reducedMotion ? 0 : Math.sin(nowSec * (8.5 + speed * 5.2)) * Math.min(1, speed);
    const leanFwd = 0.1 + speed * (pose.isSprinting ? 0.24 : 0.16);
    const bankZ = Math.max(-0.22, Math.min(0.22, -pose.playerVx * 0.045));

    bodyGroup.position.set(0, -0.05 + Math.abs(stride) * 0.06, 0);
    bodyGroup.rotation.set(leanFwd, 0, bankZ);
    leftLegPivot.rotation.x = speed > 0.08 ? stride * 0.62 : -0.18;
    rightLegPivot.rotation.x = speed > 0.08 ? -stride * 0.62 : 0.2;

    const dribbleArm = pose.dribbleHand === 1 ? rightArmPivot : leftArmPivot;
    const guardArm = pose.dribbleHand === 1 ? leftArmPivot : rightArmPivot;
    dribbleArm.rotation.set(-0.88 + beat * 0.36, 0, -0.18 * pose.dribbleHand);
    guardArm.rotation.set(-0.62 - stride * 0.22, 0, 0.48 * pose.dribbleHand);
    headGroup.rotation.x = -0.08;
  }
}
