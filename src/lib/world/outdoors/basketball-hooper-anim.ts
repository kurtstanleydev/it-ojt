import type * as THREE from "three";
import type { FullCourtPlayerAction, FullCourtPlayerState } from "@/lib/world/basketball/fullcourt-types";
import { COURT_RIM_DZ, KUROKO_STYLES } from "@/lib/world/basketball/kuroko-styles";
import type { BasketballLivePose, BotPosePhase, KurokoPosePhase } from "@/lib/world/basketball/kuroko-types";

export interface ArticulatedHooperPoseTarget {
  body: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  leftShin: THREE.Group;
  rightLeg: THREE.Group;
  rightShin: THREE.Group;
  stunHalo: THREE.Group;
  sBy: number; sBz: number; sBrx: number; sBry: number; sBrz: number; sHeadX: number;
  sLL: number; sRL: number; sLK: number; sRK: number;
  sLAx: number; sLAz: number; sLE: number;
  sRAx: number; sRAz: number; sRE: number;
}

function poseRig(
  r: ArticulatedHooperPoseTarget, dt: number, snap: boolean,
  by: number, bz: number, brx: number, bry: number, brz: number, headX: number,
  lLeg: number, rLeg: number, lKnee: number, rKnee: number,
  lArmX: number, lArmZ: number, lElbow: number,
  rArmX: number, rArmZ: number, rElbow: number,
) {
  const k = snap ? 1 : Math.min(1, dt * 21);
  r.sBy += (by - r.sBy) * k; r.sBz += (bz - r.sBz) * k;
  r.sBrx += (brx - r.sBrx) * k; r.sBry += (bry - r.sBry) * k; r.sBrz += (brz - r.sBrz) * k;
  r.sHeadX += (headX - r.sHeadX) * k;
  r.sLL += (lLeg - r.sLL) * k; r.sRL += (rLeg - r.sRL) * k;
  r.sLK += (lKnee - r.sLK) * k; r.sRK += (rKnee - r.sRK) * k;
  r.sLAx += (lArmX - r.sLAx) * k; r.sLAz += (lArmZ - r.sLAz) * k; r.sLE += (lElbow - r.sLE) * k;
  r.sRAx += (rArmX - r.sRAx) * k; r.sRAz += (rArmZ - r.sRAz) * k; r.sRE += (rElbow - r.sRE) * k;

  r.body.position.set(0, r.sBy, r.sBz);
  r.body.rotation.set(r.sBrx, r.sBry, r.sBrz);
  r.headGroup.rotation.x = r.sHeadX;
  r.leftLeg.rotation.x = r.sLL;
  r.rightLeg.rotation.x = r.sRL;
  r.leftShin.rotation.x = r.sLK;
  r.rightShin.rotation.x = r.sRK;
  r.leftArm.rotation.set(r.sLAx, 0, r.sLAz);
  r.leftForearm.rotation.x = r.sLE;
  r.rightArm.rotation.set(r.sRAx, 0, r.sRAz);
  r.rightForearm.rotation.x = r.sRE;
}

/**
 * Animates an articulated NBA Hooper with multi-style dunks (Tomahawk, Two-Hand Slam, Windmill 360 + Rim Hang),
 * jump-shot apex wrist-snap, Euro-steps, spins, pump fakes, crossovers, and defensive slides.
 */
export function animateArticulatedHooper(
  r: ArticulatedHooperPoseTarget,
  p: FullCourtPlayerState,
  dt: number,
  nowSec: number,
  reducedMotion: boolean,
  snap: boolean,
): void {
  const spd = Math.min(1.4, Math.hypot(p.vx, p.vz) / 4.8);
  const ap = p.actionProgress;
  const stride = reducedMotion ? 0 : Math.sin(nowSec * (10.2 + spd * 5.6)) * Math.min(1, spd);
  const latVel = p.vx * Math.cos(p.yaw) - p.vz * Math.sin(p.yaw);
  const bank = Math.max(-0.26, Math.min(0.26, -latVel * 0.045));
  r.stunHalo.visible = p.action === "stunned";

  if (p.action === "stunned") {
    const flail = reducedMotion ? 0 : Math.sin(nowSec * 14) * 0.22;
    poseRig(r, dt, snap, -0.24, -0.16, -0.78, flail * 0.5, 0.26, -0.25, -0.65, -0.35, 0.72, 0.55, -0.35 + flail, 0.98, -0.5, -0.35 - flail, -0.98, -0.5);
    r.stunHalo.rotation.y = nowSec * 6.2;
    return;
  }

  if (p.action === "dunk") {
    const style = p.dunkStyle ?? "tomahawk";
    const hang = ap >= 0.56 && ap < 0.76;
    if (hang) {
      // Realistic brief rim-hang: arms locked overhead on rim, legs swinging under momentum
      const swing = reducedMotion ? 0 : Math.sin((ap - 0.56) * 28) * 0.28;
      const twoHand = style === "two-hand";
      poseRig(
        r, dt, snap, p.jumpY, 0.12, -0.12 + swing * 0.35, 0, 0, -0.32,
        0.34 + swing, 0.24 + swing, 0.55, 0.48,
        twoHand ? -Math.PI * 1.04 : -0.45, twoHand ? 0.14 : 0.65, twoHand ? -0.1 : -0.55,
        -Math.PI * 1.04, -0.12, -0.1,
      );
      return;
    }
    if (style === "two-hand") {
      const cock = ap < 0.45 ? Math.min(1, ap / 0.34) : 1;
      const slam = ap >= 0.45 ? Math.min(1, (ap - 0.45) / 0.14) : 0;
      poseRig(
        r, dt, snap, p.jumpY, slam * 0.14, -0.18 * cock + slam * 0.48, 0, 0, slam > 0.3 ? 0.22 : -0.3,
        -0.58 * cock + slam * 0.4, -0.58 * cock + slam * 0.4, 0.88, 0.88,
        -Math.PI * 1.24 * cock + slam * 1.35, 0.18, -0.35 * (1 - slam),
        -Math.PI * 1.24 * cock + slam * 1.35, -0.18, -0.35 * (1 - slam),
      );
      return;
    }
    if (style === "windmill") {
      // Spectacular windmill sweep: arm circles through full arc before hammering down
      const sweep = Math.min(1, ap / 0.54);
      const armRot = -Math.PI * 0.3 + sweep * Math.PI * 2.15;
      const slam = ap >= 0.48 ? Math.min(1, (ap - 0.48) / 0.12) : 0;
      poseRig(
        r, dt, snap, p.jumpY, slam * 0.12, 0.12 + slam * 0.34, Math.sin(sweep * Math.PI) * 0.55, -0.18 * Math.sin(sweep * Math.PI),
        -0.25, -0.68, 0.48, 0.92, 0.44,
        -0.52, 0.82, -0.62, armRot, -0.22, -0.22 * (1 - slam),
      );
      return;
    }
    // 1-Hand Tomahawk Slam
    const cock = ap < 0.48 ? Math.min(1, ap / 0.34) : 1;
    const slam = ap >= 0.48 ? Math.min(1, (ap - 0.48) / 0.12) : 0;
    poseRig(
      r, dt, snap, p.jumpY, slam * 0.12, 0.14 + slam * 0.4, -0.32 * cock + slam * 0.34, -0.12 * cock,
      slam > 0.4 ? 0.24 : -0.28, -0.76, 0.54, 0.96, 0.48,
      -0.52, 0.78, -0.65, -Math.PI * 1.32 * cock + slam * 2.1, -0.18, -0.28 * (1 - slam),
    );
    return;
  }

  if (p.action === "layup") {
    const ext = Math.sin(Math.min(1, ap) * Math.PI);
    poseRig(r, dt, snap, p.jumpY, 0.06, 0.18, -0.28 * ext, 0.14 * ext, -0.28, -0.78, 0.42, 0.95, 0.35, -0.52, 0.58, -0.7, -Math.PI * 1.08, -0.14, -0.14);
  } else if (p.action === "fadeaway") {
    const lift = Math.sin(Math.min(1, ap) * Math.PI);
    poseRig(r, dt, snap, p.jumpY, -lift * 0.32, -0.48 * lift, -0.22 * lift, 0.24 * lift, -0.14, -0.64 * lift, 0.32 * lift, 0.22, 0.48 * lift, -0.82, 0.45, -0.6, -Math.PI * 1.0, -0.16, -0.1);
  } else if (p.action === "shoot") {
    const air = p.jumpY > 0.06;
    const gather = air ? 0 : Math.sin(Math.min(1, ap) * Math.PI);
    const follow = air ? Math.min(1, ap * 1.4) : 0;
    poseRig(
      r, dt, snap, air ? p.jumpY : -0.14 * gather, 0, air ? -0.12 : 0.18 * gather, -0.14, 0, -0.28,
      air ? 0.2 : -0.36 * gather, air ? -0.18 : 0.28 * gather, air ? 0.18 : 0.62 * gather, air ? 0.24 : 0.48 * gather,
      air ? -Math.PI * 0.74 : -1.25, -0.2, air ? -0.24 : -0.95,
      air ? -Math.PI * (0.98 + follow * 0.08) : -1.55, 0.05, air ? -0.08 : -1.18,
    );
  } else if (p.action === "pump-fake") {
    const pf = Math.sin(Math.min(1, ap) * Math.PI);
    poseRig(r, dt, snap, -0.08 + pf * 0.16, 0, 0.14 - pf * 0.24, -0.1, 0, -0.26 * pf, -0.32, 0.26, 0.48, 0.42, -1.05 - pf * 0.95, -0.18, -0.9, -1.15 - pf * 1.05, 0.14, -0.95);
  } else if (p.action === "eurostep") {
    const s = Math.sin(ap * Math.PI);
    const zig = Math.sin(ap * Math.PI * 2);
    poseRig(r, dt, snap, -0.12 * s + Math.abs(zig) * 0.08, 0.08 * s, 0.26 * s, zig * 0.42, -zig * 0.34, -0.14, -0.68 * zig, 0.68 * zig, 0.65, 0.65, -0.95, 0.45 * zig, -0.95, -1.08, -0.45 * zig, -0.92);
  } else if (p.action === "spin") {
    const spinYaw = ap * Math.PI * 2 * p.dribbleHand;
    const dip = Math.sin(ap * Math.PI);
    poseRig(r, dt, snap, -0.14 * dip, 0, 0.22 * dip, spinYaw, -0.18 * p.dribbleHand * dip, -0.08, -0.45 * dip, 0.45 * dip, 0.55, 0.55, -0.82, 0.35, -1.1, -0.82, -0.35, -1.1);
  } else if (p.action === "stepback") {
    const hop = Math.sin(ap * Math.PI);
    poseRig(r, dt, snap, p.jumpY - 0.08 * (1 - hop), -0.16 * hop, -0.22 * hop, -0.18 * p.dribbleHand, 0.14 * hop, -0.16, -0.48 * hop, 0.36 * hop, 0.52, 0.44, -0.92, 0.32, -0.85, -1.12, -0.22, -0.95);
  } else if (p.action === "pass") {
    const t = Math.sin(ap * Math.PI);
    poseRig(r, dt, snap, -0.06 * t, t * 0.14, 0.24 * t, 0, 0, -0.06, -0.28 * t, 0.28 * t, 0.32 * t, 0.28 * t, -1.48 * t - 0.3, 0.28 * t + 0.1, -0.22, -1.48 * t - 0.3, -0.28 * t - 0.1, -0.22);
  } else if (p.action === "crossover") {
    const s = Math.sin(ap * Math.PI);
    poseRig(r, dt, snap, -0.18 * s, 0, 0.34 * s + 0.08, p.dribbleHand * 0.44 * s, -p.dribbleHand * 0.38 * s, -0.12, -0.58 * s, 0.58 * s, 0.62 * s, 0.62 * s, -0.78, -0.56 * s, -0.88, -0.98, 0.56 * s, -0.88);
  } else if (p.action === "block") {
    poseRig(r, dt, snap, p.jumpY, 0, -0.14, 0, 0, -0.28, 0.24, -0.24, 0.32, 0.32, -Math.PI * 1.06, 0.16, -0.1, -Math.PI * 1.06, -0.16, -0.1);
  } else if (p.action === "steal") {
    const rc = Math.sin(ap * Math.PI);
    poseRig(r, dt, snap, -0.12 * rc, rc * 0.16, 0.38 * rc, 0.34 * rc, -0.1 * rc, -0.08, -0.44 * rc, 0.44 * rc, 0.48 * rc, 0.42 * rc, -0.42, 0.62, -0.65, -1.58 * rc - 0.2, -0.28, -0.18);
  } else if (p.action === "celebrate") {
    const hop = reducedMotion ? 0.12 : Math.abs(Math.sin(nowSec * 11)) * 0.3;
    const sway = reducedMotion ? 0 : Math.sin(nowSec * 11) * 0.18;
    poseRig(r, dt, snap, hop, 0, -0.1, sway, -sway * 0.5, -0.18, -0.22, 0.22, 0.28, 0.28, -Math.PI * 0.92 + sway, 0.38, -0.3, -Math.PI * 0.92 - sway, -0.38, -0.3);
  } else if (p.action === "dribble" || p.action === "drive") {
    const beat = reducedMotion ? 0.35 : Math.sin(nowSec * (9.2 + spd * 5.0));
    const dX = -0.62 + beat * 0.32; const dZ = -0.18 * p.dribbleHand; const dE = -0.78 - beat * 0.34;
    const gX = -0.58 - Math.abs(stride) * 0.12; const gZ = 0.52 * p.dribbleHand; const gE = -0.82;
    const lK = spd > 0.08 ? Math.max(0.18, -stride * 0.72 + 0.32) : 0.26;
    const rK = spd > 0.08 ? Math.max(0.18, stride * 0.72 + 0.32) : 0.26;
    poseRig(
      r, dt, snap, -0.07 + Math.abs(stride) * 0.072, 0, p.action === "drive" ? 0.3 : 0.12 + spd * 0.14,
      -p.dribbleHand * 0.12, bank, -0.08,
      spd > 0.08 ? stride * 0.74 : -0.14, spd > 0.08 ? -stride * 0.74 : 0.14, lK, rK,
      p.dribbleHand === 1 ? gX : dX, p.dribbleHand === 1 ? gZ : dZ, p.dribbleHand === 1 ? gE : dE,
      p.dribbleHand === 1 ? dX : gX, p.dribbleHand === 1 ? dZ : gZ, p.dribbleHand === 1 ? dE : gE,
    );
  } else if (p.action === "defend") {
    const sh = reducedMotion ? 0 : Math.sin(nowSec * 13.5) * Math.min(1, spd * 0.95 + 0.15);
    const handWave = reducedMotion ? 0 : Math.sin(nowSec * 7.5) * 0.22;
    poseRig(r, dt, snap, -0.15 + Math.abs(sh) * 0.03, 0, 0.24, 0, sh * 0.12, -0.06, sh * 0.52 - 0.18, -sh * 0.52 - 0.18, 0.52, 0.52, -0.88 + handWave, 0.92, -0.55, -0.68 - handWave, -0.92, -0.55);
  } else {
    const lK = spd > 0.08 ? Math.max(0.16, -stride * 0.68 + 0.26) : 0.2;
    const rK = spd > 0.08 ? Math.max(0.16, stride * 0.68 + 0.26) : 0.2;
    const idleBreath = reducedMotion ? 0 : Math.sin(nowSec * 3.2) * 0.015;
    poseRig(
      r, dt, snap, (spd > 0.08 ? Math.abs(stride) * 0.065 : -0.05 + idleBreath), 0,
      spd > 0.08 ? spd * 0.19 : 0.1, 0, bank * 0.85, -0.05,
      spd > 0.08 ? stride * 0.72 : -0.14, spd > 0.08 ? -stride * 0.72 : 0.14, lK, rK,
      spd > 0.08 ? -stride * 0.56 : -0.42, spd > 0.08 ? 0.14 : 0.24, -0.68,
      spd > 0.08 ? stride * 0.56 : -0.42, spd > 0.08 ? -0.14 : -0.24, -0.68,
    );
  }
}

function mapKurokoPhase(phase: KurokoPosePhase, isSprinting: boolean): FullCourtPlayerAction {
  if (phase === "dunk") return "dunk";
  if (phase === "fadeaway") return "fadeaway";
  if (phase === "release" || phase === "charge") return "shoot";
  if (phase === "pump-fake") return "pump-fake";
  if (phase === "crossover") return "crossover";
  if (phase === "block") return "block";
  if (phase === "steal") return "steal";
  if (phase === "defend") return "defend";
  if (phase === "celebrate") return "celebrate";
  return isSprinting ? "drive" : "dribble";
}

function mapBotPhase(phase: BotPosePhase): FullCourtPlayerAction {
  if (phase === "stunned") return "stunned";
  if (phase === "dunk") return "dunk";
  if (phase === "release" || phase === "charge") return "shoot";
  if (phase === "crossover") return "crossover";
  if (phase === "block") return "block";
  if (phase === "steal") return "steal";
  if (phase === "celebrate") return "celebrate";
  return phase === "dribble" ? "dribble" : "defend";
}

/** Converts a live 1v1 Kuroko pose into two zero-GC articulated Hooper states (You + Rival #7). */
export function syncKurokoPairInto(
  pose: BasketballLivePose,
  out: [FullCourtPlayerState, FullCourtPlayerState],
): void {
  const spec = KUROKO_STYLES[pose.styleId];
  const p = out[0];
  const b = out[1];

  const pAction = mapKurokoPhase(pose.phase, pose.isSprinting);
  const pAp = pose.phase === "dunk" || pose.phase === "release" || pose.phase === "fadeaway"
    ? pose.releaseProgress
    : pose.phase === "crossover"
      ? pose.crossoverProgress
      : pose.phase === "charge"
        ? pose.chargeRatio
        : pose.actionProgress;

  let pDx = pose.playerDx;
  let pDz = pose.playerDz;
  let pJumpY = 0;
  if (pose.phase === "dunk") {
    const rush = Math.sin(Math.min(1, pAp) * Math.PI);
    pDx += (0 - pDx) * rush * 0.92;
    pDz += (COURT_RIM_DZ + 0.48 - pDz) * rush * 0.92;
    pJumpY = pAp < 0.56 ? Math.sin((pAp / 0.56) * Math.PI * 0.5) * 1.72
      : pAp < 0.74 ? 1.72 - (pAp - 0.56) * 0.35
        : Math.max(0, 1.66 * (1 - (pAp - 0.74) / 0.26));
  } else if (pose.phase === "fadeaway") {
    pJumpY = Math.sin(Math.min(1, pAp) * Math.PI) * 0.88;
  } else if (pose.phase === "release") {
    pJumpY = Math.sin(Math.min(1, pAp) * Math.PI) * 0.74;
  } else if (pose.phase === "block") {
    pJumpY = Math.sin(Math.min(1, pAp) * Math.PI) * 1.15;
  }

  p.name = spec.shortName;
  p.jersey = pose.styleId === "kuroko" ? 11 : pose.styleId === "kagami" ? 10 : pose.styleId === "midorima" ? 6 : pose.styleId === "aomine" ? 5 : 4;
  p.dx = pDx; p.dz = pDz; p.vx = pose.playerVx; p.vz = pose.playerVz;
  p.yaw = pose.phase === "dunk" || pose.phase === "charge" || pose.phase === "release"
    ? Math.atan2(-pDx, COURT_RIM_DZ - pDz)
    : pose.facingYaw;
  p.jumpY = pJumpY;
  p.action = pAction;
  p.actionProgress = pAp;
  p.dunkStyle = pose.dunkStyle;
  p.dribbleHand = pose.dribbleHand;
  p.streak = pose.inZone ? 3 : 0;

  const bAction = mapBotPhase(pose.botPhase);
  const bAp = pose.botActionProgress;
  let bJumpY = 0;
  if (pose.botPhase === "dunk") bJumpY = Math.sin(Math.min(1, bAp) * Math.PI) * 1.6;
  else if (pose.botPhase === "block") bJumpY = Math.sin(Math.min(1, bAp) * Math.PI) * 1.1;
  else if (pose.botPhase === "release") bJumpY = Math.sin(Math.min(1, bAp) * Math.PI) * 0.7;

  b.dx = pose.botDx; b.dz = pose.botDz; b.vx = pose.botVx; b.vz = pose.botVz;
  b.yaw = pose.botYaw; b.jumpY = bJumpY; b.action = bAction; b.actionProgress = bAp;
  b.dunkStyle = "tomahawk";
  b.dribbleHand = pose.botDribbleHand;
  b.streak = pose.botInZone ? 3 : 0;
}
