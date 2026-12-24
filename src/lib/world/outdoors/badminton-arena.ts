import type * as THREE from "three";
import type { RacquetLiveFrame, RacquetShotKind } from "@/lib/world/games/racquet-types";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import {
  BWF_PAD_L,
  BWF_PAD_W,
  buildBwfArenaStadium,
  buildBwfRegulationNet,
  createBwfCourtTexture,
} from "@/lib/world/outdoors/badminton-arena-props";
import { createDistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { buildArticulatedRivalRig, type ArticulatedRivalRig } from "@/lib/world/outdoors/racquet-rival-rig";
import { createRacquetSpiritVfx } from "@/lib/world/outdoors/racquet-spirit-vfx";
import { buildTournamentShuttlecock } from "@/lib/world/outdoors/sports-court-props";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

const TRAIL_LEN = 12;

export interface BuiltBadmintonArena {
  root: THREE.Group;
  syncFrame: (frame: RacquetLiveFrame | null, quality: WorldGraphicsQuality) => void;
  animate: (nowSec: number, dt: number, reducedMotion: boolean, quality: WorldGraphicsQuality) => void;
  setQuality: (quality: WorldGraphicsQuality) => void;
  dispose: () => void;
}

interface AthleteAnimState {
  rig: ArticulatedRivalRig;
  stride: number;
  moveBlend: number;
  bankRoll: number;
  landSquash: number;
  prevJumpY: number;
}

function tintRigJersey(rig: ArticulatedRivalRig, hex: string): void {
  rig.group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.MeshLambertMaterial | undefined;
    if (mat && mat.color) {
      const c = mat.color.getHexString();
      if (c === "e11d48" || c === "f43f5e") mat.color.set(hex);
    }
  });
}

function animateBadmintonAthlete(
  st: AthleteAnimState,
  x: number,
  z: number,
  vx: number,
  vz: number,
  jumpY: number,
  swing: number,
  swingKind: RacquetShotKind,
  sideHand: -1 | 1,
  facingNorth: boolean,
  dt: number,
  nowSec: number,
  reducedMotion: boolean,
  diveSlideT = 0,
): void {
  const { rig } = st;
  rig.group.visible = true;
  rig.group.position.set(x, 0.04 + jumpY, z);

  const spd = Math.hypot(vx, vz);
  const normSpd = Math.min(1, spd / 7.5);
  st.moveBlend += (normSpd - st.moveBlend) * Math.min(1, dt * 14);
  if (!reducedMotion) st.stride += dt * (4.5 + normSpd * 10.5);

  const swingCurve = swing > 0 ? Math.sin(Math.min(1, Math.max(0, 1 - swing)) * Math.PI) : 0;
  const dirSign = facingNorth ? -1 : 1;
  const baseYaw = facingNorth ? Math.PI : 0;
  const bankTarget = Math.max(-0.24, Math.min(0.24, -vx * 0.032 * dirSign));
  st.bankRoll += (bankTarget - st.bankRoll) * Math.min(1, dt * 12);

  if (st.prevJumpY > 0.14 && jumpY <= 0.02) st.landSquash = 1;
  st.prevJumpY = jumpY;
  if (st.landSquash > 0) st.landSquash = Math.max(0, st.landSquash - dt * 5.8);
  const sq = reducedMotion ? 0 : st.landSquash * 0.12;
  rig.bodyRoot.scale.set(1 + sq, 1 - sq * 1.15, 1 + sq);

  const diveNorm = diveSlideT > 0 ? Math.sin(Math.min(1, diveSlideT / 0.32) * Math.PI) : 0;
  rig.group.rotation.y = baseYaw + sideHand * swingCurve * 0.42;
  rig.bodyRoot.rotation.set(
    normSpd * 0.16 + diveNorm * 0.72 + (swingKind === "smash" && jumpY > 0.15 ? -0.25 + swingCurve * 0.55 : 0),
    0,
    st.bankRoll,
  );

  // Articulated legs (split-step + athletic stride + jump-smash scissor kick)
  const strideSin = reducedMotion ? 0 : Math.sin(st.stride) * st.moveBlend;
  if (jumpY > 0.12) {
    rig.legL.rotation.x = -0.45 + swingCurve * 0.65;
    rig.legR.rotation.x = 0.52 - swingCurve * 0.65;
  } else {
    rig.legL.rotation.x = strideSin * 0.65;
    rig.legR.rotation.x = -strideSin * 0.65;
  }

  // Non-racket balance arm & overhead/forehand/backhand racket swing!
  const breath = reducedMotion ? 0 : Math.sin(nowSec * 3.4) * 0.04;
  rig.leftArmPivot.rotation.set(-0.35 - swingCurve * 0.45, 0, -0.35 - normSpd * 0.25);

  if (swing > 0.02) {
    if (swingKind === "smash" || swingKind === "lob") {
      rig.racketPivot.rotation.set(-2.35 + swingCurve * 2.85, sideHand * 0.25, -sideHand * 0.22);
    } else if (swingKind === "drop") {
      rig.racketPivot.rotation.set(-1.35 + swingCurve * 1.3, sideHand * 0.35, -sideHand * 0.18);
    } else {
      rig.racketPivot.rotation.set(-0.95 + swingCurve * 1.65, sideHand * (0.45 - swingCurve * 0.9), -sideHand * 0.25);
    }
  } else {
    rig.racketPivot.rotation.set(-0.55 + breath, 0.18, -0.15);
  }
}

/**
 * Dedicated full-scale Indoor Pro BWF Badminton Arena mounted at world origin (0, 0, 0),
 * mirroring Karting GP & Pro Basketball Arena:
 * - 9.2m × 17.6m regulation BWF emerald mat (14.4m × 22.8m apron)
 * - 1.55m tensioned net, umpire chair, LED sponsor boards, live scoreboard & instanced crowd
 * - 4 pooled Articulated Badminton Athletes (1v1 & 2v2 Doubles) with stringed rackets & feathered shuttlecock
 */
export function buildFullScaleBadmintonArena(
  three: typeof THREE,
  quality: WorldGraphicsQuality,
  anisotropy: number,
): BuiltBadmintonArena {
  const root = new three.Group();
  const mats = createDistrictMaterials(three, anisotropy);

  // 1. Regulation BWF Court Pad
  const courtTex = createBwfCourtTexture(three, anisotropy);
  const concreteMat = new three.MeshLambertMaterial({ color: "#0F172A" });
  const floorMat = new three.MeshStandardMaterial({
    map: courtTex,
    roughness: quality === "high" ? 0.42 : 0.62,
    metalness: 0.04,
  });
  const courtPad = new three.Mesh(new three.BoxGeometry(BWF_PAD_W, 0.04, BWF_PAD_L), [
    concreteMat, concreteMat, floorMat, concreteMat, concreteMat, concreteMat,
  ]);
  courtPad.position.set(0, 0.02, 0);
  courtPad.receiveShadow = true;
  root.add(courtPad);

  // 2. Regulation 1.55m Net & Indoor Stadium Bowl
  const net = buildBwfRegulationNet(three, anisotropy);
  root.add(net);
  const stadium = buildBwfArenaStadium(three, root, quality, anisotropy);

  // 3. Feathered Tournament Shuttlecock + Shadow + Landing Reticle + Trail
  const shuttle = buildTournamentShuttlecock(three, anisotropy);
  const ballShadow = new three.Mesh(
    new three.CircleGeometry(0.24, 14),
    new three.MeshBasicMaterial({ color: "#020617", transparent: true, opacity: 0.44, depthWrite: false }),
  );
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.y = 0.046;

  const landingOuter = new three.Mesh(
    new three.RingGeometry(0.4, 0.5, 24),
    new three.MeshBasicMaterial({ color: "#FACC15", side: three.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false }),
  );
  landingOuter.rotation.x = -Math.PI / 2;
  landingOuter.position.y = 0.048;

  const landingInner = new three.Mesh(
    new three.RingGeometry(0.12, 0.22, 20),
    new three.MeshBasicMaterial({ color: "#34D399", side: three.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false }),
  );
  landingInner.rotation.x = -Math.PI / 2;
  landingInner.position.y = 0.05;

  const trailMat = new three.MeshBasicMaterial({ color: "#F8FAFC", transparent: true, opacity: 0.55, depthWrite: false });
  const trailInst = new three.InstancedMesh(new three.SphereGeometry(0.058, 7, 6), trailMat, TRAIL_LEN);
  trailInst.frustumCulled = false;
  const trailPts = Array.from({ length: TRAIL_LEN }, () => ({ x: 0, y: -10, z: 0 }));

  root.add(shuttle, ballShadow, landingOuter, landingInner, trailInst);
  const spiritVfx = createRacquetSpiritVfx(three, root);

  // 4. Four Pooled Articulated Badminton Athletes (You + Ally in Sky-Blue; Rivals in Crimson)
  const makeAthlete = (hex: string): AthleteAnimState => {
    const rig = buildArticulatedRivalRig(three, mats);
    tintRigJersey(rig, hex);
    rig.group.visible = false;
    root.add(rig.group);
    return { rig, stride: 0, moveBlend: 0, bankRoll: 0, landSquash: 0, prevJumpY: 0 };
  };
  const selfAthlete = makeAthlete("#0284C7");
  const allyAthlete = makeAthlete("#0EA5E9");
  const rival1Athlete = makeAthlete("#E11D48");
  const rival2Athlete = makeAthlete("#BE123C");

  const upVec = new three.Vector3(0, 1, 0);
  const velDir = new three.Vector3();
  const targetQuat = new three.Quaternion();
  const dummy = new three.Object3D();

  let activeFrame: RacquetLiveFrame | null = null;
  let trailHead = 0;
  let cheerEnergy = 0;
  let lastImpactSeq = 0;
  let lastScoreSum = 0;

  function syncFrame(frame: RacquetLiveFrame | null, _q: WorldGraphicsQuality) {
    activeFrame = frame;
    if (!frame || !frame.active) {
      spiritVfx.reset();
      return;
    }
    stadium.updateScoreboard(frame.playerScore, frame.opponentScore, frame.rallyCount, frame.shuttleKph ?? 0);
    if (frame.impactSeq !== lastImpactSeq) {
      lastImpactSeq = frame.impactSeq;
      if (frame.playerSwingKind === "smash" || frame.opponentSwingKind === "smash") cheerEnergy = Math.min(1, cheerEnergy + 0.7);
    }
    const scoreSum = frame.playerScore + frame.opponentScore;
    if (scoreSum !== lastScoreSum) {
      lastScoreSum = scoreSum;
      cheerEnergy = 1;
    }
  }

  function animate(nowSec: number, dt: number, reducedMotion: boolean, q: WorldGraphicsQuality) {
    const f = activeFrame;
    if (!f || !f.active) return;

    const potato = isPotatoQuality(q);
    cheerEnergy = Math.max(0, cheerEnergy - dt * 0.45);
    stadium.updateCrowd(nowSec, cheerEnergy, q, reducedMotion);

    // Align arena root to frame's courtCenter so both live matches (0,0) and synthetic preview fixtures frame 1:1!
    const cx = f.courtCenterX;
    const cz = f.courtCenterZ;
    if (root.position.x !== cx || root.position.z !== cz) root.position.set(cx, 0, cz);

    const bx = f.ballX - cx; const bz = f.ballZ - cz;
    const tx = f.targetX - cx; const tz = f.targetZ - cz;
    const px = f.playerX - cx; const pz = f.playerZ - cz;
    const ox = f.opponentX - cx; const oz = f.opponentZ - cz;

    // Shuttlecock aerodynamic orientation (cork leads velocity vector!)
    shuttle.position.set(bx, Math.max(0.08, f.ballY), bz);
    const bSpd = Math.hypot(f.ballVx, f.ballVy, f.ballVz);
    if (bSpd > 0.6) {
      velDir.set(f.ballVx / bSpd, f.ballVy / bSpd, f.ballVz / bSpd);
      targetQuat.setFromUnitVectors(upVec, velDir);
      shuttle.quaternion.slerp(targetQuat, Math.min(1, dt * 18));
    }
    ballShadow.position.set(bx, 0.046, bz);
    const shadowScale = Math.max(0.42, 1.15 - f.ballY * 0.14);
    ballShadow.scale.setScalar(shadowScale);

    // Landing reticle
    const showReticle = f.phase === "rally";
    landingOuter.visible = showReticle;
    landingInner.visible = showReticle;
    if (showReticle) {
      landingOuter.position.set(tx, 0.048, tz);
      landingInner.position.set(tx, 0.05, tz);
      const shrink = Math.max(0.35, Math.min(1.4, f.timeToLand * 1.1));
      landingOuter.scale.setScalar(shrink);
    }

    // Shuttle trail (disabled on Potato)
    trailInst.visible = !potato && f.phase === "rally";
    if (trailInst.visible) {
      trailPts[trailHead]!.x = bx; trailPts[trailHead]!.y = f.ballY; trailPts[trailHead]!.z = bz;
      trailHead = (trailHead + 1) % TRAIL_LEN;
      for (let i = 0; i < TRAIL_LEN; i += 1) {
        const pt = trailPts[(trailHead + i) % TRAIL_LEN]!;
        const tNorm = i / TRAIL_LEN;
        dummy.position.set(pt.x, pt.y, pt.z);
        dummy.scale.setScalar(Math.max(0.05, tNorm * (f.tension > 50 ? 1.1 : 0.78)));
        dummy.updateMatrix();
        trailInst.setMatrixAt(i, dummy.matrix);
      }
      trailInst.instanceMatrix.needsUpdate = true;
    }

    // Animate 2 (Singles) or 4 (2v2 Doubles) Articulated Badminton Athletes
    animateBadmintonAthlete(
      selfAthlete, px, pz, f.playerVx, f.playerVz, f.playerJumpY,
      f.playerSwing, f.playerSwingKind, f.playerSideHand, true, dt, nowSec, reducedMotion, f.diveSlideT,
    );
    animateBadmintonAthlete(
      rival1Athlete, ox, oz, f.opponentVx, f.opponentVz, f.opponentJumpY,
      f.opponentSwing, f.opponentSwingKind, f.opponentSideHand, false, dt, nowSec, reducedMotion,
    );
    if (f.format === "2v2") {
      animateBadmintonAthlete(
        allyAthlete, (f.allyX ?? cx - 2.0) - cx, (f.allyZ ?? cz + 4.2) - cz, f.allyVx ?? 0, f.allyVz ?? 0, f.allyJumpY ?? 0,
        f.allySwing ?? 0, f.allySwingKind ?? "drive", f.allySideHand ?? 1, true, dt, nowSec, reducedMotion,
      );
      animateBadmintonAthlete(
        rival2Athlete, (f.rival2X ?? cx + 2.0) - cx, (f.rival2Z ?? cz - 4.2) - cz, f.rival2Vx ?? 0, f.rival2Vz ?? 0, f.rival2JumpY ?? 0,
        f.rival2Swing ?? 0, f.rival2SwingKind ?? "drive", f.rival2SideHand ?? 1, false, dt, nowSec, reducedMotion,
      );
    } else {
      allyAthlete.rig.group.visible = false;
      rival2Athlete.rig.group.visible = false;
    }

    if (f.skillsEnabled) {
      spiritVfx.sync(f, dt, nowSec, q, px, pz, f.playerJumpY, ox, oz);
    } else {
      spiritVfx.reset();
    }
  }

  return {
    root,
    syncFrame,
    animate,
    setQuality(q: WorldGraphicsQuality) {
      floorMat.roughness = q === "high" ? 0.42 : 0.62;
      stadium.setQuality(q);
    },
    dispose() {
      stadium.dispose();
      courtTex.dispose();
      disposeObject3DTree(three, root);
    },
  };
}
