import type * as THREE from "three";
import { BASKETBALL_COURT_POS, BASKETBALL_HOOP_POS } from "@/lib/world/layout";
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
}

function createCourtTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    384,
    448,
    (ctx) => {
      // Iconic Philippine barangay concrete half-court (terracotta outer + sky-teal key)
      ctx.fillStyle = "#C95D42";
      ctx.fillRect(0, 0, 384, 448);
      ctx.fillStyle = "#2E7D8A";
      ctx.fillRect(20, 20, 344, 408);
      // Key / paint lane near north hoop
      ctx.fillStyle = "#D96B43";
      ctx.fillRect(126, 20, 132, 174);
      // Crisp white court markings
      ctx.strokeStyle = "#F8FAFC";
      ctx.lineWidth = 6;
      ctx.strokeRect(20, 20, 344, 408);
      ctx.strokeRect(126, 20, 132, 174);
      // Free throw circle
      ctx.beginPath();
      ctx.arc(192, 194, 54, 0, Math.PI * 2);
      ctx.stroke();
      // 3-point arc
      ctx.beginPath();
      ctx.moveTo(46, 20);
      ctx.lineTo(46, 132);
      ctx.arc(192, 126, 146, Math.PI - 0.04, 0.04, true);
      ctx.lineTo(338, 20);
      ctx.stroke();
      // Restricted arc under basket
      ctx.beginPath();
      ctx.arc(192, 54, 32, 0, Math.PI);
      ctx.stroke();
      // Subtle half-court center arc at south baseline
      ctx.beginPath();
      ctx.arc(192, 428, 56, Math.PI, Math.PI * 2);
      ctx.stroke();
    },
    { anisotropy },
  );
}

/**
 * Builds the East Block playable Philippine barangay half-court basketball park
 * with stanchion hoop, spectator bleacher, and parabolic shot physics.
 */
export function buildBasketballDistrict(
  three: typeof THREE,
  parent: THREE.Object3D,
  proxyKit: HitProxyKit,
  mats: DistrictMaterials,
  anisotropy: number,
): BasketballDistrictHandles {
  const { darkIronMat, woodMat, whiteMat, concreteMat, jeepRedMat, jeepBlueMat } = mats;

  // 3. EAST BLOCK (1560..1950, 840..1360): Playable PH Barangay Half-Court Basketball Park!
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

  // Basketball Hoop Stanchion at North Baseline (1755, 966)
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
  const rimMat = new three.MeshStandardMaterial({ color: "#F97316", roughness: 0.3, metalness: 0.5 });
  const rim = new three.Mesh(new three.TorusGeometry(0.24, 0.025, 8, 18), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 2.48, 0.9);
  hoopGroup.add(rim);
  const net = new three.Mesh(
    new three.CylinderGeometry(0.22, 0.14, 0.38, 10, 1, true),
    new three.MeshBasicMaterial({ color: "#FFFDF9", wireframe: true }),
  );
  net.position.set(0, 2.28, 0.9);
  hoopGroup.add(net);
  parent.add(hoopGroup);

  // Interactive 3D Orange Basketball with Parabolic Shot Arc Animation!
  const ballHomeX = courtX + 0.55;
  const ballHomeZ = courtZ + 0.32;
  const rimWorldX = courtX;
  const rimWorldY = 2.52;
  const rimWorldZ = hoopZ + 0.9;
  const basketball = new three.Mesh(
    new three.SphereGeometry(0.15, 12, 10),
    new three.MeshStandardMaterial({ color: "#EA580C", roughness: 0.55 }),
  );
  basketball.position.set(ballHomeX, 0.15, ballHomeZ);
  basketball.castShadow = true;
  parent.add(basketball);

  let shotActive = false;
  let shotAge = 0;
  let shotStartX = ballHomeX;
  let shotStartZ = ballHomeZ;
  let shotMade = true;
  let shotStreak = 0;
  let shotCounter = 0;

  // Spectator Bleacher Bench at South Baseline (1709..1801, 1256..1276)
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

  function animate(nowSec: number, dt: number, reducedMotion: boolean) {
    // 4. Playable Half-Court Basketball Parabolic Arc & Swish Animation!
    if (shotActive) {
      shotAge += dt;
      const flightDur = 0.85;
      const dropDur = 0.45;
      if (shotAge <= flightDur) {
        const t = shotAge / flightDur;
        const bx = shotStartX + (rimWorldX - shotStartX) * t;
        const bz = shotStartZ + (rimWorldZ - shotStartZ) * t;
        const by = 1.15 + (rimWorldY - 1.15) * t + Math.sin(t * Math.PI) * 1.85;
        basketball.position.set(bx, by, bz);
        basketball.rotation.x -= dt * 10;
      } else if (shotAge <= flightDur + dropDur) {
        const td = (shotAge - flightDur) / dropDur;
        const offsetX = shotMade ? 0 : 0.45 * td;
        const offsetZ = shotMade ? 0.15 * td : 0.65 * td;
        const dropY = Math.max(0.15, rimWorldY - td * td * (rimWorldY - 0.15));
        basketball.position.set(rimWorldX + offsetX, dropY, rimWorldZ + offsetZ);
      } else {
        shotActive = false;
        basketball.position.set(ballHomeX, 0.15, ballHomeZ);
      }
    } else if (!reducedMotion) {
      // Gentle resting court dribble pulse near the key
      basketball.position.set(ballHomeX, 0.15 + Math.abs(Math.sin(nowSec * 2.4)) * 0.06, ballHomeZ);
    }
  }

  function shootBasketball(fromX3d: number, fromZ3d: number) {
    shotCounter += 1;
    const distToRim = Math.hypot(fromX3d - rimWorldX, fromZ3d - rimWorldZ);
    const points: 2 | 3 = distToRim >= 2.2 ? 3 : 2;
    // High-fun 75% swish rate (misses occasionally for authentic court suspense!)
    const made = shotCounter % 4 !== 0;
    shotMade = made;
    shotStreak = made ? shotStreak + 1 : 0;
    shotStartX = fromX3d;
    shotStartZ = fromZ3d;
    shotAge = 0;
    shotActive = true;
    return { made, points, streak: shotStreak };
  }

  return {
    interactables: [courtProxy],
    animate,
    shootBasketball,
  };
}
