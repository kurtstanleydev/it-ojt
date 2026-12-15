import type * as THREE from "three";
import { POSTE_COORDS } from "@/lib/world/layout";
import {
  createPosteFlyerTexture,
  type PosteFlyerKind,
} from "@/lib/world/outdoors/ph-street-textures";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createSoftRadialTexture } from "@/lib/world/three-textures";

/**
 * Roadside overhead utility spans — central crossings (Studio porch [2,3],
 * Campfire/Terminal plaza [8,9], and cross-block feeders) run underground
 * so no wires slice across buildings, signage, or pedestrian plazas.
 */
const WIRE_SPANS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 2],
  [3, 4],
  [4, 5],
  [6, 7],
  [7, 8],
  [9, 10],
  [10, 11],
];

export interface StreetPosteHandles {
  applySky: (sky: SkyPalette) => void;
}

/**
 * Builds 12 authentic Philippine Meralco-style concrete utility poles ("poste")
 * with cross-arms, ceramic insulators, pole-mounted distribution transformers,
 * cobra-head LED streetlamps, reflective hazard bands, and sagging overhead
 * catenary power/telecom cables (merged into a single draw call).
 */
export function buildStreetPostes(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  dummy: THREE.Object3D,
  anisotropy = 4,
): StreetPosteHandles {
  const count = POSTE_COORDS.length;
  const concreteMat = new three.MeshLambertMaterial({ color: "#9EA7B3" });
  const darkMetalMat = new three.MeshStandardMaterial({
    color: "#334155",
    roughness: 0.48,
    metalness: 0.45,
  });
  const hazardYellowMat = new three.MeshLambertMaterial({ color: "#FACC15" });
  const hazardBlackMat = new three.MeshLambertMaterial({ color: "#18181B" });
  const insulatorMat = new three.MeshLambertMaterial({ color: "#E2E8F0" });
  const transformerMat = new three.MeshStandardMaterial({
    color: "#64748B",
    roughness: 0.55,
    metalness: 0.3,
  });
  const lampLensMat = new three.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FFD27D",
    emissiveIntensity: 0.25,
    roughness: 0.22,
  });

  // 1. Instanced tapered concrete shafts + reflective yellow/black safety bands
  const shaftInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.105, 0.165, 5.2, 8),
    concreteMat,
    count,
  );
  shaftInst.castShadow = true;

  const bandYellowInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.156, 0.16, 0.34, 8),
    hazardYellowMat,
    count,
  );
  const bandBlackInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.159, 0.162, 0.1, 8),
    hazardBlackMat,
    count * 2,
  );

  // 2. Upper timber/steel cross-arms + 3 ceramic pinhole insulators per pole
  const crossArmInst = new three.InstancedMesh(
    new three.BoxGeometry(0.12, 0.12, 1.38),
    darkMetalMat,
    count * 2,
  );
  const insulatorInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.045, 0.055, 0.14, 6),
    insulatorMat,
    count * 3,
  );

  // 3. Cobra-head LED streetlamp arms, luminaire heads, lenses & night light pools
  const lampArmInst = new three.InstancedMesh(
    new three.BoxGeometry(0.075, 0.075, 1.56),
    darkMetalMat,
    count,
  );
  const lampHeadInst = new three.InstancedMesh(
    new three.BoxGeometry(0.28, 0.11, 0.52),
    darkMetalMat,
    count,
  );
  const lampLensInst = new three.InstancedMesh(
    new three.PlaneGeometry(0.24, 0.38),
    lampLensMat,
    count,
  );

  const glowTex = createSoftRadialTexture(
    three,
    "rgba(255, 224, 150, 0.42)",
    "rgba(255, 224, 150, 0)",
  );
  const glowPoolMat = new three.MeshBasicMaterial({
    map: glowTex,
    transparent: true,
    opacity: 0,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const glowPoolInst = new three.InstancedMesh(
    new three.PlaneGeometry(6.4, 6.4),
    glowPoolMat,
    count,
  );

  // 4. Pole-mounted distribution transformers & telecom NAP boxes (Balanced/High)
  const transformerPoles = POSTE_COORDS.filter((p) => p.hasTransformer);
  const transformerInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.24, 0.24, 0.72, 10),
    transformerMat,
    transformerPoles.length,
  );
  transformerInst.castShadow = true;
  const napBoxInst = new three.InstancedMesh(
    new three.BoxGeometry(0.22, 0.32, 0.18),
    hazardBlackMat,
    count,
  );

  let armIdx = 0;
  let insIdx = 0;
  let bandIdx = 0;
  let xfIdx = 0;

  POSTE_COORDS.forEach((p, idx) => {
    const px = to3dX(p.x);
    const pz = to3dZ(p.y);

    dummy.position.set(px, 2.6, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    shaftInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 0.88, pz);
    dummy.updateMatrix();
    bandYellowInst.setMatrixAt(idx, dummy.matrix);

    for (const by of [0.8, 0.96]) {
      dummy.position.set(px, by, pz);
      dummy.updateMatrix();
      bandBlackInst.setMatrixAt(bandIdx, dummy.matrix);
      bandIdx += 1;
    }

    // Two stacked utility cross-arms near top of pole
    for (const cy of [4.88, 4.38]) {
      dummy.position.set(px, cy, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      crossArmInst.setMatrixAt(armIdx, dummy.matrix);
      armIdx += 1;
    }

    // Three ceramic insulators along top cross-arm
    for (const oz of [-0.56, 0, 0.56]) {
      dummy.position.set(px, 4.99, pz + oz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      insulatorInst.setMatrixAt(insIdx, dummy.matrix);
      insIdx += 1;
    }

    // Cobra-head streetlamp bracket reaching over the widened 6.5m boulevard
    const az = p.armDirZ;
    dummy.position.set(px, 4.04, pz + az * 0.76);
    dummy.rotation.set(az * -0.12, 0, 0);
    dummy.updateMatrix();
    lampArmInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 4.14, pz + az * 1.54);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    lampHeadInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 4.08, pz + az * 1.54);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    lampLensInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 0.044, pz + az * 2.15);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    glowPoolInst.setMatrixAt(idx, dummy.matrix);

    // Fiber telecom NAP box mounted at mid-height
    dummy.position.set(px + 0.16, 3.05, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    napBoxInst.setMatrixAt(idx, dummy.matrix);

    if (p.hasTransformer) {
      dummy.position.set(px - 0.34, 3.62, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      transformerInst.setMatrixAt(xfIdx, dummy.matrix);
      xfIdx += 1;
    }
  });

  shaftInst.instanceMatrix.needsUpdate = true;
  bandYellowInst.instanceMatrix.needsUpdate = true;
  bandBlackInst.instanceMatrix.needsUpdate = true;
  crossArmInst.instanceMatrix.needsUpdate = true;
  insulatorInst.instanceMatrix.needsUpdate = true;
  lampArmInst.instanceMatrix.needsUpdate = true;
  lampHeadInst.instanceMatrix.needsUpdate = true;
  lampLensInst.instanceMatrix.needsUpdate = true;
  glowPoolInst.instanceMatrix.needsUpdate = true;
  napBoxInst.instanceMatrix.needsUpdate = true;
  transformerInst.instanceMatrix.needsUpdate = true;

  for (const inst of [
    shaftInst,
    bandYellowInst,
    bandBlackInst,
    crossArmInst,
    insulatorInst,
    lampArmInst,
    lampHeadInst,
    lampLensInst,
    glowPoolInst,
    napBoxInst,
    transformerInst,
  ]) {
    inst.frustumCulled = false;
  }

  parent.add(
    shaftInst,
    bandYellowInst,
    bandBlackInst,
    crossArmInst,
    insulatorInst,
    lampArmInst,
    lampHeadInst,
    lampLensInst,
    glowPoolInst,
  );
  balancedGroup.add(transformerInst, napBoxInst);

  // 4b. Authentic Philippine Poste Flyers ("POSO NEGRO", "TUBERO", "BEDSPACER", "BAWAL MAGDIKIT")
  //     + Tangled Black Fiber/Telecom Cable Coils around NAP boxes (Balanced/High only!)
  const flyerKinds: readonly PosteFlyerKind[] = ["poso-negro", "tubero", "bedspacer", "bawal-dikit"];
  const flyerGeo = new three.CylinderGeometry(
    0.162,
    0.167,
    0.46,
    10,
    1,
    true,
    -Math.PI * 0.42,
    Math.PI * 0.84,
  );
  const flyerBuckets: Record<PosteFlyerKind, Array<{ x: number; y: number; z: number; ry: number; rz: number }>> = {
    "poso-negro": [],
    tubero: [],
    bedspacer: [],
    "bawal-dikit": [],
  };
  const cableCoilInst = new three.InstancedMesh(
    new three.TorusGeometry(0.18, 0.022, 8, 16),
    hazardBlackMat,
    count * 2,
  );
  cableCoilInst.frustumCulled = false;
  let coilIdx = 0;

  POSTE_COORDS.forEach((p, idx) => {
    const px = to3dX(p.x);
    const pz = to3dZ(p.y);
    const kFront = flyerKinds[idx % flyerKinds.length]!;
    const kSide = flyerKinds[(idx + 1) % flyerKinds.length]!;
    flyerBuckets[kFront].push({
      x: px,
      y: 1.72 + (idx % 3) * 0.08,
      z: pz,
      ry: p.armDirZ > 0 ? 0 : Math.PI,
      rz: ((idx % 2) * 2 - 1) * 0.045,
    });
    flyerBuckets[kSide].push({
      x: px,
      y: 1.32 + ((idx + 1) % 2) * 0.09,
      z: pz,
      ry: (p.armDirZ > 0 ? 0.65 : Math.PI - 0.65) + (idx % 3) * 0.14,
      rz: ((idx % 2) * -2 + 1) * 0.055,
    });

    // Tangled black fiber-optic reserve coils tucked beside the NAP box
    for (let c = 0; c < 2; c += 1) {
      dummy.position.set(px + (c === 0 ? 0.16 : -0.14), 3.16 + c * 0.1, pz + (c === 0 ? 0.08 : -0.06));
      dummy.rotation.set(0.18 * (c === 0 ? 1 : -1), c * 0.85 + idx * 0.4, 0.14);
      dummy.scale.setScalar(0.86 + c * 0.2);
      dummy.updateMatrix();
      cableCoilInst.setMatrixAt(coilIdx, dummy.matrix);
      coilIdx += 1;
    }
  });
  cableCoilInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(cableCoilInst);

  for (const kind of flyerKinds) {
    const items = flyerBuckets[kind];
    if (items.length === 0) continue;
    const fMat = new three.MeshLambertMaterial({
      map: createPosteFlyerTexture(three, kind, anisotropy),
      side: three.DoubleSide,
    });
    const fInst = new three.InstancedMesh(flyerGeo, fMat, items.length);
    fInst.frustumCulled = false;
    items.forEach((it, i) => {
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(0, it.ry, it.rz);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      fInst.setMatrixAt(i, dummy.matrix);
    });
    fInst.instanceMatrix.needsUpdate = true;
    balancedGroup.add(fInst);
  }

  // 5. Merged High-Clearance Overhead Power + Sagging Black Telecom Spaghetti Catenaries (1 draw call!)
  const wirePositions: number[] = [];
  const wireLines: ReadonlyArray<{ yBase: number; zOff: number; sag: number }> = [
    { yBase: 5.04, zOff: -0.48, sag: 0.22 },
    { yBase: 5.04, zOff: 0.48, sag: 0.22 },
    { yBase: 3.36, zOff: 0.14, sag: 0.46 },
    { yBase: 3.16, zOff: -0.1, sag: 0.54 },
  ];
  const segments = 8;
  for (const [aIdx, bIdx] of WIRE_SPANS) {
    const a = POSTE_COORDS[aIdx]!;
    const b = POSTE_COORDS[bIdx]!;
    const ax = to3dX(a.x);
    const az = to3dZ(a.y);
    const bx = to3dX(b.x);
    const bz = to3dZ(b.y);
    const dist = Math.hypot(bx - ax, bz - az);
    const isLong = dist > 14;
    for (const line of wireLines) {
      const sag = line.sag * (isLong ? 1.15 : 0.85);
      for (let s = 0; s < segments; s += 1) {
        const t0 = s / segments;
        const t1 = (s + 1) / segments;
        const sag0 = 4 * t0 * (1 - t0) * sag;
        const sag1 = 4 * t1 * (1 - t1) * sag;
        wirePositions.push(
          ax + (bx - ax) * t0,
          line.yBase - sag0,
          az + (bz - az) * t0 + line.zOff,
          ax + (bx - ax) * t1,
          line.yBase - sag1,
          az + (bz - az) * t1 + line.zOff,
        );
      }
    }
  }
  const wireGeo = new three.BufferGeometry();
  wireGeo.setAttribute(
    "position",
    new three.Float32BufferAttribute(wirePositions, 3),
  );
  const wireMesh = new three.LineSegments(
    wireGeo,
    new three.LineBasicMaterial({
      color: "#475569",
      transparent: true,
      opacity: 0.56,
    }),
  );
  balancedGroup.add(wireMesh);

  function applySky(sky: SkyPalette) {
    lampLensMat.emissiveIntensity = sky.isNight
      ? 2.4
      : sky.phase === "uwian"
        ? 1.35
        : 0.2;
    glowPoolMat.opacity = sky.isNight ? 0.68 : sky.phase === "uwian" ? 0.34 : 0;
    glowPoolInst.visible = glowPoolMat.opacity > 0.01;
  }

  return { applySky };
}
