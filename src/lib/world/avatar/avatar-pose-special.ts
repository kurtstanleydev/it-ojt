import type {
  AvatarFaceExpression,
  AvatarRigParts,
} from "@/lib/world/avatar/avatar-types";
import type {
  GymWorkoutLiveState,
  StoreRoleplayAction,
  WorldAvatarActivity,
  WorldEmoteId,
  WorldShowcaseAnim,
} from "@/lib/world/types";

export function setAvatarFaceExpression(
  parts: AvatarRigParts,
  mode: AvatarFaceExpression,
): void {
  const { smile, openMouth, focusMouth, leftBrow, rightBrow, accessoryGroup } = parts;
  const masked = parts.resolvedStyle.faceExtra === "mask";
  smile.visible = !masked && (mode === "neutral" || mode === "sip");
  openMouth.visible = !masked && mode === "happy";
  focusMouth.visible = !masked && (mode === "focus" || mode === "worried");
  const femLips = accessoryGroup.getObjectByName("avatar-fem-lips");
  if (femLips) femLips.visible = !masked && (mode === "neutral" || mode === "sip");
  if (mode === "happy") {
    leftBrow.position.y = 0.128;
    rightBrow.position.y = 0.128;
    leftBrow.rotation.z = 0.18;
    rightBrow.rotation.z = -0.18;
  } else if (mode === "focus") {
    leftBrow.position.y = 0.092;
    rightBrow.position.y = 0.092;
    leftBrow.rotation.z = -0.24;
    rightBrow.rotation.z = 0.24;
  } else if (mode === "worried") {
    leftBrow.position.y = 0.115;
    rightBrow.position.y = 0.115;
    leftBrow.rotation.z = 0.32;
    rightBrow.rotation.z = -0.32;
  } else if (mode === "sip") {
    leftBrow.position.y = 0.116;
    rightBrow.position.y = 0.116;
    leftBrow.rotation.z = 0.08;
    rightBrow.rotation.z = -0.08;
  } else {
    leftBrow.position.y = 0.105;
    rightBrow.position.y = 0.105;
    leftBrow.rotation.z = 0.12;
    rightBrow.rotation.z = -0.12;
  }
}

export function applyWorkoutPose(
  parts: AvatarRigParts,
  w: GymWorkoutLiveState,
  nowSec: number,
  reducedMotion: boolean,
): void {
  const { bodyGroup, headGroup, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot } = parts;
  const p = reducedMotion ? 0.5 : w.phase;
  setAvatarFaceExpression(parts, "focus");
  if (w.kind === "squat-bench") {
    const raw = Math.max(0, Math.min(1, p));
    const lift = raw * raw * (3 - 2 * raw); // Smooth explosive press + lockout pause
    bodyGroup.rotation.x = -Math.PI * 0.5;
    bodyGroup.position.set(0, 0.77 + lift * 0.015, 0.56);
    leftLegPivot.rotation.x = Math.PI * 0.48 - lift * 0.06;
    rightLegPivot.rotation.x = Math.PI * 0.48 - lift * 0.06;
    leftArmPivot.rotation.x = -Math.PI * 0.5;
    rightArmPivot.rotation.x = -Math.PI * 0.5;
    leftArmPivot.rotation.z = 0.56 - lift * 0.42;
    rightArmPivot.rotation.z = -0.56 + lift * 0.42;
    leftArmPivot.position.z = lift * 0.16;
    rightArmPivot.position.z = lift * 0.16;
  } else if (w.kind === "incline-db-press") {
    const raw = Math.max(0, Math.min(1, p));
    const lift = raw * raw * (3 - 2 * raw);
    bodyGroup.rotation.x = -0.52;
    bodyGroup.position.set(0, 0.25, -0.04);
    leftLegPivot.rotation.x = -Math.PI * 0.32;
    rightLegPivot.rotation.x = -Math.PI * 0.32;
    leftArmPivot.rotation.x = -1.05 - lift * 1.28;
    rightArmPivot.rotation.x = -1.05 - lift * 1.28;
    leftArmPivot.rotation.z = 0.58 - lift * 0.45;
    rightArmPivot.rotation.z = -0.58 + lift * 0.45;
    leftArmPivot.position.y = 0.76 + lift * 0.09;
    rightArmPivot.position.y = 0.76 + lift * 0.09;
  } else if (w.kind === "dumbbell-curl") {
    bodyGroup.position.set(0, 0.22, 0);
    leftLegPivot.rotation.x = -Math.PI * 0.46;
    rightLegPivot.rotation.x = -Math.PI * 0.46;
    const sq = Math.pow(Math.max(0, Math.min(1, p)), 0.82);
    const curlL = w.side === -1 ? sq : w.side === 0 ? sq * 0.65 : 0;
    const curlR = w.side === 1 ? sq : w.side === 0 ? sq * 0.65 : 0;
    leftArmPivot.rotation.x = -0.14 - curlL * 1.66;
    rightArmPivot.rotation.x = -0.14 - curlR * 1.66;
    leftArmPivot.rotation.z = 0.18 - curlL * 0.1;
    rightArmPivot.rotation.z = -0.18 + curlR * 0.1;
    bodyGroup.rotation.y = (curlR - curlL) * 0.18;
    bodyGroup.rotation.x = -(curlL + curlR) * 0.05;
  } else if (w.kind === "boxing-bag") {
    const bounce = reducedMotion ? 0 : Math.abs(Math.sin(nowSec * 9.5)) * 0.05;
    const slip = reducedMotion ? 0 : Math.sin(nowSec * 4.8) * 0.1;
    const punch = Math.max(0, Math.min(1, p));
    bodyGroup.position.set(0, bounce, punch * 0.17);
    bodyGroup.rotation.z = slip * (1 - punch * 0.7);
    leftLegPivot.rotation.x = -0.24 - punch * 0.12;
    rightLegPivot.rotation.x = 0.24 + punch * 0.12;
    const jabL = w.side === -1 || w.side === 0 ? punch : 0;
    const crossR = w.side === 1 || w.side === 0 ? punch : 0;
    leftArmPivot.rotation.x = -1.16 - jabL * 0.62;
    rightArmPivot.rotation.x = -1.16 - crossR * 0.62;
    leftArmPivot.rotation.z = -0.2 + jabL * 0.28;
    rightArmPivot.rotation.z = 0.2 - crossR * 0.28;
    bodyGroup.rotation.y = (jabL - crossR) * 0.44;
    headGroup.rotation.y = -(jabL - crossR) * 0.25;
  } else if (w.kind === "turf-sled") {
    const stride = Math.sin(p * Math.PI * 2) * (0.54 + w.intensity * 0.44);
    bodyGroup.position.set(0, Math.abs(Math.sin(p * Math.PI * 2)) * 0.06, 0);
    bodyGroup.rotation.x = 0.46 + w.intensity * 0.06;
    bodyGroup.rotation.y = stride * 0.14;
    leftLegPivot.rotation.x = stride;
    rightLegPivot.rotation.x = -stride;
    leftArmPivot.rotation.x = -1.58;
    rightArmPivot.rotation.x = -1.58;
    leftArmPivot.rotation.z = 0.08;
    rightArmPivot.rotation.z = -0.08;
  } else if (w.kind === "treadmill-run") {
    const stride = Math.sin(p * Math.PI * 2) * (0.58 + w.intensity * 0.4);
    bodyGroup.position.set(0, 0.19 + Math.abs(Math.sin(p * Math.PI * 2)) * 0.082, 0);
    bodyGroup.rotation.x = 0.13 + w.intensity * 0.11;
    bodyGroup.rotation.y = -stride * 0.14;
    leftLegPivot.rotation.x = stride;
    rightLegPivot.rotation.x = -stride;
    leftArmPivot.rotation.x = -stride * 0.95 - 0.38;
    rightArmPivot.rotation.x = stride * 0.95 - 0.38;
  } else if (w.kind === "ergo-row") {
    const pull = Math.max(0, Math.min(1, p));
    bodyGroup.position.set(0, 0.18, -pull * 0.08);
    bodyGroup.rotation.x = 0.32 - pull * 0.62;
    leftLegPivot.rotation.x = -1.28 + pull * 0.54;
    rightLegPivot.rotation.x = -1.28 + pull * 0.54;
    leftArmPivot.rotation.x = -1.58 + pull * 1.04;
    rightArmPivot.rotation.x = -1.58 + pull * 1.04;
    headGroup.rotation.x = -bodyGroup.rotation.x * 0.5;
  } else if (w.kind === "cable-fly") {
    const sq = Math.max(0, Math.min(1, p));
    bodyGroup.position.set(0, 0.01, 0);
    bodyGroup.rotation.x = 0.14 + sq * 0.08;
    leftLegPivot.rotation.x = -0.22;
    rightLegPivot.rotation.x = 0.24;
    leftArmPivot.rotation.x = -0.46 - sq * 0.92;
    rightArmPivot.rotation.x = -0.46 - sq * 0.92;
    leftArmPivot.rotation.z = 1.08 - sq * 1.24;
    rightArmPivot.rotation.z = -1.08 + sq * 1.24;
  } else {
    setAvatarFaceExpression(parts, "sip");
    const sway = Math.max(-1, Math.min(1, p));
    bodyGroup.position.set(0, 0.02 + Math.sin(nowSec * 2.2) * 0.018, 0);
    bodyGroup.rotation.z = -sway * 0.22;
    rightLegPivot.rotation.x = -0.5;
    rightLegPivot.rotation.z = -0.22;
    leftArmPivot.rotation.x = -Math.PI * 0.86;
    rightArmPivot.rotation.x = -Math.PI * 0.86;
    leftArmPivot.rotation.z = 0.28 + sway * 0.12;
    rightArmPivot.rotation.z = -0.28 + sway * 0.12;
  }
}

export function applyStoreActionPose(
  parts: AvatarRigParts,
  act: StoreRoleplayAction,
  t: number,
  reducedMotion: boolean,
): boolean {
  const { bodyGroup, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot, headGroup } = parts;
  if (act === "photo-wave" || act === "photo-cheer" || act === "photo-jump") {
    setAvatarFaceExpression(parts, "happy");
    const hop =
      act === "photo-jump" && !reducedMotion
        ? Math.abs(Math.sin(t * 7.5)) * 0.34
        : !reducedMotion
          ? Math.abs(Math.sin(t * 3.2)) * 0.04
          : 0;
    bodyGroup.position.set(0, hop, 0);
    leftLegPivot.rotation.x = act === "photo-jump" ? -0.35 : 0;
    rightLegPivot.rotation.x = act === "photo-jump" ? 0.35 : 0;
    if (act === "photo-wave") {
      rightArmPivot.rotation.x = -Math.PI * 0.88;
      rightArmPivot.rotation.z = -0.25 + (reducedMotion ? 0 : Math.sin(t * 9) * 0.24);
      leftArmPivot.rotation.x = -0.22;
      leftArmPivot.rotation.z = 0.22;
      headGroup.rotation.z = -0.1;
    } else {
      leftArmPivot.rotation.x = -Math.PI * 0.88;
      rightArmPivot.rotation.x = -Math.PI * 0.88;
      leftArmPivot.rotation.z = 0.38;
      rightArmPivot.rotation.z = -0.38;
    }
    return true;
  }
  if (act === "pump-gravy" || act === "dispense-slurpee") {
    const pump = reducedMotion ? 0.5 : (Math.sin(t * 6.5) + 1) * 0.5;
    bodyGroup.rotation.x = 0.08;
    rightArmPivot.rotation.x = -1.48 + pump * 0.36;
    rightArmPivot.rotation.z = -0.06;
    leftArmPivot.rotation.x = -1.16;
    leftArmPivot.rotation.z = -0.14;
    return true;
  }
  if (
    act === "brew-cafe" ||
    act === "microwave" ||
    act === "checkout-scan" ||
    act === "condiment"
  ) {
    const wave = reducedMotion ? 0 : Math.sin(t * 6) * 0.12;
    bodyGroup.rotation.x = 0.05;
    rightArmPivot.rotation.x = -1.15 + wave;
    leftArmPivot.rotation.x = -0.82 - wave * 0.5;
    return true;
  }
  return false;
}

export function applyShowcasePose(
  parts: AvatarRigParts,
  anim: WorldShowcaseAnim,
  t: number,
  jumpY: number,
  reducedMotion: boolean,
): void {
  const { bodyGroup, showcaseMount, leftArmPivot, rightArmPivot, headGroup } = parts;
  if (anim === "lift") {
    setAvatarFaceExpression(parts, "focus");
    const rep = reducedMotion ? 0.5 : (Math.sin(t * 7.2 - Math.PI / 2) + 1) * 0.5;
    const armAngle = -Math.PI * (0.58 + rep * 0.36);
    leftArmPivot.rotation.x = armAngle;
    rightArmPivot.rotation.x = armAngle;
    bodyGroup.position.y = rep * 0.09 + jumpY;
    showcaseMount.position.set(0, 1.24 + rep * 0.38, 0.24);
  } else if (anim === "sip") {
    setAvatarFaceExpression(parts, "sip");
    const sipWave = reducedMotion ? 0 : Math.sin(t * 5.8);
    rightArmPivot.rotation.x = -Math.PI * 0.62 - Math.max(0, sipWave) * 0.22;
    rightArmPivot.rotation.z = 0.22;
    leftArmPivot.rotation.x = -0.25;
    leftArmPivot.rotation.z = 0.24;
    headGroup.rotation.x = -Math.max(0, sipWave) * 0.14;
    bodyGroup.position.y = Math.abs(Math.sin(t * 4.5)) * 0.05 + jumpY;
    showcaseMount.position.set(0.24, 0.94 + Math.max(0, sipWave) * 0.12, 0.36);
  } else {
    setAvatarFaceExpression(parts, "happy");
    const hop = reducedMotion ? 0 : Math.abs(Math.sin(t * 6.5)) * 0.14;
    leftArmPivot.rotation.x = -Math.PI * 0.85;
    rightArmPivot.rotation.x = -Math.PI * 0.85;
    leftArmPivot.rotation.z = 0.2;
    rightArmPivot.rotation.z = -0.2;
    bodyGroup.position.y = hop + jumpY;
    showcaseMount.position.set(0, 1.54, 0.24);
  }
}

export function applyVehicleRidePose(
  parts: AvatarRigParts,
  pose: {
    kind: "motorcycle-scooter" | "motorcycle-sport" | "jeepney-passenger";
    lean: number;
    speedNorm: number;
  },
  nowSec: number,
  reducedMotion: boolean,
): void {
  const { bodyGroup, headGroup, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot } = parts;
  const vib = reducedMotion ? 0 : Math.sin(nowSec * 22) * 0.008 * pose.speedNorm;

  if (pose.kind === "jeepney-passenger") {
    setAvatarFaceExpression(parts, "happy");
    bodyGroup.position.set(0, -0.06 + vib, 0);
    bodyGroup.rotation.set(0, 0, reducedMotion ? 0 : Math.sin(nowSec * 3.2) * 0.03 * pose.speedNorm);
    leftLegPivot.rotation.x = -Math.PI * 0.44;
    rightLegPivot.rotation.x = -Math.PI * 0.44;
    // Right hand holds overhead chrome "kapitan" handrail, left rests on lap
    rightArmPivot.rotation.x = -2.35;
    rightArmPivot.rotation.z = -0.18;
    leftArmPivot.rotation.x = -0.48;
    leftArmPivot.rotation.z = 0.12;
    headGroup.rotation.y = reducedMotion ? 0 : Math.sin(nowSec * 0.9) * 0.24;
    return;
  }

  const isSport = pose.kind === "motorcycle-sport";
  setAvatarFaceExpression(parts, pose.speedNorm > 0.45 ? "focus" : "happy");
  bodyGroup.position.set(0, (isSport ? 0.36 : 0.3) + vib, isSport ? -0.18 : -0.16);
  bodyGroup.rotation.x = isSport ? 0.42 : 0.14;
  bodyGroup.rotation.z = pose.lean * 0.85;

  // Straddling legs firmly over scooter floorboards or tucked on sport rearsets
  leftLegPivot.rotation.x = isSport ? -0.62 : -0.95;
  rightLegPivot.rotation.x = isSport ? -0.62 : -0.95;
  leftLegPivot.rotation.z = 0.26;
  rightLegPivot.rotation.z = -0.26;

  // Both hands gripping motorcycle handlebars
  leftArmPivot.rotation.x = isSport ? -1.42 : -1.16;
  rightArmPivot.rotation.x = isSport ? -1.42 : -1.16;
  leftArmPivot.rotation.z = -0.16;
  rightArmPivot.rotation.z = 0.16;

  // Counter-tilt head slightly so eyes stay level looking into the turn!
  headGroup.rotation.x = isSport ? -0.26 : -0.06;
  headGroup.rotation.y = -pose.lean * 0.45;
  headGroup.rotation.z = -pose.lean * 0.35;
}

export function applyEmotePose(
  parts: AvatarRigParts,
  emote: WorldEmoteId,
  t: number,
): void {
  const {
    bodyGroup,
    torso,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    emoteCoffeeCup,
    focusHalo,
  } = parts;

  if (emote === "wave") {
    setAvatarFaceExpression(parts, "happy");
    rightArmPivot.rotation.x = -Math.PI * 0.84;
    rightArmPivot.rotation.z = -0.35 + Math.sin(t * 14) * 0.34;
    leftArmPivot.rotation.z = 0.16;
    headGroup.rotation.z = -0.12 + Math.sin(t * 7) * 0.06;
    bodyGroup.rotation.z = 0.06;
  } else if (emote === "cheer") {
    setAvatarFaceExpression(parts, "happy");
    leftArmPivot.rotation.x = -Math.PI * 0.86 + Math.sin(t * 12) * 0.18;
    rightArmPivot.rotation.x = -Math.PI * 0.86 - Math.sin(t * 12) * 0.18;
    leftArmPivot.rotation.z = 0.28;
    rightArmPivot.rotation.z = -0.28;
    bodyGroup.position.y += Math.abs(Math.sin(t * 9.5)) * 0.2;
    headGroup.rotation.x = -0.12;
  } else if (emote === "coffee") {
    setAvatarFaceExpression(parts, "sip");
    emoteCoffeeCup.visible = true;
    const sip = (Math.sin(t * 4.2) + 1) * 0.5;
    rightArmPivot.rotation.x = -1.25 - sip * 0.65;
    rightArmPivot.rotation.z = 0.28;
    leftArmPivot.rotation.x = -0.25;
    leftArmPivot.rotation.z = 0.18;
    headGroup.rotation.x = -sip * 0.16;
    headGroup.rotation.z = sip * 0.08;
    bodyGroup.position.y += Math.sin(t * 4.2) * 0.025;
  } else if (emote === "focus") {
    setAvatarFaceExpression(parts, "focus");
    focusHalo.visible = true;
    focusHalo.rotation.z = t * 2.4;
    focusHalo.position.y = 0.56 + Math.sin(t * 3.5) * 0.04;
    const pulse = 1 + Math.sin(t * 4.2) * 0.06;
    focusHalo.scale.setScalar(pulse);
    leftArmPivot.rotation.x = -0.82;
    rightArmPivot.rotation.x = -0.82;
    leftArmPivot.rotation.z = -0.22;
    rightArmPivot.rotation.z = 0.22;
    bodyGroup.rotation.x = 0.09;
    headGroup.rotation.x = 0.06 + Math.sin(t * 3.2) * 0.05;
  } else if (emote === "help") {
    setAvatarFaceExpression(parts, "worried");
    leftArmPivot.rotation.x = -Math.PI * 0.85;
    rightArmPivot.rotation.x = -Math.PI * 0.85;
    leftArmPivot.rotation.z = 0.28 + Math.sin(t * 16) * 0.26;
    rightArmPivot.rotation.z = -0.28 - Math.sin(t * 16) * 0.26;
    bodyGroup.position.y += Math.abs(Math.sin(t * 11)) * 0.11;
  } else if (emote === "uwian") {
    setAvatarFaceExpression(parts, "happy");
    bodyGroup.rotation.y = (t * 5.6) % (Math.PI * 2);
    leftArmPivot.rotation.x = -Math.PI * 0.78;
    rightArmPivot.rotation.x = -Math.PI * 0.78;
    leftArmPivot.rotation.z = 0.34;
    rightArmPivot.rotation.z = -0.34;
    bodyGroup.position.y += Math.abs(Math.sin(t * 10)) * 0.17;
  } else if (emote === "dance") {
    setAvatarFaceExpression(parts, "happy");
    const beat = t * 8.4;
    const groove = Math.sin(beat);
    const bounce = Math.abs(Math.sin(beat));
    bodyGroup.position.y += bounce * 0.13;
    bodyGroup.rotation.z = groove * 0.16;
    bodyGroup.rotation.y = Math.sin(beat * 0.5) * 0.28;
    headGroup.rotation.z = -groove * 0.18;
    headGroup.rotation.x = bounce * 0.1;
    leftArmPivot.rotation.x = -1.25 + groove * 0.62;
    rightArmPivot.rotation.x = -1.25 - groove * 0.62;
    leftArmPivot.rotation.z = 0.42 + groove * 0.2;
    rightArmPivot.rotation.z = -0.42 + groove * 0.2;
    leftLegPivot.rotation.x = groove * 0.26;
    rightLegPivot.rotation.x = -groove * 0.26;
  } else if (emote === "stretch") {
    setAvatarFaceExpression(parts, "sip");
    const arc = (Math.sin(t * 2.4 - Math.PI * 0.5) + 1) * 0.5;
    const twist = Math.sin(t * 3.1) * 0.22 * arc;
    leftArmPivot.rotation.x = -Math.PI * (0.15 + arc * 0.8);
    rightArmPivot.rotation.x = -Math.PI * (0.15 + arc * 0.8);
    leftArmPivot.rotation.z = 0.18 + arc * 0.22;
    rightArmPivot.rotation.z = -0.18 - arc * 0.22;
    torso.scale.y = 1 + arc * 0.08;
    bodyGroup.rotation.z = twist;
    bodyGroup.rotation.x = -arc * 0.08;
    headGroup.rotation.x = -arc * 0.16;
  }
}

/**
 * Expressive live 3D activity poses broadcast to teammates when playing Playroom UNO,
 * Tic-Tac-Toe, vertical self-order Kiosks, or viewing remote players in gym/court mini-games.
 */
export function applyActivityPose(
  parts: AvatarRigParts,
  activity: WorldAvatarActivity,
  nowSec: number,
  reducedMotion: boolean,
): void {
  const { bodyGroup, headGroup, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot } = parts;
  const wave = reducedMotion ? 0 : Math.sin(nowSec * 3.4);
  if (activity === "uno") {
    setAvatarFaceExpression(parts, "happy");
    const slap = reducedMotion ? 0 : Math.max(0, Math.sin(nowSec * 2.2 - 0.6)) ** 4;
    bodyGroup.rotation.x = 0.12 + slap * 0.16;
    bodyGroup.rotation.y = wave * 0.08;
    leftArmPivot.rotation.set(-1.18, 0, -0.22); // Holding fanned UNO hand
    rightArmPivot.rotation.set(-0.95 - slap * 0.62, 0, 0.18 - slap * 0.14); // Slapping card on table
    headGroup.rotation.set(0.18, wave * 0.24, 0);
  } else if (activity === "ttt") {
    setAvatarFaceExpression(parts, "focus");
    const tap = reducedMotion ? 0 : Math.max(0, Math.sin(nowSec * 2.6)) ** 5;
    bodyGroup.rotation.x = 0.14 + tap * 0.1;
    leftArmPivot.rotation.set(-1.45, 0, -0.34); // Thinking hand near chin
    rightArmPivot.rotation.set(-0.82 - tap * 0.58, 0, 0.12); // Tapping board square
    headGroup.rotation.set(0.2, wave * 0.15, 0.08);
  } else if (activity === "kiosk") {
    setAvatarFaceExpression(parts, "neutral");
    const tap = reducedMotion ? 0 : Math.sin(nowSec * 5.8) * 0.16;
    bodyGroup.rotation.x = 0.07;
    rightArmPivot.rotation.set(-1.26 + tap, 0, 0.08); // Tapping vertical touchscreen
    leftArmPivot.rotation.set(-0.42, 0, 0.12);
    headGroup.rotation.set(-0.04, Math.sin(nowSec * 1.4) * 0.1, 0);
  } else if (activity === "boxing") {
    setAvatarFaceExpression(parts, "focus");
    const bob = reducedMotion ? 0 : Math.sin(nowSec * 8.5);
    bodyGroup.position.y += Math.abs(bob) * 0.04;
    bodyGroup.rotation.set(0.14, bob * 0.22, bob * 0.08);
    leftArmPivot.rotation.set(-1.32 + bob * 0.25, 0, -0.22);
    rightArmPivot.rotation.set(-1.32 - bob * 0.25, 0, 0.22);
    leftLegPivot.rotation.x = -0.18;
    rightLegPivot.rotation.x = 0.18;
  } else if (activity === "workout") {
    setAvatarFaceExpression(parts, "focus");
    const rep = reducedMotion ? 0.5 : (Math.sin(nowSec * 5.2) + 1) * 0.5;
    bodyGroup.position.y += rep * 0.05;
    leftArmPivot.rotation.set(-0.4 - rep * 1.25, 0, 0.16);
    rightArmPivot.rotation.set(-0.4 - rep * 1.25, 0, -0.16);
  } else if (activity === "basketball") {
    setAvatarFaceExpression(parts, "focus");
    const drib = reducedMotion ? 0 : Math.sin(nowSec * 8.8);
    bodyGroup.position.y += -0.05 + Math.abs(drib) * 0.03;
    bodyGroup.rotation.x = 0.14;
    rightArmPivot.rotation.set(-0.92 + drib * 0.38, 0, -0.16);
    leftArmPivot.rotation.set(-0.66, 0, 0.44);
    leftLegPivot.rotation.x = -0.16;
    rightLegPivot.rotation.x = 0.16;
  }
}
