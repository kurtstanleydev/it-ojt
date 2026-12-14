import type * as THREE from "three";
import type {
  BasketballLivePose,
  BasketballShotLaunch,
  KurokoShotKind,
} from "@/lib/world/basketball/kuroko-types";
import { BASKETBALL_COURT_POS, BASKETBALL_HOOP_POS } from "@/lib/world/layout";
import { buildBasketballCourtFx } from "@/lib/world/outdoors/district-basketball-fx";
import type { DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { makeCanvasTexture } from "@/lib/world/three-textures";
import type { HitProxyKit } from "@/lib/world/three-utils";

export interface BasketballDistrictHandles {
  interactables: THREE.Object3D[];
  animate: (nowSec: number, dt: number, reducedMotion: boolean) => void;
  shootBasketball: (fromX3d: number, fromZ3d: number) => {
    made: boolean;
    points: 2 | 3;
    streak: number;
  };
  syncBasketballMode: (pose: BasketballLivePose | null) => void;
  launchKurokoShot: (shot: BasketballShotLaunch) => void;
}

function createCourtTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    512,
    (ctx) => {
      // NBA Streetball Arena Deck — rich charcoal apron, deep teal court, terracotta key
      ctx.fillStyle = "#18212F";
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = "#1F6878";
      ctx.fillRect(24, 22, 464, 468);
      // Subtle court wood/acrylic slat planks
      ctx.fillStyle = "rgba(255,255,255,0.036)";
      for (let x = 24; x < 488; x += 29) {
        ctx.fillRect(x, 22, 14, 468);
      }
      // Painted Lane
      ctx.fillStyle = "#D45735";
      ctx.fillRect(168, 22, 176, 200);
      // Center court emblem disc
      ctx.fillStyle = "rgba(15,23,42,0.22)";
      ctx.beginPath();
      ctx.arc(256, 222, 68, 0, Math.PI * 2);
      ctx.fill();
      // Crisp white NBA court markings
      ctx.strokeStyle = "#F8FAFC";
      ctx.lineWidth = 7;
      ctx.strokeRect(24, 22, 464, 468);
      ctx.strokeRect(168, 22, 176, 200);
      // Lane hash ticks
      for (const ty of [82, 118, 154, 190]) {
        ctx.beginPath();
        ctx.moveTo(156, ty);
        ctx.lineTo(168, ty);
        ctx.moveTo(344, ty);
        ctx.lineTo(356, ty);
        ctx.stroke();
      }
      // Free-throw circle
      ctx.beginPath();
      ctx.arc(256, 222, 72, 0, Math.PI * 2);
      ctx.stroke();
      // 3-Point Arc (matches classifyCourtPosition in kuroko-styles.ts)
      ctx.beginPath();
      ctx.moveTo(62, 22);
      ctx.lineTo(62, 152);
      ctx.arc(256, 144, 194, Math.PI - 0.04, 0.04, true);
      ctx.lineTo(450, 22);
      ctx.stroke();
      // Restricted dunk arc under rim
      ctx.beginPath();
      ctx.arc(256, 64, 42, 0, Math.PI);
      ctx.stroke();
      // Top half-court circle
      ctx.beginPath();
      ctx.arc(256, 490, 74, Math.PI, Math.PI * 2);
      ctx.stroke();
    },
    { anisotropy },
  );
}

/** Procedural pebbled NBA leather basketball texture with crisp black seams so backspin reads clearly. */
function createBasketballTexture(three: typeof THREE): THREE.CanvasTexture {
  return makeCanvasTexture(three, 256, 128, (ctx) => {
    ctx.fillStyle = "#EA580C";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "rgba(124,45,18,0.22)";
    for (let y = 4; y < 128; y += 8) {
      for (let x = 4; x < 256; x += 8) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 4;
    // Equatorial seam + vertical ribs
    ctx.beginPath();
    ctx.moveTo(0, 64);
    ctx.lineTo(256, 64);
    ctx.moveTo(64, 0);
    ctx.lineTo(64, 128);
    ctx.moveTo(192, 0);
    ctx.lineTo(192, 128);
    ctx.stroke();
    // Side curves
    ctx.beginPath();
    ctx.arc(0, 64, 46, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 64, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 64, 46, Math.PI * 0.55, Math.PI * 1.45);
    ctx.stroke();
  });
}

export function buildBasketballDistrict(
  three: typeof THREE,
  parent: THREE.Object3D,
  proxyKit: HitProxyKit,
  mats: DistrictMaterials,
  anisotropy: number,
): BasketballDistrictHandles {
  const { darkIronMat, woodMat, whiteMat, concreteMat, jeepRedMat, jeepBlueMat } = mats;

  const courtX = to3dX(BASKETBALL_COURT_POS.x);
  const courtZ = to3dZ(BASKETBALL_COURT_POS.y);
  const courtTex = createCourtTexture(three, anisotropy);
  const courtPad = new three.Mesh(new three.BoxGeometry(5.5, 0.032, 6.25), [
    concreteMat,
    concreteMat,
    new three.MeshLambertMaterial({ map: courtTex }),
    concreteMat,
    concreteMat,
    concreteMat,
  ]);
  courtPad.position.set(courtX, 0.016, courtZ);
  courtPad.receiveShadow = true;
  courtPad.userData.isFloor = true;
  parent.add(courtPad);

  const hoopZ = to3dZ(BASKETBALL_HOOP_POS.y);
  const hoopGroup = new three.Group();
  hoopGroup.position.set(courtX, 0, hoopZ);
  const hPole = new three.Mesh(new three.BoxGeometry(0.18, 3.0, 0.18), darkIronMat);
  hPole.position.y = 1.5;
  hPole.castShadow = true;
  hoopGroup.add(hPole);
  const hPad = new three.Mesh(new three.BoxGeometry(0.24, 1.15, 0.24), jeepBlueMat);
  hPad.position.y = 0.62;
  hoopGroup.add(hPad);
  const hArm = new three.Mesh(new three.BoxGeometry(0.14, 0.14, 0.65), darkIronMat);
  hArm.position.set(0, 2.86, 0.3);
  hoopGroup.add(hArm);
  const backboard = new three.Mesh(
    new three.BoxGeometry(1.48, 0.96, 0.05),
    new three.MeshStandardMaterial({
      color: "#F8FAFC",
      transparent: true,
      opacity: 0.7,
      roughness: 0.12,
      metalness: 0.15,
    }),
  );
  backboard.position.set(0, 2.86, 0.62);
  hoopGroup.add(backboard);
  const boardFrame = new three.Mesh(new three.BoxGeometry(1.52, 0.06, 0.07), whiteMat);
  boardFrame.position.set(0, 2.4, 0.62);
  hoopGroup.add(boardFrame);
  const shooterBox = new three.Mesh(new three.BoxGeometry(0.46, 0.36, 0.06), jeepRedMat);
  shooterBox.position.set(0, 2.66, 0.63);
  hoopGroup.add(shooterBox);

  const rimPivot = new three.Group();
  rimPivot.position.set(0, 2.48, 0.66);
  const rimMat = new three.MeshStandardMaterial({ color: "#F97316", roughness: 0.3, metalness: 0.5 });
  const rim = new three.Mesh(new three.TorusGeometry(0.24, 0.025, 8, 18), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 0, 0.24);
  rimPivot.add(rim);
  const net = new three.Mesh(
    new three.CylinderGeometry(0.22, 0.14, 0.38, 10, 1, true),
    new three.MeshBasicMaterial({ color: "#FFFDF9", wireframe: true }),
  );
  net.position.set(0, -0.2, 0.24);
  rimPivot.add(net);
  hoopGroup.add(rimPivot);
  parent.add(hoopGroup);

  const ballHomeX = courtX + 0.55;
  const ballHomeZ = courtZ + 0.32;
  const rimWorldX = courtX;
  const rimWorldY = 2.52;
  const rimWorldZ = hoopZ + 0.9;

  const ballMat = new three.MeshStandardMaterial({
    map: createBasketballTexture(three),
    roughness: 0.55,
    transparent: true,
    opacity: 1,
    emissive: "#000000",
    emissiveIntensity: 0,
  });
  const basketball = new three.Mesh(new three.SphereGeometry(0.155, 16, 14), ballMat);
  basketball.position.set(ballHomeX, 0.155, ballHomeZ);
  basketball.castShadow = true;
  parent.add(basketball);

  const fx = buildBasketballCourtFx(three, parent, courtX, courtZ);

  let activePose: BasketballLivePose | null = null;
  let shotActive = false;
  let shotAge = 0;
  let shotStartX = ballHomeX;
  let shotStartZ = ballHomeZ;
  let shotReboundX = ballHomeX;
  let shotReboundZ = ballHomeZ;
  let shotMade = true;
  let shotBlocked = false;
  let shotStreak = 0;
  let shotCounter = 0;
  let shotKind: KurokoShotKind = "standard";
  let shotTrailHex = "#38BDF8";
  let shotInZone = false;
  let shotPerfect = false;
  let trailAcc = 0;
  let rimFlexTimer = 0;
  let rimFlexPower = 0;
  let netRippleTimer = 0;

  const bleacher = new three.Group();
  bleacher.position.set(courtX, 0, to3dZ(BASKETBALL_COURT_POS.y + 180));
  for (const [by, bz] of [
    [0.32, -0.14],
    [0.62, 0.18],
  ] as const) {
    const plank = new three.Mesh(new three.BoxGeometry(2.26, 0.08, 0.28), woodMat);
    plank.position.set(0, by, bz);
    plank.castShadow = true;
    bleacher.add(plank);
  }
  for (const bx of [-0.95, 0.95]) {
    const frame = new three.Mesh(new three.BoxGeometry(0.08, 0.62, 0.58), darkIronMat);
    frame.position.set(bx, 0.31, 0.02);
    bleacher.add(frame);
  }
  parent.add(bleacher);

  const courtProxy = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "basketball-court",
    5.2,
    2.6,
    5.8,
    courtX,
    1.3,
    courtZ,
  );
  parent.add(courtProxy);

  function syncBasketballMode(pose: BasketballLivePose | null) {
    activePose = pose;
    if (!pose) {
      shotActive = false;
      ballMat.opacity = 1;
      ballMat.emissiveIntensity = 0;
    }
  }

  function launchKurokoShot(shot: BasketballShotLaunch) {
    shotKind = shot.shotKind;
    shotMade = shot.made;
    shotBlocked = shot.blocked;
    shotInZone = shot.inZone;
    shotPerfect = shot.perfect;
    shotTrailHex = shot.trailHex;
    shotStartX = courtX + shot.fromDx;
    shotStartZ = courtZ + shot.fromDz;
    shotReboundX = courtX + shot.reboundDx;
    shotReboundZ = courtZ + shot.reboundDz;
    shotAge = 0;
    trailAcc = 0;
    shotActive = true;
    fx.clearTrail();
    ballMat.emissive.set(shot.accentHex);
    ballMat.emissiveIntensity = shot.inZone ? 0.65 : shot.perfect ? 0.34 : 0.08;
  }

  function shootBasketball(fromX3d: number, fromZ3d: number) {
    shotCounter += 1;
    const distToRim = Math.hypot(fromX3d - rimWorldX, fromZ3d - rimWorldZ);
    const points: 2 | 3 = distToRim >= 2.2 ? 3 : 2;
    const made = shotCounter % 4 !== 0;
    shotMade = made;
    shotBlocked = false;
    shotStreak = made ? shotStreak + 1 : 0;
    shotKind = "standard";
    shotInZone = false;
    shotPerfect = false;
    shotStartX = fromX3d;
    shotStartZ = fromZ3d;
    shotReboundX = rimWorldX + 0.6;
    shotReboundZ = rimWorldZ + 0.9;
    shotAge = 0;
    shotActive = true;
    ballMat.emissiveIntensity = 0;
    return { made, points, streak: shotStreak };
  }

  function animate(nowSec: number, dt: number, reducedMotion: boolean) {
    if (rimFlexTimer > 0) {
      rimFlexTimer = Math.max(0, rimFlexTimer - dt);
      const decay = rimFlexTimer / 0.55;
      rimPivot.rotation.x = Math.sin(rimFlexTimer * 30) * 0.32 * rimFlexPower * decay;
    } else if (rimPivot.rotation.x !== 0) {
      rimPivot.rotation.x = 0;
    }

    if (netRippleTimer > 0) {
      netRippleTimer = Math.max(0, netRippleTimer - dt);
      const wave = Math.sin(netRippleTimer * 28) * (netRippleTimer / 0.52);
      net.scale.set(1 + wave * 0.28, 1 - Math.abs(wave) * 0.18, 1 + wave * 0.28);
    } else if (net.scale.x !== 1) {
      net.scale.set(1, 1, 1);
    }

    if (shotActive) {
      shotAge += dt;
      const flightDur = shotBlocked
        ? 0.22
        : shotKind === "high-arc"
          ? 1.15
          : shotKind === "meteor-jam"
            ? 0.54
            : shotKind === "emperor"
              ? 0.64
              : 0.76;
      const dropDur = shotMade ? (shotKind === "meteor-jam" ? 0.34 : 0.4) : 0.01;

      if (shotAge <= flightDur) {
        const t = shotAge / flightDur;
        let bx = shotStartX + ((shotBlocked ? shotReboundX : rimWorldX) - shotStartX) * t;
        const bz = shotStartZ + ((shotBlocked ? shotReboundZ : rimWorldZ) - shotStartZ) * t;
        let by: number;

        if (shotBlocked) {
          by = 1.65 + Math.sin(t * Math.PI) * 0.7;
        } else if (shotKind === "high-arc") {
          by = 1.28 + (rimWorldY - 1.28) * t + Math.sin(t * Math.PI) * 5.3;
        } else if (shotKind === "meteor-jam") {
          // Tracks cleanly up in the dunker's cocked hand, then hammers straight down into rim!
          const lift = Math.pow(Math.sin(t * Math.PI * 0.85), 0.72);
          by = 1.18 + lift * 2.35 + (rimWorldY - 1.18) * t * 0.42;
          if (t > 0.82) by = rimWorldY + (1 - (t - 0.82) / 0.18) * 0.72;
        } else if (shotKind === "formless") {
          const curveSign = shotStartX >= rimWorldX ? 1 : -1;
          bx += Math.sin(t * Math.PI) * 0.85 * curveSign;
          by = 1.22 + (rimWorldY - 1.22) * t + Math.sin(t * Math.PI) * 2.25;
        } else {
          const arcH = shotKind === "emperor" ? 1.55 : 1.98;
          by = 1.22 + (rimWorldY - 1.22) * t + Math.sin(t * Math.PI) * arcH;
        }

        ballMat.opacity = shotKind === "phantom" && !shotBlocked ? 1 - Math.sin(t * Math.PI) * 0.86 : 1;
        basketball.position.set(bx, by, bz);
        basketball.rotation.x -= dt * (shotKind === "formless" ? 19 : 13);
        basketball.rotation.z += dt * (shotKind === "formless" ? 12 : 0);

        if (!reducedMotion && (shotInZone || shotPerfect || shotKind !== "standard")) {
          trailAcc += dt;
          if (trailAcc >= 0.022) {
            trailAcc = 0;
            fx.pushTrailPoint(bx, by, bz, shotTrailHex, shotInZone);
          }
        }
      } else if (shotMade && shotAge <= flightDur + dropDur) {
        const td = (shotAge - flightDur) / dropDur;
        if (shotAge - dt <= flightDur) {
          ballMat.opacity = 1;
          netRippleTimer = 0.52;
          rimFlexTimer = shotKind === "meteor-jam" ? 0.55 : 0.25;
          rimFlexPower = shotKind === "meteor-jam" ? 1 : 0.3;
        }
        const dropY = Math.max(0.155, rimWorldY - td * td * (rimWorldY - 0.155));
        basketball.position.set(rimWorldX, dropY, rimWorldZ + 0.12 * td);
      } else {
        if (!shotMade && !shotBlocked) {
          rimFlexTimer = 0.35;
          rimFlexPower = 0.58;
        }
        shotActive = false;
        ballMat.opacity = 1;
        ballMat.emissiveIntensity = activePose?.inZone ? 0.42 : 0;
        if (!activePose?.active) {
          basketball.position.set(ballHomeX, 0.155, ballHomeZ);
        }
      }
    } else if (activePose?.active) {
      if (activePose.looseBallActive) {
        ballMat.opacity = 1;
        ballMat.emissive.set("#FACC15");
        ballMat.emissiveIntensity = 0.22;
        basketball.position.set(
          courtX + activePose.looseBallDx,
          activePose.looseBallY,
          courtZ + activePose.looseBallDz,
        );
        basketball.rotation.x += dt * 11;
      } else {
        const botOwns =
          activePose.possession === "bot" || activePose.possession === "check-bot";
        const ownerX = courtX + (botOwns ? activePose.botDx : activePose.playerDx);
        const ownerZ = courtZ + (botOwns ? activePose.botDz : activePose.playerDz);
        const yaw = botOwns ? activePose.botYaw : activePose.facingYaw;
        const hand = botOwns ? activePose.botDribbleHand : activePose.dribbleHand;
        const fwdX = Math.sin(yaw);
        const fwdZ = Math.cos(yaw);
        const rightX = Math.cos(yaw);
        const rightZ = -Math.sin(yaw);

        ballMat.opacity = !botOwns && activePose.isVanishing ? 0.2 : 1;
        ballMat.emissive.set(botOwns ? "#EF4444" : activePose.accentHex);
        ballMat.emissiveIntensity =
          (botOwns ? activePose.botInZone : activePose.inZone) ? 0.52 : 0.08;

        const isCharging = botOwns
          ? activePose.botPhase === "charge"
          : activePose.phase === "charge" || activePose.phase === "pump-fake";
        const isCrossing = botOwns
          ? activePose.botPhase === "crossover"
          : activePose.phase === "crossover";

        if (isCharging) {
          const lift = botOwns
            ? 0.96 + activePose.botActionProgress * 0.62
            : activePose.phase === "pump-fake"
              ? 0.96 + Math.sin(activePose.actionProgress * Math.PI) * 0.52
              : 0.96 + activePose.chargeRatio * 0.68;
          basketball.position.set(ownerX + fwdX * 0.25, lift, ownerZ + fwdZ * 0.25);
        } else if (isCrossing) {
          const p = botOwns ? activePose.botActionProgress : activePose.crossoverProgress;
          const dir = botOwns ? activePose.botDribbleHand : activePose.crossoverDir;
          const side = (1 - p * 2) * 0.44 * -dir;
          basketball.position.set(
            ownerX + rightX * side + fwdX * 0.34,
            0.18 + Math.abs(Math.sin(p * Math.PI)) * 0.38,
            ownerZ + rightZ * side + fwdZ * 0.34,
          );
          basketball.rotation.x += dt * 15;
        } else {
          const sp = botOwns
            ? Math.min(1.2, Math.hypot(activePose.botVx, activePose.botVz) / 3.4)
            : activePose.speedRatio;
          const cadence = ((botOwns ? activePose.botInZone : activePose.inZone) ? 11.8 : 8.2) + sp * 5.0;
          const bounce = reducedMotion ? 0.45 : Math.abs(Math.sin(nowSec * cadence));
          const lead = 0.22 + sp * 0.16;
          basketball.position.set(
            ownerX + rightX * (0.34 * hand) + fwdX * lead,
            0.155 + bounce * 0.64,
            ownerZ + rightZ * (0.34 * hand) + fwdZ * lead,
          );
          basketball.rotation.x += dt * (4 + sp * 9);
        }
      }
    } else if (!reducedMotion) {
      ballMat.opacity = 1;
      ballMat.emissiveIntensity = 0;
      basketball.position.set(
        ballHomeX,
        0.155 + Math.abs(Math.sin(nowSec * 2.4)) * 0.06,
        ballHomeZ,
      );
    }

    fx.updateFx(nowSec, dt, reducedMotion, activePose, courtX, courtZ);
  }

  return {
    interactables: [courtProxy],
    animate,
    shootBasketball,
    syncBasketballMode,
    launchKurokoShot,
  };
}
