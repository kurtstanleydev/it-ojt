import type * as THREE from "three";
import {
  attachFoliageWindShader,
  type WorldShaderUniforms,
} from "@/lib/world/engine/world-shaders";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import { STUDIO_OX, STUDIO_OY } from "@/lib/world/layout";
import { turnedProfile } from "@/lib/world/model-geometry";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import {
  createBarkTexture,
  createCanopyLeafTexture,
  createSoftRadialTexture,
} from "@/lib/world/three-textures";
import { enableInstancedFrustumCulling } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface InstancedFoliageHandles {
  setQuality: (quality: WorldGraphicsQuality) => void;
}

/**
 * Builds instanced outdoor foliage & garden borders:
 * - 22 branched ACNH fruit & leaf perimeter trees (5 InstancedMeshes)
 * - 36 multi-petal flower beds (3 InstancedMeshes)
 * - White garden picket fences & 12 coastal perimeter shrubs (3 InstancedMeshes)
 */
export function buildInstancedFoliage(
  three: typeof THREE,
  parent: THREE.Object3D,
  dummy: THREE.Object3D,
  anisotropy: number,
  shaderUniforms?: WorldShaderUniforms,
  sharedBarkTex?: THREE.CanvasTexture,
): InstancedFoliageHandles {
  // 4. Branched ACNH Fruit & Leaf Trees (16 realistic perimeter windbreaks & curated park groves)
  const treeCoords: ReadonlyArray<{ x: number; z: number; scale: number; fruit: boolean }> = [
    // West cliff windbreak (3 spaced trees outside West Sunset Expressway)
    { x: -105.5, z: -48.0, scale: 1.24, fruit: true },
    { x: -106.0, z: 6.0, scale: 1.18, fruit: false },
    { x: -105.2, z: 54.0, scale: 1.16, fruit: true },
    // East cliff windbreak (3 spaced trees outside East Marina Expressway)
    { x: 105.5, z: -48.0, scale: 1.22, fruit: true },
    { x: 106.0, z: 6.0, scale: 1.16, fruit: false },
    { x: 105.2, z: 54.0, scale: 1.14, fruit: true },
    // North meadow horizon windbreak (3 spaced trees outside North Coastal Expressway)
    { x: -70.0, z: -65.5, scale: 1.22, fruit: false },
    { x: -12.0, z: -66.2, scale: 1.18, fruit: true },
    { x: 62.0, z: -65.8, scale: 1.2, fruit: false },
    // South coastal cliff windbreak (3 spaced trees outside South Baywalk Expressway)
    { x: -68.0, z: 79.8, scale: 1.14, fruit: true },
    { x: 0.0, z: 80.4, scale: 1.14, fruit: false },
    { x: 68.0, z: 79.8, scale: 1.16, fruit: true },
    // Curated interior campus grove accents (1:1 matched to layout-colliders at 460/2740, y=260!)
    { x: -28.5, z: -21.0, scale: 1.04, fruit: true },
    { x: 28.5, z: -21.0, scale: 1.06, fruit: false },
    // SW Coastal Meadow & SE Open Palm Park focal shade trees
    { x: -70.0, z: 49.5, scale: 1.12, fruit: true },
    { x: 68.5, z: 49.5, scale: 1.16, fruit: true },
  ];

  const barkTex = sharedBarkTex ?? createBarkTexture(three, anisotropy);
  const barkMat = new three.MeshLambertMaterial({ map: barkTex });
  // Sculpted flared-root ACNH tree trunk (Lathe profile with natural root buttress & upper collar — same 1 draw!)
  const trunkGeo = turnedProfile(
    three,
    [
      [0.54, 0],
      [0.44, 0.24],
      [0.33, 0.72],
      [0.26, 1.36],
      [0.24, 1.78],
      [0.3, 2.0],
    ],
    12,
  );
  const trunkInst = new three.InstancedMesh(trunkGeo, barkMat, treeCoords.length);
  trunkInst.castShadow = true;

  const branchGeo = turnedProfile(
    three,
    [
      [0.16, 0],
      [0.12, 0.45],
      [0.075, 0.94],
    ],
    7,
  );
  const branchInst = new three.InstancedMesh(branchGeo, barkMat, treeCoords.length * 2);

  const treeAoTex = createSoftRadialTexture(
    three,
    "rgba(18, 40, 22, 0.36)",
    "rgba(18, 40, 22, 0)",
  );
  const treeAoInst = new three.InstancedMesh(
    new three.PlaneGeometry(3.4, 3.4),
    new three.MeshBasicMaterial({
      map: treeAoTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
    treeCoords.length,
  );

  const puffOffsets: ReadonlyArray<[number, number, number, number, boolean]> = [
    [0, 3.04, 0, 1.24, true],
    [-0.86, 2.28, 0.38, 0.94, false],
    [0.86, 2.28, 0.34, 0.94, false],
    [0, 2.34, -0.78, 0.96, false],
    [0, 2.24, 0.74, 0.88, false],
    [-0.42, 2.74, -0.44, 0.84, true],
  ];
  const canopy = new three.IcosahedronGeometry(1, 1);
  const vertices = canopy.getAttribute("position");
  const shades: number[] = [];
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i);
    const y = vertices.getY(i);
    const z = vertices.getZ(i);
    const r = 1 + Math.sin(x * 8 + y * 5) * Math.cos(z * 7) * 0.095;
    vertices.setXYZ(i, x * r, y * r, z * r);
    const light = (1 + y) * 0.5;
    shades.push(0.25 + light * 0.86, 0.4 + light * 0.68, 0.68 + light * 0.24);
  }
  canopy.setAttribute("color", new three.Float32BufferAttribute(shades, 3));
  const canopyLeafTex = createCanopyLeafTexture(three, anisotropy);
  const canopyMat = new three.MeshLambertMaterial({ map: canopyLeafTex, vertexColors: true });
  if (shaderUniforms) {
    attachFoliageWindShader(canopyMat, shaderUniforms, {
      amp: 0.075,
      freq: 1.35,
      baseOffset: -0.75,
      span: 1.85,
      backlight: 0.12,
      keySuffix: "canopy",
    });
  }
  const canopyInst = new three.InstancedMesh(
    canopy,
    canopyMat,
    treeCoords.length * puffOffsets.length,
  );
  canopyInst.castShadow = true;

  const fruitTrees = treeCoords.filter((t) => t.fruit);
  const fruitOffsets: ReadonlyArray<[number, number, number]> = [
    [-0.78, 2.2, 1.0],
    [0.7, 2.6, 0.88],
    [0.05, 2.1, 1.12],
  ];
  const fruitInst = new three.InstancedMesh(
    new three.SphereGeometry(0.19, 8, 8),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    fruitTrees.length * fruitOffsets.length,
  );

  const leafColors = [
    new three.Color("#49A858"),
    new three.Color("#58B963"),
    new three.Color("#3E994F"),
  ];
  const crownHighlightColors = [
    new three.Color("#67C96F"),
    new three.Color("#73D478"),
    new three.Color("#58B963"),
  ];
  const fruitColors = [
    new three.Color("#FBBF24"),
    new three.Color("#F43F5E"),
    new three.Color("#A3E635"),
  ];

  let puffIdx = 0;
  let fruitIdx = 0;
  let branchIdx = 0;
  treeCoords.forEach((t, idx) => {
    dummy.position.set(t.x, 0, t.z);
    dummy.rotation.set(0, idx * 1.15, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    for (const bDir of [-1, 1]) {
      dummy.position.set(t.x + bDir * 0.16 * t.scale, 1.28 * t.scale, t.z);
      dummy.rotation.set(0, 0, -bDir * 0.68);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      branchInst.setMatrixAt(branchIdx, dummy.matrix);
      branchIdx += 1;
    }

    dummy.position.set(t.x, 0.02, t.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    treeAoInst.setMatrixAt(idx, dummy.matrix);
    dummy.rotation.set(0, 0, 0);

    const col = leafColors[idx % leafColors.length];
    const hiCol = crownHighlightColors[idx % crownHighlightColors.length];
    if (col && hiCol) {
      for (const [ox, oy, oz, r, isCrown] of puffOffsets) {
        dummy.position.set(t.x + ox * t.scale, oy * t.scale, t.z + oz * t.scale);
        const size = r * t.scale;
        dummy.rotation.set(0, puffIdx * 1.8, 0);
        dummy.scale.set(size * 1.12, size * (isCrown ? 1.04 : 0.93), size);
        dummy.updateMatrix();
        canopyInst.setMatrixAt(puffIdx, dummy.matrix);
        canopyInst.setColorAt(puffIdx, isCrown ? hiCol : col);
        puffIdx += 1;
      }
    }

    if (t.fruit) {
      const fCol = fruitColors[idx % fruitColors.length];
      if (fCol) {
        for (const [fx, fy, fz] of fruitOffsets) {
          dummy.position.set(t.x + fx * t.scale, fy * t.scale, t.z + fz * t.scale);
          dummy.scale.setScalar(t.scale);
          dummy.updateMatrix();
          fruitInst.setMatrixAt(fruitIdx, dummy.matrix);
          fruitInst.setColorAt(fruitIdx, fCol);
          fruitIdx += 1;
        }
      }
    }
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  branchInst.instanceMatrix.needsUpdate = true;
  treeAoInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  fruitInst.instanceMatrix.needsUpdate = true;
  if (fruitInst.instanceColor) fruitInst.instanceColor.needsUpdate = true;
  for (const inst of [trunkInst, branchInst, treeAoInst, canopyInst, fruitInst]) {
    enableInstancedFrustumCulling(inst);
  }
  parent.add(trunkInst, branchInst, treeAoInst, canopyInst, fruitInst);

  // 5. Curated Landscaped Flower Beds (14 intentional garden clusters — zero scattered lawn spam!)
  const flowerSpots: ReadonlyArray<[number, number]> = [
    // Studio Front Picket Garden (4 — cleanly in front of widened fence at y=766)
    [1240, 804], [1310, 814], [1890, 814], [1960, 804],
    // Wishing Plaza Corners (4)
    [1420, 1340], [1780, 1340], [1420, 1700], [1780, 1700],
    // Campfire Meadow (4)
    [1450, 1910], [1750, 1910], [1480, 2240], [1720, 2240],
    // SE Open Palm Park Entry (2)
    [3860, 2800], [4820, 2800],
  ];
  const flowerPalette = [
    new three.Color("#F43F5E"),
    new three.Color("#FFFDF5"),
    new three.Color("#FACC15"),
    new three.Color("#EC4899"),
    new three.Color("#38BDF8"),
  ];
  const flowerStemMat = new three.MeshLambertMaterial({ color: "#22C55E" });
  const flowerCenterMat = new three.MeshLambertMaterial({ color: "#FACC15" });
  const flowerPetalMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  if (shaderUniforms) {
    attachFoliageWindShader(flowerStemMat, shaderUniforms, {
      amp: 0.035, freq: 2.15, baseOffset: -0.14, span: 0.28, backlight: 0, keySuffix: "fstem",
    });
    attachFoliageWindShader(flowerCenterMat, shaderUniforms, {
      amp: 0.038, freq: 2.15, baseOffset: -0.12, span: 0.2, backlight: 0.06, keySuffix: "fctr",
    });
    attachFoliageWindShader(flowerPetalMat, shaderUniforms, {
      amp: 0.038, freq: 2.15, baseOffset: -0.12, span: 0.2, backlight: 0.09, keySuffix: "fpet",
    });
  }
  const stemInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.028, 0.028, 0.28, 6),
    flowerStemMat,
    flowerSpots.length,
  );
  const centerInst = new three.InstancedMesh(
    new three.SphereGeometry(0.075, 6, 4),
    flowerCenterMat,
    flowerSpots.length,
  );
  const flowerPetalInst = new three.InstancedMesh(
    new three.IcosahedronGeometry(0.074, 0),
    flowerPetalMat,
    flowerSpots.length * 5,
  );
  let fpIdx = 0;
  flowerSpots.forEach(([fx, fy], idx) => {
    const x = to3dX(fx);
    const z = to3dZ(fy);
    const col = flowerPalette[idx % flowerPalette.length];
    dummy.position.set(x, 0.14, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    stemInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(x, 0.3, z);
    dummy.scale.set(1, 0.65, 1);
    dummy.updateMatrix();
    centerInst.setMatrixAt(idx, dummy.matrix);

    if (col) {
      for (let p = 0; p < 5; p += 1) {
        const pa = (Math.PI * 2 * p) / 5 + idx * 0.4;
        dummy.position.set(x + Math.cos(pa) * 0.095, 0.295, z + Math.sin(pa) * 0.095);
        dummy.scale.set(1.05, 0.48, 1.05);
        dummy.updateMatrix();
        flowerPetalInst.setMatrixAt(fpIdx, dummy.matrix);
        flowerPetalInst.setColorAt(fpIdx, col);
        fpIdx += 1;
      }
    }
  });
  stemInst.instanceMatrix.needsUpdate = true;
  centerInst.instanceMatrix.needsUpdate = true;
  flowerPetalInst.instanceMatrix.needsUpdate = true;
  if (flowerPetalInst.instanceColor) flowerPetalInst.instanceColor.needsUpdate = true;
  stemInst.computeBoundingSphere();
  centerInst.computeBoundingSphere();
  flowerPetalInst.computeBoundingSphere();
  parent.add(stemInst, centerInst, flowerPetalInst);

  // Low ornamental foliage along Wishing Plaza stone borders (clear of y=1480..1560 walkways!) & Studio fence.
  const borders: [number, number][] = [];
  for (const side of [-1, 1]) {
    for (let n = -7; n <= 7; n++) {
      const wy = 1500 + n * 36.8;
      if (wy >= 1465 && wy <= 1575) continue;
      borders.push([side * 5.92, to3dZ(wy)]);
    }
    for (let n = 0; n < 16; n++) borders.push([side * (5.38 + n * 0.46), to3dZ(714)]);
  }
  const groundLeavesMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  if (shaderUniforms) {
    attachFoliageWindShader(groundLeavesMat, shaderUniforms, {
      amp: 0.048, freq: 1.9, baseOffset: -0.25, span: 0.6, backlight: 0.09, keySuffix: "gleaf",
    });
  }
  const groundLeaves = new three.InstancedMesh(
    new three.IcosahedronGeometry(1, 0),
    groundLeavesMat,
    borders.length * 6,
  );
  const leafColor = new three.Color();
  borders.forEach(([x, z], clump) => {
    for (let j = 0; j < 6; j++) {
      const angle = j * 2.4 + clump;
      const length = 0.18 + 0.09 * Math.cos(clump * 3.4 + j * 6.7);
      const spread = Math.sin(0.42 + j * 0.17) * length;
      dummy.position.set(x + Math.sin(angle) * spread, length * 0.59, z + Math.cos(angle) * spread);
      dummy.rotation.set(0.42 + j * 0.17, angle, 0, "YXZ");
      dummy.scale.set(0.103, length, 0.068);
      dummy.updateMatrix();
      // Fill each layer across all beds before the next, for scalable density.
      const index = j * borders.length + clump;
      groundLeaves.setMatrixAt(index, dummy.matrix);
      groundLeaves.setColorAt(index, leafColor.set(j === 0 && clump % 3 === 0
        ? (clump % 2 ? "#F8AF50" : "#FA6D68")
        : j % 2 ? "#258363" : "#87BB49"));
    }
  });
  dummy.rotation.set(0, 0, 0, "XYZ");
  groundLeaves.instanceMatrix.needsUpdate = true;
  if (groundLeaves.instanceColor) groundLeaves.instanceColor.needsUpdate = true;
  groundLeaves.computeBoundingSphere();
  groundLeaves.receiveShadow = true;
  parent.add(groundLeaves);

  // 5b. White ACNH Garden Picket Fences + Coastal Perimeter Shrubs
  const fencePostXs = [
    305, 352, 399, 446, 493, 540, 587, 634, 675,
    1125, 1172, 1219, 1266, 1313, 1360, 1407, 1454, 1495,
  ].map((x) => x + STUDIO_OX);
  const whiteFenceMat = new three.MeshLambertMaterial({ color: "#FFFDF9" });
  const fencePostInst = new three.InstancedMesh(
    new three.BoxGeometry(0.12, 0.74, 0.12),
    whiteFenceMat,
    fencePostXs.length,
  );
  fencePostInst.castShadow = true;
  fencePostXs.forEach((fx, idx) => {
    dummy.position.set(to3dX(fx), 0.37, to3dZ(706 + STUDIO_OY));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    fencePostInst.setMatrixAt(idx, dummy.matrix);
  });
  fencePostInst.instanceMatrix.needsUpdate = true;

  const fenceRailInst = new three.InstancedMesh(
    new three.BoxGeometry(9.4, 0.09, 0.06),
    whiteFenceMat,
    4,
  );
  const railSpots: ReadonlyArray<[number, number]> = [
    [to3dX(490 + STUDIO_OX), 0.24],
    [to3dX(490 + STUDIO_OX), 0.54],
    [to3dX(1310 + STUDIO_OX), 0.24],
    [to3dX(1310 + STUDIO_OX), 0.54],
  ];
  railSpots.forEach(([rx, ry], idx) => {
    dummy.position.set(rx, ry, to3dZ(706 + STUDIO_OY));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    fenceRailInst.setMatrixAt(idx, dummy.matrix);
  });
  fenceRailInst.instanceMatrix.needsUpdate = true;
  fencePostInst.computeBoundingSphere();
  fenceRailInst.computeBoundingSphere();
  parent.add(fencePostInst, fenceRailInst);

  const coastBushes: ReadonlyArray<[number, number, number]> = [
    [-108.5, -68.0, 1.24], [108.5, -68.0, 1.22],
    [-108.8, 82.8, 1.22], [108.8, 82.8, 1.24],
    [-109.2, 8.0, 1.16], [109.2, 8.0, 1.16],
  ];
  const coastBushMat = new three.MeshLambertMaterial({ color: "#4DA85A", map: canopyLeafTex });
  if (shaderUniforms) {
    attachFoliageWindShader(coastBushMat, shaderUniforms, {
      amp: 0.055, freq: 1.45, baseOffset: -0.45, span: 1.15, backlight: 0.1, keySuffix: "bush",
    });
  }
  const coastBushInst = new three.InstancedMesh(
    new three.SphereGeometry(0.66, 10, 8),
    coastBushMat,
    coastBushes.length,
  );
  coastBushes.forEach(([bx, bz, s], idx) => {
    dummy.position.set(bx, 0.42 * s, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(s * 1.2, s * 0.85, s * 1.1);
    dummy.updateMatrix();
    coastBushInst.setMatrixAt(idx, dummy.matrix);
  });
  coastBushInst.instanceMatrix.needsUpdate = true;
  coastBushInst.computeBoundingSphere();
  parent.add(coastBushInst);

  return {
    setQuality(quality: WorldGraphicsQuality) {
      const showDecor = !isPotatoQuality(quality);
      groundLeaves.visible = !isLowQuality(quality);
      groundLeaves.count = (quality === "high" ? 6 : 4) * borders.length;
      branchInst.visible = showDecor;
      treeAoInst.visible = showDecor;
      flowerPetalInst.count = quality === "high" ? fpIdx : Math.min(flowerSpots.length, isLowQuality(quality) ? 8 : 12) * 5;
      stemInst.count = flowerPetalInst.count / 5;
      centerInst.count = stemInst.count;
      fruitInst.visible = showDecor;
      stemInst.visible = showDecor;
      centerInst.visible = showDecor;
      flowerPetalInst.visible = showDecor;
      coastBushInst.visible = showDecor;
    },
  };
}
