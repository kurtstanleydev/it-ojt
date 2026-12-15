import type * as THREE from "three";
import type { SevenEvelynBuildContext } from "@/lib/world/interiors/seven-evelyn/seven-shell";
import { softBox } from "@/lib/world/model-geometry";
import {
  createThreeAvatarRig,
  type AvatarSharedKit,
  type ThreeAvatarRig,
} from "@/lib/world/three-avatar";
import { createSevenSlurpeeSignTexture } from "@/lib/world/three-interior-textures";
import { createShopBoardTexture } from "@/lib/world/three-textures";
import { makeFrontSignBox as makeFrontPanel } from "@/lib/world/three-utils";

export interface SevenCounterBarRefs {
  keeperPos: { x: number; z: number };
  keeperRig: ThreeAvatarRig;
  augerSpins: THREE.Object3D[];
  hotdogRollers: THREE.Mesh[];
  steamerLid: THREE.Mesh;
  activeSiopao: THREE.Group;
  scanLaserMat: THREE.MeshBasicMaterial;
  scanItem: THREE.Mesh;
  slurpeeLever: THREE.Group;
  slurpeeStream: THREE.Mesh;
  slurpeeStreamMat: THREE.MeshBasicMaterial;
  slurpeeSwirl: THREE.Mesh;
  slurpeeSwirlMat: THREE.MeshBasicMaterial;
  cafeFoam: THREE.Mesh;
  cafePressureBar: THREE.Mesh;
  microWinMat: THREE.MeshBasicMaterial;
}

/**
 * Builds the entire North wall counter & beverage theater:
 * Checkout + Kuya Jun + Siopao Steamer + Big Bite Roller + Barcode Belt,
 * NW Slurpee & Big Gulp Bar, and NE City Café Espresso + Busog Meal Microwaves.
 */
export function buildSevenEvelynCounterBar(
  ctx: SevenEvelynBuildContext,
  avatarKit: AvatarSharedKit,
): SevenCounterBarRefs {
  const { three, anisotropy, halfD, root, balancedGroup, interactables, makeProxy, mats } = ctx;
  const augerSpins: THREE.Object3D[] = [];
  const hotdogRollers: THREE.Mesh[] = [];

  // 3. NORTH-CENTER: Checkout Counter + Kuya Jun + Glass Siopao Steamer + Big Bite Roller + Barcode Belt
  const keeperPos = { x: 0, z: -5.85 };
  const keeperRig = createThreeAvatarRig(
    three,
    avatarKit,
    { shirtColor: "#F97316", skinColor: "#DDA982", accessory: "cap" },
    { apronColor: "#008163", hideBackpack: true, staticStyle: true },
  );
  keeperRig.root.position.set(keeperPos.x, 0, keeperPos.z);
  root.add(keeperRig.root);

  const counterBase = new three.Mesh(softBox(three, 6.2, 0.98, 1.02, 0.035), mats.whiteMat);
  counterBase.position.set(0, 0.49, -4.95);
  counterBase.castShadow = true;
  root.add(counterBase);
  const counterTop = new three.Mesh(softBox(three, 6.38, 0.11, 1.18, 0.03), mats.sevGreen);
  counterTop.position.set(0, 1.03, -4.95);
  root.add(counterTop);
  const counterStripe = new three.Mesh(new three.BoxGeometry(6.24, 0.12, 1.05), mats.sevOrange);
  counterStripe.position.set(0, 0.84, -4.95);
  root.add(counterStripe);

  // Center POS Terminal
  const posBody = new three.Mesh(new three.BoxGeometry(0.52, 0.36, 0.4), mats.darkMat);
  posBody.position.set(0, 1.26, -4.95);
  root.add(posBody);
  const posScr = new three.Mesh(new three.PlaneGeometry(0.42, 0.24), mats.cyanGlowMat);
  posScr.position.set(0, 1.3, -4.74);
  root.add(posScr);

  // LEFT COUNTER: Illuminated 3D Siopao Steamer Cabinet + Animated Active Jumbo Siopao + Big Bite Roller!
  const steamerBase = new three.Mesh(new three.BoxGeometry(0.96, 0.16, 0.68), mats.sevRed);
  steamerBase.position.set(-2.25, 1.16, -4.92);
  root.add(steamerBase);
  const steamerGlass = new three.Mesh(new three.BoxGeometry(0.9, 0.58, 0.62), mats.glassMat);
  steamerGlass.position.set(-2.25, 1.52, -4.92);
  root.add(steamerGlass);
  const steamerLid = new three.Mesh(new three.BoxGeometry(0.94, 0.08, 0.66), mats.sevRed);
  steamerLid.position.set(-2.25, 1.84, -4.92);
  root.add(steamerLid);
  const bunGeo = new three.SphereGeometry(0.105, 10, 8);
  for (const [bx, by] of [
    [-2.5, 1.34],
    [-2.0, 1.34],
    [-2.42, 1.56],
    [-2.08, 1.56],
  ] as const) {
    const bun = new three.Mesh(bunGeo, mats.whiteMat);
    bun.scale.set(1.05, 0.82, 1.05);
    bun.position.set(bx, by, -4.92);
    root.add(bun);
  }
  const activeSiopao = new three.Group();
  activeSiopao.position.set(-2.25, 1.34, -4.86);
  const activeBun = new three.Mesh(bunGeo, mats.whiteMat);
  activeBun.scale.set(1.12, 0.86, 1.12);
  activeSiopao.add(activeBun);
  const bunStamp = new three.Mesh(new three.CylinderGeometry(0.032, 0.032, 0.014, 10), mats.sevRed);
  bunStamp.position.y = 0.09;
  activeSiopao.add(bunStamp);
  root.add(activeSiopao);

  // Big Bite Hotdog Roller Grill (-1.15, -4.92)
  const rollerBase = new three.Mesh(new three.BoxGeometry(0.76, 0.14, 0.56), mats.chromeMat);
  rollerBase.position.set(-1.15, 1.15, -4.92);
  root.add(rollerBase);
  const dogGeo = new three.CapsuleGeometry(0.042, 0.26, 6, 8);
  for (let d = 0; d < 3; d += 1) {
    const dog = new three.Mesh(dogGeo, mats.sevRed);
    dog.rotation.z = Math.PI / 2;
    dog.position.set(-1.15, 1.26, -5.06 + d * 0.14);
    balancedGroup.add(dog);
    hotdogRollers.push(dog);
  }

  const siopaoProxy = makeProxy("experience", "sev-siopao-station", 1.85, 2.0, 1.5, -2.0, 1.0, -4.92);
  root.add(siopaoProxy);
  interactables.push(siopaoProxy);

  // RIGHT COUNTER: Midnight Barcode Scanner Belt + Flashing Red Laser + Sliding Snack Box!
  const belt = new three.Mesh(new three.BoxGeometry(1.72, 0.06, 0.62), mats.darkMat);
  belt.position.set(2.05, 1.11, -4.92);
  root.add(belt);
  const scanPad = new three.Mesh(new three.BoxGeometry(0.36, 0.07, 0.36), mats.chromeMat);
  scanPad.position.set(2.05, 1.115, -4.92);
  root.add(scanPad);
  const scanLaserMat = new three.MeshBasicMaterial({
    color: "#FF1E2D",
    transparent: true,
    opacity: 0,
  });
  const scanLaser = new three.Mesh(new three.PlaneGeometry(0.44, 0.44), scanLaserMat);
  scanLaser.rotation.x = -Math.PI / 2;
  scanLaser.position.set(2.05, 1.16, -4.92);
  root.add(scanLaser);
  const scanItem = new three.Mesh(new three.BoxGeometry(0.24, 0.24, 0.24), mats.sevOrange);
  scanItem.position.set(2.05, 1.26, -4.92);
  root.add(scanItem);

  // Backlit Overhead 24/7 Survival Menu Board on North Wall
  const sevMenuTex = createShopBoardTexture(three, {
    header: "7 EVELYN · 24/7 SURVIVAL",
    rows: [
      ["Sisig Busog Meal", "₱55"],
      ["Jumbo Siopao Asado", "₱49"],
      ["City Café Brew / Big Bite", "₱39"],
      ["Slurpee / Big Gulp Ice", "₱45"],
    ],
    bg: "#FFFFFF",
    headerBg: "#008163",
    accent: "#F97316",
    textColor: "#1E293B",
    anisotropy,
  });
  const sevBoard = makeFrontPanel(three, 5.2, 1.62, 0.14, sevMenuTex, mats.sevGreen, 0.34);
  sevBoard.position.set(0, 2.45, -halfD + 0.12);
  root.add(sevBoard);

  const counterProxy = makeProxy("counter", "shop-counter", 4.1, 2.4, 2.35, 1.05, 1.2, -5.2);
  root.add(counterProxy);
  interactables.push(counterProxy);

  // 4. NORTH-WEST: Slurpee & Big Gulp Self-Serve Beverage Bar (-6.45, -5.45)
  const nwCounter = new three.Mesh(new three.BoxGeometry(4.65, 1.0, 1.25), mats.whiteMat);
  nwCounter.position.set(-6.45, 0.5, -5.45);
  nwCounter.castShadow = true;
  root.add(nwCounter);
  const nwTop = new three.Mesh(new three.BoxGeometry(4.72, 0.08, 1.32), mats.darkMat);
  nwTop.position.set(-6.45, 1.04, -5.45);
  root.add(nwTop);
  const nwStripe = new three.Mesh(new three.BoxGeometry(4.68, 0.16, 0.06), mats.sevOrange);
  nwStripe.position.set(-6.45, 0.82, -4.81);
  root.add(nwStripe);

  // Iconic 3-Flavor Illuminated Slurpee Machine + Animated Lever + Rising Slurpee Swirl Cone!
  const slurpBody = new three.Mesh(new three.BoxGeometry(1.56, 1.1, 0.82), mats.darkMat);
  slurpBody.position.set(-6.35, 1.63, -5.42);
  slurpBody.castShadow = true;
  root.add(slurpBody);
  const barrelGeo = new three.CylinderGeometry(0.15, 0.15, 0.52, 12);
  const paddleGeo = new three.BoxGeometry(0.2, 0.42, 0.04);
  for (const [tx, mat] of [
    [-6.78, mats.cyanGlowMat],
    [-6.35, mats.redGlowMat],
    [-5.92, mats.greenGlowMat],
  ] as const) {
    const barrel = new three.Mesh(barrelGeo, mat);
    barrel.position.set(tx, 1.82, -4.98);
    root.add(barrel);
    const paddle = new three.Mesh(paddleGeo, mats.whiteMat);
    paddle.position.set(tx, 1.82, -4.98);
    balancedGroup.add(paddle);
    augerSpins.push(paddle);
  }
  const slurpeeLever = new three.Group();
  slurpeeLever.position.set(-6.35, 1.5, -4.98);
  const leverArm = new three.Mesh(new three.CylinderGeometry(0.022, 0.022, 0.24, 8), mats.chromeMat);
  leverArm.position.set(0, 0.1, 0.06);
  leverArm.rotation.x = 0.35;
  slurpeeLever.add(leverArm);
  const leverKnob = new three.Mesh(new three.SphereGeometry(0.045, 8, 7), mats.sevOrange);
  leverKnob.position.set(0, 0.2, 0.11);
  slurpeeLever.add(leverKnob);
  root.add(slurpeeLever);

  const slurpeeStreamMat = new three.MeshBasicMaterial({ color: "#38BDF8" });
  const slurpeeStream = new three.Mesh(
    new three.CylinderGeometry(0.022, 0.028, 0.32, 8),
    slurpeeStreamMat,
  );
  slurpeeStream.position.set(-6.35, 1.32, -4.94);
  slurpeeStream.visible = false;
  root.add(slurpeeStream);
  const slurpeeCup = new three.Mesh(new three.CylinderGeometry(0.095, 0.072, 0.2, 12), mats.whiteMat);
  slurpeeCup.position.set(-6.35, 1.18, -4.94);
  root.add(slurpeeCup);
  const slurpeeSwirlMat = new three.MeshBasicMaterial({ color: "#38BDF8" });
  const slurpeeSwirl = new three.Mesh(new three.ConeGeometry(0.088, 0.22, 12), slurpeeSwirlMat);
  slurpeeSwirl.position.set(-6.35, 1.28, -4.94);
  slurpeeSwirl.scale.set(0.1, 0.1, 0.1);
  root.add(slurpeeSwirl);

  // Big Gulp Fountain (-4.82) & Cup Dispenser Stack (-8.05)
  const gulpTower = new three.Mesh(new three.BoxGeometry(0.92, 0.92, 0.68), mats.slateMat);
  gulpTower.position.set(-4.82, 1.54, -5.42);
  root.add(gulpTower);
  const gulpBadge = new three.Mesh(new three.BoxGeometry(0.84, 0.26, 0.06), mats.blueMat);
  gulpBadge.position.set(-4.82, 1.82, -5.06);
  root.add(gulpBadge);
  for (const cx of [-8.28, -7.92]) {
    const cStack = new three.Mesh(new three.CylinderGeometry(0.09, 0.09, 0.42, 10), mats.whiteMat);
    cStack.position.set(cx, 1.28, -5.32);
    balancedGroup.add(cStack);
  }

  const slurpeeSignTex = createSevenSlurpeeSignTexture(three, anisotropy);
  const slurpeeSign = makeFrontPanel(three, 4.3, 1.15, 0.12, slurpeeSignTex, mats.darkMat, 0.45);
  slurpeeSign.position.set(-6.45, 2.78, -halfD + 0.12);
  root.add(slurpeeSign);

  const slurpeeProxy = makeProxy("experience", "sev-slurpee-station", 2.8, 2.2, 1.8, -6.35, 1.1, -5.25);
  root.add(slurpeeProxy);
  interactables.push(slurpeeProxy);

  // 5. NORTH-EAST: City Café Espresso Bar & Twin Busog Meal Microwaves (6.45, -5.45)
  const neCounter = new three.Mesh(new three.BoxGeometry(4.65, 1.0, 1.25), mats.cedarMat);
  neCounter.position.set(6.45, 0.5, -5.45);
  neCounter.castShadow = true;
  root.add(neCounter);
  const neTop = new three.Mesh(new three.BoxGeometry(4.72, 0.08, 1.32), mats.darkMat);
  neTop.position.set(6.45, 1.04, -5.45);
  root.add(neTop);

  // City Café Bean-to-Cup Espresso Machine (6.15) + Animated Foam Cup & Pressure Bar!
  const cafeBody = new three.Mesh(new three.BoxGeometry(1.18, 0.94, 0.72), mats.darkMat);
  cafeBody.position.set(6.15, 1.55, -5.42);
  cafeBody.castShadow = true;
  root.add(cafeBody);
  const cafeTrim = new three.Mesh(new three.BoxGeometry(1.08, 0.48, 0.06), mats.chromeMat);
  cafeTrim.position.set(6.15, 1.48, -5.04);
  root.add(cafeTrim);
  for (const hx of [5.85, 6.45]) {
    const hopper = new three.Mesh(new three.CylinderGeometry(0.14, 0.09, 0.28, 10), mats.amberGlowMat);
    hopper.position.set(hx, 2.14, -5.42);
    balancedGroup.add(hopper);
  }
  const cafeCup = new three.Mesh(new three.CylinderGeometry(0.082, 0.065, 0.18, 12), mats.sevOrange);
  cafeCup.position.set(6.15, 1.17, -4.98);
  root.add(cafeCup);
  const cafeFoam = new three.Mesh(new three.SphereGeometry(0.078, 10, 8), mats.creamMat);
  cafeFoam.position.set(6.15, 1.27, -4.98);
  cafeFoam.scale.set(0.6, 0.35, 0.6);
  root.add(cafeFoam);
  const cafePressureBar = new three.Mesh(new three.BoxGeometry(0.55, 0.09, 0.04), mats.greenGlowMat);
  cafePressureBar.position.set(6.15, 1.84, -5.04);
  root.add(cafePressureBar);

  // Twin Commercial Busog Meal Microwaves (8.05, -5.42) with Live Glowing Reheat Window!
  const microBody = new three.Mesh(new three.BoxGeometry(1.06, 0.64, 0.72), mats.whiteMat);
  microBody.position.set(8.05, 1.4, -5.42);
  microBody.castShadow = true;
  root.add(microBody);
  const microWinMat = new three.MeshBasicMaterial({ color: "#475569" });
  const microWin = new three.Mesh(new three.PlaneGeometry(0.66, 0.38), microWinMat);
  microWin.position.set(7.94, 1.42, -5.05);
  root.add(microWin);

  const cityCafeTex = createShopBoardTexture(three, {
    header: "CITY CAFÉ · FRESH BREW",
    rows: [
      ["French Vanilla Brew", "₱39"],
      ["Iced Mocha / Caramel", "₱59"],
      ["Ethiopian Single Origin", "₱75"],
      ["Busog Meal Reheat", "FREE"],
    ],
    bg: "#1E293B",
    headerBg: "#F97316",
    accent: "#FDBA74",
    textColor: "#F8FAFC",
    anisotropy,
  });
  const cafeBoard = makeFrontPanel(three, 4.2, 1.2, 0.12, cityCafeTex, mats.oakMat, 0.34);
  cafeBoard.position.set(6.45, 2.78, -halfD + 0.12);
  root.add(cafeBoard);

  const cafeProxy = makeProxy("experience", "sev-citycafe-station", 2.1, 2.2, 1.8, 6.0, 1.1, -5.25);
  const microProxy = makeProxy("experience", "sev-microwave-station", 1.5, 2.0, 1.8, 8.0, 1.0, -5.25);
  root.add(cafeProxy, microProxy);
  interactables.push(cafeProxy, microProxy);

  return {
    keeperPos,
    keeperRig,
    augerSpins,
    hotdogRollers,
    steamerLid,
    activeSiopao,
    scanLaserMat,
    scanItem,
    slurpeeLever,
    slurpeeStream,
    slurpeeStreamMat,
    slurpeeSwirl,
    slurpeeSwirlMat,
    cafeFoam,
    cafePressureBar,
    microWinMat,
  };
}
