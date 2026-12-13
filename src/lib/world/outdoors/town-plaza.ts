import type * as THREE from "three";
import {
  createPlazaMedallionTexture,
  createSignpostPlankTexture,
} from "@/lib/world/exteriors/exterior-textures";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createCobblestoneTexture } from "@/lib/world/three-textures";
import { makeFrontSignBox } from "@/lib/world/three-utils";

export interface TownPlazaHandles {
  skylineWinMat: THREE.MeshBasicMaterial;
  skylineBeaconMat: THREE.MeshBasicMaterial;
}

function buildMergedCobbleRoadsGeometry(
  three: typeof THREE,
  rects: ReadonlyArray<{ x1: number; z1: number; x2: number; z2: number }>,
  yTop: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const uvScale = 0.55;

  let vOffset = 0;
  for (const r of rects) {
    const x1 = to3dX(r.x1);
    const x2 = to3dX(r.x2);
    const z1 = to3dZ(r.z1);
    const z2 = to3dZ(r.z2);

    positions.push(
      x1, yTop, z1,
      x1, yTop, z2,
      x2, yTop, z2,
      x2, yTop, z1,
    );
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    uvs.push(
      x1 * uvScale, z1 * uvScale,
      x1 * uvScale, z2 * uvScale,
      x2 * uvScale, z2 * uvScale,
      x2 * uvScale, z1 * uvScale,
    );
    indices.push(vOffset, vOffset + 1, vOffset + 2, vOffset, vOffset + 2, vOffset + 3);
    vOffset += 4;
  }

  const geo = new three.BufferGeometry();
  geo.setAttribute("position", new three.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new three.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new three.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Builds the cobblestone boulevard network, flush travertine road curbs,
 * shopfront pedestrian crosswalks, central circular plaza compass medallion,
 * painted directional town signpost, layered tropical horizon islands, and
 * expanded Manila/BGC-inspired skyline with lit windows & night aviation beacons.
 */
export function buildTownPlaza(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  anisotropy: number,
): TownPlazaHandles {
  const dummy = new three.Object3D();

  // 1. ZERO-OVERLAP Merged Boulevards, Plaza & Split South Avenue (clears Campfire Park Meadow!)
  const roadRects = [
    { x1: 160, z1: 426, x2: 248, z2: 660 },
    { x1: 1552, z1: 426, x2: 1640, z2: 660 },
    { x1: 160, z1: 660, x2: 1640, z2: 740 },
    { x1: 720, z1: 740, x2: 1080, z2: 940 },
    { x1: 842, z1: 940, x2: 958, z2: 974 },
    // West & East South Boulevards cleanly flanking the South Campfire Park Meadow (x: 768..1032)!
    { x1: 160, z1: 990, x2: 768, z2: 1086 },
    { x1: 1032, z1: 990, x2: 1640, z2: 1086 },
    { x1: 448, z1: 740, x2: 520, z2: 990 },
    { x1: 1280, z1: 740, x2: 1352, z2: 990 },
  ];
  const cobbleTex = createCobblestoneTexture(three, anisotropy);
  const roadMat = new three.MeshLambertMaterial({
    map: cobbleTex,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const roadMesh = new three.Mesh(
    buildMergedCobbleRoadsGeometry(three, roadRects, 0.024),
    roadMat,
  );
  roadMesh.receiveShadow = true;
  roadMesh.userData.isFloor = true;
  parent.add(roadMesh);

  // 2. Central Circular Travertine Compass Medallion Surrounding the Wishing Pond!
  const medallionTex = createPlazaMedallionTexture(three, anisotropy);
  const plazaMedallion = new three.Mesh(
    new three.CircleGeometry(3.45, 36),
    new three.MeshLambertMaterial({
      map: medallionTex,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );
  plazaMedallion.rotation.x = -Math.PI / 2;
  plazaMedallion.position.set(to3dX(900), 0.029, to3dZ(818));
  plazaMedallion.receiveShadow = true;
  parent.add(plazaMedallion);

  // 3. Instanced Flush Travertine Road Curbs, Road Centerlines & Crosswalk Pavers!
  const curbMat = new three.MeshLambertMaterial({ color: "#D6C8B2" });
  const curbSpans: ReadonlyArray<{ x: number; z: number; w: number; d: number }> = [
    // South Boulevard outer curbs (split cleanly around Campfire Park Meadow!)
    { x: to3dX(464), z: to3dZ(1088), w: 15.2, d: 0.24 },
    { x: to3dX(1336), z: to3dZ(1088), w: 15.2, d: 0.24 },
    { x: to3dX(644), z: to3dZ(988), w: 6.2, d: 0.22 },
    { x: to3dX(1156), z: to3dZ(988), w: 6.2, d: 0.22 },
    // Campfire Park Meadow flanking stone borders
    { x: to3dX(766), z: to3dZ(1038), w: 0.24, d: 2.5 },
    { x: to3dX(1034), z: to3dZ(1038), w: 0.24, d: 2.5 },
    // North Boulevard outer curbs (cleanly clear of Gym road, Studio porch & Seven Evelyn road)
    { x: to3dX(504), z: to3dZ(658), w: 12.4, d: 0.22 },
    { x: to3dX(1296), z: to3dZ(658), w: 12.4, d: 0.22 },
    // West & East connector avenue curbs
    { x: to3dX(446), z: to3dZ(865), w: 0.22, d: 6.1 },
    { x: to3dX(522), z: to3dZ(865), w: 0.22, d: 6.1 },
    { x: to3dX(1278), z: to3dZ(865), w: 0.22, d: 6.1 },
    { x: to3dX(1354), z: to3dZ(865), w: 0.22, d: 6.1 },
    // Central Plaza left & right stone borders
    { x: to3dX(718), z: to3dZ(840), w: 0.24, d: 5.0 },
    { x: to3dX(1082), z: to3dZ(840), w: 0.24, d: 5.0 },
  ];
  const curbInst = new three.InstancedMesh(new three.BoxGeometry(1, 0.055, 1), curbMat, curbSpans.length);
  curbInst.receiveShadow = true;
  curbSpans.forEach((c, idx) => {
    dummy.position.set(c.x, 0.028, c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(c.w, 1, c.d);
    dummy.updateMatrix();
    curbInst.setMatrixAt(idx, dummy.matrix);
  });
  curbInst.instanceMatrix.needsUpdate = true;
  parent.add(curbInst);

  // Dashed Yellow Road Centerlines along North Blvd, South Boulevards & Connector Avenues (1 InstancedMesh!)
  const dashCoords: Array<[number, number, boolean]> = [];
  for (let x = 280; x <= 780; x += 66) dashCoords.push([to3dX(x), to3dZ(700), false]);
  for (let x = 1020; x <= 1520; x += 66) dashCoords.push([to3dX(x), to3dZ(700), false]);
  for (let x = 360; x <= 710; x += 66) dashCoords.push([to3dX(x), to3dZ(1038), false]);
  for (let x = 1090; x <= 1440; x += 66) dashCoords.push([to3dX(x), to3dZ(1038), false]);
  for (let y = 780; y <= 950; y += 56) {
    dashCoords.push([to3dX(484), to3dZ(y), true]);
    dashCoords.push([to3dX(1316), to3dZ(y), true]);
  }
  const dashInst = new three.InstancedMesh(
    new three.BoxGeometry(0.92, 0.01, 0.11),
    new three.MeshLambertMaterial({ color: "#FACC15" }),
    dashCoords.length,
  );
  dashCoords.forEach(([dx, dz, vertical], idx) => {
    dummy.position.set(dx, 0.031, dz);
    dummy.rotation.set(0, vertical ? Math.PI / 2 : 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    dashInst.setMatrixAt(idx, dummy.matrix);
  });
  dashInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(dashInst);

  // Decorative Crosswalk Stone Strips at Studio Entry & All 4 Shop Fronts (Balanced/High)
  const crossStripeCoords: Array<[number, number, boolean]> = [];
  // Studio south avenue crosswalk
  for (let i = -2; i <= 2; i += 1) {
    crossStripeCoords.push([to3dX(900 + i * 26), to3dZ(698), true]);
  }
  // Jabili & Starsbak front boulevard crossings
  for (const sx of [280, 1520]) {
    for (let i = -2; i <= 2; i += 1) {
      crossStripeCoords.push([to3dX(sx + i * 22), to3dZ(1038), true]);
    }
  }
  // Moby Gym & Seven Evelyn boulevard approach crossings
  for (const sx of [204, 1596]) {
    for (let i = -1; i <= 1; i += 1) {
      crossStripeCoords.push([to3dX(sx + i * 24), to3dZ(698), true]);
    }
  }
  const crossInst = new three.InstancedMesh(
    new three.BoxGeometry(0.32, 0.012, 1.38),
    new three.MeshLambertMaterial({ color: "#F7F2E8" }),
    crossStripeCoords.length,
  );
  crossStripeCoords.forEach(([cx, cz, vertical], idx) => {
    dummy.position.set(cx, 0.032, cz);
    dummy.rotation.set(0, vertical ? 0 : Math.PI / 2, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    crossInst.setMatrixAt(idx, dummy.matrix);
  });
  crossInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(crossInst);

  // 4. Upgraded Painted Directional Town Signpost at (734, 754) (exact hitbox match!)
  const benchMat = new three.MeshLambertMaterial({ color: "#A97449" });
  const signPost = new three.Group();
  signPost.position.set(to3dX(734), 0, to3dZ(754));
  const spPole = new three.Mesh(new three.CylinderGeometry(0.078, 0.1, 2.02, 9), benchMat);
  spPole.position.y = 1.01;
  spPole.castShadow = true;
  signPost.add(spPole);
  const spCap = new three.Mesh(new three.SphereGeometry(0.115, 8, 7), benchMat);
  spCap.position.y = 2.04;
  signPost.add(spCap);

  const arrowSpecs: ReadonlyArray<[number, number, string, string]> = [
    [1.68, 0.16, "← JABILI · GYM", "#E31837"],
    [1.36, -0.18, "STARSBAK · 7-11 →", "#00704A"],
    [1.04, 0.08, "OJT STUDIO ↑", "#2563EB"],
  ];
  for (const [ay, rot, text, accentHex] of arrowSpecs) {
    const tex = createSignpostPlankTexture(three, text, accentHex, anisotropy);
    const plank = makeFrontSignBox(three, 1.08, 0.23, 0.075, tex, benchMat, 0.12);
    plank.position.set(0.14, ay, 0.04);
    plank.rotation.y = rot;
    plank.castShadow = true;
    signPost.add(plank);
  }
  parent.add(signPost);

  // 5. Layered Distant Rolling Tropical Neighbor Islands + Misty Mountain Ridge!
  const hillSpecs: ReadonlyArray<[number, number, number, number, string]> = [
    [-46, -34, 18, 5.4, "#69B375"],
    [-18, -42, 22, 7.0, "#5FA86D"],
    [22, -40, 20, 6.2, "#65B072"],
    [48, -30, 16, 4.8, "#6BB578"],
    [-54, 8, 15, 4.4, "#69B375"],
    [54, 14, 16, 4.5, "#65B072"],
    // Deeper misty blue-green horizon mountain silhouettes
    [-34, -56, 28, 10.5, "#5B948F"],
    [6, -60, 32, 12.2, "#548C8A"],
    [40, -52, 26, 9.6, "#5E9892"],
  ];
  const hillInst = new three.InstancedMesh(
    new three.SphereGeometry(1, 14, 9),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    hillSpecs.length,
  );
  hillSpecs.forEach(([hx, hz, hr, hh, colHex], idx) => {
    dummy.position.set(hx, -1.65, hz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(hr * 1.2, hh, hr * 0.85);
    dummy.updateMatrix();
    hillInst.setMatrixAt(idx, dummy.matrix);
    hillInst.setColorAt(idx, new three.Color(colHex));
  });
  hillInst.instanceMatrix.needsUpdate = true;
  if (hillInst.instanceColor) hillInst.instanceColor.needsUpdate = true;
  parent.add(hillInst);

  // 6. Expanded Stylized Manila / BGC Horizon Skyline (12 Towers, Stepped Crowns, Spires & Beacons!)
  const towers: ReadonlyArray<{ x: number; z: number; w: number; h: number; spire?: boolean; tint: string }> = [
    { x: -24.5, z: -26.5, w: 2.6, h: 6.4, tint: "#485C80" },
    { x: -19.5, z: -28.0, w: 3.1, h: 8.8, tint: "#3E5073" },
    { x: -14.2, z: -25.0, w: 3.0, h: 7.8, tint: "#4B6084" },
    { x: -9.0, z: -27.5, w: 3.5, h: 11.4, spire: true, tint: "#37496B" },
    { x: -3.5, z: -25.5, w: 2.8, h: 7.2, tint: "#495D82" },
    { x: 2.2, z: -28.5, w: 3.8, h: 12.6, spire: true, tint: "#354668" },
    { x: 7.4, z: -26.0, w: 3.1, h: 9.2, tint: "#44587C" },
    { x: 12.6, z: -27.5, w: 3.3, h: 10.2, spire: true, tint: "#3B4D70" },
    { x: 17.8, z: -25.0, w: 2.9, h: 7.6, tint: "#4A5E82" },
    { x: 22.8, z: -26.8, w: 2.6, h: 6.2, tint: "#415477" },
  ];
  const towerInst = new three.InstancedMesh(
    new three.BoxGeometry(1, 1, 2.4),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    towers.length,
  );
  const crownInst = new three.InstancedMesh(
    new three.BoxGeometry(0.68, 0.9, 1.8),
    new three.MeshLambertMaterial({ color: "#2F3F5E" }),
    towers.length,
  );
  const skylineWinMat = new three.MeshBasicMaterial({
    color: "#FEF08A",
    transparent: true,
    opacity: 0.45,
  });
  const winInst = new three.InstancedMesh(
    new three.BoxGeometry(1, 0.28, 0.08),
    skylineWinMat,
    towers.length * 4,
  );

  const spireTowers = towers.filter((t) => t.spire);
  const spireInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.04, 0.08, 2.2, 6),
    new three.MeshLambertMaterial({ color: "#64748B" }),
    spireTowers.length,
  );
  const skylineBeaconMat = new three.MeshBasicMaterial({
    color: "#EF4444",
    transparent: true,
    opacity: 0,
  });
  const beaconInst = new three.InstancedMesh(
    new three.SphereGeometry(0.16, 6, 5),
    skylineBeaconMat,
    spireTowers.length,
  );

  let wIdx = 0;
  let sIdx = 0;
  towers.forEach((t, idx) => {
    dummy.position.set(t.x, t.h * 0.5 - 2.2, t.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(t.w, t.h, 1);
    dummy.updateMatrix();
    towerInst.setMatrixAt(idx, dummy.matrix);
    towerInst.setColorAt(idx, new three.Color(t.tint));

    // Architectural stepped penthouse crown
    dummy.position.set(t.x, t.h - 1.85, t.z);
    dummy.scale.set(t.w, 1, 1);
    dummy.updateMatrix();
    crownInst.setMatrixAt(idx, dummy.matrix);

    for (let row = 0; row < 4; row += 1) {
      const wy = 0.6 + row * ((t.h - 2.6) / 4);
      dummy.position.set(t.x, wy, t.z + 1.25);
      dummy.scale.set(t.w * 0.64, 1, 1);
      dummy.updateMatrix();
      winInst.setMatrixAt(wIdx, dummy.matrix);
      wIdx += 1;
    }

    if (t.spire) {
      dummy.position.set(t.x, t.h - 0.35, t.z);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      spireInst.setMatrixAt(sIdx, dummy.matrix);
      dummy.position.set(t.x, t.h + 0.8, t.z);
      dummy.updateMatrix();
      beaconInst.setMatrixAt(sIdx, dummy.matrix);
      sIdx += 1;
    }
  });
  towerInst.instanceMatrix.needsUpdate = true;
  if (towerInst.instanceColor) towerInst.instanceColor.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  winInst.instanceMatrix.needsUpdate = true;
  spireInst.instanceMatrix.needsUpdate = true;
  beaconInst.instanceMatrix.needsUpdate = true;
  parent.add(towerInst, crownInst, winInst, spireInst, beaconInst);

  return {
    skylineWinMat,
    skylineBeaconMat,
  };
}
