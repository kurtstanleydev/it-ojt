import type * as THREE from "three";
import type { FlagshipShellResult } from "@/lib/world/interiors/shop-shell";
import {
  createThreeAvatarRig,
  type AvatarSharedKit,
  type ThreeAvatarRig,
} from "@/lib/world/three-avatar";
import {
  createBrickWallTexture,
  createStarsbakQueueTexture,
} from "@/lib/world/three-interior-textures";
import {
  createCedarSlatTexture,
  createCircularEmblemTexture,
  createShopBoardTexture,
} from "@/lib/world/three-textures";
import { makeFrontSignBox as makeFrontPanel } from "@/lib/world/three-utils";

export interface StarsbakMaterials {
  brickMat: THREE.MeshLambertMaterial;
  cedarMat: THREE.MeshLambertMaterial;
  sbGreenMat: THREE.MeshLambertMaterial;
  sbForestMat: THREE.MeshLambertMaterial;
  walnutMat: THREE.MeshLambertMaterial;
  liveOakMat: THREE.MeshLambertMaterial;
  creamRugMat: THREE.MeshLambertMaterial;
  leatherMat: THREE.MeshLambertMaterial;
  ironMat: THREE.MeshLambertMaterial;
  graniteMat: THREE.MeshLambertMaterial;
  quartzMat: THREE.MeshLambertMaterial;
  whiteMat: THREE.MeshLambertMaterial;
  pastryMat: THREE.MeshLambertMaterial;
  chocoMat: THREE.MeshLambertMaterial;
  matchaMat: THREE.MeshLambertMaterial;
  leafMat: THREE.MeshLambertMaterial;
  brassMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshBasicMaterial;
  warmGlowMat: THREE.MeshBasicMaterial;
}

export interface StarsbakBuildContext {
  three: typeof THREE;
  anisotropy: number;
  roomW: number;
  roomD: number;
  wallH: number;
  halfW: number;
  halfD: number;
  root: THREE.Group;
  balancedGroup: THREE.Group;
  highGroup: THREE.Group;
  interactables: THREE.Object3D[];
  makeProxy: FlagshipShellResult["makeProxy"];
  mats: StarsbakMaterials;
  tmpDummy: THREE.Object3D;
}

export interface StarsbakBarRefs {
  keeperPos: { x: number; z: number };
  keeperRig: ThreeAvatarRig;
  espressoStream: THREE.Mesh;
  espressoSteam: THREE.Mesh;
  readyPickupTray: THREE.Group;
  readyHalo: THREE.Mesh;
}

/** Shared tactile flagship café palette (Lambert + selective Standard -> locked 60/120 FPS). */
export function createStarsbakMaterials(
  three: typeof THREE,
  anisotropy: number,
): StarsbakMaterials {
  return {
    brickMat: new three.MeshLambertMaterial({
      map: createBrickWallTexture(three, anisotropy),
    }),
    cedarMat: new three.MeshLambertMaterial({
      map: createCedarSlatTexture(three, anisotropy),
    }),
    sbGreenMat: new three.MeshLambertMaterial({ color: "#00704A" }),
    sbForestMat: new three.MeshLambertMaterial({ color: "#064E3B" }),
    walnutMat: new three.MeshLambertMaterial({ color: "#6B442A" }),
    liveOakMat: new three.MeshLambertMaterial({ color: "#B88454" }),
    creamRugMat: new three.MeshLambertMaterial({ color: "#EDE4D3" }),
    leatherMat: new three.MeshLambertMaterial({ color: "#8C4A27" }),
    ironMat: new three.MeshLambertMaterial({ color: "#1E242B" }),
    graniteMat: new three.MeshLambertMaterial({ color: "#272A2E" }),
    quartzMat: new three.MeshLambertMaterial({ color: "#F4F1EA" }),
    whiteMat: new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    pastryMat: new three.MeshLambertMaterial({ color: "#D97706" }),
    chocoMat: new three.MeshLambertMaterial({ color: "#4A2C1D" }),
    matchaMat: new three.MeshLambertMaterial({ color: "#65A30D" }),
    leafMat: new three.MeshLambertMaterial({ color: "#2E7D4F" }),
    brassMat: new three.MeshStandardMaterial({
      color: "#D4A359",
      metalness: 0.68,
      roughness: 0.28,
    }),
    chromeMat: new three.MeshStandardMaterial({
      color: "#E2E8F0",
      metalness: 0.72,
      roughness: 0.24,
    }),
    glassMat: new three.MeshBasicMaterial({
      color: "#E0F2FE",
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
    warmGlowMat: new three.MeshBasicMaterial({ color: "#FFE8B6" }),
  };
}

/**
 * Builds the North Spine: Espresso Bar Theater, Barista Bea, Espresso Machine,
 * Artisan Pastry Case, Mobile Hand-Off Pickup Bar, and Back-Wall Flagship Signage.
 */
export function buildStarsbakBarSpine(
  ctx: StarsbakBuildContext,
  avatarKit: AvatarSharedKit,
): StarsbakBarRefs {
  const { three, anisotropy, halfD, root, balancedGroup, interactables, makeProxy, mats } = ctx;

  const counterBody = new three.Mesh(new three.BoxGeometry(9.8, 1.02, 1.04), mats.cedarMat);
  counterBody.position.set(0.3, 0.51, -4.96);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  root.add(counterBody);
  const counterTop = new three.Mesh(new three.BoxGeometry(9.96, 0.1, 1.2), mats.graniteMat);
  counterTop.position.set(0.3, 1.07, -4.96);
  root.add(counterTop);
  const brassFootRail = new three.Mesh(new three.CylinderGeometry(0.03, 0.03, 9.6, 8), mats.brassMat);
  brassFootRail.rotation.z = Math.PI * 0.5;
  brassFootRail.position.set(0.3, 0.16, -4.38);
  balancedGroup.add(brassFootRail);

  // Barista Bea animated NPC behind the Espresso Bar
  const keeperPos = { x: -0.95, z: -5.78 };
  const keeperRig = createThreeAvatarRig(
    three,
    avatarKit,
    { shirtColor: "#1E293B", skinColor: "#F5D0B5", accessory: "glasses" },
    { apronColor: "#00704A", hideBackpack: true },
  );
  keeperRig.root.position.set(keeperPos.x, 0, keeperPos.z);
  root.add(keeperRig.root);

  // Commercial 2-Group Slayer/Mastrena Brass & Matte-Black Espresso Machine
  const espBody = new three.Mesh(new three.BoxGeometry(1.55, 0.72, 0.72), mats.ironMat);
  espBody.position.set(-2.95, 1.48, -4.98);
  espBody.castShadow = true;
  root.add(espBody);
  const espFace = new three.Mesh(new three.BoxGeometry(1.42, 0.44, 0.08), mats.chromeMat);
  espFace.position.set(-2.95, 1.44, -4.6);
  root.add(espFace);
  const espTrim = new three.Mesh(new three.BoxGeometry(1.58, 0.08, 0.76), mats.brassMat);
  espTrim.position.set(-2.95, 1.86, -4.98);
  root.add(espTrim);
  // Live Espresso Extraction Stream + Rising Steam Puff (animated when crafting an order!)
  const espressoStream = new three.Mesh(
    new three.CylinderGeometry(0.018, 0.018, 0.24, 6),
    new three.MeshBasicMaterial({ color: "#78350F" }),
  );
  espressoStream.position.set(-2.95, 1.24, -4.56);
  espressoStream.visible = false;
  root.add(espressoStream);
  const espressoSteam = new three.Mesh(
    new three.SphereGeometry(0.11, 8, 6),
    new three.MeshBasicMaterial({
      color: "#FFFBEB",
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  espressoSteam.position.set(-2.65, 1.98, -4.9);
  espressoSteam.visible = false;
  root.add(espressoSteam);

  // POS Register + Tip Jar at Barista Bea Counter
  const posScreen = new three.Mesh(new three.BoxGeometry(0.42, 0.32, 0.06), mats.ironMat);
  posScreen.position.set(-1.15, 1.32, -4.72);
  posScreen.rotation.x = -0.22;
  root.add(posScreen);
  const counterProxy = makeProxy("counter", "shop-counter", 4.1, 2.3, 2.2, -1.9, 1.15, -5.2);
  root.add(counterProxy);
  interactables.push(counterProxy);

  // Curved Glass Artisan Bakery & Pastry Display Case (center-right of spine)
  const caseBase = new three.Mesh(new three.BoxGeometry(2.1, 0.14, 0.82), mats.walnutMat);
  caseBase.position.set(0.95, 1.19, -4.94);
  root.add(caseBase);
  const caseGlass = new three.Mesh(new three.BoxGeometry(2.04, 0.64, 0.76), mats.glassMat);
  caseGlass.position.set(0.95, 1.56, -4.94);
  root.add(caseGlass);
  const pastrySpecs: ReadonlyArray<[number, number, THREE.Material]> = [
    [0.25, 1.34, mats.pastryMat],
    [0.72, 1.34, mats.chocoMat],
    [1.18, 1.34, mats.matchaMat],
    [1.65, 1.34, mats.pastryMat],
  ];
  for (const [px, py, mat] of pastrySpecs) {
    const item = new three.Mesh(new three.SphereGeometry(0.13, 9, 7), mat);
    item.scale.set(1.25, 0.62, 0.9);
    item.position.set(px, py, -4.92);
    root.add(item);
  }
  const pastryProxy = makeProxy("experience", "starsbak-pastry-station", 2.25, 1.9, 1.6, 0.95, 1.05, -4.9);
  root.add(pastryProxy);
  interactables.push(pastryProxy);

  // Hand-Off Mobile Pickup Counter (x = 3.65, z = -4.94) + Glowing Ready Drink Tray!
  const pickupMat = new three.Mesh(new three.BoxGeometry(2.15, 0.04, 0.68), mats.sbGreenMat);
  pickupMat.position.set(3.65, 1.14, -4.86);
  root.add(pickupMat);
  const readyPickupTray = new three.Group();
  readyPickupTray.position.set(3.65, 1.17, -4.86);
  const readyBase = new three.Mesh(new three.BoxGeometry(0.62, 0.03, 0.42), mats.walnutMat);
  readyPickupTray.add(readyBase);
  const readyCup = new three.Mesh(new three.CylinderGeometry(0.068, 0.052, 0.21, 10), mats.whiteMat);
  readyCup.position.set(-0.1, 0.12, 0);
  readyPickupTray.add(readyCup);
  const readySleeve = new three.Mesh(new three.CylinderGeometry(0.066, 0.06, 0.075, 10), mats.sbGreenMat);
  readySleeve.position.set(-0.1, 0.12, 0);
  readyPickupTray.add(readySleeve);
  const readyPastry = new three.Mesh(new three.BoxGeometry(0.18, 0.08, 0.14), mats.pastryMat);
  readyPastry.position.set(0.14, 0.055, 0.02);
  readyPickupTray.add(readyPastry);
  const readyHalo = new three.Mesh(
    new three.TorusGeometry(0.36, 0.025, 8, 22),
    new three.MeshBasicMaterial({ color: "#4ADE80" }),
  );
  readyHalo.rotation.x = Math.PI * 0.5;
  readyHalo.position.y = 0.06;
  readyPickupTray.add(readyHalo);
  readyPickupTray.visible = false;
  root.add(readyPickupTray);

  const pickupProxy = makeProxy("experience", "starsbak-pickup-station", 2.4, 2.1, 1.75, 3.65, 1.1, -4.9);
  root.add(pickupProxy);
  interactables.push(pickupProxy);

  // Back Wall Flagship Signage: Circular Starsbak Emblem + Roast Menu Board + Hand-Off Screen
  const sbEmbTex = createCircularEmblemTexture(three, "starsbak", anisotropy);
  const sbDisc = new three.Mesh(
    new three.CircleGeometry(0.95, 28),
    new three.MeshStandardMaterial({
      map: sbEmbTex,
      emissive: "#FFFFFF",
      emissiveMap: sbEmbTex,
      emissiveIntensity: 0.34,
      roughness: 0.3,
    }),
  );
  sbDisc.position.set(-3.35, 3.02, -halfD + 0.14);
  root.add(sbDisc);

  const menuTex = createShopBoardTexture(three, {
    header: "STARSBAK RESERVE · HANDCRAFTED",
    rows: [
      ["Iced Spanish Latte", "₱195"],
      ["Caramel Macchiato", "₱210"],
      ["Matcha Cream Frappe", "₱205"],
      ["OT Cold Brew · Pastry", "₱185"],
    ],
    bg: "#15201B",
    headerBg: "#00704A",
    accent: "#D4A359",
    textColor: "#F8FAFC",
    anisotropy,
  });
  const menuBoard = makeFrontPanel(three, 4.5, 1.68, 0.12, menuTex, mats.walnutMat, 0.25);
  menuBoard.position.set(0.15, 3.05, -halfD + 0.14);
  root.add(menuBoard);

  const queueTex = createStarsbakQueueTexture(three, anisotropy);
  const queueBoard = makeFrontPanel(three, 2.75, 1.38, 0.12, queueTex, mats.ironMat, 0.32);
  queueBoard.position.set(4.15, 3.05, -halfD + 0.14);
  root.add(queueBoard);

  return {
    keeperPos,
    keeperRig,
    espressoStream,
    espressoSteam,
    readyPickupTray,
    readyHalo,
  };
}

/** Builds ceiling timber beams, brass pendants, instanced Edison bulbs, and warm café point lights. */
export function buildStarsbakCeilingAndLights(ctx: StarsbakBuildContext): void {
  const { three, roomW, wallH, root, balancedGroup, highGroup, mats, tmpDummy } = ctx;

  const beamGeo = new three.BoxGeometry(roomW - 0.4, 0.24, 0.26);
  for (const bz of [-3.2, 0.45, 3.8]) {
    const beam = new three.Mesh(beamGeo, mats.walnutMat);
    beam.position.set(0, wallH - 0.14, bz);
    balancedGroup.add(beam);
  }
  const cordGeo = new three.CylinderGeometry(0.015, 0.015, 1.15, 6);
  const domeGeo = new three.ConeGeometry(0.24, 0.22, 12);
  const bulbGeo = new three.SphereGeometry(0.075, 7, 6);
  const pendantPositions: ReadonlyArray<[number, number]> = [
    [-2.4, -4.9],
    [0.3, -4.9],
    [3.2, -4.9],
    [-1.1, 0.45],
    [1.1, 0.45],
  ];
  for (const [px, pz] of pendantPositions) {
    const cord = new three.Mesh(cordGeo, mats.ironMat);
    cord.position.set(px, 3.85, pz);
    balancedGroup.add(cord);
    const dome = new three.Mesh(domeGeo, mats.brassMat);
    dome.position.set(px, 3.24, pz);
    balancedGroup.add(dome);
  }

  // 16 Instanced Warm Edison & Pendant Bulbs in 1 single draw call (High tier!)
  const bulbInst = new three.InstancedMesh(bulbGeo, mats.warmGlowMat, 16);
  let bIdx = 0;
  for (const [px, pz] of pendantPositions) {
    tmpDummy.position.set(px, 3.12, pz);
    tmpDummy.rotation.set(0, 0, 0);
    tmpDummy.scale.setScalar(1);
    tmpDummy.updateMatrix();
    bulbInst.setMatrixAt(bIdx++, tmpDummy.matrix);
  }
  for (let i = 0; i < 11; i += 1) {
    tmpDummy.position.set(-7.2 + i * 1.44, 3.72 - Math.sin((i / 10) * Math.PI) * 0.28, -1.6);
    tmpDummy.updateMatrix();
    bulbInst.setMatrixAt(bIdx++, tmpDummy.matrix);
  }
  bulbInst.instanceMatrix.needsUpdate = true;
  highGroup.add(bulbInst);

  // Warm Layered Café Point Lights
  const mainLight = new three.PointLight("#FFE1B0", 1.75, 28, 1.05);
  mainLight.position.set(0, 4.05, 0.2);
  root.add(mainLight);
  const barLight = new three.PointLight("#FFD28A", 1.35, 18, 1.1);
  barLight.position.set(0.5, 3.4, -4.5);
  root.add(barLight);
}
