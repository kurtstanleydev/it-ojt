import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { attachGroundMacroShader, type WorldShaderUniforms } from "@/lib/world/engine/world-shaders";
import {
  EXPRESS_LANES,
  OUTER_LAMP_COORDS, PETRO_STATION_POS, ROAD_LANES,
} from "@/lib/world/layout";
import { createMiniSignTexture, type DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { buildPetroStationChunk } from "@/lib/world/outdoors/outer-landmarks";
import type { SkyPalette } from "@/lib/world/sky";
import { createAsphaltRoadTexture } from "@/lib/world/textures/road-sign-textures";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createAsphaltBumpTexture, createSoftRadialTexture } from "@/lib/world/three-textures";
import { enableInstancedFrustumCulling, makeBatchableSignBox } from "@/lib/world/three-utils";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import type { WorldGraphicsQuality } from "@/lib/world/types";

interface SpatialLodChunk {
  readonly group: THREE.Group;
  readonly cx: number;
  readonly cz: number;
  readonly radiusSq: number;
  readonly minQuality: WorldGraphicsQuality;
}

export interface OuterExpansionHandles {
  outerRoadMat: THREE.MeshStandardMaterial;
  applySky: (sky: SkyPalette) => void;
  updateDistanceLod: (camX: number, camZ: number, quality: WorldGraphicsQuality) => void;
}

function buildMergedAsphaltGeo(
  three: typeof THREE,
  rects: ReadonlyArray<{ x1: number; z1: number; x2: number; z2: number }>,
  yTop: number,
  uvScale: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vOff = 0;
  for (const r of rects) {
    const x1 = to3dX(r.x1);
    const x2 = to3dX(r.x2);
    const z1 = to3dZ(r.z1);
    const z2 = to3dZ(r.z2);
    positions.push(x1, yTop, z1, x1, yTop, z2, x2, yTop, z2, x2, yTop, z1);
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    uvs.push(x1 * uvScale, z1 * uvScale, x1 * uvScale, z2 * uvScale, x2 * uvScale, z2 * uvScale, x2 * uvScale, z1 * uvScale);
    indices.push(vOff, vOff + 1, vOff + 2, vOff, vOff + 2, vOff + 3);
    vOff += 4;
  }
  const geo = new three.BufferGeometry();
  geo.setAttribute("position", new three.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new three.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new three.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Builds the 3.4x expanded Coastal Expressway loop, Petro-OJT 24/7 Gas Station,
 * East Biker Tambayan strip, instanced highway guardrails &
 * lamps, and spatial distance-LOD chunks for sustained 60-120 FPS performance.
 */
export function buildOuterExpansionDistrict(
  three: typeof THREE, parent: THREE.Object3D, dummy: THREE.Object3D,
  mats: DistrictMaterials, anisotropy: number, shaderUniforms?: WorldShaderUniforms,
  sharedAsphaltTex?: THREE.CanvasTexture, sharedAsphaltBumpTex?: THREE.CanvasTexture,
): OuterExpansionHandles {
  const chunks: SpatialLodChunk[] = [];
  const ex = EXPRESS_LANES;

  // 1. Merged 1-Draw-Call Outer Coastal Expressway, 7 Feeder Connectors & Petro/Tambayan Aprons!
  const outerRoadRects = [
    // North & South 130m Coastal Expressways
    { x1: ex.westLeft, z1: ex.northTop, x2: ex.eastRight, z2: ex.northBottom },
    { x1: ex.westLeft, z1: ex.southTop, x2: ex.eastRight, z2: ex.southBottom },
    // West Sunset & East Marina Expressways
    { x1: ex.westLeft, z1: ex.northBottom, x2: ex.westRight, z2: ex.southTop },
    { x1: ex.eastLeft, z1: ex.northBottom, x2: ex.eastRight, z2: ex.southTop },
    // 4 East/West Ring Extensions tying Downtown seamlessly into the Outer Expressway
    { x1: ex.westRight, z1: ROAD_LANES.northRingTop, x2: ROAD_LANES.westPerimLeft, z2: ROAD_LANES.northRingBottom },
    { x1: ROAD_LANES.eastPerimRight, z1: ROAD_LANES.northRingTop, x2: ex.eastLeft, z2: ROAD_LANES.northRingBottom },
    { x1: ex.westRight, z1: ROAD_LANES.southRingTop, x2: ROAD_LANES.westPerimLeft, z2: ROAD_LANES.southRingBottom },
    { x1: ROAD_LANES.eastPerimRight, z1: ROAD_LANES.southRingTop, x2: ex.eastLeft, z2: ROAD_LANES.southRingBottom },
    // NW, NE & South-Center Express Links (zero overlap with existing buildings or boardwalks!)
    { x1: ex.nwLinkLeft, z1: ex.northBottom, x2: ex.nwLinkRight, z2: ROAD_LANES.northRingTop },
    { x1: ex.neLinkLeft, z1: ex.northBottom, x2: ex.neLinkRight, z2: ROAD_LANES.northRingTop },
    { x1: ex.southBridgeLeft, z1: ROAD_LANES.southRingBottom, x2: ex.southBridgeRight, z2: ex.southTop },
    // Petro-OJT 24/7 Fuel Station Drive-Through Apron
    { x1: PETRO_STATION_POS.x - 280, z1: ex.northBottom, x2: PETRO_STATION_POS.x + 280, z2: PETRO_STATION_POS.y + 115 },
  ];

  const outerRoadMat = new three.MeshStandardMaterial({
    map: sharedAsphaltTex ?? createAsphaltRoadTexture(three, anisotropy),
    bumpMap: sharedAsphaltBumpTex ?? createAsphaltBumpTexture(three, anisotropy),
    bumpScale: 0.022,
    roughness: 0.86, metalness: 0.04,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  if (shaderUniforms) {
    attachGroundMacroShader(outerRoadMat, shaderUniforms, {
      kind: "asphalt", wetDarken: 0.24, cloudStrength: 0.065, puddleBoost: 0.52,
    });
  }
  const roadMesh = new three.Mesh(buildMergedAsphaltGeo(three, outerRoadRects, 0.023, 0.42), outerRoadMat);
  roadMesh.receiveShadow = true;
  roadMesh.userData.isFloor = true;
  parent.add(roadMesh);

  // 2. Instanced Double-Yellow Centerlines (1 draw call total!)
  const yellowMat = new three.MeshLambertMaterial({
    color: "#FACC15",
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const yellowLines: Array<{ x: number; z: number; w: number; d: number }> = [];
  const pushH = (x1: number, x2: number, y: number) => {
    const w = (x2 - x1) * 0.025;
    const cx = to3dX((x1 + x2) * 0.5);
    const cz = to3dZ(y);
    yellowLines.push({ x: cx, z: cz - 0.075, w, d: 0.075 }, { x: cx, z: cz + 0.075, w, d: 0.075 });
  };
  const pushV = (x: number, y1: number, y2: number) => {
    const d = (y2 - y1) * 0.025;
    const cx = to3dX(x);
    const cz = to3dZ((y1 + y2) * 0.5);
    yellowLines.push({ x: cx - 0.075, z: cz, w: 0.075, d }, { x: cx + 0.075, z: cz, w: 0.075, d });
  };
  for (const [x1, x2] of [[-1820, -900], [-600, 1280], [1920, 3800], [4100, 5020]] as const) {
    pushH(x1, x2, ex.northCenter);
  }
  for (const [x1, x2] of [[-1820, 1450], [1750, 5020]] as const) {
    pushH(x1, x2, ex.southCenter);
  }
  for (const [y1, y2] of [[-740, 900], [1200, 2360], [2660, 3520]] as const) {
    pushV(ex.westCenter, y1, y2);
    pushV(ex.eastCenter, y1, y2);
  }
  pushH(-1820, -480, ROAD_LANES.northRingCenter);
  pushH(3680, 5020, ROAD_LANES.northRingCenter);
  pushH(-1820, -480, ROAD_LANES.southRingCenter);
  pushH(3680, 5020, ROAD_LANES.southRingCenter);
  pushV(ex.nwLinkCenter, -740, 900);
  pushV(ex.neLinkCenter, -740, 900);
  pushV(ex.southBridgeCenter, 2660, 3520);

  const yellowInst = new three.InstancedMesh(new three.BoxGeometry(1, 0.02, 1), yellowMat, yellowLines.length);
  yellowLines.forEach((l, i) => {
    dummy.position.set(l.x, 0.036, l.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(l.w, 1, l.d);
    dummy.updateMatrix();
    yellowInst.setMatrixAt(i, dummy.matrix);
  });
  yellowInst.instanceMatrix.needsUpdate = true;
  enableInstancedFrustumCulling(yellowInst);
  parent.add(yellowInst);

  // 3. Instanced Coastal Expressway Steel W-Beam Guardrails (1 draw call!)
  const railSpans: Array<{ x: number; z: number; w: number; d: number }> = [
    { x: to3dX(1600), z: to3dZ(ex.northTop - 28), w: 188, d: 0.16 },
    { x: to3dX(1600), z: to3dZ(ex.southBottom + 28), w: 188, d: 0.16 },
    { x: to3dX(ex.westLeft - 28), z: to3dZ(1390), w: 0.16, d: 124 },
    { x: to3dX(ex.eastRight + 28), z: to3dZ(1390), w: 0.16, d: 124 },
  ];
  const railInst = new three.InstancedMesh(new three.BoxGeometry(1, 0.34, 1), mats.steelMat, railSpans.length);
  railSpans.forEach((r, i) => {
    dummy.position.set(r.x, 0.42, r.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(r.w, 1, r.d);
    dummy.updateMatrix();
    railInst.setMatrixAt(i, dummy.matrix);
  });
  railInst.instanceMatrix.needsUpdate = true;
  enableInstancedFrustumCulling(railInst);
  parent.add(railInst);

  // 4. Instanced Outer Expressway Cantilever Streetlamps + Night Glow Pools (4 draw calls!)
  const lampLensMat = new three.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FFD27D",
    emissiveIntensity: 0.25,
    roughness: 0.22,
  });
  const outerGlowMat = new three.MeshBasicMaterial({
    map: createSoftRadialTexture(three, "rgba(255, 224, 150, 0.46)", "rgba(255, 224, 150, 0)"),
    transparent: true,
    opacity: 0,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const nLamps = OUTER_LAMP_COORDS.length;
  const poleInst = new three.InstancedMesh(new three.CylinderGeometry(0.08, 0.12, 4.6, 8), mats.darkIronMat, nLamps);
  const armInst = new three.InstancedMesh(new three.BoxGeometry(0.075, 0.075, 1.15), mats.darkIronMat, nLamps);
  const headInst = new three.InstancedMesh(new three.BoxGeometry(0.42, 0.12, 0.26), lampLensMat, nLamps);
  const outerGlowInst = new three.InstancedMesh(new three.PlaneGeometry(5.6, 5.6), outerGlowMat, nLamps);
  OUTER_LAMP_COORDS.forEach((p, idx) => {
    const px = to3dX(p.x);
    const pz = to3dZ(p.y);
    const armAngle = p.y < -900 ? 0 : p.y > 3600 ? Math.PI : p.x < -1900 ? Math.PI / 2 : -Math.PI / 2;
    const dx = Math.sin(armAngle);
    const dz = Math.cos(armAngle);
    dummy.position.set(px, 2.3, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(px + dx * 0.52, 4.58, pz + dz * 0.52);
    dummy.rotation.set(0, armAngle, 0);
    dummy.updateMatrix();
    armInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(px + dx * 1.05, 4.52, pz + dz * 1.05);
    dummy.updateMatrix();
    headInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(px + dx * 1.15, 0.045, pz + dz * 1.15);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    outerGlowInst.setMatrixAt(idx, dummy.matrix);
  });
  for (const inst of [poleInst, armInst, headInst, outerGlowInst]) {
    inst.instanceMatrix.needsUpdate = true;
    enableInstancedFrustumCulling(inst);
  }
  parent.add(poleInst, armInst, headInst, outerGlowInst);

  // 5. CHUNK A: PETRO-OJT 24/7 Gas & Pit Stop Station (North Expressway)
  const petro = buildPetroStationChunk(three, mats, anisotropy);
  const petroGroup = petro.group;
  const canopyGlowMat = petro.canopyGlowMat;
  parent.add(petroGroup);
  chunks.push({ group: petroGroup, cx: petro.cx, cz: petro.cz, radiusSq: 245 * 245, minQuality: "potato" });

  // 6. Wide Expressway Overhead Highway Gantry Arches (spanning the 7.5m Coastal Expressways!)
  const gantryGroup = new three.Group();
  for (const [gx, gy, title, sub] of [
    [220, ex.northCenter, "NORTH COASTAL EXPWY", "120 KPH · PETRO-OJT AHEAD"],
    [2980, ex.northCenter, "OJT EXPRESSWAY", "EAST MARINA · PICKLEBALL CLUB"],
    [420, ex.southCenter, "BAYWALK EXPRESSWAY", "WEST COASTAL LOOP · OJT BAY"],
    [2780, ex.southCenter, "SEASIDE COASTAL HWY", "BAYAN RING · OPEN THROTTLE"],
  ] as const) {
    const gg = new three.Group();
    gg.position.set(to3dX(gx), 0, to3dZ(gy));
    for (const pz of [-3.95, 3.95]) {
      const leg = new three.Mesh(new three.CylinderGeometry(0.1, 0.12, 4.4, 7), mats.steelMat);
      leg.position.set(0, 2.2, pz);
      gg.add(leg);
    }
    const cross = new three.Mesh(new three.BoxGeometry(0.18, 0.18, 8.1), mats.steelMat);
    cross.position.set(0, 4.3, 0);
    gg.add(cross);
    const board = makeBatchableSignBox(
      three, 4.4, 0.8, 0.1,
      createMiniSignTexture(three, title, sub, "#065F46", "#FFFFFF", anisotropy),
      mats.darkIronMat, 0.35,
    );
    board.rotation.y = Math.PI / 2;
    board.position.set(0, 4.08, 0);
    gg.add(board);
    gantryGroup.add(gg);
  }
  parent.add(gantryGroup);
  chunks.push({ group: gantryGroup, cx: 0, cz: 7.5, radiusSq: 245 * 245, minQuality: "balanced" });

  const outerOpt = {
    liveMaterials: new Set<THREE.Material>([lampLensMat, canopyGlowMat]),
    keepRootDynamic: true,
    disposeReplaced: false,
  };
  for (const grp of [petroGroup, gantryGroup]) {
    optimizeStaticSubtree(three, grp, outerOpt);
  }

  function applySky(sky: SkyPalette) {
    lampLensMat.emissiveIntensity = sky.isNight ? 2.4 : sky.phase === "uwian" ? 1.35 : 0.2;
    canopyGlowMat.emissiveIntensity = sky.isNight ? 1.45 : sky.phase === "uwian" ? 0.95 : 0.42;
    outerGlowMat.opacity = sky.isNight ? 0.62 : sky.phase === "uwian" ? 0.28 : 0;
    outerGlowInst.visible = outerGlowMat.opacity > 0.01;
  }

  function updateDistanceLod(camX: number, camZ: number, quality: WorldGraphicsQuality) {
    const potato = isPotatoQuality(quality);
    const low = isLowQuality(quality);
    const qualityMult = potato ? 0.78 : quality === "eco" ? 0.9 : quality === "balanced" ? 1.05 : 1.2;
    for (let i = 0; i < chunks.length; i += 1) {
      const ch = chunks[i]!;
      if (ch.minQuality === "balanced" && low) {
        ch.group.visible = false;
        continue;
      }
      const dx = camX - ch.cx;
      const dz = camZ - ch.cz;
      ch.group.visible = dx * dx + dz * dz <= ch.radiusSq * qualityMult * qualityMult;
    }
  }

  return { outerRoadMat, applySky, updateDistanceLod };
}
