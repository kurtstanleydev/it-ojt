import type * as THREE from "three";
import type { WorldShaderUniforms } from "@/lib/world/engine/world-shaders";
import type { FullCourtLiveFrame } from "@/lib/world/basketball/fullcourt-types";
import type {
  BasketballLivePose,
  BasketballShotLaunch,
} from "@/lib/world/basketball/kuroko-types";
import type { LabelAnchorData } from "@/lib/world/label-projector";
import type { JeepneyRouteStop } from "@/lib/world/layout";
import { buildBasketballDistrict } from "@/lib/world/outdoors/district-basketball";
import { buildCampusAndWaterfrontDistrict } from "@/lib/world/outdoors/district-campus-waterfront";
import { buildJeepneyDistrict } from "@/lib/world/outdoors/district-jeepney";
import { createDistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { createVehicleSharedTextureCache } from "@/lib/world/outdoors/jeepney-builder";
import { buildOuterExpansionDistrict } from "@/lib/world/outdoors/outer-expansion";
import { buildPhUrbanRoadProps } from "@/lib/world/outdoors/ph-urban-road-props";
import { buildStreetPostes } from "@/lib/world/outdoors/street-poste";
import { buildStreetTrafficSigns } from "@/lib/world/outdoors/street-traffic-signs";
import {
  buildTownTraffic,
  type JeepneyLiveState,
  type RideableBikeEntry,
  type RoamingMotoColliderSnapshot,
  type TrafficDramaEvent,
} from "@/lib/world/outdoors/vehicle-traffic";
import type { SkyPalette } from "@/lib/world/sky";
import { createHitProxyKit } from "@/lib/world/three-utils";
import type { JeepObstaclePose } from "@/lib/world/vehicles/vehicle-hitboxes";
import type { WorldGraphicsQuality, WorldZoneId } from "@/lib/world/types";

export interface TownDistrictsHandles {
  interactables: THREE.Object3D[];
  outerRoadMat: THREE.MeshStandardMaterial;
  setQuality: (quality: WorldGraphicsQuality) => void;
  applySky: (sky: SkyPalette) => void;
  animate: (
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
    ignorePlayerYield?: boolean,
  ) => { arrivedStop: JeepneyRouteStop | null; drama: TrafficDramaEvent | null };
  appendTrafficLabels: (out: LabelAnchorData[], nowMs: number) => void;
  reactToPlayerHorn: (playerX3d: number, playerZ3d: number) => void;
  getRideableBikes: () => readonly RideableBikeEntry[];
  getRoamingMotoObstacles: () => readonly RoamingMotoColliderSnapshot[];
  getExtraJeepObstacles: () => readonly JeepObstaclePose[];
  claimMotorcycle: (bikeId: string) => RideableBikeEntry | null;
  parkMotorcycle: (bikeId: string, wx: number, wy: number, yaw: number) => void;
  getJeepneyState: () => JeepneyLiveState;
  boardJeepney: (dest: WorldZoneId | "cruise", summonToStopId?: WorldZoneId) => JeepneyLiveState;
  setJeepneyDestination: (dest: WorldZoneId | "cruise") => JeepneyLiveState;
  cycleJeepneyLivery: () => JeepneyLiveState;
  alightJeepney: () => { wx: number; wy: number };
  shootBasketball: (fromX3d: number, fromZ3d: number) => {
    made: boolean;
    points: 2 | 3;
    streak: number;
  };
  syncBasketballMode: (pose: BasketballLivePose | null) => void;
  syncFullCourtFrame: (frame: FullCourtLiveFrame | null) => void;
  launchKurokoShot: (shot: BasketballShotLaunch) => void;
}

/**
 * Builds the functioning Philippine town districts, road-law traffic network,
 * rideable motorcycle showcase bay, and live boardable "BAYAN" Sarao Jeepney!
 */
export function buildTownDistricts(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  highGroup: THREE.Group,
  anisotropy: number,
  shaderUniforms?: WorldShaderUniforms,
  sharedAsphaltTex?: THREE.CanvasTexture,
): TownDistrictsHandles {
  const proxyKit = createHitProxyKit(three);
  const dummy = new three.Object3D();
  const mats = createDistrictMaterials(three);
  const vehicleTexCache = createVehicleSharedTextureCache(three, anisotropy);

  const jeepney = buildJeepneyDistrict(three, parent, balancedGroup, proxyKit, mats, anisotropy, vehicleTexCache);
  const postes = buildStreetPostes(three, parent, balancedGroup, dummy, anisotropy);
  const signs = buildStreetTrafficSigns(three, parent, balancedGroup, dummy, anisotropy);
  buildPhUrbanRoadProps(three, parent, balancedGroup, dummy, anisotropy);
  const traffic = buildTownTraffic(
    three,
    parent,
    balancedGroup,
    jeepney.jeepRig,
    mats,
    proxyKit,
    anisotropy,
    vehicleTexCache,
  );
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
  const outerExpansion = buildOuterExpansionDistrict(three, parent, dummy, mats, anisotropy, shaderUniforms, sharedAsphaltTex);

  function applySky(sky: SkyPalette) {
    jeepney.applySky(sky);
    postes.applySky(sky);
    traffic.applySky(sky);
    campusWaterfront.applySky(sky);
    outerExpansion.applySky(sky);
  }

  let lodAccumSec = 0.2;
  function animate(
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
    ignorePlayerYield = false,
  ): { arrivedStop: JeepneyRouteStop | null; drama: TrafficDramaEvent | null } {
    signs.animate(nowSec);
    const trafficRes = traffic.animate(
      nowSec,
      dt,
      quality,
      reducedMotion,
      playerX3d,
      playerZ3d,
      ignorePlayerYield,
    );
    campusWaterfront.animate(nowSec, dt, quality, reducedMotion, playerX3d, playerZ3d);
    basketball.animate(nowSec, dt, reducedMotion, quality);
    lodAccumSec += dt;
    if (lodAccumSec >= 0.14) {
      lodAccumSec = 0;
      outerExpansion.updateDistanceLod(playerX3d, playerZ3d, quality);
    }
    return trafficRes;
  }

  return {
    interactables: [
      ...jeepney.interactables,
      ...traffic.interactables,
      ...basketball.interactables,
    ],
    outerRoadMat: outerExpansion.outerRoadMat,
    setQuality: traffic.setQuality,
    applySky,
    animate,
    appendTrafficLabels: traffic.appendTrafficLabels,
    reactToPlayerHorn: traffic.reactToPlayerHorn,
    getRideableBikes: traffic.getRideableBikes,
    getRoamingMotoObstacles: traffic.getRoamingMotoObstacles,
    getExtraJeepObstacles: traffic.getExtraJeepObstacles,
    claimMotorcycle: traffic.claimMotorcycle,
    parkMotorcycle: traffic.parkMotorcycle,
    getJeepneyState: traffic.getJeepneyState,
    boardJeepney: traffic.boardJeepney,
    setJeepneyDestination: traffic.setJeepneyDestination,
    cycleJeepneyLivery: traffic.cycleJeepneyLivery,
    alightJeepney: traffic.alightJeepney,
    shootBasketball: basketball.shootBasketball,
    syncBasketballMode: basketball.syncBasketballMode,
    syncFullCourtFrame: basketball.syncFullCourtFrame,
    launchKurokoShot: basketball.launchKurokoShot,
  };
}
