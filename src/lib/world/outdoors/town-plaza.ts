import type * as THREE from "three";
import {
  createPlazaMedallionTexture,
  createSignpostPlankTexture,
} from "@/lib/world/exteriors/exterior-textures";
import { ROAD_LANES, TOWN_CENTER_X, WISHING_POND_POS } from "@/lib/world/layout";
import { islandRidge } from "@/lib/world/outdoors/island-geometry";
import { createAsphaltRoadTexture } from "@/lib/world/textures/road-sign-textures";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createCobblestoneTexture, makeCanvasTexture } from "@/lib/world/three-textures";
import { makeFrontSignBox } from "@/lib/world/three-utils";

export interface TownPlazaHandles {
  skylineWinMat: THREE.MeshBasicMaterial;
  skylineBeaconMat: THREE.MeshBasicMaterial;
}

function buildMergedSurfaceGeometry(
  three: typeof THREE,
  rects: ReadonlyArray<{ x1: number; z1: number; x2: number; z2: number }>,
  yTop: number,
  uvScale: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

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
 * Builds the expanded 2-lane dark asphalt ring highway & inner connectors,
 * warm cobblestone Grand Wishing Plaza & shop approach drives, raised concrete curbs,
 * directional town signpost, layered horizon islands, and Manila/BGC skyline.
 */
export function buildTownPlaza(
  three: typeof THREE,
  parent: THREE.Object3D,
  _balancedGroup: THREE.Group,
  anisotropy: number,
): TownPlazaHandles {
  const dummy = new three.Object3D();

  // 1a. ZERO-OVERLAP 2-Lane Asphalt Ring Highway & Inner Connectors (1 draw call!)
  const asphaltRects = [
    // North Ring Highway (full 160px 2-lane asphalt thoroughfare)
    { x1: ROAD_LANES.westPerimLeft, z1: ROAD_LANES.northRingTop, x2: ROAD_LANES.eastPerimRight, z2: ROAD_LANES.northRingBottom },
    // South Ring Highway (continuous 160px 2-lane asphalt south of Campfire Meadow!)
    { x1: ROAD_LANES.westPerimLeft, z1: ROAD_LANES.southRingTop, x2: ROAD_LANES.eastPerimRight, z2: ROAD_LANES.southRingBottom },
    // West & East Perimeter 2-Lane Avenues (connecting North & South Ring Highways with 0 U-turns!)
    { x1: ROAD_LANES.westPerimLeft, z1: ROAD_LANES.northRingBottom, x2: ROAD_LANES.westPerimRight, z2: ROAD_LANES.southRingTop },
    { x1: ROAD_LANES.eastPerimLeft, z1: ROAD_LANES.northRingBottom, x2: ROAD_LANES.eastPerimRight, z2: ROAD_LANES.southRingTop },
    // West & East Inner 2-Lane Connectors flanking Bayan Terminal, Plaza & Half-Court
    { x1: ROAD_LANES.westInnerLeft, z1: ROAD_LANES.northRingBottom, x2: ROAD_LANES.westInnerRight, z2: ROAD_LANES.southRingTop },
    { x1: ROAD_LANES.eastInnerLeft, z1: ROAD_LANES.northRingBottom, x2: ROAD_LANES.eastInnerRight, z2: ROAD_LANES.southRingTop },
  ];
  const asphaltTex = createAsphaltRoadTexture(three, anisotropy);
  const asphaltMat = new three.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.88,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const asphaltMesh = new three.Mesh(
    buildMergedSurfaceGeometry(three, asphaltRects, 0.024, 0.42),
    asphaltMat,
  );
  asphaltMesh.receiveShadow = true;
  asphaltMesh.userData.isFloor = true;
  parent.add(asphaltMesh);

  // 1b. Warm Cobblestone Pedestrian Grand Plaza, Shop Drives & Studio Entry Apron (1 draw call!)
  const cobbleRects = [
    // North Shop Access Drives (Moby Gym & Seven Evelyn)
    { x1: 310, z1: 480, x2: 430, z2: ROAD_LANES.northRingTop },
    { x1: 2770, z1: 480, x2: 2890, z2: ROAD_LANES.northRingTop },
    // Studio Front Entry Walk connecting porch to North Ring crosswalk
    { x1: 1510, z1: 718, x2: 1690, z2: ROAD_LANES.northRingTop },
    // Central Grand Wishing Plaza + South Campfire Meadow Promenade
    { x1: 1380, z1: ROAD_LANES.northRingBottom, x2: 1820, z2: 1360 },
    { x1: 1520, z1: 1360, x2: 1680, z2: 1430 },
    // South Curbside Pedestrian Aprons connecting Jabili & Starsbak fronts to South Ring
    { x1: 520, z1: 1420, x2: 680, z2: ROAD_LANES.southRingTop },
    { x1: 2520, z1: 1420, x2: 2680, z2: ROAD_LANES.southRingTop },
  ];
  const cobbleTex = createCobblestoneTexture(three, anisotropy);
  const cobbleMat = new three.MeshStandardMaterial({
    map: cobbleTex,
    roughness: 0.84,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const cobbleMesh = new three.Mesh(
    buildMergedSurfaceGeometry(three, cobbleRects, 0.025, 0.55),
    cobbleMat,
  );
  cobbleMesh.receiveShadow = true;
  cobbleMesh.userData.isFloor = true;
  parent.add(cobbleMesh);

  // 2. Central Circular Travertine Compass Medallion Surrounding the Wishing Pond!
  const medallionTex = createPlazaMedallionTexture(three, anisotropy);
  const plazaMedallion = new three.Mesh(
    new three.CircleGeometry(4.45, 36),
    new three.MeshLambertMaterial({
      map: medallionTex,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );
  plazaMedallion.rotation.x = -Math.PI / 2;
  plazaMedallion.position.set(to3dX(WISHING_POND_POS.x), 0.03, to3dZ(WISHING_POND_POS.y));
  plazaMedallion.receiveShadow = true;
  parent.add(plazaMedallion);

  // 3. Instanced Concrete Highway Curbs & Raised Sidewalk Borders (1 draw call!)
  const curbMat = new three.MeshLambertMaterial({ color: "#CBD5E1" });
  const curbSpans: ReadonlyArray<{ x: number; z: number; w: number; d: number }> = [
    // North Ring outer north curbs (clear of Gym Drive, Studio Entry & Seven Evelyn Drive)
    { x: to3dX(970), z: to3dZ(798), w: 27.0, d: 0.24 },
    { x: to3dX(2230), z: to3dZ(798), w: 27.0, d: 0.24 },
    // South Ring outer south curb (continuous concrete shoulder facing Waterfront!)
    { x: to3dX(TOWN_CENTER_X), z: to3dZ(1842), w: 70.2, d: 0.26 },
    // West & East Perimeter outer curbs
    { x: to3dX(198), z: to3dZ(1320), w: 0.26, d: 26.2 },
    { x: to3dX(3002), z: to3dZ(1320), w: 0.26, d: 26.2 },
    // Mid-block inner road borders framing Jabili, Terminal, Plaza, Half-Court & Starsbak
    { x: to3dX(362), z: to3dZ(1320), w: 0.22, d: 18.0 },
    { x: to3dX(838), z: to3dZ(1320), w: 0.22, d: 18.0 },
    { x: to3dX(982), z: to3dZ(1320), w: 0.22, d: 18.0 },
    { x: to3dX(2218), z: to3dZ(1320), w: 0.22, d: 18.0 },
    { x: to3dX(2362), z: to3dZ(1320), w: 0.22, d: 18.0 },
    { x: to3dX(2838), z: to3dZ(1320), w: 0.22, d: 18.0 },
    // Grand Plaza left & right stone borders
    { x: to3dX(1378), z: to3dZ(1160), w: 0.24, d: 10.0 },
    { x: to3dX(1822), z: to3dZ(1160), w: 0.24, d: 10.0 },
  ];
  const curbInst = new three.InstancedMesh(new three.BoxGeometry(1, 0.065, 1), curbMat, curbSpans.length);
  curbInst.receiveShadow = true;
  curbInst.frustumCulled = false;
  curbSpans.forEach((c, idx) => {
    dummy.position.set(c.x, 0.032, c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(c.w, 1, c.d);
    dummy.updateMatrix();
    curbInst.setMatrixAt(idx, dummy.matrix);
  });
  curbInst.instanceMatrix.needsUpdate = true;
  parent.add(curbInst);

  // 4. Upgraded Painted Directional Town Signpost at (1406, 1012) (exact hitbox match!)
  const benchMat = new three.MeshLambertMaterial({ color: "#A97449" });
  const signPost = new three.Group();
  signPost.position.set(to3dX(1406), 0, to3dZ(1012));
  const spPole = new three.Mesh(new three.CylinderGeometry(0.078, 0.1, 2.02, 9), benchMat);
  spPole.position.y = 1.01;
  spPole.castShadow = true;
  signPost.add(spPole);
  const spCap = new three.Mesh(new three.SphereGeometry(0.115, 8, 7), benchMat);
  spCap.position.y = 2.04;
  signPost.add(spCap);

  const arrowSpecs: ReadonlyArray<[number, number, string, string]> = [
    [1.68, 0.16, "← MOTO BAY · JABILI", "#E31837"],
    [1.36, -0.18, "COURT · STARSBAK →", "#00704A"],
    [1.04, 0.08, "OJT STUDIO ↑", "#2563EB"],
  ];
  for (const [ay, rot, text, accentHex] of arrowSpecs) {
    const tex = createSignpostPlankTexture(three, text, accentHex, anisotropy);
    const plank = makeFrontSignBox(three, 1.14, 0.23, 0.075, tex, benchMat, 0.12);
    plank.position.set(0.14, ay, 0.04);
    plank.rotation.y = rot;
    plank.castShadow = true;
    signPost.add(plank);
  }
  parent.add(signPost);

  // 5. Layered Distant Rolling Tropical Neighbor Islands + Misty Mountain Ridge!
  const hillSpecs: ReadonlyArray<[number, number, number, number, string]> = [
    [-89, 151, 37, 11.6, "#488F83"],
    [-36, 171, 37, 13.2, "#558E93"],
    [58, 159, 48, 11.8, "#649B88"],
    [112, 112, 28, 9.6, "#609E78"],
    [-112, -92, 32, 9.2, "#69B375"],
    [-42, -104, 38, 11.4, "#5FA86D"],
    [46, -102, 36, 10.2, "#65B072"],
    [114, -88, 30, 8.6, "#6BB578"],
    [-124, 18, 28, 7.6, "#69B375"],
    [124, 24, 29, 7.8, "#65B072"],
    [-82, -134, 48, 17.5, "#5B948F"],
    [14, -140, 54, 19.6, "#548C8A"],
    [92, -128, 46, 16.4, "#5E9892"],
  ];
  const hillInst = new three.InstancedMesh(
    islandRidge(three),
    new three.MeshLambertMaterial({ vertexColors: true }),
    hillSpecs.length,
  );
  hillInst.frustumCulled = false;
  hillSpecs.forEach(([hx, hz, hr, hh, colHex], idx) => {
    dummy.position.set(hx, -1.65, hz);
    dummy.rotation.set(0, idx * 2.21, 0);
    dummy.scale.set(hr * 1.2, hh, hr * 0.85);
    dummy.updateMatrix();
    hillInst.setMatrixAt(idx, dummy.matrix);
    hillInst.setColorAt(idx, new three.Color(colHex));
  });
  hillInst.instanceMatrix.needsUpdate = true;
  if (hillInst.instanceColor) hillInst.instanceColor.needsUpdate = true;
  parent.add(hillInst);

  // 6. Expanded Stylized Manila / BGC Horizon Skyline pushed cleanly behind the North Coastal Expressway
  const towers: ReadonlyArray<{ x: number; z: number; w: number; h: number; spire?: boolean; tint: string }> = [
    { x: -64.5, z: -84.5, w: 4.4, h: 10.8, tint: "#485C80" },
    { x: -50.0, z: -87.5, w: 4.9, h: 14.2, tint: "#3E5073" },
    { x: -35.2, z: -83.0, w: 4.6, h: 12.4, tint: "#4B6084" },
    { x: -20.5, z: -86.8, w: 5.2, h: 17.5, spire: true, tint: "#37496B" },
    { x: -6.5, z: -83.5, w: 4.5, h: 11.8, tint: "#495D82" },
    { x: 6.8, z: -88.0, w: 5.6, h: 19.2, spire: true, tint: "#354668" },
    { x: 20.2, z: -84.0, w: 4.7, h: 14.6, tint: "#44587C" },
    { x: 34.8, z: -86.8, w: 5.0, h: 16.0, spire: true, tint: "#3B4D70" },
    { x: 49.4, z: -83.0, w: 4.5, h: 12.4, tint: "#4A5E82" },
    { x: 63.8, z: -85.5, w: 4.3, h: 10.4, tint: "#415477" },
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
    map: makeCanvasTexture(three, 128, 384, (ctx) => {
      for (let row = 0; row < 32; row++) {
        for (let col = 0; col < 10; col++) {
          const seed = (row * 31 + col * 7 + row * col * 3) % 17;
          if (seed < 6) continue;
          ctx.fillStyle = seed < 10 ? "#8ABCE5" : seed < 14 ? "#FFCC83" : "#FFF4C5";
          ctx.fillRect(5 + col * 12, 4 + row * 12, 8, 7);
        }
      }
    }),
    depthWrite: false,
    transparent: true,
    opacity: 0.45,
  });
  const winInst = new three.InstancedMesh(
    new three.PlaneGeometry(1, 1),
    skylineWinMat,
    towers.length,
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

  let sIdx = 0;
  towers.forEach((t, idx) => {
    dummy.position.set(t.x, t.h * 0.5 - 2.2, t.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(t.w, t.h, 1);
    dummy.updateMatrix();
    towerInst.setMatrixAt(idx, dummy.matrix);
    towerInst.setColorAt(idx, new three.Color(t.tint));

    dummy.position.set(t.x, t.h - 1.85, t.z);
    dummy.scale.set(t.w, 1, 1);
    dummy.updateMatrix();
    crownInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(t.x, t.h * 0.5 - 2.2, t.z + 1.215);
    dummy.scale.set(t.w * 0.97, t.h * 0.97, 1);
    dummy.updateMatrix();
    winInst.setMatrixAt(idx, dummy.matrix);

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
  towerInst.frustumCulled = false;
  crownInst.frustumCulled = false;
  winInst.frustumCulled = false;
  spireInst.frustumCulled = false;
  beaconInst.frustumCulled = false;
  parent.add(towerInst, crownInst, winInst, spireInst, beaconInst);

  return {
    skylineWinMat,
    skylineBeaconMat,
  };
}
