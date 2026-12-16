import { applyBasketballPose } from "@/lib/world/avatar/avatar-pose-basketball";
import { applyRacquetAvatarPose } from "@/lib/world/avatar/avatar-pose-racquet";
import { applyPickleballKembotPose } from "@/lib/world/avatar/avatar-pickleball-glam";
import {
  applyActivityPose,
  applyEmotePose,
  applyShowcasePose,
  applyStoreActionPose,
  applyVehicleRidePose,
  applyWorkoutPose,
  setAvatarFaceExpression,
} from "@/lib/world/avatar/avatar-pose-special";
import type {
  AvatarAnimState,
  AvatarPoseOptions,
  AvatarRigParts,
} from "@/lib/world/avatar/avatar-types";

export function updateAvatarPose(
  parts: AvatarRigParts,
  state: AvatarAnimState,
  poseOpts: AvatarPoseOptions,
): void {
  const {
    bodyGroup,
    contactShadow,
    contactShadowMat,
    torso,
    neck,
    hem,
    collar,
    pocketMesh,
    lanyardStrapMesh,
    headGroup,
    accessoryGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    eyesGroup,
    eyeCatchlights,
    emoteCoffeeCup,
    focusHalo,
    zoneEyeGroup,
    zoneAuraGroup,
    packGroupRef,
    lanyardCardGroup,
  } = parts;

  const dt = Math.min(0.05, poseOpts.dt ?? 0.016);
  const targetMove = poseOpts.isMoving ? 1 : 0;
  state.moveBlend += (targetMove - state.moveBlend) * Math.min(1, dt * 14);
  const targetTurn = Math.max(-1, Math.min(1, poseOpts.turnRate ?? 0));
  state.smoothTurnLean += (targetTurn - state.smoothTurnLean) * Math.min(1, dt * 10);

  // Organic desynchronized blinking (includes occasional happy squint & double blink)
  const blinkCycle = (poseOpts.nowSec + state.blinkOffset) % 4.1;
  const isBlinking =
    blinkCycle > 3.96 || (blinkCycle > 3.74 && blinkCycle < 3.84 && state.blinkOffset > 2.1);
  const rs = parts.resolvedStyle;
  const eyeStyleScaleY =
    rs.eyeStyle === "sharp" ? 0.72 : rs.eyeStyle === "sparkle" ? 1.18 : 1.0;
  const eyeStyleScaleX = rs.eyeStyle === "sparkle" ? 1.14 : 1.0;
  eyesGroup.scale.set(eyeStyleScaleX, isBlinking ? 0.11 : eyeStyleScaleY, 1);
  eyeCatchlights.visible = !isBlinking;

  const jumpFactor = Math.max(0.42, 1 - poseOpts.jumpY * 0.36);
  contactShadow.scale.setScalar(jumpFactor);
  contactShadowMat.opacity = 0.9 * jumpFactor;

  // Reset base pose & toggle zero-idle emote props off by default
  const heightScale =
    rs.heightPreset === "short" ? 0.78 : rs.heightPreset === "tall" ? 1.15 : 1.0;
  const buildWidth =
    rs.bodyBuild === "slim"
      ? 0.78
      : rs.bodyBuild === "athletic"
        ? 1.1
        : rs.bodyBuild === "buff"
          ? 1.24
          : rs.bodyBuild === "chubby"
            ? 1.36
            : 1.0;
  const buildDepth =
    rs.bodyBuild === "slim"
      ? 0.82
      : rs.bodyBuild === "buff"
        ? 1.14
        : rs.bodyBuild === "chubby"
          ? 1.32
          : 1.0;
  const isKuba = rs.posture === "hunchback";
  const isSlouch = rs.posture === "slouch";
  const armSpreadX =
    0.275 *
    Math.max(0.84, Math.min(1.26, buildWidth)) *
    (isKuba ? 0.96 : rs.bodyBuild === "buff" ? 1.06 : 1);
  // Subtle pelvic lean only; the curved kyphotic torso mesh carries the organic Kuba arch!
  const posturePitch = isKuba ? 0.08 : isSlouch ? 0.035 : 0;
  const neckForwardZ = (isKuba ? 0.105 : isSlouch ? 0.044 : 0) * buildDepth;
  const headForwardZ = (isKuba ? 0.168 : isSlouch ? 0.068 : 0) * buildDepth;
  const headDropY = isKuba ? -0.05 : isSlouch ? -0.018 : 0;
  const armForwardZ = (isKuba ? 0.062 : isSlouch ? 0.026 : 0) * buildDepth;
  const armShoulderY = isKuba ? 0.744 : isSlouch ? 0.754 : 0.76;
  const armPosturePitch = isKuba ? 0.14 : isSlouch ? 0.055 : 0;
  const isWheelchair = rs.mobility === "wheelchair" && Boolean(parts.wheelchair);

  bodyGroup.position.set(0, 0, 0);
  bodyGroup.rotation.set(posturePitch, 0, 0);
  bodyGroup.scale.set(1, heightScale, 1);
  if (!parts.staticTorsoBatched) {
    torso.scale.set(buildWidth, 1, buildDepth);
    parts.bodyFeatureGroup.scale.set(buildWidth, 1, buildDepth);
    hem.scale.set(buildWidth, buildDepth, 1);
    collar.scale.set(0.55 + buildWidth * 0.45, 0.55 + buildDepth * 0.45, 1);
    collar.position.set(0, isKuba ? 0.796 : isSlouch ? 0.808 : 0.815, isKuba ? 0.086 * buildDepth : isSlouch ? 0.036 * buildDepth : 0);
    collar.rotation.x = Math.PI / 2 + (isKuba ? 0.2 : isSlouch ? 0.08 : 0);
    neck.position.set(0, isKuba ? 0.838 : isSlouch ? 0.846 : 0.85, neckForwardZ);
    neck.rotation.x = isKuba ? 0.3 : isSlouch ? 0.12 : 0;
    if (pocketMesh) {
      pocketMesh.visible =
        rs.outfitStyle === "sweater" || rs.outfitStyle === "hoodie";
      pocketMesh.position.z = 0.276 * buildDepth;
      pocketMesh.scale.set(buildWidth, 1, buildDepth);
    }
  }
  if (lanyardStrapMesh) {
    lanyardStrapMesh.scale.set(0.55 + buildWidth * 0.45, 1, buildDepth);
    lanyardStrapMesh.position.set(0, isKuba ? 0.76 : 0.78, 0.12 * buildDepth + neckForwardZ * 0.5);
  }
  // Keep head round & proportional across Maliit / Katamtaman / Matangkad heights!
  headGroup.scale.set(1, 1 / heightScale, 1);
  headGroup.position.set(0, 1.135 + headDropY, headForwardZ);
  headGroup.rotation.set(isKuba ? -0.05 : -posturePitch * 0.5, 0, 0);
  const skirtMesh = parts.bodyFeatureGroup.getObjectByName("avatar-dress-skirt");
  if (skirtMesh) {
    const seatedSkirt =
      isWheelchair || Boolean(poseOpts.isSittingDesk || poseOpts.isSittingSpot);
    skirtMesh.rotation.x = seatedSkirt ? -0.3 : 0;
    skirtMesh.position.set(0, seatedSkirt ? 0.31 : 0.29, seatedSkirt ? 0.065 : 0);
  }
  const mouthOffX =
    rs.chinStyle === "crooked-left"
      ? -0.024
      : rs.chinStyle === "crooked-right"
        ? 0.024
        : 0;
  const mouthRotZ =
    rs.chinStyle === "crooked-left"
      ? 0.18
      : rs.chinStyle === "crooked-right"
        ? -0.18
        : 0;
  parts.smile.position.x = mouthOffX;
  parts.smile.rotation.z = Math.PI + mouthRotZ;
  parts.openMouth.position.x = mouthOffX;
  parts.focusMouth.position.x = mouthOffX;
  parts.focusMouth.rotation.z = mouthRotZ;
  accessoryGroup.rotation.set(0, 0, 0);
  leftArmPivot.position.set(-armSpreadX, armShoulderY, armForwardZ);
  rightArmPivot.position.set(armSpreadX, armShoulderY, armForwardZ);
  leftArmPivot.rotation.set(armPosturePitch, 0, 0);
  rightArmPivot.rotation.set(armPosturePitch, 0, 0);
  leftLegPivot.rotation.set(0, 0, 0);
  rightLegPivot.rotation.set(0, 0, 0);
  emoteCoffeeCup.visible = false;
  focusHalo.visible = false;
  zoneEyeGroup.visible = false;
  zoneAuraGroup.visible = false;
  setAvatarFaceExpression(parts, "neutral");
  if (rs.faceExtra === "mask") {
    parts.smile.visible = false;
    parts.openMouth.visible = false;
    parts.focusMouth.visible = false;
  }

  if (parts.wheelchair) {
    parts.wheelchair.group.visible =
      isWheelchair && !poseOpts.vehiclePose && !poseOpts.workoutPose;
    parts.wheelchair.group.position.y = poseOpts.jumpY;
    parts.wheelchairMount.scale.set(
      Math.max(1, buildWidth * 0.94),
      1,
      Math.max(1, buildDepth * 0.94),
    );
  }

  if (packGroupRef) {
    packGroupRef.visible =
      rs.backItem === "backpack" &&
      !isWheelchair &&
      poseOpts.workoutPose?.kind !== "squat-bench" &&
      poseOpts.workoutPose?.kind !== "incline-db-press";
    packGroupRef.position.set(
      0,
      isKuba ? 0.625 : 0.59,
      -0.26 * buildDepth - (isKuba ? 0.075 : isSlouch ? 0.025 : 0),
    );
    packGroupRef.rotation.set(isKuba ? 0.22 : isSlouch ? 0.09 : 0, 0, 0);
  }
  if (lanyardCardGroup) {
    lanyardCardGroup.position.z = 0.274 * buildDepth + (isKuba ? 0.015 : 0);
    lanyardCardGroup.rotation.set(0, 0, 0);
  }

  // 1. Gym Mini-Game Poses
  if (poseOpts.workoutPose) {
    applyWorkoutPose(parts, poseOpts.workoutPose, poseOpts.nowSec, poseOpts.reducedMotion);
    return;
  }

  // 1b. Kuroko Half-Court Basketball Poses & Zone Eye Lightning
  if (poseOpts.basketballPose) {
    applyBasketballPose(parts, poseOpts.basketballPose, poseOpts.nowSec, poseOpts.reducedMotion);
    return;
  }

  // 1b2. Articulated Badminton & Pickleball Rivals Full-Body Pose (+ Pickleball Glam Overlay!)
  if (poseOpts.racquetPose) {
    applyRacquetAvatarPose(parts, state, poseOpts.racquetPose, poseOpts.nowSec, dt, poseOpts.reducedMotion);
    const glamOn = Boolean(poseOpts.pickleballGlam);
    if (parts.pickleballGlamSkirt) {
      parts.pickleballGlamSkirt.visible = glamOn;
      if (glamOn) parts.pickleballGlamSkirt.scale.set(buildWidth * 1.05, 1, buildDepth * 1.05);
    }
    if (parts.pickleballGlamBow) parts.pickleballGlamBow.visible = glamOn;
    if (glamOn) {
      if (pocketMesh) pocketMesh.visible = false;
      if (lanyardCardGroup) lanyardCardGroup.visible = false;
      if (lanyardStrapMesh) lanyardStrapMesh.visible = false;
    }
    return;
  }

  // 1c. Live Motorcycle Riding & Bayan Jeepney Passenger Poses
  if (poseOpts.vehiclePose) {
    applyVehicleRidePose(parts, poseOpts.vehiclePose, poseOpts.nowSec, poseOpts.reducedMotion);
    return;
  }

  // 2. Store Roleplay Actions
  if (
    poseOpts.storeAction &&
    applyStoreActionPose(
      parts,
      poseOpts.storeAction,
      poseOpts.storeActionTime ?? 0,
      poseOpts.reducedMotion,
    )
  ) {
    return;
  }

  // 3. Animal Crossing Item Showcase Cutscene
  if (poseOpts.showcaseAnim) {
    applyShowcasePose(
      parts,
      poseOpts.showcaseAnim,
      poseOpts.showcaseTime ?? 0,
      poseOpts.jumpY,
      poseOpts.reducedMotion,
    );
    return;
  }

  // 4. Lively Seated Desk & Break Lounge / Campfire Life
  if (poseOpts.isSittingDesk || poseOpts.isSittingSpot) {
    bodyGroup.position.y = -0.1 + poseOpts.jumpY;
    leftLegPivot.rotation.x = -Math.PI * 0.45;
    rightLegPivot.rotation.x = -Math.PI * 0.45;
    if (poseOpts.storeAction === "eat") {
      setAvatarFaceExpression(parts, "happy");
      const t = poseOpts.storeActionTime ?? 0;
      const munch = poseOpts.reducedMotion ? 0 : Math.sin(t * 11) * 0.22;
      rightArmPivot.rotation.x = -1.52 + munch;
      rightArmPivot.rotation.z = 0.26;
      leftArmPivot.rotation.x = -0.82;
      leftArmPivot.rotation.z = -0.14;
      headGroup.rotation.x = poseOpts.reducedMotion ? 0 : Math.abs(Math.sin(t * 11)) * 0.12;
    } else if (poseOpts.storeAction === "sip") {
      setAvatarFaceExpression(parts, "sip");
      const t = poseOpts.storeActionTime ?? 0;
      const lift = poseOpts.reducedMotion ? 1 : Math.sin(Math.min(Math.PI, t * 2.8));
      rightArmPivot.rotation.x = -0.75 - lift * 1.1;
      rightArmPivot.rotation.z = 0.24;
      leftArmPivot.rotation.x = -0.42;
      headGroup.rotation.x = -lift * 0.16;
    } else if (poseOpts.isSittingDesk || poseOpts.storeAction === "laptop-work") {
      // Dynamic code-typing cadence + scanning dual monitors + subtle nod
      const tap = poseOpts.reducedMotion ? 0 : Math.sin(poseOpts.nowSec * 15 + state.blinkOffset) * 0.15;
      const scan = poseOpts.reducedMotion ? 0 : Math.sin(poseOpts.nowSec * 0.9 + state.blinkOffset) * 0.2;
      const nod = poseOpts.reducedMotion ? 0 : Math.sin(poseOpts.nowSec * 2.3 + state.blinkOffset) * 0.05;
      leftArmPivot.rotation.x = -0.96 + tap;
      rightArmPivot.rotation.x = -0.96 - tap;
      headGroup.rotation.y = scan;
      headGroup.rotation.x = 0.06 + nod;
    } else {
      // Relaxed lounge / campfire sway with gentle foot kick
      const chill = poseOpts.reducedMotion ? 0 : Math.sin(poseOpts.nowSec * 1.6 + state.blinkOffset);
      leftArmPivot.rotation.x = -0.35;
      rightArmPivot.rotation.x = -0.35;
      leftLegPivot.rotation.x = -Math.PI * 0.45 + chill * 0.09;
      rightLegPivot.rotation.x = -Math.PI * 0.45 - chill * 0.09;
      headGroup.rotation.y = chill * 0.16;
      headGroup.rotation.z = chill * 0.05;
    }
    return;
  }

  // 5. Spring-Blended Walk / Sprint (or Wheelchair Push & Spin) + Banking Turns + Living Idle
  if (isWheelchair && parts.wheelchair) {
    const moveBlend = state.moveBlend;
    const breath = poseOpts.reducedMotion ? 0 : Math.sin(poseOpts.nowSec * 2.2 + state.blinkOffset);
    const seatBodyY = 0.42 - 0.25 * heightScale;
    bodyGroup.position.set(0, seatBodyY + poseOpts.jumpY, 0.03);
    bodyGroup.rotation.x = posturePitch * 0.65 + 0.06 * moveBlend;
    leftLegPivot.rotation.x = -Math.PI * 0.44;
    rightLegPivot.rotation.x = -Math.PI * 0.44;
    const pushStroke = poseOpts.reducedMotion ? 0 : Math.sin(poseOpts.walkPhase) * 0.52 * moveBlend;
    leftArmPivot.rotation.x = -0.32 + pushStroke;
    rightArmPivot.rotation.x = -0.32 + pushStroke;
    leftArmPivot.rotation.z = 0.22;
    rightArmPivot.rotation.z = -0.22;
    torso.scale.set(buildWidth, 1 + breath * 0.016, buildDepth);
    headGroup.position.set(0, 1.135 + headDropY + breath * 0.012, headForwardZ);
    if (!poseOpts.reducedMotion && poseOpts.isMoving) {
      const wheelSpin = dt * (poseOpts.isSprinting ? 11.5 : 7.5);
      parts.wheelchair.leftWheel.rotation.x += wheelSpin;
      parts.wheelchair.rightWheel.rotation.x += wheelSpin;
      parts.wheelchair.leftCaster.rotation.x += wheelSpin * 2.6;
      parts.wheelchair.rightCaster.rotation.x += wheelSpin * 2.6;
    }
  } else if (!poseOpts.reducedMotion) {
    const moveBlend = state.moveBlend;
    const smoothTurnLean = state.smoothTurnLean;
    const amp = poseOpts.isSprinting ? 0.84 : 0.62;
    const swing = Math.sin(poseOpts.walkPhase) * amp * moveBlend;
    const stepBounce =
      Math.abs(Math.sin(poseOpts.walkPhase)) * (poseOpts.isSprinting ? 0.088 : 0.064) * moveBlend;
    const breath = Math.sin(poseOpts.nowSec * 2.3 + state.blinkOffset);
    const idleWeight = 1 - moveBlend;

    bodyGroup.position.y = stepBounce + poseOpts.jumpY;
    bodyGroup.rotation.x = posturePitch + (poseOpts.isSprinting ? 0.15 : 0.06) * moveBlend;
    bodyGroup.rotation.z =
      -smoothTurnLean * 0.22 * moveBlend + Math.sin(poseOpts.walkPhase) * 0.045 * moveBlend;

    // Jump stretch & landing squash recovery
    const squash = Math.max(0, Math.min(1, poseOpts.landingSquash ?? 0));
    const airStretch =
      poseOpts.jumpY > 0.03 ? Math.max(-0.08, Math.min(0.14, (poseOpts.jumpVy ?? 0) * 0.024)) : 0;
    const sy = (1 + airStretch - squash * 0.17) * heightScale;
    const sxz = 1 / Math.sqrt(Math.max(0.7, 1 + airStretch - squash * 0.17));
    bodyGroup.scale.set(sxz, sy, sxz);
    headGroup.scale.set(1, 1 / heightScale, 1);

    torso.scale.set(buildWidth, 1 + breath * 0.018 * idleWeight, buildDepth);
    headGroup.position.set(0, 1.135 + headDropY + breath * 0.014 * idleWeight, headForwardZ);
    // Curious periodic idle look-around + smooth head look-at toward nearby NPCs/stations
    const idleLook = Math.sin(poseOpts.nowSec * 0.62 + state.blinkOffset * 2.1);
    const defaultHeadYaw =
      (idleLook > 0.45 ? (idleLook - 0.45) * 0.55 : idleLook < -0.45 ? (idleLook + 0.45) * 0.55 : 0) *
        idleWeight -
      smoothTurnLean * 0.28 * moveBlend;
    const rawTargetLook =
      poseOpts.lookTargetYaw !== undefined && poseOpts.lookTargetYaw !== null
        ? Math.max(-0.62, Math.min(0.62, poseOpts.lookTargetYaw))
        : defaultHeadYaw;
    state.smoothLookYaw += (rawTargetLook - state.smoothLookYaw) * Math.min(1, dt * 8.5);
    headGroup.rotation.y = state.smoothLookYaw;
    headGroup.rotation.z = Math.sin(poseOpts.nowSec * 1.15 + state.blinkOffset) * 0.04 * idleWeight;

    // Counter-pitch legs when Kuba/Yuko so sneakers stay firmly grounded!
    const legGroundComp = -posturePitch * 0.9;
    leftLegPivot.rotation.x = swing + legGroundComp;
    rightLegPivot.rotation.x = -swing + legGroundComp;
    leftArmPivot.rotation.x = -swing * 0.88 + armPosturePitch;
    rightArmPivot.rotation.x = swing * 0.88 + armPosturePitch;
    leftArmPivot.rotation.z = (isKuba ? -0.05 : 0.05) * idleWeight;
    rightArmPivot.rotation.z = (isKuba ? 0.05 : -0.05) * idleWeight;

    // Critically-damped spring follow-through on backpack & lanyard ID card
    const targetPackY = stepBounce * 0.72 - Math.max(-0.08, Math.min(0.08, (poseOpts.jumpVy ?? 0) * 0.014));
    state.packBounceVy += ((targetPackY - state.packBounceY) * 140 - state.packBounceVy * 18) * dt;
    state.packBounceY = Math.max(-0.08, Math.min(0.09, state.packBounceY + state.packBounceVy * dt));
    const targetLanyard = smoothTurnLean * 0.26 * moveBlend + Math.sin(poseOpts.walkPhase) * 0.06 * moveBlend;
    state.lanyardSwingVel += ((targetLanyard - state.lanyardSwing) * 110 - state.lanyardSwingVel * 14) * dt;
    state.lanyardSwing = Math.max(-0.36, Math.min(0.36, state.lanyardSwing + state.lanyardSwingVel * dt));

    if (packGroupRef) {
      packGroupRef.position.y = (isKuba ? 0.625 : 0.59) + state.packBounceY;
      packGroupRef.rotation.x =
        (isKuba ? 0.22 : isSlouch ? 0.09 : 0) - 0.08 * moveBlend - (poseOpts.jumpVy ?? 0) * 0.02;
    }
    if (lanyardCardGroup) {
      lanyardCardGroup.rotation.x = -0.14 * moveBlend - Math.abs(swing) * 0.16;
      lanyardCardGroup.rotation.z = state.lanyardSwing;
    }
    accessoryGroup.rotation.z =
      Math.sin(poseOpts.walkPhase) * 0.05 * moveBlend +
      Math.sin(poseOpts.nowSec * 2.6 + state.blinkOffset) * 0.025;
  } else {
    bodyGroup.position.y = poseOpts.jumpY;
  }

  // 6. Store Carrying Overrides (Jabili/Starsbak Tray & Seven Evelyn Basket/Bag)
  if (
    poseOpts.carryKind === "jabili-tray" ||
    poseOpts.carryKind === "jabili-empty-tray" ||
    poseOpts.carryKind === "starsbak-tray" ||
    poseOpts.carryKind === "starsbak-empty-tray"
  ) {
    leftArmPivot.rotation.x = -Math.PI * 0.5;
    rightArmPivot.rotation.x = -Math.PI * 0.5;
    leftArmPivot.rotation.z = 0;
    rightArmPivot.rotation.z = 0;
  } else if (poseOpts.carryKind === "sev-basket" || poseOpts.carryKind === "sev-bag") {
    rightArmPivot.rotation.x = -0.34;
    rightArmPivot.rotation.z = -0.18;
  }

  // 6b. Live Activity Poses (UNO, Tic-Tac-Toe, Vertical Kiosk, Remote Mini-Games)
  if (!poseOpts.isMoving && poseOpts.activeActivity) {
    applyActivityPose(parts, poseOpts.activeActivity, poseOpts.nowSec, poseOpts.reducedMotion);
  }

  // 6c. Live Non-Destructive Pickleball Male-Avatar Glam + "Kumekembot" Strut
  const glamOn = Boolean(poseOpts.pickleballGlam);
  if (parts.pickleballGlamSkirt) {
    parts.pickleballGlamSkirt.visible = glamOn;
    if (glamOn) parts.pickleballGlamSkirt.scale.set(buildWidth * 1.05, 1, buildDepth * 1.05);
  }
  if (parts.pickleballGlamBow) parts.pickleballGlamBow.visible = glamOn;
  if (glamOn) {
    if (pocketMesh) pocketMesh.visible = false;
    if (lanyardCardGroup) lanyardCardGroup.visible = false;
    if (lanyardStrapMesh) lanyardStrapMesh.visible = false;
  } else {
    if (lanyardCardGroup) lanyardCardGroup.visible = true;
    if (lanyardStrapMesh) lanyardStrapMesh.visible = true;
  }
  if (glamOn && !poseOpts.vehiclePose && !poseOpts.workoutPose && !poseOpts.basketballPose) {
    applyPickleballKembotPose(parts, poseOpts.nowSec, poseOpts.walkPhase, poseOpts.isMoving, poseOpts.reducedMotion);
    setAvatarFaceExpression(parts, "happy");
  }

  // 7. All 8 Expressive Choreographed Emotes & Actions!
  if (!poseOpts.reducedMotion && poseOpts.activeEmote) {
    applyEmotePose(parts, poseOpts.activeEmote, poseOpts.nowSec);
  }
}
