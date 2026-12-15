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

  // Kuroko "The Zone" glowing eye lightning trails & floor aura
  if (pose.inZone) {
    zoneFxMat.color.set(pose.accentHex);
    zoneAuraMat.color.set(pose.trailHex);
    zoneEyeGroup.visible = true;
    zoneAuraGroup.visible = true;
    const crackle = reducedMotion ? 1 : 0.92 + Math.abs(Math.sin(nowSec * 30)) * 0.42;
    zoneEyeGroup.scale.set(1.15, crackle, crackle * 1.15);
    zoneEyeGroup.rotation.z = reducedMotion ? 0 : Math.sin(nowSec * 24) * 0.1;
    zoneAuraGroup.rotation.y = reducedMotion ? 0 : nowSec * 4.4;
    const auraPulse = reducedMotion ? 1 : 0.96 + Math.sin(nowSec * 10) * 0.1;
    zoneAuraGroup.scale.set(auraPulse, 0.95 + Math.sin(nowSec * 14) * 0.18, auraPulse);
  } else {
    zoneEyeGroup.visible = false;
    zoneAuraGroup.visible = false;
  }

  setAvatarFaceExpression(parts, pose.phase === "celebrate" ? "happy" : "focus");
  bodyGroup.scale.set(1, 1, 1);

  if (pose.phase === "charge") {
    // Deep spring-loading dip -> rising shooting pocket
    const c = Math.max(0, Math.min(1, pose.chargeRatio));
    const dip = Math.sin(c * Math.PI * 0.7) * -0.14 + c * 0.24;
    bodyGroup.position.set(0, dip, 0);
    bodyGroup.rotation.set(0.16 - c * 0.22, -0.18, 0);
    leftLegPivot.rotation.x = -0.32 + c * 0.26;
    rightLegPivot.rotation.x = 0.28 - c * 0.18;
    rightArmPivot.rotation.set(-1.35 - c * 1.35, 0, 0.14);
    leftArmPivot.rotation.set(-1.18 - c * 1.05, 0, -0.26);
    headGroup.rotation.x = -0.18 - c * 0.14;
  } else if (pose.phase === "pump-fake") {
    const p = Math.sin(Math.min(1, pose.actionProgress) * Math.PI);
    bodyGroup.position.set(0, -0.06 + p * 0.16, 0);
    bodyGroup.rotation.set(0.1 - p * 0.22, 0, 0);
    leftLegPivot.rotation.x = -0.24;
    rightLegPivot.rotation.x = 0.24;
    rightArmPivot.rotation.set(-1.15 - p * 1.15, 0, 0.14);
    leftArmPivot.rotation.set(-1.05 - p * 1.05, 0, -0.18);
    headGroup.rotation.x = -0.26 * p;
  } else if (pose.phase === "dunk") {
    // 3-Stage Airborne Meteor Jam: (1) Gather dip, (2) Cocked sky glide, (3) Violent tomahawk slam!
    const p = Math.max(0, Math.min(1, pose.releaseProgress));
    let jumpArc = 0;
    let bodyPitch = 0.18;
    let rArmX = -1.4;
    if (p < 0.16) {
      const t = p / 0.16;
      jumpArc = -0.15 * Math.sin(t * Math.PI);
      bodyPitch = 0.34 * t;
      rArmX = -0.9 - t * 1.2;
    } else if (p < 0.62) {
      const t = (p - 0.16) / 0.46;
      jumpArc = reducedMotion ? 0.9 : Math.sin(t * Math.PI * 0.52) * 1.98;
      bodyPitch = -0.18 + t * 0.32;
      rArmX = -Math.PI * 1.22; // Cocked high behind head!
    } else {
      const t = (p - 0.62) / 0.38;
      jumpArc = reducedMotion ? 0.45 : Math.cos(t * Math.PI * 0.5) * 1.98;
      bodyPitch = 0.38 * (1 - t * 0.6);
      rArmX = -Math.PI * 1.22 + Math.min(1, t * 2.2) * 2.15; // Violent downward hammer!
    }
    bodyGroup.position.set(0, jumpArc, 0);
    bodyGroup.rotation.set(bodyPitch, p > 0.16 && p < 0.68 ? -0.26 : 0, 0);
    leftLegPivot.rotation.x = p < 0.85 ? -0.68 : -0.18;
    rightLegPivot.rotation.x = p < 0.85 ? 0.58 : 0.18;
    rightArmPivot.rotation.set(rArmX, 0, -0.16);
    leftArmPivot.rotation.set(-0.55, 0, 0.72);
    headGroup.rotation.x = p > 0.62 ? 0.24 : -0.22;
  } else if (pose.phase === "fadeaway") {
    // Silky Aomine/Kobe fadeaway: airborne drift back + steep lean + balance leg kick
    const p = Math.max(0, Math.min(1, pose.releaseProgress));
    const lift = Math.sin(p * Math.PI);
    const jumpArc = reducedMotion ? 0.35 : lift * 0.92;
    bodyGroup.position.set(0, jumpArc, -lift * 0.36);
    bodyGroup.rotation.set(-0.52 * lift, -0.24 * lift, 0.28 * lift);
    leftLegPivot.rotation.x = -0.62 * lift;
    rightLegPivot.rotation.x = 0.34 * lift;
    rightArmPivot.rotation.set(-Math.PI * 0.98, 0, -0.24);
    leftArmPivot.rotation.set(-0.78, 0, 0.46);
    headGroup.rotation.x = -0.12;
  } else if (pose.phase === "release") {
    // Parabolic jump shot + goose-neck follow-through hold + cushioned landing
    const p = Math.max(0, Math.min(1, pose.releaseProgress));
    const lift = Math.sin(p * Math.PI);
    const landFlex = p > 0.84 ? -Math.sin(((p - 0.84) / 0.16) * Math.PI) * 0.1 : 0;
    const jumpArc = reducedMotion ? 0.28 : lift * 0.74 + landFlex;
    bodyGroup.position.set(0, jumpArc, 0);
    bodyGroup.rotation.set(-0.09 * lift, -0.14, 0);
    leftLegPivot.rotation.x = 0.18 * lift;
    rightLegPivot.rotation.x = -0.22 * lift;
    rightArmPivot.rotation.set(-Math.PI * 0.96, 0, 0.06);
    leftArmPivot.rotation.set(-Math.PI * 0.78, 0, -0.12);
    headGroup.rotation.x = -0.24;
  } else if (pose.phase === "crossover") {
    // Explosive low drop-step + counter-shoulder whip + Vanishing Drive ghost shimmer
    const snap = Math.sin(pose.crossoverProgress * Math.PI);
    bodyGroup.position.set(0, -0.14 * snap - 0.04, 0);
    bodyGroup.rotation.set(
      0.32 * snap + 0.1,
      pose.crossoverDir * 0.42 * snap,
      -pose.crossoverDir * 0.38 * snap,
    );
    leftLegPivot.rotation.x = -0.58 * snap;
    rightLegPivot.rotation.x = 0.58 * snap;
    rightArmPivot.rotation.set(-0.92, 0, pose.crossoverDir * 0.62 * snap);
    leftArmPivot.rotation.set(-0.74, 0, 0.52);
    if (pose.isVanishing && !reducedMotion) {
      const shimmer = 0.68 + Math.sin(nowSec * 42) * 0.26;
      bodyGroup.scale.set(shimmer, 1.04, shimmer);
    }
  } else if (pose.phase === "block") {
    // Explosive vertical rejection / rebound sky leap!
    const p = Math.sin(Math.min(1, pose.actionProgress) * Math.PI);
    const jumpArc = reducedMotion ? 0.45 : p * 1.18;
    bodyGroup.position.set(0, jumpArc, 0);
    bodyGroup.rotation.set(-0.14 * p, 0, 0);
    leftLegPivot.rotation.x = 0.28 * p;
    rightLegPivot.rotation.x = -0.28 * p;
    leftArmPivot.rotation.set(-Math.PI * 1.04, 0, 0.14);
    rightArmPivot.rotation.set(-Math.PI * 1.04, 0, -0.14);
    headGroup.rotation.x = -0.26;
  } else if (pose.phase === "steal") {
    // Fast forward reach-in swipe lunge
    const p = Math.sin(Math.min(1, pose.actionProgress) * Math.PI);
    bodyGroup.position.set(0, -0.12 * p, 0.22 * p);
    bodyGroup.rotation.set(0.38 * p, -0.36 * p, 0);
    leftLegPivot.rotation.x = -0.52 * p;
    rightLegPivot.rotation.x = 0.52 * p;
    rightArmPivot.rotation.set(-1.45 * p - 0.4, 0, -0.22);
    leftArmPivot.rotation.set(-0.35, 0, 0.62);
  } else if (pose.phase === "defend") {
    // Low wide NBA defensive clamps slide
    const speed = pose.speedRatio;
    const shuffle = reducedMotion ? 0 : Math.sin(nowSec * (11 + speed * 5)) * Math.min(1, speed + 0.18);
    const crouch = pose.isClamping ? -0.14 : -0.08;
    bodyGroup.position.set(0, crouch + Math.abs(shuffle) * 0.04, 0);
    bodyGroup.rotation.set(pose.isClamping ? 0.26 : 0.16, 0, shuffle * 0.1);
    leftLegPivot.rotation.x = shuffle * 0.48;
    rightLegPivot.rotation.x = -shuffle * 0.48;
    const spread = pose.isClamping ? 0.98 : 0.76;
    const handWave = reducedMotion ? 0 : Math.sin(nowSec * 8.2) * (pose.isClamping ? 0.24 : 0.14);
    leftArmPivot.rotation.set(-0.84 + handWave, 0, spread);
    rightArmPivot.rotation.set(-0.72 - handWave, 0, -spread);
    headGroup.rotation.x = -0.08;
  } else if (pose.phase === "celebrate") {
    const hop = reducedMotion ? 0 : Math.abs(Math.sin(nowSec * 8.5)) * 0.28;
    const sway = reducedMotion ? 0 : Math.sin(nowSec * 8.5) * 0.16;
    bodyGroup.position.set(0, hop, 0);
    bodyGroup.rotation.set(-0.08, sway, -sway * 0.45);
    leftLegPivot.rotation.x = -0.18 * sway;
    rightLegPivot.rotation.x = 0.18 * sway;
    leftArmPivot.rotation.set(-Math.PI * 0.94 + sway, 0, 0.36);
    rightArmPivot.rotation.set(-Math.PI * 0.94 - sway, 0, -0.36);
    headGroup.rotation.x = -0.18;
  } else {
    // Fluid 360° NBA stride + active hand pound dribble + shoulder counter-twist
    const speed = pose.speedRatio;
    const cadence = (pose.inZone ? 11.8 : 8.2) + speed * 5.0;
    const beat = reducedMotion ? 0.4 : Math.sin(nowSec * cadence);
    const stride = reducedMotion ? 0 : Math.sin(nowSec * (9.0 + speed * 5.6)) * Math.min(1, speed);
    const leanFwd = 0.12 + speed * (pose.isSprinting ? 0.3 : 0.2);
    const bankZ = Math.max(-0.28, Math.min(0.28, -pose.playerVx * 0.055));

    bodyGroup.position.set(0, -0.06 + Math.abs(stride) * 0.08, 0);
    bodyGroup.rotation.set(leanFwd, -pose.dribbleHand * 0.12, bankZ);
    leftLegPivot.rotation.x = speed > 0.08 ? stride * 0.74 : -0.2;
    rightLegPivot.rotation.x = speed > 0.08 ? -stride * 0.74 : 0.22;

    const dribbleArm = pose.dribbleHand === 1 ? rightArmPivot : leftArmPivot;
    const guardArm = pose.dribbleHand === 1 ? leftArmPivot : rightArmPivot;
    dribbleArm.rotation.set(-0.92 + beat * 0.44, 0, -0.18 * pose.dribbleHand);
    guardArm.rotation.set(-0.68 - stride * 0.28, 0, 0.56 * pose.dribbleHand);
    headGroup.rotation.x = -0.1;
  }
}
