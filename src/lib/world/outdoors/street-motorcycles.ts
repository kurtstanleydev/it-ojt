import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox } from "@/lib/world/model-geometry";
import type { VehicleSharedTextureCache } from "@/lib/world/outdoors/jeepney-textures";
import {
  buildFrontSteeringAssembly,
  buildMotoTopBox,
  buildSculptedMotoWheel,
  buildSeatedMotoRider,
} from "@/lib/world/outdoors/motorcycle-parts";
import { buildModelSculptedBody } from "@/lib/world/outdoors/motorcycle-profiles";
import {
  createBikeBadgeTexture,
  createKamoteMotorcycleSpec,
  createPhPlateTexture,
  createShowcaseMotorcycleSpec,
  generateRandomMotorcycleFleet,
  MOTORCYCLE_MODEL_SPECS,
  type MotorcycleModelId,
  type MotorcycleRiderBrand,
  type MotorcycleSpawnSpec,
} from "@/lib/world/outdoors/motorcycle-specs";
import { buildTricycleMesh } from "@/lib/world/outdoors/street-tricycles";
import { createSoftRadialTexture } from "@/lib/world/three-textures";
import type * as THREE from "three";

export {
  createKamoteMotorcycleSpec,
  createShowcaseMotorcycleSpec,
  generateRandomMotorcycleFleet,
  MOTORCYCLE_MODEL_SPECS,
  type MotorcycleModelId,
  type MotorcycleRiderBrand,
  type MotorcycleSpawnSpec,
};

export interface BuiltMotorcycle {
  readonly group: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly frontForkPivot: THREE.Group;
  readonly frontWheel: THREE.Group;
  readonly rearWheel: THREE.Group;
  readonly headlightMat: THREE.MeshStandardMaterial;
  readonly taillightMat: THREE.MeshStandardMaterial;
  readonly leftSignalMat: THREE.MeshStandardMaterial;
  readonly rightSignalMat: THREE.MeshStandardMaterial;
  readonly headlightBeamMat: THREE.MeshBasicMaterial;
  readonly headlightBeamMesh: THREE.Mesh;
  readonly spec: MotorcycleSpawnSpec;
}

/**
 * Builds an unmistakable, sculpted 3D Philippine motorcycle (+ optional seated TNVS/civilian rider).
 * Oriented with forward along `+Z` so `group.rotation.y = Math.atan2(dx, dz)` steers cleanly.
 * Uses quantized PBR buckets + Lambert matte rubber/cloth so `optimizeStaticSubtree` collapses
 * 70+ sculpted parts into minimal rigid draw calls.
 */
export function buildMotorcycleMesh(
  three: typeof THREE,
  spec: MotorcycleSpawnSpec,
  includeRider: boolean,
  anisotropy: number,
  texCache?: VehicleSharedTextureCache,
): BuiltMotorcycle {
  if (spec.model === "tricycle") {
    return buildTricycleMesh(three, spec, includeRider, anisotropy, texCache);
  }
  const info = MOTORCYCLE_MODEL_SPECS[spec.model];
  const group = new three.Group();
  const bodyPivot = new three.Group();
  group.add(bodyPivot);

  // Quantized PBR buckets (`r=0.2,m=0.5`, `r=0.2,m=0.8`, `r=0.6,m=0.25`) + matte Lambert
  const bodyMat = new three.MeshStandardMaterial({
    color: spec.bodyColor,
    roughness: 0.2,
    metalness: 0.5,
  });
  const accentMat = new three.MeshStandardMaterial({
    color: spec.accentColor,
    roughness: 0.2,
    metalness: 0.5,
  });
  const rimMat = new three.MeshStandardMaterial({
    color: spec.rimColor,
    roughness: 0.2,
    metalness: 0.8,
  });
  const alloyMat = new three.MeshStandardMaterial({
    color: "#E2E8F0",
    roughness: 0.2,
    metalness: 0.8,
  });
  const darkAlloyMat = new three.MeshStandardMaterial({
    color: "#27272A",
    roughness: 0.2,
    metalness: 0.8,
  });
  const goldForkMat = new three.MeshStandardMaterial({
    color: "#EAB308",
    roughness: 0.2,
    metalness: 0.8,
  });
  const caliperMat = new three.MeshStandardMaterial({
    color: "#DC2626",
    roughness: 0.2,
    metalness: 0.5,
  });
  const darkMat = new three.MeshStandardMaterial({
    color: "#18181B",
    roughness: 0.6,
    metalness: 0.25,
  });
  const tireMat = new three.MeshLambertMaterial({ color: "#14161B" });
  const seatMat = new three.MeshLambertMaterial({ color: "#27272A" });
  const glassMat = new three.MeshStandardMaterial({
    color: "#0F172A",
    roughness: 0.08,
    metalness: 0.45,
    transparent: true,
    opacity: 0.68,
  });
  const headlightMat = new three.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FEF08A",
    emissiveIntensity: 0.45,
    roughness: 0.12,
  });
  const taillightMat = new three.MeshStandardMaterial({
    color: "#EF4444",
    emissive: "#DC2626",
    emissiveIntensity: 0.45,
    roughness: 0.18,
  });
  const leftSignalMat = new three.MeshStandardMaterial({
    color: "#F59E0B",
    emissive: "#F59E0B",
    emissiveIntensity: 0.12,
    roughness: 0.25,
  });
  const rightSignalMat = new three.MeshStandardMaterial({
    color: "#F59E0B",
    emissive: "#F59E0B",
    emissiveIntensity: 0.12,
    roughness: 0.25,
  });

  // Grounded soft contact shadow & dynamic headlight road beam (reusing shared textures!)
  const shadowTex =
    texCache?.shadowTex ??
    createSoftRadialTexture(three, "rgba(10, 14, 22, 0.56)", "rgba(10, 14, 22, 0)");
  const shadowPlane = new three.Mesh(
    new three.PlaneGeometry(1.15, 2.35),
    new three.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.038;
  group.add(shadowPlane);

  const beamTex =
    texCache?.beamTex ??
    createSoftRadialTexture(three, "rgba(255, 250, 210, 0.52)", "rgba(255, 250, 210, 0)");
  const headlightBeamMat = new three.MeshBasicMaterial({
    map: beamTex,
    transparent: true,
    opacity: 0,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const headlightBeamMesh = new three.Mesh(new three.PlaneGeometry(2.6, 5.4), headlightBeamMat);
  headlightBeamMesh.rotation.x = -Math.PI / 2;
  headlightBeamMesh.position.set(0, 0.046, info.wheelbaseHalf + 2.85);
  headlightBeamMesh.visible = false;
  if (!includeRider) group.add(headlightBeamMesh);

  const isSport = spec.model === "sportsbike";
  const wheelR = info.wheelRadius;
  const tireTube = info.tireTube;
  const wb = info.wheelbaseHalf;

  // Articulated Front Steering Assembly + 5-Spoke Y-Split Alloy Wheels
  const frontForkPivot = new three.Group();
  frontForkPivot.position.set(0, 0, info.barZ);
  bodyPivot.add(frontForkPivot);

  const frontWheel = buildSculptedMotoWheel(
    three, wb - info.barZ, wheelR, tireTube, true, isSport,
    tireMat, rimMat, darkAlloyMat, alloyMat, !includeRider,
  );
  frontForkPivot.add(frontWheel);

  const rearWheel = buildSculptedMotoWheel(
    three, -wb, wheelR, tireTube, false, isSport,
    tireMat, rimMat, darkAlloyMat, alloyMat, !includeRider,
  );
  bodyPivot.add(rearWheel);

  buildFrontSteeringAssembly(
    three,
    frontForkPivot,
    info,
    isSport,
    isSport || spec.model === "aerox",
    bodyMat,
    darkMat,
    alloyMat,
    goldForkMat,
    caliperMat,
  );

  // Sculpted Model-Specific Extruded Bodywork, Curved Windscreens & Underbody Mechanics
  bodyPivot.add(
    buildModelSculptedBody(
      three,
      spec.model,
      bodyMat,
      accentMat,
      darkMat,
      seatMat,
      glassMat,
      alloyMat,
      goldForkMat,
      headlightMat,
    ),
  );

  // Side Model Emblems (both planes share 1 badgeMat -> 1 merged draw call!)
  const badgeTex = createBikeBadgeTexture(three, spec.model, spec.accentColor, anisotropy);
  const badgeMat = new three.MeshBasicMaterial({ map: badgeTex });
  const badgeGeo = new three.PlaneGeometry(0.42, 0.12);
  const badgeOffsetX = info.bodyWidth * 0.5 + 0.015;
  const badgeZ = isSport ? 0.24 : -0.34;
  for (const dir of [-1, 1]) {
    const badge = new three.Mesh(badgeGeo, badgeMat);
    badge.position.set(dir * badgeOffsetX, 0.62, badgeZ);
    badge.rotation.y = dir * (Math.PI / 2);
    bodyPivot.add(badge);
  }

  // Rear Swingarm, Rear Tire Hugger Fender, Sculpted Muffler w/ Heat Shield, Tail & LTO Plate
  const swingarm = new three.Mesh(softBox(three, 0.24, 0.1, 0.56, 0.02), darkMat);
  swingarm.position.set(0, wheelR + 0.05, -wb * 0.52);
  bodyPivot.add(swingarm);

  const rearHugger = new three.Mesh(
    new three.CylinderGeometry(wheelR + 0.04, wheelR + 0.04, 0.16, 10, 1, true, 0.65, 1.4),
    darkMat,
  );
  rearHugger.rotation.z = Math.PI / 2;
  rearHugger.position.set(0, wheelR, -wb);
  bodyPivot.add(rearHugger);

  const mufflerPitch = Math.PI / 2 - (isSport ? 0.36 : 0.2);
  const muffler = new three.Mesh(new three.CylinderGeometry(0.056, 0.07, 0.58, 9), darkMat);
  muffler.rotation.x = mufflerPitch;
  muffler.position.set(0.22, wheelR + 0.14, -0.42);
  bodyPivot.add(muffler);
  const heatShield = new three.Mesh(softBox(three, 0.026, 0.085, 0.34, 0.008), alloyMat);
  heatShield.position.set(0.275, wheelR + 0.145, -0.4);
  heatShield.rotation.x = -(isSport ? 0.36 : 0.2);
  bodyPivot.add(heatShield);
  const mufflerTip = new three.Mesh(new three.CylinderGeometry(0.046, 0.056, 0.095, 9), alloyMat);
  mufflerTip.rotation.x = mufflerPitch;
  mufflerTip.position.set(0.22, wheelR + (isSport ? 0.24 : 0.19), -0.71);
  bodyPivot.add(mufflerTip);

  const taillight = new three.Mesh(softBox(three, 0.26, 0.09, 0.06, 0.015), taillightMat);
  taillight.position.set(0, isSport ? 0.88 : 0.72, -wb - 0.16);
  bodyPivot.add(taillight);

  const plateHolder = new three.Mesh(new three.BoxGeometry(0.06, 0.28, 0.04), darkMat);
  plateHolder.position.set(0, isSport ? 0.72 : 0.54, -wb - 0.18);
  plateHolder.rotation.x = 0.38;
  bodyPivot.add(plateHolder);
  const plateMesh = new three.Mesh(
    new three.PlaneGeometry(0.22, 0.13),
    new three.MeshBasicMaterial({ map: createPhPlateTexture(three, spec.plateCode, anisotropy) }),
  );
  plateMesh.position.set(0, isSport ? 0.66 : 0.5, -wb - 0.24);
  plateMesh.rotation.y = Math.PI;
  plateMesh.rotation.x = -0.34;
  bodyPivot.add(plateMesh);

  // Front & Rear Amber Turn Signal LEDs
  const sigGeo = softBox(three, 0.06, 0.045, 0.055, 0.012);
  for (const [sx, mat] of [
    [info.bodyWidth * 0.52, leftSignalMat],
    [-info.bodyWidth * 0.52, rightSignalMat],
  ] as const) {
    const frontSig = new three.Mesh(sigGeo, mat);
    frontSig.position.set(sx, 0.72, wb - 0.02);
    bodyPivot.add(frontSig);
    const rearSig = new three.Mesh(sigGeo, mat);
    rearSig.position.set(sx * 0.78, isSport ? 0.84 : 0.7, -wb - 0.16);
    bodyPivot.add(rearSig);
  }

  if (spec.hasTopBox) {
    bodyPivot.add(buildMotoTopBox(three, spec, wb, darkMat, taillightMat));
  }
  if (includeRider) {
    bodyPivot.add(buildSeatedMotoRider(three, spec, info, isSport, darkMat, anisotropy));
  }

  const liveMats = includeRider
    ? new Set<THREE.Material>([headlightMat, taillightMat])
    : new Set<THREE.Material>([headlightMat, taillightMat, leftSignalMat, rightSignalMat]);
  const bikeOpt = {
    liveMaterials: liveMats,
    keepRootDynamic: true,
    disposeReplaced: true,
    ownerRootForDispose: group,
  };
  optimizeStaticSubtree(three, frontWheel, bikeOpt);
  optimizeStaticSubtree(three, rearWheel, bikeOpt);
  if (includeRider) {
    optimizeStaticSubtree(three, bodyPivot, {
      ...bikeOpt,
      liveRoots: new Set<THREE.Object3D>([frontWheel, rearWheel]),
    });
  } else {
    optimizeStaticSubtree(three, frontForkPivot, {
      ...bikeOpt,
      liveRoots: new Set<THREE.Object3D>([frontWheel]),
    });
    optimizeStaticSubtree(three, bodyPivot, {
      ...bikeOpt,
      liveRoots: new Set<THREE.Object3D>([frontForkPivot, rearWheel]),
    });
  }

  return {
    group,
    bodyPivot,
    frontForkPivot,
    frontWheel,
    rearWheel,
    headlightMat,
    taillightMat,
    leftSignalMat,
    rightSignalMat,
    headlightBeamMat,
    headlightBeamMesh,
    spec,
  };
}
