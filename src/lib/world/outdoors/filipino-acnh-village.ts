import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import {
  BARANGAY_ARCH_POS,
  BARANGAY_TRASH_DRUMS,
} from "@/lib/world/outdoors/filipino-acnh-anchors";
import { buildFilipinoAcnhFlora } from "@/lib/world/outdoors/filipino-acnh-flora";
import { createBarangayArchSignTexture } from "@/lib/world/outdoors/ph-street-textures";
import { buildPhStreetVendors } from "@/lib/world/outdoors/ph-street-vendors";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { makeFrontSignBox, type HitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface FilipinoAcnhVillageHandles {
  interactables: THREE.Object3D[];
  applySky: (sky: SkyPalette) => void;
  setQuality: (quality: WorldGraphicsQuality) => void;
  animate: (nowSec: number, quality: WorldGraphicsQuality, reducedMotion: boolean) => void;
}

/**
 * Builds the authentic Philippine Urban Streetscape & Barangay environment:
 * - Modern Painted Concrete PH Barangay Welcome Archway ("BRGY. OJT ISLAND") w/ hanging Parols
 * - Aling Nena's Sari-Sari Store, Piso WiFi Vendo, Fishball/Kwek-Kwek Cart, Taho & Sorbetes Carts
 * - Bayside Concrete Waiting Shed, Coastal Tambayan & Blue 55-Gallon Barangay Trash Drums
 * - Tropical Narra/Banaba/Mango trees, Banana clusters & Fiesta Banderitas
 */
export function buildFilipinoAcnhVillage(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  dummy: THREE.Object3D,
  proxyKit: HitProxyKit,
  anisotropy: number,
): FilipinoAcnhVillageHandles {
  const villageRoot = new three.Group();
  parent.add(villageRoot);

  const concreteCreamMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const cobaltMat = new three.MeshLambertMaterial({ color: "#1E3A8A" });
  const goldTrimMat = new three.MeshLambertMaterial({ color: "#FACC15" });
  const bumperBlackMat = new three.MeshLambertMaterial({ color: "#18181B" });
  const bambooMat = new three.MeshLambertMaterial({ color: "#CFA45E" });
  const stoneBaseMat = new three.MeshLambertMaterial({ color: "#E7DEC8" });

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

  // 1. MODERN PAINTED CONCRETE PH BARANGAY WELCOME ARCHWAY
  const archGroup = new three.Group();
  const archZ = to3dZ(BARANGAY_ARCH_POS.y);
  const archLeftX = to3dX(BARANGAY_ARCH_POS.leftX);
  const archRightX = to3dX(BARANGAY_ARCH_POS.rightX);
  const archCx = to3dX(BARANGAY_ARCH_POS.centerX);
  const archSpanW = archRightX - archLeftX;

  for (const px of [archLeftX, archRightX] as const) {
    const basePlinth = new three.Mesh(new three.BoxGeometry(0.76, 0.42, 0.76), cobaltMat);
    basePlinth.position.set(px, 0.21, archZ);
    basePlinth.castShadow = true;
    const hazardStripe = new three.Mesh(new three.BoxGeometry(0.78, 0.14, 0.78), goldTrimMat);
    hazardStripe.position.set(px, 0.46, archZ);
    const hazardBand = new three.Mesh(new three.BoxGeometry(0.79, 0.06, 0.79), bumperBlackMat);
    hazardBand.position.set(px, 0.46, archZ);
    const pillar = new three.Mesh(new three.BoxGeometry(0.56, 3.05, 0.56), concreteCreamMat);
    pillar.position.set(px, 2.02, archZ);
    pillar.castShadow = true;
    const cap = new three.Mesh(new three.BoxGeometry(0.74, 0.18, 0.74), cobaltMat);
    cap.position.set(px, 3.58, archZ);
    const goldFinial = new three.Mesh(new three.SphereGeometry(0.16, 10, 8), goldTrimMat);
    goldFinial.position.set(px, 3.8, archZ);
    archGroup.add(basePlinth, hazardStripe, hazardBand, pillar, cap, goldFinial);
  }

  const archBeam = new three.Mesh(new three.BoxGeometry(archSpanW + 0.85, 0.78, 0.48), cobaltMat);
  archBeam.position.set(archCx, 3.68, archZ);
  archBeam.castShadow = true;
  const archCrown = new three.Mesh(new three.BoxGeometry(archSpanW * 0.62, 0.28, 0.54), concreteCreamMat);
  archCrown.position.set(archCx, 4.18, archZ);
  const archGoldTop = new three.Mesh(new three.BoxGeometry(archSpanW + 0.92, 0.09, 0.54), goldTrimMat);
  archGoldTop.position.set(archCx, 4.08, archZ);
  const archSign = makeFrontSignBox(
    three,
    5.4,
    0.88,
    0.12,
    createBarangayArchSignTexture(three, anisotropy),
    cobaltMat,
    0.26,
  );
  archSign.position.set(archCx, 3.68, archZ + 0.26);
  archGroup.add(archBeam, archCrown, archGoldTop, archSign);
  addParol(villageRoot, archLeftX + 0.85, 2.95, archZ + 0.12, 0.82);
  addParol(villageRoot, archRightX - 0.85, 2.95, archZ + 0.12, 0.82);
  villageRoot.add(archGroup);

  // 2. AUTHENTIC PH NEIGHBORHOOD VENDORS, SARI-SARI STORE, PISO WIFI & BAYSIDE SHED
  const vendors = buildPhStreetVendors(three, villageRoot, proxyKit, anisotropy);

  // 3. INSTANCED BLUE 55-GALLON BARANGAY TRASH DRUMS (1 draw call!)
  const drumMat = new three.MeshLambertMaterial({ color: "#1D4ED8" });
  const drumRimMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const drumInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.24, 0.24, 0.74, 10),
    drumMat,
    BARANGAY_TRASH_DRUMS.length,
  );
  drumInst.castShadow = true;
  const drumRimInst = new three.InstancedMesh(
    new three.TorusGeometry(0.245, 0.025, 5, 10),
    drumRimMat,
    BARANGAY_TRASH_DRUMS.length * 2,
  );
  let rIdx = 0;
  BARANGAY_TRASH_DRUMS.forEach((d, idx) => {
    const dx = to3dX(d.x);
    const dz = to3dZ(d.y);
    dummy.position.set(dx, 0.37, dz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    drumInst.setMatrixAt(idx, dummy.matrix);
    for (const ry of [0.24, 0.52]) {
      dummy.position.set(dx, ry, dz);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      drumRimInst.setMatrixAt(rIdx, dummy.matrix);
      rIdx += 1;
    }
  });
  dummy.rotation.set(0, 0, 0);
  drumInst.instanceMatrix.needsUpdate = true;
  drumRimInst.instanceMatrix.needsUpdate = true;
  drumInst.computeBoundingSphere();
  drumRimInst.computeBoundingSphere();
  parent.add(drumInst, drumRimInst);

  // Batch static Village arch/vendors while protecting animated parols & night emissives!
  optimizeStaticSubtree(three, villageRoot, {
    liveRoots: new Set<THREE.Object3D>(parolPivots),
    liveMaterials: new Set<THREE.Material>([
      parolGlowMat,
      parolRedMat,
      vendors.pisoScreenMat,
      vendors.sariBulbMat,
    ]),
    chunkSize: 32,
    disposeReplaced: false,
  });

  // 4. Instanced Philippine Blossom trees, Banana plants & Fiesta Banderitas
  buildFilipinoAcnhFlora(
    three,
    parent,
    balancedGroup,
    dummy,
    anisotropy,
    bambooMat,
    stoneBaseMat,
    [],
  );

  return {
    interactables: vendors.interactables,
    applySky(sky: SkyPalette) {
      parolGlowMat.emissiveIntensity = sky.isNight ? 1.85 : sky.phase === "uwian" ? 1.05 : 0.25;
      parolRedMat.emissiveIntensity = sky.isNight ? 1.45 : sky.phase === "uwian" ? 0.85 : 0.22;
      vendors.sariBulbMat.emissiveIntensity = sky.isNight ? 2.1 : sky.phase === "uwian" ? 1.0 : 0.25;
      vendors.pisoScreenMat.emissiveIntensity = sky.isNight ? 0.72 : 0.24;
    },
    setQuality(quality: WorldGraphicsQuality) {
      const potato = isPotatoQuality(quality);
      for (const p of parolPivots) p.visible = !potato;
      drumRimInst.visible = !potato;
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
