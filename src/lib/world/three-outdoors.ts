import type * as THREE from "three";
import {
  createWorldShaderUniforms,
  syncWorldShaderSkyUniforms,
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
import { buildTownDistricts } from "@/lib/world/outdoors/town-districts";
import { buildTownPlaza } from "@/lib/world/outdoors/town-plaza";
import { buildWeatherSystem } from "@/lib/world/outdoors/weather-system";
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

export function buildThreeIslandOutdoors(
  three: typeof THREE,
  parent: THREE.Object3D,
  isCompactDevice: boolean,
  anisotropy: number,
): ThreeOutdoorsHandles {
  const proxyKit = createHitProxyKit(three);
  const interactables: THREE.Object3D[] = [];
  const dummy = new three.Object3D();
  const balancedGroup = new three.Group();
  const highGroup = new three.Group();
  parent.add(balancedGroup, highGroup);
  const shaderUniforms = createWorldShaderUniforms(three);
  const sharedBarkTex = createBarkTexture(three, anisotropy);

  // 1. Layered Tropical Coastline, Curved Coconut Palms, Offshore Lighthouse, Pier & Bangka!
  const coastal = buildCoastalLandmarks(three, parent, balancedGroup, highGroup, anisotropy, shaderUniforms, sharedBarkTex);

  // 2. Town Boulevards, Curbs, Crosswalks, Compass Plaza, Manila Skyline & Districts!
  const plaza = buildTownPlaza(three, parent, balancedGroup, anisotropy, shaderUniforms);
  const districts = buildTownDistricts(three, parent, balancedGroup, highGroup, anisotropy, shaderUniforms, plaza.asphaltTex);
  interactables.push(...districts.interactables);

  // 3. Front Porch, Park Benches, Studio Mailbox & Ornate Vintage Street Lamps
  const street = buildStreetDetails(three, parent, dummy, proxyKit);
  interactables.push(...street.interactables);

  // 4-5b. Instanced Fruit/Leaf Trees, Flower Beds, Picket Fences & Coastal Shrubs
  const foliage = buildInstancedFoliage(three, parent, dummy, anisotropy, shaderUniforms, sharedBarkTex);

  // 6. Philippine Urban Streetscape (Sari-Sari Store, Piso WiFi, Street Food Carts, Bayside Shed, Trash Drums & Flora)
  const village = buildFilipinoAcnhVillage(three, parent, balancedGroup, dummy, proxyKit, anisotropy, shaderUniforms, sharedBarkTex);
  interactables.push(...village.interactables);

  // 6b. Baked Contact AO grounding buildings, shops, vendors, carts & shelters (+1 draw across all 4 tiers!)
  const contactAo = buildOutdoorContactAo(three, parent, dummy);

  // 7-8. Baroque Wishing Pond Fountain (with Koi) & South Park Campfire Hangout
  const hangouts = buildTerrainHangouts(three, parent, balancedGroup, dummy, proxyKit);
  interactables.push(...hangouts.interactables);

  // 9. Sky Dome, Sun/Moon, Clouds, Fireflies, Petals & Butterflies + Monsoon Rain/Wet-Surface System
  const atmosphere = buildTerrainAtmosphere(three, parent, dummy, isCompactDevice);
  const weather = buildWeatherSystem(three, parent, shaderUniforms);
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
    plaza.skylineWinMat.opacity = sky.litWindowAlpha;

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
      // Skip distant city traffic, ocean wildlife, campfire, and street animations during active court matches for peak FPS!
      weather.animate(nowSec, dt, playerX3d, playerZ3d, cameraYaw, activeQuality, reducedMotion, isInterior);
      return { arrivedStop: null, drama: null };
    }
    weather.animate(nowSec, dt, playerX3d, playerZ3d, cameraYaw, activeQuality, reducedMotion, isInterior);
    const trafficRes = districts.animate(
      nowSec,
      dt,
      activeQuality,
      reducedMotion,
      playerX3d,
      playerZ3d,
      ignorePlayerYield,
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
    setRaining: weather.setRaining,
    getWetness: weather.getWetness,
    applySky,
    animate,
    appendTrafficLabels: districts.appendTrafficLabels,
    reactToPlayerHorn: districts.reactToPlayerHorn,
  };
}
