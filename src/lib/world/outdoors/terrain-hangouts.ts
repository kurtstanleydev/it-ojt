import type * as THREE from "three";
import { CAMPFIRE_POS, WISHING_POND_POS } from "@/lib/world/layout";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createSoftRadialTexture } from "@/lib/world/three-textures";
import type { HitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface TerrainHangoutsHandles {
  campfireLight: THREE.PointLight;
  interactables: THREE.Object3D[];
  triggerPondSplash: () => void;
  setQuality: (quality: WorldGraphicsQuality) => void;
  animate: (
    nowSec: number,
    dt: number,
    isNight: boolean,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
  ) => void;
}

/**
 * Builds the outdoor interactive hangout landmarks:
 * - Baroque Wishing Pond Fountain with lotus pads, animated jumping koi, splash ring & droplets
 * - South Park Campfire Hangout with ember bed, 3-layer flames, rising sparks, stump seats & glow pool
 */
export function buildTerrainHangouts(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  dummy: THREE.Object3D,
  proxyKit: HitProxyKit,
): TerrainHangoutsHandles {
  const interactables: THREE.Object3D[] = [];

  // 7. Baroque Wishing Pond Fountain + Multi-Petal Lotus + Animated Swimming Koi Fish!
  const pondGroup = new three.Group();
  const pondX = to3dX(WISHING_POND_POS.x);
  const pondZ = to3dZ(WISHING_POND_POS.y);
  pondGroup.position.set(pondX, 0, pondZ);

  const stoneMat = new three.MeshLambertMaterial({ color: "#E5DFD5" });
  const stoneTrimMat = new three.MeshLambertMaterial({ color: "#D6CFC4" });
  const pondRim = new three.Mesh(new three.TorusGeometry(1.6, 0.25, 10, 28), stoneMat);
  pondRim.rotation.x = Math.PI / 2;
  pondRim.position.y = 0.2;
  pondRim.castShadow = true;
  pondGroup.add(pondRim);
  const pondCoping = new three.Mesh(new three.TorusGeometry(1.6, 0.14, 7, 28), stoneTrimMat);
  pondCoping.rotation.x = Math.PI / 2;
  pondCoping.position.y = 0.36;
  pondGroup.add(pondCoping);

  const pondWater = new three.Mesh(
    new three.CylinderGeometry(1.5, 1.5, 0.14, 28),
    new three.MeshStandardMaterial({
      color: "#38BDF8",
      emissive: "#0284C7",
      emissiveIntensity: 0.25,
      roughness: 0.16,
      metalness: 0.14,
    }),
  );
  pondWater.position.y = 0.14;
  pondGroup.add(pondWater);

  const fBase = new three.Mesh(new three.CylinderGeometry(0.26, 0.42, 0.56, 14), stoneMat);
  fBase.position.y = 0.4;
  fBase.castShadow = true;
  pondGroup.add(fBase);
  const fLowerBowl = new three.Mesh(new three.CylinderGeometry(0.68, 0.32, 0.2, 16), stoneMat);
  fLowerBowl.position.y = 0.72;
  fLowerBowl.castShadow = true;
  pondGroup.add(fLowerBowl);
  const fUpperStem = new three.Mesh(new three.CylinderGeometry(0.14, 0.2, 0.38, 12), stoneTrimMat);
  fUpperStem.position.y = 0.96;
  pondGroup.add(fUpperStem);
  const fUpperBowl = new three.Mesh(new three.CylinderGeometry(0.36, 0.16, 0.14, 14), stoneMat);
  fUpperBowl.position.y = 1.15;
  pondGroup.add(fUpperBowl);
  const fSpire = new three.Mesh(
    new three.SphereGeometry(0.12, 10, 8),
    new three.MeshStandardMaterial({ color: "#FACC15", metalness: 0.65, roughness: 0.25 }),
  );
  fSpire.position.y = 1.3;
  pondGroup.add(fSpire);

  const padMat = new three.MeshLambertMaterial({ color: "#22C55E" });
  for (const [px, pz, r] of [
    [-0.92, 0.38, 0.3],
    [0.86, -0.46, 0.26],
    [0.45, 0.92, 0.22],
  ] as const) {
    const pad = new three.Mesh(new three.CylinderGeometry(r, r, 0.03, 12), padMat);
    pad.position.set(px, 0.23, pz);
    pondGroup.add(pad);
  }
  const lotusMat = new three.MeshLambertMaterial({ color: "#F472B6" });
  for (let lp = 0; lp < 5; lp += 1) {
    const la = (Math.PI * 2 * lp) / 5;
    const petal = new three.Mesh(new three.SphereGeometry(0.085, 7, 6), lotusMat);
    petal.scale.set(1.2, 0.55, 0.75);
    petal.position.set(-0.92 + Math.cos(la) * 0.09, 0.29, 0.38 + Math.sin(la) * 0.09);
    petal.rotation.y = -la;
    pondGroup.add(petal);
  }

  const koiGroup = new three.Group();
  const koiFish: THREE.Group[] = [];
  for (const [col, accent] of [
    ["#F97316", "#FFFFFF"],
    ["#FFFFFF", "#EF4444"],
  ] as const) {
    const fish = new three.Group();
    const fBody = new three.Mesh(
      new three.SphereGeometry(0.11, 8, 7),
      new three.MeshLambertMaterial({ color: col }),
    );
    fBody.scale.set(0.65, 0.45, 1.8);
    fish.add(fBody);
    const fTail = new three.Mesh(
      new three.ConeGeometry(0.08, 0.16, 4),
      new three.MeshLambertMaterial({ color: accent }),
    );
    fTail.rotation.x = Math.PI / 2;
    fTail.position.z = -0.22;
    fish.add(fTail);
    koiGroup.add(fish);
    koiFish.push(fish);
  }
  pondGroup.add(koiGroup);

  const pondSplashMat = new three.MeshBasicMaterial({
    color: "#FEF08A",
    transparent: true,
    opacity: 0,
    side: three.DoubleSide,
    depthWrite: false,
  });
  const pondSplashRing = new three.Mesh(new three.RingGeometry(0.22, 0.34, 24), pondSplashMat);
  pondSplashRing.rotation.x = -Math.PI / 2;
  pondSplashRing.position.y = 0.24;
  pondGroup.add(pondSplashRing);

  const dropInst = new three.InstancedMesh(
    new three.SphereGeometry(0.065, 6, 5),
    new three.MeshBasicMaterial({ color: "#E0F7FF" }),
    8,
  );
  pondGroup.add(dropInst);
  parent.add(pondGroup);

  const pondProxy = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "fountain",
    3.6,
    1.5,
    3.6,
    pondX,
    0.75,
    pondZ,
  );
  parent.add(pondProxy);
  interactables.push(pondProxy);

  // 8. South Park Campfire Hangout (Ember Bed + 3-Layer Flames + Rising Sparks + Stump Seats!)
  const campGroup = new three.Group();
  const campX = to3dX(CAMPFIRE_POS.x);
  const campZ = to3dZ(CAMPFIRE_POS.y);
  campGroup.position.set(campX, 0, campZ);

  const pitRockInst = new three.InstancedMesh(
    new three.DodecahedronGeometry(0.21, 0),
    new three.MeshLambertMaterial({ color: "#94A3B8" }),
    10,
  );
  for (let i = 0; i < 10; i += 1) {
    const a = (Math.PI * 2 * i) / 10;
    dummy.position.set(Math.cos(a) * 0.66, 0.11, Math.sin(a) * 0.66);
    dummy.rotation.set(i * 0.5, i * 0.8, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    pitRockInst.setMatrixAt(i, dummy.matrix);
  }
  pitRockInst.instanceMatrix.needsUpdate = true;
  campGroup.add(pitRockInst);
  const emberBed = new three.Mesh(
    new three.CylinderGeometry(0.52, 0.56, 0.08, 12),
    new three.MeshBasicMaterial({ color: "#EA580C" }),
  );
  emberBed.position.y = 0.05;
  campGroup.add(emberBed);

  const logMat = new three.MeshLambertMaterial({ color: "#7C4D2B" });
  const stumpTopMat = new three.MeshLambertMaterial({ color: "#E6C79C" });
  const fireLogGeo = new three.CylinderGeometry(0.105, 0.115, 1.12, 8);
  for (let l = 0; l < 3; l += 1) {
    const log = new three.Mesh(fireLogGeo, logMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (Math.PI * l) / 3 + 0.25;
    log.position.y = 0.15;
    campGroup.add(log);
  }
  const campfireFlames: THREE.Mesh[] = [];
  for (const f of [
    { color: "#EF4444", r: 0.36, h: 0.84, y: 0.48 },
    { color: "#F97316", r: 0.26, h: 0.68, y: 0.44 },
    { color: "#FEF08A", r: 0.16, h: 0.46, y: 0.38 },
  ]) {
    const flame = new three.Mesh(
      new three.ConeGeometry(f.r, f.h, 8),
      new three.MeshBasicMaterial({ color: f.color }),
    );
    flame.position.y = f.y;
    campGroup.add(flame);
    campfireFlames.push(flame);
  }

  const sparkInst = new three.InstancedMesh(
    new three.SphereGeometry(0.042, 5, 5),
    new three.MeshBasicMaterial({ color: "#FEF08A" }),
    6,
  );
  campGroup.add(sparkInst);

  const logBench = new three.Mesh(new three.CylinderGeometry(0.24, 0.24, 1.95, 12), logMat);
  logBench.rotation.z = Math.PI / 2;
  logBench.position.set(0, 0.24, -1.62);
  logBench.castShadow = true;
  campGroup.add(logBench);
  for (const sx of [-1.55, 1.55]) {
    const stump = new three.Mesh(
      new three.CylinderGeometry(0.28, 0.34, 0.42, 10),
      [logMat, stumpTopMat, logMat],
    );
    stump.position.set(sx, 0.21, -0.35);
    stump.castShadow = true;
    campGroup.add(stump);
  }
  parent.add(campGroup);

  const campfireLight = new three.PointLight("#FF9E44", 1.6, 15, 1.3);
  campfireLight.position.set(campX, 1.0, campZ);
  parent.add(campfireLight);

  const campGlowTex = createSoftRadialTexture(
    three,
    "rgba(255, 158, 68, 0.55)",
    "rgba(255, 158, 68, 0)",
  );
  const campGlowMat = new three.MeshBasicMaterial({
    map: campGlowTex,
    transparent: true,
    opacity: 0.35,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const campGlowPool = new three.Mesh(new three.PlaneGeometry(5.2, 5.2), campGlowMat);
  campGlowPool.rotation.x = -Math.PI / 2;
  campGlowPool.position.set(campX, 0.028, campZ);
  balancedGroup.add(campGlowPool);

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
  interactables.push(campProxy);

  let splashAge = 2;

  function setQuality(quality: WorldGraphicsQuality) {
    koiGroup.visible = quality !== "eco";
    sparkInst.visible = quality !== "eco";
  }

  function animate(
    nowSec: number,
    dt: number,
    isNight: boolean,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
  ) {
    const fireFlicker = Math.sin(nowSec * 9.5) * 0.25 + Math.sin(nowSec * 15.2) * 0.1;
    campfireLight.intensity = (isNight ? 2.5 : 1.15) + fireFlicker;
    campGlowMat.opacity = (isNight ? 0.55 : 0.2) + fireFlicker * 0.08;
    for (let idx = 0; idx < campfireFlames.length; idx += 1) {
      const fl = campfireFlames[idx];
      if (!fl) continue;
      const sway = Math.sin(nowSec * (7 + idx * 2.6) + idx) * 0.08;
      fl.scale.set(
        1 + Math.sin(nowSec * (6 + idx * 2) + idx) * 0.08,
        1 + Math.sin(nowSec * (8.5 + idx * 3) + idx) * 0.18,
        1 + Math.cos(nowSec * (6 + idx * 2) + idx) * 0.08,
      );
      fl.rotation.z = sway;
    }

    if (!reducedMotion) {
      if (quality !== "eco") {
        for (let idx = 0; idx < koiFish.length; idx += 1) {
          const fish = koiFish[idx];
          if (!fish) continue;
          const ang = nowSec * (0.62 + idx * 0.18) + idx * Math.PI;
          const r = 0.88 + idx * 0.16;
          // Playful periodic koi jump arc!
          const jumpPhase = (nowSec * 0.22 + idx * 0.5) % 1;
          const leap = jumpPhase < 0.14 ? Math.sin((jumpPhase / 0.14) * Math.PI) * 0.34 : 0;
          fish.position.set(Math.cos(ang) * r, 0.2 + leap, Math.sin(ang) * r);
          fish.rotation.y = -ang + Math.sin(nowSec * 9 + idx) * 0.1;
          fish.rotation.x = leap > 0.01 ? -Math.cos((jumpPhase / 0.14) * Math.PI) * 0.55 : 0;
        }

        for (let s = 0; s < 6; s += 1) {
          const ph = (nowSec * 0.72 + s / 6) % 1;
          const sa = s * 1.9 + nowSec * 1.4;
          dummy.position.set(Math.cos(sa) * 0.28 * ph, 0.52 + ph * 1.35, Math.sin(sa) * 0.28 * ph);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(Math.max(0.05, 1 - ph));
          dummy.updateMatrix();
          sparkInst.setMatrixAt(s, dummy.matrix);
        }
        sparkInst.instanceMatrix.needsUpdate = true;
      }

      dropInst.visible = quality !== "eco";
      if (dropInst.visible) {
        for (let d = 0; d < 8; d += 1) {
          const phase = (nowSec * 1.15 + d / 8) % 1;
          const angle = (Math.PI * 2 * d) / 8;
          const rad = phase * 0.64;
          const arcY = 1.18 + Math.sin(phase * Math.PI) * 0.36 - phase * 0.9;
          dummy.position.set(
            Math.cos(angle) * rad,
            Math.max(0.22, arcY),
            Math.sin(angle) * rad,
          );
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(1 - phase * 0.35);
          dummy.updateMatrix();
          dropInst.setMatrixAt(d, dummy.matrix);
        }
        dropInst.instanceMatrix.needsUpdate = true;
      }
    }

    if (splashAge < 1.1) {
      splashAge += dt;
      const t = Math.min(1, splashAge / 1.1);
      pondSplashRing.scale.setScalar(0.5 + t * 3.6);
      pondSplashMat.opacity = (1 - t) * 0.9;
    } else {
      pondSplashMat.opacity = 0;
    }
  }

  return {
    campfireLight,
    interactables,
    triggerPondSplash: () => {
      splashAge = 0;
    },
    setQuality,
    animate,
  };
}
