import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import type { WorldShaderUniforms } from "@/lib/world/engine/world-shaders";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import { turnedProfile } from "@/lib/world/model-geometry";
import { BARANGAY_TRASH_DRUMS } from "@/lib/world/outdoors/filipino-acnh-anchors";
import { buildFilipinoAcnhFlora } from "@/lib/world/outdoors/filipino-acnh-flora";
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

/**
 * Builds the sculpted Philippine Urban Streetscape environment:
 * - Aling Nena's Sari-Sari Store, OJT Piso WiFi 5G Vendo, Fishball/Kwek-Kwek Cart,
 *   Taho & Sorbetes Carts, Bayside Waiting Shed & Coastal Monoblock Tambayan
 * - Instanced Ribbed 55-Gallon Street Trash Drums
 * - Tropical Narra/Banaba/Mango Blossom Trees & Wishing Plaza Fiesta Banderitas
 */
export function buildFilipinoAcnhVillage(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  dummy: THREE.Object3D,
  proxyKit: HitProxyKit,
  anisotropy: number,
  shaderUniforms?: WorldShaderUniforms,
  sharedBarkTex?: THREE.CanvasTexture,
): FilipinoAcnhVillageHandles {
  const villageRoot = new three.Group();
  parent.add(villageRoot);

  const bambooMat = new three.MeshLambertMaterial({ color: "#CFA45E" });
  const stoneBaseMat = new three.MeshLambertMaterial({ color: "#E7DEC8" });

  // 1. Sculpted PH Neighborhood Vendors, Sari-Sari Store, Piso WiFi, Carts & Bayside Shed
  const vendors = buildPhStreetVendors(three, villageRoot, proxyKit, anisotropy);

  // 2. Instanced Ribbed 55-Gallon Street Trash Drums (turnedProfile w/ rolling hoops + dark liner)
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

  // Batch static vendor structures while protecting live night emissives
  optimizeStaticSubtree(three, villageRoot, {
    liveMaterials: new Set<THREE.Material>([
      vendors.pisoScreenMat,
      vendors.sariBulbMat,
    ]),
    chunkSize: 32,
    disposeReplaced: false,
  });

  // 3. Instanced Philippine Blossom Trees & Wishing Plaza Fiesta Banderitas
  buildFilipinoAcnhFlora(
    three,
    parent,
    balancedGroup,
    dummy,
    anisotropy,
    bambooMat,
    stoneBaseMat,
    [],
    shaderUniforms,
    sharedBarkTex,
  );

  return {
    interactables: vendors.interactables,
    applySky(sky: SkyPalette) {
      vendors.sariBulbMat.emissiveIntensity = sky.isNight ? 2.1 : sky.phase === "uwian" ? 1.0 : 0.25;
      vendors.pisoScreenMat.emissiveIntensity = sky.isNight ? 0.72 : 0.24;
    },
    setQuality(quality: WorldGraphicsQuality) {
      drumRimInst.visible = !isPotatoQuality(quality);
    },
    animate() {
      // Static streetscape vendors & instanced flora need no per-frame mesh animation
    },
  };
}
