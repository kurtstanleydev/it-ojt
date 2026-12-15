import type * as THREE from "three";
import type { JabiliBuildContext } from "@/lib/world/interiors/jabili/jabili-shell";
import { softBox } from "@/lib/world/model-geometry";
import {
  createThreeAvatarRig,
  type AvatarSharedKit,
  type ThreeAvatarRig,
} from "@/lib/world/three-avatar";
import { createJabiliQueueTexture } from "@/lib/world/three-interior-textures";
import {
  createCircularEmblemTexture,
  createShopBoardTexture,
} from "@/lib/world/three-textures";
import { makeFrontSignBox as makeFrontPanel } from "@/lib/world/three-utils";

export interface JabiliCounterHandles {
  keeperPos: { x: number; z: number };
  keeperRig: ThreeAvatarRig;
  readyClaimTray: THREE.Group;
  rHalo: THREE.Mesh;
  fryBasketGroup: THREE.Group;
  pattyLeft: THREE.Mesh;
  pattyRight: THREE.Mesh;
}

/**
 * North-Center Order & Claim Counter + Chef Bee + Panoramic Menu Boards + Queue TV,
 * NW Open Kitchen Pass (Chickenjoy Deep Fryer + Peach Mango Pie Oven),
 * and NE Open Kitchen Pass (Yumburger Flat-Top Grill + Jolly Spag Vat + Sundae Bar).
 */
export function buildJabiliCounterAndKitchen(
  ctx: JabiliBuildContext,
  avatarKit: AvatarSharedKit,
): JabiliCounterHandles {
  const {
    three,
    anisotropy,
    halfD,
    dummy,
    mats,
    root,
    balancedGroup,
    highGroup,
    interactables,
    makeProxy,
  } = ctx;
  const {
    cedarMat,
    redMat,
    deepRedMat,
    yellowMat,
    warmGoldMat,
    crispyMat,
    whiteMat,
    darkMat,
    griddleMat,
    pattyMat,
    oilGlowMat,
    ovenGlowMat,
    warmBulbMat,
    ledGoldMat,
    chromeMat,
    glassMat,
  } = mats;

  // 3. NORTH-CENTER: Order & Claim Counter + Chef Bee + Panoramic Digital Menu Boards + Queue TV
  const keeperPos = { x: 0, z: -5.85 };
  const keeperRig = createThreeAvatarRig(
    three,
    avatarKit,
    { shirtColor: "#E11D2E", skinColor: "#F5D0B5", accessory: "cap" },
    { apronColor: "#FACC15", hideBackpack: true, staticStyle: true },
  );
  keeperRig.root.position.set(keeperPos.x, 0, keeperPos.z);
  root.add(keeperRig.root);

  const counterBase = new three.Mesh(softBox(three, 6.2, 1.0, 1.0, 0.04), redMat);
  counterBase.position.set(0, 0.5, -4.95);
  counterBase.castShadow = true;
  root.add(counterBase);
  const counterTop = new three.Mesh(softBox(three, 6.4, 0.11, 1.18, 0.03), whiteMat);
  counterTop.position.set(0, 1.05, -4.95);
  root.add(counterTop);
  const counterRibbon = new three.Mesh(new three.BoxGeometry(6.28, 0.14, 1.04), yellowMat);
  counterRibbon.position.set(0, 0.86, -4.95);
  root.add(counterRibbon);
  const counterWoodFront = new three.Mesh(new three.BoxGeometry(5.6, 0.56, 0.06), cedarMat);
  counterWoodFront.position.set(0, 0.42, -4.43);
  balancedGroup.add(counterWoodFront);

  // Twin POS Cash Registers + Acrylic Order Divider + Soda Fountain
  for (const rx of [-1.25, 1.25]) {
    const reg = new three.Mesh(new three.BoxGeometry(0.5, 0.34, 0.38), darkMat);
    reg.position.set(rx, 1.27, -4.95);
    root.add(reg);
    const scr = new three.Mesh(new three.PlaneGeometry(0.4, 0.22), ledGoldMat);
    scr.position.set(rx, 1.31, -4.75);
    root.add(scr);
  }
  const sneezeGlass = new three.Mesh(new three.BoxGeometry(1.5, 0.42, 0.06), glassMat);
  sneezeGlass.position.set(0, 1.32, -4.58);
  balancedGroup.add(sneezeGlass);

  // Display Chickenjoy Buckets on Left Counter (Instanced!) + Soda Tower on Right
  const bucketInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.17, 0.13, 0.28, 12),
    whiteMat,
    4,
  );
  const bucketBandInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.175, 0.15, 0.1, 12),
    redMat,
    4,
  );
  const bucketPositions: ReadonlyArray<[number, number, number]> = [
    [-2.55, 1.24, -4.92],
    [-2.12, 1.24, -4.92],
    [-4.95, 1.22, -5.22],
    [-4.52, 1.22, -5.22],
  ];
  bucketPositions.forEach(([bx, by, bz], idx) => {
    dummy.position.set(bx, by, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bucketInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(bx, by + 0.02, bz);
    dummy.updateMatrix();
    bucketBandInst.setMatrixAt(idx, dummy.matrix);
  });
  bucketInst.instanceMatrix.needsUpdate = true;
  bucketBandInst.instanceMatrix.needsUpdate = true;
  root.add(bucketInst, bucketBandInst);

  const sodaTower = new three.Mesh(new three.BoxGeometry(0.84, 0.78, 0.56), darkMat);
  sodaTower.position.set(2.45, 1.49, -4.98);
  root.add(sodaTower);
  const sodaBadge = new three.Mesh(new three.BoxGeometry(0.76, 0.22, 0.06), redMat);
  sodaBadge.position.set(2.45, 1.72, -4.68);
  root.add(sodaBadge);

  // Backlit Panoramic Menu Board + Circular Smiling Bee Medallion + Live Order Queue TV!
  const menuTex = createShopBoardTexture(three, {
    header: "JABILI · BIDA ANG OJT",
    rows: [
      ["2pc Chickenjoy + Gravy", "₱165"],
      ["Jolly Spaghetti Solo", "₱62"],
      ["Peach Mango Pie", "₱48"],
      ["Yumburger + Coke Float", "₱95"],
    ],
    bg: "#FFF8EC",
    headerBg: "#E11D2E",
    accent: "#E11D2E",
    textColor: "#1E293B",
    anisotropy,
  });
  const menuBoard = makeFrontPanel(three, 4.6, 1.56, 0.14, menuTex, redMat, 0.34);
  menuBoard.position.set(0, 2.58, -halfD + 0.12);
  root.add(menuBoard);

  const beeEmbTex = createCircularEmblemTexture(three, "jabili", anisotropy);
  const beeDisc = new three.Mesh(
    new three.CircleGeometry(0.76, 26),
    new three.MeshStandardMaterial({
      map: beeEmbTex,
      emissive: "#FFFFFF",
      emissiveMap: beeEmbTex,
      emissiveIntensity: 0.28,
      roughness: 0.32,
    }),
  );
  beeDisc.position.set(-3.25, 2.62, -halfD + 0.12);
  root.add(beeDisc);

  const queueTex = createJabiliQueueTexture(three, anisotropy);
  const queueBoard = makeFrontPanel(three, 2.05, 1.02, 0.12, queueTex, darkMat, 0.45);
  queueBoard.position.set(3.45, 2.68, -halfD + 0.12);
  root.add(queueBoard);

  const counterProxy = makeProxy("counter", "shop-counter", 4.1, 2.4, 2.35, -0.95, 1.2, -5.2);
  root.add(counterProxy);
  interactables.push(counterProxy);

  // Right Claim Counter Ready Tray (appears visibly when your kiosk/counter order is ready to claim!)
  const readyClaimTray = new three.Group();
  readyClaimTray.position.set(1.82, 1.12, -4.68);
  const rTrayBase = new three.Mesh(new three.BoxGeometry(0.62, 0.04, 0.44), redMat);
  readyClaimTray.add(rTrayBase);
  const rBucket = new three.Mesh(new three.CylinderGeometry(0.11, 0.085, 0.2, 12), whiteMat);
  rBucket.position.set(-0.14, 0.12, 0);
  readyClaimTray.add(rBucket);
  const rBand = new three.Mesh(new three.CylinderGeometry(0.114, 0.095, 0.08, 12), redMat);
  rBand.position.set(-0.14, 0.13, 0);
  readyClaimTray.add(rBand);
  const rChkn = new three.Mesh(new three.SphereGeometry(0.085, 8, 6), crispyMat);
  rChkn.position.set(-0.14, 0.24, 0);
  readyClaimTray.add(rChkn);
  const rDrink = new three.Mesh(new three.CylinderGeometry(0.055, 0.042, 0.19, 10), yellowMat);
  rDrink.position.set(0.16, 0.12, -0.05);
  readyClaimTray.add(rDrink);
  const rHalo = new three.Mesh(
    new three.RingGeometry(0.36, 0.44, 20),
    new three.MeshBasicMaterial({ color: "#4ADE80", side: three.DoubleSide }),
  );
  rHalo.rotation.x = -Math.PI / 2;
  rHalo.position.y = 0.015;
  readyClaimTray.add(rHalo);
  readyClaimTray.visible = false;
  root.add(readyClaimTray);

  const claimProxy = makeProxy("experience", "jabili-claim-station", 2.35, 2.3, 2.2, 1.95, 1.15, -5.05);
  root.add(claimProxy);
  interactables.push(claimProxy);

  // 4. NORTH-WEST: Open Kitchen Pass — Chickenjoy Deep Fryer + Peach Mango Pie Oven + Bucket Warmer
  const nwCounter = new three.Mesh(new three.BoxGeometry(4.65, 1.0, 1.25), chromeMat);
  nwCounter.position.set(-6.45, 0.5, -5.45);
  nwCounter.castShadow = true;
  root.add(nwCounter);
  const nwFrontStrip = new three.Mesh(new three.BoxGeometry(4.68, 0.18, 0.06), redMat);
  nwFrontStrip.position.set(-6.45, 0.86, -4.81);
  root.add(nwFrontStrip);
  // Stainless Commercial Exhaust Hood over Fryer & Oven
  const nwHood = new three.Mesh(new three.BoxGeometry(4.5, 0.62, 1.38), chromeMat);
  nwHood.position.set(-6.45, 2.95, -5.5);
  root.add(nwHood);
  const nwHoodLight = new three.Mesh(new three.BoxGeometry(3.8, 0.06, 0.2), warmBulbMat);
  nwHoodLight.position.set(-6.45, 2.62, -5.35);
  highGroup.add(nwHoodLight);

  // Deep Fryer Vat + Animated 3D Chrome Fry Basket filled with Crispy Chickenjoy!
  const fryerRim = new three.Mesh(new three.BoxGeometry(1.42, 0.12, 0.96), darkMat);
  fryerRim.position.set(-6.35, 1.04, -5.35);
  root.add(fryerRim);
  const oilSurface = new three.Mesh(new three.PlaneGeometry(1.22, 0.76), oilGlowMat);
  oilSurface.rotation.x = -Math.PI / 2;
  oilSurface.position.set(-6.35, 1.11, -5.35);
  root.add(oilSurface);

  const fryBasketGroup = new three.Group();
  fryBasketGroup.position.set(-6.35, 1.16, -5.32);
  const basketCage = new three.Mesh(new three.BoxGeometry(0.68, 0.24, 0.52), chromeMat);
  fryBasketGroup.add(basketCage);
  const basketHandle = new three.Mesh(new three.BoxGeometry(0.06, 0.05, 0.58), redMat);
  basketHandle.position.set(0, 0.14, 0.44);
  basketHandle.rotation.x = -0.25;
  fryBasketGroup.add(basketHandle);
  const drumGeo = new three.SphereGeometry(0.095, 9, 7);
  for (const [dx, dz] of [
    [-0.16, -0.08],
    [0.14, -0.06],
    [-0.08, 0.12],
    [0.16, 0.1],
  ] as const) {
    const chkn = new three.Mesh(drumGeo, crispyMat);
    chkn.scale.set(1.25, 0.82, 0.92);
    chkn.position.set(dx, 0.12, dz);
    fryBasketGroup.add(chkn);
  }
  root.add(fryBasketGroup);

  // Peach Mango Pie Deck Oven (-8.15, -5.45) with Glowing Amber Window & Golden Pies!
  const pieOven = new three.Mesh(new three.BoxGeometry(1.06, 0.96, 0.92), deepRedMat);
  pieOven.position.set(-8.15, 1.48, -5.45);
  pieOven.castShadow = true;
  root.add(pieOven);
  const pieWindow = new three.Mesh(new three.PlaneGeometry(0.76, 0.44), ovenGlowMat);
  pieWindow.position.set(-8.15, 1.54, -4.98);
  root.add(pieWindow);
  for (const px of [-8.36, -8.15, -7.94]) {
    const pie = new three.Mesh(new three.BoxGeometry(0.14, 0.08, 0.12), warmGoldMat);
    pie.position.set(px, 1.42, -5.06);
    balancedGroup.add(pie);
  }

  const fryerProxy = makeProxy("experience", "jabili-kitchen-window", 2.8, 2.2, 1.8, -6.35, 1.1, -5.25);
  root.add(fryerProxy);
  interactables.push(fryerProxy);

  // 5. NORTH-EAST: Open Kitchen Pass — Yumburger Flat-Top Grill + Jolly Spag Vat + Sundae Bar
  const neCounter = new three.Mesh(new three.BoxGeometry(4.65, 1.0, 1.25), chromeMat);
  neCounter.position.set(6.45, 0.5, -5.45);
  neCounter.castShadow = true;
  root.add(neCounter);
  const neFrontStrip = new three.Mesh(new three.BoxGeometry(4.68, 0.18, 0.06), yellowMat);
  neFrontStrip.position.set(6.45, 0.86, -4.81);
  root.add(neFrontStrip);
  const neHood = new three.Mesh(new three.BoxGeometry(4.5, 0.62, 1.38), chromeMat);
  neHood.position.set(6.45, 2.95, -5.5);
  root.add(neHood);
  const neHoodLight = new three.Mesh(new three.BoxGeometry(3.8, 0.06, 0.2), warmBulbMat);
  neHoodLight.position.set(6.45, 2.62, -5.35);
  highGroup.add(neHoodLight);

  // Flat-Top Griddle + Animated Left & Right Flipping Yumburger Patties!
  const griddle = new three.Mesh(new three.BoxGeometry(1.75, 0.1, 0.88), griddleMat);
  griddle.position.set(6.1, 1.05, -5.32);
  root.add(griddle);
  const pattyGeo = new three.CylinderGeometry(0.16, 0.16, 0.06, 12);
  const pattyLeft = new three.Mesh(pattyGeo, pattyMat);
  pattyLeft.position.set(5.72, 1.13, -5.26);
  const pattyRight = new three.Mesh(pattyGeo, pattyMat);
  pattyRight.position.set(6.48, 1.13, -5.26);
  const pattyMid = new three.Mesh(pattyGeo, pattyMat);
  pattyMid.position.set(6.1, 1.13, -5.45);
  root.add(pattyLeft, pattyRight, pattyMid);

  // Jolly Spaghetti Warmer Bain-Marie (4.65) + Sundae Twirl Machine (8.1)
  const spagVat = new three.Mesh(new three.CylinderGeometry(0.32, 0.28, 0.22, 14), redMat);
  spagVat.position.set(4.68, 1.12, -5.32);
  root.add(spagVat);
  const spagTop = new three.Mesh(new three.CylinderGeometry(0.27, 0.27, 0.05, 14), yellowMat);
  spagTop.position.set(4.68, 1.24, -5.32);
  root.add(spagTop);

  const sundaeBody = new three.Mesh(new three.BoxGeometry(0.82, 0.92, 0.72), whiteMat);
  sundaeBody.position.set(8.05, 1.46, -5.42);
  sundaeBody.castShadow = true;
  root.add(sundaeBody);
  const sundaeStripe = new three.Mesh(new three.BoxGeometry(0.84, 0.24, 0.74), redMat);
  sundaeStripe.position.set(8.05, 1.72, -5.42);
  root.add(sundaeStripe);
  for (const nx of [7.88, 8.22]) {
    const nozzle = new three.Mesh(new three.CylinderGeometry(0.04, 0.03, 0.2, 8), darkMat);
    nozzle.position.set(nx, 1.38, -5.02);
    balancedGroup.add(nozzle);
  }

  return {
    keeperPos,
    keeperRig,
    readyClaimTray,
    rHalo,
    fryBasketGroup,
    pattyLeft,
    pattyRight,
  };
}
