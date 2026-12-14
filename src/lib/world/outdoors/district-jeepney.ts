import type * as THREE from "three";
import { JEEPNEY_TERMINAL_POS } from "@/lib/world/layout";
import {
  createMiniSignTexture,
  type DistrictMaterials,
} from "@/lib/world/outdoors/district-shared";
import type { RoamingJeepRig } from "@/lib/world/outdoors/vehicle-traffic";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { makeCanvasTexture } from "@/lib/world/three-textures";
import { type HitProxyKit, makeFrontSignBox } from "@/lib/world/three-utils";

export interface JeepneyDistrictHandles {
  interactables: THREE.Object3D[];
  jeepRig: RoamingJeepRig;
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
      // Iconic Philippine Jeepney yellow/red windshield route placard reading "BAYAN"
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
 * Builds the West Block commuter hub & the roaming handcrafted Philippine Sarao Jeepney:
 * - Concrete terminal pad, covered OJT waiting shed & Bayan Loading Bay Dispatch Island
 * - Articulated "BAYAN" Sarao Jeepney oriented with `+Z` forward for smooth boulevard roaming
 * - Motorcycle/bike rack hoops & raycast hit proxy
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
    concreteMat,
    tireMat,
    glassMat,
    jeepRedMat,
    jeepBlueMat,
    jeepGoldMat,
  } = mats;

  // 1. Concrete Terminal Pad (650..1040, 840..1360)
  const termPad = new three.Mesh(new three.BoxGeometry(6.75, 0.03, 8.75), concreteMat);
  termPad.position.set(to3dX(JEEPNEY_TERMINAL_POS.x), 0.015, to3dZ(JEEPNEY_TERMINAL_POS.y));
  termPad.receiveShadow = true;
  termPad.userData.isFloor = true;
  parent.add(termPad);

  // 2. Covered Waiting Shed (785..905, 940..986)
  const shed = new three.Group();
  shed.position.set(to3dX(845), 0, to3dZ(963));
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
    "JEEPNEY STOP · FARE ₱13",
    "#1E3A8A",
    "#FACC15",
    anisotropy,
  );
  const shedSign = makeFrontSignBox(three, 2.35, 0.46, 0.08, shedSignTex, darkIronMat, 0.32);
  shedSign.position.set(0, 2.38, 0.56);
  shed.add(shedSign);
  parent.add(shed);

  // 3. Bayan Loading Bay Dispatch Island at (845, 1110) — aligns 1:1 with terminal bay hitbox!
  const bayIsland = new three.Group();
  bayIsland.position.set(to3dX(845), 0, to3dZ(1110));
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
    "BAYAN ROUTE",
    "NEXT JEEP ROAMING LOOP",
    "#B91C1C",
    "#FACC15",
    anisotropy,
  );
  const dispatchBoard = makeFrontSignBox(three, 2.25, 0.56, 0.1, dispatchTex, darkIronMat, 0.3);
  dispatchBoard.position.set(0, 1.54, 0);
  bayIsland.add(dispatchBoard);
  parent.add(bayIsland);

  // 4. Roaming Handcrafted Philippine Sarao Jeepney with prominent "BAYAN" Signboards!
  const jeep = new three.Group();
  const bodyPivot = new three.Group();
  // Rotate internal -X model by +PI/2 so forward aligns with +Z for road steering
  bodyPivot.rotation.y = Math.PI / 2;
  jeep.add(bodyPivot);

  const jeepHeadlightMat = new three.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FDE047",
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const jeepTaillightMat = new three.MeshStandardMaterial({
    color: "#EF4444",
    emissive: "#DC2626",
    emissiveIntensity: 0.4,
    roughness: 0.22,
  });

  const jCabin = new three.Mesh(new three.BoxGeometry(2.15, 0.78, 1.32), jeepBlueMat);
  jCabin.position.set(0.32, 0.72, 0);
  jCabin.castShadow = true;
  bodyPivot.add(jCabin);
  const jHood = new three.Mesh(new three.BoxGeometry(0.95, 0.62, 1.18), jeepRedMat);
  jHood.position.set(-1.12, 0.64, 0);
  jHood.castShadow = true;
  bodyPivot.add(jHood);
  const jStripe = new three.Mesh(new three.BoxGeometry(2.96, 0.14, 1.35), jeepGoldMat);
  jStripe.position.set(-0.08, 0.72, 0);
  bodyPivot.add(jStripe);
  const jRoof = new three.Mesh(new three.BoxGeometry(2.32, 0.1, 1.38), chromeMat);
  jRoof.position.set(0.24, 1.66, 0);
  jRoof.castShadow = true;
  bodyPivot.add(jRoof);
  // Roof stainless handrail + overhead Bayan top banner
  const jRack = new three.Mesh(new three.BoxGeometry(1.9, 0.1, 1.12), chromeMat);
  jRack.position.set(0.32, 1.76, 0);
  bodyPivot.add(jRack);

  for (const [px, pz] of [
    [-0.78, -0.6],
    [-0.78, 0.6],
    [0.25, -0.6],
    [0.25, 0.6],
    [1.32, -0.6],
    [1.32, 0.6],
  ] as const) {
    const p = new three.Mesh(new three.CylinderGeometry(0.032, 0.032, 0.56, 6), chromeMat);
    p.position.set(px, 1.38, pz);
    bodyPivot.add(p);
  }
  const jWindshield = new three.Mesh(new three.BoxGeometry(0.06, 0.48, 1.14), glassMat);
  jWindshield.position.set(-0.74, 1.34, 0);
  jWindshield.rotation.z = 0.12;
  bodyPivot.add(jWindshield);

  // Driver silhouette behind windshield
  const driverHead = new three.Mesh(
    new three.SphereGeometry(0.14, 8, 7),
    new three.MeshLambertMaterial({ color: "#E6B89C" }),
  );
  driverHead.position.set(-0.36, 1.38, -0.26);
  bodyPivot.add(driverHead);
  const driverTorso = new three.Mesh(
    new three.BoxGeometry(0.24, 0.34, 0.32),
    new three.MeshLambertMaterial({ color: "#F8FAFC" }),
  );
  driverTorso.position.set(-0.36, 1.12, -0.26);
  bodyPivot.add(driverTorso);

  // Iconic "BAYAN" Front Windshield Destination Signboard (facing -X forward!)
  const bayanPlacardTex = createBayanPlacardTexture(three, anisotropy);
  const frontPlacard = makeFrontSignBox(three, 0.86, 0.3, 0.06, bayanPlacardTex, chromeMat, 0.42);
  frontPlacard.rotation.y = -Math.PI / 2;
  frontPlacard.position.set(-0.82, 1.24, 0.12);
  bodyPivot.add(frontPlacard);

  // Overhead Illuminated "BAYAN" Roof Signboard above windshield
  const roofPlacard = makeFrontSignBox(three, 1.06, 0.28, 0.1, bayanPlacardTex, jeepRedMat, 0.48);
  roofPlacard.rotation.y = -Math.PI / 2;
  roofPlacard.position.set(-0.88, 1.82, 0);
  bodyPivot.add(roofPlacard);

  // Side Route Boards on BOTH flanks reading "BAYAN"
  const jRouteTex = createMiniSignTexture(
    three,
    "BAYAN",
    "STUDIO · JABILI · 7-EVELYN",
    "#1E293B",
    "#FACC15",
    anisotropy,
  );
  const jRouteRight = makeFrontSignBox(three, 1.62, 0.3, 0.05, jRouteTex, chromeMat, 0.28);
  jRouteRight.position.set(0.32, 1.06, 0.68);
  bodyPivot.add(jRouteRight);
  const jRouteLeft = makeFrontSignBox(three, 1.62, 0.3, 0.05, jRouteTex, chromeMat, 0.28);
  jRouteLeft.rotation.y = Math.PI;
  jRouteLeft.position.set(0.32, 1.06, -0.68);
  bodyPivot.add(jRouteLeft);

  // Chrome grille, bumper, twin hood horses, headlights & rear brake taillights
  const jGrille = new three.Mesh(new three.BoxGeometry(0.08, 0.42, 0.94), chromeMat);
  jGrille.position.set(-1.6, 0.62, 0);
  bodyPivot.add(jGrille);
  const jBumper = new three.Mesh(new three.BoxGeometry(0.18, 0.16, 1.34), chromeMat);
  jBumper.position.set(-1.64, 0.34, 0);
  bodyPivot.add(jBumper);
  for (const hz of [-0.14, 0.14]) {
    const horse = new three.Mesh(new three.BoxGeometry(0.16, 0.18, 0.045), chromeMat);
    horse.position.set(-1.32, 1.04, hz);
    bodyPivot.add(horse);
  }
  for (const hz of [-0.42, 0.42]) {
    const hl = new three.Mesh(new three.CylinderGeometry(0.09, 0.09, 0.08, 10), jeepHeadlightMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(-1.61, 0.66, hz);
    bodyPivot.add(hl);
    const tl = new three.Mesh(new three.BoxGeometry(0.06, 0.12, 0.2), jeepTaillightMat);
    tl.position.set(1.41, 0.66, hz);
    bodyPivot.add(tl);
  }

  // 4 Spinning Rubber Tires + Chrome Hubcaps (wrapped in clean spin pivots)
  const wheelGeo = new three.CylinderGeometry(0.28, 0.28, 0.2, 14);
  const hubGeo = new three.CylinderGeometry(0.14, 0.14, 0.22, 10);
  const wheels: THREE.Group[] = [];
  for (const [wx, wz] of [
    [-1.08, -0.64],
    [-1.08, 0.64],
    [0.92, -0.64],
    [0.92, 0.64],
  ] as const) {
    const wPivot = new three.Group();
    wPivot.position.set(wx, 0.28, wz);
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

  // 5. Motorcycle & Bike Rack Hoops (790..900, 1214..1240) — randomized bikes park here via vehicle-traffic!
  const rackX = to3dX(845);
  const rackZ = to3dZ(1227);
  for (const rx of [-0.92, -0.32, 0.28, 0.88]) {
    const hoop = new three.Mesh(new three.TorusGeometry(0.26, 0.025, 6, 12, Math.PI), chromeMat);
    hoop.position.set(rackX + rx, 0.26, rackZ);
    balancedGroup.add(hoop);
  }

  const jeepProxy = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "jeepney-stop",
    4.2,
    2.2,
    5.6,
    to3dX(JEEPNEY_TERMINAL_POS.x),
    1.1,
    to3dZ(1055),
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
  };
}
