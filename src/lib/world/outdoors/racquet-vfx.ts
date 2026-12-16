import type * as THREE from "three";
import { evaluateRacquetSwingCurve } from "@/lib/world/avatar/avatar-pose-racquet";
import type { RacquetLiveFrame, RacquetShotKind } from "@/lib/world/games/racquet-types";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import type { DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { createRacquetSpiritVfx } from "@/lib/world/outdoors/racquet-spirit-vfx";
import {
  buildArticulatedRivalRig,
  buildTaperedSlashGeometry,
  buildTournamentShuttlecock,
  createBubbleGuardTexture,
  createPickleballTexture,
} from "@/lib/world/outdoors/sports-court-props";
import type { WorldGraphicsQuality } from "@/lib/world/types";

const TRAIL_LEN = 10;
const SPARK_COUNT = 12;

interface SparkSlot {
  x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; maxAge: number;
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

  // Sculpted multi-ribbed tournament Shuttlecock (2 draws) & Pickleball with smooth aerodynamic orientation
  const shuttleGroup = buildTournamentShuttlecock(three, anisotropy);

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

  const ringMat = (color: string, opacity: number) =>
    new three.MeshBasicMaterial({ color, side: three.DoubleSide, transparent: true, opacity, depthWrite: false });

  // Dual-Ring Diegetic Landing & Shrinking Sweet-Spot Timing Reticle
  const landingOuterMat = ringMat("#FACC15", 0.82);
  const landingOuter = new three.Mesh(new three.RingGeometry(0.42, 0.52, 24), landingOuterMat);
  landingOuter.rotation.x = -Math.PI / 2;
  const landingInnerMat = ringMat("#34D399", 0.72);
  const landingInner = new three.Mesh(new three.RingGeometry(0.12, 0.22, 22), landingInnerMat);
  landingInner.rotation.x = -Math.PI / 2;

  // Expanding 3D Impact Shockwave Ring (SMASH / PERFECT / WALL BOUNCE)
  const impactRingMat = ringMat("#38BDF8", 0);
  const impactRing = new three.Mesh(new three.RingGeometry(0.18, 0.34, 20), impactRingMat);
  impactRing.visible = false;

  // Dual-Layer Anime Swing-Smear Slash Ribbon (wide tapered crescent + crisp bright inner core, 0 draws idle, off Potato!)
  const slashGroup = new three.Group();
  slashGroup.visible = false;
  const makeSlashMat = (color: string) =>
    new three.MeshBasicMaterial({
      color, vertexColors: true, side: three.DoubleSide, transparent: true,
      opacity: 0, blending: three.AdditiveBlending, depthWrite: false,
    });
  const slashOuterMat = makeSlashMat("#38BDF8");
  const slashOuter = new three.Mesh(
    buildTaperedSlashGeometry(three, { radius: 1.1, maxWidth: 0.48, arcStart: -1.46, arcSpan: 2.4, innerFade: 0.22, peakBrightness: 0.78 }),
    slashOuterMat,
  );
  const slashCoreMat = makeSlashMat("#E0F2FE");
  const slashCore = new three.Mesh(
    buildTaperedSlashGeometry(three, { radius: 1.04, maxWidth: 0.15, arcStart: -1.32, arcSpan: 2.12, innerFade: 0.78, peakBrightness: 0.82 }),
    slashCoreMat,
  );
  slashCore.position.z = 0.015;
  slashGroup.add(slashOuter, slashCore);

  // Pooled 10-node Ball Trajectory Trail (1 InstancedMesh, off on Potato!)
  const trailMat = new three.MeshBasicMaterial({ color: "#F8FAFC", transparent: true, opacity: 0.62, depthWrite: false });
  const trailInst = new three.InstancedMesh(new three.SphereGeometry(0.068, 7, 6), trailMat, TRAIL_LEN);
  trailInst.frustumCulled = false;
  const trailPts = Array.from({ length: TRAIL_LEN }, () => ({ x: 0, y: -10, z: 0 }));

  // Pooled 12-particle Directional Impact Spark Burst (1 InstancedMesh, off on Potato!)
  const sparkMat = new three.MeshBasicMaterial({ color: "#FDE047", transparent: true, opacity: 0.88, depthWrite: false });
  const sparkInst = new three.InstancedMesh(new three.OctahedronGeometry(0.055, 0), sparkMat, SPARK_COUNT);
  sparkInst.frustumCulled = false;
  sparkInst.visible = false;
  const sparks: SparkSlot[] = Array.from({ length: SPARK_COUNT }, () => ({
    x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, age: 1, maxAge: 0.3,
  }));

  // Player & Rival Ground Status / Smash Telegraph Rings
  const playerRingMat = ringMat("#38BDF8", 0.78);
  const playerRing = new three.Mesh(new three.RingGeometry(0.42, 0.54, 24), playerRingMat);
  playerRing.rotation.x = -Math.PI / 2;

  const rivalTelegraphMat = ringMat("#F43F5E", 0);
  const rivalTelegraph = new three.Mesh(new three.RingGeometry(0.5, 0.66, 22), rivalTelegraphMat);
  rivalTelegraph.rotation.x = -Math.PI / 2;
  rivalTelegraph.visible = false;

  // Racket Rivals Bubble Guard (`B`) translucent cyan-gold dome (1 draw when active, 0 idle, gated off Potato!)
  const bubbleMat = new three.MeshBasicMaterial({
    map: createBubbleGuardTexture(three, anisotropy),
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    side: three.DoubleSide,
  });
  const bubbleDome = new three.Mesh(
    new three.SphereGeometry(1.12, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.66),
    bubbleMat,
  );
  bubbleDome.visible = false;

  const rivalRig = buildArticulatedRivalRig(three, mats);
  root.add(
    shuttleGroup, pickleMesh, ballShadow, landingOuter, landingInner,
    impactRing, slashGroup, trailInst, sparkInst, playerRing, rivalTelegraph, bubbleDome, rivalRig.group,
  );
  const spiritVfx = createRacquetSpiritVfx(three, root);
  parent.add(root);

  const upVec = new three.Vector3(0, 1, 0);
  const velDir = new three.Vector3();
  const targetQuat = new three.Quaternion();
  const dummy = new three.Object3D();

  let lastMs = 0, trailHead = 0, lastImpactSeq = 0, lastWallSeq = 0, lastBounceSeq = 0;
  let impactT = 0, wallFlashT = 0, ballSquash = 0, slashT = 0, slashBoost = 1;
  let slashSide: -1 | 1 = 1, slashKind: RacquetShotKind = "drive", slashFacingSign: -1 | 1 = -1;
  let prevSelfSwing = 0, prevRivalSwing = 0;
  let rivalStride = 0, rivalMoveBlend = 0, rivalBankRoll = 0, rivalLandingSquash = 0, prevRivalJumpY = 0;

  function spawnSparkBurst(x: number, y: number, z: number, colorHex: number, count: number, speed: number): void {
    sparkMat.color.setHex(colorHex);
    const n = Math.min(SPARK_COUNT, count);
    for (let i = 0; i < n; i += 1) {
      const s = sparks[i]!;
      const ang = (Math.PI * 2 * i) / n + (i % 2) * 0.28;
      s.x = x; s.y = y; s.z = z;
      s.vx = Math.cos(ang) * speed * (0.7 + (i % 3) * 0.22);
      s.vy = speed * (0.25 + ((i * 37) % 10) * 0.08);
      s.vz = Math.sin(ang) * speed * (0.7 + ((i + 1) % 3) * 0.22);
      s.age = 0; s.maxAge = 0.24 + (i % 3) * 0.06;
    }
    sparkInst.visible = true;
  }

  return {
    root,
    syncFrame(frame: RacquetLiveFrame | null, quality: WorldGraphicsQuality) {
      if (!frame || !frame.active) {
        if (root.visible) { root.visible = false; spiritVfx.reset(); }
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
        lastImpactSeq = frame.impactSeq; lastWallSeq = frame.wallBounceSeq; lastBounceSeq = frame.bounceSeq;
        rivalMoveBlend = rivalBankRoll = rivalLandingSquash = prevRivalJumpY = 0;
      }

      const isBadminton = frame.sport === "badminton";
      const isGuest = frame.perspective === "opponent";
      shuttleGroup.visible = rivalRig.eq.badm.visible = isBadminton;
      pickleMesh.visible = rivalRig.eq.pick.visible = !isBadminton;

      // 1. Shuttlecock / Pickleball flight aerodynamics + squash-and-stretch
      ballSquash = Math.max(0, ballSquash - dt * 7.5);
      const speedSq = frame.ballVx * frame.ballVx + frame.ballVy * frame.ballVy + frame.ballVz * frame.ballVz;
      const stretch = Math.min(0.28, Math.sqrt(speedSq) * 0.012);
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
        pickleMesh.scale.set(1 + ballSquash * 0.22 + stretch * 0.35, 1 - ballSquash * 0.34, 1 + ballSquash * 0.22 + stretch * 0.35);
      }
      ballShadow.position.set(frame.ballX, 0.048, frame.ballZ);
      ballShadow.scale.setScalar(Math.max(0.38, 1.18 - frame.ballY * 0.14));

      // 2. Pooled Tension / Awakening / Self-Set / Spin Trajectory Trail
      trailInst.visible = !potato && frame.ballY > 0.16 && speedSq > 1.2;
      if (trailInst.visible) {
        const trailHex = isBadminton
          ? (frame.awakenTimer > 0 || frame.isSelfSet ? 0xfacc15
            : frame.tension >= 80 ? 0xf43f5e : frame.tension >= 55 ? 0xf59e0b : frame.tension >= 30 ? 0x38bdf8 : 0xf8fafc)
          : (frame.popUpReady ? 0xfacc15 : frame.spinKind === "topspin" ? 0x38bdf8 : frame.spinKind === "slice" ? 0x34d399 : 0xf8fafc);
        trailMat.color.setHex(trailHex);
        trailHead = (trailHead + 1) % TRAIL_LEN;
        const hp = trailPts[trailHead]!;
        hp.x = frame.ballX; hp.y = frame.ballY; hp.z = frame.ballZ;
        const maxNodes = low ? 5 : TRAIL_LEN;
        for (let i = 0; i < TRAIL_LEN; i += 1) {
          const p = trailPts[(trailHead - i + TRAIL_LEN) % TRAIL_LEN]!;
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(i < maxNodes ? Math.max(0.01, 1 - i / maxNodes) * (isBadminton ? 0.94 : 1.05) : 0.001);
          dummy.updateMatrix();
          trailInst.setMatrixAt(i, dummy.matrix);
        }
        trailInst.instanceMatrix.needsUpdate = true;
      }

      // 3. Impact, Wall Ricochet & Court Bounce Bursts
      if (frame.wallBounceSeq !== lastWallSeq) {
        lastWallSeq = frame.wallBounceSeq; wallFlashT = 1; ballSquash = 1;
        if (!potato) {
          impactT = 1;
          impactRing.position.set(frame.ballX, Math.max(0.6, frame.ballY), frame.ballZ);
          impactRing.rotation.set(0, Math.PI / 2, 0);
          impactRingMat.color.setHex(0x38bdf8);
          impactRing.visible = true;
          spawnSparkBurst(frame.ballX, Math.max(0.5, frame.ballY), frame.ballZ, 0x38bdf8, low ? 6 : 10, 4.6);
        }
      }
      wallFlashT = Math.max(0, wallFlashT - dt * 3.8);
      wallGlowMat.emissiveIntensity = wallFlashT > 0 ? 0.42 + wallFlashT * 2.2 : isBadminton ? 0.42 + (frame.tension / 100) * 0.85 : 0.42;

      if (frame.bounceSeq !== lastBounceSeq) {
        lastBounceSeq = frame.bounceSeq; ballSquash = 0.95;
        if (!potato) spawnSparkBurst(frame.ballX, 0.14, frame.ballZ, 0xd9f99d, low ? 4 : 7, 2.4);
      }
      if (frame.impactSeq !== lastImpactSeq) {
        lastImpactSeq = frame.impactSeq; ballSquash = 1;
        if (!potato) {
          const hitHex = frame.awakenTimer > 0 ? 0xfacc15 : frame.timingGrade === "perfect" ? 0x34d399 : 0xf43f5e;
          impactT = 1;
          impactRing.position.set(frame.ballX, Math.max(0.6, frame.ballY), frame.ballZ);
          impactRing.rotation.set(0, 0, 0);
          impactRingMat.color.setHex(hitHex);
          impactRing.visible = true;
          spawnSparkBurst(frame.ballX, Math.max(0.6, frame.ballY), frame.ballZ, hitHex, low ? 6 : SPARK_COUNT, 5.4);
        }
      }
      if (impactT > 0) {
        impactT = Math.max(0, impactT - dt * 4.8);
        impactRing.scale.setScalar(1 + (1 - impactT) * 3.8);
        impactRingMat.opacity = impactT * 0.84;
        if (impactT <= 0) impactRing.visible = false;
      }
      if (sparkInst.visible) {
        let alive = 0;
        for (let i = 0; i < SPARK_COUNT; i += 1) {
          const s = sparks[i]!;
          if (s.age < s.maxAge) {
            s.age += dt; s.vy -= 11 * dt;
            s.x += s.vx * dt; s.y = Math.max(0.06, s.y + s.vy * dt); s.z += s.vz * dt;
            dummy.position.set(s.x, s.y, s.z);
            dummy.rotation.set(s.age * 8, s.age * 11, 0);
            dummy.scale.setScalar(Math.max(0.001, 1 - s.age / s.maxAge) * 1.15);
            alive += 1;
          } else { dummy.position.set(0, -10, 0); dummy.scale.setScalar(0.001); }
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

      // 4. Dual-Layer Anime Swing-Smear Slash Ribbon (Overhead Spike / Self-Set Scoop / Whip!)
      if (!potato) {
        if (selfSwing > prevSelfSwing + 0.35) {
          slashT = 1; slashSide = selfSide; slashKind = selfKind; slashFacingSign = isGuest ? 1 : -1;
          slashBoost = (selfKind === "smash" && (selfJump > 0.18 || frame.awakenTimer > 0)) ? 1.32 : selfKind === "smash" ? 1.16 : 1;
          slashOuterMat.color.setHex(
            frame.awakenTimer > 0 ? 0xf59e0b : selfKind === "smash" ? 0xf43f5e : selfKind === "set" ? 0xfacc15 : selfKind === "drop" ? 0x34d399 : 0x38bdf8,
          );
          slashCoreMat.color.setHex(frame.awakenTimer > 0 || selfKind === "set" ? 0xfef3c7 : 0xe0f2fe);
          const rightShift = -slashFacingSign * (selfKind === "smash" ? 0.26 : selfKind === "set" ? 0.16 : selfSide * 0.2);
          slashGroup.position.set(
            selfX + rightShift,
            selfKind === "smash" ? 1.56 + selfJump : selfKind === "set" ? 0.94 + selfJump : 1.06 + selfJump,
            selfZ + slashFacingSign * (selfKind === "smash" ? 0.44 : 0.62),
          );
          slashGroup.visible = true;
        } else if (rivalSwing > prevRivalSwing + 0.35) {
          slashT = 0.85; slashSide = rivalSide; slashKind = rivalKind; slashFacingSign = isGuest ? -1 : 1;
          slashBoost = rivalKind === "smash" ? 1.12 : 0.95;
          slashOuterMat.color.setHex(rivalKind === "smash" ? 0xf43f5e : rivalKind === "set" ? 0xfbbf24 : 0xfb7185);
          slashCoreMat.color.setHex(0xffe4e6);
          slashGroup.position.set(rivalX, rivalKind === "smash" ? 1.5 + rivalJump : 1.04 + rivalJump, rivalZ + slashFacingSign * 0.56);
          slashGroup.visible = true;
        }
        if (slashT > 0) {
          slashT = Math.max(0, slashT - dt * 5.6);
          const p = 1 - slashT;
          if (slashKind === "smash") {
            slashGroup.rotation.set(0.12, slashFacingSign < 0 ? Math.PI * 0.38 : -Math.PI * 0.38, 0.52 - p * 2.05);
            const sc = (1.12 + p * 0.38) * slashBoost;
            slashGroup.scale.set(sc, sc, 1);
          } else if (slashKind === "set" || slashKind === "lob") {
            slashGroup.rotation.set(-0.22, slashFacingSign < 0 ? Math.PI * 0.32 : -Math.PI * 0.32, -1.35 + p * 1.95);
            const sc = (slashKind === "set" ? 0.96 : 0.88) + p * 0.28;
            slashGroup.scale.set(sc, sc, 1);
          } else {
            const sweepDir = slashSide * (slashFacingSign < 0 ? 1 : -1);
            slashGroup.rotation.set(Math.PI * 0.48 + sweepDir * 0.16, 0, Math.PI * 0.5 + sweepDir * (-0.58 + p * 1.62));
            const sc = (slashKind === "drop" ? 0.74 : 0.94) + p * 0.3;
            slashGroup.scale.set(sc * sweepDir, sc, 1);
          }
          slashOuterMat.opacity = Math.min(0.56, slashT * 0.68);
          slashCoreMat.opacity = Math.min(0.7, slashT * 0.85);
          if (slashT <= 0) slashGroup.visible = false;
        }
      } else {
        slashGroup.visible = false;
      }
      prevSelfSwing = selfSwing;
      prevRivalSwing = rivalSwing;

      // 5. Diegetic Landing Reticle + Player Aura + Spirit/Afterimage/Aim/Spike-Ring VFX
      landingOuter.visible = landingInner.visible = frame.phase === "rally" && !frame.isSelfSet;
      if (landingOuter.visible) {
        const retHex = frame.popUpReady ? 0xfacc15 : frame.inSweetSpot ? 0x34d399 : 0xf59e0b;
        landingOuter.position.set(frame.targetX, 0.055, frame.targetZ);
        landingInner.position.set(frame.targetX, 0.058, frame.targetZ);
        landingOuterMat.color.setHex(retHex);
        landingInnerMat.color.setHex(frame.inSweetSpot ? 0x34d399 : retHex);
        const normT = Math.max(0, Math.min(1, frame.timeToLand / 0.95));
        landingInner.scale.setScalar(0.42 + normT * 1.45);
        landingInnerMat.opacity = 0.84 - normT * 0.42;
        landingOuter.scale.setScalar(frame.inSweetSpot || frame.popUpReady ? 1.08 + Math.sin(nowSec * 14) * 0.1 : 1);
      }

      playerRing.position.set(selfX, 0.055, selfZ);
      const bubbleOn = isBadminton && !isGuest && frame.playerBubbleTimer > 0;
      playerRingMat.color.setHex(
        bubbleOn ? 0x22d3ee : frame.awakenTimer > 0 ? 0xfacc15 : frame.playerCharge > 0.12 ? 0xf59e0b
          : frame.spiritArmed ? (frame.spirit === "frost" ? 0x818cf8 : frame.spirit === "slam" ? 0xf59e0b : 0x2dd4bf)
            : (frame.playerDashT > 0 || frame.diveSlideT > 0) ? 0x22d3ee : frame.inSweetSpot ? 0x34d399 : 0x38bdf8,
      );
      playerRing.scale.setScalar(
        bubbleOn ? 1.52 + Math.sin(nowSec * 16) * 0.06
          : frame.awakenTimer > 0 ? 1.28 : frame.playerCharge > 0.12 ? 1 + frame.playerCharge * 0.36 : frame.playerDashT > 0 ? 1.2 : 1,
      );
      bubbleDome.visible = !potato && bubbleOn;
      if (bubbleDome.visible) {
        const bNorm = Math.min(1, frame.playerBubbleTimer / 0.85);
        const popIn = Math.min(1, (1 - bNorm) * 7.5 + 0.35);
        const pulse = popIn * (0.98 + Math.sin(nowSec * 16) * 0.035);
        bubbleDome.position.set(selfX, selfJump + 0.64, selfZ);
        bubbleDome.rotation.y = nowSec * 2.1;
        bubbleDome.scale.set(pulse, pulse * 1.12, pulse);
        bubbleMat.opacity = Math.min(0.66, Math.min(1, frame.playerBubbleTimer / 0.22) * 0.64);
      }
      spiritVfx.sync(frame, dt, nowSec, quality, selfX, selfZ, selfJump, rivalX, rivalZ);

      // 6. Upgraded Rival Articulation (Jump-Spike Arch, Underhand Scoop & Squash-and-Stretch!)
      if (prevRivalJumpY > 0.04 && rivalJump <= 0.01) rivalLandingSquash = 1;
      const rivalRising = rivalJump > prevRivalJumpY + 0.01;
      prevRivalJumpY = rivalJump;
      rivalLandingSquash = Math.max(0, rivalLandingSquash - dt * 6.5);

      const rSpeed = Math.hypot(rivalVx, rivalVz);
      const rSpeedNorm = Math.min(1, rSpeed / 7.5);
      rivalMoveBlend += (rSpeedNorm - rivalMoveBlend) * (1 - Math.exp(-14 * dt));
      if (rSpeed > 0.25) rivalStride += dt * (8.5 + rSpeedNorm * 7.5) * (frame.opponentSlowTimer > 0 ? 0.65 : 1);
      const strideSin = Math.sin(rivalStride) * rivalMoveBlend;
      const rLocalRight = -rivalVx * (isGuest ? -1 : 1);
      rivalBankRoll += (Math.max(-0.28, Math.min(0.28, -rLocalRight * 0.034)) - rivalBankRoll) * (1 - Math.exp(-11 * dt));

      const rSy = 1 + (rivalJump > 0.05 ? Math.min(0.18, rivalJump * (rivalRising ? 0.22 : 0.15)) : 0) - rivalLandingSquash * 0.2 - (rivalSwing > 0.55 && rivalKind === "smash" ? 0.08 : 0);
      const rSxz = 1 / Math.sqrt(Math.max(0.72, rSy));
      const rReadyBounce = Math.abs(Math.sin(nowSec * 5.6 + 1.1)) * 0.025 * (1 - rivalMoveBlend * 0.7);
      rivalRig.group.position.set(rivalX, rivalJump + rReadyBounce + Math.abs(strideSin) * 0.05, rivalZ);
      rivalRig.group.rotation.y = (isGuest ? Math.PI : 0) + Math.max(-0.24, Math.min(0.24, rLocalRight * 0.03));
      rivalRig.group.scale.set(rSxz, rSy, rSxz);

      const rIdle = 1 - rivalMoveBlend;
      rivalRig.legL.rotation.x = rivalJump > 0.08 ? -0.56 : strideSin * 0.72 - 0.12 * rIdle;
      rivalRig.legR.rotation.x = rivalJump > 0.08 ? 0.48 : -strideSin * 0.72 + 0.12 * rIdle;

      const wind = frame.opponentWindup;
      rivalTelegraph.visible = !potato && wind > 0.22;
      if (rivalTelegraph.visible) {
        rivalTelegraph.position.set(rivalX, 0.058, rivalZ);
        rivalTelegraphMat.opacity = Math.min(0.84, wind * 0.78);
        rivalTelegraph.scale.setScalar(1.0 + Math.sin(nowSec * 18) * 0.1);
      }

      if (rivalSwing > 0.005) {
        const { phase, whip } = evaluateRacquetSwingCurve(rivalSwing);
        if (rivalKind === "smash") {
          const sp = 1 - rivalSwing;
          const arch = sp < 0.22 ? -0.34 * (sp / 0.22) : -0.34 + Math.min(1, (sp - 0.22) / 0.28) * 0.72;
          rivalRig.bodyRoot.rotation.set(arch, rivalSide * (-0.46 + phase * 1.02), rivalBankRoll);
          rivalRig.leftArmPivot.rotation.set(sp < 0.22 ? -1.65 : -0.55 + phase * 0.65, 0, 0.46);
          rivalRig.racketPivot.rotation.set(sp < 0.22 ? -2.35 : -2.25 + (phase + 0.78) * 1.92, rivalSide * phase * 0.48, rivalSide * (0.14 + phase * 0.52));
        } else if (rivalKind === "lob" || rivalKind === "set") {
          rivalRig.bodyRoot.rotation.set(0.24 - phase * 0.34, rivalSide * (-0.28 + phase * 0.62), rivalBankRoll);
          rivalRig.leftArmPivot.rotation.set(-0.4 - phase * 0.45, 0, 0.42);
          rivalRig.racketPivot.rotation.set(0.32 - (phase + 0.78) * 1.24, rivalSide * 0.22 * phase, rivalSide * 0.24);
        } else if (rivalKind === "drop") {
          rivalRig.bodyRoot.rotation.set(0.2 + whip * 0.14, rivalSide * (-0.2 + phase * 0.42), rivalBankRoll);
          rivalRig.leftArmPivot.rotation.set(-0.42, 0, 0.46);
          rivalRig.racketPivot.rotation.set(-0.58 - phase * 0.68, rivalSide * phase * 0.26, rivalSide * 0.2);
        } else {
          rivalRig.bodyRoot.rotation.set(0.1 + whip * 0.14, rivalSide * (-0.42 + phase * 0.94), rivalBankRoll);
          rivalRig.leftArmPivot.rotation.set(-0.6 - phase * 0.45, 0, 0.42);
          rivalRig.racketPivot.rotation.set(-0.48 - phase * 1.24, rivalSide * phase * 0.46, rivalSide * (0.12 + phase * 0.5));
        }
      } else {
        rivalRig.bodyRoot.rotation.set(0.08 + wind * -0.18, -wind * 0.38, rivalBankRoll);
        rivalRig.leftArmPivot.rotation.set(-strideSin * 0.45 - 0.25 - wind * 0.65, 0, 0.24);
        rivalRig.racketPivot.rotation.set(-0.22 - wind * 1.55, 0, 0.1 - wind * 0.32);
      }
    },
  };
}
