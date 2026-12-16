import type * as THREE from "three";
import { evaluateRacquetSwingCurve } from "@/lib/world/avatar/avatar-pose-racquet";
import type { RacquetLiveFrame } from "@/lib/world/games/racquet-types";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import type { DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import {
  buildArticulatedRivalRig,
  buildTaperedSlashGeometry,
  createPickleballTexture,
} from "@/lib/world/outdoors/sports-court-props";
import type { WorldGraphicsQuality } from "@/lib/world/types";

const TRAIL_LEN = 10;
const SPARK_COUNT = 12;

interface SparkSlot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
}

export interface RacquetMatchVisuals {
  root: THREE.Group;
  syncFrame: (frame: RacquetLiveFrame | null, quality: WorldGraphicsQuality) => void;
}

export function createRacquetMatchVisuals(
  three: typeof THREE,
  parent: THREE.Object3D,
  mats: DistrictMaterials,
  wallGlowMat: THREE.MeshStandardMaterial,
  anisotropy: number,
): RacquetMatchVisuals {
  const root = new three.Group();
  root.visible = false;

  // Shuttlecock & Pickleball with smooth aerodynamic orientation + squash-and-stretch
  const shuttleGroup = new three.Group();
  const cork = new three.Mesh(new three.SphereGeometry(0.074, 10, 8), new three.MeshLambertMaterial({ color: "#FEF3C7" }));
  const skirt = new three.Mesh(
    new three.CylinderGeometry(0.168, 0.056, 0.22, 10, 1, true),
    new three.MeshLambertMaterial({ color: "#FFFFFF", side: three.DoubleSide }),
  );
  skirt.position.y = 0.12;
  const band = new three.Mesh(new three.CylinderGeometry(0.066, 0.062, 0.032, 10), new three.MeshLambertMaterial({ color: "#EF4444" }));
  band.position.y = 0.028;
  shuttleGroup.add(cork, skirt, band);

  const pickleMesh = new three.Mesh(
    new three.SphereGeometry(0.108, 12, 10),
    new three.MeshLambertMaterial({ map: createPickleballTexture(three, anisotropy) }),
  );
  const ballShadow = new three.Mesh(
    new three.CircleGeometry(0.24, 14),
    new three.MeshBasicMaterial({ color: "#0F172A", transparent: true, opacity: 0.42, depthWrite: false }),
  );
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.y = 0.048;

  // Dual-Ring Diegetic Landing & Shrinking Sweet-Spot Timing Reticle
  const landingOuterMat = new three.MeshBasicMaterial({
    color: "#FACC15", side: three.DoubleSide, transparent: true, opacity: 0.84, depthWrite: false,
  });
  const landingOuter = new three.Mesh(new three.RingGeometry(0.42, 0.52, 24), landingOuterMat);
  landingOuter.rotation.x = -Math.PI / 2;
  const landingInnerMat = new three.MeshBasicMaterial({
    color: "#34D399", side: three.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false,
  });
  const landingInner = new three.Mesh(new three.RingGeometry(0.12, 0.22, 22), landingInnerMat);
  landingInner.rotation.x = -Math.PI / 2;

  // Expanding 3D Impact Shockwave Ring (SMASH / PERFECT / WALL BOUNCE)
  const impactRingMat = new three.MeshBasicMaterial({
    color: "#38BDF8", side: three.DoubleSide, transparent: true, opacity: 0, depthWrite: false,
  });
  const impactRing = new three.Mesh(new three.RingGeometry(0.18, 0.34, 20), impactRingMat);
  impactRing.visible = false;

  // Sleek Tapered Additive Crescent Swing-Slash Ribbon (1 draw while swinging, 0 when idle, off on Potato!)
  const slashMat = new three.MeshBasicMaterial({
    color: "#38BDF8",
    vertexColors: true,
    side: three.DoubleSide,
    transparent: true,
    opacity: 0,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const slashArc = new three.Mesh(buildTaperedSlashGeometry(three), slashMat);
  slashArc.visible = false;

  // Pooled 10-node Ball Trajectory Trail (1 InstancedMesh, off on Potato!)
  const trailMat = new three.MeshBasicMaterial({
    color: "#F8FAFC", transparent: true, opacity: 0.62, depthWrite: false,
  });
  const trailInst = new three.InstancedMesh(new three.SphereGeometry(0.068, 7, 6), trailMat, TRAIL_LEN);
  trailInst.frustumCulled = false;
  const trailPts = Array.from({ length: TRAIL_LEN }, () => ({ x: 0, y: -10, z: 0 }));

  // Pooled 12-particle Directional Impact Spark / Feather Burst (1 InstancedMesh, off on Potato!)
  const sparkMat = new three.MeshBasicMaterial({ color: "#FDE047", transparent: true, opacity: 0.9, depthWrite: false });
  const sparkInst = new three.InstancedMesh(new three.OctahedronGeometry(0.055, 0), sparkMat, SPARK_COUNT);
  sparkInst.frustumCulled = false;
  sparkInst.visible = false;
  const sparks: SparkSlot[] = Array.from({ length: SPARK_COUNT }, () => ({
    x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, age: 1, maxAge: 0.3,
  }));

  // Player & Rival Ground Status / Smash Telegraph Rings
  const playerRingMat = new three.MeshBasicMaterial({
    color: "#38BDF8", side: three.DoubleSide, transparent: true, opacity: 0.78, depthWrite: false,
  });
  const playerRing = new three.Mesh(new three.RingGeometry(0.42, 0.54, 24), playerRingMat);
  playerRing.rotation.x = -Math.PI / 2;

  const rivalTelegraphMat = new three.MeshBasicMaterial({
    color: "#F43F5E", side: three.DoubleSide, transparent: true, opacity: 0, depthWrite: false,
  });
  const rivalTelegraph = new three.Mesh(new three.RingGeometry(0.5, 0.66, 22), rivalTelegraphMat);
  rivalTelegraph.rotation.x = -Math.PI / 2;
  rivalTelegraph.visible = false;

  const rivalRig = buildArticulatedRivalRig(three, mats);
  root.add(
    shuttleGroup, pickleMesh, ballShadow, landingOuter, landingInner,
    impactRing, slashArc, trailInst, sparkInst, playerRing, rivalTelegraph, rivalRig.group,
  );
  parent.add(root);

  const upVec = new three.Vector3(0, 1, 0);
  const velDir = new three.Vector3();
  const targetQuat = new three.Quaternion();
  const dummy = new three.Object3D();

  let lastMs = 0;
  let trailHead = 0;
  let lastImpactSeq = 0;
  let lastWallSeq = 0;
  let lastBounceSeq = 0;
  let impactT = 0;
  let wallFlashT = 0;
  let ballSquash = 0;
  let slashT = 0;
  let slashSide: -1 | 1 = 1;
  let slashKind: "drive" | "drop" | "lob" | "smash" = "drive";
  let slashFacingSign: -1 | 1 = -1;
  let prevSelfSwing = 0;
  let prevRivalSwing = 0;

  // Smooth rival animation state (never snaps to 0!)
  let rivalStride = 0;
  let rivalMoveBlend = 0;
  let rivalBankRoll = 0;
  let rivalLandingSquash = 0;
  let prevRivalJumpY = 0;

  function spawnSparkBurst(x: number, y: number, z: number, colorHex: number, count: number, speed: number): void {
    sparkMat.color.setHex(colorHex);
    const n = Math.min(SPARK_COUNT, count);
    for (let i = 0; i < n; i += 1) {
      const s = sparks[i]!;
      const ang = (Math.PI * 2 * i) / n + (i % 2) * 0.28;
      const elev = 0.25 + ((i * 37) % 10) * 0.08;
      s.x = x; s.y = y; s.z = z;
      s.vx = Math.cos(ang) * speed * (0.7 + (i % 3) * 0.22);
      s.vy = speed * elev;
      s.vz = Math.sin(ang) * speed * (0.7 + ((i + 1) % 3) * 0.22);
      s.age = 0;
      s.maxAge = 0.24 + (i % 3) * 0.06;
    }
    sparkInst.visible = true;
  }

  return {
    root,
    syncFrame(frame: RacquetLiveFrame | null, quality: WorldGraphicsQuality) {
      if (!frame || !frame.active) {
        if (root.visible) root.visible = false;
        lastMs = 0;
        return;
      }
      const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
      const dt = lastMs > 0 ? Math.max(0.004, Math.min(0.05, (nowMs - lastMs) / 1000)) : 0.016;
      lastMs = nowMs;
      const nowSec = nowMs * 0.001;
      const potato = isPotatoQuality(quality);
      const low = isLowQuality(quality);

      if (!root.visible) {
        root.visible = true;
        for (let i = 0; i < TRAIL_LEN; i += 1) {
          trailPts[i]!.x = frame.ballX; trailPts[i]!.y = frame.ballY; trailPts[i]!.z = frame.ballZ;
        }
        lastImpactSeq = frame.impactSeq;
        lastWallSeq = frame.wallBounceSeq;
        lastBounceSeq = frame.bounceSeq;
        rivalMoveBlend = 0; rivalBankRoll = 0; rivalLandingSquash = 0; prevRivalJumpY = 0;
      }

      const isBadminton = frame.sport === "badminton";
      const isGuest = frame.perspective === "opponent";
      shuttleGroup.visible = isBadminton;
      pickleMesh.visible = !isBadminton;
      rivalRig.eq.badm.visible = isBadminton;
      rivalRig.eq.pick.visible = !isBadminton;

      // 1. Shuttlecock / Pickleball flight aerodynamics + impact & bounce squash-and-stretch
      ballSquash = Math.max(0, ballSquash - dt * 7.5);
      const speedSq = frame.ballVx * frame.ballVx + frame.ballVy * frame.ballVy + frame.ballVz * frame.ballVz;
      const speed = Math.sqrt(speedSq);
      const stretch = Math.min(0.28, speed * 0.012);

      if (isBadminton) {
        shuttleGroup.position.set(frame.ballX, frame.ballY, frame.ballZ);
        if (speedSq > 0.08) {
          velDir.set(-frame.ballVx, -frame.ballVy, -frame.ballVz).normalize();
          targetQuat.setFromUnitVectors(upVec, velDir);
          shuttleGroup.quaternion.slerp(targetQuat, Math.min(1, dt * 24));
        }
        const sy = 1 + stretch - ballSquash * 0.28;
        const sxz = 1 / Math.sqrt(Math.max(0.7, sy));
        shuttleGroup.scale.set(sxz, sy, sxz);
      } else {
        pickleMesh.position.set(frame.ballX, frame.ballY, frame.ballZ);
        const spinMult = frame.spinKind === "topspin" ? 0.14 : frame.spinKind === "slice" ? -0.1 : 0.06;
        pickleMesh.rotation.x += frame.ballVz * spinMult;
        pickleMesh.rotation.z -= frame.ballVx * spinMult;
        const sy = 1 - ballSquash * 0.34;
        const sxz = 1 + ballSquash * 0.22 + stretch * 0.35;
        pickleMesh.scale.set(sxz, sy, sxz);
      }
      ballShadow.position.set(frame.ballX, 0.048, frame.ballZ);
      ballShadow.scale.setScalar(Math.max(0.38, 1.18 - frame.ballY * 0.14));

      // 2. Pooled Tension / Spin Trajectory Trail
      const showTrail = !potato && frame.ballY > 0.16 && speedSq > 1.2;
      trailInst.visible = showTrail;
      if (showTrail) {
        const trailHex = isBadminton
          ? (frame.tension >= 80 ? 0xf43f5e : frame.tension >= 55 ? 0xf59e0b : frame.tension >= 30 ? 0x38bdf8 : 0xf8fafc)
          : (frame.popUpReady ? 0xfacc15 : frame.spinKind === "topspin" ? 0x38bdf8 : frame.spinKind === "slice" ? 0x34d399 : 0xf8fafc);
        trailMat.color.setHex(trailHex);
        trailHead = (trailHead + 1) % TRAIL_LEN;
        const hp = trailPts[trailHead]!;
        hp.x = frame.ballX; hp.y = frame.ballY; hp.z = frame.ballZ;
        const maxNodes = low ? 5 : TRAIL_LEN;
        for (let i = 0; i < TRAIL_LEN; i += 1) {
          const p = trailPts[(trailHead - i + TRAIL_LEN) % TRAIL_LEN]!;
          const sc = i < maxNodes ? Math.max(0.01, 1 - i / maxNodes) * (isBadminton ? 0.92 : 1.05) : 0.001;
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(sc);
          dummy.updateMatrix();
          trailInst.setMatrixAt(i, dummy.matrix);
        }
        trailInst.instanceMatrix.needsUpdate = true;
      }

      // 3. Impact, Glass Wall Ricochet & Pickleball Court Bounce Bursts
      if (frame.wallBounceSeq !== lastWallSeq) {
        lastWallSeq = frame.wallBounceSeq;
        wallFlashT = 1; ballSquash = 1;
        if (!potato) {
          impactT = 1;
          impactRing.position.set(frame.ballX, Math.max(0.6, frame.ballY), frame.ballZ);
          impactRing.rotation.set(0, Math.PI / 2, 0);
          impactRingMat.color.setHex(0x38bdf8);
          impactRing.visible = true;
          spawnSparkBurst(frame.ballX, Math.max(0.5, frame.ballY), frame.ballZ, 0x38bdf8, low ? 6 : 10, 4.6);
        }
      }
      if (wallFlashT > 0) {
        wallFlashT = Math.max(0, wallFlashT - dt * 3.8);
        wallGlowMat.emissiveIntensity = 0.42 + wallFlashT * 2.5;
      } else {
        wallGlowMat.emissiveIntensity = isBadminton ? 0.42 + (frame.tension / 100) * 0.9 : 0.42;
      }

      if (frame.bounceSeq !== lastBounceSeq) {
        lastBounceSeq = frame.bounceSeq;
        ballSquash = 0.95;
        if (!potato) {
          spawnSparkBurst(frame.ballX, 0.14, frame.ballZ, 0xd9f99d, low ? 4 : 7, 2.4);
        }
      }

      if (frame.impactSeq !== lastImpactSeq) {
        lastImpactSeq = frame.impactSeq;
        ballSquash = 1;
        if (!potato) {
          const hitHex = frame.awakenTimer > 0 ? 0xfacc15 : frame.timingGrade === "perfect" ? 0x34d399 : 0xf43f5e;
          impactT = 1;
          impactRing.position.set(frame.ballX, Math.max(0.6, frame.ballY), frame.ballZ);
          impactRing.rotation.set(0, 0, 0);
          impactRingMat.color.setHex(hitHex);
          impactRing.visible = true;
          spawnSparkBurst(frame.ballX, Math.max(0.6, frame.ballY), frame.ballZ, hitHex, low ? 6 : SPARK_COUNT, 5.2);
        }
      }
      if (impactT > 0) {
        impactT = Math.max(0, impactT - dt * 4.8);
        impactRing.scale.setScalar(1 + (1 - impactT) * 3.8);
        impactRingMat.opacity = impactT * 0.88;
        if (impactT <= 0) impactRing.visible = false;
      }

      // Step pooled impact sparks (zero-GC)
      if (sparkInst.visible) {
        let alive = 0;
        for (let i = 0; i < SPARK_COUNT; i += 1) {
          const s = sparks[i]!;
          if (s.age < s.maxAge) {
            s.age += dt;
            s.vy -= 11 * dt;
            s.x += s.vx * dt; s.y = Math.max(0.06, s.y + s.vy * dt); s.z += s.vz * dt;
            const k = Math.max(0.001, 1 - s.age / s.maxAge);
            dummy.position.set(s.x, s.y, s.z);
            dummy.rotation.set(s.age * 8, s.age * 11, 0);
            dummy.scale.setScalar(k * 1.15);
            alive += 1;
          } else {
            dummy.position.set(0, -10, 0);
            dummy.scale.setScalar(0.001);
          }
          dummy.updateMatrix();
          sparkInst.setMatrixAt(i, dummy.matrix);
        }
        sparkInst.instanceMatrix.needsUpdate = true;
        if (alive === 0) sparkInst.visible = false;
      }

      const selfX = isGuest ? frame.opponentX : frame.playerX;
      const selfZ = isGuest ? frame.opponentZ : frame.playerZ;
      const selfSwing = isGuest ? frame.opponentSwing : frame.playerSwing;
      const selfJump = isGuest ? frame.opponentJumpY : frame.playerJumpY;
      const selfKind = isGuest ? frame.opponentSwingKind : frame.playerSwingKind;
      const selfSide = isGuest ? frame.opponentSideHand : frame.playerSideHand;
      const rivalX = isGuest ? frame.playerX : frame.opponentX;
      const rivalZ = isGuest ? frame.playerZ : frame.opponentZ;
      const rivalVx = isGuest ? frame.playerVx : frame.opponentVx;
      const rivalVz = isGuest ? frame.playerVz : frame.opponentVz;
      const rivalSwing = isGuest ? frame.playerSwing : frame.opponentSwing;
      const rivalJump = isGuest ? frame.playerJumpY : frame.opponentJumpY;
      const rivalKind = isGuest ? frame.playerSwingKind : frame.opponentSwingKind;
      const rivalSide = isGuest ? frame.playerSideHand : frame.opponentSideHand;

      // 4. Tapered Additive Swing-Slash Ribbon aligned 1:1 with anatomical right-hand racket path!
      if (!potato) {
        if (selfSwing > prevSelfSwing + 0.35) {
          slashT = 1; slashSide = selfSide; slashKind = selfKind;
          slashFacingSign = isGuest ? 1 : -1;
          const hex = selfKind === "smash" ? (frame.awakenTimer > 0 ? 0xfef08a : 0xfb7185) : selfKind === "drop" ? 0x6ee7b7 : 0x7dd3fc;
          slashMat.color.setHex(hex);
          const rightShift = -slashFacingSign * (selfKind === "smash" ? 0.28 : selfSide * 0.2);
          slashArc.position.set(
            selfX + rightShift,
            selfKind === "smash" ? 1.52 + selfJump : 1.06 + selfJump,
            selfZ + slashFacingSign * (selfKind === "smash" ? 0.44 : 0.62),
          );
          slashArc.visible = true;
        } else if (rivalSwing > prevRivalSwing + 0.35) {
          slashT = 0.85; slashSide = rivalSide; slashKind = rivalKind;
          slashFacingSign = isGuest ? -1 : 1;
          slashMat.color.setHex(rivalKind === "smash" ? 0xfb7185 : 0xfda4af);
          slashArc.position.set(
            rivalX,
            rivalKind === "smash" ? 1.48 + rivalJump : 1.04 + rivalJump,
            rivalZ + slashFacingSign * 0.56,
          );
          slashArc.visible = true;
        }
        if (slashT > 0) {
          slashT = Math.max(0, slashT - dt * 5.8);
          const p = 1 - slashT;
          if (slashKind === "smash") {
            // Angled overhead-to-downward scythe arc over the racket shoulder (readable from behind-player cam!)
            slashArc.rotation.set(0.14, slashFacingSign < 0 ? Math.PI * 0.34 : -Math.PI * 0.34, 0.35 - p * 1.85);
            slashArc.scale.set(1.02 + p * 0.32, 1.02 + p * 0.32, 1);
          } else {
            // Horizontal-tilted forehand (right->left) or backhand (left->right) whip arc cleanly in front!
            const sweepDir = slashSide * (slashFacingSign < 0 ? 1 : -1);
            slashArc.rotation.set(Math.PI * 0.48 + sweepDir * 0.16, 0, Math.PI * 0.5 + sweepDir * (-0.55 + p * 1.55));
            const sc = (slashKind === "drop" ? 0.72 : 0.86) + p * 0.28;
            slashArc.scale.set(sc * sweepDir, sc, 1);
          }
          slashMat.opacity = Math.min(0.62, slashT * 0.74);
          if (slashT <= 0) slashArc.visible = false;
        }
      } else {
        slashArc.visible = false;
      }
      prevSelfSwing = selfSwing;
      prevRivalSwing = rivalSwing;

      // 5. Dual-Ring Diegetic Shrinking Timing Reticle + Player Aura Ring
      const showReticle = frame.phase === "rally";
      landingOuter.visible = showReticle;
      landingInner.visible = showReticle;
      if (showReticle) {
        const retHex = frame.popUpReady ? 0xfacc15 : frame.inSweetSpot ? 0x34d399 : 0xf59e0b;
        landingOuter.position.set(frame.targetX, 0.055, frame.targetZ);
        landingInner.position.set(frame.targetX, 0.058, frame.targetZ);
        landingOuterMat.color.setHex(retHex);
        landingInnerMat.color.setHex(frame.inSweetSpot ? 0x34d399 : retHex);
        const normT = Math.max(0, Math.min(1, frame.timeToLand / 0.95));
        const innerScale = 0.42 + normT * 1.45;
        landingInner.scale.setScalar(innerScale);
        landingInnerMat.opacity = 0.85 - normT * 0.42;
        const outerPulse = frame.inSweetSpot || frame.popUpReady ? 1.08 + Math.sin(nowSec * 14) * 0.1 : 1;
        landingOuter.scale.setScalar(outerPulse);
      }

      playerRing.position.set(selfX, 0.055, selfZ);
      const auraHex = frame.awakenTimer > 0 ? 0xfacc15
        : frame.playerCharge > 0.12 ? 0xf59e0b
          : frame.spiritArmed ? (frame.spirit === "frost" ? 0x818cf8 : frame.spirit === "slam" ? 0xf59e0b : 0x38bdf8)
            : frame.playerDashT > 0 ? 0x22d3ee
              : frame.inSweetSpot ? 0x34d399 : 0x38bdf8;
      playerRingMat.color.setHex(auraHex);
      const ringScale = frame.awakenTimer > 0 ? 1.28 : frame.playerCharge > 0.12 ? 1 + frame.playerCharge * 0.34 : frame.playerDashT > 0 ? 1.18 : 1;
      playerRing.scale.setScalar(ringScale);

      // 6. Smooth Articulated Rival Rig Animation + Smash Wind-Up Telegraph
      if (prevRivalJumpY > 0.04 && rivalJump <= 0.01) rivalLandingSquash = 1;
      prevRivalJumpY = rivalJump;
      rivalLandingSquash = Math.max(0, rivalLandingSquash - dt * 6.5);

      const rSpeed = Math.hypot(rivalVx, rivalVz);
      const rSpeedNorm = Math.min(1, rSpeed / 7.5);
      rivalMoveBlend += (rSpeedNorm - rivalMoveBlend) * (1 - Math.exp(-14 * dt));
      if (rSpeed > 0.25) rivalStride += dt * (8.5 + rSpeedNorm * 7.5);
      const strideSin = Math.sin(rivalStride) * rivalMoveBlend;
      const rFacingSign = isGuest ? -1 : 1;
      const rLocalRight = -rivalVx * rFacingSign;
      const desiredRBank = Math.max(-0.28, Math.min(0.28, -rLocalRight * 0.032));
      rivalBankRoll += (desiredRBank - rivalBankRoll) * (1 - Math.exp(-11 * dt));

      const rAirStretch = rivalJump > 0.05 ? Math.min(0.14, rivalJump * 0.16) : 0;
      const rSy = 1 + rAirStretch - rivalLandingSquash * 0.18;
      const rSxz = 1 / Math.sqrt(Math.max(0.75, rSy));
      const rReadyBounce = Math.abs(Math.sin(nowSec * 5.6 + 1.1)) * 0.025 * (1 - rivalMoveBlend * 0.7);
      rivalRig.group.position.set(rivalX, rivalJump + rReadyBounce + Math.abs(strideSin) * 0.05, rivalZ);
      rivalRig.group.rotation.y = (isGuest ? Math.PI : 0) + Math.max(-0.22, Math.min(0.22, rLocalRight * 0.028));
      rivalRig.group.scale.set(rSxz, rSy, rSxz);

      const rIdle = 1 - rivalMoveBlend;
      rivalRig.legL.rotation.x = rivalJump > 0.08 ? -0.48 : strideSin * 0.72 - 0.12 * rIdle;
      rivalRig.legR.rotation.x = rivalJump > 0.08 ? 0.42 : -strideSin * 0.72 + 0.12 * rIdle;

      const wind = frame.opponentWindup;
      rivalTelegraph.visible = !potato && wind > 0.22;
      if (rivalTelegraph.visible) {
        rivalTelegraph.position.set(rivalX, 0.058, rivalZ);
        rivalTelegraphMat.opacity = Math.min(0.85, wind * 0.78);
        rivalTelegraph.scale.setScalar(1.0 + Math.sin(nowSec * 18) * 0.1);
      }

      if (rivalSwing > 0.005) {
        const { phase, whip } = evaluateRacquetSwingCurve(rivalSwing);
        rivalRig.bodyRoot.rotation.set(
          rivalKind === "smash" ? -0.18 + phase * 0.44 : 0.1 + whip * 0.12,
          rivalSide * (-0.38 + phase * 0.86),
          rivalBankRoll,
        );
        rivalRig.leftArmPivot.rotation.set(-0.6 - phase * 0.45, 0, 0.42);
        rivalRig.racketPivot.rotation.set(
          rivalKind === "smash" ? -2.05 + (phase + 0.78) * 1.68 : -0.45 - phase * 1.18,
          rivalSide * phase * 0.45,
          rivalSide * (0.12 + phase * 0.48),
        );
      } else {
        rivalRig.bodyRoot.rotation.set(0.08 + wind * -0.14, -wind * 0.34, rivalBankRoll);
        rivalRig.leftArmPivot.rotation.set(-strideSin * 0.45 - 0.25 - wind * 0.5, 0, 0.24);
        rivalRig.racketPivot.rotation.set(-0.22 - wind * 1.45, 0, 0.1 - wind * 0.3);
      }
    },
  };
}
