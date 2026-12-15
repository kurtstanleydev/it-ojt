import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import {
  BAHAY_KUBO_SPECS,
  BAMBOO_PAPAG_POS,
  BARANGAY_ARCH_POS,
  SORBETES_CART_POS,
} from "@/lib/world/outdoors/filipino-acnh-anchors";
import {
  buildFilipinoAcnhFlora,
  createCapizWindowTexture,
  createNipaThatchTexture,
  createSawaliWallTexture,
  type SteppingStoneSpec,
} from "@/lib/world/outdoors/filipino-acnh-flora";
import { createMiniSignTexture } from "@/lib/world/outdoors/district-shared";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createSoftRadialTexture } from "@/lib/world/three-textures";
import { makeFrontSignBox } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface FilipinoAcnhVillageHandles {
  applySky: (sky: SkyPalette) => void;
  setQuality: (quality: WorldGraphicsQuality) => void;
  animate: (nowSec: number, quality: WorldGraphicsQuality, reducedMotion: boolean) => void;
}

/**
 * Builds the signature Philippine Animal Crossing Barangay environment:
 * - Barangay Welcome Archway ("BRGY. OJT ISLAND · MALIGAYANG PAGDATING") w/ hanging Capiz Parol
 * - 4 Bahay Kubo bamboo & nipa-thatch cottages with glowing capiz windows & gumamela pots
 * - Iconic Sorbetes ("Dirty Ice Cream") & Halo-Halo Cart + Bamboo Papag Rest Pavilion
 * - Delegates instanced stepping stones, Narra/Banaba/Mango trees, Banana plants & Fiesta Banderitas
 *   to `buildFilipinoAcnhFlora` for zero-drift modularity and minimal draw calls.
 */
export function buildFilipinoAcnhVillage(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  dummy: THREE.Object3D,
  anisotropy: number,
): FilipinoAcnhVillageHandles {
  const villageRoot = new three.Group();
  parent.add(villageRoot);

  const bambooMat = new three.MeshLambertMaterial({ color: "#CFA45E" });
  const darkBambooMat = new three.MeshLambertMaterial({ color: "#8B5E34" });
  const stoneBaseMat = new three.MeshLambertMaterial({ color: "#E7DEC8" });
  const sawaliMat = new three.MeshLambertMaterial({ map: createSawaliWallTexture(three, anisotropy) });
  const nipaMat = new three.MeshLambertMaterial({ map: createNipaThatchTexture(three, anisotropy) });
  const capizWinMat = new three.MeshStandardMaterial({
    map: createCapizWindowTexture(three, anisotropy),
    emissive: "#FFD984",
    emissiveIntensity: 0.28,
    roughness: 0.35,
  });
  const parolGlowMat = new three.MeshStandardMaterial({
    color: "#FFFDF5",
    emissive: "#FACC15",
    emissiveIntensity: 0.55,
    roughness: 0.22,
  });
  const parolRedMat = new three.MeshStandardMaterial({
    color: "#FB7185",
    emissive: "#F43F5E",
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const leafGreenMat = new three.MeshLambertMaterial({ color: "#3DA35D" });
  const terracottaMat = new three.MeshLambertMaterial({ color: "#D97757" });

  // Traditional Philippine 5-point Capiz Parol Star Lantern helper
  const parolPivots: THREE.Group[] = [];
  const starGeo = new three.OctahedronGeometry(0.22, 0);
  const tailGeo = new three.BoxGeometry(0.05, 0.22, 0.02);
  const addParol = (target: THREE.Object3D, x: number, y: number, z: number, scale = 1) => {
    const pivot = new three.Group();
    pivot.position.set(x, y, z);
    pivot.scale.setScalar(scale);
    const ring = new three.Mesh(new three.TorusGeometry(0.26, 0.026, 6, 14), bambooMat);
    const starA = new three.Mesh(starGeo, parolGlowMat);
    starA.scale.set(1, 1, 0.32);
    const starB = new three.Mesh(starGeo, parolRedMat);
    starB.rotation.z = Math.PI / 4;
    starB.scale.set(0.86, 0.86, 0.26);
    for (const tx of [-0.08, 0.08]) {
      const tail = new three.Mesh(tailGeo, parolRedMat);
      tail.position.set(tx, -0.32, 0);
      tail.rotation.z = tx < 0 ? 0.14 : -0.14;
      pivot.add(tail);
    }
    pivot.add(ring, starA, starB);
    target.add(pivot);
    parolPivots.push(pivot);
  };

  // 1. BARANGAY WELCOME ARCHWAY ("BRGY. OJT ISLAND · MALIGAYANG PAGDATING")
  const archGroup = new three.Group();
  const archZ = to3dZ(BARANGAY_ARCH_POS.y);
  const archLeftX = to3dX(BARANGAY_ARCH_POS.leftX);
  const archRightX = to3dX(BARANGAY_ARCH_POS.rightX);
  const archCx = to3dX(BARANGAY_ARCH_POS.centerX);
  const archSpanW = archRightX - archLeftX;

  for (const px of [archLeftX, archRightX] as const) {
    const plinth = new three.Mesh(new three.BoxGeometry(0.56, 0.42, 0.56), stoneBaseMat);
    plinth.position.set(px, 0.21, archZ);
    plinth.castShadow = true;
    archGroup.add(plinth);
    for (const ox of [-0.1, 0.1]) {
      const pole = new three.Mesh(new three.CylinderGeometry(0.085, 0.1, 3.25, 8), bambooMat);
      pole.position.set(px + ox, 1.98, archZ);
      pole.castShadow = true;
      archGroup.add(pole);
    }
    for (const ry of [1.1, 2.2, 3.1]) {
      const lash = new three.Mesh(new three.TorusGeometry(0.18, 0.028, 6, 12), darkBambooMat);
      lash.rotation.x = Math.PI / 2;
      lash.position.set(px, ry, archZ);
      archGroup.add(lash);
    }
    const pot = new three.Mesh(new three.CylinderGeometry(0.24, 0.18, 0.3, 10), terracottaMat);
    pot.position.set(px + (px < archCx ? -0.45 : 0.45), 0.15, archZ);
    const bush = new three.Mesh(new three.SphereGeometry(0.24, 8, 7), leafGreenMat);
    bush.position.set(px + (px < archCx ? -0.45 : 0.45), 0.38, archZ);
    archGroup.add(pot, bush);
  }
  const archLint = new three.Mesh(new three.BoxGeometry(archSpanW + 0.9, 0.22, 0.34), darkBambooMat);
  archLint.position.set(archCx, 3.55, archZ);
  archLint.castShadow = true;
  archGroup.add(archLint);
  const archRoof = new three.Mesh(new three.BoxGeometry(archSpanW + 1.4, 0.16, 0.95), nipaMat);
  archRoof.position.set(archCx, 3.84, archZ);
  archRoof.castShadow = true;
  archGroup.add(archRoof);
  const archSignTex = createMiniSignTexture(
    three,
    "BRGY. OJT ISLAND",
    "MALIGAYANG PAGDATING",
    "#FFF8E7",
    "#B45309",
    anisotropy,
  );
  const archSign = makeFrontSignBox(three, 4.15, 0.72, 0.12, archSignTex, darkBambooMat, 0.26);
  archSign.position.set(archCx, 3.45, archZ + 0.22);
  archGroup.add(archSign);
  addParol(villageRoot, archLeftX + 0.75, 3.05, archZ + 0.12, 0.85);
  addParol(villageRoot, archRightX - 0.75, 3.05, archZ + 0.12, 0.85);
  villageRoot.add(archGroup);

  // 2. FOUR COZY ANIMAL CROSSING BAHAY KUBO NIPA COTTAGES
  const aoTex = createSoftRadialTexture(three, "rgba(26, 46, 22, 0.42)", "rgba(26, 46, 22, 0)");
  const aoMat = new three.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false });
  const stepStones: SteppingStoneSpec[] = [];

  for (const k of BAHAY_KUBO_SPECS) {
    const kg = new three.Group();
    const kx = to3dX(k.x);
    const kz = to3dZ(k.y);
    kg.position.set(kx, 0, kz);
    kg.rotation.y = k.rotY;

    const ao = new three.Mesh(new three.PlaneGeometry(4.4, 3.9), aoMat);
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.016;
    kg.add(ao);

    const trimMat = new three.MeshLambertMaterial({ color: k.trimColor });
    const bloomMat = new three.MeshLambertMaterial({ color: k.flowerColor });

    // Bamboo stilts (silong) + slatted under-skirt
    for (const [sx, sz] of [[-1.35, -1.05], [1.35, -1.05], [-1.35, 1.05], [1.35, 1.05]] as const) {
      const stilt = new three.Mesh(new three.CylinderGeometry(0.11, 0.13, 0.78, 8), darkBambooMat);
      stilt.position.set(sx, 0.39, sz);
      stilt.castShadow = true;
      kg.add(stilt);
    }
    const silongSkirt = new three.Mesh(new three.BoxGeometry(2.52, 0.46, 1.92), darkBambooMat);
    silongSkirt.position.set(0, 0.32, 0);
    kg.add(silongSkirt);

    // Raised bamboo floor deck + front balcony verandah
    const deck = new three.Mesh(new three.BoxGeometry(3.25, 0.14, 2.75), bambooMat);
    deck.position.set(0, 0.76, 0.06);
    deck.castShadow = true;
    deck.receiveShadow = true;
    kg.add(deck);

    // Sawali woven cottage cabin + painted door + glowing capiz windows
    const cabin = new three.Mesh(new three.BoxGeometry(2.76, 1.56, 2.08), sawaliMat);
    cabin.position.set(0, 1.6, -0.14);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    kg.add(cabin);

    const door = new three.Mesh(new three.BoxGeometry(0.72, 1.24, 0.08), trimMat);
    door.position.set(-0.52, 1.44, 0.91);
    kg.add(door);
    const knob = new three.Mesh(new three.SphereGeometry(0.045, 7, 6), parolGlowMat);
    knob.position.set(-0.28, 1.42, 0.96);
    kg.add(knob);

    const frontWin = new three.Mesh(new three.BoxGeometry(0.86, 0.68, 0.08), capizWinMat);
    frontWin.position.set(0.56, 1.66, 0.91);
    kg.add(frontWin);
    const awning = new three.Mesh(new three.BoxGeometry(0.96, 0.07, 0.56), nipaMat);
    awning.position.set(0.56, 2.04, 1.15);
    awning.rotation.x = 0.42;
    kg.add(awning);
    for (const side of [-1, 1] as const) {
      const sideWin = new three.Mesh(new three.BoxGeometry(0.08, 0.64, 0.88), capizWinMat);
      sideWin.position.set(side * 1.39, 1.66, -0.14);
      kg.add(sideWin);
    }

    for (let st = 0; st < 3; st += 1) {
      const step = new three.Mesh(new three.BoxGeometry(0.84, 0.09, 0.28), bambooMat);
      step.position.set(-0.52, 0.16 + st * 0.24, 1.62 - st * 0.22);
      kg.add(step);
    }
    for (const px of [-1.38, 1.38] as const) {
      const post = new three.Mesh(new three.CylinderGeometry(0.06, 0.07, 1.66, 7), bambooMat);
      post.position.set(px, 1.62, 1.26);
      kg.add(post);
    }

    // Steep Pyramidal Nipa Thatch Roof + Eave Skirt + Crossed Ridge Bamboo
    const eaveBase = new three.Mesh(new three.BoxGeometry(3.88, 0.2, 3.35), nipaMat);
    eaveBase.position.set(0, 2.46, 0.02);
    eaveBase.castShadow = true;
    kg.add(eaveBase);
    const roofPyramid = new three.Mesh(new three.ConeGeometry(2.68, 1.72, 4), nipaMat);
    roofPyramid.rotation.y = Math.PI / 4;
    roofPyramid.scale.set(1.06, 1.0, 0.92);
    roofPyramid.position.set(0, 3.4, 0.02);
    roofPyramid.castShadow = true;
    kg.add(roofPyramid);
    const ridgeCap = new three.Mesh(new three.CylinderGeometry(0.07, 0.07, 1.25, 7), darkBambooMat);
    ridgeCap.rotation.z = Math.PI / 2;
    ridgeCap.position.set(0, 4.24, 0.02);
    kg.add(ridgeCap);

    // Terracotta Gumamela flower pot beside front steps
    const kPot = new three.Mesh(new three.CylinderGeometry(0.2, 0.15, 0.28, 9), terracottaMat);
    kPot.position.set(0.75, 0.94, 1.18);
    const kBush = new three.Mesh(new three.SphereGeometry(0.22, 8, 7), leafGreenMat);
    kBush.position.set(0.75, 1.16, 1.18);
    const kBloom = new three.Mesh(new three.SphereGeometry(0.09, 7, 6), bloomMat);
    kBloom.position.set(0.78, 1.28, 1.28);
    kg.add(kPot, kBush, kBloom);

    villageRoot.add(kg);

    const parolDirZ = k.rotY === 0 ? 1.36 : -1.36;
    addParol(villageRoot, kx, 2.15, kz + parolDirZ, 0.68);

    const dirSign = k.rotY === 0 ? 1 : -1;
    for (let s = 0; s < 4; s += 1) {
      stepStones.push({
        x: kx + (s % 2 === 0 ? -0.45 : -0.25),
        z: kz + dirSign * (2.05 + s * 0.68),
        s: 0.34 + (s % 2) * 0.06,
      });
    }
  }

  // 3. SORBETES ("DIRTY ICE CREAM") & HALO-HALO CART + BAMBOO PAPAG TAMBAYAN NOOK
  const cart = new three.Group();
  cart.position.set(to3dX(SORBETES_CART_POS.x), 0, to3dZ(SORBETES_CART_POS.y));
  const cartBodyMat = new three.MeshLambertMaterial({ color: "#38BDF8" });
  const cartYellowMat = new three.MeshLambertMaterial({ color: "#FACC15" });
  const cartPinkMat = new three.MeshLambertMaterial({ color: "#FB7185" });
  const steelMat = new three.MeshStandardMaterial({ color: "#E2E8F0", roughness: 0.25, metalness: 0.7 });
  const cartBox = new three.Mesh(new three.BoxGeometry(1.38, 0.72, 0.86), cartBodyMat);
  cartBox.position.set(0, 0.68, 0);
  cartBox.castShadow = true;
  const cartStripe = new three.Mesh(new three.BoxGeometry(1.42, 0.2, 0.88), cartYellowMat);
  cartStripe.position.set(0, 0.68, 0);
  const cartLid = new three.Mesh(new three.BoxGeometry(1.44, 0.08, 0.92), steelMat);
  cartLid.position.set(0, 1.07, 0);
  for (const cx of [-0.36, 0, 0.36]) {
    const tub = new three.Mesh(new three.CylinderGeometry(0.14, 0.14, 0.08, 10), steelMat);
    tub.position.set(cx, 1.13, 0);
    cart.add(tub);
  }
  const wheelMat = new three.MeshLambertMaterial({ color: "#334155" });
  for (const wx of [-0.52, 0.52]) {
    for (const wz of [-0.46, 0.46]) {
      const wheel = new three.Mesh(new three.CylinderGeometry(0.28, 0.28, 0.08, 12), wheelMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.28, wz);
      cart.add(wheel);
    }
  }
  const umbPole = new three.Mesh(new three.CylinderGeometry(0.04, 0.04, 1.45, 7), bambooMat);
  umbPole.position.set(0, 1.72, 0);
  const umbTop = new three.Mesh(new three.ConeGeometry(1.18, 0.48, 8), cartPinkMat);
  umbTop.position.set(0, 2.38, 0);
  umbTop.castShadow = true;
  const umbTrim = new three.Mesh(new three.CylinderGeometry(1.16, 1.18, 0.12, 8, 1, true), cartYellowMat);
  umbTrim.position.set(0, 2.1, 0);
  const cartSign = makeFrontSignBox(
    three, 1.28, 0.3, 0.06,
    createMiniSignTexture(three, "SORBETES & HALO-HALO", "CHEESE · UBE · MANGO", "#0284C7", "#FEF08A", anisotropy),
    darkBambooMat, 0.22,
  );
  cartSign.position.set(0, 0.72, 0.45);
  cart.add(cartBox, cartStripe, cartLid, umbPole, umbTop, umbTrim, cartSign);
  villageRoot.add(cart);

  const papag = new three.Group();
  papag.position.set(to3dX(BAMBOO_PAPAG_POS.x), 0, to3dZ(BAMBOO_PAPAG_POS.y));
  const papagDeck = new three.Mesh(new three.BoxGeometry(1.56, 0.14, 1.15), bambooMat);
  papagDeck.position.set(0, 0.44, 0);
  papagDeck.castShadow = true;
  const banigMat = new three.MeshLambertMaterial({ color: "#14B8A6" });
  const banig = new three.Mesh(new three.BoxGeometry(1.36, 0.03, 0.96), banigMat);
  banig.position.set(0, 0.525, 0);
  for (const [lx, lz] of [[-0.68, -0.48], [0.68, -0.48], [-0.68, 0.48], [0.68, 0.48]] as const) {
    const post = new three.Mesh(new three.CylinderGeometry(0.055, 0.065, 2.08, 7), darkBambooMat);
    post.position.set(lx, 1.04, lz);
    post.castShadow = true;
    papag.add(post);
  }
  const papagRoof = new three.Mesh(new three.ConeGeometry(1.45, 0.68, 4), nipaMat);
  papagRoof.rotation.y = Math.PI / 4;
  papagRoof.scale.set(1.12, 1, 0.9);
  papagRoof.position.set(0, 2.34, 0);
  papagRoof.castShadow = true;
  const bukoMat = new three.MeshLambertMaterial({ color: "#65A30D" });
  for (const bx of [-0.28, 0.24]) {
    const buko = new three.Mesh(new three.SphereGeometry(0.11, 8, 7), bukoMat);
    buko.position.set(bx, 0.63, 0.06);
    papag.add(buko);
  }
  papag.add(papagDeck, banig, papagRoof);
  villageRoot.add(papag);

  // Batch static Village buildings/arch/cart/papag while protecting animated parols & capiz emissive!
  optimizeStaticSubtree(three, villageRoot, {
    liveRoots: new Set<THREE.Object3D>(parolPivots),
    liveMaterials: new Set<THREE.Material>([capizWinMat, parolGlowMat, parolRedMat]),
    chunkSize: 32,
    disposeReplaced: false,
  });

  // 4-7. Instanced stepping stones, Philippine Blossom trees, Banana plants & Fiesta Banderitas
  const flora = buildFilipinoAcnhFlora(
    three,
    parent,
    balancedGroup,
    dummy,
    anisotropy,
    bambooMat,
    stoneBaseMat,
    stepStones,
  );

  return {
    applySky(sky: SkyPalette) {
      capizWinMat.emissiveIntensity = sky.isNight ? 1.35 : sky.phase === "uwian" ? 0.78 : 0.18;
      parolGlowMat.emissiveIntensity = sky.isNight ? 1.85 : sky.phase === "uwian" ? 1.05 : 0.25;
      parolRedMat.emissiveIntensity = sky.isNight ? 1.45 : sky.phase === "uwian" ? 0.85 : 0.22;
    },
    setQuality(quality: WorldGraphicsQuality) {
      const potato = isPotatoQuality(quality);
      flora.stoneInst.visible = !potato;
      for (const p of parolPivots) p.visible = !potato;
    },
    animate(nowSec: number, quality: WorldGraphicsQuality, reducedMotion: boolean) {
      if (reducedMotion || isLowQuality(quality)) return;
      for (let i = 0; i < parolPivots.length; i += 1) {
        const p = parolPivots[i]!;
        p.rotation.z = Math.sin(nowSec * 1.45 + i * 1.1) * 0.085;
      }
    },
  };
}
