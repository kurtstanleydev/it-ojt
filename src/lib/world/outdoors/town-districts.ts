import type * as THREE from "three";
import type {
  BasketballLivePose,
  BasketballShotLaunch,
} from "@/lib/world/basketball/kuroko-types";
import { buildBasketballDistrict } from "@/lib/world/outdoors/district-basketball";
import { buildCampusAndWaterfrontDistrict } from "@/lib/world/outdoors/district-campus-waterfront";
import { buildJeepneyDistrict } from "@/lib/world/outdoors/district-jeepney";
import { createDistrictMaterials } from "@/lib/world/outdoors/district-shared";
import type { SkyPalette } from "@/lib/world/sky";
import { createHitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface TownDistrictsHandles {
  interactables: THREE.Object3D[];
  applySky: (sky: SkyPalette) => void;
  animate: (
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
  ) => void;
  shootBasketball: (fromX3d: number, fromZ3d: number) => {
    made: boolean;
    points: 2 | 3;
    streak: number;
  };
  syncBasketballMode: (pose: BasketballLivePose | null) => void;
  launchKurokoShot: (shot: BasketballShotLaunch) => void;
}

/**
 * Builds the realistic, functioning Philippine town districts filling out the island:
 * - Cycling 3-color intersection traffic signals, fire hydrants & segregated recycling bins
 * - West Block: Covered OJT Jeepney Waiting Shed, handcrafted PH Sarao Jeepney & Scooter Rack
 * - East Block: Playable PH Barangay Half-Court Basketball Park with live shot physics
 * - NW Staff Parking Bay (paved stalls, parked silver sedan, municipal transformer)
 * - NE 24/7 Campus Security Guardhouse with auto-raising boom barrier
 * - South Seaside Waterfront Boardwalks with viewing benches, coastal telescopes & solar bollards
 * - North Studio Rear Utility Yard (2 spinning AC condenser units + stepping path)
 */
export function buildTownDistricts(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  highGroup: THREE.Group,
  anisotropy: number,
): TownDistrictsHandles {
  const proxyKit = createHitProxyKit(three);
  const dummy = new three.Object3D();
  const mats = createDistrictMaterials(three);

  const jeepney = buildJeepneyDistrict(three, parent, balancedGroup, proxyKit, mats, anisotropy);
  const basketball = buildBasketballDistrict(three, parent, proxyKit, mats, anisotropy);
  const campusWaterfront = buildCampusAndWaterfrontDistrict(
    three,
    parent,
    balancedGroup,
    highGroup,
    dummy,
    mats,
    anisotropy,
  );

  function applySky(sky: SkyPalette) {
    jeepney.applySky(sky);
    campusWaterfront.applySky(sky);
  }

  function animate(
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
  ) {
    campusWaterfront.animate(nowSec, dt, quality, reducedMotion, playerX3d, playerZ3d);
    basketball.animate(nowSec, dt, reducedMotion);
  }

  return {
    interactables: [...jeepney.interactables, ...basketball.interactables],
    applySky,
    animate,
    shootBasketball: basketball.shootBasketball,
    syncBasketballMode: basketball.syncBasketballMode,
    launchKurokoShot: basketball.launchKurokoShot,
  };
}
