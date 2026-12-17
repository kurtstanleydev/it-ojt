import type * as THREE from "three";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import type { SkyPalette } from "@/lib/world/sky";
import {
  createMoonSurfaceTexture,
  createSkyDomeTexture,
  createSoftRadialTexture,
} from "@/lib/world/three-textures";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface TerrainAtmosphereHandles {
  skyDome: THREE.Mesh;
  celestialOrb: THREE.Mesh;
  setQuality: (quality: WorldGraphicsQuality) => void;
  applySky: (sky: SkyPalette) => void;
  animate: (
    nowSec: number,
    dt: number,
    isNight: boolean,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
  ) => void;
}

/**
 * Builds sky dome, sun/moon orb & halo, instanced multi-puff drifting clouds,
 * and ambient instanced fireflies, drifting petals & fluttering butterflies.
 */
export function buildTerrainAtmosphere(
  three: typeof THREE,
  parent: THREE.Object3D,
  dummy: THREE.Object3D,
  isCompactDevice: boolean,
): TerrainAtmosphereHandles {
  // 9. Sky Dome, Sun/Moon, Fluffy Multi-Puff Clouds, Fireflies, Petals & Butterflies!
  const skyDomeMat = new three.MeshBasicMaterial({ side: three.BackSide, fog: false, toneMapped: false, depthWrite: false });
  const skyDome = new three.Mesh(new three.SphereGeometry(1, 32, 20), skyDomeMat);
  skyDome.renderOrder = -100;
  parent.add(skyDome);

  // Multi-tinted starfield with realistic warm-gold, ice-blue & crisp-white star colors (0 extra draws).
  const starGeo = new three.BufferGeometry();
  const starCount = 1200;
  const stars = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const elevation = 0.052 + ((i * 659) % 1200) * 0.00072;
    const azimuth = i * 2.39996 + Math.sin(i * 13.7) * 0.26;
    const radius = Math.sqrt(0.94 ** 2 - elevation ** 2);
    stars.set([radius * Math.cos(azimuth), elevation, radius * Math.sin(azimuth)], i * 3);
    const bright = 0.58 + ((i * 73) % 100) * 0.0042;
    const hueKind = i % 7;
    const r = (hueKind === 0 ? 1.0 : hueKind === 1 ? 0.78 : 0.92) * bright;
    const g = (hueKind === 0 ? 0.92 : hueKind === 1 ? 0.89 : 0.95) * bright;
    const b = (hueKind === 0 ? 0.74 : hueKind === 1 ? 1.0 : 1.0) * bright;
    starColors.set([r, g, b], i * 3);
  }
  starGeo.setAttribute("position", new three.BufferAttribute(stars, 3));
  starGeo.setAttribute("color", new three.BufferAttribute(starColors, 3));
  const starField = new three.Points(starGeo, new three.PointsMaterial({
    sizeAttenuation: false, size: 1.45, vertexColors: true, toneMapped: false, fog: false,
  }));
  skyDome.add(starField);

  const moonTex = createMoonSurfaceTexture(three);
  const celestialOrbMat = new three.MeshBasicMaterial({ color: "#FFF7C2", fog: false, toneMapped: false });
  const celestialOrb = new three.Mesh(new three.SphereGeometry(0.028, 24, 16), celestialOrbMat);
  skyDome.add(celestialOrb);

  const haloTex = createSoftRadialTexture(
    three,
    "rgba(255, 245, 200, 0.6)",
    "rgba(255, 245, 200, 0)",
  );
  const celestialHaloMat = new three.MeshBasicMaterial({
    map: haloTex,
    transparent: true,
    opacity: 0.72,
    blending: three.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const celestialHalo = new three.Mesh(new three.PlaneGeometry(0.42, 0.42), celestialHaloMat);
  skyDome.add(celestialHalo);

  // Vertex-colored cumulus puff geometry: bright sunlit crown + cool shaded belly (0 extra draw calls)
  const cloudPuffGeo = new three.SphereGeometry(1, 10, 8);
  const cpPos = cloudPuffGeo.getAttribute("position");
  const cpCols = new Float32Array(cpPos.count * 3);
  for (let i = 0; i < cpPos.count; i += 1) {
    const t = Math.max(0, Math.min(1, (cpPos.getY(i) + 1) * 0.5));
    const shade = 0.72 + t * 0.28;
    cpCols.set([shade * (0.96 + t * 0.04), shade * (0.97 + t * 0.03), Math.min(1, shade * 1.04)], i * 3);
  }
  cloudPuffGeo.setAttribute("color", new three.BufferAttribute(cpCols, 3));
  const cloudMat = new three.MeshLambertMaterial({ color: "#FFFFFF", vertexColors: true });
  // Distribute broad, flattened cumulus banks around the expanded island.
  const cloudBases = Array.from({ length: 14 }, (_, c) => {
    const z = (c % 2 ? -1 : 1) * (96 + (c % 4) * 11) + 7.5;
    return {
      x: -130 + ((c * 113) % 260),
      y: 18 + ((c * 17) % 15),
      z,
      xStretch: 1.1 + 0.22 * Math.sin(z),
      size: 1.9 + (c % 4) * 0.5,
      speed: 0.32 + (c % 5) * 0.07,
    };
  });
  const cloudPuffs: ReadonlyArray<[number, number, number]> = [
    [-2.3, 0, 0.65], [-1.32, 0.16, 1.13], [-0.38, 0.58, 1.34],
    [0.96, 0.29, 1.08], [2.12, 0.06, 0.84],
  ];
  const cloudInst = new three.InstancedMesh(
    cloudPuffGeo,
    cloudMat,
    cloudBases.length * cloudPuffs.length,
  );
  cloudInst.frustumCulled = false;
  parent.add(cloudInst);

  const ambientCount = isCompactDevice ? 12 : 20;
  const fireflyData = Array.from({ length: ambientCount }, (_, i) => {
    const a = (Math.PI * 2 * i) / ambientCount;
    return {
      baseX: Math.cos(a) * (20 + (i % 5) * 3.1),
      baseY: 0.8 + (i % 4) * 0.5,
      baseZ: Math.sin(a) * (14.5 + (i % 4) * 2.4),
      phase: i * 1.3,
    };
  });
  const fireflyInst = new three.InstancedMesh(
    new three.SphereGeometry(0.085, 6, 5),
    new three.MeshBasicMaterial({
      color: "#FDE68A",
      transparent: true,
      opacity: 0.88,
      blending: three.AdditiveBlending,
      depthWrite: false,
    }),
    ambientCount,
  );
  fireflyInst.frustumCulled = false;
  fireflyInst.visible = false;
  parent.add(fireflyInst);

  const petalData = Array.from({ length: ambientCount }, (_, i) => ({
    x: -32 + ((i * 3.4) % 64),
    y: 1.5 + (i % 6) * 1.1,
    z: -16 + ((i * 4.1) % 36),
    vx: 0.34 + (i % 3) * 0.11,
    vy: -0.24 - (i % 2) * 0.08,
    vz: 0.16,
    rx: i * 0.6,
    ry: i * 0.9,
    phase: i * 0.9,
  }));
  const petalInst = new three.InstancedMesh(
    new three.PlaneGeometry(0.16, 0.11),
    new three.MeshBasicMaterial({
      color: "#FFFFFF",
      transparent: true,
      opacity: 0.8,
      side: three.DoubleSide,
    }),
    ambientCount,
  );
  const pinkCol = new three.Color("#FBCFE8");
  const creamCol = new three.Color("#FEF3C7");
  const peachCol = new three.Color("#FED7AA");
  for (let i = 0; i < ambientCount; i += 1) {
    const col = i % 3 === 0 ? pinkCol : i % 3 === 1 ? creamCol : peachCol;
    petalInst.setColorAt(i, col);
  }
  if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
  petalInst.frustumCulled = false;
  parent.add(petalInst);

  const butterflyCount = 6;
  const butterflyData = Array.from({ length: butterflyCount }, (_, i) => ({
    cx: (i - 2.5) * 3.8,
    cz: 2.5 + (i % 2) * 4.5,
    rad: 1.8 + (i % 3) * 0.7,
    phase: i * 1.4,
  }));
  const butterflyInst = new three.InstancedMesh(
    new three.PlaneGeometry(0.28, 0.18),
    new three.MeshBasicMaterial({
      color: "#FFFFFF",
      side: three.DoubleSide,
    }),
    butterflyCount,
  );
  const bCols = [
    new three.Color("#FDE047"),
    new three.Color("#38BDF8"),
    new three.Color("#F472B6"),
  ];
  for (let i = 0; i < butterflyCount; i += 1) {
    const col = bCols[i % bCols.length];
    if (col) butterflyInst.setColorAt(i, col);
  }
  if (butterflyInst.instanceColor) butterflyInst.instanceColor.needsUpdate = true;
  butterflyInst.frustumCulled = false;
  butterflyInst.visible = false;
  parent.add(butterflyInst);

  let activeCloudBases = cloudBases.length;
  let cloudSyncAcc = 0;
  function syncClouds() {
    let idx = 0;
    for (let bi = 0; bi < activeCloudBases; bi += 1) {
      const c = cloudBases[bi]!;
      for (const [ox, oy, r] of cloudPuffs) {
        dummy.position.set(c.x + ox * c.size, c.y + oy * c.size, c.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(r * c.size * c.xStretch, r * c.size * (0.53 + oy * 0.37), r * c.size);
        dummy.updateMatrix();
        cloudInst.setMatrixAt(idx, dummy.matrix);
        idx += 1;
      }
    }
    cloudInst.instanceMatrix.needsUpdate = true;
  }
  syncClouds();

  function setQuality(quality: WorldGraphicsQuality) {
    const potato = isPotatoQuality(quality);
    const targetCount = potato
      ? 0
      : quality === "eco"
        ? Math.min(8, ambientCount)
        : quality === "high"
          ? ambientCount
          : Math.min(14, ambientCount);
    fireflyInst.count = targetCount;
    petalInst.count = targetCount;
    starGeo.setDrawRange(0, potato ? 280 : quality === "eco" ? 500 : quality === "balanced" ? 850 : 1200);
    // Keep 4 static distant clouds on Potato (1 draw call, zero per-frame CPU) so skies never feel empty
    cloudInst.visible = true;
    activeCloudBases = potato ? 4 : quality === "eco" ? 7 : quality === "balanced" ? 10 : 14;
    cloudInst.count = activeCloudBases * cloudPuffs.length;
    syncClouds();
    celestialHalo.visible = !potato;
  }

  let lastSkyKey = "";
  let isWarmGlowPhase = false;
  const skyFwdZ = new three.Vector3(0, 0, 1);
  const celestialDirScratch = new three.Vector3();
  function applySky(sky: SkyPalette) {
    isWarmGlowPhase = sky.isNight || sky.phase === "uwian";
    const skyKey = `${sky.phase}|${sky.skyTop}|${sky.skyHorizon}|${sky.isNight}`;
    if (skyKey !== lastSkyKey) {
      lastSkyKey = skyKey;
      if (skyDomeMat.map) skyDomeMat.map.dispose();
      skyDomeMat.map = createSkyDomeTexture(three, sky);
      skyDomeMat.needsUpdate = true;
    }

    starField.visible = sky.isNight;
    const nextOrbMap = sky.isNight ? moonTex : null;
    if (celestialOrbMat.map !== nextOrbMap) {
      celestialOrbMat.map = nextOrbMap;
      celestialOrbMat.needsUpdate = true;
    }
    celestialOrbMat.color.set(
      sky.isNight ? "#F1F5FF" : sky.phase === "uwian" ? "#FFF0B8" : "#FFFADD",
    );
    cloudMat.color.set(
      sky.isNight
        ? "#4C608C"
        : sky.phase === "uwian"
          ? "#FFC5A3"
          : sky.phase === "dawn"
            ? "#FFE2C8"
            : "#FFFFFF",
    );
    celestialOrb.position.set(...sky.sunPos).setLength(0.91);
    celestialHalo.position.copy(celestialOrb.position);
    celestialDirScratch.copy(celestialOrb.position).normalize().negate();
    celestialHalo.quaternion.setFromUnitVectors(skyFwdZ, celestialDirScratch);
    celestialHaloMat.color.set(sky.sunColor);
    celestialHaloMat.opacity = sky.isNight ? 0.34 : sky.phase === "uwian" ? 0.82 : 0.56;
  }

  function animate(
    nowSec: number,
    dt: number,
    isNight: boolean,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
  ) {
    const low = isLowQuality(quality);
    const potato = isPotatoQuality(quality);
    if (!reducedMotion && !potato) {
      for (let bi = 0; bi < activeCloudBases; bi += 1) {
        const c = cloudBases[bi]!;
        c.x += c.speed * dt;
        if (c.x > 130) c.x = -130;
      }
      cloudSyncAcc += dt;
      if (cloudSyncAcc >= 0.065) {
        cloudSyncAcc = 0;
        syncClouds();
      }
    }

    fireflyInst.visible = (isNight || isWarmGlowPhase) && !low && !reducedMotion;
    if (fireflyInst.visible) {
      const count = fireflyInst.count;
      for (let i = 0; i < count; i += 1) {
        const ff = fireflyData[i];
        if (!ff) continue;
        const pulse = (isNight ? 0.58 : 0.42) + 0.52 * Math.abs(Math.sin(nowSec * 1.9 + ff.phase));
        dummy.position.set(
          ff.baseX + Math.sin(nowSec * 0.75 + ff.phase) * 1.1,
          ff.baseY + Math.cos(nowSec * 1.2 + ff.phase) * 0.36,
          ff.baseZ,
        );
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(pulse);
        dummy.updateMatrix();
        fireflyInst.setMatrixAt(i, dummy.matrix);
      }
      fireflyInst.instanceMatrix.needsUpdate = true;
    }

    const showPetals = !isNight && !reducedMotion && !low;
    petalInst.visible = showPetals;
    if (showPetals) {
      const count = petalInst.count;
      for (let i = 0; i < count; i += 1) {
        const pt = petalData[i];
        if (!pt) continue;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += Math.sin(nowSec + pt.phase) * pt.vz * dt;
        pt.rx += dt * 1.4;
        pt.ry += dt * 1.1;
        if (pt.y < 0.2) {
          pt.y = 7.5;
          pt.x = -34 + ((i * 4.7 + nowSec * 4) % 68);
        }
        dummy.position.set(pt.x, pt.y, pt.z);
        dummy.rotation.set(pt.rx, pt.ry, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        petalInst.setMatrixAt(i, dummy.matrix);
      }
      petalInst.instanceMatrix.needsUpdate = true;
    }

    const showButterflies = !isNight && !reducedMotion && quality === "high";
    butterflyInst.visible = showButterflies;
    if (showButterflies) {
      for (let i = 0; i < butterflyCount; i += 1) {
        const bf = butterflyData[i];
        if (!bf) continue;
        const a = nowSec * 0.85 + bf.phase;
        const bx = bf.cx + Math.cos(a) * bf.rad;
        const bz = bf.cz + Math.sin(a * 1.3) * bf.rad * 0.7;
        const by = 0.85 + Math.sin(nowSec * 3.4 + bf.phase) * 0.28;
        dummy.position.set(bx, by, bz);
        dummy.rotation.set(0.3, -a, Math.sin(nowSec * 16 + i) * 0.45);
        dummy.scale.set(1, 0.55 + Math.abs(Math.sin(nowSec * 16 + i)) * 0.5, 1);
        dummy.updateMatrix();
        butterflyInst.setMatrixAt(i, dummy.matrix);
      }
      butterflyInst.instanceMatrix.needsUpdate = true;
    }
  }

  return {
    skyDome,
    celestialOrb,
    setQuality,
    applySky,
    animate,
  };
}
