import { setAvatarFaceExpression } from "@/lib/world/avatar/avatar-pose-special";
import type {
  AvatarAnimState,
  AvatarRigParts,
  RacquetAvatarPose,
} from "@/lib/world/avatar/avatar-types";

/**
 * 4-phase nonlinear sports swing curve (explosive snap -> peak contact -> follow-through -> elastic recovery).
 * Input `remaining` runs `1 -> 0`; returns `[-1..1]` drive progression plus `[0..1]` whip intensity.
 */
export function evaluateRacquetSwingCurve(remaining: number): {
  phase: number;
  whip: number;
  recovery: number;
} {
  const t = Math.max(0, Math.min(1, 1 - remaining));
  if (t <= 0 || t >= 1) return { phase: 0, whip: 0, recovery: 0 };
  if (t < 0.22) {
    // Explosive snap acceleration across contact plane (easeOutExpo)
    const u = t / 0.22;
    const ease = 1 - Math.pow(2, -8 * u);
    return { phase: -0.78 + ease * 1.78, whip: ease, recovery: 0 };
  }
  if (t < 0.56) {
    // Follow-through wrap with slight overshoot
    const u = (t - 0.22) / 0.34;
    const over = Math.sin(u * Math.PI) * 0.18;
    return { phase: 1.0 + over - u * 0.14, whip: 1 - u * 0.45, recovery: u * 0.25 };
  }
  // Smooth elastic recovery back into athletic ready stance
  const u = (t - 0.56) / 0.44;
  const smooth = u * u * (3 - 2 * u);
  return { phase: 0.86 * (1 - smooth), whip: 0.55 * (1 - smooth), recovery: 0.25 + smooth * 0.75 };
}

/**
 * Full-body articulated Badminton & Pickleball avatar pose controller:
 * athletic split-step ready stance, velocity-banked footwork, ball head tracking,
 * charge coil anticipation, 4-phase nonlinear forehand/backhand/overhead jump-smash/dink arcs,
 * dive-dash athletic stretch, squash-and-stretch, and point win/loss reactions.
 */
export function applyRacquetAvatarPose(
  parts: AvatarRigParts,
  state: AvatarAnimState,
  pose: RacquetAvatarPose,
  nowSec: number,
  dt: number,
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

  const rs = parts.resolvedStyle;
  const heightScale =
    rs.heightPreset === "short" ? 0.78 : rs.heightPreset === "tall" ? 1.15 : 1.0;

  // Awakening golden aura (reuses existing zero-idle-cost avatar aura meshes!)
  if (pose.awakened) {
    zoneFxMat.color.set("#FACC15");
    zoneAuraMat.color.set("#F59E0B");
    zoneEyeGroup.visible = true;
    zoneAuraGroup.visible = true;
    const pulse = reducedMotion ? 1 : 0.94 + Math.sin(nowSec * 14) * 0.12;
    zoneEyeGroup.scale.set(1.12, pulse, 1.12);
    zoneAuraGroup.rotation.y = reducedMotion ? 0 : nowSec * 4.2;
    zoneAuraGroup.scale.set(pulse, 1, pulse);
  } else {
    zoneEyeGroup.visible = false;
    zoneAuraGroup.visible = false;
  }

  // Transform world court velocities into avatar-local space (player faces -Z, guest faces +Z)
  // Note: avatar faces +Z in local space, so anatomical right arm = leftArmPivot (local -X)
  // and anatomical left balance arm = rightArmPivot (local +X).
  const racketArm = leftArmPivot;
  const balanceArm = rightArmPivot;
  const facingSign = pose.isGuest ? 1 : -1;
  const localFwd = pose.vz * facingSign;
  const localRight = -pose.vx * facingSign;
  const speed = Math.hypot(pose.vx, pose.vz);
  const speedNorm = Math.min(1, speed / 8.8);

  // Smooth athletic velocity banking & stride blending (banks INTO lateral sprint cuts!)
  const expBlend = 1 - Math.exp(-15 * dt);
  state.moveBlend += (speedNorm - state.moveBlend) * expBlend;
  const desiredBank = Math.max(-0.32, Math.min(0.32, localRight * 0.038));
  state.smoothTurnLean += (desiredBank - state.smoothTurnLean) * (1 - Math.exp(-12 * dt));

  // Subtle head tracking directly toward the live 3D shuttlecock / pickleball!
  // Positive rotation.y turns +Z toward local +X (screen-left for player), so localBallX = ballDx * facingSign.
  const localBallX = pose.ballDx * facingSign;
  const localBallFwd = Math.max(0.6, pose.ballDz * facingSign);
  const rawBallYaw = Math.max(-0.68, Math.min(0.68, Math.atan2(localBallX, localBallFwd)));
  state.smoothLookYaw += (rawBallYaw - state.smoothLookYaw) * (1 - Math.exp(-13 * dt));
  const ballPitch = Math.max(-0.46, Math.min(0.18, -(pose.ballY - 1.25) * 0.14));

  const strideSin = reducedMotion ? 0 : Math.sin(pose.walkPhase) * state.moveBlend;
  const readyBounce = reducedMotion ? 0 : Math.abs(Math.sin(nowSec * 5.8)) * 0.028 * (1 - state.moveBlend * 0.7);
  const dashRatio = Math.max(0, Math.min(1, pose.dashT / 0.22));
  const charge = Math.max(0, Math.min(1, pose.charge));
  const squash = Math.max(0, Math.min(1, pose.landingSquash));

  // Jump-smash aerial stretch + landing squash recovery
  const airStretch = pose.jumpY > 0.05 ? Math.min(0.14, pose.jumpY * 0.16) : 0;
  const sy = (1 + airStretch - squash * 0.19 - dashRatio * 0.08) * heightScale;
  const sxz = 1 / Math.sqrt(Math.max(0.72, 1 + airStretch - squash * 0.19));
  bodyGroup.scale.set(sxz, sy, sxz * (1 + dashRatio * 0.14));
  headGroup.scale.set(1, 1 / heightScale, 1);

  // Point Win / Loss Brief Emotive Reaction during point_pause
  if (pose.pointReaction === "win") {
    setAvatarFaceExpression(parts, "happy");
    const hop = reducedMotion ? 0.12 : Math.abs(Math.sin(nowSec * 9.5)) * 0.24;
    bodyGroup.position.set(0, hop, 0);
    bodyGroup.rotation.set(-0.08, Math.sin(nowSec * 7) * 0.14, 0);
    leftLegPivot.rotation.x = -0.18;
    rightLegPivot.rotation.x = 0.18;
    racketArm.rotation.set(-Math.PI * 0.94, 0, -0.28);
    balanceArm.rotation.set(-Math.PI * 0.72, 0, 0.34);
    headGroup.rotation.set(-0.18, 0, 0);
    return;
  }
  if (pose.pointReaction === "lose") {
    setAvatarFaceExpression(parts, "worried");
    bodyGroup.position.set(0, -0.06, 0);
    bodyGroup.rotation.set(0.14, 0, 0);
    leftLegPivot.rotation.x = -0.1;
    rightLegPivot.rotation.x = 0.1;
    racketArm.rotation.set(-0.22, 0, -0.12);
    balanceArm.rotation.set(-0.14, 0, 0.12);
    headGroup.rotation.set(0.18, reducedMotion ? 0 : Math.sin(nowSec * 8) * 0.22, 0);
    return;
  }

  setAvatarFaceExpression(parts, pose.swing > 0.2 || charge > 0.25 || dashRatio > 0.1 ? "focus" : "neutral");

  // Base Athletic Ready + Footwork Pose
  const crouchY = -0.065 - charge * 0.075 - dashRatio * 0.11;
  const runBounce = Math.abs(strideSin) * 0.07;
  bodyGroup.position.set(0, Math.max(-0.16, crouchY + runBounce + readyBounce + pose.jumpY), dashRatio * 0.24);

  let torsoPitch = 0.11 + Math.max(-0.08, Math.min(0.22, localFwd * 0.025)) + dashRatio * 0.34 + charge * 0.08;
  let torsoYaw = -0.14 + Math.max(-0.24, Math.min(0.24, -localRight * 0.028));
  let torsoRoll = state.smoothTurnLean + (dashRatio > 0 ? -pose.dashDirX * facingSign * 0.24 * dashRatio : 0);

  // Ready racket position (anatomical right hand poised forward-outward at screen-right!)
  // Negative rot.z opens anatomical right arm outward to screen-right; positive rot.z wraps across chest.
  let rArmX = -0.86 + strideSin * 0.22;
  let rArmY = -0.14;
  let rArmZ = -0.26;
  let bArmX = -0.64 - strideSin * 0.32;
  let bArmZ = 0.34;

  // Athletic Leg Footwork (staggered ready stance -> fluid sprint stride -> airborne jump-smash tuck)
  if (pose.jumpY > 0.08) {
    const airT = Math.min(1, pose.jumpY / 0.72);
    leftLegPivot.rotation.x = -0.52 * airT;
    rightLegPivot.rotation.x = 0.44 * airT;
  } else if (dashRatio > 0.05) {
    leftLegPivot.rotation.x = -0.68 * dashRatio;
    rightLegPivot.rotation.x = 0.74 * dashRatio;
  } else {
    const idleStance = 1 - state.moveBlend;
    leftLegPivot.rotation.x = strideSin * 0.78 - 0.16 * idleStance;
    rightLegPivot.rotation.x = -strideSin * 0.78 + 0.16 * idleStance;
  }

  // Anticipation Wind-Up while holding Power Swing charge!
  if (charge > 0.02 && pose.swing <= 0.02) {
    const side = pose.sideHand;
    torsoYaw = side > 0 ? -0.52 * charge : 0.48 * charge;
    torsoPitch += 0.09 * charge;
    rArmX = side > 0 ? -0.92 - charge * 0.95 : -0.78 - charge * 0.32;
    rArmY = side > 0 ? -0.36 * charge : 0.58 * charge;
    rArmZ = side > 0 ? -0.62 * charge - 0.24 : 0.72 * charge;
    bArmX = -1.04 * charge - 0.45;
    bArmZ = 0.28 + 0.32 * charge;
  }

  // 4-Phase Nonlinear Whip Swing Choreography!
  if (pose.swing > 0.005) {
    const { phase, whip } = evaluateRacquetSwingCurve(pose.swing);
    const side = pose.sideHand;

    if (pose.swingKind === "smash") {
      // Overhead Trophy Cock -> Explosive Downward Hammer Snap!
      const smashProg = 1 - pose.swing;
      if (smashProg < 0.2) {
        const u = smashProg / 0.2;
        torsoPitch = -0.24 * u;
        torsoYaw = -0.48 * u;
        rArmX = -Math.PI * (0.92 + u * 0.34);
        rArmZ = -0.42 * u;
        bArmX = -1.75 * u - 0.45;
        bArmZ = 0.24;
      } else {
        const u = Math.min(1, (smashProg - 0.2) / 0.28);
        const snap = 1 - Math.pow(2, -7 * u);
        const rec = smashProg > 0.58 ? (smashProg - 0.58) / 0.42 : 0;
        const hold = 1 - rec * rec * (3 - 2 * rec);
        torsoPitch = (-0.24 + snap * 0.62) * hold + 0.11 * (1 - hold);
        torsoYaw = (-0.48 + snap * 1.04) * hold;
        torsoRoll += 0.2 * snap * hold;
        rArmX = (-Math.PI * 1.26 + snap * 2.45) * hold - 0.86 * (1 - hold);
        rArmY = 0.36 * snap * hold;
        rArmZ = (-0.42 + snap * 0.96) * hold - 0.26 * (1 - hold);
        bArmX = (-1.6 + snap * 1.95) * hold - 0.64 * (1 - hold);
        bArmZ = 0.58 * hold + 0.34 * (1 - hold);
      }
    } else if (pose.swingKind === "drop") {
      // Cushioned Compact Feather-Touch Slice / Kitchen Dink
      torsoPitch += 0.22 * whip;
      torsoYaw = side * (-0.18 + phase * 0.36);
      rArmX = -0.68 - phase * 0.62;
      rArmY = side * phase * 0.24;
      rArmZ = side > 0 ? -0.28 + phase * 0.36 : 0.42 - phase * 0.38;
      bArmX = -0.48 + whip * 0.28;
      bArmZ = 0.52;
    } else if (pose.swingKind === "lob") {
      // Deep Underhand Lift / High Clear Scoop
      torsoPitch = 0.2 - phase * 0.28;
      torsoYaw = side * (-0.24 + phase * 0.52);
      rArmX = 0.12 - (phase + 0.78) * 1.32;
      rArmY = side * 0.18 * phase;
      rArmZ = -0.24 + phase * 0.28;
      bArmX = -0.42 - phase * 0.45;
      bArmZ = 0.48;
    } else if (side > 0) {
      // Crisp Forehand Drive / Topspin Whip (screen-right -> across chest -> screen-left!)
      torsoPitch += 0.14 * whip;
      torsoYaw = -0.48 + phase * 0.98;
      torsoRoll -= 0.12 * whip;
      rArmX = -0.92 - phase * 0.86;
      rArmY = -0.28 + phase * 0.68;
      rArmZ = -0.72 + phase * 1.24;
      bArmX = -0.78 + phase * 0.52;
      bArmZ = 0.46 + whip * 0.34;
    } else {
      // Athletic Cross-Body Backhand Uncoil Whip (screen-left -> out to screen-right!)
      torsoPitch += 0.15 * whip;
      torsoYaw = 0.52 - phase * 1.04;
      torsoRoll += 0.14 * whip;
      rArmX = -0.88 - phase * 0.82;
      rArmY = 0.62 - phase * 0.92;
      rArmZ = 0.76 - phase * 1.38;
      bArmX = -0.42 + phase * 0.42;
      bArmZ = 0.58 + whip * 0.28;
    }
  } else if (dashRatio > 0.05) {
    // Full extension dive reach when dashing toward a wide shuttle!
    rArmX = -1.62 * dashRatio - 0.52 * (1 - dashRatio);
    rArmZ = -0.3 * dashRatio;
    bArmX = 0.42 * dashRatio;
    bArmZ = 0.68 * dashRatio;
  }

  bodyGroup.rotation.set(torsoPitch, torsoYaw, torsoRoll);
  racketArm.rotation.set(rArmX, rArmY, rArmZ);
  balanceArm.rotation.set(bArmX, 0, bArmZ);
  headGroup.rotation.set(ballPitch - torsoPitch * 0.45, state.smoothLookYaw - torsoYaw * 0.55, -torsoRoll * 0.35);
}
