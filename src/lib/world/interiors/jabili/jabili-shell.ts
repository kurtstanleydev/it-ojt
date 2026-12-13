import type * as THREE from "three";
import {
  createFlagshipShopShell,
  FLAGSHIP_ROOM_D,
  FLAGSHIP_ROOM_W,
  type FlagshipShellResult,
} from "@/lib/world/interiors/shop-shell";
import {
  createCedarSlatTexture,
  createPlasterWallTexture,
} from "@/lib/world/three-textures";

export interface JabiliMaterials {
  wallMat: THREE.MeshLambertMaterial;
  cedarMat: THREE.MeshLambertMaterial;
  redMat: THREE.MeshLambertMaterial;
  deepRedMat: THREE.MeshLambertMaterial;
  yellowMat: THREE.MeshLambertMaterial;
  warmGoldMat: THREE.MeshLambertMaterial;
  crispyMat: THREE.MeshLambertMaterial;
  gravyMat: THREE.MeshLambertMaterial;
  oakMat: THREE.MeshLambertMaterial;
  darkWoodMat: THREE.MeshLambertMaterial;
  whiteMat: THREE.MeshLambertMaterial;
  creamMat: THREE.MeshLambertMaterial;
  darkMat: THREE.MeshLambertMaterial;
  griddleMat: THREE.MeshLambertMaterial;
  leafMat: THREE.MeshLambertMaterial;
  leafBrightMat: THREE.MeshLambertMaterial;
  pattyMat: THREE.MeshLambertMaterial;
  pinkMat: THREE.MeshLambertMaterial;
  oilGlowMat: THREE.MeshBasicMaterial;
  ovenGlowMat: THREE.MeshBasicMaterial;
  warmBulbMat: THREE.MeshBasicMaterial;
  ledGoldMat: THREE.MeshBasicMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshBasicMaterial;
}

export interface JabiliBuildContext {
  three: typeof THREE;
  anisotropy: number;
  roomW: number;
  roomD: number;
  wallH: number;
  halfW: number;
  halfD: number;
  dummy: THREE.Object3D;
  mats: JabiliMaterials;
  root: THREE.Group;
  balancedGroup: THREE.Group;
  highGroup: THREE.Group;
  floorMesh: THREE.Mesh;
  interactables: THREE.Object3D[];
  makeProxy: FlagshipShellResult["makeProxy"];
  addTropicalPlanter: (target: THREE.Group, px: number, pz: number) => void;
}

function createJabiliMaterials(
  three: typeof THREE,
  anisotropy: number,
): JabiliMaterials {
  return {
    wallMat: new three.MeshLambertMaterial({
      map: createPlasterWallTexture(three, "#FFF9F2", anisotropy),
    }),
    cedarMat: new three.MeshLambertMaterial({
      map: createCedarSlatTexture(three, anisotropy),
    }),
    redMat: new three.MeshLambertMaterial({ color: "#E11D2E" }),
    deepRedMat: new three.MeshLambertMaterial({ color: "#B91C1C" }),
    yellowMat: new three.MeshLambertMaterial({ color: "#FACC15" }),
    warmGoldMat: new three.MeshLambertMaterial({ color: "#D97706" }),
    crispyMat: new three.MeshLambertMaterial({ color: "#B45309" }),
    gravyMat: new three.MeshLambertMaterial({ color: "#92400E" }),
    oakMat: new three.MeshLambertMaterial({ color: "#C69060" }),
    darkWoodMat: new three.MeshLambertMaterial({ color: "#6E472B" }),
    whiteMat: new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    creamMat: new three.MeshLambertMaterial({ color: "#FFF8EC" }),
    darkMat: new three.MeshLambertMaterial({ color: "#1E293B" }),
    griddleMat: new three.MeshLambertMaterial({ color: "#27272A" }),
    leafMat: new three.MeshLambertMaterial({ color: "#15803D" }),
    leafBrightMat: new three.MeshLambertMaterial({ color: "#22C55E" }),
    pattyMat: new three.MeshLambertMaterial({ color: "#78350F" }),
    pinkMat: new three.MeshLambertMaterial({ color: "#FB7185" }),
    oilGlowMat: new three.MeshBasicMaterial({ color: "#F59E0B" }),
    ovenGlowMat: new three.MeshBasicMaterial({ color: "#FDBA74" }),
    warmBulbMat: new three.MeshBasicMaterial({ color: "#FFF7CC" }),
    ledGoldMat: new three.MeshBasicMaterial({ color: "#FEF08A" }),
    chromeMat: new three.MeshStandardMaterial({
      color: "#E2E8F0",
      metalness: 0.72,
      roughness: 0.22,
    }),
    glassMat: new three.MeshBasicMaterial({
      color: "#E0F2FE",
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    }),
  };
}

/**
 * Shared Modern-Tropical flagship shell, floor emblems, instanced oak wall slats,
 * entrance planters & twin warm-cream ceiling lights.
 */
export function createJabiliShellContext(
  three: typeof THREE,
  anisotropy: number,
): JabiliBuildContext {
  const dummy = new three.Object3D();
  const roomW = FLAGSHIP_ROOM_W;
  const roomD = FLAGSHIP_ROOM_D;
  const wallH = 4.1;
  const halfW = roomW * 0.5;
  const halfD = roomD * 0.5;

  const mats = createJabiliMaterials(three, anisotropy);
  const {
    wallMat,
    redMat,
    yellowMat,
    oakMat,
    darkWoodMat,
    whiteMat,
    darkMat,
    leafMat,
    leafBrightMat,
  } = mats;

  // 1 & 2. Shared Flagship Floor, Cutaway Walls, Crimson/Gold Portal & EXIT Mat
  const { root, balancedGroup, highGroup, floorMesh, interactables, makeProxy } =
    createFlagshipShopShell(three, {
      floorVariant: "jabili",
      floorEdgeMat: darkWoodMat,
      wallH,
      wallMat,
      wainscotMat: redMat,
      trimMat: yellowMat,
      trimY: 1.0,
      sillMat: redMat,
      portalColMat: redMat,
      portalHeaderMat: yellowMat,
      exitAccentHex: "#E11D2E",
      anisotropy,
    });

  // Subtle matte tile apron behind the open kitchen passes & welcome floor emblem
  const kitchenApron = new three.Mesh(new three.PlaneGeometry(18.0, 2.5), darkMat);
  kitchenApron.rotation.x = -Math.PI / 2;
  kitchenApron.position.set(0, 0.012, -5.45);
  root.add(kitchenApron);

  const floorCrestOuter = new three.Mesh(new three.CircleGeometry(0.82, 22), redMat);
  floorCrestOuter.rotation.x = -Math.PI / 2;
  floorCrestOuter.position.set(0, 0.016, -1.35);
  root.add(floorCrestOuter);
  const floorCrestInner = new three.Mesh(new three.CircleGeometry(0.62, 22), yellowMat);
  floorCrestInner.rotation.x = -Math.PI / 2;
  floorCrestInner.position.set(0, 0.02, -1.35);
  root.add(floorCrestInner);

  // Instanced Modern-Tropical Vertical Oak Wall Slats along West & East dining walls (1 draw call!)
  const wallSlatInst = new three.InstancedMesh(
    new three.BoxGeometry(0.07, 2.75, 0.12),
    oakMat,
    24,
  );
  let slatIdx = 0;
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 12; i += 1) {
      dummy.position.set(side * (halfW - 0.06), 2.45, -3.2 + i * 0.82);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      wallSlatInst.setMatrixAt(slatIdx, dummy.matrix);
      slatIdx += 1;
    }
  }
  wallSlatInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(wallSlatInst);

  // Helper: Potted Tropical Indoor Fiddle-Leaf Planter (shared geometries!)
  const potGeo = new three.CylinderGeometry(0.26, 0.21, 0.48, 10);
  const potBandGeo = new three.CylinderGeometry(0.265, 0.25, 0.09, 10);
  const stemGeo = new three.CylinderGeometry(0.032, 0.04, 0.65, 6);
  const frondGeo = new three.SphereGeometry(0.22, 8, 7);
  function addTropicalPlanter(target: THREE.Group, px: number, pz: number) {
    const pot = new three.Mesh(potGeo, whiteMat);
    pot.position.set(px, 0.24, pz);
    pot.castShadow = true;
    target.add(pot);
    const potBand = new three.Mesh(potBandGeo, redMat);
    potBand.position.set(px, 0.4, pz);
    target.add(potBand);
    const stem = new three.Mesh(stemGeo, darkWoodMat);
    stem.position.set(px, 0.72, pz);
    target.add(stem);
    for (const [ox, oy, oz, mat] of [
      [0, 1.12, 0, leafMat],
      [-0.18, 0.96, 0.12, leafBrightMat],
      [0.18, 0.98, -0.1, leafMat],
      [0.05, 0.88, 0.18, leafBrightMat],
    ] as const) {
      const f = new three.Mesh(frondGeo, mat);
      f.scale.set(1.1, 0.78, 0.85);
      f.position.set(px + ox, oy, pz + oz);
      target.add(f);
    }
  }

  const pBandGeo = new three.BoxGeometry(0.36, 0.24, 0.36);
  for (const side of [-1, 1] as const) {
    const pBand = new three.Mesh(pBandGeo, yellowMat);
    pBand.position.set(side * 1.78, 2.22, halfD + 0.06);
    root.add(pBand);
    addTropicalPlanter(root, side * 2.35, 5.55);
  }

  // Twin Bright Appetizing Warm-Cream Restaurant Ceiling Lights
  const keyLightL = new three.PointLight("#FFF6E6", 2.1, 34, 0.95);
  keyLightL.position.set(-4.4, 3.75, -0.3);
  const keyLightR = new three.PointLight("#FFF6E6", 2.1, 34, 0.95);
  keyLightR.position.set(4.4, 3.75, -0.3);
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
    root,
    balancedGroup,
    highGroup,
    floorMesh,
    interactables,
    makeProxy,
    addTropicalPlanter,
  };
}

/**
 * Overhead Modern-Tropical Architecture: Instanced Oak Ceiling Baffles,
 * Crimson Architectural Dome Pendants, Golden LED Cove Strips & Party Pennant Bunting.
 */
export function buildJabiliOverhead(ctx: JabiliBuildContext): void {
  const { three, dummy, halfW, halfD, balancedGroup, highGroup, mats } = ctx;
  const { oakMat, darkMat, redMat, yellowMat, warmBulbMat, ledGoldMat } = mats;

  // 11. OVERHEAD MODERN-TROPICAL ARCHITECTURE (Instanced Oak Ceiling Baffles, Crimson Pendants & LED Cove)
  const baffleInst = new three.InstancedMesh(
    new three.BoxGeometry(17.6, 0.16, 0.18),
    oakMat,
    6,
  );
  for (let b = 0; b < 6; b += 1) {
    dummy.position.set(0, 3.88, -4.4 + b * 1.9);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    baffleInst.setMatrixAt(b, dummy.matrix);
  }
  baffleInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(baffleInst);

  // High-tier Crimson Architectural Dome Pendants over Counter, Booths & Party Table!
  const rodGeo = new three.CylinderGeometry(0.024, 0.024, 0.85, 6);
  const shadeGeo = new three.ConeGeometry(0.42, 0.28, 14);
  const bulbGeo = new three.SphereGeometry(0.13, 8, 7);
  for (const [lx, lz] of [
    [-2.0, -4.95],
    [2.0, -4.95],
    [-7.4, -1.35],
    [-7.4, 1.85],
    [7.25, -1.15],
    [6.85, 2.85],
  ] as const) {
    const rod = new three.Mesh(rodGeo, darkMat);
    rod.position.set(lx, 3.55, lz);
    const shade = new three.Mesh(shadeGeo, redMat);
    shade.position.set(lx, 3.12, lz);
    const bulb = new three.Mesh(bulbGeo, warmBulbMat);
    bulb.position.set(lx, 2.98, lz);
    highGroup.add(rod, shade, bulb);
  }
  // Golden LED wall-wash strips + Party Zone festive pennant bunting (High tier)
  const ledN = new three.Mesh(new three.BoxGeometry(11.6, 0.07, 0.07), ledGoldMat);
  ledN.position.set(0, 3.68, -halfD + 0.14);
  const ledW = new three.Mesh(new three.BoxGeometry(0.07, 0.07, 6.2), ledGoldMat);
  ledW.position.set(-halfW + 0.14, 3.55, 0.4);
  const ledE = new three.Mesh(new three.BoxGeometry(0.07, 0.07, 6.2), ledGoldMat);
  ledE.position.set(halfW - 0.14, 3.55, 0.4);
  highGroup.add(ledN, ledW, ledE);

  const pennantGeo = new three.ConeGeometry(0.16, 0.28, 3);
  for (let p = 0; p < 7; p += 1) {
    const flag = new three.Mesh(pennantGeo, p % 2 === 0 ? redMat : yellowMat);
    flag.rotation.x = Math.PI;
    flag.position.set(5.1 + p * 0.56, 3.35 - Math.sin((p / 6) * Math.PI) * 0.24, 2.85);
    highGroup.add(flag);
  }
}
