import type * as THREE from "three";
import {
  createFlagshipShopShell,
  FLAGSHIP_ROOM_D,
  FLAGSHIP_ROOM_W,
  type FlagshipShellResult,
} from "@/lib/world/interiors/shop-shell";
import {
  createThreeAvatarRig,
  type AvatarSharedKit,
  type ThreeAvatarRig,
} from "@/lib/world/three-avatar";
import {
  createCharcoalBrickTexture,
  createGymTimerTexture,
} from "@/lib/world/three-interior-textures";
import {
  createCedarSlatTexture,
  createCircularEmblemTexture,
  createShopBoardTexture,
} from "@/lib/world/three-textures";
import { makeFrontSignBox as makeFrontPanel } from "@/lib/world/three-utils";

export interface GymMaterials {
  brickWallMat: THREE.MeshLambertMaterial;
  wainscotMat: THREE.MeshLambertMaterial;
  steelDarkMat: THREE.MeshLambertMaterial;
  slateMat: THREE.MeshLambertMaterial;
  rubberMat: THREE.MeshLambertMaterial;
  orangeMat: THREE.MeshLambertMaterial;
  orangeBrightMat: THREE.MeshBasicMaterial;
  whiteMat: THREE.MeshLambertMaterial;
  oakMat: THREE.MeshLambertMaterial;
  cedarMat: THREE.MeshLambertMaterial;
  redPlateMat: THREE.MeshLambertMaterial;
  bluePlateMat: THREE.MeshLambertMaterial;
  tealMat: THREE.MeshLambertMaterial;
  leafMat: THREE.MeshLambertMaterial;
  screenGlowMat: THREE.MeshBasicMaterial;
  greenLedMat: THREE.MeshBasicMaterial;
  ledWhiteMat: THREE.MeshBasicMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  mirrorMat: THREE.MeshStandardMaterial;
}

export interface GymBuildContext {
  three: typeof THREE;
  anisotropy: number;
  roomW: number;
  roomD: number;
  wallH: number;
  halfW: number;
  halfD: number;
  dummy: THREE.Object3D;
  mats: GymMaterials;
  unitCableGeo: THREE.CylinderGeometry;
  root: THREE.Group;
  balancedGroup: THREE.Group;
  highGroup: THREE.Group;
  floorMesh: THREE.Mesh;
  interactables: THREE.Object3D[];
  makeProxy: FlagshipShellResult["makeProxy"];
}

export interface GymReceptionHandles {
  keeperPos: { x: number; z: number };
  keeperRig: ThreeAvatarRig;
}

function createGymMaterials(
  three: typeof THREE,
  anisotropy: number,
): GymMaterials {
  return {
    // Shared PBR-lite industrial materials (Lambert + selective Standard -> locked 60/120 FPS!)
    brickWallMat: new three.MeshLambertMaterial({
      map: createCharcoalBrickTexture(three, anisotropy),
    }),
    wainscotMat: new three.MeshLambertMaterial({ color: "#151C28" }),
    steelDarkMat: new three.MeshLambertMaterial({ color: "#18212F" }),
    slateMat: new three.MeshLambertMaterial({ color: "#273345" }),
    rubberMat: new three.MeshLambertMaterial({ color: "#111827" }),
    orangeMat: new three.MeshLambertMaterial({ color: "#F97316" }),
    orangeBrightMat: new three.MeshBasicMaterial({ color: "#FB923C" }),
    whiteMat: new three.MeshLambertMaterial({ color: "#F8FAFC" }),
    oakMat: new three.MeshLambertMaterial({ color: "#C69060" }),
    cedarMat: new three.MeshLambertMaterial({
      map: createCedarSlatTexture(three, anisotropy),
    }),
    redPlateMat: new three.MeshLambertMaterial({ color: "#DC2626" }),
    bluePlateMat: new three.MeshLambertMaterial({ color: "#2563EB" }),
    tealMat: new three.MeshLambertMaterial({ color: "#0D9488" }),
    leafMat: new three.MeshLambertMaterial({ color: "#2E8B57" }),
    screenGlowMat: new three.MeshBasicMaterial({ color: "#38BDF8" }),
    greenLedMat: new three.MeshBasicMaterial({ color: "#4ADE80" }),
    ledWhiteMat: new three.MeshBasicMaterial({ color: "#F8FAFC" }),
    chromeMat: new three.MeshStandardMaterial({
      color: "#E2E8F0",
      metalness: 0.72,
      roughness: 0.22,
    }),
    mirrorMat: new three.MeshStandardMaterial({
      color: "#CFE8F7",
      emissive: "#0284C7",
      emissiveIntensity: 0.14,
      metalness: 0.82,
      roughness: 0.1,
    }),
  };
}

/**
 * Shared industrial Moby Gym shell, steel wall columns, NFC turnstiles & ceiling key lights.
 */
export function createGymShellContext(
  three: typeof THREE,
  anisotropy: number,
): GymBuildContext {
  const dummy = new three.Object3D();
  const roomW = FLAGSHIP_ROOM_W;
  const roomD = FLAGSHIP_ROOM_D;
  const wallH = 4.1;
  const halfW = roomW * 0.5;
  const halfD = roomD * 0.5;

  const mats = createGymMaterials(three, anisotropy);
  const {
    brickWallMat,
    wainscotMat,
    steelDarkMat,
    slateMat,
    orangeMat,
    greenLedMat,
  } = mats;

  // Shared unit-length cable cylinder (reused by Cable Crossover lines & Concept2 Rower chain)
  const unitCableGeo = new three.CylinderGeometry(0.012, 0.012, 1, 6);
  unitCableGeo.rotateX(Math.PI / 2);
  unitCableGeo.translate(0, 0, 0.5);

  // 1 & 2. Shared Flagship Floor, Cutaway Brick Walls, Portal & EXIT Mat
  const { root, balancedGroup, highGroup, floorMesh, interactables, makeProxy } =
    createFlagshipShopShell(three, {
      floorVariant: "gym",
      floorEdgeMat: steelDarkMat,
      wallH,
      wallMat: brickWallMat,
      wainscotMat,
      trimMat: orangeMat,
      trimY: 0.98,
      sillMat: wainscotMat,
      portalColMat: orangeMat,
      portalHeaderMat: orangeMat,
      exitAccentHex: "#F97316",
      anisotropy,
    });

  // Structural Industrial Steel Wall Columns & NFC Turnstile Pillars (shared geometries!)
  const colGeo = new three.BoxGeometry(0.28, wallH, 0.28);
  for (const cx of [-4.1, 4.1]) {
    const c = new three.Mesh(colGeo, steelDarkMat);
    c.position.set(cx, wallH * 0.5, -halfD + 0.1);
    root.add(c);
  }
  for (const cz of [-2.8, 3.2]) {
    for (const side of [-1, 1] as const) {
      const c = new three.Mesh(colGeo, steelDarkMat);
      c.position.set(side * (halfW - 0.1), wallH * 0.5, cz);
      root.add(c);
    }
  }
  const turnGeo = new three.BoxGeometry(0.28, 0.95, 0.58);
  const tapGeo = new three.BoxGeometry(0.16, 0.04, 0.18);
  for (const side of [-1, 1] as const) {
    const turnBody = new three.Mesh(turnGeo, slateMat);
    turnBody.position.set(side * 1.85, 0.475, 5.45);
    turnBody.castShadow = true;
    root.add(turnBody);
    const tapPad = new three.Mesh(tapGeo, greenLedMat);
    tapPad.position.set(side * 1.85, 0.97, 5.56);
    root.add(tapPad);
  }

  // Twin Bright Warm-Neutral Gym Ceiling Key Lights (crisp illumination across all 18.4m!)
  const keyLightL = new three.PointLight("#FFF6E8", 2.2, 34, 0.95);
  keyLightL.position.set(-4.4, 3.75, -0.4);
  const keyLightR = new three.PointLight("#FFF6E8", 2.2, 34, 0.95);
  keyLightR.position.set(4.4, 3.75, -0.4);
  root.add(keyLightL, keyLightR);

  return {
    three,
    anisotropy,
    roomW,
    roomD,
    wallH,
    halfW,
    halfD,
    dummy,
    mats,
    unitCableGeo,
    root,
    balancedGroup,
    highGroup,
    floorMesh,
    interactables,
    makeProxy,
  };
}

/**
 * North-Center Reception & Protein Juice Bar + Coach Marcus + Moby Emblem + HIIT Timer.
 */
export function buildGymReception(
  ctx: GymBuildContext,
  avatarKit: AvatarSharedKit,
): GymReceptionHandles {
  const {
    three,
    anisotropy,
    halfD,
    mats,
    root,
    balancedGroup,
    interactables,
    makeProxy,
  } = ctx;
  const {
    steelDarkMat,
    slateMat,
    orangeMat,
    whiteMat,
    cedarMat,
    redPlateMat,
    bluePlateMat,
    screenGlowMat,
  } = mats;

  // 3. NORTH-CENTER: Reception & Protein Juice Bar + Coach Marcus + Moby Emblem + HIIT Timer
  const keeperPos = { x: 0, z: -5.85 };
  const keeperRig = createThreeAvatarRig(
    three,
    avatarKit,
    { shirtColor: "#F97316", skinColor: "#DDA982", accessory: "headphones" },
    { apronColor: "#1E293B", hideBackpack: true },
  );
  keeperRig.root.position.set(keeperPos.x, 0, keeperPos.z);
  root.add(keeperRig.root);

  const barBase = new three.Mesh(new three.BoxGeometry(5.4, 1.02, 0.96), cedarMat);
  barBase.position.set(0, 0.51, -4.95);
  barBase.castShadow = true;
  root.add(barBase);
  const barTop = new three.Mesh(new three.BoxGeometry(5.58, 0.1, 1.12), steelDarkMat);
  barTop.position.set(0, 1.06, -4.95);
  root.add(barTop);
  const barKick = new three.Mesh(new three.BoxGeometry(5.46, 0.14, 1.0), orangeMat);
  barKick.position.set(0, 0.12, -4.95);
  root.add(barKick);

  // POS Tablet, Commercial Smoothie Blender, Protein Tubs & Towel Stack
  const posStand = new three.Mesh(new three.BoxGeometry(0.42, 0.3, 0.24), slateMat);
  posStand.position.set(0.95, 1.26, -4.92);
  root.add(posStand);
  const posScr = new three.Mesh(new three.PlaneGeometry(0.34, 0.22), screenGlowMat);
  posScr.position.set(0.95, 1.3, -4.79);
  root.add(posScr);

  const blenderBase = new three.Mesh(new three.BoxGeometry(0.26, 0.22, 0.26), slateMat);
  blenderBase.position.set(-1.35, 1.22, -4.95);
  root.add(blenderBase);
  const blenderJar = new three.Mesh(
    new three.CylinderGeometry(0.11, 0.08, 0.34, 10),
    new three.MeshBasicMaterial({ color: "#E0F2FE", transparent: true, opacity: 0.55 }),
  );
  blenderJar.position.set(-1.35, 1.5, -4.95);
  root.add(blenderJar);

  const tubGeo = new three.CylinderGeometry(0.12, 0.12, 0.28, 12);
  for (const [tx, mat] of [
    [-2.25, orangeMat],
    [-1.92, bluePlateMat],
    [-1.62, redPlateMat],
  ] as const) {
    const tub = new three.Mesh(tubGeo, mat);
    tub.position.set(tx, 1.25, -5.0);
    balancedGroup.add(tub);
  }
  const towelStack = new three.Mesh(new three.BoxGeometry(0.55, 0.26, 0.4), whiteMat);
  towelStack.position.set(2.05, 1.24, -4.95);
  balancedGroup.add(towelStack);

  // Backlit Moby Gym Board, Circular Moby Barbell Emblem & Glowing Digital HIIT Wall Timer!
  const gymMenuTex = createShopBoardTexture(three, {
    header: "MOBY GYM · STRENGTH & FUEL",
    rows: [
      ["Barbell Bench Press", "+15 STR"],
      ["Incline Dumbbell Press", "+14 CHEST"],
      ["Prowler Sled Push", "+18 PWR"],
      ["Moby Whey Protein Shake", "+20 NRG"],
    ],
    bg: "#0F172A",
    headerBg: "#F97316",
    accent: "#FB923C",
    textColor: "#F8FAFC",
    anisotropy,
  });
  const gymBoard = makeFrontPanel(three, 4.5, 1.55, 0.14, gymMenuTex, orangeMat, 0.34);
  gymBoard.position.set(0, 2.58, -halfD + 0.12);
  root.add(gymBoard);

  const mobyEmblemTex = createCircularEmblemTexture(three, "moby-gym", anisotropy);
  const mobyDisc = new three.Mesh(
    new three.CircleGeometry(0.76, 26),
    new three.MeshStandardMaterial({
      map: mobyEmblemTex,
      emissive: "#FFFFFF",
      emissiveMap: mobyEmblemTex,
      emissiveIntensity: 0.32,
      roughness: 0.3,
    }),
  );
  mobyDisc.position.set(-3.15, 2.62, -halfD + 0.12);
  root.add(mobyDisc);

  const timerTex = createGymTimerTexture(three, anisotropy);
  const timerBoard = makeFrontPanel(three, 1.85, 0.68, 0.12, timerTex, slateMat, 0.55);
  timerBoard.position.set(3.2, 2.75, -halfD + 0.12);
  root.add(timerBoard);

  const counterProxy = makeProxy("counter", "shop-counter", 5.8, 2.4, 2.35, 0, 1.2, -5.2);
  root.add(counterProxy);
  interactables.push(counterProxy);

  return { keeperPos, keeperRig };
}

/**
 * Overhead Industrial Architecture: Steel Roof Trusses, Linear LED Bars,
 * Orange Neon Wall Strips & Twin Spinning HVLS Ceiling Fans.
 */
export function buildGymOverhead(ctx: GymBuildContext): THREE.Object3D[] {
  const { three, roomW, halfW, halfD, balancedGroup, highGroup, mats } = ctx;
  const { steelDarkMat, slateMat, orangeMat, orangeBrightMat, ledWhiteMat } = mats;
  const spinFans: THREE.Object3D[] = [];

  // 10. OVERHEAD INDUSTRIAL ARCHITECTURE (Steel Roof Trusses, Linear LED Bars, Neon & Twin HVLS Fans!)
  const trussGeo = new three.BoxGeometry(roomW, 0.22, 0.22);
  for (const tz of [-3.6, 0.2, 3.8]) {
    const truss = new three.Mesh(trussGeo, steelDarkMat);
    truss.position.set(0, 3.92, tz);
    balancedGroup.add(truss);
  }
  const ledBarGeo = new three.BoxGeometry(4.8, 0.07, 0.18);
  for (const [lx, lz] of [
    [-4.5, -2.0],
    [4.5, -2.0],
    [-4.5, 2.2],
    [4.5, 2.2],
  ] as const) {
    const bar = new three.Mesh(ledBarGeo, ledWhiteMat);
    bar.position.set(lx, 3.74, lz);
    highGroup.add(bar);
  }
  // High-tier glowing orange neon strips framing the West mirror & North/East walls!
  const neonW = new three.Mesh(new three.BoxGeometry(0.08, 0.08, 5.56), orangeBrightMat);
  neonW.position.set(-halfW + 0.14, 3.42, 0.5);
  const neonN = new three.Mesh(new three.BoxGeometry(10.5, 0.08, 0.08), orangeBrightMat);
  neonN.position.set(0, 3.68, -halfD + 0.14);
  const neonE = new three.Mesh(new three.BoxGeometry(0.08, 0.08, 5.4), orangeBrightMat);
  neonE.position.set(halfW - 0.14, 3.42, 1.2);
  highGroup.add(neonW, neonN, neonE);

  // Twin Spinning Industrial HVLS Ceiling Fans (High tier)
  const fanBladeGeo = new three.BoxGeometry(3.1, 0.04, 0.24);
  for (const fx of [-3.6, 3.6]) {
    const hub = new three.Group();
    hub.position.set(fx, 3.65, 0.2);
    const b1 = new three.Mesh(fanBladeGeo, slateMat);
    const b2 = new three.Mesh(fanBladeGeo, slateMat);
    b2.rotation.y = Math.PI / 2;
    const cap = new three.Mesh(new three.CylinderGeometry(0.18, 0.18, 0.12, 10), orangeMat);
    hub.add(b1, b2, cap);
    highGroup.add(hub);
    spinFans.push(hub);
  }

  return spinFans;
}
