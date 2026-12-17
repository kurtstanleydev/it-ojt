import type * as THREE from "three";
import { POSTE_COORDS } from "@/lib/world/layout";
import { turnedProfile } from "@/lib/world/model-geometry";
import {
  createPosteFlyerAtlasTexture,
  POSTE_FLYER_UV_RECTS,
  type PosteFlyerKind,
} from "@/lib/world/outdoors/ph-street-textures";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createSoftRadialTexture } from "@/lib/world/three-textures";

/**
 * Roadside overhead utility spans — central crossings (Studio porch [1,2],
 * Campfire/Terminal plaza [5,6], and cross-block feeders) run underground
 * so no wires slice across buildings, signage, or pedestrian plazas.
 */
const WIRE_SPANS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
];

export interface StreetPosteHandles {
  applySky: (sky: SkyPalette) => void;
}

/** Builds a sleek tapered Cobra-Head LED luminaire shell oriented along +Z. */
function createCobraHeadGeometry(three: typeof THREE): THREE.BufferGeometry {
  const shape = new three.Shape();
  shape.moveTo(-0.28, -0.04);
  shape.lineTo(0.28, -0.055);
  shape.lineTo(0.3, 0.02);
  shape.lineTo(0.14, 0.085);
  shape.lineTo(-0.18, 0.06);
  shape.lineTo(-0.3, 0.01);
  shape.closePath();
  const geo = new three.ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.018,
    bevelThickness: 0.02,
    steps: 1,
  });
  geo.translate(0, 0, -0.14);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Merges all curved wrapped Meralco Poste flyers into 1 single UV-atlased BufferGeometry! */
function buildMergedAtlasedFlyersGeometry(
  three: typeof THREE,
  items: ReadonlyArray<{ x: number; y: number; z: number; ry: number; rz: number; kind: PosteFlyerKind }>,
): THREE.BufferGeometry {
  const baseGeo = new three.CylinderGeometry(
    0.163,
    0.168,
    0.46,
    10,
    1,
    true,
    -Math.PI * 0.42,
    Math.PI * 0.84,
  );
  const srcPos = baseGeo.getAttribute("position")!;
  const srcNorm = baseGeo.getAttribute("normal")!;
  const srcUv = baseGeo.getAttribute("uv")!;
  const srcIdx = baseGeo.getIndex()!;

  const vPer = srcPos.count;
  const iPer = srcIdx.count;
  const positions = new Float32Array(vPer * items.length * 3);
  const normals = new Float32Array(vPer * items.length * 3);
  const uvs = new Float32Array(vPer * items.length * 2);
  const indices = new Uint16Array(iPer * items.length);

  const mat4 = new three.Matrix4();
  const normMat = new three.Matrix3();
  const euler = new three.Euler();
  const quat = new three.Quaternion();
  const posObj = new three.Vector3();
  const scaleOne = new three.Vector3(1, 1, 1);
  const v = new three.Vector3();
  const n = new three.Vector3();

  for (let idx = 0; idx < items.length; idx += 1) {
    const it = items[idx]!;
    const rect = POSTE_FLYER_UV_RECTS[it.kind];
    const u0 = rect.u0 + 0.003;
    const u1 = rect.u1 - 0.003;
    const v0 = rect.v0 + 0.003;
    const v1 = rect.v1 - 0.003;

    posObj.set(it.x, it.y, it.z);
    euler.set(0, it.ry, it.rz);
    quat.setFromEuler(euler);
    mat4.compose(posObj, quat, scaleOne);
    normMat.getNormalMatrix(mat4);

    const vOff = idx * vPer;
    for (let i = 0; i < vPer; i += 1) {
      v.fromBufferAttribute(srcPos, i).applyMatrix4(mat4);
      const p3 = (vOff + i) * 3;
      positions[p3] = v.x;
      positions[p3 + 1] = v.y;
      positions[p3 + 2] = v.z;

      n.fromBufferAttribute(srcNorm, i).applyMatrix3(normMat).normalize();
      normals[p3] = n.x;
      normals[p3 + 1] = n.y;
      normals[p3 + 2] = n.z;

      const p2 = (vOff + i) * 2;
      uvs[p2] = u0 + srcUv.getX(i) * (u1 - u0);
      uvs[p2 + 1] = v0 + srcUv.getY(i) * (v1 - v0);
    }

    const iOff = idx * iPer;
    for (let i = 0; i < iPer; i += 1) {
      indices[iOff + i] = srcIdx.getX(i) + vOff;
    }
  }

  baseGeo.dispose();
  const merged = new three.BufferGeometry();
  merged.setAttribute("position", new three.BufferAttribute(positions, 3));
  merged.setAttribute("normal", new three.BufferAttribute(normals, 3));
  merged.setAttribute("uv", new three.BufferAttribute(uvs, 2));
  merged.setIndex(new three.BufferAttribute(indices, 1));
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Builds 12 sculpted Philippine Meralco-style concrete utility poles ("poste")
 * with ribbed ceramic bell insulators, finned distribution transformers, sculpted
 * cobra-head LED luminaires, 1-draw-call atlased poste flyers, coiled fiber reserve
 * loops, and sagging overhead catenary power/telecom spaghetti cables.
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

  // 2. Upper steel cross-arms + turned 3-skirt porcelain bell insulators (0 extra draws!)
  const crossArmInst = new three.InstancedMesh(
    new three.BoxGeometry(0.12, 0.12, 1.38),
    darkMetalMat,
    count * 2,
  );
  const bellInsulatorGeo = turnedProfile(
    three,
    [
      [0.032, -0.07], [0.062, -0.05], [0.036, -0.025],
      [0.058, 0], [0.034, 0.025], [0.05, 0.05], [0.026, 0.075], [0.01, 0.08],
    ],
    8,
  );
  const insulatorInst = new three.InstancedMesh(bellInsulatorGeo, insulatorMat, count * 3);

  // 3. Sculpted Cobra-head LED streetlamp arms, tapered luminaire heads, lenses & night glow pools
  const lampArmInst = new three.InstancedMesh(
    new three.BoxGeometry(0.075, 0.075, 1.56),
    darkMetalMat,
    count,
  );
  const lampHeadInst = new three.InstancedMesh(
    createCobraHeadGeometry(three),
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

  // 4. Turned finned distribution transformers + telecom NAP boxes (Balanced/High)
  const transformerPoles = POSTE_COORDS.filter((p) => p.hasTransformer);
  const finnedTransformerGeo = turnedProfile(
    three,
    [
      [0.21, -0.36], [0.245, -0.34], [0.235, -0.22], [0.262, -0.19], [0.235, -0.16],
      [0.235, -0.02], [0.262, 0.01], [0.235, 0.04], [0.235, 0.18], [0.262, 0.21],
      [0.235, 0.24], [0.255, 0.33], [0.22, 0.35], [0.06, 0.35], [0.06, 0.46], [0.03, 0.48],
    ],
    10,
  );
  const transformerInst = new three.InstancedMesh(
    finnedTransformerGeo,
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

    for (const cy of [4.88, 4.38]) {
      dummy.position.set(px, cy, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      crossArmInst.setMatrixAt(armIdx, dummy.matrix);
      armIdx += 1;
    }

    for (const oz of [-0.56, 0, 0.56]) {
      dummy.position.set(px, 4.99, pz + oz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      insulatorInst.setMatrixAt(insIdx, dummy.matrix);
      insIdx += 1;
    }

    const az = p.armDirZ;
    dummy.position.set(px, 4.04, pz + az * 0.76);
    dummy.rotation.set(az * -0.12, 0, 0);
    dummy.updateMatrix();
    lampArmInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 4.14, pz + az * 1.54);
    dummy.rotation.set(0, az > 0 ? 0 : Math.PI, 0);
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

  for (const inst of [
    shaftInst, bandYellowInst, bandBlackInst, crossArmInst, insulatorInst,
    lampArmInst, lampHeadInst, lampLensInst, glowPoolInst, napBoxInst, transformerInst,
  ]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.frustumCulled = false;
  }

  parent.add(
    shaftInst, bandYellowInst, bandBlackInst, crossArmInst, insulatorInst,
    lampArmInst, lampHeadInst, lampLensInst, glowPoolInst,
  );
  balancedGroup.add(transformerInst, napBoxInst);

  // 4b. 1-Draw-Call Merged Atlased Poste Flyers + Fiber-Optic Reserve Coils (Balanced/High!)
  const flyerKinds: readonly PosteFlyerKind[] = ["poso-negro", "tubero", "bedspacer", "bawal-dikit"];
  const flyerItems: Array<{ x: number; y: number; z: number; ry: number; rz: number; kind: PosteFlyerKind }> = [];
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
    flyerItems.push({
      x: px,
      y: 1.72 + (idx % 3) * 0.08,
      z: pz,
      ry: p.armDirZ > 0 ? 0 : Math.PI,
      rz: ((idx % 2) * 2 - 1) * 0.045,
      kind: flyerKinds[idx % flyerKinds.length]!,
    });
    flyerItems.push({
      x: px,
      y: 1.32 + ((idx + 1) % 2) * 0.09,
      z: pz,
      ry: (p.armDirZ > 0 ? 0.65 : Math.PI - 0.65) + (idx % 3) * 0.14,
      rz: ((idx % 2) * -2 + 1) * 0.055,
      kind: flyerKinds[(idx + 1) % flyerKinds.length]!,
    });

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

  const mergedFlyersMesh = new three.Mesh(
    buildMergedAtlasedFlyersGeometry(three, flyerItems),
    new three.MeshLambertMaterial({
      map: createPosteFlyerAtlasTexture(three, anisotropy),
      transparent: true,
      alphaTest: 0.35,
      side: three.DoubleSide,
    }),
  );
  mergedFlyersMesh.matrixAutoUpdate = false;
  mergedFlyersMesh.updateMatrix();
  balancedGroup.add(cableCoilInst, mergedFlyersMesh);

  // 5. Merged High-Clearance Overhead Power + Sagging Telecom Spaghetti Catenaries (1 draw call!)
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
          ax + (bx - ax) * t0, line.yBase - sag0, az + (bz - az) * t0 + line.zOff,
          ax + (bx - ax) * t1, line.yBase - sag1, az + (bz - az) * t1 + line.zOff,
        );
      }
    }
  }
  const wireGeo = new three.BufferGeometry();
  wireGeo.setAttribute("position", new three.Float32BufferAttribute(wirePositions, 3));
  const wireMesh = new three.LineSegments(
    wireGeo,
    new three.LineBasicMaterial({ color: "#475569", transparent: true, opacity: 0.56 }),
  );
  balancedGroup.add(wireMesh);

  function applySky(sky: SkyPalette) {
    lampLensMat.emissiveIntensity = sky.isNight ? 2.4 : sky.phase === "uwian" ? 1.35 : 0.2;
    glowPoolMat.opacity = sky.isNight ? 0.68 : sky.phase === "uwian" ? 0.34 : 0;
    glowPoolInst.visible = glowPoolMat.opacity > 0.01;
  }

  return { applySky };
}
