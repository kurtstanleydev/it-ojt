import type * as THREE from "three";
import {
  BASKETBALL_COURT_POS,
  BASKETBALL_HOOP_POS,
  JEEPNEY_TERMINAL_POS,
  STUDIO_OX,
  STUDIO_OY,
} from "@/lib/world/layout";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { makeCanvasTexture } from "@/lib/world/three-textures";
import { createHitProxyKit, makeFrontSignBox } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface TownDistrictsHandles {
  interactables: THREE.Object3D[];
  applySky: (sky: SkyPalette) => void;
  animate: (
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
  ) => void;
  shootBasketball: (fromX3d: number, fromZ3d: number) => {
    made: boolean;
    points: 2 | 3;
    streak: number;
  };
}

function createCourtTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    384,
    448,
    (ctx) => {
      // Iconic Philippine barangay concrete half-court (terracotta outer + sky-teal key)
      ctx.fillStyle = "#C95D42";
      ctx.fillRect(0, 0, 384, 448);
      ctx.fillStyle = "#2E7D8A";
      ctx.fillRect(20, 20, 344, 408);
      // Key / paint lane near north hoop
      ctx.fillStyle = "#D96B43";
      ctx.fillRect(126, 20, 132, 174);
      // Crisp white court markings
      ctx.strokeStyle = "#F8FAFC";
      ctx.lineWidth = 6;
      ctx.strokeRect(20, 20, 344, 408);
      ctx.strokeRect(126, 20, 132, 174);
      // Free throw circle
      ctx.beginPath();
      ctx.arc(192, 194, 54, 0, Math.PI * 2);
      ctx.stroke();
      // 3-point arc
      ctx.beginPath();
      ctx.moveTo(46, 20);
      ctx.lineTo(46, 132);
      ctx.arc(192, 126, 146, Math.PI - 0.04, 0.04, true);
      ctx.lineTo(338, 20);
      ctx.stroke();
      // Restricted arc under basket
      ctx.beginPath();
      ctx.arc(192, 54, 32, 0, Math.PI);
      ctx.stroke();
      // Subtle half-court center arc at south baseline
      ctx.beginPath();
      ctx.arc(192, 428, 56, Math.PI, Math.PI * 2);
      ctx.stroke();
    },
    { anisotropy },
  );
}

function createMiniSignTexture(
  three: typeof THREE,
  title: string,
  subtitle: string,
  bg: string,
  accent: string,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    96,
    (ctx) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 256, 96);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 256, 10);
      ctx.fillRect(0, 86, 256, 10);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 26px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(title, 128, 40);
      ctx.fillStyle = "#E2E8F0";
      ctx.font = "700 15px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(subtitle, 128, 68);
    },
    { anisotropy },
  );
}

/**
 * Builds the realistic, functioning Philippine town districts filling out the island:
 * - Cycling 3-color intersection traffic signals, fire hydrants & segregated recycling bins
 * - West Block: Covered OJT Jeepney Waiting Shed, handcrafted PH Sarao Jeepney & Scooter Rack
 * - East Block: Playable PH Barangay Half-Court Basketball Park with live shot physics
 * - NW Staff Parking Bay (paved stalls, parked silver sedan, municipal transformer)
 * - NE 24/7 Campus Security Guardhouse with auto-raising boom barrier
 * - South Seaside Waterfront Boardwalks with viewing benches, coastal telescopes & solar bollards
 * - North Studio Rear Utility Yard (2 spinning AC condenser units + stepping path)
 */
export function buildTownDistricts(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  highGroup: THREE.Group,
  anisotropy: number,
): TownDistrictsHandles {
  const proxyKit = createHitProxyKit(three);
  const dummy = new three.Object3D();
  const interactables: THREE.Object3D[] = [];

  const steelMat = new three.MeshStandardMaterial({ color: "#334155", roughness: 0.45, metalness: 0.45 });
  const darkIronMat = new three.MeshStandardMaterial({ color: "#1E293B", roughness: 0.42, metalness: 0.5 });
  const chromeMat = new three.MeshStandardMaterial({ color: "#E2E8F0", roughness: 0.22, metalness: 0.78 });
  const woodMat = new three.MeshStandardMaterial({ color: "#A97449", roughness: 0.72 });
  const deckWoodMat = new three.MeshStandardMaterial({ color: "#B88456", roughness: 0.76 });
  const whiteMat = new three.MeshLambertMaterial({ color: "#FFFDF9" });
  const concreteMat = new three.MeshLambertMaterial({ color: "#CBD5E1" });
  const tireMat = new three.MeshLambertMaterial({ color: "#18181B" });
  const glassMat = new three.MeshStandardMaterial({ color: "#38BDF8", roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.65 });
  const hedgeMat = new three.MeshLambertMaterial({ color: "#3F9B51" });

  // 1. Working Cycling 3-Color Traffic Signals at Main Boulevard Intersections (534, 750) & (1266, 750)
  const makeLensMat = (color: string) =>
    new three.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.12,
      roughness: 0.25,
    });
  const sigRedA = makeLensMat("#EF4444");
  const sigAmberA = makeLensMat("#F59E0B");
  const sigGreenA = makeLensMat("#22C55E");
  const sigRedB = makeLensMat("#EF4444");
  const sigAmberB = makeLensMat("#F59E0B");
  const sigGreenB = makeLensMat("#22C55E");

  const signalSpecs: ReadonlyArray<[number, number, number, typeof sigRedA, typeof sigAmberA, typeof sigGreenA]> = [
    [662, 854, -1, sigRedA, sigAmberA, sigGreenA],
    [1938, 854, 1, sigRedB, sigAmberB, sigGreenB],
  ];
  for (const [sx, sz, armDir, rMat, aMat, gMat] of signalSpecs) {
    const sg = new three.Group();
    sg.position.set(to3dX(sx), 0, to3dZ(sz));
    const pole = new three.Mesh(new three.CylinderGeometry(0.075, 0.095, 3.35, 8), darkIronMat);
    pole.position.y = 1.675;
    pole.castShadow = true;
    sg.add(pole);
    const arm = new three.Mesh(new three.BoxGeometry(1.15, 0.09, 0.09), darkIronMat);
    arm.position.set(armDir * 0.56, 3.22, 0);
    sg.add(arm);
    const box = new three.Mesh(new three.BoxGeometry(0.32, 0.78, 0.24), darkIronMat);
    box.position.set(armDir * 0.96, 2.9, 0);
    sg.add(box);
    const lensGeo = new three.SphereGeometry(0.078, 8, 7);
    const lenses: ReadonlyArray<[number, THREE.MeshStandardMaterial]> = [
      [3.12, rMat],
      [2.9, aMat],
      [2.68, gMat],
    ];
    for (const [ly, mat] of lenses) {
      for (const fz of [-0.12, 0.12]) {
        const lens = new three.Mesh(lensGeo, mat);
        lens.position.set(armDir * 0.96, ly, fz);
        sg.add(lens);
      }
    }
    parent.add(sg);
  }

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
  const shedSignTex = createMiniSignTexture(three, "OJT TERMINAL", "WAITING SHED · SHUTTLE", "#1E3A8A", "#FACC15", anisotropy);
  const shedSign = makeFrontSignBox(three, 2.35, 0.46, 0.08, shedSignTex, darkIronMat, 0.32);
  shedSign.position.set(0, 2.38, 0.56);
  shed.add(shedSign);
  parent.add(shed);

  // Handcrafted Iconic Philippine Sarao-Style Jeepney (780..910, 1080..1140) facing West toward boulevard
  const jeep = new three.Group();
  jeep.position.set(to3dX(845), 0, to3dZ(1110));
  const jeepRedMat = new three.MeshStandardMaterial({ color: "#DC2626", roughness: 0.35, metalness: 0.25 });
  const jeepBlueMat = new three.MeshStandardMaterial({ color: "#2563EB", roughness: 0.35, metalness: 0.22 });
  const jeepGoldMat = new three.MeshStandardMaterial({ color: "#FACC15", roughness: 0.32, metalness: 0.35 });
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
  const jRouteTex = createMiniSignTexture(three, "OJT · 486H", "STUDIO - JABILI - BGC", "#1E293B", "#38BDF8", anisotropy);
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
  const scBox = new three.Mesh(new three.BoxGeometry(0.34, 0.28, 0.34), new three.MeshLambertMaterial({ color: "#EC4899" }));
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
  interactables.push(jeepProxy);

  // 3. EAST BLOCK (1560..1950, 840..1360): Playable PH Barangay Half-Court Basketball Park!
  const courtX = to3dX(BASKETBALL_COURT_POS.x);
  const courtZ = to3dZ(BASKETBALL_COURT_POS.y);
  const courtTex = createCourtTexture(three, anisotropy);
  const courtPad = new three.Mesh(
    new three.BoxGeometry(5.5, 0.032, 6.25),
    [
      concreteMat,
      concreteMat,
      new three.MeshLambertMaterial({ map: courtTex }),
      concreteMat,
      concreteMat,
      concreteMat,
    ],
  );
  courtPad.position.set(courtX, 0.016, courtZ);
  courtPad.receiveShadow = true;
  courtPad.userData.isFloor = true;
  parent.add(courtPad);

  // Basketball Hoop Stanchion at North Baseline (1755, 966)
  const hoopZ = to3dZ(BASKETBALL_HOOP_POS.y);
  const hoopGroup = new three.Group();
  hoopGroup.position.set(courtX, 0, hoopZ);
  const hPole = new three.Mesh(new three.BoxGeometry(0.18, 3.0, 0.18), darkIronMat);
  hPole.position.y = 1.5;
  hPole.castShadow = true;
  hoopGroup.add(hPole);
  const hPad = new three.Mesh(new three.BoxGeometry(0.24, 1.15, 0.24), jeepBlueMat);
  hPad.position.y = 0.62;
  hoopGroup.add(hPad);
  const hArm = new three.Mesh(new three.BoxGeometry(0.14, 0.14, 0.65), darkIronMat);
  hArm.position.set(0, 2.86, 0.3);
  hoopGroup.add(hArm);
  const backboard = new three.Mesh(
    new three.BoxGeometry(1.48, 0.96, 0.05),
    new three.MeshStandardMaterial({
      color: "#F8FAFC",
      transparent: true,
      opacity: 0.72,
      roughness: 0.12,
      metalness: 0.15,
    }),
  );
  backboard.position.set(0, 2.86, 0.62);
  hoopGroup.add(backboard);
  const boardFrame = new three.Mesh(new three.BoxGeometry(1.52, 0.06, 0.07), whiteMat);
  boardFrame.position.set(0, 2.4, 0.62);
  hoopGroup.add(boardFrame);
  const shooterBox = new three.Mesh(new three.BoxGeometry(0.46, 0.36, 0.06), jeepRedMat);
  shooterBox.position.set(0, 2.66, 0.63);
  hoopGroup.add(shooterBox);
  const rimMat = new three.MeshStandardMaterial({ color: "#F97316", roughness: 0.3, metalness: 0.5 });
  const rim = new three.Mesh(new three.TorusGeometry(0.24, 0.025, 8, 18), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 2.48, 0.9);
  hoopGroup.add(rim);
  const net = new three.Mesh(
    new three.CylinderGeometry(0.22, 0.14, 0.38, 10, 1, true),
    new three.MeshBasicMaterial({ color: "#FFFDF9", wireframe: true }),
  );
  net.position.set(0, 2.28, 0.9);
  hoopGroup.add(net);
  parent.add(hoopGroup);

  // Interactive 3D Orange Basketball with Parabolic Shot Arc Animation!
  const ballHomeX = courtX + 0.55;
  const ballHomeZ = courtZ + 0.32;
  const rimWorldX = courtX;
  const rimWorldY = 2.52;
  const rimWorldZ = hoopZ + 0.9;
  const basketball = new three.Mesh(
    new three.SphereGeometry(0.15, 12, 10),
    new three.MeshStandardMaterial({ color: "#EA580C", roughness: 0.55 }),
  );
  basketball.position.set(ballHomeX, 0.15, ballHomeZ);
  basketball.castShadow = true;
  parent.add(basketball);

  let shotActive = false;
  let shotAge = 0;
  let shotStartX = ballHomeX;
  let shotStartZ = ballHomeZ;
  let shotMade = true;
  let shotStreak = 0;
  let shotCounter = 0;

  // Spectator Bleacher Bench at South Baseline (1709..1801, 1256..1276)
  const bleacher = new three.Group();
  bleacher.position.set(courtX, 0, to3dZ(1266));
  for (const [by, bz] of [
    [0.32, -0.14],
    [0.62, 0.18],
  ] as const) {
    const plank = new three.Mesh(new three.BoxGeometry(2.26, 0.08, 0.28), woodMat);
    plank.position.set(0, by, bz);
    plank.castShadow = true;
    bleacher.add(plank);
  }
  for (const bx of [-0.95, 0.95]) {
    const frame = new three.Mesh(new three.BoxGeometry(0.08, 0.62, 0.58), darkIronMat);
    frame.position.set(bx, 0.31, 0.02);
    bleacher.add(frame);
  }
  parent.add(bleacher);

  const courtProxy = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "basketball-court",
    5.2,
    2.6,
    5.8,
    courtX,
    1.3,
    courtZ,
  );
  parent.add(courtProxy);
  interactables.push(courtProxy);

  // 4. NW STAFF PARKING BAY (500..690, 460..640): Concrete Apron, Parked Silver Sedan & Utility Box
  const parkApron = new three.Mesh(new three.BoxGeometry(4.75, 0.028, 4.65), concreteMat);
  parkApron.position.set(to3dX(595), 0.014, to3dZ(564));
  parkApron.receiveShadow = true;
  parkApron.userData.isFloor = true;
  parent.add(parkApron);
  for (const px of [548, 632, 682]) {
    const line = new three.Mesh(new three.BoxGeometry(0.08, 0.01, 2.9), whiteMat);
    line.position.set(to3dX(px), 0.032, to3dZ(564));
    parent.add(line);
  }
  const wheelStop = new three.Mesh(new three.BoxGeometry(1.5, 0.1, 0.14), jeepGoldMat);
  wheelStop.position.set(to3dX(590), 0.05, to3dZ(514));
  parent.add(wheelStop);

  // Parked Compact Silver Sedan (552..628, 514..608)
  const car = new three.Group();
  car.position.set(to3dX(590), 0, to3dZ(561));
  const carPaintMat = new three.MeshStandardMaterial({ color: "#CBD5E1", roughness: 0.25, metalness: 0.55 });
  const carLower = new three.Mesh(new three.BoxGeometry(1.52, 0.56, 2.3), carPaintMat);
  carLower.position.y = 0.46;
  carLower.castShadow = true;
  car.add(carLower);
  const carCabin = new three.Mesh(new three.BoxGeometry(1.36, 0.48, 1.24), carPaintMat);
  carCabin.position.set(0, 0.94, -0.06);
  carCabin.castShadow = true;
  car.add(carCabin);
  const carGlass = new three.Mesh(new three.BoxGeometry(1.39, 0.36, 1.12), glassMat);
  carGlass.position.set(0, 0.94, -0.06);
  car.add(carGlass);
  const carWheelGeo = new three.CylinderGeometry(0.24, 0.24, 0.16, 12);
  for (const [wx, wz] of [
    [-0.74, -0.68],
    [0.74, -0.68],
    [-0.74, 0.68],
    [0.74, 0.68],
  ] as const) {
    const cw = new three.Mesh(carWheelGeo, tireMat);
    cw.rotation.z = Math.PI / 2;
    cw.position.set(wx, 0.24, wz);
    car.add(cw);
  }
  parent.add(car);

  // Green Municipal Power Transformer Box (565..615, 456..484)
  const xform = new three.Mesh(
    new three.BoxGeometry(1.2, 0.94, 0.68),
    new three.MeshStandardMaterial({ color: "#15803D", roughness: 0.55, metalness: 0.2 }),
  );
  xform.position.set(to3dX(590), 0.47, to3dZ(470));
  xform.castShadow = true;
  parent.add(xform);

  // 5. NE 24/7 CAMPUS SECURITY GUARDHOUSE (2182..2250, 534..602) with Auto-Raising Boom Barrier!
  const guardX = to3dX(2216);
  const guardZ = to3dZ(568);
  const guard = new three.Group();
  guard.position.set(guardX, 0, guardZ);
  const gPad = new three.Mesh(new three.BoxGeometry(2.15, 0.04, 2.25), concreteMat);
  gPad.position.y = 0.02;
  guard.add(gPad);
  const gBase = new three.Mesh(new three.BoxGeometry(1.64, 0.95, 1.64), new three.MeshLambertMaterial({ color: "#1E3A8A" }));
  gBase.position.y = 0.5;
  gBase.castShadow = true;
  guard.add(gBase);
  const guardWinMat = new three.MeshStandardMaterial({
    color: "#E0F2FE",
    emissive: "#FEF08A",
    emissiveIntensity: 0.25,
    roughness: 0.18,
  });
  const gWin = new three.Mesh(new three.BoxGeometry(1.56, 0.88, 1.56), guardWinMat);
  gWin.position.y = 1.4;
  guard.add(gWin);
  const gRoof = new three.Mesh(new three.BoxGeometry(2.04, 0.16, 2.04), new three.MeshStandardMaterial({ color: "#334155", roughness: 0.5 }));
  gRoof.position.y = 1.92;
  gRoof.castShadow = true;
  guard.add(gRoof);
  const gSignTex = createMiniSignTexture(three, "SECURITY", "24/7 CAMPUS POST", "#0F172A", "#38BDF8", anisotropy);
  const gSign = makeFrontSignBox(three, 1.56, 0.36, 0.06, gSignTex, darkIronMat, 0.35);
  gSign.position.set(0, 2.16, 0.84);
  guard.add(gSign);

  // Animated Red-and-White Boom Barrier Arm extending east toward Seven Evelyn avenue
  const barrierPivot = new three.Group();
  barrierPivot.position.set(0.92, 0.92, 0.62);
  const bArm = new three.Mesh(new three.BoxGeometry(1.45, 0.08, 0.07), whiteMat);
  bArm.position.x = 0.72;
  barrierPivot.add(bArm);
  for (const bx of [0.25, 0.72, 1.18]) {
    const bStripe = new three.Mesh(new three.BoxGeometry(0.2, 0.086, 0.078), jeepRedMat);
    bStripe.position.x = bx;
    barrierPivot.add(bStripe);
  }
  guard.add(barrierPivot);
  parent.add(guard);

  // 6. SOUTH SEASIDE WATERFRONT BOARDWALKS, BENCHES, TELESCOPES & SOLAR BOLLARDS (y: 1612..1716)
  for (const [bx1, bx2] of [
    [200, 1060],
    [1540, 2400],
  ] as const) {
    const bw = (bx2 - bx1) * 0.025;
    const bcx = to3dX((bx1 + bx2) * 0.5);
    const deck = new three.Mesh(new three.BoxGeometry(bw, 0.045, 2.2), deckWoodMat);
    deck.position.set(bcx, 0.022, to3dZ(1656));
    deck.receiveShadow = true;
    deck.userData.isFloor = true;
    parent.add(deck);

    // Continuous white nautical balustrade railing along southern cliff edge (y = 1712)
    const railTop = new three.Mesh(new three.BoxGeometry(bw, 0.07, 0.08), whiteMat);
    railTop.position.set(bcx, 0.74, to3dZ(1712));
    parent.add(railTop);
    const railMid = new three.Mesh(new three.BoxGeometry(bw, 0.05, 0.06), whiteMat);
    railMid.position.set(bcx, 0.42, to3dZ(1712));
    parent.add(railMid);
    const postCount = 8;
    for (let i = 0; i <= postCount; i += 1) {
      const px = to3dX(bx1 + ((bx2 - bx1) * i) / postCount);
      const rPost = new three.Mesh(new three.BoxGeometry(0.09, 0.78, 0.09), whiteMat);
      rPost.position.set(px, 0.39, to3dZ(1712));
      parent.add(rPost);
    }
  }

  // 4 Seaside Viewing Benches facing South toward the bay
  for (const bx of [420, 840, 1760, 2180]) {
    const sb = new three.Group();
    sb.position.set(to3dX(bx), 0.04, to3dZ(1692));
    const seat = new three.Mesh(new three.BoxGeometry(1.66, 0.08, 0.46), woodMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    sb.add(seat);
    const back = new three.Mesh(new three.BoxGeometry(1.66, 0.24, 0.07), woodMat);
    back.position.set(0, 0.68, -0.2);
    sb.add(back);
    for (const lx of [-0.72, 0.72]) {
      const leg = new three.Mesh(new three.BoxGeometry(0.08, 0.42, 0.44), darkIronMat);
      leg.position.set(lx, 0.21, 0);
      sb.add(leg);
    }
    parent.add(sb);
  }

  // 2 Brass Coastal Viewing Binoculars / Telescopes (630, 1694) & (1970, 1694)
  const brassMat = new three.MeshStandardMaterial({ color: "#EAB308", roughness: 0.26, metalness: 0.78 });
  for (const tx of [630, 1970]) {
    const tg = new three.Group();
    tg.position.set(to3dX(tx), 0.04, to3dZ(1694));
    const stand = new three.Mesh(new three.CylinderGeometry(0.055, 0.085, 1.15, 8), darkIronMat);
    stand.position.y = 0.575;
    tg.add(stand);
    const scope = new three.Mesh(new three.CylinderGeometry(0.075, 0.055, 0.42, 10), brassMat);
    scope.rotation.x = Math.PI / 2 + 0.14;
    scope.position.set(0, 1.2, 0.04);
    tg.add(scope);
    parent.add(tg);
  }

  // 12 Glowing Solar Bollard Path Lights along the Waterfront Boardwalk (InstancedMesh!)
  const bollardXs = [240, 400, 560, 720, 880, 1030, 1570, 1720, 1880, 2040, 2200, 2360];
  const bollardBodyInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.06, 0.07, 0.52, 8),
    darkIronMat,
    bollardXs.length,
  );
  const bollardLampMat = new three.MeshStandardMaterial({
    color: "#FEF08A",
    emissive: "#FBBF24",
    emissiveIntensity: 0.3,
    roughness: 0.25,
  });
  const bollardLampInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.055, 0.055, 0.12, 8),
    bollardLampMat,
    bollardXs.length,
  );
  bollardXs.forEach((bx, idx) => {
    const x3 = to3dX(bx);
    const z3 = to3dZ(1614);
    dummy.position.set(x3, 0.28, z3);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bollardBodyInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(x3, 0.56, z3);
    dummy.updateMatrix();
    bollardLampInst.setMatrixAt(idx, dummy.matrix);
  });
  bollardBodyInst.instanceMatrix.needsUpdate = true;
  bollardLampInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(bollardBodyInst, bollardLampInst);

  // Roadside Municipal Street Details: Red Fire Hydrants (InstancedMesh!)
  const hydrantSpots: ReadonlyArray<[number, number]> = [
    [548, 852],
    [2052, 852],
    [548, 1366],
    [2052, 1366],
  ];
  const hydrantInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.09, 0.11, 0.48, 8),
    jeepRedMat,
    hydrantSpots.length,
  );
  hydrantSpots.forEach(([hx, hz], idx) => {
    dummy.position.set(to3dX(hx), 0.24, to3dZ(hz));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    hydrantInst.setMatrixAt(idx, dummy.matrix);
  });
  hydrantInst.instanceMatrix.needsUpdate = true;
  highGroup.add(hydrantInst);

  // 7. NORTH STUDIO REAR UTILITY YARD (2 Spinning Exterior AC Condensers behind OJT Studio)
  const acFanBlades: THREE.Object3D[] = [];
  for (const ax of [852 + STUDIO_OX, 904 + STUDIO_OX]) {
    const acUnit = new three.Group();
    acUnit.position.set(to3dX(ax), 0, to3dZ(90 + STUDIO_OY));
    const box = new three.Mesh(new three.BoxGeometry(0.86, 0.62, 0.42), whiteMat);
    box.position.y = 0.34;
    box.castShadow = true;
    acUnit.add(box);
    const fanPivot = new three.Group();
    fanPivot.position.set(-0.12, 0.34, -0.22);
    for (let b = 0; b < 3; b += 1) {
      const blade = new three.Mesh(new three.BoxGeometry(0.32, 0.07, 0.02), darkIronMat);
      blade.rotation.z = (Math.PI * 2 * b) / 3;
      fanPivot.add(blade);
    }
    acUnit.add(fanPivot);
    acFanBlades.push(fanPivot);
    balancedGroup.add(acUnit);
  }
  // Trimmed hedges flanking the Guardhouse & Campus Lawns
  for (const [hx, hz, w] of [
    [2172, 616, 0.85],
    [2258, 616, 0.85],
    [480, 650, 1.2],
    [720, 650, 1.2],
  ] as const) {
    const hedge = new three.Mesh(new three.BoxGeometry(w, 0.48, 0.48), hedgeMat);
    hedge.position.set(to3dX(hx), 0.24, to3dZ(hz));
    balancedGroup.add(hedge);
  }

  let barrierAngle = 0;

  function applySky(sky: SkyPalette) {
    const nightBoost = sky.isNight ? 1.85 : sky.phase === "uwian" ? 1.1 : 0.25;
    jeepHeadlightMat.emissiveIntensity = nightBoost;
    guardWinMat.emissiveIntensity = sky.isNight ? 1.15 : sky.phase === "uwian" ? 0.6 : 0.15;
    bollardLampMat.emissiveIntensity = sky.isNight ? 1.9 : sky.phase === "uwian" ? 1.1 : 0.2;
  }

  function animate(
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
  ) {
    // 1. Live 18-second Traffic Light Cycle (Phase A: 0-8s Green, 8-10s Amber, 10-18s Red; Phase B offset!)
    const cycle = nowSec % 18;
    const setTri = (
      r: THREE.MeshStandardMaterial,
      a: THREE.MeshStandardMaterial,
      g: THREE.MeshStandardMaterial,
      t: number,
    ) => {
      g.emissiveIntensity = t < 7.5 ? 2.2 : 0.08;
      a.emissiveIntensity = t >= 7.5 && t < 9.5 ? 2.2 : 0.08;
      r.emissiveIntensity = t >= 9.5 ? 2.2 : 0.08;
    };
    setTri(sigRedA, sigAmberA, sigGreenA, cycle);
    setTri(sigRedB, sigAmberB, sigGreenB, (cycle + 9) % 18);

    // 2. Guardhouse Boom Barrier automatically raises when player approaches!
    const distGuard = Math.hypot(playerX3d - (guardX + 1.4), playerZ3d - (guardZ + 0.6));
    const targetBarrier = distGuard < 3.4 ? 1.25 : 0;
    barrierAngle += (targetBarrier - barrierAngle) * Math.min(1, dt * 6);
    barrierPivot.rotation.z = barrierAngle;

    // 3. Exterior Studio AC Condenser Exhaust Fans
    if (!reducedMotion && quality !== "eco") {
      for (const f of acFanBlades) f.rotation.z -= dt * 7.5;
    }

    // 4. Playable Half-Court Basketball Parabolic Arc & Swish Animation!
    if (shotActive) {
      shotAge += dt;
      const flightDur = 0.85;
      const dropDur = 0.45;
      if (shotAge <= flightDur) {
        const t = shotAge / flightDur;
        const bx = shotStartX + (rimWorldX - shotStartX) * t;
        const bz = shotStartZ + (rimWorldZ - shotStartZ) * t;
        const by = 1.15 + (rimWorldY - 1.15) * t + Math.sin(t * Math.PI) * 1.85;
        basketball.position.set(bx, by, bz);
        basketball.rotation.x -= dt * 10;
      } else if (shotAge <= flightDur + dropDur) {
        const td = (shotAge - flightDur) / dropDur;
        const offsetX = shotMade ? 0 : 0.45 * td;
        const offsetZ = shotMade ? 0.15 * td : 0.65 * td;
        const dropY = Math.max(0.15, rimWorldY - td * td * (rimWorldY - 0.15));
        basketball.position.set(rimWorldX + offsetX, dropY, rimWorldZ + offsetZ);
      } else {
        shotActive = false;
        basketball.position.set(ballHomeX, 0.15, ballHomeZ);
      }
    } else if (!reducedMotion) {
      // Gentle resting court dribble pulse near the key
      basketball.position.set(ballHomeX, 0.15 + Math.abs(Math.sin(nowSec * 2.4)) * 0.06, ballHomeZ);
    }
  }

  function shootBasketball(fromX3d: number, fromZ3d: number) {
    shotCounter += 1;
    const distToRim = Math.hypot(fromX3d - rimWorldX, fromZ3d - rimWorldZ);
    const points: 2 | 3 = distToRim >= 2.2 ? 3 : 2;
    // High-fun 75% swish rate (misses occasionally for authentic court suspense!)
    const made = shotCounter % 4 !== 0;
    shotMade = made;
    shotStreak = made ? shotStreak + 1 : 0;
    shotStartX = fromX3d;
    shotStartZ = fromZ3d;
    shotAge = 0;
    shotActive = true;
    return { made, points, streak: shotStreak };
  }

  return {
    interactables,
    applySky,
    animate,
    shootBasketball,
  };
}
