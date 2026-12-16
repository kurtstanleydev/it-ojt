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
import { enableInstancedFrustumCulling, type HitProxyKit } from "@/lib/world/three-utils";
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

  // 3. Upgraded Slatted Park Benches (cast-iron scrolled armrests + 3-plank seats/backs) + Interactive Mailbox
  const benchMat = new three.MeshLambertMaterial({ color: "#A97449" });
  const ironMat = new three.MeshLambertMaterial({ color: "#273345" });
  const benchLegGeo = new three.BoxGeometry(0.075, 0.44, 0.08);
  const seatPlankGeo = softBox(three, 1.82, 0.048, 0.145, 0.016);
  const backPlankGeo = softBox(three, 1.82, 0.125, 0.048, 0.016);
  const armScrollGeo = new three.TorusGeometry(0.11, 0.026, 6, 12, Math.PI * 1.15);
  const benchesGroup = new three.Group();
  for (const [bx, bz, rot] of [
    [to3dX(WISHING_POND_POS.x - 185), to3dZ(WISHING_POND_POS.y), Math.PI / 2],
    [to3dX(WISHING_POND_POS.x + 185), to3dZ(WISHING_POND_POS.y), -Math.PI / 2],
  ] as const) {
    const bg = new three.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = rot;
    for (const lx of [-0.76, 0.76]) {
      // Front & rear sculpted cast-iron legs + side cross-bar + curved scrolled armrests
      for (const lz of [-0.21, 0.19]) {
        const leg = new three.Mesh(benchLegGeo, ironMat);
        leg.position.set(lx, 0.22, lz);
        leg.rotation.x = lz < 0 ? -0.1 : 0.1;
        leg.castShadow = true;
        bg.add(leg);
      }
      const backStanchion = new three.Mesh(new three.BoxGeometry(0.06, 0.56, 0.065), ironMat);
      backStanchion.position.set(lx, 0.66, -0.25);
      backStanchion.rotation.x = -0.14;
      const sideBar = new three.Mesh(new three.BoxGeometry(0.06, 0.055, 0.48), ironMat);
      sideBar.position.set(lx, 0.39, -0.01);
      const armTop = new three.Mesh(new three.BoxGeometry(0.06, 0.045, 0.44), ironMat);
      armTop.position.set(lx, 0.59, -0.02);
      const armScroll = new three.Mesh(armScrollGeo, ironMat);
      armScroll.rotation.y = Math.PI / 2;
      armScroll.position.set(lx, 0.49, 0.18);
      bg.add(backStanchion, sideBar, armTop, armScroll);
    }
    const tieRod = new three.Mesh(new three.CylinderGeometry(0.02, 0.02, 1.54, 6), ironMat);
    tieRod.rotation.z = Math.PI / 2;
    tieRod.position.set(0, 0.24, -0.04);
    bg.add(tieRod);
    // 3 individual wooden seat planks + 3 tilted backrest slats
    for (const sz of [-0.15, 0.01, 0.17]) {
      const plank = new three.Mesh(seatPlankGeo, benchMat);
      plank.position.set(0, 0.43, sz);
      plank.castShadow = sz === 0.01;
      bg.add(plank);
    }
    for (const [sy, sz] of [[0.58, -0.22], [0.73, -0.245], [0.88, -0.27]] as const) {
      const slat = new three.Mesh(backPlankGeo, benchMat);
      slat.position.set(0, sy, sz);
      slat.rotation.x = -0.14;
      slat.castShadow = sy === 0.73;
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
  // Sculpted pedestal collar plinth, post, decorative corbel bracket, mail door & pull knob
  const mbPedestal = new three.Mesh(
    turnedProfile(three, [[0.14, 0], [0.14, 0.07], [0.105, 0.11], [0.08, 0.18]], 8),
    benchMat,
  );
  const mbPost = new three.Mesh(new three.CylinderGeometry(0.06, 0.075, 1.12, 8), benchMat);
  mbPost.position.y = 0.6;
  mbPost.castShadow = true;
  const mbCorbel = new three.Mesh(softBox(three, 0.16, 0.08, 0.42, 0.02), benchMat);
  mbCorbel.position.set(0, 1.07, 0);
  const mbBlueMat = new three.MeshLambertMaterial({ color: "#3B82F6" });
  const mbTrimMat = new three.MeshLambertMaterial({ color: "#E2E8F0" });
  const mbBox = new three.Mesh(new three.BoxGeometry(0.42, 0.24, 0.58), mbBlueMat);
  mbBox.position.y = 1.2;
  mbBox.castShadow = true;
  const mbTop = new three.Mesh(new three.CylinderGeometry(0.21, 0.21, 0.58, 12), mbBlueMat);
  mbTop.rotation.x = Math.PI / 2;
  mbTop.position.y = 1.32;
  const mbDoorTrim = new three.Mesh(new three.BoxGeometry(0.44, 0.04, 0.04), mbTrimMat);
  mbDoorTrim.position.set(0, 1.1, 0.295);
  const mbKnob = new three.Mesh(new three.SphereGeometry(0.032, 7, 6), mbTrimMat);
  mbKnob.position.set(0, 1.38, 0.305);
  mailbox.add(mbPedestal, mbPost, mbCorbel, mbBox, mbTop, mbDoorTrim, mbKnob);

  // Sculpted L-shaped signal flag + pivot boss
  const mailboxFlagPivot = new three.Group();
  mailboxFlagPivot.position.set(0.23, 1.24, 0.06);
  const mbRedMat = new three.MeshLambertMaterial({ color: "#EF4444" });
  const mbFlagBoss = new three.Mesh(new three.CylinderGeometry(0.026, 0.026, 0.04, 6), mbTrimMat);
  mbFlagBoss.rotation.z = Math.PI / 2;
  const mbFlagArm = new three.Mesh(new three.BoxGeometry(0.032, 0.28, 0.042), mbRedMat);
  mbFlagArm.position.set(0.014, 0.14, 0);
  const mbFlagPennant = new three.Mesh(new three.BoxGeometry(0.036, 0.11, 0.13), mbRedMat);
  mbFlagPennant.position.set(0.014, 0.25, 0.065);
  mailboxFlagPivot.add(mbFlagBoss, mbFlagArm, mbFlagPennant);
  optimizeStaticSubtree(three, mailboxFlagPivot, { keepRootDynamic: true, disposeReplaced: false });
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

  // 6. Ornate Cast-Iron Vintage Park Lanterns (merged 1-draw iron housing w/ scrollwork brackets & finial!)
  const lanternCoords: ReadonlyArray<[number, number]> = VINTAGE_LAMP_COORDS.map((l) => [
    to3dX(l.x),
    to3dZ(l.y),
  ]);
  // Build one ornate template lamp (base + post + mid-collar + 4 scrollwork brackets + cage mullions + finial cap)
  // and collapse into 1 single InstancedMesh -> saves 2 full draw calls while upgrading silhouette 3x!
  const lampTpl = new three.Group();
  const tplBase = new three.Mesh(
    turnedProfile(three, [[0.21, 0], [0.21, 0.08], [0.15, 0.11], [0.125, 0.28], [0.095, 0.34]], 8),
    ironMat,
  );
  const tplPost = new three.Mesh(new three.CylinderGeometry(0.058, 0.094, 2.02, 8), ironMat);
  tplPost.position.y = 1.25;
  const tplCollar = new three.Mesh(new three.TorusGeometry(0.095, 0.025, 5, 10), ironMat);
  tplCollar.rotation.x = Math.PI / 2;
  tplCollar.position.y = 2.16;
  const tplCap = new three.Mesh(
    turnedProfile(three, [
      [0.16, 2.56], [0.32, 2.56], [0.32, 2.6], [0.12, 2.72],
      [0.045, 2.77], [0.058, 2.83], [0.022, 2.88], [0, 2.96],
    ], 6),
    ironMat,
  );
  lampTpl.add(tplBase, tplPost, tplCollar, tplCap);
  // 4 ornate scrollwork mounting brackets beneath lantern + 4 corner lantern cage ribs
  for (let b = 0; b < 4; b += 1) {
    const ba = (Math.PI * 2 * b) / 4 + Math.PI / 4;
    const scroll = new three.Mesh(new three.TorusGeometry(0.11, 0.018, 5, 10, Math.PI * 1.15), ironMat);
    scroll.position.set(Math.cos(ba) * 0.14, 2.12, Math.sin(ba) * 0.14);
    scroll.rotation.set(0, -ba, -0.35);
    const rib = new three.Mesh(new three.CylinderGeometry(0.014, 0.014, 0.4, 5), ironMat);
    rib.position.set(Math.cos(ba) * 0.2, 2.4, Math.sin(ba) * 0.2);
    rib.rotation.set(Math.sin(ba) * -0.14, 0, Math.cos(ba) * 0.14);
    lampTpl.add(scroll, rib);
  }
  optimizeStaticSubtree(three, lampTpl, { mergeVertexColors: false, disposeReplaced: true });
  const lampIronMesh = lampTpl.children[0] as THREE.Mesh;
  const lampIronInst = new three.InstancedMesh(lampIronMesh.geometry, ironMat, lanternCoords.length);
  lampIronInst.castShadow = true;

  const lanternBulbMat = new three.MeshStandardMaterial({
    color: "#FFF6D6",
    emissive: "#FFCA6B",
    emissiveIntensity: 1.0,
    roughness: 0.25,
  });
  const bulbInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.21, 0.155, 0.35, 6),
    lanternBulbMat,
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
    dummy.position.set(lx, 0, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    lampIronInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 2.4, lz);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(idx, dummy.matrix);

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
  for (const inst of [lampIronInst, bulbInst, glowPoolInst, bulbHaloInst]) {
    inst.instanceMatrix.needsUpdate = true;
    enableInstancedFrustumCulling(inst);
  }
  parent.add(lampIronInst, bulbInst, glowPoolInst, bulbHaloInst);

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
