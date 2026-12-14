import type * as THREE from "three";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import type { SkyPalette } from "@/lib/world/sky";
import { createSkyDomeTexture, createSoftRadialTexture } from "@/lib/world/three-textures";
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
  const skyDomeMat = new three.MeshBasicMaterial({ side: three.BackSide, fog: false });
  const skyDome = new three.Mesh(new three.SphereGeometry(250, 18, 12), skyDomeMat);
  parent.add(skyDome);

  const celestialOrbMat = new three.MeshBasicMaterial({ color: "#FFF7C2", fog: false });
  const celestialOrb = new three.Mesh(new three.SphereGeometry(3.4, 14, 14), celestialOrbMat);
  parent.add(celestialOrb);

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
  const celestialHalo = new three.Mesh(new three.PlaneGeometry(24, 24), celestialHaloMat);
  parent.add(celestialHalo);

  const cloudMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  const cloudBases = Array.from({ length: 8 }, (_, c) => ({
    x: -96 + c * 28,
    y: 22.5 + (c % 2) * 3.0,
    z: -68 - (c % 3) * 10.0,
    speed: 0.42 + c * 0.07,
  }));
  const cloudPuffs: ReadonlyArray<[number, number, number]> = [
    [-1.25, -0.05, 0.95],
    [-0.35, 0.38, 1.38],
    [0.65, 0.22, 1.2],
    [1.45, -0.05, 0.92],
  ];
  const cloudInst = new three.InstancedMesh(
    new three.SphereGeometry(1, 10, 8),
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
    new three.MeshBasicMaterial({ color: "#FDE047" }),
    ambientCount,
  );
  fireflyInst.frustumCulled = false;
  fireflyInst.visible = false;
  parent.add(fireflyInst);

  const petalData = Array.from({ length: ambientCount }, (_, i) => ({
    x: -32 + ((i * 3.4) % 64),
    y: 1.5 + (i % 6) * 1.1,
    z: -16 + ((i * 4.1) % 36),
    vx: 0.45 + (i % 3) * 0.14,
    vy: -0.32 - (i % 2) * 0.1,
    vz: 0.18,
    rx: i * 0.6,
    ry: i * 0.9,
    phase: i * 0.9,
  }));
  const petalInst = new three.InstancedMesh(
    new three.PlaneGeometry(0.16, 0.11),
    new three.MeshBasicMaterial({
      color: "#FFFFFF",
      transparent: true,
      opacity: 0.78,
      side: three.DoubleSide,
    }),
    ambientCount,
  );
  const pinkCol = new three.Color("#FBCFE8");
  const creamCol = new three.Color("#FEF08A");
  for (let i = 0; i < ambientCount; i += 1) {
    petalInst.setColorAt(i, i % 2 === 0 ? pinkCol : creamCol);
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

  function syncClouds() {
    let idx = 0;
    for (const c of cloudBases) {
      for (const [ox, oy, r] of cloudPuffs) {
        dummy.position.set(c.x + ox, c.y + oy, c.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(r);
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
    cloudInst.visible = !potato;
    celestialHalo.visible = !potato;
  }

  let lastSkyKey = "";
  function applySky(sky: SkyPalette) {
    const skyKey = `${sky.skyTop}|${sky.skyHorizon}|${sky.isNight}`;
    if (skyKey !== lastSkyKey) {
      lastSkyKey = skyKey;
      if (skyDomeMat.map) skyDomeMat.map.dispose();
      skyDomeMat.map = createSkyDomeTexture(three, sky.skyTop, sky.skyHorizon, sky.isNight);
      skyDomeMat.needsUpdate = true;
    }

    celestialOrbMat.color.set(
      sky.isNight ? "#F8FAFC" : sky.phase === "uwian" ? "#FDBA74" : "#FEF08A",
    );
    cloudMat.color.set(
      sky.isNight
        ? "#6478A8"
        : sky.phase === "uwian"
          ? "#FFCEB4"
          : sky.phase === "dawn"
            ? "#FFE8D4"
            : "#FFFFFF",
    );
    const orbX = sky.sunPos[0] * 3.6;
    const orbY = Math.max(24, sky.sunPos[1] * 2.1);
    celestialOrb.position.set(orbX, orbY, -126);
    celestialHalo.position.set(orbX, orbY, -125.4);
    celestialHaloMat.opacity = sky.isNight ? 0.58 : sky.phase === "uwian" ? 0.88 : 0.78;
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
      for (const c of cloudBases) {
        c.x += c.speed * dt;
        if (c.x > 118) c.x = -118;
      }
      syncClouds();
    }

    fireflyInst.visible = isNight && !low;
    if (fireflyInst.visible) {
      const count = fireflyInst.count;
      for (let i = 0; i < count; i += 1) {
        const ff = fireflyData[i];
        if (!ff) continue;
        const pulse = 0.55 + 0.55 * Math.abs(Math.sin(nowSec * 2.2 + ff.phase));
        dummy.position.set(
          ff.baseX + Math.sin(nowSec * 0.9 + ff.phase) * 1.0,
          ff.baseY + Math.cos(nowSec * 1.4 + ff.phase) * 0.35,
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
