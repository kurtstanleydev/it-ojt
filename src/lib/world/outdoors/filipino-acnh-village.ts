import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import {
  BARANGAY_ARCH_POS,
  BARANGAY_TRASH_DRUMS,
} from "@/lib/world/outdoors/filipino-acnh-anchors";
import { buildFilipinoAcnhFlora } from "@/lib/world/outdoors/filipino-acnh-flora";
import { createBarangayArchSignTexture } from "@/lib/world/outdoors/ph-street-textures";
import { buildPhStreetVendors } from "@/lib/world/outdoors/ph-street-vendors";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import type { HitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface FilipinoAcnhVillageHandles {
  interactables: THREE.Object3D[];
  applySky: (sky: SkyPalette) => void;
  setQuality: (quality: WorldGraphicsQuality) => void;
  animate: (nowSec: number, quality: WorldGraphicsQuality, reducedMotion: boolean) => void;
}

/** Creates an authentic 5-point Philippine Capiz Parol star extrusion centered at origin. */
function createParolStarGeometry(three: typeof THREE, outerR: number, innerR: number): THREE.BufferGeometry {
  const shape = new three.Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new three.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.012,
    bevelThickness: 0.015,
    steps: 1,
  });
  geo.translate(0, 0, -0.03);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the sculpted Philippine Urban Streetscape & Barangay environment:
 * - Architectural Painted Concrete PH Barangay Welcome Archway w/ diagonal corbels, 3D sun medallion,
 *   double-sided civic signage & 5-point extruded Capiz Parols
 * - Aling Nena's Sari-Sari Store, Piso WiFi Vendo, Fishball/Kwek-Kwek Cart, Taho & Sorbetes Carts
 * - Bayside Concrete Waiting Shed, Coastal Tambayan & Ribbed 55-Gallon Barangay Trash Drums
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
  const redAccentMat = new three.MeshLambertMaterial({ color: "#DC2626" });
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

  // 5-Point Extruded Philippine Capiz Parols (shared geometry across both arch parols!)
  const parolPivots: THREE.Group[] = [];
  const starOuterGeo = createParolStarGeometry(three, 0.25, 0.11);
  const starInnerGeo = createParolStarGeometry(three, 0.15, 0.07);
  const tailGeo = new three.BoxGeometry(0.055, 0.24, 0.02);
  const addParol = (target: THREE.Object3D, x: number, y: number, z: number, scale = 1) => {
    const pivot = new three.Group();
    pivot.position.set(x, y, z);
    pivot.scale.setScalar(scale);
    const ring = new three.Mesh(new three.TorusGeometry(0.28, 0.024, 6, 16), bambooMat);
    const starA = new three.Mesh(starOuterGeo, parolGlowMat);
    const starB = new three.Mesh(starInnerGeo, parolRedMat);
    starB.position.z = 0.01;
    for (const tx of [-0.09, 0.09]) {
      const tail = new three.Mesh(tailGeo, parolRedMat);
      tail.position.set(tx, -0.34, 0);
      tail.rotation.z = tx < 0 ? 0.15 : -0.15;
      pivot.add(tail);
    }
    pivot.add(ring, starA, starB);
    target.add(pivot);
    parolPivots.push(pivot);
  };

  // 1. ARCHITECTURAL PAINTED CONCRETE PH BARANGAY WELCOME ARCHWAY
  const archGroup = new three.Group();
  const archZ = to3dZ(BARANGAY_ARCH_POS.y);
  const archLeftX = to3dX(BARANGAY_ARCH_POS.leftX);
  const archRightX = to3dX(BARANGAY_ARCH_POS.rightX);
  const archCx = to3dX(BARANGAY_ARCH_POS.centerX);
  const archSpanW = archRightX - archLeftX;

  for (const [idx, px] of ([archLeftX, archRightX] as const).entries()) {
    const inward = idx === 0 ? 1 : -1;
    // Stepped concrete pedestal + wheel-guard bumper + striped safety collar
    const basePlinth = new three.Mesh(softBox(three, 0.84, 0.36, 0.84, 0.03), cobaltMat);
    basePlinth.position.set(px, 0.18, archZ);
    basePlinth.castShadow = true;
    const midPlinth = new three.Mesh(softBox(three, 0.74, 0.24, 0.74, 0.024), goldTrimMat);
    midPlinth.position.set(px, 0.48, archZ);
    const hazardBand = new three.Mesh(new three.BoxGeometry(0.76, 0.08, 0.76), bumperBlackMat);
    hazardBand.position.set(px, 0.48, archZ);

    // Fluted cream concrete pillar shaft + blue pilaster strips
    const pillar = new three.Mesh(softBox(three, 0.56, 2.98, 0.56, 0.028), concreteCreamMat);
    pillar.position.set(px, 2.04, archZ);
    pillar.castShadow = true;
    const pilaster = new three.Mesh(new three.BoxGeometry(0.16, 2.7, 0.6), cobaltMat);
    pilaster.position.set(px, 2.04, archZ);

    // Sculpted stepped capital + gold finial orb
    const cap = new three.Mesh(softBox(three, 0.78, 0.2, 0.78, 0.025), cobaltMat);
    cap.position.set(px, 3.6, archZ);
    const goldFinial = new three.Mesh(new three.SphereGeometry(0.165, 10, 8), goldTrimMat);
    goldFinial.position.set(px, 3.84, archZ);

    // Diagonal civic arch corbel haunch bridging pillar seamlessly into overhead beam!
    const corbel = new three.Mesh(softBox(three, 0.85, 0.26, 0.44, 0.024), cobaltMat);
    corbel.position.set(px + inward * 0.56, 3.16, archZ);
    corbel.rotation.z = inward * 0.56;
    const corbelTrim = new three.Mesh(new three.BoxGeometry(0.82, 0.07, 0.48), goldTrimMat);
    corbelTrim.position.set(px + inward * 0.56, 3.05, archZ);
    corbelTrim.rotation.z = inward * 0.56;

    archGroup.add(basePlinth, midPlinth, hazardBand, pillar, pilaster, cap, goldFinial, corbel, corbelTrim);
  }

  // Overhead beam + stepped Art-Deco civic pediment crown + 3D Sun Medallion
  const archBeam = new three.Mesh(softBox(three, archSpanW + 0.9, 0.84, 0.52, 0.03), cobaltMat);
  archBeam.position.set(archCx, 3.68, archZ);
  archBeam.castShadow = true;
  const archGoldTop = new three.Mesh(softBox(three, archSpanW + 0.98, 0.1, 0.58, 0.018), goldTrimMat);
  archGoldTop.position.set(archCx, 4.13, archZ);
  const archCrown = new three.Mesh(softBox(three, archSpanW * 0.58, 0.3, 0.54, 0.024), concreteCreamMat);
  archCrown.position.set(archCx, 4.3, archZ);
  const archCrownCap = new three.Mesh(softBox(three, archSpanW * 0.34, 0.18, 0.56, 0.02), redAccentMat);
  archCrownCap.position.set(archCx, 4.5, archZ);
  const sunMedallion = new three.Mesh(new three.CylinderGeometry(0.32, 0.32, 0.14, 14), goldTrimMat);
  sunMedallion.rotation.x = Math.PI / 2;
  sunMedallion.position.set(archCx, 4.52, archZ);
  const sunCore = new three.Mesh(new three.CylinderGeometry(0.22, 0.22, 0.16, 12), cobaltMat);
  sunCore.rotation.x = Math.PI / 2;
  sunCore.position.set(archCx, 4.52, archZ);

  // Double-sided single-draw illuminated arch headers (front + rear exit sign!)
  const frontArchTex = createBarangayArchSignTexture(three, anisotropy, "front");
  const frontArchFace = new three.Mesh(
    new three.PlaneGeometry(5.5, 0.84),
    new three.MeshStandardMaterial({
      map: frontArchTex,
      emissive: "#FFFFFF",
      emissiveMap: frontArchTex,
      emissiveIntensity: 0.26,
      roughness: 0.38,
    }),
  );
  frontArchFace.position.set(archCx, 3.68, archZ + 0.27);

  const backArchTex = createBarangayArchSignTexture(three, anisotropy, "back");
  const backArchFace = new three.Mesh(
    new three.PlaneGeometry(5.5, 0.84),
    new three.MeshStandardMaterial({
      map: backArchTex,
      emissive: "#FFFFFF",
      emissiveMap: backArchTex,
      emissiveIntensity: 0.22,
      roughness: 0.38,
    }),
  );
  backArchFace.rotation.y = Math.PI;
  backArchFace.position.set(archCx, 3.68, archZ - 0.27);

  archGroup.add(archBeam, archGoldTop, archCrown, archCrownCap, sunMedallion, sunCore, frontArchFace, backArchFace);
  addParol(villageRoot, archLeftX + 1.02, 2.86, archZ + 0.12, 0.84);
  addParol(villageRoot, archRightX - 1.02, 2.86, archZ + 0.12, 0.84);
  villageRoot.add(archGroup);

  // 2. SCULPTED PH NEIGHBORHOOD VENDORS, SARI-SARI STORE, PISO WIFI, CARTS & BAYSIDE SHED
  const vendors = buildPhStreetVendors(three, villageRoot, proxyKit, anisotropy);

  // 3. INSTANCED RIBBED 55-GALLON BARANGAY TRASH DRUMS (turnedProfile w/ rolling hoops + dark liner!)
  const drumMat = new three.MeshLambertMaterial({ color: "#1D4ED8" });
  const drumRimMat = new three.MeshLambertMaterial({ color: "#111827" });
  const ribbedDrumGeo = turnedProfile(
    three,
    [
      [0.22, 0], [0.245, 0.02], [0.238, 0.21], [0.256, 0.235], [0.238, 0.26],
      [0.238, 0.49], [0.256, 0.515], [0.238, 0.54], [0.245, 0.72], [0.254, 0.745],
      [0.22, 0.745], [0.215, 0.66],
    ],
    12,
  );
  const drumInst = new three.InstancedMesh(ribbedDrumGeo, drumMat, BARANGAY_TRASH_DRUMS.length);
  drumInst.castShadow = true;
  const drumRimInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.215, 0.215, 0.04, 12),
    drumRimMat,
    BARANGAY_TRASH_DRUMS.length,
  );
  BARANGAY_TRASH_DRUMS.forEach((d, idx) => {
    const dx = to3dX(d.x);
    const dz = to3dZ(d.y);
    dummy.position.set(dx, 0, dz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    drumInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(dx, 0.69, dz);
    dummy.updateMatrix();
    drumRimInst.setMatrixAt(idx, dummy.matrix);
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
