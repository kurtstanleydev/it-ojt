import {
  computeEffectivePixelRatio,
  getDrsScale,
  resetDrsState,
} from "@/lib/world/engine/dynamic-resolution";
import { clearPathTrail } from "@/lib/world/engine/engine-path-trail";
import {
  clearStoreCarryProp,
  clearTableFoodProps,
  stopActiveWorkout,
} from "@/lib/world/engine/engine-props";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import { setWorldSoundtrackSkyPhase } from "@/lib/world/sfx";
import {
  applyRainSkyModulation,
  getManilaClockParts,
  getSkyPalette,
  lerpSkyPalette,
  type SkyPalette,
} from "@/lib/world/sky";
import { getRimLightParams } from "@/lib/world/three-graphics";
import type { BuiltShopInterior } from "@/lib/world/three-shop-interiors";
import type { WorldGraphicsQuality, WorldSkyMood } from "@/lib/world/types";

export function applyRenderQuality(
  ctx: EngineContext,
  quality: WorldGraphicsQuality,
  isBoot = false,
) {
  const {
    renderer,
    sunLight,
    rimLight,
    sceneFog,
    room,
    desks3d,
    shops,
    outdoors,
    vfx,
  } = ctx;
  ctx.activeQuality = quality;
  const potato = isPotatoQuality(quality);
  const low = isLowQuality(quality);
  const dpr = window.devicePixelRatio || 1;
  resetDrsState(ctx.drsState);
  const targetRatio = computeEffectivePixelRatio(quality, dpr, getDrsScale(ctx.drsState));
  if (!isBoot && Math.abs(renderer.getPixelRatio() - targetRatio) > 0.01) {
    renderer.setPixelRatio(targetRatio);
    renderer.setSize(ctx.viewW, ctx.viewH, false);
  }
  // Eliminate 3 per-pixel PointLights across the entire island on Potato/Eco/Balanced (baked light pools already provide warm glow at 0 fragment cost!).
  const enablePointLights = quality === "high";
  rimLight.visible = false;
  rimLight.intensity = 0;
  room.studioLight.visible = enablePointLights && room.studioLight.intensity > 0.01;
  room.playroomLight.visible = enablePointLights && room.playroomLight.intensity > 0.01;
  outdoors.campfireLight.visible = enablePointLights && outdoors.campfireLight.intensity > 0.01;
  if (!enablePointLights) {
    room.studioLight.intensity = 0;
    room.playroomLight.intensity = 0;
    outdoors.campfireLight.intensity = 0;
  }

  const castShadows = !low;
  sunLight.castShadow = castShadows;
  renderer.shadowMap.enabled = castShadows;

  if (!castShadows && sunLight.shadow.map) {
    sunLight.shadow.map.dispose();
    sunLight.shadow.map = null;
  }
  if (castShadows) {
    const targetShadowSize = quality === "high" ? 1536 : 1024;
    if (sunLight.shadow.mapSize.width !== targetShadowSize) {
      sunLight.shadow.mapSize.set(targetShadowSize, targetShadowSize);
      if (sunLight.shadow.map) {
        sunLight.shadow.map.dispose();
        sunLight.shadow.map = null;
      }
    }
    renderer.shadowMap.needsUpdate = true;
  }

  // Match camera far plane tightly to fog horizon so far-side island geometry frustum-culls cleanly.
  sceneFog.near = potato ? 40 : quality === "eco" ? 48 : quality === "high" ? 66 : 56;
  sceneFog.far = potato ? 96 : quality === "eco" ? 116 : quality === "high" ? 184 : 144;
  ctx.camera.far = potato ? 104 : quality === "eco" ? 126 : quality === "high" ? 198 : 156;
  ctx.camera.updateProjectionMatrix();
  outdoors.skyDome.scale.setScalar(ctx.camera.far * 0.98);
  const showBalancedDetails = !low;
  const showHighDetails = quality === "high";
  room.balancedDetailGroup.visible = showBalancedDetails;
  room.highDetailGroup.visible = showHighDetails;
  desks3d.balancedDetailGroup.visible = showBalancedDetails;
  desks3d.highDetailGroup.visible = showHighDetails;
  shops.balancedDetailGroup.visible = showBalancedDetails;
  shops.highDetailGroup.visible = showHighDetails;
  outdoors.setQuality(quality);
  vfx.setQuality(quality);
  ctx.activeInterior?.setQuality(quality);
  ctx.activeKartArena?.setQuality(quality);
  ctx.activeBasketballArena?.setQuality(quality);
  ctx.activeBadmintonArena?.setQuality(quality);
  if (ctx.activeKartArena) {
    sceneFog.far = Math.max(sceneFog.far, 600);
    ctx.camera.far = Math.max(ctx.camera.far, 680);
    ctx.camera.updateProjectionMatrix();
  }
}

export function applyInteriorLighting(
  ctx: EngineContext,
  interior: BuiltShopInterior,
  deferEnv = false,
) {
  const {
    sceneBgColor,
    sceneFog,
    renderer,
    ambientLight,
    hemiLight,
    sunLight,
    rimLight,
    envCache,
  } = ctx;
  sceneBgColor.set(interior.sceneBg);
  sceneFog.color.set(interior.fogColor);
  const potato = isPotatoQuality(ctx.activeQuality);
  const low = isLowQuality(ctx.activeQuality);
  const highBoost = ctx.activeQuality === "high" ? 0.04 : 0;
  renderer.toneMappingExposure = 0.9 + highBoost;
  ambientLight.color.set(interior.ambientHex);
  ambientLight.intensity = interior.ambientIntensity + (potato ? 0.1 : 0);
  hemiLight.color.set(interior.hemiSkyHex);
  hemiLight.groundColor.set(interior.hemiGroundHex);
  hemiLight.intensity =
    interior.hemiIntensity + (ctx.activeQuality === "high" ? 0.06 : potato ? 0.12 : 0);
  sunLight.color.set("#FFFDF7");
  sunLight.intensity = interior.sunIntensity;
  sunLight.position.set(6, 16, 10);
  sunLight.target.position.set(0, 0, 0);
  sunLight.target.updateMatrixWorld();
  rimLight.color.set("#FFE8C8");
  rimLight.intensity = potato ? 0 : low ? 0.18 : 0.32;
  rimLight.position.set(-8, 10, -8);
  envCache.applyInterior(
    interior.hemiSkyHex,
    interior.hemiGroundHex,
    !low,
    deferEnv,
  );
  // Tighten shadow frustum dynamically to match shop interior room dimensions!
  sunLight.shadow.radius = 2;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.014;
  const span = interior.cameraConfig.shadowSpan;
  sunLight.shadow.camera.left = -span;
  sunLight.shadow.camera.right = interior.shopId === "gym" ? Math.max(span, 18) : span;
  sunLight.shadow.camera.top = span;
  sunLight.shadow.camera.bottom = -span;
  sunLight.shadow.camera.far = interior.cameraConfig.shadowFar;
  sunLight.shadow.camera.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate = true;
}

export function teardownInterior(ctx: EngineContext) {
  stopActiveWorkout(ctx, false);
  ctx.activeBoxingPose = null;
  clearStoreCarryProp(ctx);
  clearTableFoodProps(ctx);
  ctx.activeStoreVisual = null;
  if (!ctx.activeInterior) return;
  ctx.scene.remove(ctx.activeInterior.root);
  ctx.activeInterior.dispose();
  ctx.activeInterior = null;
  ctx.interiorPathfinder = null;
  ctx.interiorWalkTarget = null;
  clearPathTrail(ctx);
  ctx.interiorPlayer.seatedStation = null;
  ctx.state.onInteriorSeatChange?.(null);
}

function applyResolvedSkyPalette(
  ctx: EngineContext,
  rawSky: SkyPalette,
  deferEnv = false,
  rebuildEnvAndShadows = true,
) {
  const {
    sceneBgColor,
    sceneFog,
    renderer,
    ambientLight,
    hemiLight,
    sunLight,
    rimLight,
    envCache,
    room,
    desks3d,
    shops,
    outdoors,
  } = ctx;
  const wetness = outdoors.getWetness();
  const sky = applyRainSkyModulation(rawSky, wetness);
  ctx.currentSky = sky;
  ctx.lastWeatherSkyWetness = wetness;
  setWorldSoundtrackSkyPhase(sky.phase);
  sceneBgColor.set(sky.sceneBg);
  sceneFog.color.set(sky.fogColor);
  const potato = isPotatoQuality(ctx.activeQuality);
  const low = isLowQuality(ctx.activeQuality);
  // Keep fog far locked to camera far plane so distant chunks frustum-cull cleanly behind soft fog
  const baseFogNear = potato ? 40 : ctx.activeQuality === "eco" ? 48 : ctx.activeQuality === "high" ? 66 : 56;
  const baseFogFar = potato ? 96 : ctx.activeQuality === "eco" ? 116 : ctx.activeQuality === "high" ? 184 : 144;
  const phaseFogScale = sky.isNight ? 0.92 : sky.phase === "uwian" ? 0.95 : 1;
  sceneFog.near = baseFogNear * phaseFogScale * (1 - wetness * 0.22);
  sceneFog.far = baseFogFar * phaseFogScale * (1 - wetness * 0.2);

  renderer.toneMappingExposure = sky.exposure;
  ambientLight.color.set(sky.ambientColor);
  ambientLight.intensity = sky.ambientIntensity + (potato ? 0.08 : 0);
  hemiLight.color.set(sky.hemiSkyColor);
  hemiLight.groundColor.set(sky.hemiGroundColor);
  hemiLight.intensity =
    sky.hemiIntensity + (potato ? 0.2 : low ? 0.14 : 0.12);
  sunLight.color.set(sky.sunColor);
  sunLight.intensity = sky.sunIntensity;
  alignOutdoorSun(ctx);
  const rim = getRimLightParams(sky.phase);
  rimLight.color.set(rim.color);
  rimLight.intensity = 0;
  rimLight.position.set(rim.position[0], rim.position[1], rim.position[2]);
  if (rebuildEnvAndShadows) {
    envCache.applyOutdoorSky(sky, !low, deferEnv);
    sunLight.shadow.radius = ctx.activeQuality === "high" ? 1.2 : 1.0;
    sunLight.shadow.bias = -0.0008;
    sunLight.shadow.normalBias = 0.045;
    const shadowSpan = ctx.activeQuality === "high" ? 36 : 28;
    sunLight.shadow.camera.left = -shadowSpan;
    sunLight.shadow.camera.right = shadowSpan;
    sunLight.shadow.camera.top = shadowSpan;
    sunLight.shadow.camera.bottom = -shadowSpan;
    sunLight.shadow.camera.far = 140;
    sunLight.shadow.camera.updateProjectionMatrix();
  }

  const allowPointLights = ctx.activeQuality === "high" && sky.phase !== "day";
  room.studioLight.intensity = allowPointLights ? Math.max(0.55, sky.pendantIntensity * 2.2) : 0;
  room.studioLight.visible = allowPointLights;
  room.playroomLight.intensity = allowPointLights ? Math.max(0.45, sky.pendantIntensity * 2.05) : 0;
  room.playroomLight.visible = allowPointLights;
  if (!allowPointLights) {
    outdoors.campfireLight.intensity = 0;
    outdoors.campfireLight.visible = false;
  } else {
    outdoors.campfireLight.visible = true;
  }
  room.pendantPools.visible = sky.phase !== "day";
  room.pendantPools.material.opacity = sky.isNight
    ? (ctx.activeQuality === "high"
        ? 0.68
        : ctx.activeQuality === "balanced"
          ? 0.52
          : ctx.activeQuality === "eco"
            ? 0.42
            : 0.34)
    : potato
      ? 0.18
      : 0.24;
  room.pendantBulbMat.emissiveIntensity = sky.isNight
    ? 1.7
    : Math.max(0.35, sky.pendantIntensity);
  room.fairyBulbMat.emissiveIntensity = sky.isNight
    ? 1.85
    : sky.phase === "uwian"
      ? 1.1
      : 0.25;
  room.windowSpillMat.color.set(
    sky.isNight
      ? "#93C5FD"
      : sky.phase === "uwian"
        ? "#FDBA74"
        : "#FFF4CC",
  );
  room.windowSpillMat.opacity = low
    ? 0.05
    : sky.isNight
      ? 0.14
      : ctx.activeQuality === "high"
        ? 0.24
        : 0.16;
  desks3d.lampShadeMat.emissiveIntensity = sky.isNight ? 1.5 : 0.45;
  for (const mat of shops.shopWindowMats) {
    mat.emissiveIntensity = sky.isNight
      ? 1.25
      : sky.phase === "uwian"
        ? 0.85
        : 0.3;
  }
  const poolOpacity = sky.isNight
    ? 0.72
    : sky.phase === "uwian"
      ? 0.36
      : 0;
  for (const mat of shops.shopGlowPoolMats) {
    mat.opacity = poolOpacity;
  }
  outdoors.applySky(sky);
  ctx.activeKartArena?.applySky(sky);
  if (ctx.activeKartArena) {
    sceneFog.far = Math.max(sceneFog.far, 600);
  }
  if (rebuildEnvAndShadows) {
    // Re-bake static shadow map once when sun angle settles
    renderer.shadowMap.needsUpdate = true;
  }
}

export function applySkyMood(
  ctx: EngineContext,
  mood: WorldSkyMood,
  deferEnv = false,
  animate = false,
) {
  const target = getSkyPalette(mood);
  ctx.baseSkyTarget = target;
  if (animate && !ctx.reducedMotion && !isPotatoQuality(ctx.activeQuality) && !ctx.activeInterior) {
    ctx.skyTransition = { from: ctx.currentSky, to: target, t: 0 };
    return;
  }
  ctx.skyTransition = null;
  applyResolvedSkyPalette(ctx, target, deferEnv, true);
}

/** Smoothly steps interactive sky mood crossfades & monsoon overcast sky modulation. */
export function stepSkyAndWeatherLighting(ctx: EngineContext, dt: number): void {
  if (ctx.activeInterior) return;
  if (ctx.skyTransition) {
    ctx.skyTransition.t = Math.min(1, ctx.skyTransition.t + dt * 1.55);
    const t = ctx.skyTransition.t;
    const smooth = t * t * (3 - 2 * t);
    const blended = lerpSkyPalette(ctx.skyTransition.from, ctx.skyTransition.to, smooth);
    const done = t >= 1;
    if (done) ctx.skyTransition = null;
    applyResolvedSkyPalette(ctx, blended, true, done);
    return;
  }
  const wetness = ctx.outdoors.getWetness();
  if (Math.abs(wetness - ctx.lastWeatherSkyWetness) >= 0.04) {
    applyResolvedSkyPalette(ctx, ctx.baseSkyTarget, true, false);
  }
}

export function syncAnalogClock(ctx: EngineContext) {
  if (ctx.state.skyMood === "live" && !ctx.activeInterior) {
    const live = getSkyPalette("live");
    if (
      live.phase !== ctx.baseSkyTarget.phase ||
      Math.abs(live.sunPos[1] - ctx.baseSkyTarget.sunPos[1]) > 0.35
    ) {
      applySkyMood(ctx, "live", true, true);
    }
  }
  const clk = getManilaClockParts();
  ctx.room.clockMinuteHand.rotation.z = -(clk.minute / 60) * Math.PI * 2;
  ctx.room.clockHourHand.rotation.z =
    -(((clk.hour24 % 12) + clk.minute / 60) / 12) * Math.PI * 2;
}

// Keep the entire shadow volume in front of the light, even at low sun angles.
function alignOutdoorSun(ctx: EngineContext) {
  const { sunLight, lastShadowAnchorX: x, lastShadowAnchorZ: z } = ctx;
  sunLight.target.position.set(x, 0, z);
  sunLight.target.updateMatrixWorld();
  sunLight.position.set(...ctx.currentSky.sunPos).setLength(72).add(sunLight.target.position);
}

/**
 * Dynamic player-following local shadow frustum (texel-snapped to 4m grid):
 * keeps shadows razor-sharp across the expanded island while ONLY rebaking when
 * the player travels > 20m (with a 750ms cooldown so high-speed rides never stutter!).
 */
export function updateDynamicSunShadow(
  ctx: EngineContext,
  playerX3d: number,
  playerZ3d: number,
  nowMs = performance.now(),
) {
  if (ctx.activeInterior || isLowQuality(ctx.activeQuality)) return;
  const dx = playerX3d - ctx.lastShadowAnchorX;
  const dz = playerZ3d - ctx.lastShadowAnchorZ;
  if (dx * dx + dz * dz < 625) return;
  if (nowMs - ctx.lastShadowBakeMs < 1100) return;
  const snapX = Math.round(playerX3d / 4) * 4;
  const snapZ = Math.round(playerZ3d / 4) * 4;
  ctx.lastShadowAnchorX = snapX;
  ctx.lastShadowAnchorZ = snapZ;
  ctx.lastShadowBakeMs = nowMs;
  alignOutdoorSun(ctx);
  ctx.renderer.shadowMap.needsUpdate = true;
}
