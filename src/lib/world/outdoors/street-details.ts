import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { isLowQuality } from "@/lib/world/graphics-profile";
import {
  PORCH_FLOOR_Y,
  STUDIO_OX,
  STUDIO_OY,
  VINTAGE_LAMP_COORDS,
  WISHING_POND_POS,
} from "@/lib/world/layout";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createSoftRadialTexture } from "@/lib/world/three-textures";
import type { HitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface StreetDetailsHandles {
  interactables: THREE.Object3D[];
  setMailboxUnread: (hasUnread: boolean) => void;
  setQuality: (quality: WorldGraphicsQuality) => void;
  applySky: (sky: SkyPalette) => void;
  animate: (nowSec: number, reducedMotion: boolean) => void;
}

/**
 * Builds front studio porch, slatted park benches, interactive studio mailbox,
 * and 12 instanced ornate cast-iron vintage street lamps with warm glow pools.
 */
export function buildStreetDetails(
  three: typeof THREE,
  parent: THREE.Object3D,
  dummy: THREE.Object3D,
  proxyKit: HitProxyKit,
): StreetDetailsHandles {
  const interactables: THREE.Object3D[] = [];

  // Wooden Front Porch
  const porch = new three.Mesh(
    new three.BoxGeometry(7.1, PORCH_FLOOR_Y, 1.75),
    new three.MeshLambertMaterial({ color: "#C89362" }),
  );
  porch.position.set(to3dX(900 + STUDIO_OX), PORCH_FLOOR_Y * 0.5, to3dZ(626 + STUDIO_OY));
  porch.receiveShadow = true;
  porch.userData.isFloor = true;
  parent.add(porch);

  // 3. Upgraded Slatted Park Benches + Interactive Animal Crossing Studio Mailbox
  const benchMat = new three.MeshLambertMaterial({ color: "#A97449" });
  const ironMat = new three.MeshLambertMaterial({ color: "#273345" });
  const benchLegGeo = new three.BoxGeometry(0.095, 0.55, 0.475);
  const benchSeatGeo = softBox(three, 1.78, 0.08, 0.52, 0.032);
  const benchSlatGeo = softBox(three, 1.78, 0.16, 0.07, 0.028);
  const benchArmGeo = new three.BoxGeometry(0.08, 0.07, 0.5);
  const benchesGroup = new three.Group();
  for (const [bx, bz, rot] of [
    [to3dX(WISHING_POND_POS.x - 185), to3dZ(WISHING_POND_POS.y), Math.PI / 2],
    [to3dX(WISHING_POND_POS.x + 185), to3dZ(WISHING_POND_POS.y), -Math.PI / 2],
  ] as const) {
    const bg = new three.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = rot;
    for (const lx of [-0.76, 0.76]) {
      const leg = new three.Mesh(benchLegGeo, ironMat);
      leg.position.set(lx, 0.275, 0);
      leg.castShadow = true;
      bg.add(leg);
      const arm = new three.Mesh(benchArmGeo, ironMat);
      arm.position.set(lx, 0.56, 0);
      bg.add(arm);
    }
    const seat = new three.Mesh(benchSeatGeo, benchMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    bg.add(seat);
    for (const sy of [0.6, 0.8]) {
      const slat = new three.Mesh(benchSlatGeo, benchMat);
      slat.position.set(0, sy, -0.24);
      slat.castShadow = true;
      bg.add(slat);
    }
    benchesGroup.add(bg);
  }
  parent.add(benchesGroup);
  optimizeStaticSubtree(three, benchesGroup, { disposeReplaced: false });

  const mailboxX = to3dX(1042 + STUDIO_OX);
  const mailboxZ = to3dZ(634 + STUDIO_OY);
  const mailbox = new three.Group();
  mailbox.position.set(mailboxX, 0, mailboxZ);
  const mbPost = new three.Mesh(new three.CylinderGeometry(0.06, 0.075, 1.15, 8), benchMat);
  mbPost.position.y = 0.58;
  mbPost.castShadow = true;
  mailbox.add(mbPost);
  const mbBlueMat = new three.MeshLambertMaterial({ color: "#3B82F6" });
  const mbBox = new three.Mesh(new three.BoxGeometry(0.42, 0.24, 0.58), mbBlueMat);
  mbBox.position.y = 1.2;
  mbBox.castShadow = true;
  mailbox.add(mbBox);
  const mbTop = new three.Mesh(new three.CylinderGeometry(0.21, 0.21, 0.58, 12), mbBlueMat);
  mbTop.rotation.x = Math.PI / 2;
  mbTop.position.y = 1.32;
  mailbox.add(mbTop);
  const mailboxFlagPivot = new three.Group();
  mailboxFlagPivot.position.set(0.23, 1.24, 0.06);
  const mbFlag = new three.Mesh(
    new three.BoxGeometry(0.04, 0.3, 0.14),
    new three.MeshLambertMaterial({ color: "#EF4444" }),
  );
  mbFlag.position.set(0.01, 0.15, 0);
  mailboxFlagPivot.add(mbFlag);
  mailboxFlagPivot.rotation.x = -Math.PI * 0.5;
  mailbox.add(mailboxFlagPivot);

  const mailboxAlertOrb = new three.Mesh(
    new three.OctahedronGeometry(0.14, 0),
    new three.MeshBasicMaterial({ color: "#FACC15" }),
  );
  mailboxAlertOrb.position.set(0, 1.76, 0);
  mailboxAlertOrb.visible = false;
  mailbox.add(mailboxAlertOrb);
  parent.add(mailbox);
  optimizeStaticSubtree(three, mailbox, {
    liveRoots: new Set<THREE.Object3D>([mailboxFlagPivot, mailboxAlertOrb]),
    disposeReplaced: true,
    ownerRootForDispose: mailbox,
  });

  const mailboxProxy = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "mailbox",
    1.3,
    1.9,
    1.3,
    mailboxX,
    0.95,
    mailboxZ,
  );
  parent.add(mailboxProxy);
  interactables.push(mailboxProxy);

  // 6. Ornate Cast-Iron Vintage Park Lanterns (5 InstancedMeshes, 1:1 shared with `layout-colliders.ts`)
  const lanternCoords: ReadonlyArray<[number, number]> = VINTAGE_LAMP_COORDS.map((l) => [
    to3dX(l.x),
    to3dZ(l.y),
  ]);
  const lampBaseInst = new three.InstancedMesh(
    turnedProfile(three, [
      [0.205, -0.16], [0.205, -0.08], [0.145, -0.06], [0.12, 0.12], [0.096, 0.16],
    ], 8),
    ironMat,
    lanternCoords.length,
  );
  const postInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.06, 0.095, 2.05, 8),
    ironMat,
    lanternCoords.length,
  );
  postInst.castShadow = true;

  const lanternBulbMat = new three.MeshStandardMaterial({
    color: "#FFF6D6",
    emissive: "#FFCA6B",
    emissiveIntensity: 1.0,
    roughness: 0.25,
  });
  const bulbInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.22, 0.16, 0.36, 6),
    lanternBulbMat,
    lanternCoords.length,
  );
  const lampCapInst = new three.InstancedMesh(
    turnedProfile(three, [
      [0.15, -0.12], [0.3, -0.12], [0.3, -0.085], [0.116, 0.032],
      [0.042, 0.074], [0.05, 0.13], [0, 0.21],
    ], 6),
    ironMat,
    lanternCoords.length,
  );

  const warmGlowTex = createSoftRadialTexture(
    three,
    "rgba(255, 214, 128, 0.55)",
    "rgba(255, 214, 128, 0)",
  );
  const lampGlowPoolMat = new three.MeshBasicMaterial({
    map: warmGlowTex,
    transparent: true,
    opacity: 0.15,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const glowPoolInst = new three.InstancedMesh(
    new three.PlaneGeometry(4.4, 4.4),
    lampGlowPoolMat,
    lanternCoords.length,
  );
  // Fake selective emissive bloom halo around lantern bulbs (1 draw, balanced/high only, preserves MSAA)
  const bulbHaloMat = new three.MeshBasicMaterial({
    map: warmGlowTex,
    transparent: true,
    opacity: 0,
    blending: three.AdditiveBlending,
    depthWrite: false,
    side: three.DoubleSide,
  });
  const bulbHaloGeo = new three.PlaneGeometry(1.34, 1.34);
  const bulbHaloInst = new three.InstancedMesh(bulbHaloGeo, bulbHaloMat, lanternCoords.length * 2);

  lanternCoords.forEach(([lx, lz], idx) => {
    dummy.position.set(lx, 0.16, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    lampBaseInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 1.24, lz);
    dummy.updateMatrix();
    postInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 2.4, lz);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 2.68, lz);
    dummy.updateMatrix();
    lampCapInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 0.042, lz);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    glowPoolInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 2.4, lz);
    dummy.rotation.set(0, Math.PI * 0.25, 0);
    dummy.updateMatrix();
    bulbHaloInst.setMatrixAt(idx * 2, dummy.matrix);
    dummy.rotation.set(0, -Math.PI * 0.25, 0);
    dummy.updateMatrix();
    bulbHaloInst.setMatrixAt(idx * 2 + 1, dummy.matrix);
  });
  dummy.rotation.set(0, 0, 0);
  lampBaseInst.instanceMatrix.needsUpdate = true;
  postInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  lampCapInst.instanceMatrix.needsUpdate = true;
  glowPoolInst.instanceMatrix.needsUpdate = true;
  bulbHaloInst.instanceMatrix.needsUpdate = true;
  for (const inst of [lampBaseInst, postInst, bulbInst, lampCapInst, glowPoolInst, bulbHaloInst]) {
    inst.frustumCulled = false;
  }
  parent.add(lampBaseInst, postInst, bulbInst, lampCapInst, glowPoolInst, bulbHaloInst);

  let mailboxHasUnread = false;
  let halosEnabled = true;

  function setMailboxUnread(hasUnread: boolean) {
    mailboxHasUnread = hasUnread;
    mailboxFlagPivot.rotation.x = hasUnread ? 0 : -Math.PI * 0.5;
    mailboxAlertOrb.visible = hasUnread;
  }

  function setQuality(quality: WorldGraphicsQuality) {
    halosEnabled = !isLowQuality(quality);
    bulbHaloInst.visible = halosEnabled && bulbHaloMat.opacity > 0.01;
  }

  function applySky(sky: SkyPalette) {
    lanternBulbMat.emissiveIntensity = sky.isNight
      ? 1.9
      : Math.max(0.2, sky.lanternIntensity);
    lampGlowPoolMat.opacity = sky.isNight ? 0.62 : sky.phase === "uwian" ? 0.34 : 0;
    glowPoolInst.visible = lampGlowPoolMat.opacity > 0.01;
    bulbHaloMat.opacity = sky.isNight ? 0.48 : sky.phase === "uwian" ? 0.24 : 0;
    bulbHaloInst.visible = halosEnabled && bulbHaloMat.opacity > 0.01;
  }

  function animate(nowSec: number, reducedMotion: boolean) {
    if (mailboxHasUnread && !reducedMotion) {
      mailboxAlertOrb.position.y = 1.76 + Math.sin(nowSec * 3.8) * 0.09;
      mailboxAlertOrb.rotation.y = nowSec * 2.2;
    }
  }

  return {
    interactables,
    setMailboxUnread,
    setQuality,
    applySky,
    animate,
  };
}
