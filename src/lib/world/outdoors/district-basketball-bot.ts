import type * as THREE from "three";
import { COURT_RIM_DZ } from "@/lib/world/basketball/kuroko-styles";
import type { BasketballLivePose } from "@/lib/world/basketball/kuroko-types";

export interface BasketballBotRigHandles {
  update: (
    nowSec: number,
    dt: number,
    reducedMotion: boolean,
    pose: BasketballLivePose | null,
    courtX: number,
    courtZ: number,
  ) => void;
}

/**
 * Full articulated 3D Rival #7 Streetball/Miracle Opponent:
 * - Obsidian/crimson jersey, athletic headband, sculpted sneakers
 * - Own Rival Zone Eye-Lightning trails & spinning floor aura
 * - Expressive animations across offense (dribble, crossover, gather, jumper, dunk),
 *   defense (low slide, contest jump/block, steal), and Ankle Breaker tumble!
 */
export function buildBasketballBotRig(
  three: typeof THREE,
  parent: THREE.Object3D,
): BasketballBotRigHandles {
  const root = new three.Group();
  root.visible = false;
  const body = new three.Group();
  root.add(body);

  const jerseyMat = new three.MeshStandardMaterial({ color: "#111827", roughness: 0.68 });
  const accentMat = new three.MeshStandardMaterial({ color: "#EF4444", roughness: 0.55 });
  const trimMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.55 });
  const skinMat = new three.MeshStandardMaterial({ color: "#EBC2A4", roughness: 0.68 });
  const hairMat = new three.MeshStandardMaterial({ color: "#0F172A", roughness: 0.85 });
  const sneakerMat = new three.MeshStandardMaterial({ color: "#EF4444", roughness: 0.5 });

  const torso = new three.Mesh(new three.CylinderGeometry(0.21, 0.24, 0.48, 12), jerseyMat);
  torso.position.y = 0.64;
  torso.castShadow = true;
  body.add(torso);

  const chestStripe = new three.Mesh(new three.CylinderGeometry(0.218, 0.224, 0.09, 12), accentMat);
  chestStripe.position.y = 0.74;
  body.add(chestStripe);

  const collar = new three.Mesh(new three.TorusGeometry(0.14, 0.022, 6, 14), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.88;
  body.add(collar);

  const head = new three.Mesh(new three.SphereGeometry(0.24, 14, 12), skinMat);
  head.position.y = 1.09;
  head.castShadow = true;
  body.add(head);

  const hair = new three.Mesh(
    new three.SphereGeometry(0.252, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hair.position.set(0, 1.12, -0.02);
  body.add(hair);

  // Signature athletic headband
  const headband = new three.Mesh(new three.CylinderGeometry(0.248, 0.248, 0.055, 16, 1, true), trimMat);
  headband.position.y = 1.15;
  body.add(headband);

  // Rival Zone Eye-Lightning streaks (hidden unless Rival enters Zone!)
  const botZoneEyeMat = new three.MeshBasicMaterial({
    color: "#EF4444",
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const botZoneEyes = new three.Group();
  botZoneEyes.visible = false;
  const streakGeo = new three.ConeGeometry(0.022, 0.42, 5);
  for (const sx of [-0.08, 0.08]) {
    const streak = new three.Mesh(streakGeo, botZoneEyeMat);
    streak.position.set(sx, 1.09, -0.02);
    streak.rotation.x = -Math.PI / 2;
    streak.rotation.z = sx < 0 ? 0.24 : -0.24;
    botZoneEyes.add(streak);
  }
  body.add(botZoneEyes);

  // Rival Zone spinning floor aura
  const botAuraMat = new three.MeshBasicMaterial({
    color: "#F97316",
    transparent: true,
    opacity: 0.46,
    side: three.DoubleSide,
    depthWrite: false,
  });
  const botZoneAura = new three.Mesh(new three.CylinderGeometry(0.46, 0.56, 0.45, 18, 1, true), botAuraMat);
  botZoneAura.position.y = 0.24;
  botZoneAura.visible = false;
  root.add(botZoneAura);

  // Arms & legs
  const armGeo = new three.CapsuleGeometry(0.062, 0.24, 4, 8);
  const leftArm = new three.Group();
  leftArm.position.set(-0.26, 0.82, 0);
  const lArmMesh = new three.Mesh(armGeo, skinMat);
  lArmMesh.position.y = -0.14;
  leftArm.add(lArmMesh);

  const rightArm = new three.Group();
  rightArm.position.set(0.26, 0.82, 0);
  const rArmMesh = new three.Mesh(armGeo, skinMat);
  rArmMesh.position.y = -0.14;
  rightArm.add(rArmMesh);
  body.add(leftArm, rightArm);

  const legGeo = new three.CapsuleGeometry(0.075, 0.24, 4, 8);
  const shoeGeo = new three.BoxGeometry(0.14, 0.09, 0.22);
  const leftLeg = new three.Group();
  leftLeg.position.set(-0.11, 0.36, 0);
  const lLeg = new three.Mesh(legGeo, jerseyMat);
  lLeg.position.y = -0.16;
  const lShoe = new three.Mesh(shoeGeo, sneakerMat);
  lShoe.position.set(0, -0.31, 0.03);
  leftLeg.add(lLeg, lShoe);

  const rightLeg = new three.Group();
  rightLeg.position.set(0.11, 0.36, 0);
  const rLeg = new three.Mesh(legGeo, jerseyMat);
  rLeg.position.y = -0.16;
  const rShoe = new three.Mesh(shoeGeo, sneakerMat);
  rShoe.position.set(0, -0.31, 0.03);
  rightLeg.add(rLeg, rShoe);
  body.add(leftLeg, rightLeg);

  const stunHalo = new three.Mesh(
    new three.TorusGeometry(0.3, 0.022, 6, 18),
    new three.MeshBasicMaterial({ color: "#FACC15", transparent: true, opacity: 0.92 }),
  );
  stunHalo.rotation.x = Math.PI / 2;
  stunHalo.position.y = 1.48;
  stunHalo.visible = false;
  body.add(stunHalo);

  parent.add(root);

  let lastStunTilt = 0;

  function update(
    nowSec: number,
    dt: number,
    reducedMotion: boolean,
    pose: BasketballLivePose | null,
    cx: number,
    cz: number,
  ) {
    if (!pose || !pose.active) {
      root.visible = false;
      return;
    }

    root.visible = true;
    let worldX = cx + pose.botDx;
    let worldZ = cz + pose.botDz;
    if (pose.botPhase === "dunk") {
      const rush = Math.sin(Math.min(1, pose.botActionProgress) * Math.PI);
      worldX += (cx - worldX) * rush * 0.9;
      worldZ += (cz + COURT_RIM_DZ + 0.35 - worldZ) * rush * 0.9;
    }
    root.position.set(worldX, 0.032, worldZ);
    root.rotation.y = pose.botYaw;

    // Rival Zone FX
    botZoneEyes.visible = pose.botInZone;
    botZoneAura.visible = pose.botInZone;
    if (pose.botInZone && !reducedMotion) {
      botZoneEyes.scale.set(1.1, 0.9 + Math.abs(Math.sin(nowSec * 28)) * 0.38, 1.1);
      botZoneAura.rotation.y = nowSec * 4.2;
    }

    const targetStun = pose.botPhase === "stunned" ? 1 : 0;
    lastStunTilt += (targetStun - lastStunTilt) * Math.min(1, dt * 12);

    if (lastStunTilt > 0.05) {
      body.position.set(0, -0.26 * lastStunTilt, -0.18 * lastStunTilt);
      body.rotation.set(-0.92 * lastStunTilt, 0, 0.28 * lastStunTilt);
      leftArm.rotation.set(-0.4, 0, 0.92 * lastStunTilt);
      rightArm.rotation.set(-0.4, 0, -0.92 * lastStunTilt);
      leftLeg.rotation.x = -0.85 * lastStunTilt;
      rightLeg.rotation.x = -0.55 * lastStunTilt;
      stunHalo.visible = pose.botPhase === "stunned";
      stunHalo.rotation.z = nowSec * 5.2;
      return;
    }
    stunHalo.visible = false;

    const speed = Math.min(1.3, Math.hypot(pose.botVx, pose.botVz) / 3.4);
    const p = pose.botActionProgress;

    if (pose.botPhase === "dunk") {
      const lift = reducedMotion ? 0.85 : Math.sin(Math.min(1, p) * Math.PI) * 1.85;
      const slam = p > 0.56 ? Math.min(1, (p - 0.56) * 2.5) : 0;
      body.position.set(0, lift, 0);
      body.rotation.set(0.25 + slam * 0.25, -0.2, 0);
      leftLeg.rotation.x = -0.58;
      rightLeg.rotation.x = 0.48;
      rightArm.rotation.set(-Math.PI * 1.15 + slam * 2.0, 0, -0.16);
      leftArm.rotation.set(-0.55, 0, 0.65);
    } else if (pose.botPhase === "charge") {
      body.position.set(0, -0.1 + p * 0.16, 0);
      body.rotation.set(0.14 - p * 0.18, -0.12, 0);
      leftLeg.rotation.x = -0.24;
      rightLeg.rotation.x = 0.24;
      rightArm.rotation.set(-1.3 - p * 1.25, 0, 0.14);
      leftArm.rotation.set(-1.15 - p * 1.0, 0, -0.2);
    } else if (pose.botPhase === "release") {
      const lift = reducedMotion ? 0.3 : Math.sin(Math.min(1, p) * Math.PI) * 0.72;
      body.position.set(0, lift, 0);
      body.rotation.set(-0.08 * lift, 0, 0);
      leftLeg.rotation.x = 0.15;
      rightLeg.rotation.x = -0.18;
      rightArm.rotation.set(-Math.PI * 0.96, 0, 0.06);
      leftArm.rotation.set(-Math.PI * 0.76, 0, -0.12);
    } else if (pose.botPhase === "block") {
      const lift = reducedMotion ? 0.35 : Math.sin(Math.min(1, p) * Math.PI) * 0.95;
      body.position.set(0, lift, 0);
      body.rotation.set(-0.1, 0, 0);
      leftLeg.rotation.x = 0.2;
      rightLeg.rotation.x = -0.2;
      leftArm.rotation.set(-Math.PI * 1.0, 0, 0.14);
      rightArm.rotation.set(-Math.PI * 1.0, 0, -0.14);
    } else if (pose.botPhase === "crossover") {
      const snap = Math.sin(Math.min(1, p) * Math.PI);
      body.position.set(0, -0.12 * snap, 0);
      body.rotation.set(0.28, pose.botDribbleHand * 0.35 * snap, -pose.botDribbleHand * 0.3 * snap);
      leftLeg.rotation.x = -0.48 * snap;
      rightLeg.rotation.x = 0.48 * snap;
      rightArm.rotation.set(-0.9, 0, 0.45 * snap);
      leftArm.rotation.set(-0.7, 0, -0.45 * snap);
    } else if (pose.botPhase === "dribble") {
      const beat = reducedMotion ? 0.4 : Math.sin(nowSec * (8.4 + speed * 4.8));
      const stride = reducedMotion ? 0 : Math.sin(nowSec * (9.5 + speed * 5.2)) * Math.min(1, speed);
      const bank = Math.max(-0.24, Math.min(0.24, -pose.botVx * 0.055));
      body.position.set(0, -0.06 + Math.abs(stride) * 0.072, 0);
      body.rotation.set(0.13 + speed * 0.22, -pose.botDribbleHand * 0.12, bank);
      leftLeg.rotation.x = speed > 0.08 ? stride * 0.7 : -0.18;
      rightLeg.rotation.x = speed > 0.08 ? -stride * 0.7 : 0.18;
      const dArm = pose.botDribbleHand === 1 ? rightArm : leftArm;
      const gArm = pose.botDribbleHand === 1 ? leftArm : rightArm;
      dArm.rotation.set(-0.92 + beat * 0.42, 0, -0.18 * pose.botDribbleHand);
      gArm.rotation.set(-0.68 - Math.abs(stride) * 0.14, 0, 0.56 * pose.botDribbleHand);
    } else {
      // Active NBA defensive stance, lateral slide & active hand-check waves
      const shuffle = reducedMotion ? 0 : Math.sin(nowSec * 14) * Math.min(1, speed * 0.95 + 0.14);
      const handWave = reducedMotion ? 0 : Math.sin(nowSec * 7.8) * 0.24;
      body.position.set(0, -0.11 + Math.abs(shuffle) * 0.03, 0);
      body.rotation.set(0.21, 0, shuffle * 0.11);
      leftLeg.rotation.x = shuffle * 0.52;
      rightLeg.rotation.x = -shuffle * 0.52;
      leftArm.rotation.set(-0.92 + handWave, 0, 0.92);
      rightArm.rotation.set(-0.7 - handWave, 0, -0.92);
    }
  }

  return { update };
}
