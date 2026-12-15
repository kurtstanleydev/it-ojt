import type * as THREE from "three";
import type { WorldShaderUniforms } from "@/lib/world/engine/world-shaders";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface WetSurfaceMaterialSpec {
  readonly material: THREE.MeshStandardMaterial;
  readonly dryRoughness: number;
  readonly wetRoughness: number;
  readonly dryMetalness?: number;
  readonly wetMetalness?: number;
}

export interface WeatherSystemHandles {
  registerWetMaterial: (spec: WetSurfaceMaterialSpec) => void;
  setRaining: (raining: boolean) => void;
  getWetness: () => number;
  setQuality: (quality: WorldGraphicsQuality) => void;
  animate: (
    nowSec: number,
    dt: number,
    playerX3d: number,
    playerZ3d: number,
    cameraYaw: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    isInterior: boolean,
  ) => void;
}

interface RainDropMeta {
  ox: number;
  oy: number;
  oz: number;
  speed: number;
  lenScale: number;
}

interface SplashRingMeta {
  x: number;
  z: number;
  age: number;
  maxAge: number;
}

const MAX_RAIN_DROPS = 280;
const MAX_SPLASH_RINGS = 28;
const RAIN_SPAN_XZ = 34;
const RAIN_HEIGHT = 15;

/**
 * Tropical monsoon rain + wet-surface reflection system (2 draws when raining, 0 when dry/potato).
 * Syncs with `soundscape === "rain"`, driving slanted instanced rain streaks, expanding ground
 * splash ripples, heightened wind gusts, and specular wet asphalt/cobblestone roughness.
 */
export function buildWeatherSystem(
  three: typeof THREE,
  parent: THREE.Object3D,
  shaderUniforms: WorldShaderUniforms,
): WeatherSystemHandles {
  const dummy = new three.Object3D();
  const wetMaterials: WetSurfaceMaterialSpec[] = [];

  const rainGeo = new three.PlaneGeometry(0.017, 0.56);
  const rainMat = new three.MeshBasicMaterial({
    color: "#DCEEFF",
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: three.DoubleSide,
  });
  const rainInst = new three.InstancedMesh(rainGeo, rainMat, MAX_RAIN_DROPS);
  rainInst.frustumCulled = false;
  rainInst.visible = false;
  parent.add(rainInst);

  const splashGeo = new three.RingGeometry(0.055, 0.105, 10);
  splashGeo.rotateX(-Math.PI / 2);
  const splashMat = new three.MeshBasicMaterial({
    color: "#E2F2FF",
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const splashInst = new three.InstancedMesh(splashGeo, splashMat, MAX_SPLASH_RINGS);
  splashInst.frustumCulled = false;
  splashInst.visible = false;
  parent.add(splashInst);

  // Deterministic pseudo-random distribution (zero Math.random churn at runtime)
  const drops: RainDropMeta[] = Array.from({ length: MAX_RAIN_DROPS }, (_, i) => {
    const h1 = ((i * 2654435761) >>> 0) / 4294967296;
    const h2 = (((i + 79) * 2246822519) >>> 0) / 4294967296;
    const h3 = (((i + 157) * 3266489917) >>> 0) / 4294967296;
    return {
      ox: (h1 - 0.5) * RAIN_SPAN_XZ,
      oy: h2 * RAIN_HEIGHT,
      oz: (h3 - 0.5) * RAIN_SPAN_XZ,
      speed: 15.5 + (i % 7) * 1.15,
      lenScale: 0.82 + (i % 5) * 0.11,
    };
  });

  const splashes: SplashRingMeta[] = Array.from({ length: MAX_SPLASH_RINGS }, (_, i) => ({
    x: ((i * 7.3) % 24) - 12,
    z: ((i * 5.9) % 24) - 12,
    age: (i / MAX_SPLASH_RINGS) * 0.55,
    maxAge: 0.42 + (i % 4) * 0.08,
  }));

  let isRaining = false;
  let wetness = 0;
  let lastSyncedWetness = -1;
  let activeDropCount = 180;
  let activeSplashCount = 16;

  function applyWetnessToMaterials(nextWetness: number): void {
    shaderUniforms.uOjtWetness.value = nextWetness;
    if (Math.abs(nextWetness - lastSyncedWetness) < 0.008) return;
    lastSyncedWetness = nextWetness;
    for (let i = 0; i < wetMaterials.length; i += 1) {
      const spec = wetMaterials[i]!;
      spec.material.roughness =
        spec.dryRoughness + (spec.wetRoughness - spec.dryRoughness) * nextWetness;
      if (spec.dryMetalness !== undefined && spec.wetMetalness !== undefined) {
        spec.material.metalness =
          spec.dryMetalness + (spec.wetMetalness - spec.dryMetalness) * nextWetness;
      }
    }
  }

  function setQuality(quality: WorldGraphicsQuality): void {
    const potato = isPotatoQuality(quality);
    activeDropCount = potato
      ? 0
      : quality === "eco"
        ? 95
        : quality === "balanced"
          ? 180
          : MAX_RAIN_DROPS;
    activeSplashCount =
      quality === "high" ? MAX_SPLASH_RINGS : quality === "balanced" ? 16 : 0;
    rainInst.count = activeDropCount;
    splashInst.count = activeSplashCount;
    if (potato) {
      rainInst.visible = false;
      splashInst.visible = false;
    }
  }

  function setRaining(raining: boolean): void {
    isRaining = raining;
  }

  function animate(
    nowSec: number,
    dt: number,
    playerX3d: number,
    playerZ3d: number,
    cameraYaw: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    isInterior: boolean,
  ): void {
    const potato = isPotatoQuality(quality);
    const targetWet = isRaining ? 1 : 0;
    if (wetness !== targetWet) {
      const rate = isRaining ? 0.52 : 0.36;
      if (wetness < targetWet) wetness = Math.min(targetWet, wetness + dt * rate);
      else wetness = Math.max(targetWet, wetness - dt * rate);
    }
    applyWetnessToMaterials(wetness);

    // Sync global GPU foliage/water wind strength (0 on Potato / reducedMotion, gusts in rain)
    shaderUniforms.uOjtWind.value = potato || reducedMotion ? 0 : 1 + wetness * 0.65;

    const showRain = !potato && !isInterior && !reducedMotion && wetness > 0.03 && activeDropCount > 0;
    rainInst.visible = showRain;
    if (showRain) {
      rainMat.opacity = 0.38 * wetness;
      const windDriftX = 1.65;
      for (let i = 0; i < activeDropCount; i += 1) {
        const d = drops[i]!;
        d.oy -= d.speed * dt;
        d.ox += windDriftX * dt;
        if (d.oy < 0.15) {
          d.oy += RAIN_HEIGHT;
        }
        if (d.ox > RAIN_SPAN_XZ * 0.5) d.ox -= RAIN_SPAN_XZ;
        else if (d.ox < -RAIN_SPAN_XZ * 0.5) d.ox += RAIN_SPAN_XZ;

        dummy.position.set(playerX3d + d.ox, d.oy, playerZ3d + d.oz);
        dummy.rotation.set(0, cameraYaw, -0.11, "YXZ");
        dummy.scale.set(1, d.lenScale, 1);
        dummy.updateMatrix();
        rainInst.setMatrixAt(i, dummy.matrix);
      }
      rainInst.instanceMatrix.needsUpdate = true;
    }

    const showSplashes = showRain && activeSplashCount > 0;
    splashInst.visible = showSplashes;
    if (showSplashes) {
      splashMat.opacity = 0.36 * wetness;
      for (let i = 0; i < activeSplashCount; i += 1) {
        const sp = splashes[i]!;
        sp.age += dt;
        if (sp.age >= sp.maxAge) {
          sp.age = 0;
          const seed = nowSec * 17.3 + i * 2.39996;
          sp.x = playerX3d + Math.sin(seed) * 13.5;
          sp.z = playerZ3d + Math.cos(seed * 1.37) * 13.5;
        }
        const t = sp.age / sp.maxAge;
        const scale = 0.45 + t * 2.15;
        dummy.position.set(sp.x, 0.044, sp.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(scale, 1, scale);
        dummy.updateMatrix();
        splashInst.setMatrixAt(i, dummy.matrix);
      }
      splashInst.instanceMatrix.needsUpdate = true;
    }
    dummy.rotation.set(0, 0, 0, "XYZ");
  }

  return {
    registerWetMaterial(spec) {
      wetMaterials.push(spec);
      if (wetness > 0.001) {
        spec.material.roughness =
          spec.dryRoughness + (spec.wetRoughness - spec.dryRoughness) * wetness;
      }
    },
    setRaining,
    getWetness: () => wetness,
    setQuality,
    animate,
  };
}
