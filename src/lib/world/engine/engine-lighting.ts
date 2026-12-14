import type * as THREE from "three";
import { clearPathTrail } from "@/lib/world/engine/engine-path-trail";
import {
  clearStoreCarryProp,
  clearTableFoodProps,
  stopActiveWorkout,
} from "@/lib/world/engine/engine-props";
import type { EngineContext } from "@/lib/world/engine/engine-types";
import { setWorldSoundtrackSkyPhase } from "@/lib/world/sfx";
import { getManilaClockParts, getSkyPalette } from "@/lib/world/sky";
import { getRimLightParams } from "@/lib/world/three-graphics";
import type { BuiltShopInterior } from "@/lib/world/three-shop-interiors";
import type { WorldGraphicsQuality, WorldSkyMood } from "@/lib/world/types";

export function applyRenderQuality(
  ctx: EngineContext,
  quality: WorldGraphicsQuality,
  isBoot = false,
) {
  const { three, renderer, sunLight, scene, sceneFog, room, desks3d, shops, outdoors } =
    ctx;
  ctx.activeQuality = quality;
  const dpr = window.devicePixelRatio || 1;
  const targetRatio =
    quality === "eco"
      ? 0.75
      : quality === "high"
        ? Math.min(Math.max(dpr, 1.25), 1.5)
        : Math.min(dpr, 1.0);
  if (!isBoot) {
    renderer.setPixelRatio(targetRatio);
    renderer.setSize(ctx.viewW, ctx.viewH, false);
  }

  const prevShadows = renderer.shadowMap.enabled;
  const castShadows = quality !== "eco";
  sunLight.castShadow = castShadows;
  renderer.shadowMap.enabled = castShadows;

  if (castShadows) {
    const targetShadowSize = quality === "high" ? 2048 : 1024;
    if (sunLight.shadow.mapSize.width !== targetShadowSize) {
      sunLight.shadow.mapSize.set(targetShadowSize, targetShadowSize);
      if (sunLight.shadow.map) {
        sunLight.shadow.map.dispose();
        sunLight.shadow.map = null;
      }
    }
    renderer.shadowMap.needsUpdate = true;
  }

  const targetAniso =
    quality === "eco"
      ? 2
      : quality === "high"
        ? ctx.maxAniso
        : Math.min(4, ctx.maxAniso);
  const shadowsChanged = !isBoot && prevShadows !== castShadows;
  if (!isBoot || quality === "eco" || quality === "high") {
    const seenMats = new Set<THREE.Material>();
    const seenTexs = new Set<THREE.Texture>();
    scene.traverse((obj) => {
      if (obj instanceof three.Mesh) {
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of list) {
          if (seenMats.has(m)) continue;
          seenMats.add(m);
          if (shadowsChanged) m.needsUpdate = true;
          if ("map" in m && m.map instanceof three.Texture && m.map.generateMipmaps) {
            if (!seenTexs.has(m.map)) {
              seenTexs.add(m.map);
              if (m.map.anisotropy !== targetAniso) {
                m.map.anisotropy = targetAniso;
                m.map.needsUpdate = true;
              }
            }
          }
        }
      }
    });
  }

  sceneFog.near = quality === "eco" ? 72 : quality === "high" ? 116 : 96;
  sceneFog.far = quality === "eco" ? 195 : quality === "high" ? 310 : 255;
  ctx.camera.far = quality === "eco" ? 215 : quality === "high" ? 335 : 275;
  ctx.camera.updateProjectionMatrix();
  const showBalancedDetails = quality !== "eco";
  const showHighDetails = quality === "high";
  room.balancedDetailGroup.visible = showBalancedDetails;
  room.highDetailGroup.visible = showHighDetails;
  desks3d.balancedDetailGroup.visible = showBalancedDetails;
  desks3d.highDetailGroup.visible = showHighDetails;
  shops.balancedDetailGroup.visible = showBalancedDetails;
  shops.highDetailGroup.visible = showHighDetails;
  outdoors.setQuality(quality);
  ctx.activeInterior?.setQuality(quality);
}

export function applyInteriorLighting(
  ctx: EngineContext,
  interior: BuiltShopInterior,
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
  const highBoost = ctx.activeQuality === "high" ? 0.06 : 0;
  renderer.toneMappingExposure = 1.04 + highBoost;
  ambientLight.color.set(interior.ambientHex);
  ambientLight.intensity = interior.ambientIntensity;
  hemiLight.color.set(interior.hemiSkyHex);
  hemiLight.groundColor.set(interior.hemiGroundHex);
  hemiLight.intensity =
    interior.hemiIntensity + (ctx.activeQuality === "high" ? 0.1 : 0);
  sunLight.color.set("#FFFDF7");
  sunLight.intensity = interior.sunIntensity;
  sunLight.position.set(6, 16, 10);
  sunLight.target.position.set(0, 0, 0);
  sunLight.target.updateMatrixWorld();
  rimLight.color.set("#FFE8C8");
  rimLight.intensity = ctx.activeQuality === "eco" ? 0.25 : 0.46;
  rimLight.position.set(-8, 10, -8);
  envCache.applyInterior(
    interior.hemiSkyHex,
    interior.hemiGroundHex,
    ctx.activeQuality !== "eco",
  );
  // Tighten shadow frustum dynamically to match shop interior room dimensions!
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

export function applySkyMood(ctx: EngineContext, mood: WorldSkyMood) {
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
  const sky = getSkyPalette(mood);
  ctx.currentSky = sky;
  setWorldSoundtrackSkyPhase(sky.phase);
  sceneBgColor.set(sky.sceneBg);
  sceneFog.color.set(sky.fogColor);
  const highBoost = ctx.activeQuality === "high" ? 0.06 : 0;
  renderer.toneMappingExposure = sky.exposure + highBoost;
  ambientLight.color.set(sky.ambientColor);
  ambientLight.intensity = sky.ambientIntensity;
  hemiLight.color.set(sky.hemiSkyColor);
  hemiLight.groundColor.set(sky.hemiGroundColor);
  hemiLight.intensity = sky.hemiIntensity + (ctx.activeQuality === "high" ? 0.1 : 0);
  sunLight.color.set(sky.sunColor);
  sunLight.intensity = sky.sunIntensity;
  const anchorX = ctx.lastShadowAnchorX;
  const anchorZ = ctx.lastShadowAnchorZ;
  sunLight.position.set(anchorX + sky.sunPos[0], sky.sunPos[1], anchorZ + sky.sunPos[2]);
  sunLight.target.position.set(anchorX, 0, anchorZ);
  sunLight.target.updateMatrixWorld();
  const rim = getRimLightParams(sky.phase);
  rimLight.color.set(rim.color);
  rimLight.intensity =
    ctx.activeQuality === "eco" ? rim.intensity * 0.5 : rim.intensity;
  rimLight.position.set(rim.position[0], rim.position[1], rim.position[2]);
  envCache.applyOutdoorSky(sky, ctx.activeQuality !== "eco");
  sunLight.shadow.camera.left = -44;
  sunLight.shadow.camera.right = 44;
  sunLight.shadow.camera.top = 44;
  sunLight.shadow.camera.bottom = -44;
  sunLight.shadow.camera.far = 148;
  sunLight.shadow.camera.updateProjectionMatrix();

  room.studioLight.intensity = Math.max(0.45, sky.pendantIntensity * 1.1);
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
  room.windowSpillMat.opacity =
    ctx.activeQuality === "eco"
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
  // Re-bake static shadow map once when sun angle changes
  renderer.shadowMap.needsUpdate = true;
}

export function syncAnalogClock(ctx: EngineContext) {
  const clk = getManilaClockParts();
  ctx.room.clockMinuteHand.rotation.z = -(clk.minute / 60) * Math.PI * 2;
  ctx.room.clockHourHand.rotation.z =
    -(((clk.hour24 % 12) + clk.minute / 60) / 12) * Math.PI * 2;
}

/**
 * Dynamic player-following local shadow frustum (texel-snapped to 4m grid):
 * keeps shadows razor-sharp across the 150m x 100m expanded island while ONLY
 * rebaking the shadow map when the player travels > 12m (0% per-frame cost!).
 */
export function updateDynamicSunShadow(ctx: EngineContext, playerX3d: number, playerZ3d: number) {
  if (ctx.activeInterior || ctx.activeQuality === "eco") return;
  const dx = playerX3d - ctx.lastShadowAnchorX;
  const dz = playerZ3d - ctx.lastShadowAnchorZ;
  if (dx * dx + dz * dz < 144) return;
  const snapX = Math.round(playerX3d / 4) * 4;
  const snapZ = Math.round(playerZ3d / 4) * 4;
  ctx.lastShadowAnchorX = snapX;
  ctx.lastShadowAnchorZ = snapZ;
  const sp = ctx.currentSky.sunPos;
  ctx.sunLight.position.set(snapX + sp[0], sp[1], snapZ + sp[2]);
  ctx.sunLight.target.position.set(snapX, 0, snapZ);
  ctx.sunLight.target.updateMatrixWorld();
  ctx.renderer.shadowMap.needsUpdate = true;
}
