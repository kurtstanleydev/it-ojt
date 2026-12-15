import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { JEEPNEY_TERMINAL_POS, MOTO_BAY_STALLS } from "@/lib/world/layout";
import {
  createMiniSignTexture,
  type DistrictMaterials,
} from "@/lib/world/outdoors/district-shared";
import type { RoamingJeepRig } from "@/lib/world/outdoors/vehicle-traffic";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import {
  createConcretePaverPadTexture,
  createSoftRadialTexture,
  makeCanvasTexture,
} from "@/lib/world/three-textures";
import { type HitProxyKit, makeFrontSignBox } from "@/lib/world/three-utils";

export interface JeepneyDistrictHandles {
  interactables: THREE.Object3D[];
  jeepRig: RoamingJeepRig;
  applySky: (sky: SkyPalette) => void;
}

function createBayanPlacardTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    96,
    (ctx) => {
      ctx.fillStyle = "#FACC15";
      ctx.fillRect(0, 0, 256, 96);
      ctx.strokeStyle = "#DC2626";
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 246, 86);
      ctx.fillStyle = "#DC2626";
      ctx.font = "900 54px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("BAYAN", 128, 52);
    },
    { anisotropy },
  );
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
): JeepneyDistrictHandles {
  const {
    steelMat,
    darkIronMat,
    chromeMat,
    woodMat,
    whiteMat,
    concreteMat,
    tireMat,
    glassMat,
    jeepRedMat,
    jeepBlueMat,
    jeepGoldMat,
  } = mats;

  const tx = JEEPNEY_TERMINAL_POS.x;

  // 1. Spacious Textured Concrete Bayan Terminal & 5-Bike Moto Bay Pad (940..1320, 1320..2200)
  const termPadMat = new three.MeshStandardMaterial({
    map: createConcretePaverPadTexture(three, anisotropy),
    roughness: 0.88,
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

  // 2. Covered OJT Waiting Shed at (1130, 1440)
  const shed = new three.Group();
  shed.position.set(to3dX(tx), 0, to3dZ(1440));
  const shedRoofMat = new three.MeshStandardMaterial({
    color: "#1D4ED8",
    roughness: 0.45,
    metalness: 0.25,
  });
  for (const [px, pz] of [
    [-1.32, -0.44],
    [1.32, -0.44],
    [-1.32, 0.44],
    [1.32, 0.44],
  ] as const) {
    const post = new three.Mesh(new three.CylinderGeometry(0.055, 0.065, 2.08, 7), steelMat);
    post.position.set(px, 1.04, pz);
    post.castShadow = true;
    shed.add(post);
  }
  const shedRoof = new three.Mesh(new three.BoxGeometry(3.12, 0.12, 1.4), shedRoofMat);
  shedRoof.position.set(0, 2.12, 0);
  shedRoof.rotation.x = 0.08;
  shedRoof.castShadow = true;
  shed.add(shedRoof);
  const shedBack = new three.Mesh(new three.BoxGeometry(2.74, 1.25, 0.06), glassMat);
  shedBack.position.set(0, 1.18, -0.44);
  shed.add(shedBack);
  const shedBench = new three.Mesh(new three.BoxGeometry(2.36, 0.1, 0.44), woodMat);
  shedBench.position.set(0, 0.46, -0.14);
  shedBench.castShadow = true;
  shed.add(shedBench);
  for (const bx of [-0.95, 0.95]) {
    const bLeg = new three.Mesh(new three.BoxGeometry(0.08, 0.44, 0.36), darkIronMat);
    bLeg.position.set(bx, 0.22, -0.14);
    shed.add(bLeg);
  }
  const shedSignTex = createMiniSignTexture(
    three,
    "BAYAN TERMINAL",
    "JEEPNEY STOP · PRESS E TO RIDE",
    "#1E3A8A",
    "#FACC15",
    anisotropy,
  );
  const shedSign = makeFrontSignBox(three, 2.55, 0.48, 0.08, shedSignTex, darkIronMat, 0.32);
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

  // 3. Bayan Dispatch Island Board at (1130, 1660)
  const bayIsland = new three.Group();
  bayIsland.position.set(to3dX(tx), 0, to3dZ(1660));
  const islandCurb = new three.Mesh(new three.BoxGeometry(2.95, 0.16, 1.15), jeepGoldMat);
  islandCurb.position.y = 0.08;
  islandCurb.receiveShadow = true;
  bayIsland.add(islandCurb);
  const islandTop = new three.Mesh(new three.BoxGeometry(2.75, 0.04, 0.96), concreteMat);
  islandTop.position.y = 0.18;
  bayIsland.add(islandTop);
  for (const bx of [-1.18, 1.18]) {
    const post = new three.Mesh(new three.CylinderGeometry(0.06, 0.07, 1.65, 8), darkIronMat);
    post.position.set(bx, 0.98, 0);
    post.castShadow = true;
    bayIsland.add(post);
  }
  const dispatchTex = createMiniSignTexture(
    three,
    "BAYAN RING LOOP",
    "BOARD LIVE JEEP OR RIDE BIKES",
    "#B91C1C",
    "#FACC15",
    anisotropy,
  );
  const dispatchBoard = makeFrontSignBox(three, 2.35, 0.56, 0.1, dispatchTex, darkIronMat, 0.3);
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

  // 5. Upgraded Open-Bench Roaming Philippine "BAYAN" Sarao Jeepney!
  // Internal model faces -X; bodyPivot rotates +PI/2 around Y so forward aligns with +Z!
  const jeep = new three.Group();
  const bodyPivot = new three.Group();
  bodyPivot.rotation.y = Math.PI / 2;
  jeep.add(bodyPivot);

  // Grounded soft contact shadow under the BAYAN Sarao Jeepney
  const jeepShadow = new three.Mesh(
    new three.PlaneGeometry(2.35, 5.15),
    new three.MeshBasicMaterial({
      map: createSoftRadialTexture(three, "rgba(10, 14, 22, 0.6)", "rgba(10, 14, 22, 0)"),
      transparent: true,
      depthWrite: false,
    }),
  );
  jeepShadow.rotation.x = -Math.PI / 2;
  jeepShadow.position.y = 0.039;
  jeep.add(jeepShadow);

  const jeepHeadlightMat = new three.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FDE047",
    emissiveIntensity: 0.4,
    roughness: 0.18,
  });
  const jeepTaillightMat = new three.MeshStandardMaterial({
    color: "#EF4444",
    emissive: "#DC2626",
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const vinylBenchMat = new three.MeshLambertMaterial({ color: "#7F1D1D" });
  const floorMat = new three.MeshLambertMaterial({ color: "#334155" });

  // Open passenger bay floor + rear boarding steel step plate
  const jFloor = new three.Mesh(new three.BoxGeometry(2.85, 0.14, 1.56), floorMat);
  jFloor.position.set(0.5, 0.42, 0);
  jFloor.castShadow = true;
  bodyPivot.add(jFloor);
  const jRearStep = new three.Mesh(new three.BoxGeometry(0.32, 0.07, 1.06), chromeMat);
  jRearStep.position.set(2.04, 0.34, 0);
  bodyPivot.add(jRearStep);

  // Sculpted Left & Right Lower Side Panels (open in the middle so interior benches & seated player are clearly visible!)
  for (const sz of [-0.74, 0.74]) {
    const sideWall = new three.Mesh(new three.BoxGeometry(2.86, 0.68, 0.1), jeepBlueMat);
    sideWall.position.set(0.5, 0.8, sz);
    sideWall.castShadow = true;
    bodyPivot.add(sideWall);

    const sideGoldStripe = new three.Mesh(new three.BoxGeometry(2.88, 0.14, 0.12), jeepGoldMat);
    sideGoldStripe.position.set(0.5, 0.82, sz);
    bodyPivot.add(sideGoldStripe);

    // Padded Interior Side Passenger Benches (facing inward!)
    const bench = new three.Mesh(new three.BoxGeometry(2.35, 0.14, 0.36), vinylBenchMat);
    bench.position.set(0.68, 0.66, sz * 0.66);
    bodyPivot.add(bench);
    const backRest = new three.Mesh(new three.BoxGeometry(2.35, 0.28, 0.08), vinylBenchMat);
    backRest.position.set(0.68, 0.86, sz * 0.88);
    bodyPivot.add(backRest);
  }

  // Front Cab Partition + Long Classic Sarao Stainless/Red Hood
  const cabBulkhead = new three.Mesh(new three.BoxGeometry(0.14, 0.74, 1.54), jeepBlueMat);
  cabBulkhead.position.set(-0.92, 0.82, 0);
  bodyPivot.add(cabBulkhead);

  const jHood = new three.Mesh(new three.BoxGeometry(1.18, 0.72, 1.38), jeepRedMat);
  jHood.position.set(-1.54, 0.76, 0);
  jHood.castShadow = true;
  bodyPivot.add(jHood);
  const jHoodStripe = new three.Mesh(new three.BoxGeometry(1.2, 0.14, 1.42), jeepGoldMat);
  jHoodStripe.position.set(-1.54, 0.82, 0);
  bodyPivot.add(jHoodStripe);

  // Stainless Roof + Overhead Chrome Grab Rails ("Kapitan") + Roof Luggage Rack
  const jRoof = new three.Mesh(new three.BoxGeometry(3.04, 0.12, 1.62), chromeMat);
  jRoof.position.set(0.46, 1.94, 0);
  jRoof.castShadow = true;
  bodyPivot.add(jRoof);
  const jRack = new three.Mesh(new three.BoxGeometry(2.45, 0.1, 1.28), chromeMat);
  jRack.position.set(0.52, 2.04, 0);
  bodyPivot.add(jRack);
  for (const rz of [-0.32, 0.32]) {
    const grabBar = new three.Mesh(new three.CylinderGeometry(0.02, 0.02, 2.3, 6), chromeMat);
    grabBar.rotation.z = Math.PI / 2;
    grabBar.position.set(0.65, 1.82, rz);
    bodyPivot.add(grabBar);
  }
  // Warm interior passenger ceiling light strip (glows warmly inside the cabin!)
  const cabinLightStrip = new three.Mesh(
    new three.BoxGeometry(2.05, 0.04, 0.14),
    jeepHeadlightMat,
  );
  cabinLightStrip.position.set(0.65, 1.86, 0);
  bodyPivot.add(cabinLightStrip);

  // Open-Window Stainless Roof Pillars (leaving crisp panoramic side windows)
  for (const [px, pz] of [
    [-0.94, -0.72],
    [-0.94, 0.72],
    [-0.12, -0.72],
    [-0.12, 0.72],
    [0.86, -0.72],
    [0.86, 0.72],
    [1.86, -0.72],
    [1.86, 0.72],
  ] as const) {
    const p = new three.Mesh(new three.CylinderGeometry(0.036, 0.036, 0.78, 6), chromeMat);
    p.position.set(px, 1.52, pz);
    bodyPivot.add(p);
  }

  // Slanted Windshield + Steering Wheel + Driver Silhouette
  const jWindshield = new three.Mesh(new three.BoxGeometry(0.06, 0.62, 1.38), glassMat);
  jWindshield.position.set(-0.92, 1.54, 0);
  jWindshield.rotation.z = 0.12;
  bodyPivot.add(jWindshield);

  const steeringWheel = new three.Mesh(new three.TorusGeometry(0.16, 0.022, 6, 12), darkIronMat);
  steeringWheel.rotation.y = Math.PI / 2;
  steeringWheel.rotation.x = 0.45;
  steeringWheel.position.set(-0.74, 1.18, -0.34);
  bodyPivot.add(steeringWheel);

  const driverHead = new three.Mesh(
    new three.SphereGeometry(0.16, 9, 8),
    new three.MeshLambertMaterial({ color: "#E6B89C" }),
  );
  driverHead.position.set(-0.48, 1.54, -0.34);
  bodyPivot.add(driverHead);
  const driverTorso = new three.Mesh(
    new three.BoxGeometry(0.28, 0.42, 0.36),
    new three.MeshLambertMaterial({ color: "#F8FAFC" }),
  );
  driverTorso.position.set(-0.48, 1.24, -0.34);
  bodyPivot.add(driverTorso);

  // Iconic "BAYAN" Front Windshield Destination Signboard + Illuminated Roof Lightbox
  const bayanPlacardTex = createBayanPlacardTexture(three, anisotropy);
  const frontPlacard = makeFrontSignBox(three, 0.94, 0.32, 0.06, bayanPlacardTex, chromeMat, 0.44);
  frontPlacard.rotation.y = -Math.PI / 2;
  frontPlacard.position.set(-0.98, 1.36, 0.18);
  bodyPivot.add(frontPlacard);

  const roofPlacard = makeFrontSignBox(three, 1.24, 0.32, 0.12, bayanPlacardTex, jeepRedMat, 0.52);
  roofPlacard.rotation.y = -Math.PI / 2;
  roofPlacard.position.set(-1.04, 2.1, 0);
  bodyPivot.add(roofPlacard);

  // Dual Flank Side Route Boards reading "BAYAN"
  const jRouteTex = createMiniSignTexture(
    three,
    "BAYAN",
    "STUDIO · JABILI · 7-EVELYN · STARSBAK",
    "#1E293B",
    "#FACC15",
    anisotropy,
  );
  const jRouteRight = makeFrontSignBox(three, 2.2, 0.32, 0.05, jRouteTex, chromeMat, 0.28);
  jRouteRight.position.set(0.5, 1.12, 0.78);
  bodyPivot.add(jRouteRight);
  const jRouteLeft = makeFrontSignBox(three, 2.2, 0.32, 0.05, jRouteTex, chromeMat, 0.28);
  jRouteLeft.rotation.y = Math.PI;
  jRouteLeft.position.set(0.5, 1.12, -0.78);
  bodyPivot.add(jRouteLeft);

  // Chrome Bullbar Bumper, Slatted Sarao Grille, Twin Hood Horses, Quad Headlights & Brake Lights!
  const jGrille = new three.Mesh(new three.BoxGeometry(0.08, 0.48, 1.08), chromeMat);
  jGrille.position.set(-2.13, 0.72, 0);
  bodyPivot.add(jGrille);
  const jBumper = new three.Mesh(new three.BoxGeometry(0.22, 0.18, 1.56), chromeMat);
  jBumper.position.set(-2.18, 0.4, 0);
  bodyPivot.add(jBumper);
  for (const hz of [-0.18, 0.18]) {
    const pedestal = new three.Mesh(new three.BoxGeometry(0.24, 0.06, 0.08), jeepGoldMat);
    pedestal.position.set(-1.78, 1.13, hz);
    bodyPivot.add(pedestal);
    const horse = new three.Mesh(new three.BoxGeometry(0.2, 0.22, 0.055), chromeMat);
    horse.position.set(-1.78, 1.24, hz);
    bodyPivot.add(horse);
  }
  // Stainless front bumper fog lamps + mudguard arches
  for (const fz of [-0.62, 0.62]) {
    const fog = new three.Mesh(new three.CylinderGeometry(0.06, 0.06, 0.07, 8), jeepGoldMat);
    fog.rotation.z = Math.PI / 2;
    fog.position.set(-2.26, 0.44, fz);
    bodyPivot.add(fog);
  }
  for (const hz of [-0.5, -0.34, 0.34, 0.5]) {
    const hl = new three.Mesh(new three.CylinderGeometry(0.082, 0.082, 0.08, 10), jeepHeadlightMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(-2.14, 0.74, hz);
    bodyPivot.add(hl);
  }
  for (const hz of [-0.56, 0.56]) {
    const tl = new three.Mesh(new three.BoxGeometry(0.07, 0.16, 0.24), jeepTaillightMat);
    tl.position.set(1.94, 0.72, hz);
    bodyPivot.add(tl);
  }

  // 4 Spinning Heavy-Duty Rubber Tires + Deep Chrome Hubcaps
  const wheelGeo = new three.CylinderGeometry(0.34, 0.34, 0.24, 16);
  const hubGeo = new three.CylinderGeometry(0.18, 0.18, 0.26, 10);
  const wheels: THREE.Group[] = [];
  for (const [wx, wz] of [
    [-1.44, -0.76],
    [-1.44, 0.76],
    [1.18, -0.76],
    [1.18, 0.76],
  ] as const) {
    const wPivot = new three.Group();
    wPivot.position.set(wx, 0.34, wz);
    const w = new three.Mesh(wheelGeo, tireMat);
    w.rotation.x = Math.PI / 2;
    wPivot.add(w);
    const hub = new three.Mesh(hubGeo, chromeMat);
    hub.rotation.x = Math.PI / 2;
    wPivot.add(hub);
    bodyPivot.add(wPivot);
    wheels.push(wPivot);
  }
  parent.add(jeep);
  optimizeStaticSubtree(three, bodyPivot, {
    liveRoots: new Set<THREE.Object3D>(wheels),
    liveMaterials: new Set<THREE.Material>([jeepHeadlightMat, jeepTaillightMat]),
    keepRootDynamic: true,
    disposeReplaced: false,
  });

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
    jeepRig: {
      group: jeep,
      bodyPivot,
      wheels,
      headlightMat: jeepHeadlightMat,
      taillightMat: jeepTaillightMat,
    },
    applySky(sky: SkyPalette) {
      shedLightMat.emissiveIntensity = sky.isNight ? 2.1 : sky.phase === "uwian" ? 1.15 : 0.22;
      shedGlowMat.opacity = sky.isNight ? 0.58 : sky.phase === "uwian" ? 0.28 : 0;
      shedGlowPool.visible = shedGlowMat.opacity > 0.01;
    },
  };
}
