import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import { CAMPFIRE_POS } from "@/lib/world/layout";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import {
  createFeatheredEarthClearingTexture,
  createSoftRadialTexture,
} from "@/lib/world/three-textures";
import type { HitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

interface FlameTongue {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  baseScaleY: number;
  speed: number;
  phase: number;
}

export interface CampfireHangoutHandles {
  campfireLight: THREE.PointLight;
  interactables: THREE.Object3D[];
  setQuality: (quality: WorldGraphicsQuality) => void;
  animate: (
    nowSec: number,
    isNight: boolean,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
  ) => void;
}

/**
 * Builds the South Park Campfire Hangout:
 * packed-earth clearing, 14 staggered river boulders, glowing coal ash mound,
 * 6 charred teepee firewood logs, 5 sculpted dancing flame tongues, sparks & smoke wisps,
 * timber log bench, stumps, acoustic guitar, and warm meadow fairy-light posts.
 */
export function buildCampfireHangout(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  dummy: THREE.Object3D,
  proxyKit: HitProxyKit,
): CampfireHangoutHandles {
  const campGroup = new three.Group();
  const campX = to3dX(CAMPFIRE_POS.x);
  const campZ = to3dZ(CAMPFIRE_POS.y);
  campGroup.position.set(campX, 0, campZ);

  const clearing = new three.Mesh(
    new three.PlaneGeometry(5.6, 5.6),
    new three.MeshLambertMaterial({
      map: createFeatheredEarthClearingTexture(three, 2),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  clearing.rotation.x = -Math.PI / 2;
  clearing.position.y = 0.018;
  clearing.receiveShadow = true;
  campGroup.add(clearing);

  const pitRockInst = new three.InstancedMesh(
    new three.DodecahedronGeometry(0.18, 1),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    14,
  );
  const rockPalette = [
    new three.Color("#78716C"),
    new three.Color("#64748B"),
    new three.Color("#94A3B8"),
    new three.Color("#57534E"),
  ];
  for (let i = 0; i < 14; i += 1) {
    const a = (Math.PI * 2 * i) / 14;
    const rad = 0.68 + (i % 2) * 0.06;
    dummy.position.set(Math.cos(a) * rad, 0.11 + (i % 3) * 0.02, Math.sin(a) * rad);
    dummy.rotation.set(i * 0.5, i * 0.9, i * 0.3);
    dummy.scale.set(1.18, 0.72 + (i % 2) * 0.14, 0.96);
    dummy.updateMatrix();
    pitRockInst.setMatrixAt(i, dummy.matrix);
    pitRockInst.setColorAt(i, rockPalette[i % rockPalette.length]!);
  }
  pitRockInst.instanceMatrix.needsUpdate = true;
  if (pitRockInst.instanceColor) pitRockInst.instanceColor.needsUpdate = true;
  pitRockInst.computeBoundingSphere();
  campGroup.add(pitRockInst);

  const ashMound = new three.Mesh(
    new three.CylinderGeometry(0.56, 0.64, 0.1, 16),
    new three.MeshLambertMaterial({ color: "#27272A" }),
  );
  ashMound.position.y = 0.05;
  campGroup.add(ashMound);

  const coalMat = new three.MeshStandardMaterial({
    color: "#7C2D12",
    emissive: "#EA580C",
    emissiveIntensity: 1.5,
    roughness: 0.7,
  });
  const coalInst = new three.InstancedMesh(new three.DodecahedronGeometry(0.085, 0), coalMat, 8);
  for (let c = 0; c < 8; c += 1) {
    const ca = (Math.PI * 2 * c) / 8 + 0.3;
    const cr = 0.16 + (c % 3) * 0.11;
    dummy.position.set(Math.cos(ca) * cr, 0.11, Math.sin(ca) * cr);
    dummy.rotation.set(c * 0.4, c * 0.7, 0);
    dummy.scale.set(1.2, 0.6, 1.0);
    dummy.updateMatrix();
    coalInst.setMatrixAt(c, dummy.matrix);
  }
  coalInst.instanceMatrix.needsUpdate = true;
  coalInst.computeBoundingSphere();
  campGroup.add(coalInst);

  const logMat = new three.MeshLambertMaterial({ color: "#7C4D2B" });
  const charMat = new three.MeshLambertMaterial({ color: "#1C1917" });
  const stumpTopMat = new three.MeshLambertMaterial({ color: "#E6C79C" });
  const splitLogGeo = new three.CylinderGeometry(0.068, 0.09, 0.92, 8);
  for (let l = 0; l < 6; l += 1) {
    const la = (Math.PI * 2 * l) / 6 + 0.18;
    const log = new three.Mesh(splitLogGeo, logMat);
    log.position.set(Math.cos(la) * 0.24, 0.28, Math.sin(la) * 0.24);
    log.rotation.order = "YXZ";
    log.rotation.y = -la + Math.PI / 2;
    log.rotation.x = 0.72;
    campGroup.add(log);
  }

  const flameGeo = new three.SphereGeometry(0.16, 10, 9);
  const flameSpecs = [
    { col: "#EF4444", x: 0, y: 0.36, z: 0, sx: 1.55, sy: 2.25, sz: 1.55, spd: 8.5, ph: 0.0, op: 0.85 },
    { col: "#F97316", x: -0.11, y: 0.38, z: 0.07, sx: 1.05, sy: 1.95, sz: 1.05, spd: 11.2, ph: 1.3, op: 0.9 },
    { col: "#FB923C", x: 0.12, y: 0.4, z: -0.06, sx: 1.0, sy: 1.85, sz: 1.0, spd: 10.4, ph: 2.5, op: 0.9 },
    { col: "#FACC15", x: 0.02, y: 0.34, z: 0.04, sx: 0.85, sy: 1.65, sz: 0.85, spd: 13.0, ph: 3.7, op: 0.95 },
    { col: "#FEF9C3", x: -0.02, y: 0.28, z: -0.02, sx: 0.62, sy: 1.15, sz: 0.62, spd: 14.5, ph: 4.8, op: 0.98 },
  ] as const;
  const flameTongues: FlameTongue[] = flameSpecs.map((f) => {
    const mesh = new three.Mesh(
      flameGeo,
      new three.MeshBasicMaterial({ color: f.col, transparent: true, opacity: f.op }),
    );
    mesh.position.set(f.x, f.y, f.z);
    mesh.scale.set(f.sx, f.sy, f.sz);
    campGroup.add(mesh);
    return { mesh, baseX: f.x, baseY: f.y, baseZ: f.z, baseScaleY: f.sy, speed: f.spd, phase: f.ph };
  });

  const sparkInst = new three.InstancedMesh(
    new three.SphereGeometry(0.036, 5, 5),
    new three.MeshBasicMaterial({ color: "#FEF08A" }),
    10,
  );
  sparkInst.frustumCulled = false;
  campGroup.add(sparkInst);

  const smokeInst = new three.InstancedMesh(
    new three.SphereGeometry(0.18, 7, 6),
    new three.MeshBasicMaterial({ color: "#E2E8F0", transparent: true, opacity: 0.22, depthWrite: false }),
    4,
  );
  smokeInst.frustumCulled = false;
  campGroup.add(smokeInst);

  const logBench = new three.Mesh(new three.CylinderGeometry(0.24, 0.24, 2.0, 12), logMat);
  logBench.rotation.z = Math.PI / 2;
  logBench.position.set(0, 0.24, -1.62);
  logBench.castShadow = true;
  campGroup.add(logBench);
  for (const sx of [-1.55, 1.55]) {
    const stump = new three.Mesh(new three.CylinderGeometry(0.28, 0.34, 0.42, 12), logMat);
    stump.position.set(sx, 0.21, -0.35);
    stump.castShadow = true;
    campGroup.add(stump);
    const stumpTop = new three.Mesh(new three.CylinderGeometry(0.26, 0.26, 0.02, 12), stumpTopMat);
    stumpTop.position.set(sx, 0.425, -0.35);
    campGroup.add(stumpTop);
  }

  const guitar = new three.Group();
  guitar.position.set(1.86, 0.42, -0.2);
  guitar.rotation.set(-0.22, -0.5, 0.25);
  const gBody = new three.Mesh(
    new three.CylinderGeometry(0.22, 0.24, 0.1, 12),
    new three.MeshLambertMaterial({ color: "#D97706" }),
  );
  gBody.rotation.x = Math.PI / 2;
  guitar.add(gBody);
  const gHole = new three.Mesh(new three.CircleGeometry(0.075, 10), charMat);
  gHole.position.z = 0.055;
  guitar.add(gHole);
  const gNeck = new three.Mesh(new three.BoxGeometry(0.065, 0.46, 0.04), logMat);
  gNeck.position.y = 0.38;
  guitar.add(gNeck);
  campGroup.add(guitar);

  const postMat = new three.MeshLambertMaterial({ color: "#6D4C30" });
  const bulbMat = new three.MeshBasicMaterial({ color: "#FEF08A" });
  const campPostCoords: ReadonlyArray<[number, number]> = [
    [-2.25, -1.95],
    [2.25, -1.95],
    [-2.25, 1.45],
    [2.25, 1.45],
  ];
  const campPostInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.05, 0.065, 1.9, 7),
    postMat,
    campPostCoords.length,
  );
  campPostInst.castShadow = true;
  const campBulbInst = new three.InstancedMesh(
    new three.SphereGeometry(0.09, 7, 6),
    bulbMat,
    campPostCoords.length,
  );
  campPostCoords.forEach(([lx, lz], idx) => {
    dummy.position.set(campX + lx, 0.95, campZ + lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    campPostInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(campX + lx, 1.92, campZ + lz);
    dummy.updateMatrix();
    campBulbInst.setMatrixAt(idx, dummy.matrix);
  });
  campPostInst.instanceMatrix.needsUpdate = true;
  campBulbInst.instanceMatrix.needsUpdate = true;
  campPostInst.computeBoundingSphere();
  campBulbInst.computeBoundingSphere();
  // Keep collider-backed lantern posts visible across ALL 4 tiers (1:1 collider parity!).
  parent.add(campPostInst);
  balancedGroup.add(campBulbInst);
  parent.add(campGroup);
  optimizeStaticSubtree(three, campGroup, {
    liveRoots: new Set<THREE.Object3D>([
      clearing,
      pitRockInst,
      coalInst,
      sparkInst,
      smokeInst,
      ...flameTongues.map((f) => f.mesh),
    ]),
    disposeReplaced: false,
  });

  const campfireLight = new three.PointLight("#FF9E44", 1.8, 16, 1.25);
  campfireLight.position.set(campX, 1.05, campZ);
  parent.add(campfireLight);

  const campGlowMat = new three.MeshBasicMaterial({
    map: createSoftRadialTexture(three, "rgba(255, 158, 68, 0.64)", "rgba(255, 158, 68, 0)"),
    transparent: true,
    opacity: 0.4,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const campGlowPool = new three.Mesh(new three.PlaneGeometry(6.0, 6.0), campGlowMat);
  campGlowPool.rotation.x = -Math.PI / 2;
  campGlowPool.position.set(campX, 0.032, campZ);
  parent.add(campGlowPool);

  const campProxy = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "campfire",
    2.8,
    1.4,
    3.0,
    campX,
    0.7,
    campZ - 0.35,
  );
  parent.add(campProxy);

  return {
    campfireLight,
    interactables: [campProxy],
    setQuality(quality) {
      const low = isLowQuality(quality);
      sparkInst.visible = !low;
      smokeInst.visible = !low;
    },
    animate(nowSec, isNight, quality, reducedMotion) {
      const potato = isPotatoQuality(quality);
      if (potato) {
        campGlowMat.opacity = isNight ? 0.56 : 0.14;
        coalMat.emissiveIntensity = isNight ? 1.55 : 1.1;
        return;
      }
      const fireFlicker = Math.sin(nowSec * 9.5) * 0.25 + Math.sin(nowSec * 15.2) * 0.1;
      campfireLight.intensity = (isNight ? 2.7 : 1.25) + fireFlicker;
      coalMat.emissiveIntensity = 1.35 + Math.sin(nowSec * 4.5) * 0.35;
      campGlowMat.opacity = (isNight ? 0.6 : 0.22) + fireFlicker * 0.08;

      for (const fl of flameTongues) {
        const wave = reducedMotion ? 0 : Math.sin(nowSec * fl.speed + fl.phase);
        const wave2 = reducedMotion ? 0 : Math.cos(nowSec * (fl.speed * 0.72) + fl.phase);
        fl.mesh.position.set(
          fl.baseX + wave * 0.035,
          fl.baseY + Math.abs(wave) * 0.055,
          fl.baseZ + wave2 * 0.035,
        );
        fl.mesh.scale.y = fl.baseScaleY * (0.86 + Math.abs(wave) * 0.32);
        fl.mesh.rotation.z = wave * 0.18;
        fl.mesh.rotation.x = wave2 * 0.14;
      }

      if (!reducedMotion && !isLowQuality(quality)) {
        for (let s = 0; s < 10; s += 1) {
          const ph = (nowSec * 0.68 + s / 10) % 1;
          const sa = s * 1.9 + nowSec * 1.45;
          dummy.position.set(Math.cos(sa) * 0.34 * ph, 0.45 + ph * 1.65, Math.sin(sa) * 0.34 * ph);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(Math.max(0.05, 1 - ph));
          dummy.updateMatrix();
          sparkInst.setMatrixAt(s, dummy.matrix);
        }
        sparkInst.instanceMatrix.needsUpdate = true;

        for (let sm = 0; sm < 4; sm += 1) {
          const ph = (nowSec * 0.28 + sm / 4) % 1;
          dummy.position.set(
            Math.sin(nowSec * 0.8 + sm * 2) * 0.22 * ph,
            1.05 + ph * 1.75,
            Math.cos(nowSec * 0.7 + sm) * 0.18 * ph,
          );
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(0.55 + ph * 1.35);
          dummy.updateMatrix();
          smokeInst.setMatrixAt(sm, dummy.matrix);
        }
        smokeInst.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
