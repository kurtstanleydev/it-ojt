import type * as THREE from "three";
import { lagoonGeometry, palmLeaf, palmTrunk } from "@/lib/world/outdoors/island-geometry";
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
  pitch: number;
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
  grassTex.repeat.set(22, 16);
  const cliffEarthMat = new three.MeshLambertMaterial({ color: "#A47449" });
  const cliffLowerMat = new three.MeshLambertMaterial({ color: "#8C603B" });
  const turfLipMat = new three.MeshLambertMaterial({ color: "#68B55B" });

  const groundMesh = new three.Mesh(new three.BoxGeometry(222, 1.0, 158), [
    cliffEarthMat,
    cliffEarthMat,
    new three.MeshLambertMaterial({ map: grassTex }),
    cliffEarthMat,
    cliffEarthMat,
    cliffEarthMat,
  ]);
  groundMesh.position.set(0, -0.5, 7.5);
  groundMesh.receiveShadow = true;
  groundMesh.userData.isFloor = true;
  parent.add(groundMesh);

  // Subtle rounded grass turf overhang collar around cliff top (adds ACNH silhouette richness)
  const turfCollar = new three.Mesh(new three.BoxGeometry(222.8, 0.22, 158.8), turfLipMat);
  turfCollar.position.set(0, -0.14, 7.5);
  parent.add(turfCollar);

  // Lower rocky earthen bluff terrace stepping down onto the sandy beach
  const bluffTerrace = new three.Mesh(new three.BoxGeometry(224.6, 0.44, 160.6), cliffLowerMat);
  bluffTerrace.position.set(0, -0.78, 7.5);
  parent.add(bluffTerrace);

  // Wide Golden Sandy Beach Shelf + Shallow Turquoise Lagoon Collar + Animated Seafoam + Deep Ocean
  const sandTex = createBeachSandTexture(three, anisotropy);
  sandTex.repeat.set(22, 18);
  const sandRim = new three.Mesh(
    new three.BoxGeometry(234.0, 0.82, 170.0),
    new three.MeshLambertMaterial({ map: sandTex }),
  );
  sandRim.position.set(0, -1.24, 7.5);
  sandRim.receiveShadow = true;
  parent.add(sandRim);

  // Narrow lace of wash, with gaps so the shoreline is not a solid white border.
  const foamTex = makeCanvasTexture(three, 256, 32, (ctx) => {
    for (let x = 0; x < 256; x++) {
      const t = x * Math.PI / 128;
      const h = 14 + 5 * Math.sin(t * 3) + 3 * Math.cos(t * 7);
      ctx.fillStyle = "rgba(242,255,247,0.48)";
      ctx.fillRect(x, 31 - h, 1, h);
      ctx.fillStyle = "rgba(255,255,255,0.96)";
      ctx.fillRect(x, 30 - h, 1, 4);
    }
  }, { repeatX: 1, repeatY: 1 });
  const seaFoam = new three.Mesh(
    lagoonGeometry(three, true),
    new three.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: 0.68, depthWrite: false }),
  );
  seaFoam.position.y = -1.33;
  parent.add(seaFoam);

  const oceanWaterTex = createWaterRippleTexture(three, anisotropy);
  const oceanBumpTex = createWaterBumpTexture(three, anisotropy);
  const ocean = new three.Mesh(
    lagoonGeometry(three, false),
    new three.MeshStandardMaterial({
      map: oceanWaterTex,
      vertexColors: true,
      bumpMap: oceanBumpTex,
      bumpScale: 0.09,
      roughness: 0.32,
      metalness: 0.06,
    }),
  );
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
    { x: -114.5, z: 68.0, yaw: 0.4, scale: 1.15, yBase: -0.82 },
    { x: -96.0, z: 89.5, yaw: 1.1, scale: 1.18, yBase: -0.82 },
    { x: -58.0, z: 89.8, yaw: 1.5, scale: 1.1, yBase: -0.82 },
    { x: -24.0, z: 90.0, yaw: 1.4, scale: 1.12, yBase: -0.82 },
    { x: 6.0, z: 90.0, yaw: 1.7, scale: 1.08, yBase: -0.82 },
    { x: 34.0, z: 89.8, yaw: 1.9, scale: 1.14, yBase: -0.82 },
    { x: 88.0, z: 89.4, yaw: 2.3, scale: 1.16, yBase: -0.82 },
    { x: 114.5, z: 62.0, yaw: 2.7, scale: 1.1, yBase: -0.82 },
    { x: 114.5, z: 22.0, yaw: 3.0, scale: 1.06, yBase: -0.82 },
    { x: 114.5, z: -18.0, yaw: 3.3, scale: 1.1, yBase: -0.82 },
    { x: 114.0, z: -58.0, yaw: 3.9, scale: 1.12, yBase: -0.82 },
    { x: 74.0, z: -74.5, yaw: 4.5, scale: 1.08, yBase: -0.82 },
    { x: 24.0, z: -74.8, yaw: 4.7, scale: 1.08, yBase: -0.82 },
    { x: -24.0, z: -74.8, yaw: -1.5, scale: 1.08, yBase: -0.82 },
    { x: -74.0, z: -74.5, yaw: -1.3, scale: 1.08, yBase: -0.82 },
    { x: -114.0, z: -58.0, yaw: -0.5, scale: 1.12, yBase: -0.82 },
    { x: -114.5, z: -16.0, yaw: -0.1, scale: 1.08, yBase: -0.82 },
    { x: -114.5, z: 24.0, yaw: 0.2, scale: 1.1, yBase: -0.82 },
  ];

  const palmBarkMat = new three.MeshLambertMaterial({
    map: createBarkTexture(three, anisotropy),
    color: "#B68C63",
  });
  const palmTrunkInst = new three.InstancedMesh(palmTrunk(three), palmBarkMat, palmSpecs.length);
  palmTrunkInst.castShadow = true;
  const fronds = 9;
  const palmFrondMat = new three.MeshLambertMaterial({ vertexColors: true, side: three.DoubleSide });
  const palmFrondInst = new three.InstancedMesh(palmLeaf(three), palmFrondMat, palmSpecs.length * fronds);
  const frondColor = new three.Color();
  palmFrondInst.castShadow = true;

  const coconutGeo = new three.SphereGeometry(0.16, 7, 6);
  const coconutMat = new three.MeshLambertMaterial({ color: "#6D4C2F" });
  const coconutInst = new three.InstancedMesh(coconutGeo, coconutMat, palmSpecs.length * 3);

  const palmFrondMeta: PalmFrondMeta[] = [];

  let frondIdx = 0;
  let nutIdx = 0;
  palmSpecs.forEach((p, pIdx) => {
    const dxDir = Math.cos(p.yaw);
    const dzDir = Math.sin(p.yaw);
    const topX = p.x + dxDir * 1.18 * p.scale;
    const topY = p.yBase + 3.68 * p.scale;
    const topZ = p.z + dzDir * 1.18 * p.scale;
    dummy.position.set(p.x, p.yBase, p.z);
    dummy.rotation.set(0, -p.yaw, 0);
    dummy.scale.setScalar(p.scale);
    dummy.updateMatrix();
    palmTrunkInst.setMatrixAt(pIdx, dummy.matrix);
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
    for (let f = 0; f < fronds; f++) {
      const pitch = f % 3 === 0 ? -0.51 : 0.04 + 0.16 * (f % 2);
      const scale = p.scale * (f % 3 === 0 ? 0.76 : 1);
      const yaw = Math.PI * 2 * f / fronds + p.yaw;
      palmFrondMeta.push({ x: topX, y: topY, z: topZ, yaw, pitch, scale, phase: pIdx * 0.7 + f * 0.45 });
      dummy.position.set(topX, topY, topZ);
      dummy.rotation.set(pitch, yaw, 0, "YXZ");
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      palmFrondInst.setMatrixAt(frondIdx, dummy.matrix);
      frondColor.set(f % 3 === 0 ? "#83BB49" : f % 2 ? "#267E4A" : "#419954");
      palmFrondInst.setColorAt(frondIdx++, frondColor);
    }
  });
  dummy.rotation.set(0, 0, 0, "XYZ");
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
    const azimuth = Math.atan2(sky.sunPos[0], sky.sunPos[2]);
    oceanShimmer.position.set(Math.sin(azimuth) * 118, -1.39, Math.cos(azimuth) * 118);
    oceanShimmer.rotation.set(-Math.PI / 2, azimuth, 0, "YXZ");
    seaFoam.material.opacity = sky.isNight ? 0.23 : 0.65;
  }

  function animateCoast(
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
  ) {
    if (reducedMotion || isLowQuality(quality)) return;
    foamTex.offset.x = (foamTex.offset.x + dt * 0.028) % 1;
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
      dummy.position.set(m.x, m.y, m.z);
      dummy.rotation.set(m.pitch + sway, m.yaw, sway * 0.45, "YXZ");
      dummy.scale.setScalar(m.scale);
      dummy.updateMatrix();
      palmFrondInst.setMatrixAt(i, dummy.matrix);
    }
    palmFrondInst.instanceMatrix.needsUpdate = true;

    dummy.rotation.set(0, 0, 0, "XYZ");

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
