import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import { WISHING_POND_POS } from "@/lib/world/layout";
import { turnedProfile } from "@/lib/world/model-geometry";
import { createSoftRadialTexture } from "@/lib/world/three-textures";
import { buildCampfireHangout } from "@/lib/world/outdoors/terrain-campfire";
import { to3dX, to3dZ } from "@/lib/world/three-room";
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
 * - Cozy South Park Campfire Hangout (delegated to terrain-campfire.ts)
 */
export function buildTerrainHangouts(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  dummy: THREE.Object3D,
  proxyKit: HitProxyKit,
): TerrainHangoutsHandles {
  const interactables: THREE.Object3D[] = [];

  // 1. Baroque Wishing Pond Fountain + Multi-Petal Lotus + Animated Swimming Koi Fish
  const pondGroup = new three.Group();
  const pondX = to3dX(WISHING_POND_POS.x);
  const pondZ = to3dZ(WISHING_POND_POS.y);
  pondGroup.position.set(pondX, 0, pondZ);

  const stoneMat = new three.MeshLambertMaterial({ color: "#D5B995" });
  const stoneTrimMat = new three.MeshLambertMaterial({ color: "#F1DFBD" });
  const pondRim = new three.Mesh(turnedProfile(three, [
    [1.42, -0.2], [1.84, -0.2], [1.84, -0.09], [1.74, -0.066],
    [1.71, 0.086], [1.785, 0.13], [1.785, 0.17], [1.42, 0.17], [1.42, -0.2],
  ], 36), stoneMat);
  pondRim.position.y = 0.2;
  pondRim.castShadow = true;
  pondGroup.add(pondRim);
  const pondCoping = new three.Mesh(new three.TorusGeometry(1.6, 0.14, 7, 28), stoneTrimMat);
  pondCoping.rotation.x = Math.PI / 2;
  pondCoping.position.y = 0.36;
  pondGroup.add(pondCoping);
  const apron = new three.Mesh(
    new three.PlaneGeometry(5.4, 5.4),
    new three.MeshBasicMaterial({
      map: createSoftRadialTexture(three, "rgba(45,31,27,0.72)", "rgba(45,31,27,0)"),
      transparent: true, depthWrite: false, toneMapped: false,
    }),
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = 0.038;
  apron.renderOrder = 1;
  pondGroup.add(apron);

  const pondWaterMat = new three.MeshStandardMaterial({
    color: "#109FAF",
    emissive: "#0284C7",
    emissiveIntensity: 0.12,
    roughness: 0.16,
    metalness: 0.14,
  });
  const pondWater = new three.Mesh(
    new three.CylinderGeometry(1.5, 1.5, 0.14, 28),
    pondWaterMat,
  );
  pondWater.position.y = 0.14;
  pondWater.receiveShadow = true;
  pondGroup.add(pondWater);
  const pondNightGlowMat = new three.MeshBasicMaterial({
    map: createSoftRadialTexture(three, "rgba(56, 224, 245, 0.48)", "rgba(56, 224, 245, 0)"),
    transparent: true,
    opacity: 0,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const pondNightGlow = new three.Mesh(new three.PlaneGeometry(4.4, 4.4), pondNightGlowMat);
  pondNightGlow.rotation.x = -Math.PI / 2;
  pondNightGlow.position.y = 0.225;
  pondGroup.add(pondNightGlow);

  const fBase = new three.Mesh(turnedProfile(three, [
    [0.44, -0.28], [0.44, -0.135], [0.29, -0.09], [0.19, 0.08], [0.26, 0.23], [0.43, 0.28],
  ], 20), stoneMat);
  fBase.position.y = 0.4;
  fBase.castShadow = true;
  pondGroup.add(fBase);
  const bowl = turnedProfile(three, [
    [0.17, -0.16], [0.42, -0.105], [0.56, -0.05], [0.62, 0.042],
    [0.69, 0.062], [0.69, 0.12], [0.608, 0.12], [0.55, 0.044], [0, 0.044],
  ], 24);
  const fLowerBowl = new three.Mesh(bowl, stoneTrimMat);
  fLowerBowl.position.y = 0.72;
  fLowerBowl.castShadow = true;
  pondGroup.add(fLowerBowl);
  const fUpperStem = new three.Mesh(new three.CylinderGeometry(0.14, 0.2, 0.38, 12), stoneTrimMat);
  fUpperStem.position.y = 0.96;
  pondGroup.add(fUpperStem);
  const fUpperBowl = new three.Mesh(bowl, stoneTrimMat);
  fUpperBowl.scale.set(0.54, 0.68, 0.54);
  fUpperBowl.position.y = 1.15;
  pondGroup.add(fUpperBowl);
  const fSpire = new three.Mesh(
    new three.SphereGeometry(0.12, 10, 8),
    new three.MeshStandardMaterial({ color: "#FACC15", metalness: 0.65, roughness: 0.25 }),
  );
  fSpire.position.y = 1.3;
  pondGroup.add(fSpire);

  // Shared curved jets leave the lip and land in the pool, clear of the central stem.
  const jetPath = new three.QuadraticBezierCurve3(
    new three.Vector3(0.56, 0.82, 0),
    new three.Vector3(0.92, 1.19, 0),
    new three.Vector3(1.18, 0.185, 0),
  );
  const streams = new three.InstancedMesh(
    new three.TubeGeometry(jetPath, 10, 0.023, 5, false),
    new three.MeshStandardMaterial({
      color: "#8AE7F5", roughness: 0.18, transparent: true, opacity: 0.81, depthWrite: false,
    }), 8,
  );
  const ripples = new three.InstancedMesh(
    new three.RingGeometry(0.117, 0.14, 16),
    new three.MeshBasicMaterial({ color: "#DDFBFF", transparent: true, opacity: 0.67, depthWrite: false }), 8,
  );
  for (let i = 0; i < 8; i++) {
    const angle = (i % 4) * Math.PI / 2 + (i < 4 ? 0 : Math.PI / 4);
    dummy.position.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.rotation.set(0, angle, 0);
    dummy.updateMatrix();
    streams.setMatrixAt(i, dummy.matrix);
    dummy.position.set(Math.cos(angle) * 1.18, 0.218, -Math.sin(angle) * 1.18);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    ripples.setMatrixAt(i, dummy.matrix);
  }
  streams.instanceMatrix.needsUpdate = true;
  streams.computeBoundingSphere();
  ripples.instanceMatrix.needsUpdate = true;
  ripples.frustumCulled = false;
  pondGroup.add(streams, ripples);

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
  const lotusInnerMat = new three.MeshLambertMaterial({ color: "#FDE047" });
  for (let lp = 0; lp < 6; lp += 1) {
    const la = (Math.PI * 2 * lp) / 6;
    const petal = new three.Mesh(new three.SphereGeometry(0.088, 7, 6), lotusMat);
    petal.scale.set(1.25, 0.52, 0.72);
    petal.position.set(-0.92 + Math.cos(la) * 0.095, 0.285, 0.38 + Math.sin(la) * 0.095);
    petal.rotation.y = -la;
    pondGroup.add(petal);
  }
  const lotusStamen = new three.Mesh(new three.SphereGeometry(0.055, 7, 6), lotusInnerMat);
  lotusStamen.position.set(-0.92, 0.31, 0.38);
  pondGroup.add(lotusStamen);
  // Sculpted classical fountain pedestal flutes, 8 brass spout nozzles & gold collar (0 extra draws via static batch!)
  const brassMat = new three.MeshStandardMaterial({ color: "#EAB308", metalness: 0.75, roughness: 0.2 });
  const fCollar = new three.Mesh(new three.TorusGeometry(0.22, 0.032, 6, 16), brassMat);
  fCollar.rotation.x = Math.PI / 2;
  fCollar.position.y = 0.86;
  const fRimBead = new three.Mesh(new three.TorusGeometry(1.75, 0.045, 6, 28), stoneTrimMat);
  fRimBead.rotation.x = Math.PI / 2;
  fRimBead.position.y = 0.22;
  pondGroup.add(fCollar, fRimBead);
  for (let s = 0; s < 8; s += 1) {
    const a = (s * Math.PI) / 4;
    const spout = new three.Mesh(new three.CylinderGeometry(0.024, 0.036, 0.11, 6), brassMat);
    spout.position.set(Math.cos(a) * 0.61, 0.81, -Math.sin(a) * 0.61);
    spout.rotation.set(0, a, -Math.PI * 0.38);
    const rib = new three.Mesh(new three.CylinderGeometry(0.035, 0.042, 0.36, 6), stoneMat);
    rib.position.set(Math.cos(a) * 0.22, 0.42, -Math.sin(a) * 0.22);
    pondGroup.add(spout, rib);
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
  dropInst.frustumCulled = false;
  pondGroup.add(dropInst);
  parent.add(pondGroup);
  optimizeStaticSubtree(three, pondGroup, {
    liveRoots: new Set<THREE.Object3D>([
      koiGroup,
      pondSplashRing,
      dropInst,
      streams,
      ripples,
      apron,
      pondNightGlow,
    ]),
    liveMaterials: new Set<THREE.Material>([pondWaterMat, pondNightGlowMat]),
    disposeReplaced: true,
    ownerRootForDispose: pondGroup,
  });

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

  // 2. Cozy South Park Campfire Hangout
  const camp = buildCampfireHangout(three, parent, balancedGroup, dummy, proxyKit);
  interactables.push(...camp.interactables);

  let splashAge = 2;

  function setQuality(quality: WorldGraphicsQuality) {
    const potato = isPotatoQuality(quality);
    apron.visible = !potato;
    streams.visible = !potato;
    streams.count = quality === "high" ? 8 : 4;
    ripples.visible = quality === "high";
    koiGroup.visible = !isLowQuality(quality);
    dropInst.visible = !isLowQuality(quality);
    camp.setQuality(quality);
  }

  function animate(
    nowSec: number,
    dt: number,
    isNight: boolean,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
  ) {
    camp.animate(nowSec, isNight, quality, reducedMotion);
    pondWaterMat.emissiveIntensity = isNight ? 0.52 : 0.12;
    pondNightGlowMat.opacity = isNight ? (isPotatoQuality(quality) ? 0.38 : 0.62) : 0;
    pondNightGlow.visible = isNight;

    const low = isLowQuality(quality);
    dropInst.visible = !low && !reducedMotion;
    if (!reducedMotion) {
      if (ripples.visible) ripples.material.opacity = 0.52 + Math.sin(nowSec * 4.6) * 0.25;
      if (!low) {
        for (let idx = 0; idx < koiFish.length; idx += 1) {
          const fish = koiFish[idx];
          if (!fish) continue;
          const ang = nowSec * (0.62 + idx * 0.18) + idx * Math.PI;
          const r = 0.88 + idx * 0.16;
          const jumpPhase = (nowSec * 0.22 + idx * 0.5) % 1;
          const leap = jumpPhase < 0.14 ? Math.sin((jumpPhase / 0.14) * Math.PI) * 0.34 : 0;
          fish.position.set(Math.cos(ang) * r, 0.2 + leap, Math.sin(ang) * r);
          fish.rotation.y = -ang + Math.sin(nowSec * 9 + idx) * 0.1;
          fish.rotation.x = leap > 0.01 ? -Math.cos((jumpPhase / 0.14) * Math.PI) * 0.55 : 0;
        }
      }

      if (dropInst.visible) {
        for (let d = 0; d < 8; d += 1) {
          const phase = (nowSec * 1.15 + d / 8) % 1;
          const angle = (Math.PI * 2 * d) / 8;
          const rad = 0.27 + phase * 0.36;
          const arcY = 1.22 + Math.sin(phase * Math.PI) * 0.16 - phase * 0.42;
          dummy.position.set(Math.cos(angle) * rad, Math.max(0.22, arcY), Math.sin(angle) * rad);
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
    campfireLight: camp.campfireLight,
    interactables,
    triggerPondSplash: () => {
      splashAge = 0;
    },
    setQuality,
    animate,
  };
}
