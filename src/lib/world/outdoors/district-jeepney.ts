import type * as THREE from "three";
import { JEEPNEY_TERMINAL_POS } from "@/lib/world/layout";
import {
  createMiniSignTexture,
  type DistrictMaterials,
} from "@/lib/world/outdoors/district-shared";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { type HitProxyKit, makeFrontSignBox } from "@/lib/world/three-utils";

export interface JeepneyDistrictHandles {
  interactables: THREE.Object3D[];
  applySky: (sky: SkyPalette) => void;
}

/**
 * Builds the West Block commuter hub:
 * - Concrete terminal pad & covered OJT waiting shed
 * - Handcrafted Philippine Sarao-style Jeepney with headlights & route board
 * - Motorcycle/bike rack, parked delivery scooter & raycast hit proxy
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

  // 2. WEST BLOCK (650..1040, 840..1360): OJT Commuter Waiting Shed, Iconic PH Jeepney & Scooter Rack
  const termPad = new three.Mesh(new three.BoxGeometry(6.75, 0.03, 8.75), concreteMat);
  termPad.position.set(to3dX(JEEPNEY_TERMINAL_POS.x), 0.015, to3dZ(JEEPNEY_TERMINAL_POS.y));
  termPad.receiveShadow = true;
  termPad.userData.isFloor = true;
  parent.add(termPad);

  // Covered Waiting Shed (785..905, 940..986)
  const shed = new three.Group();
  shed.position.set(to3dX(845), 0, to3dZ(963));
  const shedRoofMat = new three.MeshStandardMaterial({ color: "#1D4ED8", roughness: 0.45, metalness: 0.25 });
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
    "OJT TERMINAL",
    "WAITING SHED · SHUTTLE",
    "#1E3A8A",
    "#FACC15",
    anisotropy,
  );
  const shedSign = makeFrontSignBox(three, 2.35, 0.46, 0.08, shedSignTex, darkIronMat, 0.32);
  shedSign.position.set(0, 2.38, 0.56);
  shed.add(shedSign);
  parent.add(shed);

  // Handcrafted Iconic Philippine Sarao-Style Jeepney (780..910, 1080..1140) facing West toward boulevard
  const jeep = new three.Group();
  jeep.position.set(to3dX(845), 0, to3dZ(1110));
  const jeepHeadlightMat = new three.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FDE047",
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });

  // Main stainless/painted body + extended iconic front nose
  const jCabin = new three.Mesh(new three.BoxGeometry(2.15, 0.78, 1.32), jeepBlueMat);
  jCabin.position.set(0.32, 0.72, 0);
  jCabin.castShadow = true;
  jeep.add(jCabin);
  const jHood = new three.Mesh(new three.BoxGeometry(0.95, 0.62, 1.18), jeepRedMat);
  jHood.position.set(-1.12, 0.64, 0);
  jHood.castShadow = true;
  jeep.add(jHood);
  const jStripe = new three.Mesh(new three.BoxGeometry(2.96, 0.14, 1.35), jeepGoldMat);
  jStripe.position.set(-0.08, 0.72, 0);
  jeep.add(jStripe);
  const jRoof = new three.Mesh(new three.BoxGeometry(2.32, 0.1, 1.38), chromeMat);
  jRoof.position.set(0.24, 1.66, 0);
  jRoof.castShadow = true;
  jeep.add(jRoof);
  // Roof pillars & windshield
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
    jeep.add(p);
  }
  const jWindshield = new three.Mesh(new three.BoxGeometry(0.06, 0.48, 1.14), glassMat);
  jWindshield.position.set(-0.74, 1.34, 0);
  jWindshield.rotation.z = 0.12;
  jeep.add(jWindshield);
  // Chrome grille, bumper, hood ornament & headlights
  const jGrille = new three.Mesh(new three.BoxGeometry(0.08, 0.42, 0.94), chromeMat);
  jGrille.position.set(-1.6, 0.62, 0);
  jeep.add(jGrille);
  const jBumper = new three.Mesh(new three.BoxGeometry(0.18, 0.16, 1.34), chromeMat);
  jBumper.position.set(-1.64, 0.34, 0);
  jeep.add(jBumper);
  const jHorse = new three.Mesh(new three.BoxGeometry(0.16, 0.18, 0.05), chromeMat);
  jHorse.position.set(-1.32, 1.04, 0);
  jeep.add(jHorse);
  for (const hz of [-0.42, 0.42]) {
    const hl = new three.Mesh(new three.CylinderGeometry(0.09, 0.09, 0.08, 10), jeepHeadlightMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(-1.61, 0.66, hz);
    jeep.add(hl);
  }
  const jRouteTex = createMiniSignTexture(
    three,
    "OJT · 486H",
    "STUDIO - JABILI - BGC",
    "#1E293B",
    "#38BDF8",
    anisotropy,
  );
  const jRouteBoard = makeFrontSignBox(three, 1.56, 0.28, 0.05, jRouteTex, chromeMat, 0.25);
  jRouteBoard.position.set(0.32, 1.06, 0.68);
  jeep.add(jRouteBoard);
  // 4 rubber tires + chrome hubcaps
  const wheelGeo = new three.CylinderGeometry(0.28, 0.28, 0.2, 14);
  const hubGeo = new three.CylinderGeometry(0.14, 0.14, 0.22, 10);
  for (const [wx, wz] of [
    [-1.08, -0.64],
    [-1.08, 0.64],
    [0.92, -0.64],
    [0.92, 0.64],
  ] as const) {
    const w = new three.Mesh(wheelGeo, tireMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.28, wz);
    jeep.add(w);
    const hub = new three.Mesh(hubGeo, chromeMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(wx, 0.28, wz);
    jeep.add(hub);
  }
  parent.add(jeep);

  // Motorcycle & Bike Rack (790..900, 1214..1240) with parked commuter scooter
  const rackX = to3dX(845);
  const rackZ = to3dZ(1227);
  for (const rx of [-0.92, -0.32, 0.28, 0.88]) {
    const hoop = new three.Mesh(new three.TorusGeometry(0.26, 0.025, 6, 12, Math.PI), chromeMat);
    hoop.position.set(rackX + rx, 0.26, rackZ);
    balancedGroup.add(hoop);
  }
  // Cute red parked commuter scooter with delivery box
  const scoot = new three.Group();
  scoot.position.set(rackX - 0.62, 0, rackZ);
  const scBody = new three.Mesh(new three.BoxGeometry(0.36, 0.44, 0.96), jeepRedMat);
  scBody.position.set(0, 0.44, 0);
  scBody.castShadow = true;
  scoot.add(scBody);
  const scBox = new three.Mesh(
    new three.BoxGeometry(0.34, 0.28, 0.34),
    new three.MeshLambertMaterial({ color: "#EC4899" }),
  );
  scBox.position.set(0, 0.78, -0.34);
  scoot.add(scBox);
  for (const sz of [-0.34, 0.36]) {
    const sw = new three.Mesh(new three.CylinderGeometry(0.18, 0.18, 0.12, 10), tireMat);
    sw.rotation.z = Math.PI / 2;
    sw.position.set(0, 0.18, sz);
    scoot.add(sw);
  }
  balancedGroup.add(scoot);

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

  function applySky(sky: SkyPalette) {
    jeepHeadlightMat.emissiveIntensity = sky.isNight ? 1.85 : sky.phase === "uwian" ? 1.1 : 0.25;
  }

  return {
    interactables: [jeepProxy],
    applySky,
  };
}
