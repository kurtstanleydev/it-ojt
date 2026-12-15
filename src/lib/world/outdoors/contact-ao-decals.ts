import type * as THREE from "three";
import { isLowQuality } from "@/lib/world/graphics-profile";
import {
  CAMPFIRE_POS,
  JEEPNEY_TERMINAL_POS,
  OFFICE_BOTTOM,
  OFFICE_LEFT,
  OFFICE_RIGHT,
  OFFICE_TOP,
  PETRO_STATION_POS,
  PLAYROOM_BOTTOM,
  PLAYROOM_LEFT,
  PLAYROOM_RIGHT,
  PLAYROOM_TOP,
  SHOP_CENTERS,
  SHOP_EXTERIOR_SCALES,
  WISHING_POND_POS,
} from "@/lib/world/layout";
import {
  BAYSIDE_SHED_POS,
  BAYSIDE_TAMBAYAN_POS,
  EMPANADA_CART_POS,
  FISHBALL_CART_POS,
  PISO_WIFI_POS,
  SARI_SARI_POS,
  SORBETES_CART_POS,
  TAHO_CART_POS,
} from "@/lib/world/outdoors/filipino-acnh-anchors";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createSoftRectShadowTexture } from "@/lib/world/three-textures";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface ContactAoSpec {
  readonly x3d: number;
  readonly z3d: number;
  readonly w: number;
  readonly d: number;
  readonly y?: number;
  readonly rotY?: number;
}

export interface ContactAoHandles {
  readonly mesh: THREE.InstancedMesh;
  setQuality: (quality: WorldGraphicsQuality) => void;
}

/**
 * Single source of truth for baked ground contact AO footprints across buildings,
 * shops, vendors, carts, benches & island landmarks. Grounded on all 4 tiers
 * (especially transformative on Potato & Eco where shadow maps are disabled).
 */
export function buildOutdoorContactAoSpecs(): ContactAoSpec[] {
  const studioCx = to3dX((OFFICE_LEFT + OFFICE_RIGHT) * 0.5);
  const studioCz = to3dZ((OFFICE_TOP + OFFICE_BOTTOM) * 0.5);
  const playCx = to3dX((PLAYROOM_LEFT + PLAYROOM_RIGHT) * 0.5);
  const playCz = to3dZ((PLAYROOM_TOP + PLAYROOM_BOTTOM) * 0.5);

  const specs: ContactAoSpec[] = [
    // OJT Studio Cottage + East Playroom Wing
    { x3d: studioCx, z3d: studioCz, w: 28.2, d: 13.8 },
    { x3d: playCx, z3d: playCz, w: 8.6, d: 11.4 },

    // 4 Flagship Town Shops (scaled 1:1 with SHOP_EXTERIOR_SCALES)
    {
      x3d: to3dX(SHOP_CENTERS.gym.x),
      z3d: to3dZ(SHOP_CENTERS.gym.y),
      w: 11.6 * SHOP_EXTERIOR_SCALES.gym.x,
      d: 8.4 * SHOP_EXTERIOR_SCALES.gym.z,
    },
    {
      x3d: to3dX(SHOP_CENTERS["seven-evelyn"].x),
      z3d: to3dZ(SHOP_CENTERS["seven-evelyn"].y),
      w: 11.4 * SHOP_EXTERIOR_SCALES["seven-evelyn"].x,
      d: 8.2 * SHOP_EXTERIOR_SCALES["seven-evelyn"].z,
    },
    {
      x3d: to3dX(SHOP_CENTERS.jabili.x),
      z3d: to3dZ(SHOP_CENTERS.jabili.y),
      w: 11.2 * SHOP_EXTERIOR_SCALES.jabili.x,
      d: 8.4 * SHOP_EXTERIOR_SCALES.jabili.z,
    },
    {
      x3d: to3dX(SHOP_CENTERS.starsbak.x),
      z3d: to3dZ(SHOP_CENTERS.starsbak.y),
      w: 11.2 * SHOP_EXTERIOR_SCALES.starsbak.x,
      d: 8.4 * SHOP_EXTERIOR_SCALES.starsbak.z,
    },

    // Philippine Urban Streetscape Vendors, Carts & Bayside Structures
    { x3d: to3dX(SARI_SARI_POS.x + 8), z3d: to3dZ(SARI_SARI_POS.y), w: 4.9, d: 3.8 },
    { x3d: to3dX(PISO_WIFI_POS.x), z3d: to3dZ(PISO_WIFI_POS.y), w: 4.2, d: 3.4 },
    { x3d: to3dX(SORBETES_CART_POS.x), z3d: to3dZ(SORBETES_CART_POS.y), w: 2.35, d: 1.85 },
    { x3d: to3dX(FISHBALL_CART_POS.x), z3d: to3dZ(FISHBALL_CART_POS.y), w: 2.55, d: 1.95 },
    { x3d: to3dX(TAHO_CART_POS.x), z3d: to3dZ(TAHO_CART_POS.y), w: 1.9, d: 1.25, y: 0.044 },
    { x3d: to3dX(EMPANADA_CART_POS.x), z3d: to3dZ(EMPANADA_CART_POS.y), w: 2.3, d: 1.7 },
    { x3d: to3dX(BAYSIDE_SHED_POS.x), z3d: to3dZ(BAYSIDE_SHED_POS.y), w: 4.55, d: 3.1 },
    { x3d: to3dX(BAYSIDE_TAMBAYAN_POS.x), z3d: to3dZ(BAYSIDE_TAMBAYAN_POS.y), w: 4.2, d: 3.2 },

    // Core Island Landmarks: Wishing Pond, Campfire, Park Benches, Bayan Terminal Shelter & Petro-OJT
    { x3d: to3dX(WISHING_POND_POS.x), z3d: to3dZ(WISHING_POND_POS.y), w: 5.5, d: 5.5, y: 0.032 },
    { x3d: to3dX(CAMPFIRE_POS.x), z3d: to3dZ(CAMPFIRE_POS.y), w: 3.6, d: 3.6 },
    { x3d: to3dX(WISHING_POND_POS.x - 185), z3d: to3dZ(WISHING_POND_POS.y), w: 1.15, d: 2.35 },
    { x3d: to3dX(WISHING_POND_POS.x + 185), z3d: to3dZ(WISHING_POND_POS.y), w: 1.15, d: 2.35 },
    { x3d: to3dX(JEEPNEY_TERMINAL_POS.x - 50), z3d: to3dZ(JEEPNEY_TERMINAL_POS.y - 260), w: 5.4, d: 3.1, y: 0.044 },
    { x3d: to3dX(PETRO_STATION_POS.x), z3d: to3dZ(PETRO_STATION_POS.y - 10), w: 12.8, d: 6.2 },
    { x3d: to3dX(2760), z3d: to3dZ(660), w: 3.2, d: 3.2 },
  ];

  return specs;
}

/**
 * Builds 1 instanced baked Contact AO decal mesh grounding all major outdoor buildings,
 * shops, street vendors, carts, benches, and shelters at +1 draw call across all 4 tiers.
 */
export function buildOutdoorContactAo(
  three: typeof THREE,
  parent: THREE.Object3D,
  dummy: THREE.Object3D,
): ContactAoHandles {
  const specs = buildOutdoorContactAoSpecs();
  const aoTex = createSoftRectShadowTexture(three);
  const aoMat = new three.MeshBasicMaterial({
    map: aoTex,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const geo = new three.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);

  const mesh = new three.InstancedMesh(geo, aoMat, specs.length);
  mesh.frustumCulled = false;
  for (let i = 0; i < specs.length; i += 1) {
    const s = specs[i]!;
    dummy.position.set(s.x3d, s.y ?? 0.029, s.z3d);
    dummy.rotation.set(0, s.rotY ?? 0, 0);
    dummy.scale.set(s.w, 1, s.d);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  dummy.rotation.set(0, 0, 0);
  mesh.instanceMatrix.needsUpdate = true;
  parent.add(mesh);

  return {
    mesh,
    setQuality(quality: WorldGraphicsQuality) {
      // Stronger baked contact grounding on Potato & Eco where dynamic shadow maps are disabled
      aoMat.opacity = isLowQuality(quality) ? 0.78 : 0.46;
    },
  };
}
