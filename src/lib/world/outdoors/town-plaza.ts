import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import {
  attachGroundMacroShader,
  type WorldShaderUniforms,
} from "@/lib/world/engine/world-shaders";
import {
  createPlazaMedallionTexture,
  createSignpostPlankTexture,
} from "@/lib/world/exteriors/exterior-textures";
import {
  EXPRESS_LANES,
  ROAD_LANES,
  WISHING_POND_POS,
} from "@/lib/world/layout";
import { islandRidge } from "@/lib/world/outdoors/island-geometry";
import type { SkyPalette } from "@/lib/world/sky";
import { createAsphaltRoadTexture } from "@/lib/world/textures/road-sign-textures";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import {
  createAsphaltBumpTexture,
  createCobbleBumpTexture,
  createCobblestoneTexture,
  createMountainRidgeTexture,
  createSkylineFacadeTexture,
  createSoftRadialTexture,
} from "@/lib/world/three-textures";
import { enableInstancedFrustumCulling, makeBatchableSignBox } from "@/lib/world/three-utils";

export interface TownPlazaHandles {
  skylineWinMat: THREE.MeshBasicMaterial;
  skylineBeaconMat: THREE.MeshBasicMaterial;
  asphaltMat: THREE.MeshStandardMaterial;
  asphaltTex: THREE.CanvasTexture;
  asphaltBumpTex: THREE.CanvasTexture;
  cobbleMat: THREE.MeshStandardMaterial;
  applyPlazaSky: (sky: SkyPalette) => void;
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
  balancedGroup: THREE.Group,
  anisotropy: number,
  shaderUniforms?: WorldShaderUniforms,
): TownPlazaHandles {
  const dummy = new three.Object3D();

  // 1a. ZERO-OVERLAP 2-Lane Asphalt Ring Boulevards, Inner Connectors & Outer Landmark Spurs (1 draw call!)
  const asphaltRects = [
    // North City Blvd (260px = 6.5m wide 2-lane thoroughfare)
    { x1: ROAD_LANES.westPerimLeft, z1: ROAD_LANES.northRingTop, x2: ROAD_LANES.eastPerimRight, z2: ROAD_LANES.northRingBottom },
    // South City Blvd (260px = 6.5m wide 2-lane thoroughfare south of Campfire Meadow)
    { x1: ROAD_LANES.westPerimLeft, z1: ROAD_LANES.southRingTop, x2: ROAD_LANES.eastPerimRight, z2: ROAD_LANES.southRingBottom },
    // West & East Perimeter 2-Lane Boulevards (connecting North & South Boulevards with 0 U-turns)
    { x1: ROAD_LANES.westPerimLeft, z1: ROAD_LANES.northRingBottom, x2: ROAD_LANES.westPerimRight, z2: ROAD_LANES.southRingTop },
    { x1: ROAD_LANES.eastPerimLeft, z1: ROAD_LANES.northRingBottom, x2: ROAD_LANES.eastPerimRight, z2: ROAD_LANES.southRingTop },
    // West & East Inner 2-Lane Connectors (220px = 5.5m wide) flanking Bayan Terminal, Plaza & Court
    { x1: ROAD_LANES.westInnerLeft, z1: ROAD_LANES.northRingBottom, x2: ROAD_LANES.westInnerRight, z2: ROAD_LANES.southRingTop },
    { x1: ROAD_LANES.eastInnerLeft, z1: ROAD_LANES.northRingBottom, x2: ROAD_LANES.eastInnerRight, z2: ROAD_LANES.southRingTop },
    // Full-Tile Shop Compound Asphalt Parking Lots & Drive-Thru Lanes (zero overlap with cobble plazas!)
    // Jabili North Parking + West Drive-Thru + East Delivery/Parking
    { x1: -198, z1: 1234, x2: 678, z2: 1480 },
    { x1: -198, z1: 1480, x2: -10, z2: 2326 },
    { x1: 490, z1: 1480, x2: 678, z2: 2326 },
    // Starsbak North Parking + East Reserve Drive-Thru
    { x1: 2522, z1: 1234, x2: 3398, z2: 1480 },
    { x1: 3210, z1: 1480, x2: 3398, z2: 2326 },
    // Moby Gym West Member Parking + Seven Evelyn West Quick-Stop Parking & Moto Bay
    { x1: -380, z1: 190, x2: -175, z2: 866 },
    { x1: 2880, z1: 190, x2: 3075, z2: 866 },
  ];
  const asphaltTex = createAsphaltRoadTexture(three, anisotropy);
  const asphaltBumpTex = createAsphaltBumpTexture(three, anisotropy);
  const asphaltMat = new three.MeshStandardMaterial({
    map: asphaltTex,
    bumpMap: asphaltBumpTex,
    bumpScale: 0.022,
    roughness: 0.86,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  if (shaderUniforms) {
    attachGroundMacroShader(asphaltMat, shaderUniforms, {
      kind: "asphalt",
      wetDarken: 0.24,
      cloudStrength: 0.065,
      puddleBoost: 0.52,
    });
  }
  const asphaltMesh = new three.Mesh(
    buildMergedSurfaceGeometry(three, asphaltRects, 0.024, 0.42),
    asphaltMat,
  );
  asphaltMesh.receiveShadow = true;
  asphaltMesh.userData.isFloor = true;
  parent.add(asphaltMesh);

  // 1b. Warm Cobblestone Pedestrian Grand Plaza, Shop Drives & Urban Boulevard Sidewalks (1 draw call!)
  const cobbleRects = [
    // North Shop Full Commercial Plazas (Moby Gym + Outdoor Turf & Seven Evelyn + 24/7 Tambayan)
    { x1: -175, z1: 190, x2: 340, z2: 866 },
    { x1: -230, z1: 866, x2: 270, z2: ROAD_LANES.northRingTop },
    { x1: 3075, z1: 190, x2: 3600, z2: 866 },
    { x1: 3010, z1: 866, x2: 3510, z2: ROAD_LANES.northRingTop },
    // Studio Front Entry Walk connecting porch to North City Blvd crosswalk
    { x1: 1490, z1: 718, x2: 1710, z2: ROAD_LANES.northRingTop },
    // Piso WiFi, Staff Parking, Ilocos Empanada Cart & Aling Nena's Sari-Sari Store cobblestone sidewalk aprons
    { x1: 354, z1: 774, x2: 482, z2: 866 },
    { x1: 690, z1: 720, x2: 870, z2: 866 },
    { x1: 2266, z1: 760, x2: 2374, z2: 866 },
    { x1: 2418, z1: 778, x2: 2570, z2: 866 },
    // Central Grand Wishing Plaza + Cross-Block Links to Terminal & Court + Campfire Promenade
    { x1: 1380, z1: ROAD_LANES.northRingBottom, x2: 1820, z2: 1820 },
    { x1: 1320, z1: 1480, x2: 1380, z2: 1560 },
    { x1: 1820, z1: 1480, x2: 1888, z2: 1560 },
    { x1: 1520, z1: 1820, x2: 1680, z2: 1930 },
    { x1: 1520, z1: 2170, x2: 1680, z2: 2326 },
    // Sorbetes & Fishball street-food cart stone pads linked cleanly to Campfire South Walk
    { x1: 1366, z1: 2110, x2: 1452, z2: 2212 },
    { x1: 1452, z1: 2170, x2: 1520, z2: 2212 },
    { x1: 1748, z1: 2110, x2: 1836, z2: 2212 },
    { x1: 1680, z1: 2170, x2: 1748, z2: 2212 },
    // Bayside Waiting Shed & Coastal Tambayan aprons tying into South Baywalk Expressway
    { x1: 1110, z1: 3465, x2: 1250, z2: EXPRESS_LANES.southTop },
    { x1: 1954, z1: 3468, x2: 2086, z2: EXPRESS_LANES.southTop },
    // South Shop Full Commercial Plazas (Jabili & Starsbak tied cleanly into South City Blvd!)
    { x1: -10, z1: 1480, x2: 490, z2: ROAD_LANES.southRingTop },
    { x1: 2522, z1: 1480, x2: 3210, z2: 2326 },
    { x1: 2710, z1: 2326, x2: 3210, z2: ROAD_LANES.southRingTop },
    // North City Blvd Continuous Urban Pedestrian Sidewalks (north & south verges)
    { x1: -460, z1: 866, x2: -230, z2: ROAD_LANES.northRingTop },
    { x1: 270, z1: 866, x2: 1490, z2: ROAD_LANES.northRingTop },
    { x1: 1710, z1: 866, x2: 3010, z2: ROAD_LANES.northRingTop },
    { x1: 3510, z1: 866, x2: 3660, z2: ROAD_LANES.northRingTop },
    { x1: -198, z1: ROAD_LANES.northRingBottom, x2: 678, z2: 1234 },
    { x1: 902, z1: ROAD_LANES.northRingBottom, x2: 1380, z2: 1234 },
    { x1: 1820, z1: ROAD_LANES.northRingBottom, x2: 2298, z2: 1234 },
    { x1: 2522, z1: ROAD_LANES.northRingBottom, x2: 3398, z2: 1234 },
    // South City Blvd Continuous Urban Pedestrian Sidewalks (north & south verges)
    { x1: -198, z1: 2326, x2: -10, z2: ROAD_LANES.southRingTop },
    { x1: 490, z1: 2326, x2: 678, z2: ROAD_LANES.southRingTop },
    { x1: 902, z1: 2326, x2: 2298, z2: ROAD_LANES.southRingTop },
    { x1: 2522, z1: 2326, x2: 2710, z2: ROAD_LANES.southRingTop },
    { x1: 3210, z1: 2326, x2: 3398, z2: ROAD_LANES.southRingTop },
    { x1: -460, z1: ROAD_LANES.southRingBottom, x2: 1470, z2: 2694 },
    { x1: 1730, z1: ROAD_LANES.southRingBottom, x2: 3660, z2: 2694 },
  ];
  const cobbleTex = createCobblestoneTexture(three, anisotropy);
  const cobbleBumpTex = createCobbleBumpTexture(three, anisotropy);
  const cobbleMat = new three.MeshStandardMaterial({
    map: cobbleTex,
    bumpMap: cobbleBumpTex,
    bumpScale: 0.026,
    roughness: 0.82,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  if (shaderUniforms) {
    attachGroundMacroShader(cobbleMat, shaderUniforms, {
      kind: "cobble",
      wetDarken: 0.18,
      cloudStrength: 0.065,
      puddleBoost: 0.36,
    });
  }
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

  // 3. Instanced Warm Sandstone Curbs & Raised Sidewalk Borders (1 draw call!)
  const curbMat = new three.MeshLambertMaterial({ color: "#E7DEC8" });
  const curbSpans: ReadonlyArray<{ x: number; z: number; w: number; d: number }> = [
    // North City Blvd north curbs (clear of Gym Drive, Studio Entry & Seven Evelyn Drive)
    { x: to3dX(-265), z: to3dZ(918), w: 9.75, d: 0.28 },
    { x: to3dX(800), z: to3dZ(918), w: 34.5, d: 0.28 },
    { x: to3dX(2440), z: to3dZ(918), w: 36.5, d: 0.28 },
    { x: to3dX(3505), z: to3dZ(918), w: 7.75, d: 0.28 },
    // North City Blvd south curbs (broken cleanly around Gym & 7-Evelyn crosswalks, Plaza & inner avenues)
    { x: to3dX(-133), z: to3dZ(1182), w: 3.25, d: 0.28 },
    { x: to3dX(393), z: to3dZ(1182), w: 14.25, d: 0.28 },
    { x: to3dX(1140), z: to3dZ(1182), w: 11.9, d: 0.28 },
    { x: to3dX(2060), z: to3dZ(1182), w: 11.9, d: 0.28 },
    { x: to3dX(2847), z: to3dZ(1182), w: 16.25, d: 0.28 },
    { x: to3dX(3373), z: to3dZ(1182), w: 1.25, d: 0.28 },
    // South City Blvd north curbs (clear of Jabili Drive, South Bridge crosswalk & Starsbak Drive)
    { x: to3dX(-24), z: to3dZ(2378), w: 8.7, d: 0.28 },
    { x: to3dX(504), z: to3dZ(2378), w: 8.7, d: 0.28 },
    { x: to3dX(1211), z: to3dZ(2378), w: 15.45, d: 0.28 },
    { x: to3dX(1989), z: to3dZ(2378), w: 15.45, d: 0.28 },
    { x: to3dX(2696), z: to3dZ(2378), w: 8.7, d: 0.28 },
    { x: to3dX(3224), z: to3dZ(2378), w: 8.7, d: 0.28 },
    // South City Blvd south curbs (broken cleanly around Jabili, South Bridge & Starsbak crosswalks)
    { x: to3dX(-154), z: to3dZ(2642), w: 15.3, d: 0.28 },
    { x: to3dX(899), z: to3dZ(2642), w: 28.55, d: 0.28 },
    { x: to3dX(2301), z: to3dZ(2642), w: 28.55, d: 0.28 },
    { x: to3dX(3354), z: to3dZ(2642), w: 15.3, d: 0.28 },
    // West & East Perimeter outer curbs
    { x: to3dX(-462), z: to3dZ(1780), w: 0.28, d: 30.0 },
    { x: to3dX(3662), z: to3dZ(1780), w: 0.28, d: 30.0 },
    // Mid-block inner road borders framing Jabili, Terminal, Plaza, Basketball Park & Starsbak
    { x: to3dX(-198), z: to3dZ(1780), w: 0.26, d: 30.0 },
    { x: to3dX(678), z: to3dZ(1780), w: 0.26, d: 30.0 },
    { x: to3dX(902), z: to3dZ(1780), w: 0.26, d: 30.0 },
    { x: to3dX(2298), z: to3dZ(1780), w: 0.26, d: 30.0 },
    { x: to3dX(2522), z: to3dZ(1780), w: 0.26, d: 30.0 },
    { x: to3dX(3398), z: to3dZ(1780), w: 0.26, d: 30.0 },
    // Grand Plaza left & right stone borders (broken cleanly around Terminal & Court walkways at y=1480..1560)
    { x: to3dX(1378), z: to3dZ(1356), w: 0.24, d: 6.1 },
    { x: to3dX(1378), z: to3dZ(1691), w: 0.24, d: 6.45 },
    { x: to3dX(1822), z: to3dZ(1356), w: 0.24, d: 6.1 },
    { x: to3dX(1822), z: to3dZ(1691), w: 0.24, d: 6.45 },
  ];
  const curbInst = new three.InstancedMesh(new three.BoxGeometry(1, 0.065, 1), curbMat, curbSpans.length);
  curbInst.receiveShadow = true;
  curbSpans.forEach((c, idx) => {
    dummy.position.set(c.x, 0.032, c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(c.w, 1, c.d);
    dummy.updateMatrix();
    curbInst.setMatrixAt(idx, dummy.matrix);
  });
  curbInst.instanceMatrix.needsUpdate = true;
  enableInstancedFrustumCulling(curbInst);
  parent.add(curbInst);

  // 4. Upgraded Painted Directional Town Signpost at (1406, 1296) (exact hitbox match!)
  const benchMat = new three.MeshLambertMaterial({ color: "#A97449" });
  const signStoneMat = new three.MeshLambertMaterial({ color: "#CBD5E1" });
  const signPost = new three.Group();
  signPost.position.set(to3dX(1406), 0, to3dZ(1296));
  const spPlinth = new three.Mesh(new three.CylinderGeometry(0.2, 0.24, 0.16, 8), signStoneMat);
  spPlinth.position.y = 0.08;
  signPost.add(spPlinth);
  const spPole = new three.Mesh(new three.CylinderGeometry(0.078, 0.1, 2.02, 9), benchMat);
  spPole.position.y = 1.01;
  spPole.castShadow = true;
  signPost.add(spPole);
  const spCollar = new three.Mesh(new three.CylinderGeometry(0.115, 0.115, 0.07, 9), signStoneMat);
  spCollar.position.y = 1.94;
  signPost.add(spCollar);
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
    const plank = makeBatchableSignBox(three, 1.14, 0.23, 0.075, tex, benchMat, 0.12, true);
    plank.position.set(0.14, ay, 0.04);
    plank.rotation.y = rot;
    signPost.add(plank);
  }
  parent.add(signPost);
  optimizeStaticSubtree(three, signPost, { disposeReplaced: true, ownerRootForDispose: signPost });

  // 5. Layered Distant Rolling Tropical Neighbor Islands + Misty Mountain Ridge (outside 222m x 158m island)
  const hillSpecs: ReadonlyArray<[number, number, number, number, string]> = [
    [-112, 182, 44, 13.6, "#3C9E88"],
    [-40, 206, 46, 15.2, "#4698A2"],
    [72, 192, 54, 13.8, "#52A884"],
    [146, 146, 36, 11.4, "#4FAD6E"],
    [-146, -118, 40, 11.2, "#52BF66"],
    [-54, -134, 46, 13.6, "#44B45E"],
    [58, -132, 44, 12.2, "#4CBC64"],
    [148, -114, 38, 10.6, "#56C26C"],
    [-162, 24, 36, 9.6, "#52BF66"],
    [162, 30, 38, 9.8, "#4CBC64"],
    [-108, -172, 58, 21.5, "#469894"],
    [18, -180, 64, 24.0, "#3E9092"],
    [118, -166, 56, 20.4, "#4A9E96"],
  ];
  const hillMat = new three.MeshLambertMaterial({
    map: createMountainRidgeTexture(three, anisotropy),
    vertexColors: true,
    color: "#FFFFFF",
  });
  const hillInst = new three.InstancedMesh(
    islandRidge(three),
    hillMat,
    hillSpecs.length,
  );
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
  enableInstancedFrustumCulling(hillInst);
  parent.add(hillInst);

  // 6. Expanded Stylized Manila / BGC Horizon Skyline pushed cleanly behind North Coastal Expressway
  const towers: ReadonlyArray<{ x: number; z: number; w: number; h: number; spire?: boolean; tint: string }> = [
    { x: -86.0, z: -114.0, w: 5.2, h: 13.5, tint: "#485C80" },
    { x: -67.0, z: -118.0, w: 5.8, h: 17.5, tint: "#3E5073" },
    { x: -47.0, z: -112.5, w: 5.4, h: 15.2, tint: "#4B6084" },
    { x: -27.5, z: -117.0, w: 6.2, h: 21.5, spire: true, tint: "#37496B" },
    { x: -8.5, z: -113.0, w: 5.4, h: 14.8, tint: "#495D82" },
    { x: 9.0, z: -118.5, w: 6.6, h: 23.8, spire: true, tint: "#354668" },
    { x: 27.0, z: -114.0, w: 5.6, h: 18.0, tint: "#44587C" },
    { x: 46.5, z: -117.0, w: 6.0, h: 19.8, spire: true, tint: "#3B4D70" },
    { x: 66.0, z: -112.5, w: 5.4, h: 15.2, tint: "#4A5E82" },
    { x: 85.0, z: -115.5, w: 5.2, h: 13.0, tint: "#415477" },
  ];
  const towerMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  const towerInst = new three.InstancedMesh(
    new three.BoxGeometry(1, 1, 2.4),
    towerMat,
    towers.length,
  );
  const crownMat = new three.MeshLambertMaterial({ color: "#2F3F5E" });
  const crownInst = new three.InstancedMesh(
    new three.BoxGeometry(0.68, 0.9, 1.8),
    crownMat,
    towers.length,
  );
  const skylineWinMat = new three.MeshBasicMaterial({
    map: createSkylineFacadeTexture(three, anisotropy),
    depthWrite: false,
    transparent: true,
    opacity: 0.45,
  });
  const cityGlowMat = new three.MeshBasicMaterial({
    map: createSoftRadialTexture(three, "rgba(255, 198, 128, 0.48)", "rgba(255, 198, 128, 0)"),
    transparent: true,
    opacity: 0,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const cityGlowPlane = new three.Mesh(new three.PlaneGeometry(195, 24), cityGlowMat);
  cityGlowPlane.position.set(0, 7.5, -110.5);
  balancedGroup.add(cityGlowPlane);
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
  enableInstancedFrustumCulling(towerInst);
  enableInstancedFrustumCulling(crownInst);
  enableInstancedFrustumCulling(winInst);
  enableInstancedFrustumCulling(spireInst);
  enableInstancedFrustumCulling(beaconInst);
  parent.add(towerInst, crownInst, winInst, spireInst, beaconInst);

  function applyPlazaSky(sky: SkyPalette) {
    skylineWinMat.opacity = sky.litWindowAlpha;
    hillMat.color.set(sky.isNight ? "#48649C" : sky.phase === "uwian" ? "#F0AE94" : sky.phase === "dawn" ? "#F0C8AE" : "#FFFFFF");
    towerMat.color.set(sky.isNight ? "#6882B8" : sky.phase === "uwian" ? "#E8A696" : sky.phase === "dawn" ? "#E4C0B4" : "#D2E2F6");
    crownMat.color.set(sky.isNight ? "#1A2A52" : sky.phase === "uwian" ? "#4E3460" : "#2D4268");
    cityGlowMat.color.set(sky.isNight ? "#FFB25C" : "#FF884D");
    cityGlowMat.opacity = sky.isNight ? 0.42 : sky.phase === "uwian" ? 0.32 : 0;
    cityGlowPlane.visible = cityGlowMat.opacity > 0.01;
  }

  return { skylineWinMat, skylineBeaconMat, asphaltMat, asphaltTex, asphaltBumpTex, cobbleMat, applyPlazaSky };
}
