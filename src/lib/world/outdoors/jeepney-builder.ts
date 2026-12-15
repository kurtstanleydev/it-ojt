import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox } from "@/lib/world/model-geometry";
import type { DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import {
  buildJeepneyFrontAndRoof,
  buildJeepneyWheels,
} from "@/lib/world/outdoors/jeepney-parts";
import {
  createJeepneyGrilleTexture,
  createJeepneyPlacardTexture,
  createJeepneySideArtTexture,
  createVehicleSharedTextureCache,
  getJeepneyLiverySpec,
  JEEPNEY_LIVERIES,
  type JeepneyLiveryId,
  type JeepneyLiverySpec,
  type VehicleSharedTextureCache,
} from "@/lib/world/outdoors/jeepney-textures";
import type { RoamingJeepRig } from "@/lib/world/outdoors/traffic-fleet";
import { createSoftRadialTexture } from "@/lib/world/three-textures";

export {
  createVehicleSharedTextureCache,
  getJeepneyLiverySpec,
  JEEPNEY_LIVERIES,
  type JeepneyLiveryId,
  type JeepneyLiverySpec,
  type VehicleSharedTextureCache,
};

/**
 * Builds a sculpted, open-interior Philippine Sarao/Patok Jeepney with tapered hood,
 * arched wheel fenders, rearing chrome hood horses, whip antennas, stainless bullbar,
 * split windshield + sun visor, open tubular roof rack, custom side livery artwork,
 * deep-dish chrome wheels, and 0ms live 4-skin swapping.
 */
export function buildPhilippineJeepneyRig(
  three: typeof THREE,
  mats: DistrictMaterials,
  initialLivery: JeepneyLiveryId,
  anisotropy: number,
  allowSkinSwitch = false,
  texCache?: VehicleSharedTextureCache,
): RoamingJeepRig {
  const { chromeMat, tireMat, glassMat } = mats;
  let currentLivery = getJeepneyLiverySpec(initialLivery);

  const jeep = new three.Group();
  const bodyPivot = new three.Group();
  bodyPivot.rotation.y = Math.PI / 2;
  jeep.add(bodyPivot);

  // Soft contact shadow (reuses shared cache texture when provided)
  const shadowTex =
    texCache?.shadowTex ??
    createSoftRadialTexture(three, "rgba(10, 14, 22, 0.58)", "rgba(10, 14, 22, 0)");
  const jeepShadow = new three.Mesh(
    new three.PlaneGeometry(2.45, 5.25),
    new three.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  jeepShadow.rotation.x = -Math.PI / 2;
  jeepShadow.position.y = 0.039;
  jeep.add(jeepShadow);

  // Quantized PBR materials (hero rideable BAYAN Jeepney gets glossy clearcoat at 0 extra draws!)
  const bodyMat = allowSkinSwitch
    ? new three.MeshPhysicalMaterial({
        color: currentLivery.bodyHex,
        roughness: currentLivery.id === "patok-chrome" ? 0.2 : 0.38,
        metalness: currentLivery.id === "patok-chrome" ? 0.75 : 0.25,
        clearcoat: 0.55,
        clearcoatRoughness: 0.22,
      })
    : new three.MeshStandardMaterial({
        color: currentLivery.bodyHex,
        roughness: currentLivery.id === "patok-chrome" ? 0.2 : 0.4,
        metalness: currentLivery.id === "patok-chrome" ? 0.75 : 0.25,
      });
  const hoodMat = allowSkinSwitch
    ? new three.MeshPhysicalMaterial({
        color: currentLivery.hoodHex,
        roughness: 0.22,
        metalness: 0.25,
        clearcoat: 0.62,
        clearcoatRoughness: 0.18,
      })
    : new three.MeshStandardMaterial({
        color: currentLivery.hoodHex,
        roughness: 0.2,
        metalness: 0.25,
      });
  const stripeMat = new three.MeshStandardMaterial({
    color: currentLivery.stripeHex,
    roughness: 0.2,
    metalness: 0.75,
  });
  const jeepHeadlightMat = new three.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FDE047",
    emissiveIntensity: 0.4,
    roughness: 0.18,
  });
  const jeepTaillightMat = new three.MeshStandardMaterial({
    color: "#EF4444",
    emissive: "#DC2626",
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const vinylBenchMat = new three.MeshLambertMaterial({ color: "#7F1D1D" });
  const floorMat = new three.MeshLambertMaterial({ color: "#334155" });
  const skinMat = new three.MeshLambertMaterial({ color: "#E0AC8B" });
  const driverShirtMat = new three.MeshLambertMaterial({ color: "#F1F5F9" });
  const driverCapMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const sampaguitaMat = new three.MeshLambertMaterial({ color: "#FFFBEB" });

  // Cached livery artwork & grille textures (0ms swap, zero duplicate uploads)
  const localPlacardCache = texCache?.placardByLivery ?? new Map<JeepneyLiveryId, THREE.CanvasTexture>();
  const localSideArtCache = texCache?.sideArtByLivery ?? new Map<JeepneyLiveryId, THREE.CanvasTexture>();
  const getPlacardTex = (spec: JeepneyLiverySpec) => {
    let t = localPlacardCache.get(spec.id);
    if (!t) {
      t = createJeepneyPlacardTexture(three, spec, anisotropy);
      localPlacardCache.set(spec.id, t);
    }
    return t;
  };
  const getSideArtTex = (spec: JeepneyLiverySpec) => {
    let t = localSideArtCache.get(spec.id);
    if (!t) {
      t = createJeepneySideArtTexture(three, spec, anisotropy);
      localSideArtCache.set(spec.id, t);
    }
    return t;
  };
  const grilleTex = texCache?.jeepGrilleTex ?? createJeepneyGrilleTexture(three, anisotropy);

  const placardMat = new three.MeshStandardMaterial({
    map: getPlacardTex(currentLivery),
    emissive: "#FFFFFF",
    emissiveMap: getPlacardTex(currentLivery),
    emissiveIntensity: 0.48,
    roughness: 0.35,
  });
  const sideArtMat = new three.MeshStandardMaterial({
    map: getSideArtTex(currentLivery),
    emissive: "#FFFFFF",
    emissiveMap: getSideArtTex(currentLivery),
    emissiveIntensity: 0.14,
    roughness: currentLivery.id === "patok-chrome" ? 0.22 : 0.36,
    metalness: currentLivery.id === "patok-chrome" ? 0.55 : 0.18,
  });
  const grilleMat = new three.MeshStandardMaterial({
    map: grilleTex,
    roughness: 0.25,
    metalness: 0.65,
  });

  // 1. Open Passenger Bay Floor, Rear Step Plate, Side Walls, Livery Flank Art & Benches
  const jFloor = new three.Mesh(new three.BoxGeometry(2.86, 0.14, 1.56), floorMat);
  jFloor.position.set(0.5, 0.42, 0);
  bodyPivot.add(jFloor);

  const jRearStep = new three.Mesh(softBox(three, 0.34, 0.075, 1.14, 0.02), chromeMat);
  jRearStep.position.set(2.04, 0.34, 0);
  bodyPivot.add(jRearStep);

  for (const sz of [-1, 1] as const) {
    const sideWall = new three.Mesh(softBox(three, 2.86, 0.72, 0.1, 0.025), bodyMat);
    sideWall.position.set(0.5, 0.8, sz * 0.74);
    sideWall.castShadow = true;
    bodyPivot.add(sideWall);

    const artPanel = new three.Mesh(new three.PlaneGeometry(2.74, 0.64), sideArtMat);
    artPanel.position.set(0.5, 0.81, sz * 0.796);
    if (sz < 0) artPanel.rotation.y = Math.PI;
    bodyPivot.add(artPanel);

    const rearArch = new three.Mesh(
      new three.TorusGeometry(0.41, 0.038, 6, 12, Math.PI),
      chromeMat,
    );
    rearArch.position.set(1.18, 0.36, sz * 0.78);
    bodyPivot.add(rearArch);

    const mudflap = new three.Mesh(new three.BoxGeometry(0.03, 0.26, 0.26), tireMat);
    mudflap.position.set(1.62, 0.22, sz * 0.75);
    mudflap.rotation.z = 0.1;
    bodyPivot.add(mudflap);

    const tailpipe = new three.Mesh(new three.CylinderGeometry(0.034, 0.038, 0.44, 7), chromeMat);
    tailpipe.rotation.z = Math.PI / 2;
    tailpipe.position.set(1.88, 0.28, sz * 0.48);
    bodyPivot.add(tailpipe);

    const bench = new three.Mesh(softBox(three, 2.34, 0.14, 0.36, 0.03), vinylBenchMat);
    bench.position.set(0.66, 0.66, sz * 0.49);
    bodyPivot.add(bench);
    const backRest = new three.Mesh(softBox(three, 2.34, 0.28, 0.09, 0.025), vinylBenchMat);
    backRest.position.set(0.66, 0.87, sz * 0.65);
    bodyPivot.add(backRest);

    const rearHandle = new three.Mesh(new three.CylinderGeometry(0.022, 0.022, 0.92, 6), chromeMat);
    rearHandle.position.set(1.96, 1.38, sz * 0.64);
    bodyPivot.add(rearHandle);

    const runBoard = new three.Mesh(softBox(three, 0.56, 0.06, 0.22, 0.015), chromeMat);
    runBoard.position.set(-0.98, 0.38, sz * 0.78);
    bodyPivot.add(runBoard);
  }

  const rearArchHeader = new three.Mesh(softBox(three, 0.12, 0.14, 1.56, 0.02), bodyMat);
  rearArchHeader.position.set(1.9, 1.84, 0);
  rearArchHeader.castShadow = true;
  bodyPivot.add(rearArchHeader);

  const cabBulkhead = new three.Mesh(softBox(three, 0.14, 0.74, 1.54, 0.02), bodyMat);
  cabBulkhead.position.set(-0.92, 0.82, 0);
  cabBulkhead.castShadow = true;
  bodyPivot.add(cabBulkhead);

  // 2. Sculpted Front Hood, Roof Rack, Windshield, Driver, Bullbar, Horses & Lights
  buildJeepneyFrontAndRoof(three, bodyPivot, {
    chromeMat, hoodMat, stripeMat, tireMat, glassMat, grilleMat, placardMat,
    headlightMat: jeepHeadlightMat, taillightMat: jeepTaillightMat,
    skinMat, driverShirtMat, driverCapMat, sampaguitaMat,
  });

  // 3. Four Spinning Deep-Dish Chrome Wheels
  const wheels = buildJeepneyWheels(three, bodyPivot, tireMat, chromeMat);

  const liveMaterials = new Set<THREE.Material>([jeepHeadlightMat, jeepTaillightMat]);
  const liveRoots = new Set<THREE.Object3D>(wheels);
  if (allowSkinSwitch) {
    liveMaterials.add(bodyMat);
    liveMaterials.add(hoodMat);
    liveMaterials.add(stripeMat);
    liveMaterials.add(placardMat);
    liveMaterials.add(sideArtMat);
  }

  optimizeStaticSubtree(three, bodyPivot, {
    liveRoots,
    liveMaterials,
    keepRootDynamic: true,
    disposeReplaced: false,
  });

  return {
    group: jeep,
    bodyPivot,
    wheels,
    headlightMat: jeepHeadlightMat,
    taillightMat: jeepTaillightMat,
    getLiveryId: () => currentLivery.id,
    getLiveryLabel: () => currentLivery.label,
    applyLivery(nextId: JeepneyLiveryId) {
      currentLivery = getJeepneyLiverySpec(nextId);
      const isPatok = currentLivery.id === "patok-chrome";
      bodyMat.color.set(currentLivery.bodyHex);
      bodyMat.roughness = isPatok ? 0.2 : 0.4;
      bodyMat.metalness = isPatok ? 0.75 : 0.25;
      hoodMat.color.set(currentLivery.hoodHex);
      stripeMat.color.set(currentLivery.stripeHex);

      const pTex = getPlacardTex(currentLivery);
      placardMat.map = pTex;
      placardMat.emissiveMap = pTex;
      placardMat.needsUpdate = true;

      const sTex = getSideArtTex(currentLivery);
      sideArtMat.map = sTex;
      sideArtMat.emissiveMap = sTex;
      sideArtMat.roughness = isPatok ? 0.22 : 0.36;
      sideArtMat.metalness = isPatok ? 0.55 : 0.18;
      sideArtMat.needsUpdate = true;
    },
  };
}
