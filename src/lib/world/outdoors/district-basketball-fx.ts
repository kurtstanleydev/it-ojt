import type * as THREE from "three";
import type { BasketballLivePose } from "@/lib/world/basketball/kuroko-types";

const MAX_BALL_TRAIL = 12;

interface TrailSample {
  x: number;
  y: number;
  z: number;
  age: number;
  active: boolean;
}

export interface BasketballCourtFxHandles {
  pushTrailPoint: (x: number, y: number, z: number, colorHex: string, strong: boolean) => void;
  clearTrail: () => void;
  updateFx: (
    nowSec: number,
    dt: number,
    reducedMotion: boolean,
    pose: BasketballLivePose | null,
    courtX: number,
    courtZ: number,
  ) => void;
}

/**
 * Zero-allocation 3D NBA × Kuroko Court VFX + Live 2D Man-to-Man Defender:
 * - 1-draw-call InstancedMesh glowing ball afterimage trail
 * - NBA 2K diegetic Player foot ring (style tint + Green Release flash + facing pointer)
 * - NBA 2K Defender contest ring (cool slate -> amber/red under heavy contest)
 * - Articulated rival #7 defender with lateral slide footwork, jump contest & Ankle Breaker drop
 */
export function buildBasketballCourtFx(
  three: typeof THREE,
  parent: THREE.Object3D,
  courtX: number,
  courtZ: number,
): BasketballCourtFxHandles {
  const dummy = new three.Object3D();
  const colorScratch = new three.Color("#38BDF8");

  // 1. Glowing Instanced Ball Afterimage Trail (12 spheres, 1 draw call)
  const trailGeo = new three.SphereGeometry(0.135, 10, 8);
  const trailMat = new three.MeshBasicMaterial({
    color: "#FFFFFF",
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const trailInst = new three.InstancedMesh(trailGeo, trailMat, MAX_BALL_TRAIL);
  trailInst.frustumCulled = false;
  trailInst.count = 0;
  parent.add(trailInst);

  const trailSlots: TrailSample[] = Array.from({ length: MAX_BALL_TRAIL }, () => ({
    x: 0,
    y: 0,
    z: 0,
    age: 1,
    active: false,
  }));
  let trailCursor = 0;
  let trailMaxAge = 0.28;

  // 2. NBA 2K Player Floor Ring + Directional Facing Pointer
  const playerRingGroup = new three.Group();
  playerRingGroup.position.set(courtX, 0.042, courtZ);
  playerRingGroup.visible = false;

  const spotRingMat = new three.MeshBasicMaterial({
    color: "#38BDF8",
    transparent: true,
    opacity: 0.72,
    side: three.DoubleSide,
    depthWrite: false,
  });
  const spotRing = new three.Mesh(new three.RingGeometry(0.39, 0.48, 32), spotRingMat);
  spotRing.rotation.x = -Math.PI / 2;
  playerRingGroup.add(spotRing);

  const pointerMat = new three.MeshBasicMaterial({
    color: "#FFFFFF",
    transparent: true,
    opacity: 0.85,
    side: three.DoubleSide,
    depthWrite: false,
  });
  const facingPointer = new three.Mesh(new three.CircleGeometry(0.12, 3), pointerMat);
  facingPointer.rotation.x = -Math.PI / 2;
  facingPointer.rotation.z = -Math.PI / 2;
  facingPointer.position.set(0, 0.002, 0.56);
  playerRingGroup.add(facingPointer);
  parent.add(playerRingGroup);

  // 3. Defender 2K Contest Ring (glows amber/red as defender crowds shooter)
  const defRingMat = new three.MeshBasicMaterial({
    color: "#94A3B8",
    transparent: true,
    opacity: 0.45,
    side: three.DoubleSide,
    depthWrite: false,
  });
  const defRing = new three.Mesh(new three.RingGeometry(0.36, 0.44, 28), defRingMat);
  defRing.rotation.x = -Math.PI / 2;
  defRing.position.set(courtX, 0.041, courtZ);
  defRing.visible = false;
  parent.add(defRing);

  // 4. Articulated Rival #7 Streetball Defender (hidden outside match mode)
  const defRoot = new three.Group();
  defRoot.visible = false;
  const defBody = new three.Group();
  defRoot.add(defBody);

  const jerseyMat = new three.MeshStandardMaterial({ color: "#1E293B", roughness: 0.72 });
  const trimMat = new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.6 });
  const skinMat = new three.MeshStandardMaterial({ color: "#EBC2A4", roughness: 0.68 });
  const hairMat = new three.MeshStandardMaterial({ color: "#0F172A", roughness: 0.85 });
  const sneakerMat = new three.MeshStandardMaterial({ color: "#DC2626", roughness: 0.55 });

  const defTorso = new three.Mesh(new three.CylinderGeometry(0.21, 0.24, 0.48, 12), jerseyMat);
  defTorso.position.y = 0.64;
  defTorso.castShadow = true;
  defBody.add(defTorso);

  const jerseyStripe = new three.Mesh(new three.CylinderGeometry(0.216, 0.222, 0.08, 12), trimMat);
  jerseyStripe.position.y = 0.74;
  defBody.add(jerseyStripe);

  const defHead = new three.Mesh(new three.SphereGeometry(0.24, 12, 10), skinMat);
  defHead.position.y = 1.08;
  defHead.castShadow = true;
  defBody.add(defHead);

  const defHair = new three.Mesh(
    new three.SphereGeometry(0.252, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  defHair.position.set(0, 1.11, -0.02);
  defBody.add(defHair);

  const defLeftArm = new three.Group();
  defLeftArm.position.set(-0.26, 0.82, 0);
  const armGeo = new three.CapsuleGeometry(0.062, 0.24, 4, 8);
  const lArmMesh = new three.Mesh(armGeo, skinMat);
  lArmMesh.position.y = -0.14;
  defLeftArm.add(lArmMesh);

  const defRightArm = new three.Group();
  defRightArm.position.set(0.26, 0.82, 0);
  const rArmMesh = new three.Mesh(armGeo, skinMat);
  rArmMesh.position.y = -0.14;
  defRightArm.add(rArmMesh);
  defBody.add(defLeftArm, defRightArm);

  const legGeo = new three.CapsuleGeometry(0.075, 0.24, 4, 8);
  const shoeGeo = new three.BoxGeometry(0.14, 0.09, 0.22);
  const defLeftLeg = new three.Group();
  defLeftLeg.position.set(-0.11, 0.36, 0);
  const lLeg = new three.Mesh(legGeo, jerseyMat);
  lLeg.position.y = -0.16;
  const lShoe = new three.Mesh(shoeGeo, sneakerMat);
  lShoe.position.set(0, -0.31, 0.03);
  defLeftLeg.add(lLeg, lShoe);

  const defRightLeg = new three.Group();
  defRightLeg.position.set(0.11, 0.36, 0);
  const rLeg = new three.Mesh(legGeo, jerseyMat);
  rLeg.position.y = -0.16;
  const rShoe = new three.Mesh(shoeGeo, sneakerMat);
  rShoe.position.set(0, -0.31, 0.03);
  defRightLeg.add(rLeg, rShoe);
  defBody.add(defLeftLeg, defRightLeg);

  const stunHalo = new three.Mesh(
    new three.TorusGeometry(0.3, 0.022, 6, 18),
    new three.MeshBasicMaterial({ color: "#FACC15", transparent: true, opacity: 0.9 }),
  );
  stunHalo.rotation.x = Math.PI / 2;
  stunHalo.position.y = 1.48;
  stunHalo.visible = false;
  defBody.add(stunHalo);

  parent.add(defRoot);

  let prevDefX = courtX;
  let prevDefZ = courtZ;
  let lastStunTilt = 0;

  function pushTrailPoint(
    x: number,
    y: number,
    z: number,
    colorHex: string,
    strong: boolean,
  ) {
    colorScratch.set(colorHex);
    trailMaxAge = strong ? 0.36 : 0.22;
    const slot = trailSlots[trailCursor]!;
    trailCursor = (trailCursor + 1) % MAX_BALL_TRAIL;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.age = 0;
    slot.active = true;
  }

  function clearTrail() {
    for (let i = 0; i < MAX_BALL_TRAIL; i += 1) {
      trailSlots[i]!.active = false;
    }
    trailInst.count = 0;
  }

  function updateFx(
    nowSec: number,
    dt: number,
    reducedMotion: boolean,
    pose: BasketballLivePose | null,
    cx: number,
    cz: number,
  ) {
    // 1. Update ball afterimage trail
    let visibleCount = 0;
    for (let i = 0; i < MAX_BALL_TRAIL; i += 1) {
      const s = trailSlots[i]!;
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= trailMaxAge) {
        s.active = false;
        continue;
      }
      const life = 1 - s.age / trailMaxAge;
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(Math.max(0.08, life * 0.92));
      dummy.updateMatrix();
      trailInst.setMatrixAt(visibleCount, dummy.matrix);
      trailInst.setColorAt(visibleCount, colorScratch);
      visibleCount += 1;
    }
    trailInst.count = reducedMotion ? 0 : visibleCount;
    if (trailInst.count > 0) {
      trailInst.instanceMatrix.needsUpdate = true;
      if (trailInst.instanceColor) trailInst.instanceColor.needsUpdate = true;
    }

    // 2. Player 2K Floor Ring + Rival Defender 2D Animation
    if (!pose || !pose.active) {
      playerRingGroup.visible = false;
      defRing.visible = false;
      defRoot.visible = false;
      return;
    }

    const isGreenFlash = pose.greenFlashSec > 0;
    playerRingGroup.visible = true;
    playerRingGroup.position.set(cx + pose.playerDx, 0.042, cz + pose.playerDz);
    playerRingGroup.rotation.y = pose.facingYaw;
    spotRingMat.color.set(isGreenFlash ? "#22C55E" : pose.accentHex);
    pointerMat.color.set(isGreenFlash ? "#86EFAC" : "#FFFFFF");
    const ringPulse = reducedMotion
      ? 1
      : isGreenFlash
        ? 1.18 + Math.sin(nowSec * 24) * 0.08
        : 1 + Math.sin(nowSec * (pose.inZone ? 11 : 4.5)) * (pose.inZone ? 0.12 : 0.04);
    playerRingGroup.scale.setScalar(ringPulse);
    spotRingMat.opacity = isGreenFlash ? 0.95 : pose.inZone ? 0.88 : 0.65;

    defRoot.visible = true;
    const defWorldX = cx + pose.defenderDx;
    const defWorldZ = cz + pose.defenderDz;
    const defSpeed =
      Math.hypot(defWorldX - prevDefX, defWorldZ - prevDefZ) / Math.max(0.008, dt);
    prevDefX = defWorldX;
    prevDefZ = defWorldZ;
    defRoot.position.set(defWorldX, 0.032, defWorldZ);
    defRoot.rotation.y = Math.atan2(
      cx + pose.playerDx - defWorldX,
      cz + pose.playerDz - defWorldZ,
    );

    // Defender contest floor ring
    defRing.visible = !pose.defenderStunned;
    defRing.position.set(defWorldX, 0.041, defWorldZ);
    if (pose.contestLevel > 0.55) {
      defRingMat.color.set("#EF4444");
      defRingMat.opacity = 0.78;
    } else if (pose.contestLevel > 0.25) {
      defRingMat.color.set("#F59E0B");
      defRingMat.opacity = 0.62;
    } else {
      defRingMat.color.set("#94A3B8");
      defRingMat.opacity = 0.32;
    }

    const targetTilt = pose.defenderStunned ? 1 : 0;
    lastStunTilt += (targetTilt - lastStunTilt) * Math.min(1, dt * 12);

    if (lastStunTilt > 0.05) {
      // Dropped to the court on Ankle Breaker
      defBody.position.set(0, -0.26 * lastStunTilt, -0.18 * lastStunTilt);
      defBody.rotation.set(-0.92 * lastStunTilt, 0, 0.26 * lastStunTilt);
      defLeftArm.rotation.set(-0.4, 0, 0.9 * lastStunTilt);
      defRightArm.rotation.set(-0.4, 0, -0.9 * lastStunTilt);
      defLeftLeg.rotation.x = -0.85 * lastStunTilt;
      defRightLeg.rotation.x = -0.55 * lastStunTilt;
      stunHalo.visible = pose.defenderStunned;
      stunHalo.rotation.z = nowSec * 5.2;
    } else {
      stunHalo.visible = false;
      const shuffle = reducedMotion ? 0 : Math.sin(nowSec * 14) * Math.min(1, defSpeed * 0.52);
      const jumpContest = pose.defenderContesting && !reducedMotion ? 0.34 : 0;
      defBody.position.set(0, jumpContest, 0);
      defBody.rotation.set(0.14, 0, shuffle * 0.09);
      defLeftLeg.rotation.x = shuffle * 0.45;
      defRightLeg.rotation.x = -shuffle * 0.45;
      if (pose.defenderContesting) {
        defLeftArm.rotation.set(-Math.PI * 0.92, 0, 0.14);
        defRightArm.rotation.set(-Math.PI * 0.92, 0, -0.14);
      } else {
        defLeftArm.rotation.set(-0.68, 0, 0.78);
        defRightArm.rotation.set(-0.68, 0, -0.78);
      }
    }
  }

  return { pushTrailPoint, clearTrail, updateFx };
}
