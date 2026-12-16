import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { JEEPNEY_TERMINAL_POS, MOTO_BAY_STALLS } from "@/lib/world/layout";
import { softBox } from "@/lib/world/model-geometry";
import {
  createMiniSignTexture,
  type DistrictMaterials,
} from "@/lib/world/outdoors/district-shared";
import {
  buildPhilippineJeepneyRig,
  type VehicleSharedTextureCache,
} from "@/lib/world/outdoors/jeepney-builder";
import { createShowcaseMotorcycleSpec } from "@/lib/world/outdoors/motorcycle-specs";
import { buildTricycleMesh } from "@/lib/world/outdoors/street-tricycles";
import type { RoamingJeepRig } from "@/lib/world/outdoors/vehicle-traffic";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import {
  createConcretePadBumpTexture,
  createConcretePaverPadTexture,
  createSoftRadialTexture,
} from "@/lib/world/three-textures";
import { type HitProxyKit, makeBatchableSignBox } from "@/lib/world/three-utils";

export interface JeepneyDistrictHandles {
  interactables: THREE.Object3D[];
  jeepRig: RoamingJeepRig;
  applySky: (sky: SkyPalette) => void;
}

/**
 * Builds the expanded West-Center Bayan Transit Hub + 5-Bike Moto Showcase Bay
 * and the upgraded open-interior Philippine "BAYAN" Sarao Jeepney with visible
 * twin interior passenger benches where the player sits while riding!
 */
export function buildJeepneyDistrict(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  proxyKit: HitProxyKit,
  mats: DistrictMaterials,
  anisotropy: number,
  texCache?: VehicleSharedTextureCache,
): JeepneyDistrictHandles {
  const {
    steelMat,
    darkIronMat,
    woodMat,
    whiteMat,
    concreteMat,
    glassMat,
    jeepGoldMat,
  } = mats;

  const tx = JEEPNEY_TERMINAL_POS.x;

  // 1. Spacious Textured Concrete Bayan Terminal & 5-Bike Moto Bay Pad (940..1320, 1320..2200)
  const termPadMat = new three.MeshStandardMaterial({
    map: createConcretePaverPadTexture(three, anisotropy),
    bumpMap: createConcretePadBumpTexture(three, 3, 5, anisotropy),
    bumpScale: 0.018,
    roughness: 0.86,
    metalness: 0.04,
  });
  const termPad = new three.Mesh(new three.BoxGeometry(9.5, 0.036, 22.0), termPadMat);
  termPad.position.set(to3dX(tx), 0.018, to3dZ(1760));
  termPad.receiveShadow = true;
  termPad.userData.isFloor = true;
  parent.add(termPad);
  const padCurb = new three.Mesh(new three.BoxGeometry(9.76, 0.026, 22.26), darkIronMat);
  padCurb.position.set(to3dX(tx), 0.013, to3dZ(1760));
  padCurb.receiveShadow = true;
  parent.add(padCurb);

  // 2. Covered OJT Waiting Shed at (1130, 1440) w/ bolted steel trusses, slatted backrest & ribbed canopy
  const shed = new three.Group();
  shed.position.set(to3dX(tx), 0, to3dZ(1440));
  const shedRoofMat = new three.MeshStandardMaterial({
    color: "#1D4ED8",
    roughness: 0.4,
    metalness: 0.25,
  });
  for (const [px, pz] of [
    [-1.32, -0.44],
    [1.32, -0.44],
    [-1.32, 0.44],
    [1.32, 0.44],
  ] as const) {
    const post = new three.Mesh(new three.CylinderGeometry(0.055, 0.065, 2.08, 8), steelMat);
    post.position.set(px, 1.04, pz);
    post.castShadow = true;
    const flange = new three.Mesh(new three.BoxGeometry(0.22, 0.05, 0.22), darkIronMat);
    flange.position.set(px, 0.04, pz);
    shed.add(post, flange);
  }
  // Diagonal steel knee-braces + roof purlins framing the canopy truss
  for (const px of [-1.32, 1.32] as const) {
    const sideBeam = new three.Mesh(new three.BoxGeometry(0.07, 0.09, 1.02), darkIronMat);
    sideBeam.position.set(px, 2.04, 0);
    const knee = new three.Mesh(new three.BoxGeometry(0.05, 0.44, 0.05), darkIronMat);
    knee.position.set(px * 0.88, 1.88, -0.44);
    knee.rotation.z = px > 0 ? 0.72 : -0.72;
    shed.add(sideBeam, knee);
  }
  const shedRoof = new three.Mesh(softBox(three, 3.16, 0.12, 1.46, 0.02), shedRoofMat);
  shedRoof.position.set(0, 2.13, 0);
  shedRoof.rotation.x = 0.08;
  shedRoof.castShadow = true;
  const shedFasciaTrim = new three.Mesh(new three.BoxGeometry(3.2, 0.055, 0.06), jeepGoldMat);
  shedFasciaTrim.position.set(0, 2.08, 0.72);
  shed.add(shedRoof, shedFasciaTrim);
  for (let rx = -1.25; rx <= 1.26; rx += 0.5) {
    const rib = new three.Mesh(new three.BoxGeometry(0.055, 0.04, 1.42), steelMat);
    rib.position.set(rx, 2.2, 0);
    rib.rotation.x = 0.08;
    shed.add(rib);
  }
  const shedBack = new three.Mesh(new three.BoxGeometry(2.74, 1.25, 0.06), glassMat);
  shedBack.position.set(0, 1.18, -0.44);
  const shedBackRailTop = new three.Mesh(new three.BoxGeometry(2.74, 0.06, 0.08), darkIronMat);
  shedBackRailTop.position.set(0, 1.82, -0.44);
  const shedBackRailBot = new three.Mesh(new three.BoxGeometry(2.74, 0.06, 0.08), darkIronMat);
  shedBackRailBot.position.set(0, 0.54, -0.44);
  shed.add(shedBack, shedBackRailTop, shedBackRailBot);
  // Slatted timber waiting bench w/ backrest & center steel armrest dividers
  for (const sz of [-0.26, -0.14, -0.02] as const) {
    const slat = new three.Mesh(softBox(three, 2.38, 0.048, 0.105, 0.014), woodMat);
    slat.position.set(0, 0.46, sz);
    slat.castShadow = sz === -0.14;
    shed.add(slat);
  }
  for (const by of [0.64, 0.78] as const) {
    const backSlat = new three.Mesh(softBox(three, 2.38, 0.1, 0.04, 0.012), woodMat);
    backSlat.position.set(0, by, -0.34);
    backSlat.rotation.x = -0.12;
    shed.add(backSlat);
  }
  for (const bx of [-0.95, 0, 0.95] as const) {
    const bLeg = new three.Mesh(new three.BoxGeometry(0.075, 0.44, 0.36), darkIronMat);
    bLeg.position.set(bx, 0.22, -0.14);
    const arm = new three.Mesh(new three.BoxGeometry(0.055, 0.2, 0.32), darkIronMat);
    arm.position.set(bx, 0.57, -0.16);
    shed.add(bLeg, arm);
  }
  const shedSignTex = createMiniSignTexture(
    three,
    "BAYAN TERMINAL",
    "JEEPNEY STOP · PRESS E TO RIDE",
    "#1E3A8A",
    "#FACC15",
    anisotropy,
  );
  const shedSign = makeBatchableSignBox(three, 2.55, 0.48, 0.08, shedSignTex, darkIronMat, 0.32);
  shedSign.position.set(0, 2.38, 0.56);
  shed.add(shedSign);
  const shedLightMat = new three.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FDE68A",
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const shedStrip = new three.Mesh(new three.BoxGeometry(2.2, 0.05, 0.14), shedLightMat);
  shedStrip.position.set(0, 2.02, 0);
  shed.add(shedStrip);
  const shedGlowMat = new three.MeshBasicMaterial({
    map: createSoftRadialTexture(three, "rgba(255, 224, 150, 0.52)", "rgba(255, 224, 150, 0)"),
    transparent: true,
    opacity: 0,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const shedGlowPool = new three.Mesh(new three.PlaneGeometry(4.4, 3.2), shedGlowMat);
  shedGlowPool.rotation.x = -Math.PI / 2;
  shedGlowPool.position.set(0, 0.044, 0.15);
  shed.add(shedGlowPool);
  parent.add(shed);
  optimizeStaticSubtree(three, shed, {
    liveMaterials: new Set<THREE.Material>([shedLightMat, shedGlowMat]),
    disposeReplaced: false,
  });

  // 3. Bayan Dispatch Island Board at (1130, 1660) w/ beveled concrete curb, safety bollards & steel frame
  const bayIsland = new three.Group();
  bayIsland.position.set(to3dX(tx), 0, to3dZ(1660));
  const islandCurb = new three.Mesh(softBox(three, 2.95, 0.16, 1.15, 0.03), jeepGoldMat);
  islandCurb.position.y = 0.08;
  islandCurb.receiveShadow = true;
  const islandTop = new three.Mesh(softBox(three, 2.75, 0.05, 0.96, 0.015), concreteMat);
  islandTop.position.y = 0.18;
  bayIsland.add(islandCurb, islandTop);
  for (const bx of [-1.18, 1.18] as const) {
    const post = new three.Mesh(new three.CylinderGeometry(0.06, 0.072, 1.68, 8), darkIronMat);
    post.position.set(bx, 0.98, 0);
    post.castShadow = true;
    const collar = new three.Mesh(new three.CylinderGeometry(0.1, 0.11, 0.1, 8), steelMat);
    collar.position.set(bx, 0.24, 0);
    const cap = new three.Mesh(new three.SphereGeometry(0.075, 7, 6), jeepGoldMat);
    cap.position.set(bx, 1.84, 0);
    const bollard = new three.Mesh(new three.CylinderGeometry(0.055, 0.06, 0.52, 7), jeepGoldMat);
    bollard.position.set(bx * 1.14, 0.42, 0.38);
    const bolStripe = new three.Mesh(new three.CylinderGeometry(0.058, 0.058, 0.09, 7), darkIronMat);
    bolStripe.position.set(bx * 1.14, 0.56, 0.38);
    bayIsland.add(post, collar, cap, bollard, bolStripe);
  }
  const crossTop = new three.Mesh(new three.BoxGeometry(2.48, 0.06, 0.06), darkIronMat);
  crossTop.position.set(0, 1.84, 0);
  const crossBot = new three.Mesh(new three.BoxGeometry(2.44, 0.05, 0.05), darkIronMat);
  crossBot.position.set(0, 1.24, 0);
  bayIsland.add(crossTop, crossBot);
  const dispatchTex = createMiniSignTexture(
    three,
    "BAYAN RING LOOP",
    "BOARD LIVE JEEP OR RIDE BIKES",
    "#B91C1C",
    "#FACC15",
    anisotropy,
  );
  const dispatchBoard = makeBatchableSignBox(three, 2.35, 0.56, 0.1, dispatchTex, darkIronMat, 0.3);
  dispatchBoard.position.set(0, 1.54, 0);
  bayIsland.add(dispatchBoard);
  parent.add(bayIsland);
  optimizeStaticSubtree(three, bayIsland, { disposeReplaced: false });

  // 4. Painted 5-Bike Showcase Moto Bay Stalls (1 InstancedMesh across all tiers!)
  const motoBayStalls = MOTO_BAY_STALLS.slice(0, 5);
  const stallLineInst = new three.InstancedMesh(
    new three.BoxGeometry(0.06, 0.012, 2.35),
    whiteMat,
    motoBayStalls.length + 1,
  );
  const lineDummy = new three.Object3D();
  motoBayStalls.forEach((stall, idx) => {
    lineDummy.position.set(to3dX(stall.wx - 37), 0.04, to3dZ(stall.wy));
    lineDummy.updateMatrix();
    stallLineInst.setMatrixAt(idx, lineDummy.matrix);
  });
  lineDummy.position.set(to3dX(1315), 0.04, to3dZ(2000));
  lineDummy.updateMatrix();
  stallLineInst.setMatrixAt(motoBayStalls.length, lineDummy.matrix);
  stallLineInst.instanceMatrix.needsUpdate = true;
  stallLineInst.frustumCulled = false;
  parent.add(stallLineInst);

  const bayHeaderLine = new three.Mesh(new three.BoxGeometry(9.1, 0.012, 0.14), jeepGoldMat);
  bayHeaderLine.position.set(to3dX(tx), 0.04, to3dZ(1940));
  parent.add(bayHeaderLine);

  // 4b. OJT-TODA Tricycle Terminal Bay (south end of Bayan Terminal pad, y = 2138)
  const todaDivider = new three.Mesh(new three.BoxGeometry(9.1, 0.012, 0.12), jeepGoldMat);
  todaDivider.position.set(to3dX(tx), 0.04, to3dZ(2082));
  parent.add(todaDivider);
  const todaSignGroup = new three.Group();
  todaSignGroup.position.set(to3dX(1130), 0, to3dZ(2082));
  const todaPost = new three.Mesh(new three.CylinderGeometry(0.05, 0.06, 1.78, 8), darkIronMat);
  todaPost.position.y = 0.89;
  todaPost.castShadow = true;
  const todaSignTex = createMiniSignTexture(
    three,
    "OJT-TODA",
    "TRICYCLE TERMINAL · P20 SPECIAL",
    "#15803D",
    "#FACC15",
    anisotropy,
  );
  const todaSignBox = makeBatchableSignBox(three, 1.85, 0.5, 0.08, todaSignTex, darkIronMat, 0.28);
  todaSignBox.position.set(0, 2.02, 0);
  todaSignGroup.add(todaPost, todaSignBox);
  parent.add(todaSignGroup);
  optimizeStaticSubtree(three, todaSignGroup, { disposeReplaced: false });

  // Parked reserve blue/yellow TODA Tricycle on East bay stall (facing West; left motor at y=2164, right sidecar north at y=2114..2158!)
  const reserveTrike = buildTricycleMesh(
    three,
    { ...createShowcaseMotorcycleSpec("tricycle", 1), plateCode: "TODA 08" },
    false,
    anisotropy,
    texCache,
  );
  reserveTrike.group.position.set(to3dX(1220), 0, to3dZ(2164));
  reserveTrike.group.rotation.y = -Math.PI / 2;
  reserveTrike.headlightMat.emissiveIntensity = 0.12;
  reserveTrike.taillightMat.emissiveIntensity = 0.14;
  parent.add(reserveTrike.group);

  // 5. Upgraded Open-Bench Multi-Skin Roaming Philippine "BAYAN" Sarao Jeepney!
  const jeepRig = buildPhilippineJeepneyRig(three, mats, "bayan-blue", anisotropy, true, texCache);
  parent.add(jeepRig.group);

  const jeepProxy = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "jeepney-stop",
    4.6,
    2.2,
    5.4,
    to3dX(tx),
    1.1,
    to3dZ(1524),
  );
  parent.add(jeepProxy);

  return {
    interactables: [jeepProxy],
    jeepRig,
    applySky(sky: SkyPalette) {
      shedLightMat.emissiveIntensity = sky.isNight ? 2.1 : sky.phase === "uwian" ? 1.15 : 0.22;
      shedGlowMat.opacity = sky.isNight ? 0.58 : sky.phase === "uwian" ? 0.28 : 0;
      shedGlowPool.visible = shedGlowMat.opacity > 0.01;
    },
  };
}
