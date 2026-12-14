import type * as THREE from "three";
import type { SkyPalette } from "@/lib/world/sky";
import { createWaterBumpTexture } from "@/lib/world/three-graphics";
import {
  createBarkTexture,
  createBeachSandTexture,
  createCloverMeadowTexture,
  createSoftRadialTexture,
  createWaterRippleTexture,
  makeCanvasTexture,
} from "@/lib/world/three-textures";
import { isLowQuality } from "@/lib/world/graphics-profile";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface CoastalOceanWildlifeHandles {
  groundMesh: THREE.Mesh;
  oceanWaterTex: THREE.CanvasTexture;
  seaFoam: THREE.Mesh;
  applyCoastSky: (sky: SkyPalette) => void;
  animateCoast: (
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
  ) => void;
}

interface PalmFrondMeta {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  phase: number;
}

interface CoastalSeagull {
  root: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  cx: number;
  cz: number;
  radius: number;
  alt: number;
  speed: number;
  phase: number;
}

/**
 * Builds the layered tropical island terrain, ocean & shimmer plane,
 * 16 instanced swaying curved coconut palms, and 3 soaring articulated seagulls.
 */
export function buildCoastalOceanWildlife(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  dummy: THREE.Object3D,
  anisotropy: number,
): CoastalOceanWildlifeHandles {
  // 1. Layered Island Base: Clover Meadow Top + Overhanging Turf Lip + Terracotta Cliff + Sand Cove + Ocean
  const grassTex = createCloverMeadowTexture(three, anisotropy);
  const cliffEarthMat = new three.MeshLambertMaterial({ color: "#A47449" });
  const cliffLowerMat = new three.MeshLambertMaterial({ color: "#8C603B" });
  const turfLipMat = new three.MeshLambertMaterial({ color: "#68B55B" });

  const groundMesh = new three.Mesh(new three.BoxGeometry(164, 1.0, 114), [
    cliffEarthMat,
    cliffEarthMat,
    new three.MeshLambertMaterial({ map: grassTex }),
    cliffEarthMat,
    cliffEarthMat,
    cliffEarthMat,
  ]);
  groundMesh.position.set(0, -0.5, 0.5);
  groundMesh.receiveShadow = true;
  groundMesh.userData.isFloor = true;
  parent.add(groundMesh);

  // Subtle rounded grass turf overhang collar around cliff top (adds ACNH silhouette richness)
  const turfCollar = new three.Mesh(new three.BoxGeometry(164.6, 0.22, 114.6), turfLipMat);
  turfCollar.position.set(0, -0.14, 0.5);
  parent.add(turfCollar);

  // Lower rocky earthen bluff terrace stepping down onto the sandy beach
  const bluffTerrace = new three.Mesh(new three.BoxGeometry(166.2, 0.44, 116.2), cliffLowerMat);
  bluffTerrace.position.set(0, -0.78, 0.5);
  parent.add(bluffTerrace);

  // Wide Golden Sandy Beach Shelf + Shallow Turquoise Lagoon Collar + Animated Seafoam + Deep Ocean
  const sandTex = createBeachSandTexture(three, anisotropy);
  const sandRim = new three.Mesh(
    new three.BoxGeometry(173.0, 0.82, 123.0),
    new three.MeshLambertMaterial({ map: sandTex }),
  );
  sandRim.position.set(0, -1.24, 0.5);
  sandRim.receiveShadow = true;
  parent.add(sandRim);

  const seaFoam = new three.Mesh(
    new three.BoxGeometry(175.4, 0.14, 125.4),
    new three.MeshBasicMaterial({
      color: "#E8FAFF",
      transparent: true,
      opacity: 0.72,
    }),
  );
  seaFoam.position.set(0, -1.33, 0.5);
  parent.add(seaFoam);

  const lagoonTex = makeCanvasTexture(
    three,
    128,
    128,
    (ctx) => {
      ctx.filter = "blur(9px)";
      ctx.fillStyle = "rgba(94, 213, 238, 0.72)";
      ctx.beginPath();
      ctx.roundRect(14, 14, 100, 100, 24);
      ctx.fill();
      ctx.filter = "none";
    },
    { mipmaps: false },
  );
  const shallowLagoon = new three.Mesh(
    new three.PlaneGeometry(208, 158),
    new three.MeshBasicMaterial({
      map: lagoonTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  shallowLagoon.rotation.x = -Math.PI / 2;
  shallowLagoon.position.set(0, -1.36, 0.5);
  parent.add(shallowLagoon);

  const oceanWaterTex = createWaterRippleTexture(three, anisotropy);
  const oceanBumpTex = createWaterBumpTexture(three, anisotropy);
  const ocean = new three.Mesh(
    new three.PlaneGeometry(660, 660),
    new three.MeshStandardMaterial({
      map: oceanWaterTex,
      bumpMap: oceanBumpTex,
      bumpScale: 0.09,
      roughness: 0.24,
      metalness: 0.16,
    }),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -1.42;
  parent.add(ocean);

  // Soft sun/moon horizon water sparkle path synced to sky azimuth
  const shimmerTex = createSoftRadialTexture(
    three,
    "rgba(255, 250, 224, 0.72)",
    "rgba(255, 250, 224, 0)",
  );
  const oceanShimmerMat = new three.MeshBasicMaterial({
    map: shimmerTex,
    color: "#FFF6CC",
    transparent: true,
    opacity: 0.32,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const oceanShimmer = new three.Mesh(new three.PlaneGeometry(28, 66), oceanShimmerMat);
  oceanShimmer.rotation.x = -Math.PI / 2;
  oceanShimmer.position.set(16, -1.39, -54);
  balancedGroup.add(oceanShimmer);

  // 2. Instanced Curved Tropical Coconut Palm Trees (18 coastal palms along the expanded sandy beaches!)
  const palmSpecs: ReadonlyArray<{ x: number; z: number; yaw: number; scale: number; yBase: number }> = [
    { x: -84.2, z: 46.5, yaw: 0.4, scale: 1.12, yBase: -0.82 },
    { x: -74.0, z: 59.6, yaw: 1.1, scale: 1.16, yBase: -0.82 },
    { x: -46.0, z: 59.8, yaw: 1.5, scale: 1.06, yBase: -0.82 },
    { x: -18.5, z: 60.0, yaw: 1.4, scale: 1.08, yBase: -0.82 },
    { x: 4.0, z: 60.0, yaw: 1.7, scale: 1.06, yBase: -0.82 },
    { x: 26.2, z: 59.8, yaw: 1.9, scale: 1.12, yBase: -0.82 },
    { x: 66.5, z: 59.4, yaw: 2.3, scale: 1.14, yBase: -0.82 },
    { x: 84.4, z: 42.0, yaw: 2.7, scale: 1.08, yBase: -0.82 },
    { x: 84.4, z: 12.0, yaw: 3.0, scale: 1.04, yBase: -0.82 },
    { x: 84.4, z: -18.0, yaw: 3.3, scale: 1.08, yBase: -0.82 },
    { x: 83.8, z: -48.0, yaw: 3.9, scale: 1.1, yBase: -0.82 },
    { x: 54.0, z: -58.8, yaw: 4.5, scale: 1.04, yBase: -0.82 },
    { x: 18.0, z: -59.0, yaw: 4.7, scale: 1.04, yBase: -0.82 },
    { x: -18.0, z: -59.0, yaw: -1.5, scale: 1.04, yBase: -0.82 },
    { x: -54.0, z: -58.8, yaw: -1.3, scale: 1.06, yBase: -0.82 },
    { x: -83.8, z: -48.0, yaw: -0.5, scale: 1.1, yBase: -0.82 },
    { x: -84.4, z: -16.5, yaw: -0.1, scale: 1.06, yBase: -0.82 },
    { x: -84.4, z: 14.5, yaw: 0.2, scale: 1.08, yBase: -0.82 },
  ];

  const palmBarkMat = new three.MeshLambertMaterial({
    map: createBarkTexture(three, anisotropy),
    color: "#B68C63",
  });
  const palmSegGeo = new three.CylinderGeometry(0.16, 0.21, 1.08, 7);
  const palmTrunkInst = new three.InstancedMesh(palmSegGeo, palmBarkMat, palmSpecs.length * 4);
  palmTrunkInst.castShadow = true;

  const palmFrondGeo = new three.BoxGeometry(0.38, 0.06, 1.75);
  const palmFrondMat = new three.MeshLambertMaterial({ color: "#4CAF50" });
  const palmFrondInst = new three.InstancedMesh(palmFrondGeo, palmFrondMat, palmSpecs.length * 6);
  palmFrondInst.castShadow = true;

  const coconutGeo = new three.SphereGeometry(0.16, 7, 6);
  const coconutMat = new three.MeshLambertMaterial({ color: "#6D4C2F" });
  const coconutInst = new three.InstancedMesh(coconutGeo, coconutMat, palmSpecs.length * 3);

  const palmFrondMeta: PalmFrondMeta[] = [];

  let segIdx = 0;
  let frondIdx = 0;
  let nutIdx = 0;
  palmSpecs.forEach((p, pIdx) => {
    const dxDir = Math.cos(p.yaw);
    const dzDir = Math.sin(p.yaw);
    let topX = p.x;
    let topY = p.yBase;
    let topZ = p.z;
    for (let s = 0; s < 4; s += 1) {
      const lean = (s + 0.5) * 0.22 * p.scale;
      const sx = p.x + dxDir * lean * (s * 0.42);
      const sy = p.yBase + (s + 0.5) * 0.92 * p.scale;
      const sz = p.z + dzDir * lean * (s * 0.42);
      const shrink = 1 - s * 0.14;
      dummy.position.set(sx, sy, sz);
      dummy.rotation.set(dzDir * (0.08 + s * 0.07), 0, -dxDir * (0.08 + s * 0.07));
      dummy.scale.set(p.scale * shrink, p.scale, p.scale * shrink);
      dummy.updateMatrix();
      palmTrunkInst.setMatrixAt(segIdx, dummy.matrix);
      segIdx += 1;
      if (s === 3) {
        topX = sx + dxDir * 0.22 * p.scale;
        topY = sy + 0.46 * p.scale;
        topZ = sz + dzDir * 0.22 * p.scale;
      }
    }
    for (let c = 0; c < 3; c += 1) {
      const ca = (Math.PI * 2 * c) / 3 + p.yaw;
      dummy.position.set(
        topX + Math.cos(ca) * 0.22 * p.scale,
        topY - 0.16 * p.scale,
        topZ + Math.sin(ca) * 0.22 * p.scale,
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      coconutInst.setMatrixAt(nutIdx, dummy.matrix);
      nutIdx += 1;
    }
    for (let f = 0; f < 6; f += 1) {
      const fa = (Math.PI * 2 * f) / 6 + p.yaw;
      const fx = topX + Math.sin(fa) * 0.82 * p.scale;
      const fy = topY + 0.08 * p.scale;
      const fz = topZ + Math.cos(fa) * 0.82 * p.scale;
      palmFrondMeta.push({ x: fx, y: fy, z: fz, yaw: fa, scale: p.scale, phase: pIdx * 0.7 + f * 0.45 });
      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(0.32, fa, 0);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      palmFrondInst.setMatrixAt(frondIdx, dummy.matrix);
      frondIdx += 1;
    }
  });
  palmTrunkInst.instanceMatrix.needsUpdate = true;
  palmFrondInst.instanceMatrix.needsUpdate = true;
  coconutInst.instanceMatrix.needsUpdate = true;
  palmTrunkInst.frustumCulled = false;
  palmFrondInst.frustumCulled = false;
  coconutInst.frustumCulled = false;
  parent.add(palmTrunkInst, palmFrondInst, coconutInst);

  // 7. Three Soaring Coastal Seagulls with Articulated Flapping Wings (Balanced/High)
  const gullBodyGeo = new three.SphereGeometry(0.14, 7, 6);
  const gullWingGeo = new three.BoxGeometry(0.54, 0.035, 0.18);
  const gullMat = new three.MeshLambertMaterial({ color: "#FFFDF9" });
  const gullTipMat = new three.MeshLambertMaterial({ color: "#475569" });
  const gullBeakMat = new three.MeshLambertMaterial({ color: "#F59E0B" });
  const gullBeakGeo = new three.ConeGeometry(0.035, 0.12, 5);
  const gulls: CoastalSeagull[] = [];

  for (const [cx, cz, radius, alt, speed, phase] of [
    [46, -24, 14.5, 10.6, 0.4, 0.0],
    [-38, 28, 15.5, 11.8, 0.34, 2.2],
    [8, -34, 18.0, 12.4, 0.3, 4.4],
  ] as const) {
    const gRoot = new three.Group();
    const body = new three.Mesh(gullBodyGeo, gullMat);
    body.scale.set(0.85, 0.65, 1.9);
    gRoot.add(body);
    const beak = new three.Mesh(gullBeakGeo, gullBeakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.z = 0.28;
    gRoot.add(beak);

    const makeWing = (dir: -1 | 1) => {
      const wp = new three.Group();
      wp.position.set(dir * 0.08, 0.02, 0);
      const inner = new three.Mesh(gullWingGeo, gullMat);
      inner.position.x = dir * 0.26;
      wp.add(inner);
      const tip = new three.Mesh(gullWingGeo, gullTipMat);
      tip.scale.set(0.38, 0.9, 0.78);
      tip.position.set(dir * 0.56, 0, -0.02);
      wp.add(tip);
      gRoot.add(wp);
      return wp;
    };
    const leftWing = makeWing(-1);
    const rightWing = makeWing(1);
    balancedGroup.add(gRoot);
    gulls.push({ root: gRoot, leftWing, rightWing, cx, cz, radius, alt, speed, phase });
  }

  function applyCoastSky(sky: SkyPalette) {
    oceanShimmerMat.color.set(
      sky.isNight
        ? "#93C5FD"
        : sky.phase === "uwian"
          ? "#FDBA74"
          : sky.phase === "dawn"
            ? "#FDE68A"
            : "#FFFDF5",
    );
    oceanShimmerMat.opacity = sky.isNight ? 0.22 : sky.phase === "uwian" ? 0.44 : 0.3;
    oceanShimmer.position.x = sky.sunPos[0] * 1.45;
  }

  function animateCoast(
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
  ) {
    if (reducedMotion || isLowQuality(quality)) return;
    oceanWaterTex.offset.x = (oceanWaterTex.offset.x + dt * 0.032) % 1;
    oceanWaterTex.offset.y = (oceanWaterTex.offset.y + dt * 0.014) % 1;
    oceanBumpTex.offset.x = (oceanBumpTex.offset.x - dt * 0.024) % 1;
    oceanBumpTex.offset.y = (oceanBumpTex.offset.y + dt * 0.018) % 1;
    oceanShimmer.scale.x = 1 + Math.sin(nowSec * 1.8) * 0.1;

    // Gentle tropical breeze swaying all coconut palm crowns
    for (let i = 0; i < palmFrondMeta.length; i += 1) {
      const m = palmFrondMeta[i];
      if (!m) continue;
      const sway = Math.sin(nowSec * 1.65 + m.phase) * 0.085;
      dummy.position.set(m.x, m.y + sway * 0.18, m.z);
      dummy.rotation.set(0.32 + sway, m.yaw, sway * 0.45);
      dummy.scale.setScalar(m.scale);
      dummy.updateMatrix();
      palmFrondInst.setMatrixAt(i, dummy.matrix);
    }
    palmFrondInst.instanceMatrix.needsUpdate = true;

    // Soaring coastal seagulls gliding & flapping over the tropical lagoon
    for (const g of gulls) {
      const a = nowSec * g.speed + g.phase;
      const gx = g.cx + Math.cos(a) * g.radius;
      const gz = g.cz + Math.sin(a) * g.radius;
      const gy = g.alt + Math.sin(nowSec * 1.2 + g.phase) * 0.45;
      g.root.position.set(gx, gy, gz);
      g.root.rotation.y = -a;
      g.root.rotation.z = -0.18;
      // Alternating calm glide & rhythmic wing flaps
      const flapCycle =
        Math.sin(nowSec * 0.55 + g.phase) > -0.15 ? Math.sin(nowSec * 6.8 + g.phase) * 0.45 : 0.12;
      g.leftWing.rotation.z = flapCycle;
      g.rightWing.rotation.z = -flapCycle;
    }
  }

  return {
    groundMesh,
    oceanWaterTex,
    seaFoam,
    applyCoastSky,
    animateCoast,
  };
}
