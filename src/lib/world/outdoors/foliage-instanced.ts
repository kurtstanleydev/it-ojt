import type * as THREE from "three";
import { STUDIO_OX, STUDIO_OY } from "@/lib/world/layout";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createBarkTexture, createSoftRadialTexture } from "@/lib/world/three-textures";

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
): void {
  // 4. Branched ACNH Fruit & Leaf Trees (InstancedMesh — still 5 draw calls for all 22 lush perimeter trees!)
  const treeCoords: ReadonlyArray<{ x: number; z: number; scale: number; fruit: boolean }> = [
    // West cliff tree line (cleanly outside West Perimeter Highway x = -35m)
    { x: -44.2, z: -28.0, scale: 1.18, fruit: true },
    { x: -44.8, z: -15.0, scale: 1.08, fruit: false },
    { x: -44.6, z: -2.0, scale: 1.12, fruit: true },
    { x: -44.8, z: 11.5, scale: 1.06, fruit: false },
    { x: -43.5, z: 25.5, scale: 1.1, fruit: true },
    // East cliff tree line
    { x: 44.2, z: -28.0, scale: 1.15, fruit: true },
    { x: 44.8, z: -15.0, scale: 1.05, fruit: false },
    { x: 44.6, z: -2.0, scale: 1.1, fruit: true },
    { x: 44.8, z: 11.5, scale: 1.08, fruit: false },
    { x: 43.5, z: 25.5, scale: 1.06, fruit: true },
    // North meadow backdrop trees
    { x: -31.0, z: -31.8, scale: 1.16, fruit: false },
    { x: -16.5, z: -32.2, scale: 1.08, fruit: true },
    { x: 0.0, z: -32.4, scale: 1.12, fruit: false },
    { x: 16.5, z: -32.2, scale: 1.1, fruit: true },
    { x: 31.0, z: -31.8, scale: 1.14, fruit: false },
    // South coastal lawn flanking trees (clear of South Ring Hwy & Waterfront Boardwalks)
    { x: -34.5, z: 31.8, scale: 1.08, fruit: true },
    { x: -14.5, z: 32.0, scale: 1.04, fruit: false },
    { x: 14.5, z: 32.0, scale: 1.06, fruit: true },
    { x: 34.5, z: 31.8, scale: 1.1, fruit: false },
    // Scenic interior campus grove accents (cleanly in wide NW/NE lawn margins)
    { x: -24.5, z: -22.5, scale: 1.0, fruit: true },
    { x: 24.5, z: -22.5, scale: 1.02, fruit: false },
    { x: 0.0, z: 32.4, scale: 1.08, fruit: true },
  ];

  const barkTex = createBarkTexture(three, anisotropy);
  const barkMat = new three.MeshLambertMaterial({ map: barkTex });
  const trunkInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.24, 0.44, 1.98, 11),
    barkMat,
    treeCoords.length,
  );
  trunkInst.castShadow = true;

  const branchInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.09, 0.14, 0.9, 7),
    barkMat,
    treeCoords.length * 2,
  );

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
    [0, 2.95, 0, 1.2, true],
    [-0.84, 2.25, 0.38, 0.92, false],
    [0.84, 2.25, 0.34, 0.92, false],
    [0, 2.3, -0.76, 0.95, false],
    [0, 2.22, 0.72, 0.84, false],
  ];
  const canopyInst = new three.InstancedMesh(
    new three.SphereGeometry(1, 11, 9),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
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
    new three.Color("#FB923C"),
    new three.Color("#F472B6"),
    new three.Color("#FACC15"),
  ];

  let puffIdx = 0;
  let fruitIdx = 0;
  let branchIdx = 0;
  treeCoords.forEach((t, idx) => {
    dummy.position.set(t.x, 0.98 * t.scale, t.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    for (const bDir of [-1, 1]) {
      dummy.position.set(t.x + bDir * 0.34 * t.scale, 1.62 * t.scale, t.z);
      dummy.rotation.set(0, 0, -bDir * 0.62);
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
        dummy.scale.setScalar(r * t.scale);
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
    inst.frustumCulled = false;
  }
  parent.add(trunkInst, branchInst, treeAoInst, canopyInst, fruitInst);

  // 5. Lush Multi-Petal ACNH Flower Beds (36 vibrant blooms in 3 draw calls!)
  const flowerSpots: ReadonlyArray<[number, number]> = [
    [1310, 725], [1340, 738], [1368, 722], [1832, 725], [1860, 738], [1890, 722],
    [1415, 1385], [1445, 1405], [1755, 1385], [1785, 1405],
    [1010, 1020], [1030, 1048], [1015, 1360], [2190, 1020], [2170, 1048], [2185, 1360],
    [560, 560], [588, 586], [2612, 560], [2640, 586],
    [1440, 1605], [1472, 1620], [1728, 1605], [1760, 1620],
    [1040, 1580], [1072, 1595], [2128, 1580], [2160, 1595],
    [435, 1030], [460, 1055], [2740, 1030], [2765, 1055],
    [440, 1900], [472, 1912], [2728, 1900], [2760, 1912],
  ];
  const flowerPalette = [
    new three.Color("#FB7185"),
    new three.Color("#FDE047"),
    new three.Color("#C084FC"),
    new three.Color("#60A5FA"),
    new three.Color("#FDBA74"),
  ];
  const stemInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.028, 0.028, 0.28, 6),
    new three.MeshLambertMaterial({ color: "#22C55E" }),
    flowerSpots.length,
  );
  const centerInst = new three.InstancedMesh(
    new three.SphereGeometry(0.075, 7, 6),
    new three.MeshLambertMaterial({ color: "#FACC15" }),
    flowerSpots.length,
  );
  const flowerPetalInst = new three.InstancedMesh(
    new three.SphereGeometry(0.068, 6, 5),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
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
  stemInst.frustumCulled = false;
  centerInst.frustumCulled = false;
  flowerPetalInst.frustumCulled = false;
  parent.add(stemInst, centerInst, flowerPetalInst);

  // 5b. White ACNH Garden Picket Fences + Coastal Perimeter Shrubs
  const fencePostXs = [
    415, 455, 495, 535, 575, 615, 655, 695,
    1105, 1145, 1185, 1225, 1265, 1305, 1345, 1385,
  ].map((x) => x + STUDIO_OX);
  const whiteFenceMat = new three.MeshLambertMaterial({ color: "#FFFDF9" });
  const fencePostInst = new three.InstancedMesh(
    new three.BoxGeometry(0.12, 0.74, 0.12),
    whiteFenceMat,
    fencePostXs.length,
  );
  fencePostInst.castShadow = true;
  fencePostXs.forEach((fx, idx) => {
    dummy.position.set(to3dX(fx), 0.37, to3dZ(636 + STUDIO_OY));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    fencePostInst.setMatrixAt(idx, dummy.matrix);
  });
  fencePostInst.instanceMatrix.needsUpdate = true;

  const fenceRailInst = new three.InstancedMesh(
    new three.BoxGeometry(7.1, 0.09, 0.06),
    whiteFenceMat,
    4,
  );
  const railSpots: ReadonlyArray<[number, number]> = [
    [to3dX(555 + STUDIO_OX), 0.24],
    [to3dX(555 + STUDIO_OX), 0.54],
    [to3dX(1245 + STUDIO_OX), 0.24],
    [to3dX(1245 + STUDIO_OX), 0.54],
  ];
  railSpots.forEach(([rx, ry], idx) => {
    dummy.position.set(rx, ry, to3dZ(636 + STUDIO_OY));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    fenceRailInst.setMatrixAt(idx, dummy.matrix);
  });
  fenceRailInst.instanceMatrix.needsUpdate = true;
  fencePostInst.frustumCulled = false;
  fenceRailInst.frustumCulled = false;
  parent.add(fencePostInst, fenceRailInst);

  const coastBushes: ReadonlyArray<[number, number, number]> = [
    [-46.5, -33.2, 1.2], [-35.0, -33.8, 1.0], [35.0, -33.8, 1.05], [46.5, -33.2, 1.18],
    [-46.8, 33.2, 1.15], [-32.5, 34.0, 1.0], [32.5, 34.0, 1.0], [46.8, 33.2, 1.2],
    [-47.2, 0.5, 1.1], [47.2, 0.5, 1.1], [-47.0, -16.0, 1.0], [47.0, -16.0, 1.0],
  ];
  const coastBushInst = new three.InstancedMesh(
    new three.SphereGeometry(0.66, 10, 8),
    new three.MeshLambertMaterial({ color: "#4DA85A" }),
    coastBushes.length,
  );
  coastBushInst.castShadow = true;
  coastBushes.forEach(([bx, bz, s], idx) => {
    dummy.position.set(bx, 0.42 * s, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(s * 1.2, s * 0.85, s * 1.1);
    dummy.updateMatrix();
    coastBushInst.setMatrixAt(idx, dummy.matrix);
  });
  coastBushInst.instanceMatrix.needsUpdate = true;
  coastBushInst.frustumCulled = false;
  parent.add(coastBushInst);
}
