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
    color: "#FFB38A",
    intensity: 0.3,
    position: [18, 9, 14],
    envIntensity: 0.28,
  },
  day: {
    color: "#B4E4FF",
    intensity: 0.24,
    position: [-14, 12, 16],
    envIntensity: 0.26,
  },
  uwian: {
    color: "#FF925E",
    intensity: 0.34,
    position: [-18, 8, 12],
    envIntensity: 0.28,
  },
  night: {
    color: "#7FB6FF",
    intensity: 0.22,
    position: [-12, 11, 15],
    envIntensity: 0.2,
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
      pmrem.compileEquirectangularShader();
    }

    const envScene = new three.Scene();
    const skyTex = makeCanvasTexture(
      three,
      128,
      64,
      (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 0, 64);
        g.addColorStop(0, topHex);
        g.addColorStop(0.5, midHex);
        g.addColorStop(0.58, botHex);
        g.addColorStop(1, botHex);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 64);
      },
      { mipmaps: false },
    );
    const domeGeo = new three.SphereGeometry(20, 16, 12);
    const domeMat = new three.MeshBasicMaterial({ map: skyTex, side: three.BackSide });
    envScene.add(new three.Mesh(domeGeo, domeMat));

    const sunGeo = new three.SphereGeometry(1.55, 12, 10);
    const sunMat = new three.MeshBasicMaterial({ color: sunHex });
    sunMat.color.multiplyScalar(2.8);
    const sunOrb = new three.Mesh(sunGeo, sunMat);
    const mag = Math.hypot(sunPos[0], sunPos[1], sunPos[2]) || 1;
    sunOrb.position.set(
      (sunPos[0] / mag) * 14,
      (sunPos[1] / mag) * 14,
      (sunPos[2] / mag) * 14,
    );
    envScene.add(sunOrb);

    // Overhead crisp sky specular panel + warm side fill panel for realistic clearcoat motorcycle & chrome reflections
    const warmPanelGeo = new three.PlaneGeometry(10, 4);
    const warmPanelMat = new three.MeshBasicMaterial({ color: "#FFF7E6", side: three.DoubleSide });
    warmPanelMat.color.multiplyScalar(1.05);
    const bouncePanel = new three.Mesh(warmPanelGeo, warmPanelMat);
    bouncePanel.position.set(-8, 7, 9);
    bouncePanel.lookAt(0, 0, 0);
    envScene.add(bouncePanel);
    const overheadPanel = new three.Mesh(warmPanelGeo, warmPanelMat);
    overheadPanel.position.set(2, 15, 2);
    overheadPanel.rotation.x = Math.PI / 2;
    envScene.add(overheadPanel);

    const rt = pmrem.fromScene(envScene, 0.04);
    domeGeo.dispose();
    domeMat.dispose();
    skyTex.dispose();
    sunGeo.dispose();
    sunMat.dispose();
    warmPanelGeo.dispose();
    warmPanelMat.dispose();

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
