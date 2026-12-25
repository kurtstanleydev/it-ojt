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
import { SHOP_CENTERS } from "@/lib/world/layout/layout-anchors";
import { to3dX, to3dZ } from "@/lib/world/studio/room-types";
import { createHitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface ThreeTownShopsHandles {
  interactables: THREE.Object3D[];
  shopWindowMats: THREE.MeshStandardMaterial[];
  shopGlowPoolMats: THREE.MeshBasicMaterial[];
  mascotBees: THREE.Object3D[];
  gymFanBlades: THREE.Object3D[];
  balancedDetailGroup: THREE.Group;
  highDetailGroup: THREE.Group;
  updateDistanceLod: (playerX3d: number, playerZ3d: number, quality: WorldGraphicsQuality) => void;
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

  const liveRoots = new Set<THREE.Object3D>([
    balancedDetailGroup,
    highDetailGroup,
  ]);
  const liveMaterials = new Set<THREE.Material>();

  const shopGroups: Array<{ group: THREE.Group; cx: number; cz: number }> = [];
  const buildMountedShop = (
    center: { x: number; y: number },
    builder: (shopCtx: ShopBuildContext) => void,
  ) => {
    const group = new three.Group();
    shopsRoot.add(group);
    builder({ ...ctx, parent: group });
    for (const b of mascotBees) liveRoots.add(b);
    for (const f of gymFanBlades) liveRoots.add(f);
    for (const i of interactables) liveRoots.add(i);
    for (const m of shopWindowMats) liveMaterials.add(m);
    for (const m of shopGlowPoolMats) liveMaterials.add(m);
    optimizeStaticSubtree(three, group, {
      liveRoots,
      liveMaterials,
      chunkSize: 48,
      disposeReplaced: true,
      ownerRootForDispose: group,
    });
    shopGroups.push({ group, cx: to3dX(center.x), cz: to3dZ(center.y) });
  };

  buildMountedShop(SHOP_CENTERS.jabili, buildJabiliExterior);
  buildMountedShop(SHOP_CENTERS.starsbak, buildStarsbakExterior);
  buildMountedShop(SHOP_CENTERS["seven-evelyn"], buildSevenEvelynExterior);
  buildMountedShop(SHOP_CENTERS.gym, buildMobyGymExterior);

  const detailOpt = {
    liveRoots,
    liveMaterials,
    chunkSize: 48,
    disposeReplaced: true,
    ownerRootForDispose: shopsRoot,
    keepRootDynamic: true,
  };
  optimizeStaticSubtree(three, balancedDetailGroup, detailOpt);
  optimizeStaticSubtree(three, highDetailGroup, detailOpt);
  // Collapse Jabili mascot bee (~30 parts -> 2-3 draws) & gym rooftop fan blades (2 -> 1 draw) while keeping pivots dynamic!
  for (const bee of mascotBees) {
    optimizeStaticSubtree(three, bee, { keepRootDynamic: true, disposeReplaced: true, ownerRootForDispose: shopsRoot });
  }
  for (const fan of gymFanBlades) {
    optimizeStaticSubtree(three, fan, { keepRootDynamic: true, disposeReplaced: true, ownerRootForDispose: shopsRoot });
  }

  function updateDistanceLod(playerX3d: number, playerZ3d: number, quality: WorldGraphicsQuality) {
    const maxDist = quality === "potato" ? 56 : quality === "eco" ? 70 : quality === "balanced" ? 90 : 120;
    const maxSq = maxDist * maxDist;
    for (const s of shopGroups) {
      const dx = playerX3d - s.cx;
      const dz = playerZ3d - s.cz;
      s.group.visible = dx * dx + dz * dz <= maxSq;
    }
  }

  return {
    interactables,
    shopWindowMats,
    shopGlowPoolMats,
    mascotBees,
    gymFanBlades,
    balancedDetailGroup,
    highDetailGroup,
    updateDistanceLod,
  };
}
