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
  createShopFloorTileTexture,
} from "@/lib/world/three-interior-textures";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";
import { softBox } from "@/lib/world/model-geometry";
import {
  createCedarSlatTexture,
  createCircularEmblemTexture,
  createShopBoardTexture,
} from "@/lib/world/three-textures";
import { makeFrontSignBox as makeFrontPanel } from "@/lib/world/three-utils";

const PAVILION_EAST_X = 15.9;
const DIVIDER_X = 9.25;
const ARCH_HALF_Z = 2.2;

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

function createGymMaterials(three: typeof THREE, anisotropy: number): GymMaterials {
  return {
    // Shared PBR-lite industrial materials (Lambert + selective Standard -> locked 60/120 FPS!)
    brickWallMat: new three.MeshLambertMaterial({ map: createCharcoalBrickTexture(three, anisotropy) }),
    wainscotMat: new three.MeshLambertMaterial({ color: "#151C28" }),
    steelDarkMat: new three.MeshLambertMaterial({ color: "#18212F" }),
    slateMat: new three.MeshLambertMaterial({ color: "#273345" }),
    rubberMat: new three.MeshLambertMaterial({ color: "#111827" }),
    orangeMat: new three.MeshLambertMaterial({ color: "#F97316" }),
    orangeBrightMat: new three.MeshBasicMaterial({ color: "#FB923C" }),
    whiteMat: new three.MeshLambertMaterial({ color: "#F8FAFC" }),
    oakMat: new three.MeshLambertMaterial({ color: "#C69060" }),
    cedarMat: new three.MeshLambertMaterial({ map: createCedarSlatTexture(three, anisotropy) }),
    redPlateMat: new three.MeshLambertMaterial({ color: "#DC2626" }),
    bluePlateMat: new three.MeshLambertMaterial({ color: "#2563EB" }),
    tealMat: new three.MeshLambertMaterial({ color: "#0D9488" }),
    leafMat: new three.MeshLambertMaterial({ color: "#2E8B57" }),
    screenGlowMat: new three.MeshBasicMaterial({ color: "#38BDF8" }),
    greenLedMat: new three.MeshBasicMaterial({ color: "#4ADE80" }),
    ledWhiteMat: new three.MeshBasicMaterial({ color: "#F8FAFC" }),
    chromeMat: new three.MeshStandardMaterial({ color: "#E2E8F0", metalness: 0.72, roughness: 0.22 }),
    mirrorMat: new three.MeshStandardMaterial({
      color: "#CFE8F7", emissive: "#0284C7", emissiveIntensity: 0.14, metalness: 0.82, roughness: 0.1,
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
  const {
    root,
    balancedGroup,
    highGroup,
    floorMesh: baseFloorMesh,
    interactables,
    makeProxy,
  } = createFlagshipShopShell(three, {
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

  // Remove flagship East wall/wainscot/trim at x ≈ +9.2 so the East Boxing Pavilion opens seamlessly
  for (const child of [...root.children]) {
    if (child instanceof three.Mesh && child.position.x > halfW - 0.12 && Math.abs(child.position.z) < 0.01) {
      root.remove(child);
    }
  }

  const addBox = (
    w: number, h: number, d: number, mat: THREE.Material,
    x: number, y: number, z: number, receiveShadow = false,
  ) => {
    const m = new three.Mesh(new three.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (receiveShadow) m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // Replace base floor with ONE continuous deck (-9.2..15.9) so click-to-walk works across both wings!
  const totalW = halfW + PAVILION_EAST_X;
  const totalCenterX = (PAVILION_EAST_X - halfW) * 0.5;
  root.remove(baseFloorMesh);
  baseFloorMesh.geometry.dispose();
  if (Array.isArray(baseFloorMesh.material)) {
    const topMat = baseFloorMesh.material[2];
    if (topMat && "map" in topMat && topMat.map) (topMat.map as THREE.Texture).dispose();
    topMat?.dispose();
  }
  const expandedFloorTex = createShopFloorTileTexture(three, "gym", anisotropy, 12.3, 6.5);
  const floorMesh = new three.Mesh(new three.BoxGeometry(totalW, 0.2, roomD), [
    steelDarkMat, steelDarkMat, new three.MeshLambertMaterial({ map: expandedFloorTex }),
    steelDarkMat, steelDarkMat, steelDarkMat,
  ]);
  floorMesh.position.set(totalCenterX, -0.1, 0);
  floorMesh.receiveShadow = true;
  floorMesh.userData.isFloor = true;
  root.add(floorMesh);

  // East Boxing Pavilion Envelope (x: 9.2..15.9): North/East brick walls, trim & low South cutaway sill
  const pavW = PAVILION_EAST_X - halfW;
  const pavCenterX = (halfW + PAVILION_EAST_X) * 0.5;
  addBox(pavW + 0.28, wallH, 0.28, brickWallMat, pavCenterX + 0.14, wallH * 0.5, -halfD - 0.14, true);
  addBox(pavW, 0.96, 0.08, wainscotMat, pavCenterX, 0.48, -halfD + 0.04);
  addBox(pavW, 0.1, 0.12, orangeMat, pavCenterX, 0.98, -halfD + 0.06);
  addBox(0.28, wallH, roomD, brickWallMat, PAVILION_EAST_X + 0.14, wallH * 0.5, 0, true);
  addBox(0.08, 0.96, roomD - 0.06, wainscotMat, PAVILION_EAST_X - 0.04, 0.48, 0);
  addBox(0.12, 0.1, roomD - 0.06, orangeMat, PAVILION_EAST_X - 0.06, 0.98, 0);
  addBox(pavW, 0.26, 0.24, wainscotMat, pavCenterX, 0.13, halfD + 0.06);

  // Matte-Black Steel + Frosted-Glass Partition Wall at x = 9.25 with Wide Central Archway (z: -2.2..2.2)
  const glassMat = new three.MeshStandardMaterial({
    color: "#BAE6FD", transparent: true, opacity: 0.24, roughness: 0.24, metalness: 0.15,
  });
  const segLen = halfD - ARCH_HALF_Z;
  const partGeos = {
    base: new three.BoxGeometry(0.24, 0.96, segLen),
    trim: new three.BoxGeometry(0.28, 0.07, segLen),
    glass: new three.BoxGeometry(0.07, 2.18, segLen - 0.24),
    top: new three.BoxGeometry(0.24, 0.22, segLen),
    mullion: new three.BoxGeometry(0.18, wallH, 0.18),
  };
  for (const side of [-1, 1] as const) {
    const segZ = side * (ARCH_HALF_Z + segLen * 0.5);
    const items: ReadonlyArray<[THREE.BufferGeometry, THREE.Material, number, number]> = [
      [partGeos.base, steelDarkMat, 0.48, segZ],
      [partGeos.trim, orangeMat, 0.98, segZ],
      [partGeos.glass, glassMat, 2.08, segZ],
      [partGeos.top, steelDarkMat, 3.24, segZ],
      [partGeos.mullion, steelDarkMat, wallH * 0.5, side * ARCH_HALF_Z],
      [partGeos.mullion, steelDarkMat, wallH * 0.5, segZ],
    ];
    for (const [geo, mat, y, z] of items) {
      const m = new three.Mesh(geo, mat);
      m.position.set(DIVIDER_X, y, z);
      root.add(m);
    }
  }
  addBox(0.28, 0.86, ARCH_HALF_Z * 2 + 0.28, steelDarkMat, DIVIDER_X, 3.62, 0);

  const arenaBannerTex = makeCanvasTexture(three, 512, 112, (ctx) => {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, 512, 112);
    ctx.strokeStyle = "#F97316";
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, 502, 102);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#FACC15";
    ctx.font = "900 44px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText("BOXING ARENA", 256, 48);
    ctx.fillStyle = "#38BDF8";
    ctx.font = "800 18px ui-monospace, SFMono-Regular, monospace";
    ctx.fillText("1V1 CHAMPIONSHIP RING · STICK N MOVE", 256, 86);
  }, { anisotropy });
  const bannerBox = makeFrontPanel(three, 3.9, 0.72, 0.14, arenaBannerTex, orangeMat, 0.42);
  bannerBox.rotation.y = -Math.PI * 0.5;
  bannerBox.position.set(DIVIDER_X - 0.18, 3.58, 0);
  root.add(bannerBox);

  // Structural Industrial Steel Wall Columns & NFC Turnstile Pillars (flanking Fight Night banner!)
  const colGeo = new three.BoxGeometry(0.28, wallH, 0.28);
  for (const [cx, cz] of [[-4.1, -halfD + 0.1], [4.1, -halfD + 0.1], [9.85, -halfD + 0.1], [15.15, -halfD + 0.1], [-halfW + 0.1, -2.8], [-halfW + 0.1, 3.2], [PAVILION_EAST_X - 0.1, -2.8], [PAVILION_EAST_X - 0.1, 3.2]] as const) {
    const c = new three.Mesh(colGeo, steelDarkMat);
    c.position.set(cx, wallH * 0.5, cz);
    root.add(c);
  }
  const turnGeo = new three.BoxGeometry(0.28, 0.95, 0.58);
  const tapGeo = new three.BoxGeometry(0.16, 0.04, 0.18);
  for (const side of [-1, 1] as const) {
    const turnBody = new three.Mesh(turnGeo, slateMat);
    turnBody.position.set(side * 1.85, 0.475, 5.45);
    turnBody.castShadow = true;
    const tapPad = new three.Mesh(tapGeo, greenLedMat);
    tapPad.position.set(side * 1.85, 0.97, 5.56);
    root.add(turnBody, tapPad);
  }

  // Warm-Neutral Gym Ceiling Key Lights across Main Gym + East Boxing Pavilion
  for (const [lx, ly, lz, dist, inten] of [[-4.4, 3.75, -0.4, 34, 2.2], [4.4, 3.75, -0.4, 34, 2.2], [12.5, 3.85, -0.35, 22, 2.1]] as const) {
    const light = new three.PointLight("#FFF6E8", inten, dist, 0.95);
    light.position.set(lx, ly, lz);
    root.add(light);
  }

  return {
    three, anisotropy, roomW, roomD, wallH, halfW, halfD, dummy, mats,
    unitCableGeo, root, balancedGroup, highGroup, floorMesh, interactables, makeProxy,
  };
}

/** North-Center Reception & Protein Juice Bar + Coach Marcus + Moby Emblem + HIIT Timer. */
export function buildGymReception(ctx: GymBuildContext, avatarKit: AvatarSharedKit): GymReceptionHandles {
  const { three, anisotropy, halfD, mats, root, balancedGroup, interactables, makeProxy } = ctx;
  const { steelDarkMat, slateMat, orangeMat, whiteMat, cedarMat, redPlateMat, bluePlateMat, screenGlowMat } = mats;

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

  const barBase = new three.Mesh(softBox(three, 5.4, 1.02, 0.96, 0.04), cedarMat);
  barBase.position.set(0, 0.51, -4.95);
  barBase.castShadow = true;
  root.add(barBase);
  const barTop = new three.Mesh(softBox(three, 5.6, 0.11, 1.14, 0.03), steelDarkMat);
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
  const { three, halfW, halfD, balancedGroup, highGroup, mats } = ctx;
  const { steelDarkMat, slateMat, orangeMat, orangeBrightMat, ledWhiteMat } = mats;
  const spinFans: THREE.Object3D[] = [];
  const totalW = halfW + PAVILION_EAST_X;
  const totalCenterX = (PAVILION_EAST_X - halfW) * 0.5;

  // 10. OVERHEAD INDUSTRIAL ARCHITECTURE (Sightline-clear perimeter steel bulkheads, wall-wash LEDs & neon)
  const northBulkhead = new three.Mesh(new three.BoxGeometry(totalW, 0.24, 0.42), steelDarkMat);
  northBulkhead.position.set(totalCenterX, 3.96, -halfD + 0.22);
  const westBulkhead = new three.Mesh(new three.BoxGeometry(0.42, 0.24, ctx.roomD - 0.2), steelDarkMat);
  westBulkhead.position.set(-halfW + 0.22, 3.96, 0);
  const eastBulkhead = new three.Mesh(new three.BoxGeometry(0.42, 0.24, ctx.roomD - 0.2), steelDarkMat);
  eastBulkhead.position.set(PAVILION_EAST_X - 0.22, 3.96, 0);
  balancedGroup.add(northBulkhead, westBulkhead, eastBulkhead);

  // Recessed perimeter LED coves flush along North/West/East bulkheads (zero mid-room camera clutter!)
  const ledN = new three.Mesh(new three.BoxGeometry(10.2, 0.06, 0.14), ledWhiteMat);
  ledN.position.set(0, 3.82, -halfD + 0.34);
  const ledPavN = new three.Mesh(new three.BoxGeometry(4.8, 0.06, 0.14), ledWhiteMat);
  ledPavN.position.set(12.5, 3.82, -halfD + 0.34);
  const ledW = new three.Mesh(new three.BoxGeometry(0.14, 0.06, 8.6), ledWhiteMat);
  ledW.position.set(-halfW + 0.34, 3.82, 0.2);
  const ledE = new three.Mesh(new three.BoxGeometry(0.14, 0.06, 8.6), ledWhiteMat);
  ledE.position.set(PAVILION_EAST_X - 0.34, 3.82, 0.2);
  highGroup.add(ledN, ledPavN, ledW, ledE);

  // High-tier glowing orange neon strips framing West mirror, North wall & East Arena wall
  const neonW = new three.Mesh(new three.BoxGeometry(0.08, 0.08, 5.56), orangeBrightMat);
  neonW.position.set(-halfW + 0.14, 3.42, 0.5);
  const neonN = new three.Mesh(new three.BoxGeometry(10.5, 0.08, 0.08), orangeBrightMat);
  neonN.position.set(0, 3.68, -halfD + 0.14);
  const neonPavN = new three.Mesh(new three.BoxGeometry(5.2, 0.08, 0.08), orangeBrightMat);
  neonPavN.position.set(12.5, 3.48, -halfD + 0.14);
  const neonE = new three.Mesh(new three.BoxGeometry(0.08, 0.08, 5.4), orangeBrightMat);
  neonE.position.set(PAVILION_EAST_X - 0.14, 3.42, -0.2);
  highGroup.add(neonW, neonN, neonPavN, neonE);

  // Industrial HVLS Ceiling Fan tucked cleanly over South Turf Entrance (clear of lockers & signs)
  const fanBladeGeo = new three.BoxGeometry(2.3, 0.035, 0.2);
  const hub = new three.Group();
  hub.position.set(-1.2, 3.98, 4.6);
  const b1 = new three.Mesh(fanBladeGeo, slateMat);
  const b2 = new three.Mesh(fanBladeGeo, slateMat);
  b2.rotation.y = Math.PI / 2;
  const cap = new three.Mesh(new three.CylinderGeometry(0.16, 0.16, 0.12, 10), orangeMat);
  hub.add(b1, b2, cap);
  highGroup.add(hub);
  spinFans.push(hub);

  return spinFans;
}
