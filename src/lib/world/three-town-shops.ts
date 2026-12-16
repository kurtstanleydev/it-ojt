import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { buildJabiliExterior } from "@/lib/world/exteriors/jabili-exterior";
import { buildMobyGymExterior } from "@/lib/world/exteriors/moby-gym-exterior";
import { buildSevenEvelynExterior } from "@/lib/world/exteriors/seven-evelyn-exterior";
import {
  createShopExteriorKit,
  createStorefrontGlowMaterial,
  type ShopBuildContext,
} from "@/lib/world/exteriors/shop-exterior-kit";
import { buildStarsbakExterior } from "@/lib/world/exteriors/starsbak-exterior";
import { createHitProxyKit } from "@/lib/world/three-utils";

export interface ThreeTownShopsHandles {
  interactables: THREE.Object3D[];
  shopWindowMats: THREE.MeshStandardMaterial[];
  shopGlowPoolMats: THREE.MeshBasicMaterial[];
  mascotBees: THREE.Object3D[];
  gymFanBlades: THREE.Object3D[];
  balancedDetailGroup: THREE.Group;
  highDetailGroup: THREE.Group;
}

/**
 * Orchestrates all 4 neighborhood flagship shop exteriors (Jabili, Starsbak,
 * Seven Evelyn, Moby Gym) sharing a single lightweight geometry/material kit.
 */
export function buildThreeTownShops(
  three: typeof THREE,
  parent: THREE.Object3D,
  anisotropy: number,
): ThreeTownShopsHandles {
  const proxyKit = createHitProxyKit(three);
  const kit = createShopExteriorKit(three, anisotropy);
  const interactables: THREE.Object3D[] = [];
  const shopWindowMats: THREE.MeshStandardMaterial[] = [];
  const shopGlowPoolMats: THREE.MeshBasicMaterial[] = [];
  const mascotBees: THREE.Object3D[] = [];
  const gymFanBlades: THREE.Object3D[] = [];
  const shopsRoot = new three.Group();
  parent.add(shopsRoot);
  const balancedDetailGroup = new three.Group();
  const highDetailGroup = new three.Group();
  shopsRoot.add(balancedDetailGroup, highDetailGroup);

  const ctx: ShopBuildContext = {
    three,
    parent: shopsRoot,
    anisotropy,
    kit,
    proxyKit,
    balancedDetailGroup,
    highDetailGroup,
    interactables,
    shopWindowMats,
    shopGlowPoolMats,
    mascotBees,
    gymFanBlades,
    makeGlowWindow(shop, emissiveHex) {
      return createStorefrontGlowMaterial(three, shop, emissiveHex, anisotropy, shopWindowMats);
    },
    addShopGroundAo(group, w, d) {
      const ao = new three.Mesh(new three.PlaneGeometry(w, d), kit.shopAoMat);
      ao.rotation.x = -Math.PI / 2;
      ao.position.set(0, 0.014, 0);
      group.add(ao);
    },
    addPorchGlowPool(group, zFront, coolTint = false) {
      const mat = new three.MeshBasicMaterial({
        map: coolTint ? kit.coolPoolTex : kit.warmPoolTex,
        transparent: true,
        opacity: 0.14,
        blending: three.AdditiveBlending,
        depthWrite: false,
      });
      shopGlowPoolMats.push(mat);
      const pool = new three.Mesh(kit.glowPoolGeo, mat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0, 0.044, zFront);
      group.add(pool);
    },
  };

  buildJabiliExterior(ctx);
  buildStarsbakExterior(ctx);
  buildSevenEvelynExterior(ctx);
  buildMobyGymExterior(ctx);

  const liveRoots = new Set<THREE.Object3D>([
    balancedDetailGroup,
    highDetailGroup,
    ...mascotBees,
    ...gymFanBlades,
    ...interactables,
  ]);
  const liveMaterials = new Set<THREE.Material>([
    ...shopWindowMats,
    ...shopGlowPoolMats,
  ]);
  const shopOpt = {
    liveRoots,
    liveMaterials,
    chunkSize: 28,
    disposeReplaced: true,
    ownerRootForDispose: shopsRoot,
  };
  optimizeStaticSubtree(three, shopsRoot, shopOpt);
  optimizeStaticSubtree(three, balancedDetailGroup, { ...shopOpt, keepRootDynamic: true });
  optimizeStaticSubtree(three, highDetailGroup, { ...shopOpt, keepRootDynamic: true });
  // Collapse Jabili mascot bee (~30 parts -> 2-3 draws) & gym rooftop fan blades (2 -> 1 draw) while keeping pivots dynamic!
  for (const bee of mascotBees) {
    optimizeStaticSubtree(three, bee, { keepRootDynamic: true, disposeReplaced: true, ownerRootForDispose: shopsRoot });
  }
  for (const fan of gymFanBlades) {
    optimizeStaticSubtree(three, fan, { keepRootDynamic: true, disposeReplaced: true, ownerRootForDispose: shopsRoot });
  }

  return {
    interactables,
    shopWindowMats,
    shopGlowPoolMats,
    mascotBees,
    gymFanBlades,
    balancedDetailGroup,
    highDetailGroup,
  };
}
