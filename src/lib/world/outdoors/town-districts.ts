import type * as THREE from "three";
import { yieldBootSlice } from "@/lib/world/engine/boot-warmup";
import type { WorldShaderUniforms } from "@/lib/world/engine/world-shaders";
import type { FullCourtLiveFrame } from "@/lib/world/basketball/fullcourt-types";
import type {
  BasketballLivePose,
  BasketballShotLaunch,
} from "@/lib/world/basketball/kuroko-types";
import type { RacquetLiveFrame } from "@/lib/world/games/racquet-sim";
import type { LabelAnchorData } from "@/lib/world/label-projector";
import type { JeepneyRouteStop } from "@/lib/world/layout";
import { buildBasketballDistrict } from "@/lib/world/outdoors/district-basketball";
import { buildCampusAndWaterfrontDistrict } from "@/lib/world/outdoors/district-campus-waterfront";
import { buildJeepneyDistrict } from "@/lib/world/outdoors/district-jeepney";
import { createDistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { createVehicleSharedTextureCache } from "@/lib/world/outdoors/jeepney-builder";
import { buildKartingCircuit } from "@/lib/world/outdoors/karting-track";
import { buildFpsCompoundLandmark } from "@/lib/world/outdoors/fps-compound";
import { buildOuterExpansionDistrict } from "@/lib/world/outdoors/outer-expansion";
import { buildPandesalVendor } from "@/lib/world/outdoors/pandesal-vendor";
import { buildPhUrbanRoadProps } from "@/lib/world/outdoors/ph-urban-road-props";
import { buildOutdoorSportsCourts } from "@/lib/world/outdoors/sports-courts";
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
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";
import type { JeepObstaclePose } from "@/lib/world/vehicles/vehicle-hitboxes";
import type { WorldGraphicsQuality, WorldZoneId } from "@/lib/world/types";

export interface TownDistrictsHandles {
  interactables: THREE.Object3D[];
  outerRoadMat: THREE.MeshStandardMaterial;
  setQuality: (quality: WorldGraphicsQuality) => void;
  updateInitialLod: (playerX3d: number, playerZ3d: number, quality: WorldGraphicsQuality) => void;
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
  syncRacquetFrame: (frame: RacquetLiveFrame | null) => void;
  syncKartRaceFrame: (frame: KartRaceLiveFrame | null) => void;
  getPandesalVendorPose: () => { x3d: number; z3d: number; wx: number; wy: number; yaw: number; moving: boolean };
}

function assembleTownDistricts(parts: {
  jeepney: ReturnType<typeof buildJeepneyDistrict>;
  postes: ReturnType<typeof buildStreetPostes>;
  signs: ReturnType<typeof buildStreetTrafficSigns>;
  traffic: ReturnType<typeof buildTownTraffic>;
  basketball: ReturnType<typeof buildBasketballDistrict>;
  campusWaterfront: ReturnType<typeof buildCampusAndWaterfrontDistrict>;
  outerExpansion: ReturnType<typeof buildOuterExpansionDistrict>;
  pandesal: ReturnType<typeof buildPandesalVendor>;
  sportsCourts: ReturnType<typeof buildOutdoorSportsCourts>;
  karting: ReturnType<typeof buildKartingCircuit>;
  fpsCompound: ReturnType<typeof buildFpsCompoundLandmark>;
}): TownDistrictsHandles {
  const {
    jeepney, postes, signs, traffic, basketball,
    campusWaterfront, outerExpansion, pandesal, sportsCourts, karting, fpsCompound,
  } = parts;
  const roamingMotoScratch: RoamingMotoColliderSnapshot[] = [];
  const pandesalObstacleScratch = {
    id: "pandesal-vendor",
    wx: 0,
    wy: 0,
    yaw: 0,
    isKamote: false,
    isTricycle: true,
    sidecarOffsetX: -14,
  };

  function applySky(sky: SkyPalette) {
    jeepney.applySky(sky);
    postes.applySky(sky);
    traffic.applySky(sky);
    campusWaterfront.applySky(sky);
    outerExpansion.applySky(sky);
    pandesal.applySky(sky);
    sportsCourts.applySky(sky);
    karting.applySky(sky);
    fpsCompound.applySky(sky);
  }

  function updateInitialLod(playerX3d: number, playerZ3d: number, quality: WorldGraphicsQuality) {
    traffic.updateInitialLod(playerX3d, playerZ3d, quality);
    outerExpansion.updateDistanceLod(playerX3d, playerZ3d, quality);
    sportsCourts.updateDistanceLod(playerX3d, playerZ3d, quality);
    karting.updateDistanceLod(playerX3d, playerZ3d, quality);
    fpsCompound.updateDistanceLod(playerX3d, playerZ3d, quality);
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
    pandesal.animate(nowSec, dt, quality, reducedMotion, playerX3d, playerZ3d, ignorePlayerYield);
    lodAccumSec += dt;
    if (lodAccumSec >= 0.14) {
      lodAccumSec = 0;
      outerExpansion.updateDistanceLod(playerX3d, playerZ3d, quality);
      sportsCourts.updateDistanceLod(playerX3d, playerZ3d, quality);
      karting.updateDistanceLod(playerX3d, playerZ3d, quality);
      fpsCompound.updateDistanceLod(playerX3d, playerZ3d, quality);
    }
    return trafficRes;
  }

  return {
    interactables: [
      ...jeepney.interactables,
      ...traffic.interactables,
      ...basketball.interactables,
      ...pandesal.interactables,
      ...sportsCourts.interactables,
      ...karting.interactables,
      ...fpsCompound.interactables,
    ],
    outerRoadMat: outerExpansion.outerRoadMat,
    setQuality(quality) {
      traffic.setQuality(quality);
      pandesal.setQuality(quality);
    },
    updateInitialLod,
    applySky,
    animate,
    appendTrafficLabels(out, nowMs) {
      traffic.appendTrafficLabels(out, nowMs);
      pandesal.appendLabel(out, nowMs);
    },
    reactToPlayerHorn: traffic.reactToPlayerHorn,
    getRideableBikes: traffic.getRideableBikes,
    getRoamingMotoObstacles() {
      const base = traffic.getRoamingMotoObstacles();
      roamingMotoScratch.length = 0;
      for (let i = 0; i < base.length; i++) roamingMotoScratch.push(base[i]!);
      const p = pandesal.getPose();
      pandesalObstacleScratch.wx = p.wx;
      pandesalObstacleScratch.wy = p.wy;
      pandesalObstacleScratch.yaw = p.yaw;
      roamingMotoScratch.push(pandesalObstacleScratch);
      return roamingMotoScratch;
    },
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
    syncRacquetFrame: sportsCourts.syncRacquetFrame,
    syncKartRaceFrame: karting.syncKartRaceFrame,
    getPandesalVendorPose: pandesal.getPose,
  };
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
  sharedAsphaltBumpTex?: THREE.CanvasTexture,
): TownDistrictsHandles {
  const proxyKit = createHitProxyKit(three);
  const dummy = new three.Object3D();
  const mats = createDistrictMaterials(three);
  const vehicleTexCache = createVehicleSharedTextureCache(three, anisotropy);

  const jeepney = buildJeepneyDistrict(three, parent, balancedGroup, proxyKit, mats, anisotropy, vehicleTexCache);
  const postes = buildStreetPostes(three, parent, balancedGroup, dummy, anisotropy);
  const signs = buildStreetTrafficSigns(three, parent, balancedGroup, dummy, anisotropy);
  buildPhUrbanRoadProps(three, parent, balancedGroup, dummy, anisotropy);
  const traffic = buildTownTraffic(three, parent, balancedGroup, jeepney.jeepRig, mats, proxyKit, anisotropy, vehicleTexCache);
  const basketball = buildBasketballDistrict(three, parent, proxyKit, mats, anisotropy);
  const campusWaterfront = buildCampusAndWaterfrontDistrict(three, parent, balancedGroup, highGroup, dummy, mats, anisotropy);
  const outerExpansion = buildOuterExpansionDistrict(three, parent, dummy, mats, anisotropy, shaderUniforms, sharedAsphaltTex, sharedAsphaltBumpTex);
  const pandesal = buildPandesalVendor(three, parent, proxyKit, anisotropy);
  const sportsCourts = buildOutdoorSportsCourts(three, parent, mats, proxyKit, anisotropy);
  const karting = buildKartingCircuit(three, parent, mats, proxyKit, anisotropy);
  const fpsCompound = buildFpsCompoundLandmark(three, parent, mats, proxyKit, anisotropy);
  return assembleTownDistricts({
    jeepney, postes, signs, traffic, basketball,
    campusWaterfront, outerExpansion, pandesal, sportsCourts, karting, fpsCompound,
  });
}

/** Time-sliced async town-districts builder with deferred ambient AI traffic & cancellation support. */
export async function buildTownDistrictsAsync(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  highGroup: THREE.Group,
  anisotropy: number,
  shaderUniforms: WorldShaderUniforms | undefined,
  sharedAsphaltTex: THREE.CanvasTexture | undefined,
  sharedAsphaltBumpTex?: THREE.CanvasTexture,
  isCancelled?: () => boolean,
): Promise<TownDistrictsHandles | null> {
  const proxyKit = createHitProxyKit(three);
  const dummy = new three.Object3D();
  const mats = createDistrictMaterials(three);
  const vehicleTexCache = createVehicleSharedTextureCache(three, anisotropy);

  const jeepney = buildJeepneyDistrict(three, parent, balancedGroup, proxyKit, mats, anisotropy, vehicleTexCache);
  const postes = buildStreetPostes(three, parent, balancedGroup, dummy, anisotropy);
  const signs = buildStreetTrafficSigns(three, parent, balancedGroup, dummy, anisotropy);
  buildPhUrbanRoadProps(three, parent, balancedGroup, dummy, anisotropy);
  await yieldBootSlice();
  if (isCancelled?.()) return null;

  const traffic = buildTownTraffic(three, parent, balancedGroup, jeepney.jeepRig, mats, proxyKit, anisotropy, vehicleTexCache, true);
  const basketball = buildBasketballDistrict(three, parent, proxyKit, mats, anisotropy);
  await yieldBootSlice();
  if (isCancelled?.()) return null;

  const campusWaterfront = buildCampusAndWaterfrontDistrict(three, parent, balancedGroup, highGroup, dummy, mats, anisotropy);
  const outerExpansion = buildOuterExpansionDistrict(three, parent, dummy, mats, anisotropy, shaderUniforms, sharedAsphaltTex, sharedAsphaltBumpTex);
  const pandesal = buildPandesalVendor(three, parent, proxyKit, anisotropy);
  await yieldBootSlice();
  if (isCancelled?.()) return null;

  const sportsCourts = buildOutdoorSportsCourts(three, parent, mats, proxyKit, anisotropy);
  await yieldBootSlice();
  if (isCancelled?.()) return null;

  const karting = buildKartingCircuit(three, parent, mats, proxyKit, anisotropy);
  const fpsCompound = buildFpsCompoundLandmark(three, parent, mats, proxyKit, anisotropy);
  return assembleTownDistricts({
    jeepney, postes, signs, traffic, basketball,
    campusWaterfront, outerExpansion, pandesal, sportsCourts, karting, fpsCompound,
  });
}
