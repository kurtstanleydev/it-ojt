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
    384,
    448,
    (ctx) => {
      ctx.fillStyle = "#C95D42";
      ctx.fillRect(0, 0, 384, 448);
      ctx.fillStyle = "#2E7D8A";
      ctx.fillRect(20, 20, 344, 408);
      ctx.fillStyle = "#D96B43";
      ctx.fillRect(126, 20, 132, 174);
      ctx.strokeStyle = "#F8FAFC";
      ctx.lineWidth = 6;
      ctx.strokeRect(20, 20, 344, 408);
      ctx.strokeRect(126, 20, 132, 174);
      ctx.beginPath();
      ctx.arc(192, 194, 54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(46, 20);
      ctx.lineTo(46, 132);
      ctx.arc(192, 126, 146, Math.PI - 0.04, 0.04, true);
      ctx.lineTo(338, 20);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(192, 54, 32, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(192, 428, 56, Math.PI, Math.PI * 2);
      ctx.stroke();
    },
    { anisotropy },
  );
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
      opacity: 0.72,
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

  // Pivoted Rim + Net assembly for live Meteor Jam rim-flex & swish net-ripple!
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
    color: "#EA580C",
    roughness: 0.52,
    transparent: true,
    opacity: 1,
    emissive: "#000000",
    emissiveIntensity: 0,
  });
  const basketball = new three.Mesh(new three.SphereGeometry(0.15, 14, 12), ballMat);
  basketball.position.set(ballHomeX, 0.15, ballHomeZ);
  basketball.castShadow = true;
  parent.add(basketball);

  const fx = buildBasketballCourtFx(three, parent, courtX, courtZ);

  let activePose: BasketballLivePose | null = null;
  let shotActive = false;
  let shotAge = 0;
  let shotStartX = ballHomeX;
  let shotStartZ = ballHomeZ;
  let shotMade = true;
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
  bleacher.position.set(courtX, 0, to3dZ(1266));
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
      ballMat.opacity = 1;
      ballMat.emissiveIntensity = 0;
    }
  }

  function launchKurokoShot(shot: BasketballShotLaunch) {
    shotKind = shot.shotKind;
    shotMade = shot.made;
    shotInZone = shot.inZone;
    shotPerfect = shot.perfect;
    shotTrailHex = shot.trailHex;
    shotStartX = courtX + shot.fromDx;
    shotStartZ = courtZ + shot.fromDz;
    shotAge = 0;
    trailAcc = 0;
    shotActive = true;
    fx.clearTrail();
    ballMat.emissive.set(shot.accentHex);
    ballMat.emissiveIntensity = shot.inZone ? 0.72 : shot.perfect ? 0.38 : 0.08;
  }

  function shootBasketball(fromX3d: number, fromZ3d: number) {
    shotCounter += 1;
    const distToRim = Math.hypot(fromX3d - rimWorldX, fromZ3d - rimWorldZ);
    const points: 2 | 3 = distToRim >= 2.2 ? 3 : 2;
    const made = shotCounter % 4 !== 0;
    shotMade = made;
    shotStreak = made ? shotStreak + 1 : 0;
    shotKind = "standard";
    shotInZone = false;
    shotPerfect = false;
    shotStartX = fromX3d;
    shotStartZ = fromZ3d;
    shotAge = 0;
    shotActive = true;
    ballMat.emissiveIntensity = 0;
    return { made, points, streak: shotStreak };
  }

  function animate(nowSec: number, dt: number, reducedMotion: boolean) {
    // Rim flex & net ripple recovery
    if (rimFlexTimer > 0) {
      rimFlexTimer = Math.max(0, rimFlexTimer - dt);
      const decay = rimFlexTimer / 0.55;
      rimPivot.rotation.x = Math.sin(rimFlexTimer * 28) * 0.28 * rimFlexPower * decay;
    } else if (rimPivot.rotation.x !== 0) {
      rimPivot.rotation.x = 0;
    }

    if (netRippleTimer > 0) {
      netRippleTimer = Math.max(0, netRippleTimer - dt);
      const wave = Math.sin(netRippleTimer * 26) * (netRippleTimer / 0.52);
      net.scale.set(1 + wave * 0.24, 1 - Math.abs(wave) * 0.16, 1 + wave * 0.24);
    } else if (net.scale.x !== 1) {
      net.scale.set(1, 1, 1);
    }

    if (shotActive) {
      shotAge += dt;
      const flightDur =
        shotKind === "high-arc"
          ? 1.18
          : shotKind === "meteor-jam"
            ? 0.52
            : shotKind === "emperor"
              ? 0.64
              : 0.78;
      const dropDur = shotKind === "meteor-jam" ? 0.36 : 0.42;

      if (shotAge <= flightDur) {
        const t = shotAge / flightDur;
        let bx = shotStartX + (rimWorldX - shotStartX) * t;
        const bz = shotStartZ + (rimWorldZ - shotStartZ) * t;
        let by: number;

        if (shotKind === "high-arc") {
          // Sky Archer (Midorima): towering sky-high 6.4m rainbow parabola!
          by = 1.25 + (rimWorldY - 1.25) * t + Math.sin(t * Math.PI) * 5.2;
        } else if (shotKind === "meteor-jam") {
          // Air Ace (Kagami): explosive soaring arc straight into the rim from above!
          const lift = Math.pow(Math.sin(t * Math.PI * 0.85), 0.75);
          by = 1.15 + lift * 2.15 + (rimWorldY - 1.15) * t * 0.45;
          if (t > 0.85) {
            by = rimWorldY + (1 - (t - 0.85) / 0.15) * 0.65;
          }
        } else if (shotKind === "formless") {
          // Formless Ace (Aomine): curved lateral fadeaway flight!
          const curveSign = shotStartX >= rimWorldX ? 1 : -1;
          bx += Math.sin(t * Math.PI) * 0.82 * curveSign;
          by = 1.18 + (rimWorldY - 1.18) * t + Math.sin(t * Math.PI) * 2.25;
        } else {
          const arcH = shotKind === "emperor" ? 1.55 : 1.95;
          by = 1.18 + (rimWorldY - 1.18) * t + Math.sin(t * Math.PI) * arcH;
        }

        // Phantom Shot (Kuroko): ball vanishes mid-flight then reappears at the rim!
        if (shotKind === "phantom") {
          const vanish = Math.sin(t * Math.PI);
          ballMat.opacity = 1 - vanish * 0.84;
        } else {
          ballMat.opacity = 1;
        }

        basketball.position.set(bx, by, bz);
        basketball.rotation.x -= dt * (shotKind === "formless" ? 18 : 11);
        basketball.rotation.z += dt * (shotKind === "formless" ? 12 : 0);

        if (!reducedMotion && (shotInZone || shotPerfect || shotKind !== "standard")) {
          trailAcc += dt;
          if (trailAcc >= 0.024) {
            trailAcc = 0;
            fx.pushTrailPoint(bx, by, bz, shotTrailHex, shotInZone);
          }
        }
      } else if (shotAge <= flightDur + dropDur) {
        const td = (shotAge - flightDur) / dropDur;
        if (shotAge - dt <= flightDur) {
          ballMat.opacity = 1;
          if (shotMade) {
            netRippleTimer = 0.52;
            rimFlexTimer = shotKind === "meteor-jam" ? 0.55 : 0.25;
            rimFlexPower = shotKind === "meteor-jam" ? 1 : 0.3;
          } else {
            rimFlexTimer = 0.35;
            rimFlexPower = 0.55;
          }
        }
        const offsetX = shotMade ? 0 : (shotStartX >= rimWorldX ? 0.52 : -0.52) * td;
        const offsetZ = shotMade ? 0.14 * td : 0.85 * td;
        const bounceArc = shotMade ? 0 : Math.sin(td * Math.PI) * 0.55;
        const dropY = Math.max(0.15, rimWorldY - td * td * (rimWorldY - 0.15) + bounceArc);
        basketball.position.set(rimWorldX + offsetX, dropY, rimWorldZ + offsetZ);
      } else {
        shotActive = false;
        ballMat.opacity = 1;
        ballMat.emissiveIntensity = activePose?.inZone ? 0.45 : 0;
        if (!activePose?.active) {
          basketball.position.set(ballHomeX, 0.15, ballHomeZ);
        }
      }
    } else if (activePose?.active) {
      // Live held / dribbled basketball synced to player position on court
      const px = courtX + activePose.playerDx;
      const pz = courtZ + activePose.playerDz;
      const aimAngle = Math.atan2(rimWorldX - px, rimWorldZ - pz);
      const rightX = Math.cos(aimAngle);
      const rightZ = -Math.sin(aimAngle);
      const fwdX = Math.sin(aimAngle);
      const fwdZ = Math.cos(aimAngle);
      ballMat.opacity = activePose.isVanishing ? 0.3 : 1;
      ballMat.emissive.set(activePose.accentHex);
      ballMat.emissiveIntensity = activePose.inZone ? 0.52 : 0.08;

      if (activePose.phase === "charge") {
        const lift = 0.92 + activePose.chargeRatio * 0.62;
        basketball.position.set(px + fwdX * 0.26, lift, pz + fwdZ * 0.26);
      } else if (activePose.phase === "crossover") {
        const crossOffset = (0.5 - activePose.crossoverProgress) * 0.72 * activePose.crossoverDir;
        basketball.position.set(
          px + rightX * crossOffset + fwdX * 0.28,
          0.32 + Math.abs(Math.sin(activePose.crossoverProgress * Math.PI)) * 0.28,
          pz + rightZ * crossOffset + fwdZ * 0.28,
        );
      } else {
        const bounce = reducedMotion ? 0.45 : Math.abs(Math.sin(nowSec * (activePose.inZone ? 11 : 7.5)));
        basketball.position.set(
          px + rightX * 0.36 + fwdX * 0.18,
          0.16 + bounce * 0.62,
          pz + rightZ * 0.36 + fwdZ * 0.18,
        );
        basketball.rotation.x += dt * 4;
      }
    } else if (!reducedMotion) {
      ballMat.opacity = 1;
      ballMat.emissiveIntensity = 0;
      basketball.position.set(
        ballHomeX,
        0.15 + Math.abs(Math.sin(nowSec * 2.4)) * 0.06,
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
