import type * as THREE from "three";
import type { SkyPalette } from "@/lib/world/sky";
import { makeCanvasTexture } from "@/lib/world/three-textures";
import type { ResolvedSkyPhase } from "@/lib/world/types";

export interface RimLightParams {
  color: string;
  intensity: number;
  position: readonly [number, number, number];
  envIntensity: number;
}

const PHASE_RIM_PARAMS: Record<ResolvedSkyPhase, RimLightParams> = {
  dawn: {
    color: "#FFB082",
    intensity: 0.34,
    position: [18, 9, 14],
    envIntensity: 0.38,
  },
  day: {
    color: "#B4E4FF",
    intensity: 0.26,
    position: [-14, 12, 16],
    envIntensity: 0.36,
  },
  uwian: {
    color: "#FF8A54",
    intensity: 0.4,
    position: [-18, 8, 12],
    envIntensity: 0.42,
  },
  night: {
    color: "#80BAFF",
    intensity: 0.3,
    position: [-12, 11, 15],
    envIntensity: 0.32,
  },
};

export function getRimLightParams(phase: ResolvedSkyPhase): RimLightParams {
  return PHASE_RIM_PARAMS[phase];
}

/**
 * Generates a lightweight procedural PMREM environment cubemap from a miniature
 * sky/bounce dome + luminous sun card. Built once per sky phase or interior (~2ms),
 * cached in a small Map, and disposed cleanly on engine teardown — giving every
 * MeshStandardMaterial (brass, chrome, water, glass, wood, skin) crisp IBL reflections
 * with zero per-frame GPU cost.
 */
export interface ProceduralEnvCache {
  applyOutdoorSky: (sky: SkyPalette, enabled: boolean, deferIfUncached?: boolean) => void;
  applyInterior: (
    skyHex: string,
    groundHex: string,
    enabled: boolean,
    deferIfUncached?: boolean,
  ) => void;
  dispose: () => void;
}

export function createProceduralEnvCache(
  three: typeof THREE,
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
): ProceduralEnvCache {
  let pmrem: THREE.PMREMGenerator | null = null;
  let disposed = false;
  let pendingRafId = 0;
  let requestGen = 0;
  const targets = new Map<string, THREE.WebGLRenderTarget>();

  function cancelPending() {
    if (pendingRafId !== 0 && typeof window !== "undefined") {
      window.cancelAnimationFrame(pendingRafId);
    }
    pendingRafId = 0;
  }

  function getOrBuild(
    key: string,
    topHex: string,
    midHex: string,
    botHex: string,
    sunHex: string,
    sunPos: readonly [number, number, number],
  ): THREE.Texture {
    const existing = targets.get(key);
    if (existing) return existing.texture;

    if (!pmrem) {
      pmrem = new three.PMREMGenerator(renderer);
    }

    // Direct equirectangular Canvas2D reflection map (skips 4-mesh envScene + 6-face cubemap render!)
    const W = 256;
    const H = 128;
    const mag = Math.hypot(sunPos[0], sunPos[1], sunPos[2]) || 1;
    const sx = sunPos[0] / mag;
    const sy = Math.max(-0.98, Math.min(0.98, sunPos[1] / mag));
    const sz = sunPos[2] / mag;
    const sunU = (((Math.atan2(sz, sx) / (Math.PI * 2)) + 0.5) % 1 + 1) % 1;
    const sunV = 0.5 - Math.asin(sy) / Math.PI;

    const skyTex = makeCanvasTexture(
      three,
      W,
      H,
      (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, topHex);
        g.addColorStop(0.42, midHex);
        g.addColorStop(0.51, midHex);
        g.addColorStop(0.56, botHex);
        g.addColorStop(1, botHex);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);

        // Crisp atmospheric horizon reflection band for clean chrome, glass & wet-road speculars
        const horizonBand = ctx.createLinearGradient(0, H * 0.42, 0, H * 0.56);
        horizonBand.addColorStop(0, "rgba(255,250,240,0)");
        horizonBand.addColorStop(0.5, "rgba(255,250,240,0.38)");
        horizonBand.addColorStop(1, "rgba(255,250,240,0)");
        ctx.fillStyle = horizonBand;
        ctx.fillRect(0, H * 0.42, W, H * 0.14);

        // Soft overhead sky specular strip & warm side bounce fill for crisp vehicle/chrome reflections
        const overhead = ctx.createRadialGradient(W * 0.5, H * 0.14, 4, W * 0.5, H * 0.14, W * 0.34);
        overhead.addColorStop(0, "rgba(255,248,232,0.56)");
        overhead.addColorStop(1, "rgba(255,248,232,0)");
        ctx.fillStyle = overhead;
        ctx.fillRect(0, 0, W, H * 0.5);

        const bounce = ctx.createRadialGradient(W * 0.34, H * 0.32, 3, W * 0.34, H * 0.32, W * 0.2);
        bounce.addColorStop(0, "rgba(255,247,230,0.46)");
        bounce.addColorStop(1, "rgba(255,247,230,0)");
        ctx.fillStyle = bounce;
        ctx.fillRect(0, 0, W, H * 0.6);

        // Luminous sun/moon specular orb (wrapped cleanly across horizontal equirectangular seam)
        const sunX = sunU * W;
        const sunY = sunV * H;
        for (const ox of [-W, 0, W]) {
          const cx = sunX + ox;
          if (cx < -48 || cx > W + 48) continue;
          const halo = ctx.createRadialGradient(cx, sunY, 2, cx, sunY, 28);
          halo.addColorStop(0, "#FFFFFF");
          halo.addColorStop(0.28, sunHex);
          halo.addColorStop(1, "rgba(255,248,225,0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(cx, sunY, 28, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      { mipmaps: false },
    );
    skyTex.mapping = three.EquirectangularReflectionMapping;

    const rt = pmrem.fromEquirectangular(skyTex);
    skyTex.dispose();

    targets.set(key, rt);
    return rt.texture;
  }

  function applyOrDeferBuild(
    key: string,
    intensity: number,
    build: () => THREE.Texture,
    deferIfUncached: boolean,
  ) {
    requestGen += 1;
    cancelPending();
    const cached = targets.get(key);
    if (cached) {
      scene.environment = cached.texture;
      scene.environmentIntensity = intensity;
      return;
    }
    if (!deferIfUncached || typeof window === "undefined") {
      scene.environment = build();
      scene.environmentIntensity = intensity;
      return;
    }
    const gen = requestGen;
    pendingRafId = window.requestAnimationFrame(() => {
      pendingRafId = 0;
      if (disposed || gen !== requestGen) return;
      scene.environment = build();
      scene.environmentIntensity = intensity;
    });
  }

  return {
    applyOutdoorSky(sky: SkyPalette, enabled: boolean, deferIfUncached = false) {
      if (!enabled) {
        requestGen += 1;
        cancelPending();
        scene.environment = null;
        return;
      }
      const key = `sky:${sky.phase}`;
      const rim = getRimLightParams(sky.phase);
      applyOrDeferBuild(
        key,
        rim.envIntensity,
        () =>
          getOrBuild(
            key,
            sky.skyTop,
            sky.skyHorizon,
            sky.hemiGroundColor,
            sky.sunColor,
            sky.sunPos,
          ),
        deferIfUncached,
      );
    },
    applyInterior(
      skyHex: string,
      groundHex: string,
      enabled: boolean,
      deferIfUncached = false,
    ) {
      if (!enabled) {
        requestGen += 1;
        cancelPending();
        scene.environment = null;
        return;
      }
      const key = `int:${skyHex}:${groundHex}`;
      applyOrDeferBuild(
        key,
        0.34,
        () => getOrBuild(key, skyHex, "#FFF8EC", groundHex, "#FFF5DC", [6, 14, 8]),
        deferIfUncached,
      );
    },
    dispose() {
      disposed = true;
      requestGen += 1;
      cancelPending();
      scene.environment = null;
      for (const rt of targets.values()) rt.dispose();
      targets.clear();
      pmrem?.dispose();
      pmrem = null;
    },
  };
}

/**
 * Tileable procedural water wave bump map for MeshStandardMaterial ocean & pond
 * surfaces so sunlight & moonlight shimmer organically across gentle tropical ripples.
 */
export function createWaterBumpTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 42; i += 1) {
        const x = (i * 59) % 256;
        const y = (i * 37) % 256;
        const rx = 24 + (i % 4) * 10;
        const ry = 5 + (i % 3) * 3;
        for (const ox of [-256, 0, 256]) {
          for (const oy of [-256, 0, 256]) {
            const g = ctx.createRadialGradient(x + ox, y + oy, 1, x + ox, y + oy, rx);
            g.addColorStop(0, i % 2 === 0 ? "rgba(235,235,235,0.45)" : "rgba(40,40,40,0.35)");
            g.addColorStop(1, "rgba(128,128,128,0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.ellipse(x + ox, y + oy, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    },
    { repeatX: 28, repeatY: 28, anisotropy },
  );
}
