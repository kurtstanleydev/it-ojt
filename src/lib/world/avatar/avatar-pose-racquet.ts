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
    const u = t / 0.22;
    const ease = 1 - Math.pow(2, -8 * u);
    return { phase: -0.78 + ease * 1.78, whip: ease, recovery: 0 };
  }
  if (t < 0.56) {
    const u = (t - 0.22) / 0.34;
    const over = Math.sin(u * Math.PI) * 0.18;
    return { phase: 1.0 + over - u * 0.14, whip: 1 - u * 0.45, recovery: u * 0.25 };
  }
  const u = (t - 0.56) / 0.44;
  const smooth = u * u * (3 - 2 * u);
  return { phase: 0.86 * (1 - smooth), whip: 0.55 * (1 - smooth), recovery: 0.25 + smooth * 0.75 };
}

/**
 * Full-body anime-sports Badminton (Racket Rivals) & Pickleball avatar choreography:
 * springy split-step footwork, velocity-banked lateral cuts, power-charge coil + tremble,
 * underhand Self-Set skyward scoop, airborne Jump-Spike trophy arch + 240deg snap + leg scissor,
 * horizontal sliding Dive-Save, exaggerated forehand/backhand whip, and Awakening roar + hover.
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
    bodyGroup, headGroup, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot,
    zoneEyeGroup, zoneAuraGroup, zoneFxMat, zoneAuraMat,
  } = parts;

  const rs = parts.resolvedStyle;
  const heightScale = rs.heightPreset === "short" ? 0.78 : rs.heightPreset === "tall" ? 1.15 : 1.0;
  const awakenBurstT = pose.awakenBurstT ?? 0;
  const diveSlideT = pose.diveSlideT ?? 0;
  const emoteT = pose.emoteT ?? 0;
  const bubbleActive = Boolean(pose.bubbleActive);
  const isSelfSet = Boolean(pose.isSelfSet);
  const tensionNorm = Math.max(0, Math.min(1, (pose.tension ?? 0) / 100));
  const burstRatio = Math.max(0, Math.min(1, awakenBurstT / 0.65));
  const burstEnv = Math.sin(burstRatio * Math.PI);

  // Awakening golden aura (reuses zero-idle-cost avatar aura meshes; pulses hard on activation!)
  if (pose.awakened || awakenBurstT > 0.01) {
    zoneFxMat.color.set("#FACC15");
    zoneAuraMat.color.set("#F59E0B");
    zoneEyeGroup.visible = true;
    zoneAuraGroup.visible = true;
    const basePulse = reducedMotion ? 1 : 0.96 + Math.sin(nowSec * (16 + tensionNorm * 6)) * 0.14;
    const burstBoost = burstEnv * 0.42;
    zoneEyeGroup.scale.set(1.18 + burstBoost * 0.6, basePulse + burstBoost * 0.5, 1.18 + burstBoost * 0.6);
    zoneAuraGroup.rotation.y = reducedMotion ? 0 : nowSec * (4.8 + burstEnv * 6.5);
    zoneAuraGroup.scale.set(basePulse + burstBoost, 1 + burstBoost * 0.65, basePulse + burstBoost);
  } else {
    zoneEyeGroup.visible = false;
    zoneAuraGroup.visible = false;
  }

  // Avatar faces +Z locally: anatomical right arm = leftArmPivot (-X), balance arm = rightArmPivot (+X)
  const racketArm = leftArmPivot;
  const balanceArm = rightArmPivot;
  const facingSign = pose.isGuest ? 1 : -1;
  const localFwd = pose.vz * facingSign;
  const localRight = -pose.vx * facingSign;
  const speed = Math.hypot(pose.vx, pose.vz);
  const speedNorm = Math.min(1, speed / 8.5);

  const expBlend = 1 - Math.exp(-16 * dt);
  state.moveBlend += (speedNorm - state.moveBlend) * expBlend;
  const desiredBank = Math.max(-0.42, Math.min(0.42, localRight * 0.052));
  state.smoothTurnLean += (desiredBank - state.smoothTurnLean) * (1 - Math.exp(-13 * dt));

  const localBallX = pose.ballDx * facingSign;
  const localBallFwd = Math.max(0.6, pose.ballDz * facingSign);
  const rawBallYaw = Math.max(-0.72, Math.min(0.72, Math.atan2(localBallX, localBallFwd)));
  state.smoothLookYaw += (rawBallYaw - state.smoothLookYaw) * (1 - Math.exp(-14 * dt));
  const ballPitch = Math.max(-0.56, Math.min(0.2, -(pose.ballY - 1.25) * 0.16));

  const strideSin = reducedMotion ? 0 : Math.sin(pose.walkPhase) * state.moveBlend;
  const splitFreq = 6.8 + tensionNorm * 2.2;
  const readyBounce = reducedMotion ? 0 : Math.abs(Math.sin(nowSec * splitFreq)) * 0.052 * (1 - state.moveBlend * 0.72);
  const dashRatio = Math.max(0, Math.min(1, pose.dashT / 0.22));
  const diveRatio = Math.max(0, Math.min(1, diveSlideT / 0.32));
  const diveEnv = diveRatio > 0.01 ? Math.sin(Math.min(1, diveRatio * 1.15) * Math.PI * 0.5) : 0;
  const charge = Math.max(0, Math.min(1, pose.charge));
  const squash = Math.max(0, Math.min(1, pose.landingSquash));
  const hoverY = pose.awakened && diveEnv < 0.05 && pose.jumpY <= 0.05
    ? (reducedMotion ? 0.07 : 0.085 + Math.sin(nowSec * 6.8) * 0.042)
    : 0;

  // Dynamic squash-and-stretch (aerial jump stretch, landing crouch squash, horizontal dive elongation)
  const airStretch = pose.jumpY > 0.05 ? Math.min(0.18, pose.jumpY * 0.17) : 0;
  const sy = (1 + airStretch - squash * 0.22 - dashRatio * 0.08 - diveEnv * 0.14 + burstEnv * 0.08) * heightScale;
  const sxz = 1 / Math.sqrt(Math.max(0.7, 1 + airStretch - squash * 0.22));
  bodyGroup.scale.set(sxz, sy, sxz * (1 + dashRatio * 0.14 + diveEnv * 0.22));
  headGroup.scale.set(1, 1 / heightScale, 1);

  // Point Win / Loss Emotive Reactions
  if (pose.pointReaction === "win") {
    setAvatarFaceExpression(parts, "happy");
    const hop = reducedMotion ? 0.12 : Math.abs(Math.sin(nowSec * 10.2)) * 0.28;
    bodyGroup.position.set(0, hop, 0);
    bodyGroup.rotation.set(-0.1, Math.sin(nowSec * 7.5) * 0.18, 0);
    leftLegPivot.rotation.x = -0.22;
    rightLegPivot.rotation.x = 0.22;
    racketArm.rotation.set(-Math.PI * 0.96, 0, -0.32);
    balanceArm.rotation.set(-Math.PI * 0.76, 0, 0.38);
    headGroup.rotation.set(-0.2, 0, 0);
    return;
  }
  if (pose.pointReaction === "lose") {
    setAvatarFaceExpression(parts, "worried");
    bodyGroup.position.set(0, -0.07, 0);
    bodyGroup.rotation.set(0.16, 0, 0);
    leftLegPivot.rotation.x = -0.1;
    rightLegPivot.rotation.x = 0.1;
    racketArm.rotation.set(-0.22, 0, -0.12);
    balanceArm.rotation.set(-0.14, 0, 0.12);
    headGroup.rotation.set(0.2, reducedMotion ? 0 : Math.sin(nowSec * 8) * 0.24, 0);
    return;
  }

  const emoteActive = emoteT > 0.01 && pose.swing <= 0.02 && charge <= 0.02 && diveEnv <= 0.03 && pose.jumpY <= 0.1;
  const highFocus = pose.swing > 0.15 || charge > 0.2 || dashRatio > 0.08 || diveEnv > 0.05 || burstEnv > 0.05 || pose.jumpY > 0.15 || bubbleActive;
  setAvatarFaceExpression(parts, emoteActive ? "happy" : highFocus ? "focus" : "neutral");

  // 1. Horizontal Sliding Dive-Save Choreography (`diveSlideT > 0.01`)
  if (diveEnv > 0.03) {
    const localDiveRight = -pose.dashDirX * facingSign;
    let rArmX = -2.05 * diveEnv - 0.45 * (1 - diveEnv);
    const rArmY = 0.26 * diveEnv;
    let rArmZ = -0.22 * diveEnv;
    if (pose.swing > 0.01) {
      const { phase } = evaluateRacquetSwingCurve(pose.swing);
      rArmX += phase * 0.58;
      rArmZ += pose.sideHand * phase * 0.68;
    }
    bodyGroup.position.set(0, -0.28 * diveEnv, 0.34 * diveEnv);
    bodyGroup.rotation.set(0.78 * diveEnv, -localDiveRight * 0.36 * diveEnv, localDiveRight * 0.56 * diveEnv);
    leftLegPivot.rotation.x = 0.88 * diveEnv;
    rightLegPivot.rotation.x = 1.12 * diveEnv;
    racketArm.rotation.set(rArmX, rArmY, rArmZ);
    balanceArm.rotation.set(0.66 * diveEnv, 0, 0.72 * diveEnv);
    headGroup.rotation.set(-0.56 * diveEnv + ballPitch * 0.35, state.smoothLookYaw * 0.55, -localDiveRight * 0.28 * diveEnv);
    return;
  }

  // 2. Base Athletic Split-Step Ready + Sprint Footwork + Landing Crouch
  const crouchY = -0.07 - charge * 0.085 - dashRatio * 0.1 - squash * 0.13;
  const runBounce = Math.abs(strideSin) * 0.095;
  let posX = 0;
  let posY = Math.max(-0.22, crouchY + runBounce + readyBounce + hoverY + pose.jumpY + burstEnv * 0.14);
  const posZ = dashRatio * 0.26;

  let torsoPitch = 0.12 + Math.max(-0.1, Math.min(0.24, localFwd * 0.028)) + dashRatio * 0.34 + charge * 0.1 + squash * 0.24;
  let torsoYaw = -0.16 + Math.max(-0.28, Math.min(0.28, -localRight * 0.032));
  let torsoRoll = state.smoothTurnLean + (dashRatio > 0 ? -pose.dashDirX * facingSign * 0.28 * dashRatio : 0);
  let extraHeadPitch = 0;

  let rArmX = -0.88 + strideSin * 0.26;
  let rArmY = -0.16;
  let rArmZ = -0.28;
  let bArmX = -0.66 - strideSin * 0.38;
  let bArmZ = 0.36;

  // Expressive Legs: Mid-Air Tuck -> Dash Stride -> Wide Athletic Sprint / Bouncy Split-Step Idle
  if (pose.jumpY > 0.1) {
    const airT = Math.min(1, pose.jumpY / 0.85);
    leftLegPivot.rotation.x = -0.62 * airT;
    rightLegPivot.rotation.x = 0.56 * airT;
    if (pose.swing <= 0.01) {
      // Mid-air Jump-Spike anticipation coil while rising toward high shuttle / Self-Set!
      const setBoost = isSelfSet ? 1.2 : 1.0;
      torsoPitch = -0.22 * airT * setBoost;
      torsoYaw = -0.44 * airT;
      rArmX = -1.42 * airT - 0.65;
      rArmZ = -0.46 * airT - 0.16;
      bArmX = -1.78 * airT - 0.32;
      bArmZ = 0.28;
      extraHeadPitch = -0.22 * airT;
    }
  } else if (dashRatio > 0.05) {
    leftLegPivot.rotation.x = -0.78 * dashRatio;
    rightLegPivot.rotation.x = 0.84 * dashRatio;
  } else {
    const idleStance = 1 - state.moveBlend;
    const splitLeg = reducedMotion ? 0 : Math.abs(Math.sin(nowSec * splitFreq)) * 0.14 * idleStance;
    leftLegPivot.rotation.x = strideSin * 0.94 - (0.2 + splitLeg) * idleStance - squash * 0.35;
    rightLegPivot.rotation.x = -strideSin * 0.94 + (0.2 + splitLeg) * idleStance + squash * 0.35;
  }

  // 3. Awakening Activation Power-Up Roar Stance (`awakenBurstT > 0.05` when not mid-swing)
  if (awakenBurstT > 0.05 && pose.swing <= 0.02) {
    torsoPitch = -0.34 * burstEnv + torsoPitch * (1 - burstEnv);
    torsoYaw *= 1 - burstEnv;
    torsoRoll *= 1 - burstEnv;
    rArmX = -0.98 * burstEnv + rArmX * (1 - burstEnv);
    rArmY = -0.35 * burstEnv;
    rArmZ = -1.28 * burstEnv + rArmZ * (1 - burstEnv);
    bArmX = -0.98 * burstEnv + bArmX * (1 - burstEnv);
    bArmZ = 1.28 * burstEnv + bArmZ * (1 - burstEnv);
    leftLegPivot.rotation.x = -0.36 * burstEnv + leftLegPivot.rotation.x * (1 - burstEnv);
    rightLegPivot.rotation.x = 0.38 * burstEnv + rightLegPivot.rotation.x * (1 - burstEnv);
    extraHeadPitch = -0.28 * burstEnv;
  } else if (emoteActive) {
    // 3B. Court Emote Flourish (`V`): energetic racket-twirl + fist-pump celebration (never blocks strikes!)
    const eProg = 1 - Math.min(1, emoteT / 0.85);
    const eEnv = Math.sin(eProg * Math.PI);
    const twirl = reducedMotion ? 0.55 : eProg * Math.PI * 4;
    const pump = reducedMotion ? 0 : Math.sin(eProg * Math.PI * 4) * 0.45;
    posY += (reducedMotion ? 0.05 : Math.abs(Math.sin(eProg * Math.PI * 2)) * 0.1) * eEnv;
    torsoPitch = -0.14 * eEnv + torsoPitch * (1 - eEnv);
    torsoYaw += Math.sin(eProg * Math.PI * 2) * 0.38 * eEnv;
    torsoRoll += Math.sin(eProg * Math.PI * 2) * 0.12 * eEnv;
    rArmX = -2.32 * eEnv + rArmX * (1 - eEnv);
    rArmY = twirl * eEnv;
    rArmZ = -0.44 * eEnv + rArmZ * (1 - eEnv);
    bArmX = (-1.65 + pump) * eEnv + bArmX * (1 - eEnv);
    bArmZ = 0.56 * eEnv + bArmZ * (1 - eEnv);
    extraHeadPitch = -0.16 * eEnv;
  } else if (bubbleActive && pose.swing <= 0.02 && charge <= 0.02) {
    // 3C. Bubble Guard Ready Stance (`B`): lowered wide defensive base with racket braced across chest
    posY -= 0.055;
    torsoPitch += 0.14;
    rArmX = -1.26;
    rArmY = 0.42;
    rArmZ = 0.22;
    bArmX = -0.92;
    bArmZ = 0.66;
    if (pose.jumpY <= 0.1 && dashRatio <= 0.05) {
      leftLegPivot.rotation.x -= 0.22;
      rightLegPivot.rotation.x += 0.22;
    }
  }

  // 4. Deep Power-Swing Charge Coil + High-Frequency Micro-Tremble (`charge > 0.72`)
  if (charge > 0.02 && pose.swing <= 0.02) {
    const side = pose.sideHand;
    torsoYaw = side > 0 ? -0.68 * charge : 0.64 * charge;
    torsoPitch += 0.12 * charge;
    torsoRoll += side > 0 ? -0.1 * charge : 0.1 * charge;
    rArmX = side > 0 ? -0.96 - charge * 1.05 : -0.82 - charge * 0.38;
    rArmY = side > 0 ? -0.44 * charge : 0.68 * charge;
    rArmZ = side > 0 ? -0.78 * charge - 0.24 : 0.84 * charge;
    bArmX = -1.16 * charge - 0.45;
    bArmZ = 0.3 + 0.36 * charge;
    if (charge > 0.72 && !reducedMotion) {
      const vibe = ((charge - 0.72) / 0.28) * 0.032;
      const osc = Math.sin(nowSec * 58);
      posX += osc * vibe;
      torsoYaw += osc * vibe * 1.4;
      rArmZ += Math.cos(nowSec * 64) * vibe * 2.2;
    }
  }

  // 5. Full-Body Nonlinear Swing Choreography (Jump-Spike, Set-Toss Scoop, Drop, Lob, Forehand/Backhand Whip)
  if (pose.swing > 0.005) {
    const { phase, whip } = evaluateRacquetSwingCurve(pose.swing);
    const side = pose.sideHand;
    const isAir = pose.jumpY > 0.12;

    if (pose.swingKind === "smash") {
      // Airborne Jump-Spike Trophy Arch -> Violent 240deg Downward Snap + Mid-Air Leg Scissor!
      const smashProg = 1 - pose.swing;
      const archPitch = isAir ? -0.38 : -0.26;
      const crunchPitch = isAir ? 0.55 : 0.42;
      const cockArm = isAir ? -Math.PI * 1.42 : -Math.PI * 1.28;
      if (smashProg < 0.22) {
        const u = smashProg / 0.22;
        torsoPitch = archPitch * u;
        torsoYaw = -0.64 * u;
        torsoRoll = -0.18 * u;
        rArmX = -Math.PI * 0.96 + (cockArm + Math.PI * 0.96) * u;
        rArmY = -0.32 * u;
        rArmZ = -0.54 * u;
        bArmX = -2.2 * u - 0.3;
        bArmZ = 0.22;
        if (isAir) {
          leftLegPivot.rotation.x = -0.78 * u;
          rightLegPivot.rotation.x = 0.65 * u;
        }
      } else {
        const u = Math.min(1, (smashProg - 0.22) / 0.26);
        const snap = 1 - Math.pow(2, -8 * u);
        const rec = smashProg > 0.58 ? (smashProg - 0.58) / 0.42 : 0;
        const hold = 1 - rec * rec * (3 - 2 * rec);
        torsoPitch = (archPitch + snap * (crunchPitch - archPitch)) * hold + 0.12 * (1 - hold);
        torsoYaw = (-0.64 + snap * 1.4) * hold;
        torsoRoll = (-0.18 + snap * 0.46) * hold;
        rArmX = (cockArm + snap * (Math.PI * 1.34)) * hold - 0.88 * (1 - hold);
        rArmY = 0.54 * snap * hold;
        rArmZ = (-0.54 + snap * 1.28) * hold - 0.28 * (1 - hold);
        bArmX = (-2.2 + snap * 2.75) * hold - 0.66 * (1 - hold);
        bArmZ = 0.68 * hold + 0.36 * (1 - hold);
        if (isAir) {
          leftLegPivot.rotation.x = (-0.78 + snap * 1.32) * hold;
          rightLegPivot.rotation.x = (0.65 - snap * 1.38) * hold;
        }
      }
    } else if (pose.swingKind === "set") {
      // Underhand Self-Set Toss Scoop: deep knee squat dipping low -> sweeping skyward (+0.45 -> -2.25)!
      const t = 1 - pose.swing;
      const scoop = Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.5);
      const dip = Math.sin(Math.min(1, t / 0.55) * Math.PI);
      const rec = t > 0.65 ? (t - 0.65) / 0.35 : 0;
      const hold = 1 - rec * rec * (3 - 2 * rec);
      posY -= dip * 0.16;
      leftLegPivot.rotation.x = -0.46 * dip - 0.18 * hold;
      rightLegPivot.rotation.x = 0.42 * dip + 0.16 * hold;
      torsoPitch = (0.34 * (1 - scoop) - 0.18 * scoop) * hold + 0.12 * (1 - hold);
      torsoYaw = side * (-0.28 + scoop * 0.48) * hold;
      rArmX = (0.45 - scoop * 2.7) * hold - 0.88 * (1 - hold);
      rArmY = side * 0.2 * scoop * hold;
      rArmZ = (-0.18 + scoop * 0.26) * hold - 0.28 * (1 - hold);
      bArmX = (-0.55 - scoop * 0.72) * hold - 0.66 * (1 - hold);
      bArmZ = 0.48;
      extraHeadPitch = -0.38 * scoop * hold;
    } else if (pose.swingKind === "drop") {
      // Cushioned Compact Feather-Touch Slice / Kitchen Dink
      torsoPitch += 0.24 * whip;
      torsoYaw = side * (-0.2 + phase * 0.4);
      rArmX = -0.68 - phase * 0.64;
      rArmY = side * phase * 0.28;
      rArmZ = side > 0 ? -0.3 + phase * 0.38 : 0.44 - phase * 0.4;
      bArmX = -0.48 + whip * 0.28;
      bArmZ = 0.52;
    } else if (pose.swingKind === "lob") {
      // Deep Underhand Lift / High Clear Scoop
      torsoPitch = 0.22 - phase * 0.32;
      torsoYaw = side * (-0.28 + phase * 0.58);
      rArmX = 0.16 - (phase + 0.78) * 1.38;
      rArmY = side * 0.22 * phase;
      rArmZ = -0.26 + phase * 0.32;
      bArmX = -0.42 - phase * 0.5;
      bArmZ = 0.48;
    } else if (side > 0) {
      // Exaggerated Forehand Whip (deep -0.68 coil -> snappy wrap across body with wrist pronation!)
      torsoPitch += 0.18 * whip;
      torsoYaw = -0.68 + phase * 1.36;
      torsoRoll -= 0.2 * whip;
      rArmX = -0.96 - phase * 0.94;
      rArmY = -0.44 + phase * 1.06;
      rArmZ = -0.88 + phase * 1.62;
      bArmX = -0.86 + phase * 0.68;
      bArmZ = 0.52 + whip * 0.4;
    } else {
      // Exaggerated Cross-Body Backhand Uncoil Whip (+0.68 coil -> explosive outward slash!)
      torsoPitch += 0.19 * whip;
      torsoYaw = 0.68 - phase * 1.38;
      torsoRoll += 0.22 * whip;
      rArmX = -0.92 - phase * 0.92;
      rArmY = 0.76 - phase * 1.24;
      rArmZ = 0.92 - phase * 1.72;
      bArmX = -0.48 + phase * 0.56;
      bArmZ = 0.62 + whip * 0.34;
    }
  } else if (dashRatio > 0.05) {
    // Full extension reach when dashing/air-dashing toward a wide shuttle!
    rArmX = -1.72 * dashRatio - 0.52 * (1 - dashRatio);
    rArmZ = -0.32 * dashRatio;
    bArmX = 0.46 * dashRatio;
    bArmZ = 0.72 * dashRatio;
  }

  bodyGroup.position.set(posX, posY, posZ);
  bodyGroup.rotation.set(torsoPitch, torsoYaw, torsoRoll);
  racketArm.rotation.set(rArmX, rArmY, rArmZ);
  balanceArm.rotation.set(bArmX, 0, bArmZ);
  headGroup.rotation.set(
    ballPitch + extraHeadPitch - torsoPitch * 0.45,
    state.smoothLookYaw - torsoYaw * 0.55,
    -torsoRoll * 0.35,
  );
}
