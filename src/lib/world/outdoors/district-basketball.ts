import type * as THREE from "three";
import type { FullCourtLiveFrame } from "@/lib/world/basketball/fullcourt-types";
import type { BasketballLivePose, BasketballShotLaunch, KurokoShotKind } from "@/lib/world/basketball/kuroko-types";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import { BASKETBALL_COURT_POS, BASKETBALL_HOOP_POS } from "@/lib/world/layout";
import { buildBasketballCourtFx, createBasketballTexture, createCourtTexture } from "@/lib/world/outdoors/district-basketball-fx";
import { buildBasketballTeamPool } from "@/lib/world/outdoors/district-basketball-team";
import type { DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import type { HitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface BasketballDistrictHandles {
  interactables: THREE.Object3D[];
  animate: (
    nowSec: number,
    dt: number,
    reducedMotion: boolean,
    quality?: WorldGraphicsQuality,
  ) => void;
  shootBasketball: (fromX3d: number, fromZ3d: number) => { made: boolean; points: 2 | 3; streak: number };
  syncBasketballMode: (pose: BasketballLivePose | null) => void;
  syncFullCourtFrame: (frame: FullCourtLiveFrame | null) => void;
  launchKurokoShot: (shot: BasketballShotLaunch) => void;
}

function buildChampionshipHoop(
  three: typeof THREE, mats: DistrictMaterials, padMat: THREE.Material,
  boardMat: THREE.Material, rimMat: THREE.Material, netMat: THREE.Material,
) {
  const { darkIronMat, whiteMat, jeepRedMat } = mats;
  const group = new three.Group();
  const hPole = new three.Mesh(new three.BoxGeometry(0.18, 3.0, 0.18), darkIronMat);
  hPole.position.y = 1.5; hPole.castShadow = true;
  const hPad = new three.Mesh(new three.BoxGeometry(0.24, 1.15, 0.24), padMat); hPad.position.y = 0.62;
  const hArm = new three.Mesh(new three.BoxGeometry(0.14, 0.14, 0.65), darkIronMat); hArm.position.set(0, 2.86, 0.3);
  const backboard = new three.Mesh(new three.BoxGeometry(1.48, 0.96, 0.05), boardMat); backboard.position.set(0, 2.86, 0.62);
  const boardFrame = new three.Mesh(new three.BoxGeometry(1.52, 0.06, 0.07), whiteMat); boardFrame.position.set(0, 2.4, 0.62);
  const shooterBox = new three.Mesh(new three.BoxGeometry(0.46, 0.36, 0.06), jeepRedMat); shooterBox.position.set(0, 2.66, 0.63);
  group.add(hPole, hPad, hArm, backboard, boardFrame, shooterBox);

  const rimPivot = new three.Group(); rimPivot.position.set(0, 2.48, 0.66);
  const rim = new three.Mesh(new three.TorusGeometry(0.24, 0.025, 8, 18), rimMat);
  rim.rotation.x = Math.PI / 2; rim.position.set(0, 0, 0.24);
  const net = new three.Mesh(new three.CylinderGeometry(0.22, 0.14, 0.38, 10, 1, true), netMat);
  net.position.set(0, -0.2, 0.24);
  rimPivot.add(rim, net);
  group.add(rimPivot);
  return { group, rimPivot, net };
}

function stepRimAndNet(
  rimPivot: THREE.Group, net: THREE.Mesh, flexT: number, flexPow: number, netT: number, dt: number,
): [number, number] {
  let nf = flexT;
  if (nf > 0) { nf = Math.max(0, nf - dt); rimPivot.rotation.x = Math.sin(nf * 30) * 0.32 * flexPow * (nf / 0.55); }
  else if (rimPivot.rotation.x !== 0) rimPivot.rotation.x = 0;
  let nn = netT;
  if (nn > 0) {
    nn = Math.max(0, nn - dt);
    const wave = Math.sin(nn * 28) * (nn / 0.52);
    net.scale.set(1 + wave * 0.28, 1 - Math.abs(wave) * 0.18, 1 + wave * 0.28);
  } else if (net.scale.x !== 1) net.scale.set(1, 1, 1);
  return [nf, nn];
}

export function buildBasketballDistrict(
  three: typeof THREE, parent: THREE.Object3D, proxyKit: HitProxyKit,
  mats: DistrictMaterials, anisotropy: number,
): BasketballDistrictHandles {
  const { darkIronMat, woodMat, whiteMat, concreteMat, jeepRedMat, jeepBlueMat } = mats;
  const courtX = to3dX(BASKETBALL_COURT_POS.x);
  const courtZ = to3dZ(BASKETBALL_COURT_POS.y);
  const courtTex = createCourtTexture(three, anisotropy);
  // Expanded Full-Court 2-Hoop NBA Arena (8.6m wide x 12.2m long for 1v1, 2v2 & 3v3)
  const courtPad = new three.Mesh(new three.BoxGeometry(8.6, 0.036, 12.2), [
    concreteMat, concreteMat, new three.MeshLambertMaterial({ map: courtTex }),
    concreteMat, concreteMat, concreteMat,
  ]);
  courtPad.position.set(courtX, 0.018, courtZ + 1.4);
  courtPad.receiveShadow = true;
  courtPad.userData.isFloor = true;
  parent.add(courtPad);

  for (const fx of [-4.05, 4.05]) {
    for (const fz of [-4.35, 7.15]) {
      const fPole = new three.Mesh(new three.CylinderGeometry(0.055, 0.075, 4.45, 7), darkIronMat);
      fPole.position.set(courtX + fx, 2.22, courtZ + fz);
      const fHead = new three.Mesh(new three.BoxGeometry(0.46, 0.16, 0.24), whiteMat);
      fHead.position.set(courtX + fx * 0.94, 4.42, courtZ + fz + (fz < 0 ? 0.14 : -0.14));
      fHead.rotation.x = fz < 0 ? 0.45 : -0.45;
      parent.add(fPole, fHead);
    }
  }

  const boardMat = new three.MeshStandardMaterial({ color: "#F8FAFC", transparent: true, opacity: 0.72, roughness: 0.12, metalness: 0.15 });
  const rimMat = new three.MeshStandardMaterial({ color: "#F97316", roughness: 0.3, metalness: 0.5 });
  const netMat = new three.MeshBasicMaterial({ color: "#FFFDF9", wireframe: true });

  // Independent North & South Championship Hoops (both rims flex & nets ripple)
  const hoopZ = to3dZ(BASKETBALL_HOOP_POS.y);
  const northHoop = buildChampionshipHoop(three, mats, jeepBlueMat, boardMat, rimMat, netMat);
  northHoop.group.position.set(courtX, 0, hoopZ);
  parent.add(northHoop.group);

  const southHoop = buildChampionshipHoop(three, mats, jeepRedMat, boardMat, rimMat, netMat);
  southHoop.group.position.set(courtX, 0, courtZ + 6.95);
  southHoop.group.rotation.y = Math.PI;
  parent.add(southHoop.group);

  const ballHomeX = courtX + 0.55;
  const ballHomeZ = courtZ + 0.32;
  const rimWorldX = courtX;
  const rimWorldY = 2.52;
  const rimWorldZ = hoopZ + 0.9;

  const ballMat = new three.MeshStandardMaterial({
    map: createBasketballTexture(three), roughness: 0.55, transparent: true, opacity: 1,
    emissive: "#000000", emissiveIntensity: 0,
  });
  const basketball = new three.Mesh(new three.SphereGeometry(0.155, 16, 14), ballMat);
  basketball.position.set(ballHomeX, 0.155, ballHomeZ);
  basketball.castShadow = true;
  parent.add(basketball);

  const fx = buildBasketballCourtFx(three, parent, courtX, courtZ);
  const teamPool = buildBasketballTeamPool(three, parent);

  let activePose: BasketballLivePose | null = null;
  let activeFullCourt: FullCourtLiveFrame | null = null;
  let lastNorthRimSeq = 0; let lastSouthRimSeq = 0;
  let shotActive = false; let shotAge = 0;
  let shotStartX = ballHomeX; let shotStartZ = ballHomeZ;
  let shotReboundX = ballHomeX; let shotReboundZ = ballHomeZ;
  let shotMade = true; let shotBlocked = false; let shotStreak = 0; let shotCounter = 0;
  let shotKind: KurokoShotKind = "standard"; let shotTrailHex = "#38BDF8";
  let shotInZone = false; let shotPerfect = false; let trailAcc = 0;
  let northFlexT = 0; let northFlexPow = 0; let northNetT = 0;
  let southFlexT = 0; let southFlexPow = 0; let southNetT = 0;

  const bleacher = new three.Group();
  bleacher.position.set(courtX - 4.55, 0, courtZ + 1.4);
  bleacher.rotation.y = Math.PI * 0.5;
  for (const [by, bz] of [[0.32, -0.14], [0.62, 0.18]] as const) {
    const plank = new three.Mesh(new three.BoxGeometry(3.15, 0.08, 0.28), woodMat);
    plank.position.set(0, by, bz); plank.castShadow = true; bleacher.add(plank);
  }
  for (const bx of [-1.35, 0, 1.35]) {
    const frame = new three.Mesh(new three.BoxGeometry(0.08, 0.62, 0.58), darkIronMat);
    frame.position.set(bx, 0.31, 0.02); bleacher.add(frame);
  }
  parent.add(bleacher);

  const courtProxy = proxyKit.create("interactKind", "zone", "interactId", "basketball-court", 5.2, 2.6, 5.8, courtX, 1.3, courtZ);
  parent.add(courtProxy);

  function syncBasketballMode(pose: BasketballLivePose | null) {
    activePose = pose;
    if (!pose) { shotActive = false; ballMat.opacity = 1; ballMat.emissiveIntensity = 0; }
  }

  function syncFullCourtFrame(frame: FullCourtLiveFrame | null) {
    activeFullCourt = frame;
    if (!frame || !frame.active) {
      lastNorthRimSeq = 0; lastSouthRimSeq = 0;
      ballMat.opacity = 1; ballMat.emissiveIntensity = 0;
      fx.clearTrail();
      return;
    }
    if (frame.northRimSeq > lastNorthRimSeq) {
      lastNorthRimSeq = frame.northRimSeq;
      northFlexT = 0.55; northFlexPow = Math.max(0.25, frame.northRimPower); northNetT = 0.52;
    }
    if (frame.southRimSeq > lastSouthRimSeq) {
      lastSouthRimSeq = frame.southRimSeq;
      southFlexT = 0.55; southFlexPow = Math.max(0.25, frame.southRimPower); southNetT = 0.52;
    }
  }

  function launchKurokoShot(shot: BasketballShotLaunch) {
    shotKind = shot.shotKind; shotMade = shot.made; shotBlocked = shot.blocked;
    shotInZone = shot.inZone; shotPerfect = shot.perfect; shotTrailHex = shot.trailHex;
    shotStartX = courtX + shot.fromDx; shotStartZ = courtZ + shot.fromDz;
    shotReboundX = courtX + shot.reboundDx; shotReboundZ = courtZ + shot.reboundDz;
    shotAge = 0; trailAcc = 0; shotActive = true; fx.clearTrail();
    ballMat.emissive.set(shot.accentHex);
    ballMat.emissiveIntensity = shot.inZone ? 0.65 : shot.perfect ? 0.34 : 0.08;
  }

  function shootBasketball(fromX3d: number, fromZ3d: number) {
    shotCounter += 1;
    const points: 2 | 3 = Math.hypot(fromX3d - rimWorldX, fromZ3d - rimWorldZ) >= 2.2 ? 3 : 2;
    const made = shotCounter % 4 !== 0;
    shotMade = made; shotBlocked = false; shotStreak = made ? shotStreak + 1 : 0;
    shotKind = "standard"; shotInZone = false; shotPerfect = false;
    shotStartX = fromX3d; shotStartZ = fromZ3d; shotReboundX = rimWorldX + 0.6; shotReboundZ = rimWorldZ + 0.9;
    shotAge = 0; shotActive = true; ballMat.emissiveIntensity = 0;
    return { made, points, streak: shotStreak };
  }

  function animate(
    nowSec: number,
    dt: number,
    reducedMotion: boolean,
    quality: WorldGraphicsQuality = "balanced",
  ) {
    const potato = isPotatoQuality(quality);
    const trailStep = quality === "eco" ? 0.052 : 0.024;
    const fxReduced = reducedMotion || potato;
    [northFlexT, northNetT] = stepRimAndNet(northHoop.rimPivot, northHoop.net, northFlexT, northFlexPow, northNetT, dt);
    [southFlexT, southNetT] = stepRimAndNet(southHoop.rimPivot, southHoop.net, southFlexT, southFlexPow, southNetT, dt);

    if (activeFullCourt?.active) {
      const b = activeFullCourt.ball;
      const bx = courtX + b.x; const by = Math.max(0.155, b.y); const bz = courtZ + b.z;
      ballMat.opacity = 1;
      basketball.position.set(bx, by, bz);
      if (b.kind === "shot") {
        const hi = b.shotPerfect || b.shotKind === "dunk" || b.shotKind === "three";
        const hex = b.shotKind === "dunk" ? "#FACC15" : b.shotPerfect ? "#38BDF8" : "#F59E0B";
        ballMat.emissive.set(hex); ballMat.emissiveIntensity = potato ? 0 : hi ? 0.38 : 0.08;
        basketball.rotation.x -= dt * 15;
        if (!fxReduced && hi) {
          trailAcc += dt;
          if (trailAcc >= trailStep) { trailAcc = 0; fx.pushTrailPoint(bx, by, bz, hex, b.shotKind === "dunk"); }
        }
      } else if (b.kind === "pass") {
        ballMat.emissive.set("#38BDF8"); ballMat.emissiveIntensity = potato ? 0 : 0.24;
        basketball.rotation.x -= dt * 18;
        if (!fxReduced) {
          trailAcc += dt;
          if (trailAcc >= trailStep) { trailAcc = 0; fx.pushTrailPoint(bx, by, bz, "#38BDF8", false); }
        }
      } else if (b.kind === "loose") {
        ballMat.emissive.set("#FACC15"); ballMat.emissiveIntensity = potato ? 0 : 0.16; basketball.rotation.x += dt * 10;
      } else {
        ballMat.emissiveIntensity = potato ? 0 : 0.04; basketball.rotation.x += dt * 7;
      }
      teamPool.update(activeFullCourt, courtX, courtZ, nowSec, dt, fxReduced);
      fx.updateFx(nowSec, dt, fxReduced, null, courtX, courtZ);
      return;
    }

    teamPool.update(null, courtX, courtZ, nowSec, dt, reducedMotion);

    if (shotActive) {
      shotAge += dt;
      const flightDur = shotBlocked ? 0.22 : shotKind === "high-arc" ? 1.15 : shotKind === "meteor-jam" ? 0.54 : shotKind === "emperor" ? 0.64 : 0.76;
      const dropDur = shotMade ? (shotKind === "meteor-jam" ? 0.34 : 0.4) : 0.01;
      if (shotAge <= flightDur) {
        const t = shotAge / flightDur;
        let bx = shotStartX + ((shotBlocked ? shotReboundX : rimWorldX) - shotStartX) * t;
        const bz = shotStartZ + ((shotBlocked ? shotReboundZ : rimWorldZ) - shotStartZ) * t;
        let by: number;
        if (shotBlocked) by = 1.65 + Math.sin(t * Math.PI) * 0.7;
        else if (shotKind === "high-arc") by = 1.28 + (rimWorldY - 1.28) * t + Math.sin(t * Math.PI) * 5.3;
        else if (shotKind === "meteor-jam") {
          by = 1.18 + Math.pow(Math.sin(t * Math.PI * 0.85), 0.72) * 2.35 + (rimWorldY - 1.18) * t * 0.42;
          if (t > 0.82) by = rimWorldY + (1 - (t - 0.82) / 0.18) * 0.72;
        } else if (shotKind === "formless") {
          bx += Math.sin(t * Math.PI) * 0.85 * (shotStartX >= rimWorldX ? 1 : -1);
          by = 1.22 + (rimWorldY - 1.22) * t + Math.sin(t * Math.PI) * 2.25;
        } else {
          by = 1.22 + (rimWorldY - 1.22) * t + Math.sin(t * Math.PI) * (shotKind === "emperor" ? 1.55 : 1.98);
        }
        ballMat.opacity = shotKind === "phantom" && !shotBlocked ? 1 - Math.sin(t * Math.PI) * 0.86 : 1;
        basketball.position.set(bx, by, bz);
        basketball.rotation.x -= dt * (shotKind === "formless" ? 19 : 13);
        basketball.rotation.z += dt * (shotKind === "formless" ? 12 : 0);
        if (!fxReduced && (shotInZone || shotPerfect || shotKind !== "standard")) {
          trailAcc += dt;
          if (trailAcc >= trailStep) { trailAcc = 0; fx.pushTrailPoint(bx, by, bz, shotTrailHex, shotInZone); }
        }
      } else if (shotMade && shotAge <= flightDur + dropDur) {
        const td = (shotAge - flightDur) / dropDur;
        if (shotAge - dt <= flightDur) {
          ballMat.opacity = 1; northNetT = 0.52;
          northFlexT = shotKind === "meteor-jam" ? 0.55 : 0.25; northFlexPow = shotKind === "meteor-jam" ? 1 : 0.3;
        }
        basketball.position.set(rimWorldX, Math.max(0.155, rimWorldY - td * td * (rimWorldY - 0.155)), rimWorldZ + 0.12 * td);
      } else {
        if (!shotMade && !shotBlocked) { northFlexT = 0.35; northFlexPow = 0.58; }
        shotActive = false; ballMat.opacity = 1; ballMat.emissiveIntensity = activePose?.inZone ? 0.42 : 0;
        if (!activePose?.active) basketball.position.set(ballHomeX, 0.155, ballHomeZ);
      }
    } else if (activePose?.active) {
      if (activePose.looseBallActive) {
        ballMat.opacity = 1; ballMat.emissive.set("#FACC15"); ballMat.emissiveIntensity = 0.22;
        basketball.position.set(courtX + activePose.looseBallDx, activePose.looseBallY, courtZ + activePose.looseBallDz);
        basketball.rotation.x += dt * 11;
      } else {
        const botOwns = activePose.possession === "bot" || activePose.possession === "check-bot";
        const ownerX = courtX + (botOwns ? activePose.botDx : activePose.playerDx);
        const ownerZ = courtZ + (botOwns ? activePose.botDz : activePose.playerDz);
        const yaw = botOwns ? activePose.botYaw : activePose.facingYaw;
        const hand = botOwns ? activePose.botDribbleHand : activePose.dribbleHand;
        const fwdX = Math.sin(yaw); const fwdZ = Math.cos(yaw); const rightX = Math.cos(yaw); const rightZ = -Math.sin(yaw);
        ballMat.opacity = !botOwns && activePose.isVanishing ? 0.2 : 1;
        ballMat.emissive.set(botOwns ? "#EF4444" : activePose.accentHex);
        ballMat.emissiveIntensity = (botOwns ? activePose.botInZone : activePose.inZone) ? 0.52 : 0.08;
        const isCharging = botOwns ? activePose.botPhase === "charge" : activePose.phase === "charge" || activePose.phase === "pump-fake";
        const isCrossing = botOwns ? activePose.botPhase === "crossover" : activePose.phase === "crossover";
        if (isCharging) {
          const lift = botOwns ? 0.96 + activePose.botActionProgress * 0.62
            : activePose.phase === "pump-fake" ? 0.96 + Math.sin(activePose.actionProgress * Math.PI) * 0.52
            : 0.96 + activePose.chargeRatio * 0.68;
          basketball.position.set(ownerX + fwdX * 0.25, lift, ownerZ + fwdZ * 0.25);
        } else if (isCrossing) {
          const p = botOwns ? activePose.botActionProgress : activePose.crossoverProgress;
          const side = (1 - p * 2) * 0.44 * -(botOwns ? activePose.botDribbleHand : activePose.crossoverDir);
          basketball.position.set(ownerX + rightX * side + fwdX * 0.34, 0.18 + Math.abs(Math.sin(p * Math.PI)) * 0.38, ownerZ + rightZ * side + fwdZ * 0.34);
          basketball.rotation.x += dt * 15;
        } else {
          const sp = botOwns ? Math.min(1.2, Math.hypot(activePose.botVx, activePose.botVz) / 3.4) : activePose.speedRatio;
          const bounce = reducedMotion ? 0.45 : Math.abs(Math.sin(nowSec * (((botOwns ? activePose.botInZone : activePose.inZone) ? 11.8 : 8.2) + sp * 5)));
          const lead = 0.22 + sp * 0.16;
          basketball.position.set(ownerX + rightX * (0.34 * hand) + fwdX * lead, 0.155 + bounce * 0.64, ownerZ + rightZ * (0.34 * hand) + fwdZ * lead);
          basketball.rotation.x += dt * (4 + sp * 9);
        }
      }
    } else if (!reducedMotion) {
      ballMat.opacity = 1; ballMat.emissiveIntensity = 0;
      basketball.position.set(ballHomeX, 0.155 + Math.abs(Math.sin(nowSec * 2.4)) * 0.06, ballHomeZ);
    }
    fx.updateFx(nowSec, dt, fxReduced, activePose, courtX, courtZ);
  }

  return { interactables: [courtProxy], animate, shootBasketball, syncBasketballMode, syncFullCourtFrame, launchKurokoShot };
}
