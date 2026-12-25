import type * as THREE from "three";
import { yieldBootSlice } from "@/lib/world/engine/boot-warmup";
import {
  createWorldShaderUniforms,
  syncWorldShaderSkyUniforms,
  type WorldShaderUniforms,
} from "@/lib/world/engine/world-shaders";
import type { FullCourtLiveFrame } from "@/lib/world/basketball/fullcourt-types";
import type {
  BasketballLivePose,
  BasketballShotLaunch,
} from "@/lib/world/basketball/kuroko-types";
import type { RacquetLiveFrame } from "@/lib/world/games/racquet-sim";
import type { LabelAnchorData } from "@/lib/world/label-projector";
import type { JeepneyRouteStop } from "@/lib/world/layout";
import type {
  JeepneyLiveState,
  RideableBikeEntry,
  RoamingMotoColliderSnapshot,
  TrafficDramaEvent,
} from "@/lib/world/outdoors/vehicle-traffic";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import { buildCoastalLandmarks } from "@/lib/world/outdoors/coastal-landmarks";
import { buildOutdoorContactAo } from "@/lib/world/outdoors/contact-ao-decals";
import { buildFilipinoAcnhVillage } from "@/lib/world/outdoors/filipino-acnh-village";
import { buildInstancedFoliage } from "@/lib/world/outdoors/foliage-instanced";
import { buildStreetDetails } from "@/lib/world/outdoors/street-details";
import { buildTerrainAtmosphere } from "@/lib/world/outdoors/terrain-atmosphere";
import { buildTerrainHangouts } from "@/lib/world/outdoors/terrain-hangouts";
import { buildTownDistricts, buildTownDistrictsAsync } from "@/lib/world/outdoors/town-districts";
import { buildTownPlaza } from "@/lib/world/outdoors/town-plaza";
import { buildWeatherSystem } from "@/lib/world/outdoors/weather-system";
import { buildWorldGrindProps } from "@/lib/world/outdoors/world-grind-props";
import type { SkyPalette } from "@/lib/world/sky";
import { createBarkTexture } from "@/lib/world/three-textures";
import { createHitProxyKit } from "@/lib/world/three-utils";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";
import type { JeepObstaclePose } from "@/lib/world/vehicles/vehicle-hitboxes";
import type { WorldGraphicsQuality, WorldZoneId } from "@/lib/world/types";

export interface ThreeOutdoorsHandles {
  groundMesh: THREE.Mesh;
  skyDome: THREE.Mesh;
  celestialOrb: THREE.Mesh;
  campfireLight: THREE.PointLight;
  interactables: THREE.Object3D[];
  triggerPondSplash: () => void;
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
  setMailboxUnread: (hasUnread: boolean) => void;
  setQuality: (quality: WorldGraphicsQuality) => void;
  updateInitialLod: (playerX3d: number, playerZ3d: number, quality: WorldGraphicsQuality) => void;
  setRaining: (raining: boolean) => void;
  getWetness: () => number;
  applySky: (sky: SkyPalette) => void;
  animate: (
    nowSec: number,
    dt: number,
    isNight: boolean,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
    ignorePlayerYield?: boolean,
    cameraYaw?: number,
    isInterior?: boolean,
    isCourtMatch?: boolean,
  ) => { arrivedStop: JeepneyRouteStop | null; drama: TrafficDramaEvent | null };
  appendTrafficLabels: (out: LabelAnchorData[], nowMs: number) => void;
  reactToPlayerHorn: (playerX3d: number, playerZ3d: number) => void;
}

function assembleThreeIslandOutdoors(parts: {
  isCompactDevice: boolean;
  balancedGroup: THREE.Group;
  highGroup: THREE.Group;
  shaderUniforms: WorldShaderUniforms;
  coastal: ReturnType<typeof buildCoastalLandmarks>;
  plaza: ReturnType<typeof buildTownPlaza>;
  districts: ReturnType<typeof buildTownDistricts>;
  street: ReturnType<typeof buildStreetDetails>;
  foliage: ReturnType<typeof buildInstancedFoliage>;
  village: ReturnType<typeof buildFilipinoAcnhVillage>;
  contactAo: ReturnType<typeof buildOutdoorContactAo>;
  hangouts: ReturnType<typeof buildTerrainHangouts>;
  atmosphere: ReturnType<typeof buildTerrainAtmosphere>;
  weather: ReturnType<typeof buildWeatherSystem>;
  grindProps: ReturnType<typeof buildWorldGrindProps>;
}): ThreeOutdoorsHandles {
  const {
    isCompactDevice, balancedGroup, highGroup, shaderUniforms, coastal, plaza,
    districts, street, foliage, village, contactAo, hangouts, atmosphere, weather, grindProps,
  } = parts;
  const interactables: THREE.Object3D[] = [
    ...districts.interactables,
    ...street.interactables,
    ...village.interactables,
    ...hangouts.interactables,
    ...grindProps.interactables,
  ];
  weather.registerWetMaterial({ material: plaza.asphaltMat, dryRoughness: 0.88, wetRoughness: 0.24, dryMetalness: 0.04, wetMetalness: 0.14 });
  weather.registerWetMaterial({ material: plaza.cobbleMat, dryRoughness: 0.84, wetRoughness: 0.32, dryMetalness: 0.04, wetMetalness: 0.1 });
  weather.registerWetMaterial({ material: districts.outerRoadMat, dryRoughness: 0.87, wetRoughness: 0.24, dryMetalness: 0.04, wetMetalness: 0.14 });

  let activeQuality: WorldGraphicsQuality = isCompactDevice ? "eco" : "balanced";
  let lastPhaseIsEveningOrNight = false;

  function setQuality(quality: WorldGraphicsQuality) {
    activeQuality = quality;
    const low = isLowQuality(quality);
    balancedGroup.visible = !low;
    highGroup.visible = quality === "high";
    districts.setQuality(quality);
    foliage.setQuality(quality);
    village.setQuality(quality);
    contactAo.setQuality(quality);
    street.setQuality(quality);
    hangouts.setQuality(quality);
    coastal.lighthouseBeaconPivot.visible = !low && lastPhaseIsEveningOrNight;
    atmosphere.setQuality(quality);
    weather.setQuality(quality);
  }

  function applySky(sky: SkyPalette) {
    syncWorldShaderSkyUniforms(shaderUniforms, sky);
    atmosphere.applySky(sky);
    street.applySky(sky);
    plaza.applyPlazaSky(sky);

    lastPhaseIsEveningOrNight = sky.isNight || sky.phase === "uwian";
    coastal.lighthouseLanternMat.emissiveIntensity = sky.isNight
      ? 2.1
      : sky.phase === "uwian"
        ? 1.2
        : 0.35;
    coastal.lighthouseBeamMat.opacity = sky.isNight ? 0.24 : sky.phase === "uwian" ? 0.13 : 0;
    coastal.lighthouseBeaconPivot.visible = !isLowQuality(activeQuality) && lastPhaseIsEveningOrNight;
    coastal.applyCoastSky(sky);
    districts.applySky(sky);
    village.applySky(sky);
  }

  function animate(
    nowSec: number,
    dt: number,
    isNight: boolean,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
    ignorePlayerYield = false,
    cameraYaw = 0,
    isInterior = false,
    isCourtMatch = false,
  ): { arrivedStop: JeepneyRouteStop | null; drama: TrafficDramaEvent | null } {
    shaderUniforms.uOjtTime.value = nowSec;
    shaderUniforms.uOjtCloudOffset.value = (nowSec * 0.42) % 260;
    if (isCourtMatch) {
      weather.animate(nowSec, dt, playerX3d, playerZ3d, cameraYaw, activeQuality, reducedMotion, isInterior);
      return { arrivedStop: null, drama: null };
    }
    weather.animate(nowSec, dt, playerX3d, playerZ3d, cameraYaw, activeQuality, reducedMotion, isInterior);
    const trafficRes = districts.animate(
      nowSec, dt, activeQuality, reducedMotion, playerX3d, playerZ3d, ignorePlayerYield,
    );
    hangouts.animate(nowSec, dt, isNight, activeQuality, reducedMotion);

    if (isNight && !reducedMotion && !isLowQuality(activeQuality)) {
      plaza.skylineBeaconMat.opacity = 0.35 + 0.65 * Math.abs(Math.sin(nowSec * 2.6));
    } else {
      plaza.skylineBeaconMat.opacity = isNight ? 0.68 : 0;
    }

    if (!reducedMotion && !isLowQuality(activeQuality)) {
      coastal.animateCoast(nowSec, dt, activeQuality, reducedMotion);
      coastal.seaFoam.position.y = -1.33 + Math.sin(nowSec * 1.4) * 0.025;
      coastal.bangkaBoat.position.y = -1.26 + Math.sin(nowSec * 1.8) * 0.06;
      coastal.bangkaBoat.rotation.z = Math.sin(nowSec * 1.4) * 0.04;

      coastal.sailBoat.position.x += dt * 0.5;
      if (coastal.sailBoat.position.x > 68) coastal.sailBoat.position.x = -68;
      coastal.sailBoat.position.y = -1.24 + Math.sin(nowSec * 1.5) * 0.05;

      if (coastal.lighthouseBeaconPivot.visible) {
        coastal.lighthouseBeaconPivot.rotation.y += dt * 0.72;
      }
    }

    atmosphere.animate(nowSec, dt, isNight, activeQuality, reducedMotion);
    village.animate(nowSec, activeQuality, reducedMotion);
    grindProps.animate(nowSec, isNight, reducedMotion);
    if (!isPotatoQuality(activeQuality)) {
      street.animate(nowSec, reducedMotion);
    }
    return trafficRes;
  }

  return {
    groundMesh: coastal.groundMesh,
    skyDome: atmosphere.skyDome,
    celestialOrb: atmosphere.celestialOrb,
    campfireLight: hangouts.campfireLight,
    interactables,
    triggerPondSplash: hangouts.triggerPondSplash,
    shootBasketball: districts.shootBasketball,
    syncBasketballMode: districts.syncBasketballMode,
    syncFullCourtFrame: districts.syncFullCourtFrame,
    launchKurokoShot: districts.launchKurokoShot,
    syncRacquetFrame: districts.syncRacquetFrame,
    syncKartRaceFrame: districts.syncKartRaceFrame,
    getPandesalVendorPose: districts.getPandesalVendorPose,
    getRideableBikes: districts.getRideableBikes,
    getRoamingMotoObstacles: districts.getRoamingMotoObstacles,
    getExtraJeepObstacles: districts.getExtraJeepObstacles,
    claimMotorcycle: districts.claimMotorcycle,
    parkMotorcycle: districts.parkMotorcycle,
    getJeepneyState: districts.getJeepneyState,
    boardJeepney: districts.boardJeepney,
    setJeepneyDestination: districts.setJeepneyDestination,
    cycleJeepneyLivery: districts.cycleJeepneyLivery,
    alightJeepney: districts.alightJeepney,
    setMailboxUnread: street.setMailboxUnread,
    setQuality,
    updateInitialLod: districts.updateInitialLod,
    setRaining: weather.setRaining,
    getWetness: weather.getWetness,
    applySky,
    animate,
    appendTrafficLabels: districts.appendTrafficLabels,
    reactToPlayerHorn: districts.reactToPlayerHorn,
  };
}

export function buildThreeIslandOutdoors(
  three: typeof THREE,
  parent: THREE.Object3D,
  isCompactDevice: boolean,
  anisotropy: number,
  enableShaders = true,
): ThreeOutdoorsHandles {
  const proxyKit = createHitProxyKit(three);
  const dummy = new three.Object3D();
  const balancedGroup = new three.Group();
  const highGroup = new three.Group();
  parent.add(balancedGroup, highGroup);
  const shaderUniforms = createWorldShaderUniforms(three, enableShaders);
  const sharedBarkTex = createBarkTexture(three, anisotropy);

  const coastal = buildCoastalLandmarks(three, parent, balancedGroup, highGroup, anisotropy, shaderUniforms, sharedBarkTex);
  const plaza = buildTownPlaza(three, parent, balancedGroup, anisotropy, shaderUniforms);
  const districts = buildTownDistricts(three, parent, balancedGroup, highGroup, anisotropy, shaderUniforms, plaza.asphaltTex, plaza.asphaltBumpTex);
  const street = buildStreetDetails(three, parent, dummy, proxyKit);
  const foliage = buildInstancedFoliage(three, parent, dummy, anisotropy, shaderUniforms, sharedBarkTex);
  const village = buildFilipinoAcnhVillage(three, parent, balancedGroup, dummy, proxyKit, anisotropy, shaderUniforms, sharedBarkTex);
  const contactAo = buildOutdoorContactAo(three, parent, dummy);
  const hangouts = buildTerrainHangouts(three, parent, balancedGroup, dummy, proxyKit);
  const atmosphere = buildTerrainAtmosphere(three, parent, dummy, isCompactDevice);
  const weather = buildWeatherSystem(three, parent, shaderUniforms);
  const grindProps = buildWorldGrindProps(three, parent, proxyKit);
  return assembleThreeIslandOutdoors({
    isCompactDevice, balancedGroup, highGroup, shaderUniforms, coastal, plaza,
    districts, street, foliage, village, contactAo, hangouts, atmosphere, weather, grindProps,
  });
}

/** Time-sliced async outdoor island builder keeping initial arrival curtain at 60 FPS. */
export async function buildThreeIslandOutdoorsAsync(
  three: typeof THREE,
  parent: THREE.Object3D,
  isCompactDevice: boolean,
  anisotropy: number,
  enableShaders = true,
  isCancelled?: () => boolean,
): Promise<ThreeOutdoorsHandles | null> {
  const proxyKit = createHitProxyKit(three);
  const dummy = new three.Object3D();
  const balancedGroup = new three.Group();
  const highGroup = new three.Group();
  parent.add(balancedGroup, highGroup);
  const shaderUniforms = createWorldShaderUniforms(three, enableShaders);
  const sharedBarkTex = createBarkTexture(three, anisotropy);

  const coastal = buildCoastalLandmarks(three, parent, balancedGroup, highGroup, anisotropy, shaderUniforms, sharedBarkTex);
  const plaza = buildTownPlaza(three, parent, balancedGroup, anisotropy, shaderUniforms);
  await yieldBootSlice();
  if (isCancelled?.()) return null;

  const districts = await buildTownDistrictsAsync(
    three, parent, balancedGroup, highGroup, anisotropy, shaderUniforms, plaza.asphaltTex, plaza.asphaltBumpTex, isCancelled,
  );
  if (!districts || isCancelled?.()) return null;
  await yieldBootSlice();
  if (isCancelled?.()) return null;

  const street = buildStreetDetails(three, parent, dummy, proxyKit);
  const foliage = buildInstancedFoliage(three, parent, dummy, anisotropy, shaderUniforms, sharedBarkTex);
  const village = buildFilipinoAcnhVillage(three, parent, balancedGroup, dummy, proxyKit, anisotropy, shaderUniforms, sharedBarkTex);
  const contactAo = buildOutdoorContactAo(three, parent, dummy);
  await yieldBootSlice();
  if (isCancelled?.()) return null;

  const hangouts = buildTerrainHangouts(three, parent, balancedGroup, dummy, proxyKit);
  const atmosphere = buildTerrainAtmosphere(three, parent, dummy, isCompactDevice);
  const weather = buildWeatherSystem(three, parent, shaderUniforms);
  const grindProps = buildWorldGrindProps(three, parent, proxyKit);
  return assembleThreeIslandOutdoors({
    isCompactDevice, balancedGroup, highGroup, shaderUniforms, coastal, plaza,
    districts, street, foliage, village, contactAo, hangouts, atmosphere, weather, grindProps,
  });
}
