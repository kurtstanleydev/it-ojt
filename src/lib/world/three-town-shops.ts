import type * as THREE from "three";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import {
  createCedarSlatTexture,
  createChalkboardTexture,
  createCircularEmblemTexture,
  createPlasterWallTexture,
  createRoofShingleTexture,
  createShopBoardTexture,
  createShopSignTexture,
  createSoftRadialTexture,
  createSoftRectShadowTexture,
} from "@/lib/world/three-textures";
import { createHitProxyKit, makeFrontSignBox } from "@/lib/world/three-utils";

export interface ThreeTownShopsHandles {
  interactables: THREE.Object3D[];
  shopWindowMats: THREE.MeshStandardMaterial[];
  shopGlowPoolMats: THREE.MeshBasicMaterial[];
  mascotBees: THREE.Object3D[];
  gymFanBlades: THREE.Object3D[];
  balancedDetailGroup: THREE.Group;
  highDetailGroup: THREE.Group;
}

interface SharedShopKit {
  bushMainGeo: THREE.SphereGeometry;
  bushSideGeo: THREE.SphereGeometry;
  berryGeo: THREE.SphereGeometry;
  tableTopGeo: THREE.CylinderGeometry;
  tableBaseGeo: THREE.CylinderGeometry;
  tableLegGeo: THREE.CylinderGeometry;
  umbrellaPoleGeo: THREE.CylinderGeometry;
  umbrellaCanopyGeo: THREE.ConeGeometry;
  umbrellaFinialGeo: THREE.SphereGeometry;
  chairSeatGeo: THREE.CylinderGeometry;
  chairLegGeo: THREE.CylinderGeometry;
  chairBackGeo: THREE.BoxGeometry;
  cupGeo: THREE.CylinderGeometry;
  glowPoolGeo: THREE.PlaneGeometry;
  matGeo: THREE.BoxGeometry;
  leafMat: THREE.MeshLambertMaterial;
  leafDarkMat: THREE.MeshLambertMaterial;
  creamMat: THREE.MeshLambertMaterial;
  whiteMat: THREE.MeshLambertMaterial;
  woodMat: THREE.MeshLambertMaterial;
  darkTrimMat: THREE.MeshLambertMaterial;
  coirMat: THREE.MeshLambertMaterial;
}

function addBush(
  three: typeof THREE,
  parent: THREE.Group,
  kit: SharedShopKit,
  x: number,
  z: number,
  berryMat: THREE.Material,
): void {
  const main = new three.Mesh(kit.bushMainGeo, kit.leafMat);
  main.position.set(x, 0.36, z);
  main.castShadow = true;
  parent.add(main);
  const side = new three.Mesh(kit.bushSideGeo, kit.leafDarkMat);
  side.position.set(x + 0.28, 0.25, z + 0.14);
  parent.add(side);
  const side2 = new three.Mesh(kit.bushSideGeo, kit.leafMat);
  side2.position.set(x - 0.24, 0.24, z - 0.1);
  parent.add(side2);
  for (const [bx, by, bz] of [
    [x - 0.14, 0.52, z + 0.32],
    [x + 0.16, 0.44, z + 0.36],
    [x + 0.02, 0.64, z + 0.16],
  ] as const) {
    const b = new three.Mesh(kit.berryGeo, berryMat);
    b.position.set(bx, by, bz);
    parent.add(b);
  }
}

function addPatioTable(
  three: typeof THREE,
  parent: THREE.Group,
  kit: SharedShopKit,
  x: number,
  z: number,
  canopyMat: THREE.Material,
  cupMat: THREE.Material,
  cupAccentMat?: THREE.Material,
): void {
  const base = new three.Mesh(kit.tableBaseGeo, kit.darkTrimMat);
  base.position.set(x, 0.05, z);
  parent.add(base);

  const leg = new three.Mesh(kit.tableLegGeo, kit.darkTrimMat);
  leg.position.set(x, 0.36, z);
  parent.add(leg);

  const top = new three.Mesh(kit.tableTopGeo, kit.whiteMat);
  top.position.set(x, 0.7, z);
  top.castShadow = true;
  parent.add(top);

  const pole = new three.Mesh(kit.umbrellaPoleGeo, kit.whiteMat);
  pole.position.set(x, 1.44, z);
  parent.add(pole);

  const canopy = new three.Mesh(kit.umbrellaCanopyGeo, canopyMat);
  canopy.position.set(x, 2.26, z);
  canopy.castShadow = true;
  parent.add(canopy);

  const finial = new three.Mesh(kit.umbrellaFinialGeo, kit.whiteMat);
  finial.position.set(x, 2.52, z);
  parent.add(finial);

  // Cute Chickenjoy bucket or Iced Latte cup prop on the table!
  const cup = new three.Mesh(kit.cupGeo, cupMat);
  cup.position.set(x + 0.2, 0.82, z + 0.12);
  parent.add(cup);
  if (cupAccentMat) {
    const band = new three.Mesh(
      new three.CylinderGeometry(0.084, 0.074, 0.055, 10),
      cupAccentMat,
    );
    band.position.set(x + 0.2, 0.83, z + 0.12);
    parent.add(band);
  }

  // Real sculpted bistro chairs with backrests facing the table!
  for (const dir of [-1, 1] as const) {
    const cx = x + dir * 0.78;
    const seat = new three.Mesh(kit.chairSeatGeo, canopyMat);
    seat.position.set(cx, 0.4, z);
    seat.castShadow = true;
    parent.add(seat);
    const cLeg = new three.Mesh(kit.chairLegGeo, kit.darkTrimMat);
    cLeg.position.set(cx, 0.2, z);
    parent.add(cLeg);
    const back = new three.Mesh(kit.chairBackGeo, canopyMat);
    back.position.set(cx + dir * 0.18, 0.64, z);
    back.rotation.z = -dir * 0.1;
    back.castShadow = true;
    parent.add(back);
  }
}

function addCleanWindow(
  three: typeof THREE,
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  glassMat: THREE.Material,
  frameMat: THREE.Material,
): void {
  const frame = new three.Mesh(new three.BoxGeometry(w + 0.18, h + 0.18, 0.12), frameMat);
  frame.position.set(x, y, z);
  parent.add(frame);

  const sill = new three.Mesh(new three.BoxGeometry(w + 0.28, 0.08, 0.22), frameMat);
  sill.position.set(x, y - h * 0.5 - 0.06, z + 0.04);
  parent.add(sill);

  const pane = new three.Mesh(new three.PlaneGeometry(w, h), glassMat);
  pane.position.set(x, y, z + 0.072);
  parent.add(pane);

  const vBar = new three.Mesh(new three.BoxGeometry(0.058, h, 0.05), frameMat);
  vBar.position.set(x, y, z + 0.098);
  parent.add(vBar);

  const hBar = new three.Mesh(new three.BoxGeometry(w, 0.058, 0.036), frameMat);
  hBar.position.set(x, y, z + 0.092);
  parent.add(hBar);
}

export function buildThreeTownShops(
  three: typeof THREE,
  parent: THREE.Object3D,
  anisotropy: number,
): ThreeTownShopsHandles {
  const proxyKit = createHitProxyKit(three);
  const makeHitProxy = (
    _three: typeof THREE,
    zoneId: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => proxyKit.create("interactKind", "zone", "interactId", zoneId, w, h, d, x, y, z);
  const interactables: THREE.Object3D[] = [];
  const shopWindowMats: THREE.MeshStandardMaterial[] = [];
  const shopGlowPoolMats: THREE.MeshBasicMaterial[] = [];
  const mascotBees: THREE.Object3D[] = [];
  const gymFanBlades: THREE.Object3D[] = [];
  const balancedDetailGroup = new three.Group();
  const highDetailGroup = new three.Group();
  parent.add(balancedDetailGroup, highDetailGroup);

  const kit: SharedShopKit = {
    bushMainGeo: new three.SphereGeometry(0.42, 10, 8),
    bushSideGeo: new three.SphereGeometry(0.28, 8, 7),
    berryGeo: new three.SphereGeometry(0.072, 6, 5),
    tableTopGeo: new three.CylinderGeometry(0.56, 0.56, 0.075, 16),
    tableBaseGeo: new three.CylinderGeometry(0.24, 0.28, 0.08, 12),
    tableLegGeo: new three.CylinderGeometry(0.048, 0.06, 0.64, 8),
    umbrellaPoleGeo: new three.CylinderGeometry(0.036, 0.036, 1.62, 8),
    umbrellaCanopyGeo: new three.ConeGeometry(1.12, 0.46, 10),
    umbrellaFinialGeo: new three.SphereGeometry(0.07, 7, 6),
    chairSeatGeo: new three.CylinderGeometry(0.22, 0.2, 0.07, 10),
    chairLegGeo: new three.CylinderGeometry(0.04, 0.14, 0.38, 8),
    chairBackGeo: new three.BoxGeometry(0.06, 0.42, 0.36),
    cupGeo: new three.CylinderGeometry(0.095, 0.075, 0.18, 10),
    glowPoolGeo: new three.PlaneGeometry(5.6, 3.4),
    matGeo: new three.BoxGeometry(1.36, 0.03, 0.68),
    leafMat: new three.MeshLambertMaterial({ color: "#4CAE5B" }),
    leafDarkMat: new three.MeshLambertMaterial({ color: "#3D944C" }),
    creamMat: new three.MeshLambertMaterial({ color: "#FFF8EC" }),
    whiteMat: new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    woodMat: new three.MeshLambertMaterial({ color: "#9E6B47" }),
    darkTrimMat: new three.MeshLambertMaterial({ color: "#1F2937" }),
    coirMat: new three.MeshLambertMaterial({ color: "#C68B59" }),
  };

  const warmPoolTex = createSoftRadialTexture(
    three,
    "rgba(255, 224, 150, 0.48)",
    "rgba(255, 224, 150, 0)",
  );
  const shopAoMat = new three.MeshBasicMaterial({
    map: createSoftRectShadowTexture(three),
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const whitePlasterMat = new three.MeshLambertMaterial({
    map: createPlasterWallTexture(three, "#FFFFFF", anisotropy),
  });
  const cedarSlatMat = new three.MeshLambertMaterial({
    map: createCedarSlatTexture(three, anisotropy),
  });
  const slateShingleMat = new three.MeshLambertMaterial({
    map: createRoofShingleTexture(three, "#2B3648", "#1E293B", anisotropy),
  });
  const chromeMat = new three.MeshStandardMaterial({
    color: "#E2E8F0",
    metalness: 0.72,
    roughness: 0.24,
  });

  function addShopGroundAo(group: THREE.Group, w: number, d: number): void {
    const ao = new three.Mesh(new three.PlaneGeometry(w, d), shopAoMat);
    ao.rotation.x = -Math.PI / 2;
    ao.position.set(0, 0.014, 0);
    group.add(ao);
  }

  function makeGlowWindow(color = "#FFE9B5", emissive = "#FFD073"): THREE.MeshStandardMaterial {
    const mat = new three.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: 0.55,
      roughness: 0.24,
    });
    shopWindowMats.push(mat);
    return mat;
  }

  function addPorchGlowPool(group: THREE.Group, zFront: number): void {
    const mat = new three.MeshBasicMaterial({
      map: warmPoolTex,
      transparent: true,
      opacity: 0.14,
      blending: three.AdditiveBlending,
      depthWrite: false,
    });
    shopGlowPoolMats.push(mat);
    const pool = new three.Mesh(kit.glowPoolGeo, mat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.044, zFront);
    group.add(pool);
  }

  // =========================================================================
  // 1. JABILI (Flagship PH Jollibee — Crimson Parapet, Winged Bee Statue & Drive-Thru!)
  // =========================================================================
  const jabX = to3dX(280);
  const jabZ = to3dZ(860);
  const jabili = new three.Group();
  jabili.position.set(jabX, 0, jabZ);

  const jabRedMat = new three.MeshLambertMaterial({ color: "#E11D2E" });
  const jabDeepRedMat = new three.MeshLambertMaterial({ color: "#B91C1C" });
  const jabYellowMat = new three.MeshLambertMaterial({ color: "#FACC15" });
  const jabStoneMat = new three.MeshLambertMaterial({ color: "#EFE8DC" });

  addShopGroundAo(jabili, 8.1, 6.7);
  const jabBase = new three.Mesh(new three.BoxGeometry(6.6, 0.16, 5.2), jabStoneMat);
  jabBase.position.y = 0.08;
  jabBase.receiveShadow = true;
  jabili.add(jabBase);

  const jabMat = new three.Mesh(kit.matGeo, jabRedMat);
  jabMat.position.set(0, 0.175, 2.48);
  jabili.add(jabMat);

  const jabBody = new three.Mesh(new three.BoxGeometry(5.9, 2.65, 4.35), whitePlasterMat);
  jabBody.position.y = 1.48;
  jabBody.castShadow = true;
  jabBody.receiveShadow = true;
  jabili.add(jabBody);

  // Corner Columns + Yellow Accent Vertical Strips
  const jabColGeo = new three.BoxGeometry(0.46, 2.75, 0.46);
  for (const [cx, cz] of [
    [-2.82, 2.04],
    [2.82, 2.04],
    [-2.82, -2.04],
    [2.82, -2.04],
  ] as const) {
    const col = new three.Mesh(jabColGeo, jabRedMat);
    col.position.set(cx, 1.54, cz);
    col.castShadow = true;
    jabili.add(col);
  }

  // Crimson Stepped Parapet Crown + Sunny Yellow Horizontal Fascia Ribbon
  const jabParapet = new three.Mesh(new three.BoxGeometry(6.35, 1.05, 4.82), jabRedMat);
  jabParapet.position.y = 3.32;
  jabParapet.castShadow = true;
  jabili.add(jabParapet);
  const jabCrownCenter = new three.Mesh(new three.BoxGeometry(3.8, 0.36, 4.92), jabRedMat);
  jabCrownCenter.position.y = 4.02;
  jabili.add(jabCrownCenter);
  const jabTopCap = new three.Mesh(new three.BoxGeometry(6.55, 0.18, 5.02), jabDeepRedMat);
  jabTopCap.position.y = 3.92;
  jabili.add(jabTopCap);
  const jabYellowRibbon = new three.Mesh(new three.BoxGeometry(6.5, 0.2, 4.96), jabYellowMat);
  jabYellowRibbon.position.y = 2.72;
  jabili.add(jabYellowRibbon);

  // Striped Red/White Cantilevered Entry Awning!
  const jabAwning = new three.Mesh(new three.BoxGeometry(4.9, 0.16, 1.1), jabRedMat);
  jabAwning.position.set(0, 2.34, 2.68);
  jabAwning.rotation.x = 0.15;
  jabAwning.castShadow = true;
  jabili.add(jabAwning);
  for (let s = -2; s <= 2; s += 1) {
    const stripe = new three.Mesh(
      new three.BoxGeometry(0.48, 0.18, 1.12),
      s % 2 === 0 ? kit.whiteMat : jabYellowMat,
    );
    stripe.position.set(s * 0.92, 2.345, 2.68);
    stripe.rotation.x = 0.15;
    jabili.add(stripe);
  }

  // Panoramic Front + Side + Rear Windows (360° polish!)
  const jabWinMat = makeGlowWindow("#FFF3C4", "#FDE047");
  addCleanWindow(three, jabili, -1.75, 1.24, 2.2, 1.52, 1.48, jabWinMat, jabRedMat);
  addCleanWindow(three, jabili, 1.75, 1.24, 2.2, 1.52, 1.48, jabWinMat, jabRedMat);
  const jabEastWin = new three.Group();
  jabEastWin.position.set(2.97, 1.32, 0);
  jabEastWin.rotation.y = Math.PI / 2;
  addCleanWindow(three, jabEastWin, 0, 0, 0, 2.2, 1.32, jabWinMat, jabRedMat);
  jabili.add(jabEastWin);
  const jabBackWin = new three.Group();
  jabBackWin.position.set(0, 1.38, -2.2);
  jabBackWin.rotation.y = Math.PI;
  addCleanWindow(three, jabBackWin, 0, 0, 0, 2.8, 1.24, jabWinMat, jabRedMat);
  jabili.add(jabBackWin);

  const jabDoorFrame = new three.Mesh(new three.BoxGeometry(1.3, 1.98, 0.14), jabRedMat);
  jabDoorFrame.position.set(0, 1.15, 2.21);
  jabili.add(jabDoorFrame);
  const jabDoorGlass = new three.Mesh(new three.PlaneGeometry(1.04, 1.7), jabWinMat);
  jabDoorGlass.position.set(0, 1.17, 2.295);
  jabili.add(jabDoorGlass);
  const jabDoorSplit = new three.Mesh(new three.BoxGeometry(0.05, 1.7, 0.04), jabRedMat);
  jabDoorSplit.position.set(0, 1.17, 2.315);
  jabili.add(jabDoorSplit);
  for (const hx of [-0.14, 0.14]) {
    const handle = new three.Mesh(new three.BoxGeometry(0.05, 0.38, 0.06), jabYellowMat);
    handle.position.set(hx, 1.08, 2.345);
    jabili.add(handle);
  }

  // Facade Sign + Glowing Circular Bee Emblem Medallion + High-tier Roof Spotlights!
  const jabSignTex = createShopSignTexture(three, {
    title: "JABILI",
    subtitle: "CHICKENJOY · SPAG · PIE",
    bg: "#E11D2E",
    border: "#FACC15",
    textColor: "#FFFFFF",
    anisotropy,
  });
  const jabSign = makeFrontSignBox(three, 3.4, 0.94, 0.18, jabSignTex, jabDeepRedMat, 0.34);
  jabSign.position.set(0, 3.34, 2.55);
  jabili.add(jabSign);

  const jabEmblemTex = createCircularEmblemTexture(three, "jabili", anisotropy);
  const jabEmblemDisc = new three.Mesh(
    new three.CircleGeometry(0.7, 26),
    new three.MeshStandardMaterial({
      map: jabEmblemTex,
      emissive: "#FFFFFF",
      emissiveMap: jabEmblemTex,
      emissiveIntensity: 0.28,
      roughness: 0.32,
    }),
  );
  jabEmblemDisc.position.set(0, 4.54, 2.57);
  jabili.add(jabEmblemDisc);
  const jabEmblemBack = new three.Mesh(
    new three.CylinderGeometry(0.72, 0.72, 0.15, 26),
    jabRedMat,
  );
  jabEmblemBack.rotation.x = Math.PI / 2;
  jabEmblemBack.position.set(0, 4.54, 2.48);
  jabili.add(jabEmblemBack);

  // High-tier roof spotlights illuminating the Jabili sign!
  for (const sx of [-1.2, 1.2]) {
    const spotArm = new three.Mesh(new three.BoxGeometry(0.06, 0.06, 0.48), kit.darkTrimMat);
    spotArm.position.set(jabX + sx, 3.92, jabZ + 2.74);
    highDetailGroup.add(spotArm);
    const lampHead = new three.Mesh(
      new three.SphereGeometry(0.09, 7, 6),
      new three.MeshBasicMaterial({ color: "#FEF08A" }),
    );
    lampHead.position.set(jabX + sx, 3.88, jabZ + 2.98);
    highDetailGroup.add(lampHead);
  }

  // Iconic Tall PH Jollibee Roadside Pylon Signpost with Stone Planter Base & Topper!
  const pylonBase = new three.Mesh(new three.BoxGeometry(0.78, 0.44, 0.78), jabStoneMat);
  pylonBase.position.set(3.55, 0.22, 2.2);
  jabili.add(pylonBase);
  const pylonPole = new three.Mesh(new three.CylinderGeometry(0.14, 0.18, 4.2, 12), jabYellowMat);
  pylonPole.position.set(3.55, 2.35, 2.2);
  pylonPole.castShadow = true;
  jabili.add(pylonPole);
  const pylonBox = makeFrontSignBox(three, 1.5, 0.98, 0.34, jabSignTex, jabRedMat, 0.4);
  pylonBox.position.set(3.55, 4.68, 2.2);
  pylonBox.castShadow = true;
  jabili.add(pylonBox);

  // Significantly Upgraded Standing 3D Jabili Bee Mascot (wings, striped tail, smiling mouth, 3-lobe chef hat!)
  const bee = new three.Group();
  bee.position.set(-1.35, 0.16, 2.95);
  const beeBase = new three.Mesh(new three.CylinderGeometry(0.48, 0.54, 0.14, 16), jabYellowMat);
  beeBase.position.y = 0.07;
  bee.add(beeBase);
  const beeTorso = new three.Mesh(new three.CylinderGeometry(0.24, 0.35, 0.56, 14), jabRedMat);
  beeTorso.position.y = 0.46;
  beeTorso.castShadow = true;
  bee.add(beeTorso);
  const beeBelly = new three.Mesh(new three.SphereGeometry(0.22, 10, 8), jabYellowMat);
  beeBelly.position.set(0, 0.44, 0.18);
  bee.add(beeBelly);
  // Striped bee tail & translucent wings behind torso!
  const beeTail = new three.Mesh(new three.SphereGeometry(0.18, 10, 8), jabYellowMat);
  beeTail.scale.set(0.95, 0.85, 1.3);
  beeTail.position.set(0, 0.36, -0.26);
  bee.add(beeTail);
  const eyeMat = new three.MeshLambertMaterial({ color: "#1E1B18" });
  const tailStripe = new three.Mesh(new three.TorusGeometry(0.15, 0.032, 6, 12), eyeMat);
  tailStripe.position.set(0, 0.36, -0.28);
  bee.add(tailStripe);
  const wingMat = new three.MeshBasicMaterial({
    color: "#FFFFFF",
    transparent: true,
    opacity: 0.78,
  });
  for (const wx of [-0.22, 0.22]) {
    const wing = new three.Mesh(new three.SphereGeometry(0.16, 8, 7), wingMat);
    wing.scale.set(1.25, 0.72, 0.25);
    wing.position.set(wx, 0.62, -0.25);
    wing.rotation.y = wx < 0 ? 0.35 : -0.35;
    bee.add(wing);
  }
  const beeHead = new three.Mesh(new three.SphereGeometry(0.32, 14, 12), jabYellowMat);
  beeHead.position.y = 0.98;
  beeHead.castShadow = true;
  bee.add(beeHead);
  const cheekMat = new three.MeshLambertMaterial({ color: "#FB7185" });
  const beeSmile = new three.Mesh(
    new three.TorusGeometry(0.085, 0.018, 6, 12, Math.PI),
    eyeMat,
  );
  beeSmile.rotation.z = Math.PI;
  beeSmile.position.set(0, 0.89, 0.295);
  bee.add(beeSmile);
  for (const ex of [-0.11, 0.11]) {
    const eye = new three.Mesh(new three.SphereGeometry(0.046, 8, 7), eyeMat);
    eye.position.set(ex, 1.02, 0.285);
    bee.add(eye);
    const cheek = new three.Mesh(new three.SphereGeometry(0.056, 7, 7), cheekMat);
    cheek.scale.set(1.1, 0.7, 0.5);
    cheek.position.set(ex * 1.6, 0.93, 0.265);
    bee.add(cheek);
    const ant = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.28, 6), eyeMat);
    ant.position.set(ex * 1.4, 1.34, 0.08);
    ant.rotation.z = ex < 0 ? 0.35 : -0.35;
    bee.add(ant);
    const bobble = new three.Mesh(new three.SphereGeometry(0.036, 7, 6), jabYellowMat);
    bobble.position.set(ex * 1.95, 1.46, 0.08);
    bee.add(bobble);
  }
  const beeChef = new three.Mesh(new three.CylinderGeometry(0.24, 0.27, 0.2, 14), kit.whiteMat);
  beeChef.position.y = 1.36;
  bee.add(beeChef);
  for (const [px, py, pz, pr] of [
    [0, 1.52, 0, 0.22],
    [-0.16, 1.46, 0, 0.16],
    [0.16, 1.46, 0, 0.16],
  ] as const) {
    const puff = new three.Mesh(new three.SphereGeometry(pr, 9, 8), kit.whiteMat);
    puff.position.set(px, py, pz);
    bee.add(puff);
  }
  const beeBow = new three.Mesh(new three.BoxGeometry(0.26, 0.11, 0.1), jabRedMat);
  beeBow.position.set(0, 0.7, 0.27);
  bee.add(beeBow);
  const beeArm = new three.Mesh(new three.CapsuleGeometry(0.075, 0.26, 5, 8), jabRedMat);
  beeArm.position.set(0.32, 0.7, 0.08);
  beeArm.rotation.z = -0.85;
  bee.add(beeArm);
  const beeGlove = new three.Mesh(new three.SphereGeometry(0.092, 8, 7), kit.whiteMat);
  beeGlove.position.set(0.47, 0.82, 0.1);
  bee.add(beeGlove);
  for (const sx of [-0.14, 0.14]) {
    const shoe = new three.Mesh(new three.SphereGeometry(0.115, 9, 7), jabRedMat);
    shoe.scale.set(1, 0.65, 1.38);
    shoe.position.set(sx, 0.18, 0.06);
    bee.add(shoe);
  }
  jabili.add(bee);
  mascotBees.push(bee);

  // Drive-Thru Side Canopy + Illuminated Drive-Thru Menu Board (Balanced/High) + Fast-Food Trash Bin!
  const dtCanopy = new three.Mesh(new three.BoxGeometry(1.55, 0.18, 2.3), jabRedMat);
  dtCanopy.position.set(-3.65, 2.38, -0.35);
  dtCanopy.castShadow = true;
  jabili.add(dtCanopy);
  const dtPost = new three.Mesh(new three.CylinderGeometry(0.09, 0.1, 2.35, 8), jabYellowMat);
  dtPost.position.set(-4.2, 1.18, -1.25);
  dtPost.castShadow = true;
  jabili.add(dtPost);
  const dtMenuTex = createShopBoardTexture(three, {
    header: "DRIVE-THRU MENU",
    rows: [
      ["2pc Chickenjoy", "₱165"],
      ["Jolly Spaghetti", "₱62"],
      ["Peach Mango Pie", "₱48"],
      ["Yumburger", "₱42"],
    ],
    bg: "#FFF8EC",
    headerBg: "#E11D2E",
    accent: "#F59E0B",
    textColor: "#1E293B",
    anisotropy,
  });
  const dtBoard = makeFrontSignBox(three, 1.4, 0.92, 0.14, dtMenuTex, jabRedMat, 0.35);
  dtBoard.position.set(jabX - 3.9, 1.45, jabZ + 0.95);
  dtBoard.rotation.y = Math.PI * 0.12;
  balancedDetailGroup.add(dtBoard);
  const dtBoardLeg = new three.Mesh(new three.CylinderGeometry(0.06, 0.08, 1.0, 8), jabDeepRedMat);
  dtBoardLeg.position.set(jabX - 3.9, 0.5, jabZ + 0.95);
  balancedDetailGroup.add(dtBoardLeg);

  const jabTrash = new three.Mesh(new three.BoxGeometry(0.54, 0.86, 0.48), jabRedMat);
  jabTrash.position.set(1.25, 0.5, 2.68);
  jabTrash.castShadow = true;
  jabili.add(jabTrash);
  const jabTrashTop = new three.Mesh(new three.BoxGeometry(0.58, 0.12, 0.52), jabYellowMat);
  jabTrashTop.position.set(1.25, 0.96, 2.68);
  jabili.add(jabTrashTop);

  addPatioTable(three, jabili, kit, -2.65, 3.25, jabRedMat, kit.whiteMat, jabRedMat);
  addPatioTable(three, jabili, kit, 2.35, 3.25, jabYellowMat, kit.whiteMat, jabRedMat);
  addBush(three, jabili, kit, -3.45, 1.8, jabYellowMat);
  addPorchGlowPool(jabili, 3.25);
  parent.add(jabili);

  const jabProxy = makeHitProxy(three, "jabili", 7.4, 5.2, 5.8, jabX + 0.3, 2.6, jabZ + 0.4);
  parent.add(jabProxy);
  interactables.push(jabProxy);

  // =========================================================================
  // 2. STARSBAK (Modern PH Starbucks — Cedar Louvers, Hand-Lettered Menu, Parked Bike & String Lights!)
  // =========================================================================
  const sbX = to3dX(1520);
  const sbZ = to3dZ(860);
  const starsbak = new three.Group();
  starsbak.position.set(sbX, 0, sbZ);

  const sbGreenMat = new three.MeshLambertMaterial({ color: "#00704A" });
  const sbDarkGreenMat = new three.MeshLambertMaterial({ color: "#064E3B" });
  const sbEspressoMat = new three.MeshLambertMaterial({ color: "#3B281E" });
  const sbDeckMat = new three.MeshLambertMaterial({ color: "#C6A482" });

  addShopGroundAo(starsbak, 8.2, 6.8);
  const sbBase = new three.Mesh(new three.BoxGeometry(6.7, 0.16, 5.3), sbDeckMat);
  sbBase.position.y = 0.08;
  sbBase.receiveShadow = true;
  starsbak.add(sbBase);

  const sbMat = new three.Mesh(kit.matGeo, sbDarkGreenMat);
  sbMat.position.set(0, 0.175, 2.5);
  starsbak.add(sbMat);

  const sbBody = new three.Mesh(new three.BoxGeometry(5.9, 2.68, 4.35), sbEspressoMat);
  sbBody.position.y = 1.5;
  sbBody.castShadow = true;
  sbBody.receiveShadow = true;
  starsbak.add(sbBody);

  // Architectural Vertical Cedar Louver Fins wrapping east corner (Balanced/High)!
  const finGeo = new three.BoxGeometry(0.12, 2.6, 0.24);
  for (let f = 0; f < 5; f += 1) {
    const fin = new three.Mesh(finGeo, cedarSlatMat);
    fin.position.set(sbX + 3.04, 1.5, sbZ - 1.4 + f * 0.7);
    fin.castShadow = true;
    balancedDetailGroup.add(fin);
  }

  const sbCedarFascia = new three.Mesh(new three.BoxGeometry(6.45, 0.74, 4.98), cedarSlatMat);
  sbCedarFascia.position.set(0, 3.16, 0.14);
  sbCedarFascia.castShadow = true;
  starsbak.add(sbCedarFascia);

  const sbRoofSlab = new three.Mesh(new three.BoxGeometry(6.8, 0.28, 5.5), kit.darkTrimMat);
  sbRoofSlab.position.set(0, 3.66, 0.25);
  sbRoofSlab.castShadow = true;
  starsbak.add(sbRoofSlab);

  const sbGreenRoofStrip = new three.Mesh(new three.BoxGeometry(6.86, 0.11, 5.56), sbGreenMat);
  sbGreenRoofStrip.position.set(0, 3.85, 0.25);
  starsbak.add(sbGreenRoofStrip);

  const sbAwning = new three.Mesh(new three.BoxGeometry(5.25, 0.16, 1.12), sbGreenMat);
  sbAwning.position.set(0, 2.34, 2.68);
  sbAwning.rotation.x = 0.18;
  sbAwning.castShadow = true;
  starsbak.add(sbAwning);

  const sbWinMat = makeGlowWindow("#FDE9C4", "#F59E0B");
  addCleanWindow(three, starsbak, -1.78, 1.24, 2.2, 1.56, 1.52, sbWinMat, kit.darkTrimMat);
  addCleanWindow(three, starsbak, 1.78, 1.24, 2.2, 1.56, 1.52, sbWinMat, kit.darkTrimMat);
  const sbWestWin = new three.Group();
  sbWestWin.position.set(-2.97, 1.32, 0);
  sbWestWin.rotation.y = -Math.PI / 2;
  addCleanWindow(three, sbWestWin, 0, 0, 0, 2.2, 1.36, sbWinMat, kit.darkTrimMat);
  starsbak.add(sbWestWin);
  const sbBackWin = new three.Group();
  sbBackWin.position.set(0, 1.38, -2.2);
  sbBackWin.rotation.y = Math.PI;
  addCleanWindow(three, sbBackWin, 0, 0, 0, 2.8, 1.28, sbWinMat, kit.darkTrimMat);
  starsbak.add(sbBackWin);

  const sbDoorFrame = new three.Mesh(new three.BoxGeometry(1.26, 1.98, 0.14), sbDarkGreenMat);
  sbDoorFrame.position.set(0, 1.15, 2.21);
  starsbak.add(sbDoorFrame);
  const sbDoorGlass = new three.Mesh(new three.PlaneGeometry(0.98, 1.68), sbWinMat);
  sbDoorGlass.position.set(0, 1.17, 2.295);
  starsbak.add(sbDoorGlass);

  // Iconic Circular Starsbak Medallion + Wordmark
  const sbEmblemTex = createCircularEmblemTexture(three, "starsbak", anisotropy);
  const sbMedallionBacking = new three.Mesh(
    new three.CylinderGeometry(0.78, 0.78, 0.14, 26),
    sbDarkGreenMat,
  );
  sbMedallionBacking.rotation.x = Math.PI / 2;
  sbMedallionBacking.position.set(-2.15, 3.54, 2.98);
  starsbak.add(sbMedallionBacking);
  const sbMedallionFace = new three.Mesh(
    new three.CircleGeometry(0.76, 26),
    new three.MeshStandardMaterial({
      map: sbEmblemTex,
      emissive: "#FFFFFF",
      emissiveMap: sbEmblemTex,
      emissiveIntensity: 0.28,
      roughness: 0.34,
    }),
  );
  sbMedallionFace.position.set(-2.15, 3.54, 3.07);
  starsbak.add(sbMedallionFace);

  const sbSignTex = createShopSignTexture(three, {
    title: "STARSBAK",
    subtitle: "COFFEE · FREE WI-FI",
    bg: "#1F2937",
    border: "#00704A",
    textColor: "#FFFFFF",
    anisotropy,
  });
  const sbSign = makeFrontSignBox(three, 3.4, 0.74, 0.16, sbSignTex, kit.darkTrimMat, 0.34);
  sbSign.position.set(0.65, 3.12, 2.75);
  starsbak.add(sbSign);

  // Hand-Lettered Sidewalk Chalkboard A-Frame Menu (with procedural chalk menu art!)
  const chalkTex = createChalkboardTexture(three, anisotropy);
  const chalk = makeFrontSignBox(three, 0.64, 0.9, 0.08, chalkTex, kit.woodMat, 0.14);
  chalk.position.set(1.08, 0.5, 2.92);
  chalk.rotation.x = -0.18;
  chalk.rotation.y = -0.22;
  chalk.castShadow = true;
  starsbak.add(chalk);

  // Cute Parked Mint Café Bicycle leaning by the West Sidewalk (Balanced/High)!
  const bike = new three.Group();
  bike.position.set(sbX - 3.65, 0, sbZ + 0.55);
  bike.rotation.y = 0.25;
  const wheelGeo = new three.TorusGeometry(0.28, 0.045, 7, 16);
  const bikeMintMat = new three.MeshLambertMaterial({ color: "#34D399" });
  for (const wz of [-0.46, 0.46]) {
    const wh = new three.Mesh(wheelGeo, kit.darkTrimMat);
    wh.rotation.y = Math.PI / 2;
    wh.position.set(0, 0.32, wz);
    bike.add(wh);
  }
  const bikeFrame = new three.Mesh(new three.BoxGeometry(0.06, 0.07, 0.88), bikeMintMat);
  bikeFrame.position.set(0, 0.56, 0);
  bike.add(bikeFrame);
  const bikeSeat = new three.Mesh(new three.BoxGeometry(0.16, 0.07, 0.22), kit.woodMat);
  bikeSeat.position.set(0, 0.76, -0.22);
  bike.add(bikeSeat);
  const bikeHandle = new three.Mesh(new three.BoxGeometry(0.46, 0.05, 0.05), chromeMat);
  bikeHandle.position.set(0, 0.82, 0.38);
  bike.add(bikeHandle);
  const bikeBasket = new three.Mesh(new three.BoxGeometry(0.26, 0.2, 0.22), kit.coirMat);
  bikeBasket.position.set(0, 0.74, 0.52);
  bike.add(bikeBasket);
  balancedDetailGroup.add(bike);

  // Cedar planter troughs flanking entrance
  for (const px of [-1.25, 1.72]) {
    const trough = new three.Mesh(new three.BoxGeometry(0.84, 0.42, 0.46), cedarSlatMat);
    trough.position.set(px, 0.28, 2.52);
    trough.castShadow = true;
    starsbak.add(trough);
    const hedge = new three.Mesh(new three.BoxGeometry(0.74, 0.36, 0.38), kit.leafMat);
    hedge.position.set(px, 0.62, 2.52);
    starsbak.add(hedge);
  }

  // High-tier warm patio fairy string lights + catenary wire under Starsbak canopy!
  const sbWire = new three.Mesh(new three.BoxGeometry(5.1, 0.025, 0.025), kit.darkTrimMat);
  sbWire.position.set(sbX, 2.66, sbZ + 2.98);
  highDetailGroup.add(sbWire);
  const sbStringMat = new three.MeshBasicMaterial({ color: "#FFE8A3" });
  const sbBulbGeo = new three.SphereGeometry(0.08, 7, 6);
  for (let i = 0; i < 6; i += 1) {
    const bx = sbX - 2.3 + i * 0.92;
    const bulb = new three.Mesh(sbBulbGeo, sbStringMat);
    bulb.position.set(bx, 2.6 - Math.sin((i / 5) * Math.PI) * 0.14, sbZ + 2.98);
    highDetailGroup.add(bulb);
  }

  addPatioTable(three, starsbak, kit, -2.55, 3.25, sbGreenMat, kit.whiteMat, sbGreenMat);
  addPatioTable(three, starsbak, kit, 2.55, 3.25, sbDarkGreenMat, kit.whiteMat, sbGreenMat);
  addBush(three, starsbak, kit, -3.4, 1.8, kit.whiteMat);
  addBush(three, starsbak, kit, 3.4, 1.8, sbGreenMat);
  addPorchGlowPool(starsbak, 3.25);
  parent.add(starsbak);

  const sbProxy = makeHitProxy(three, "starsbak", 7.0, 4.8, 5.8, sbX, 2.4, sbZ + 0.35);
  parent.add(sbProxy);
  interactables.push(sbProxy);

  // =========================================================================
  // 3. SEVEN EVELYN (Authentic PH 7-Eleven — O-G-R Bands, Recessed ATM, Giant Big Gulp & 360° Windows!)
  // =========================================================================
  const sevX = to3dX(1596);
  const sevZ = to3dZ(328);
  const seven = new three.Group();
  seven.position.set(sevX, 0, sevZ);

  const sevConcreteMat = new three.MeshLambertMaterial({ color: "#E2E8F0" });
  const sevOrangeMat = new three.MeshLambertMaterial({ color: "#F97316" });
  const sevGreenMat = new three.MeshLambertMaterial({ color: "#008163" });
  const sevRedMat = new three.MeshLambertMaterial({ color: "#EE2526" });

  addShopGroundAo(seven, 7.6, 6.4);
  const sevBase = new three.Mesh(new three.BoxGeometry(6.1, 0.16, 4.9), sevConcreteMat);
  sevBase.position.y = 0.08;
  sevBase.receiveShadow = true;
  seven.add(sevBase);

  const sevMat = new three.Mesh(kit.matGeo, sevGreenMat);
  sevMat.position.set(0, 0.175, 2.34);
  seven.add(sevMat);

  const sevBody = new three.Mesh(new three.BoxGeometry(5.4, 2.66, 4.05), whitePlasterMat);
  sevBody.position.y = 1.48;
  sevBody.castShadow = true;
  sevBody.receiveShadow = true;
  seven.add(sevBody);

  const sevParapetTop = new three.Mesh(new three.BoxGeometry(6.08, 0.42, 4.88), kit.whiteMat);
  sevParapetTop.position.set(0, 3.62, 0.22);
  sevParapetTop.castShadow = true;
  seven.add(sevParapetTop);

  for (const st of [
    { mat: sevOrangeMat, y: 3.31 },
    { mat: sevGreenMat, y: 3.1 },
    { mat: sevRedMat, y: 2.89 },
  ] as const) {
    const band = new three.Mesh(new three.BoxGeometry(6.04, 0.2, 4.84), st.mat);
    band.position.set(0, st.y, 0.22);
    band.castShadow = true;
    seven.add(band);
  }

  // High-tier glowing bright white under-canopy soffit LED strip!
  const sevLedStrip = new three.Mesh(
    new three.BoxGeometry(5.5, 0.06, 0.1),
    new three.MeshBasicMaterial({ color: "#ECFEFF" }),
  );
  sevLedStrip.position.set(sevX, 2.75, sevZ + 2.46);
  highDetailGroup.add(sevLedStrip);

  const sevWinMat = makeGlowWindow("#ECFEFF", "#CFFAFE");
  addCleanWindow(three, seven, -1.5, 1.24, 2.04, 1.72, 1.62, sevWinMat, kit.darkTrimMat);
  addCleanWindow(three, seven, 1.5, 1.24, 2.04, 1.72, 1.62, sevWinMat, kit.darkTrimMat);
  const sevSideWin = new three.Group();
  sevSideWin.position.set(-2.72, 1.32, 0);
  sevSideWin.rotation.y = -Math.PI / 2;
  addCleanWindow(three, sevSideWin, 0, 0, 0, 2.0, 1.34, sevWinMat, kit.darkTrimMat);
  seven.add(sevSideWin);

  for (const [sx, col] of [
    [-1.85, "#F97316"],
    [-1.15, "#38BDF8"],
    [1.15, "#FACC15"],
    [1.85, "#FB7185"],
  ] as const) {
    const aisleGlow = new three.Mesh(
      new three.BoxGeometry(0.45, 0.14, 0.016),
      new three.MeshBasicMaterial({ color: col }),
    );
    aisleGlow.position.set(sx, 0.72, 2.13);
    seven.add(aisleGlow);
  }

  const sevDoor = new three.Mesh(new three.BoxGeometry(1.14, 1.98, 0.14), sevGreenMat);
  sevDoor.position.set(0, 1.15, 2.06);
  seven.add(sevDoor);
  const sevDoorGlass = new three.Mesh(new three.PlaneGeometry(0.9, 1.7), sevWinMat);
  sevDoorGlass.position.set(0, 1.17, 2.145);
  seven.add(sevDoorGlass);
  const sevDoorSplit = new three.Mesh(new three.BoxGeometry(0.04, 1.7, 0.03), sevGreenMat);
  sevDoorSplit.position.set(0, 1.17, 2.165);
  seven.add(sevDoorSplit);

  const sevSignTex = createShopSignTexture(three, {
    title: "EVELYN",
    subtitle: "24/7 SISIG · SIOPAO · GULP",
    bg: "#FFFFFF",
    border: "#008163",
    textColor: "#EE2526",
    stripeColors: ["#F97316", "#008163", "#EE2526"],
    badgeNumber: "7",
    badgeBg: "#008163",
    anisotropy,
  });
  const sevSign = makeFrontSignBox(three, 3.88, 1.18, 0.2, sevSignTex, kit.whiteMat, 0.46);
  sevSign.position.set(0, 3.36, 2.8);
  seven.add(sevSign);

  // Upgraded Yellow Steel Outdoor Bench with Backrest + Giant Big Gulp Cup with Straw!
  const sevBench = new three.Mesh(new three.BoxGeometry(1.78, 0.1, 0.5), jabYellowMat);
  sevBench.position.set(-1.55, 0.42, 2.74);
  sevBench.castShadow = true;
  seven.add(sevBench);
  const sevBenchBack = new three.Mesh(new three.BoxGeometry(1.78, 0.34, 0.08), jabYellowMat);
  sevBenchBack.position.set(-1.55, 0.66, 2.52);
  seven.add(sevBenchBack);
  for (const lx of [-2.28, -0.82]) {
    const leg = new three.Mesh(new three.BoxGeometry(0.08, 0.42, 0.46), kit.darkTrimMat);
    leg.position.set(lx, 0.21, 2.74);
    seven.add(leg);
  }

  const gulpStandee = new three.Mesh(
    new three.CylinderGeometry(0.28, 0.2, 0.94, 14),
    new three.MeshLambertMaterial({ color: "#0EA5E9" }),
  );
  gulpStandee.position.set(1.85, 0.56, 2.7);
  gulpStandee.castShadow = true;
  seven.add(gulpStandee);
  const gulpBand = new three.Mesh(new three.CylinderGeometry(0.26, 0.23, 0.2, 14), sevRedMat);
  gulpBand.position.set(1.85, 0.64, 2.7);
  seven.add(gulpBand);
  const gulpLid = new three.Mesh(new three.CylinderGeometry(0.29, 0.29, 0.06, 14), kit.whiteMat);
  gulpLid.position.set(1.85, 1.05, 2.7);
  seven.add(gulpLid);
  const gulpStraw = new three.Mesh(new three.CylinderGeometry(0.032, 0.032, 0.44, 7), sevRedMat);
  gulpStraw.position.set(1.9, 1.24, 2.7);
  gulpStraw.rotation.z = -0.18;
  seven.add(gulpStraw);

  // Upgraded Recessed Blue Sidewalk ATM Kiosk with Hood, Keypad & Header!
  const atmBlueMat = new three.MeshLambertMaterial({ color: "#1D4ED8" });
  const atmBody = new three.Mesh(new three.BoxGeometry(0.72, 1.62, 0.52), atmBlueMat);
  atmBody.position.set(-2.55, 0.89, 2.26);
  atmBody.castShadow = true;
  seven.add(atmBody);
  const atmHood = new three.Mesh(new three.BoxGeometry(0.76, 0.14, 0.64), atmBlueMat);
  atmHood.position.set(-2.55, 1.66, 2.32);
  seven.add(atmHood);
  const atmScreen = new three.Mesh(
    new three.PlaneGeometry(0.46, 0.36),
    new three.MeshBasicMaterial({ color: "#7DD3FC" }),
  );
  atmScreen.position.set(-2.55, 1.24, 2.54);
  seven.add(atmScreen);
  const atmPad = new three.Mesh(new three.BoxGeometry(0.46, 0.08, 0.18), sevConcreteMat);
  atmPad.position.set(-2.55, 0.94, 2.54);
  seven.add(atmPad);

  const bollardGeo = new three.CylinderGeometry(0.075, 0.075, 0.66, 10);
  const bolStripeGeo = new three.CylinderGeometry(0.078, 0.078, 0.1, 10);
  for (const bx of [-0.72, 0.72]) {
    const bol = new three.Mesh(bollardGeo, sevOrangeMat);
    bol.position.set(bx, 0.36, 2.88);
    bol.castShadow = true;
    seven.add(bol);
    const st = new three.Mesh(bolStripeGeo, kit.whiteMat);
    st.position.set(sevX + bx, 0.56, sevZ + 2.88);
    highDetailGroup.add(st);
  }
  addBush(three, seven, kit, 3.05, 1.9, sevOrangeMat);
  addPorchGlowPool(seven, 2.95);
  parent.add(seven);

  const sevProxy = makeHitProxy(three, "seven-evelyn", 6.4, 4.8, 5.4, sevX, 2.4, sevZ + 0.3);
  parent.add(sevProxy);
  interactables.push(sevProxy);

  // =========================================================================
  // 4. MOBY GYM (Modern Industrial Fitness Club — Skylight, Trusses, Dumbbell Rack, Pull-Up & Punching Bag!)
  // =========================================================================
  const gymX = to3dX(204);
  const gymZ = to3dZ(328);
  const gym = new three.Group();
  gym.position.set(gymX, 0, gymZ);

  const gymSlateMat = new three.MeshLambertMaterial({ color: "#2D3748" });
  const gymRoofMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const gymConcreteMat = new three.MeshLambertMaterial({ color: "#CBD5E1" });
  const gymOrangeMat = new three.MeshLambertMaterial({ color: "#F97316" });

  addShopGroundAo(gym, 7.6, 6.4);
  const gymBase = new three.Mesh(new three.BoxGeometry(6.1, 0.16, 4.9), gymConcreteMat);
  gymBase.position.y = 0.08;
  gymBase.receiveShadow = true;
  gym.add(gymBase);

  const gymMat = new three.Mesh(kit.matGeo, gymRoofMat);
  gymMat.position.set(0, 0.175, 2.34);
  gym.add(gymMat);

  const gymBody = new three.Mesh(new three.BoxGeometry(5.4, 2.78, 4.1), gymSlateMat);
  gymBody.position.y = 1.55;
  gymBody.castShadow = true;
  gymBody.receiveShadow = true;
  gym.add(gymBody);

  // Lower concrete industrial wainscot plinth around gym base
  const gymWainscot = new three.Mesh(new three.BoxGeometry(5.52, 0.62, 4.22), gymConcreteMat);
  gymWainscot.position.y = 0.45;
  gym.add(gymWainscot);

  // Distinctive Slanted Modern Industrial Shingled Shed Roof + Clerestory Skylight!
  const gymRoofSlab = new three.Mesh(new three.BoxGeometry(6.16, 0.28, 5.0), slateShingleMat);
  gymRoofSlab.position.set(0, 3.4, 0.1);
  gymRoofSlab.rotation.x = -0.12;
  gymRoofSlab.castShadow = true;
  gym.add(gymRoofSlab);

  const gymOrangeBand = new three.Mesh(new three.BoxGeometry(6.2, 0.16, 0.16), gymOrangeMat);
  gymOrangeBand.position.set(0, 3.06, 2.58);
  gym.add(gymOrangeBand);

  // Industrial Steel Corner Columns (orange architectural truss accents!)
  for (const cx of [-2.74, 2.74]) {
    const col = new three.Mesh(new three.BoxGeometry(0.18, 2.86, 0.18), gymOrangeMat);
    col.position.set(cx, 1.6, 2.08);
    gym.add(col);
  }

  const gymWinMat = makeGlowWindow("#E0F2FE", "#7DD3FC");
  addCleanWindow(three, gym, -1.5, 1.32, 2.06, 1.72, 1.58, gymWinMat, gymRoofMat);
  addCleanWindow(three, gym, 1.5, 1.32, 2.06, 1.72, 1.58, gymWinMat, gymRoofMat);
  const gymSideWin = new three.Group();
  gymSideWin.position.set(2.72, 1.38, 0);
  gymSideWin.rotation.y = Math.PI / 2;
  addCleanWindow(three, gymSideWin, 0, 0, 0, 2.0, 1.34, gymWinMat, gymRoofMat);
  gym.add(gymSideWin);

  // Interior squat rack & barbell silhouettes
  const innerGearMat = new three.MeshLambertMaterial({ color: "#0F172A" });
  const squatPostGeo = new three.BoxGeometry(0.08, 0.95, 0.016);
  for (const qx of [-1.85, -1.15]) {
    const post = new three.Mesh(squatPostGeo, innerGearMat);
    post.position.set(qx, 1.0, 2.15);
    gym.add(post);
  }
  const innerBar = new three.Mesh(new three.BoxGeometry(0.95, 0.06, 0.016), gymOrangeMat);
  innerBar.position.set(-1.5, 1.36, 2.155);
  gym.add(innerBar);

  const gymDoor = new three.Mesh(new three.BoxGeometry(1.14, 1.98, 0.14), gymOrangeMat);
  gymDoor.position.set(0, 1.15, 2.08);
  gym.add(gymDoor);
  const gymDoorGlass = new three.Mesh(new three.PlaneGeometry(0.86, 1.68), gymWinMat);
  gymDoorGlass.position.set(0, 1.17, 2.165);
  gym.add(gymDoorGlass);

  // Sculptural 3D Chrome & Hex-Plate Roof Barbell on Twin Orange Stanchions!
  const plateMat = new three.MeshLambertMaterial({ color: "#0F172A" });
  const barbell = new three.Group();
  barbell.position.set(0, 4.35, 1.75);
  for (const sx of [-0.66, 0.66]) {
    const stanchion = new three.Mesh(new three.BoxGeometry(0.15, 0.98, 0.15), gymOrangeMat);
    stanchion.position.set(sx, -0.49, 0);
    barbell.add(stanchion);
  }
  const barRod = new three.Mesh(new three.CylinderGeometry(0.072, 0.072, 3.25, 10), chromeMat);
  barRod.rotation.z = Math.PI / 2;
  barbell.add(barRod);
  const bigPlateGeo = new three.CylinderGeometry(0.45, 0.45, 0.12, 16);
  const medPlateGeo = new three.CylinderGeometry(0.34, 0.34, 0.1, 16);
  for (const dir of [-1, 1]) {
    const collar = new three.Mesh(new three.CylinderGeometry(0.12, 0.12, 0.1, 10), chromeMat);
    collar.rotation.z = Math.PI / 2;
    collar.position.x = dir * 0.9;
    barbell.add(collar);
    const p1 = new three.Mesh(bigPlateGeo, plateMat);
    p1.rotation.z = Math.PI / 2;
    p1.position.x = dir * 1.08;
    barbell.add(p1);
    const p2 = new three.Mesh(medPlateGeo, gymOrangeMat);
    p2.rotation.z = Math.PI / 2;
    p2.position.x = dir * 1.26;
    barbell.add(p2);
  }
  gym.add(barbell);

  const gymSignTex = createShopSignTexture(three, {
    title: "MOBY GYM",
    subtitle: "24/7 STRENGTH · TURF · CARDIO",
    bg: "#1E293B",
    border: "#F97316",
    textColor: "#FFFFFF",
    anisotropy,
  });
  const gymSign = makeFrontSignBox(three, 3.65, 1.04, 0.18, gymSignTex, gymRoofMat, 0.34);
  gymSign.position.set(0, 3.46, 2.74);
  gym.add(gymSign);

  // Backlit Circular Moby Gym Barbell Crest beside entrance fascia
  const mobyExtEmblemTex = createCircularEmblemTexture(three, "moby-gym", anisotropy);
  const mobyExtBacking = new three.Mesh(
    new three.CylinderGeometry(0.5, 0.5, 0.12, 24),
    gymRoofMat,
  );
  mobyExtBacking.rotation.x = Math.PI / 2;
  mobyExtBacking.position.set(2.45, 3.46, 2.7);
  gym.add(mobyExtBacking);
  const mobyExtDisc = new three.Mesh(
    new three.CircleGeometry(0.48, 24),
    new three.MeshStandardMaterial({
      map: mobyExtEmblemTex,
      emissive: "#FFFFFF",
      emissiveMap: mobyExtEmblemTex,
      emissiveIntensity: 0.28,
      roughness: 0.32,
    }),
  );
  mobyExtDisc.position.set(2.45, 3.46, 2.77);
  gym.add(mobyExtDisc);

  // Outdoor Rubber Mat + 2-Tier Dumbbell Rack + Pull-Up Frame + Hanging Punching Bag (High)!
  const rubberMat = new three.Mesh(new three.BoxGeometry(1.5, 0.04, 0.78), gymRoofMat);
  rubberMat.position.set(-1.82, 0.04, 2.75);
  gym.add(rubberMat);
  const rackStand = new three.Mesh(new three.BoxGeometry(1.18, 0.56, 0.42), gymSlateMat);
  rackStand.position.set(-1.82, 0.34, 2.75);
  rackStand.castShadow = true;
  gym.add(rackStand);
  for (const dx of [-2.14, -1.82, -1.5]) {
    const dbBar = new three.Mesh(new three.CylinderGeometry(0.025, 0.025, 0.24, 6), chromeMat);
    dbBar.rotation.x = Math.PI / 2;
    dbBar.position.set(dx, 0.68, 2.75);
    gym.add(dbBar);
    for (const dz of [-0.1, 0.1]) {
      const hex = new three.Mesh(new three.CylinderGeometry(0.085, 0.085, 0.06, 6), gymOrangeMat);
      hex.rotation.x = Math.PI / 2;
      hex.position.set(dx, 0.68, 2.75 + dz);
      gym.add(hex);
    }
  }

  for (const px of [1.45, 2.45]) {
    const post = new three.Mesh(new three.CylinderGeometry(0.055, 0.06, 1.98, 9), gymRoofMat);
    post.position.set(px, 1.0, 2.74);
    post.castShadow = true;
    gym.add(post);
  }
  const pullBar = new three.Mesh(new three.CylinderGeometry(0.04, 0.04, 1.12, 8), chromeMat);
  pullBar.rotation.z = Math.PI / 2;
  pullBar.position.set(1.95, 1.92, 2.74);
  gym.add(pullBar);

  // High-tier Red Heavy Punching Bag hanging from the pull-up bar + Neon Trim!
  const bagChain = new three.Mesh(new three.CylinderGeometry(0.015, 0.015, 0.36, 6), chromeMat);
  bagChain.position.set(gymX + 1.95, 1.72, gymZ + 2.74);
  highDetailGroup.add(bagChain);
  const punchBag = new three.Mesh(
    new three.CapsuleGeometry(0.16, 0.62, 6, 10),
    new three.MeshLambertMaterial({ color: "#DC2626" }),
  );
  punchBag.position.set(gymX + 1.95, 1.18, gymZ + 2.74);
  punchBag.castShadow = true;
  highDetailGroup.add(punchBag);

  const gymNeon = new three.Mesh(
    new three.BoxGeometry(5.65, 0.075, 0.075),
    new three.MeshBasicMaterial({ color: "#FB923C" }),
  );
  gymNeon.position.set(gymX, 2.9, gymZ + 2.58);
  highDetailGroup.add(gymNeon);

  // Rooftop AC Condenser Unit with Protective Grille Ring & Spinning 4-Blade Fan!
  const hvacBox = new three.Mesh(new three.BoxGeometry(1.18, 0.56, 1.18), gymConcreteMat);
  hvacBox.position.set(-1.9, 3.85, -0.7);
  hvacBox.castShadow = true;
  gym.add(hvacBox);
  const fanRing = new three.Mesh(new three.TorusGeometry(0.42, 0.04, 7, 16), gymRoofMat);
  fanRing.rotation.x = Math.PI / 2;
  fanRing.position.set(-1.9, 4.15, -0.7);
  gym.add(fanRing);
  const fanHub = new three.Group();
  fanHub.position.set(-1.9, 4.16, -0.7);
  const bladeGeo = new three.BoxGeometry(0.76, 0.03, 0.14);
  const blade1 = new three.Mesh(bladeGeo, gymRoofMat);
  const blade2 = new three.Mesh(bladeGeo, gymRoofMat);
  blade2.rotation.y = Math.PI / 2;
  fanHub.add(blade1, blade2);
  gym.add(fanHub);
  gymFanBlades.push(fanHub);

  const skyBerry = new three.MeshLambertMaterial({ color: "#38BDF8" });
  addBush(three, gym, kit, -3.05, 1.9, skyBerry);
  addBush(three, gym, kit, 3.05, 1.9, gymOrangeMat);
  addPorchGlowPool(gym, 2.95);
  parent.add(gym);

  const gymProxy = makeHitProxy(three, "gym", 6.4, 4.9, 5.4, gymX, 2.45, gymZ + 0.3);
  parent.add(gymProxy);
  interactables.push(gymProxy);

  return {
    interactables,
    shopWindowMats,
    shopGlowPoolMats,
    mascotBees,
    gymFanBlades,
    balancedDetailGroup,
    highDetailGroup,
  };
}
