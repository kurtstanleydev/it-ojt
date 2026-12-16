import type * as THREE from "three";
import {
  createDriveThruBannerTexture,
  createJabiliPylonTexture,
} from "@/lib/world/exteriors/exterior-textures";
import {
  addBush,
  addCommercialDoubleDoor,
  addPatioTable,
  addStorefrontBay,
  type ShopBuildContext,
} from "@/lib/world/exteriors/shop-exterior-kit";
import { SHOP_CENTERS, SHOP_EXTERIOR_SCALES } from "@/lib/world/layout";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import {
  createCircularEmblemTexture,
  createShopBoardTexture,
  createShopSignTexture,
} from "@/lib/world/three-textures";
import { makeBatchableSignBox } from "@/lib/world/three-utils";

/**
 * Builds the flagship PH Jollibee-inspired standalone Jabili restaurant.
 * All footprint & exterior prop positions align 1:1 with `buildWorldHitboxes`.
 */
export function buildJabiliExterior(ctx: ShopBuildContext): void {
  const {
    three,
    parent,
    anisotropy,
    kit,
    proxyKit,
    balancedDetailGroup,
    highDetailGroup,
    interactables,
    mascotBees,
    makeGlowWindow,
    addShopGroundAo,
    addPorchGlowPool,
  } = ctx;

  const jabX = to3dX(SHOP_CENTERS.jabili.x);
  const jabZ = to3dZ(SHOP_CENTERS.jabili.y);
  const sc = SHOP_EXTERIOR_SCALES.jabili;
  const jabili = new three.Group();
  jabili.position.set(jabX, 0, jabZ);
  jabili.scale.set(sc.x, sc.y, sc.z);
  const jabBal = new three.Group();
  jabBal.position.set(jabX, 0, jabZ);
  jabBal.scale.set(sc.x, sc.y, sc.z);
  balancedDetailGroup.add(jabBal);
  const jabHigh = new three.Group();
  jabHigh.position.set(jabX, 0, jabZ);
  jabHigh.scale.set(sc.x, sc.y, sc.z);
  highDetailGroup.add(jabHigh);

  const jabRedMat = new three.MeshLambertMaterial({ color: "#E31837" });
  const jabDeepRedMat = new three.MeshLambertMaterial({ color: "#B91C1C" });
  const jabYellowMat = new three.MeshLambertMaterial({ color: "#FFC72C" });
  const jabStoneBaseMat = new three.MeshLambertMaterial({ color: "#EFE8DC" });

  addShopGroundAo(jabili, 8.2, 6.8);

  // Stepped Stone Patio Pad (6.6m x 5.2m -> 264 x 208 exact hitbox match)
  const jabBase = new three.Mesh(new three.BoxGeometry(6.6, 0.16, 5.2), jabStoneBaseMat);
  jabBase.position.y = 0.08;
  jabBase.receiveShadow = true;
  jabili.add(jabBase);
  const jabCurbTrim = new three.Mesh(new three.BoxGeometry(6.66, 0.05, 5.26), jabRedMat);
  jabCurbTrim.position.y = 0.025;
  jabili.add(jabCurbTrim);

  const jabMat = new three.Mesh(kit.matGeo, jabRedMat);
  jabMat.position.set(0, 0.176, 2.48);
  jabili.add(jabMat);

  // Cream Stucco Main Volume + Warm Stacked-Stone Lower Wainscot Plinth
  const jabBody = new three.Mesh(new three.BoxGeometry(5.9, 2.72, 4.35), kit.warmPlasterMat);
  jabBody.position.y = 1.52;
  jabBody.castShadow = true;
  jabBody.receiveShadow = true;
  jabili.add(jabBody);

  const jabWainscot = new three.Mesh(new three.BoxGeometry(6.0, 0.56, 4.44), kit.warmStoneMat);
  jabWainscot.position.y = 0.44;
  jabili.add(jabWainscot);

  // Signature Bold Crimson Architectural Corner Pilasters + Yellow Accent Vertical Fins
  const jabColGeo = new three.BoxGeometry(0.48, 2.86, 0.48);
  const jabFinGeo = new three.BoxGeometry(0.1, 2.45, 0.52);
  for (const [cx, cz] of [
    [-2.82, 2.04],
    [2.82, 2.04],
    [-2.82, -2.04],
    [2.82, -2.04],
  ] as const) {
    const col = new three.Mesh(jabColGeo, jabRedMat);
    col.position.set(cx, 1.59, cz);
    col.castShadow = true;
    jabili.add(col);
    if (cz > 0) {
      const fin = new three.Mesh(jabFinGeo, jabYellowMat);
      fin.position.set(cx + (cx < 0 ? 0.22 : -0.22), 1.58, cz);
      jabili.add(fin);
    }
  }

  // Iconic Stepped Modern Jollibee Crimson Fascia + Sweeping White/Yellow Speed-Lines!
  const jabParapet = new three.Mesh(new three.BoxGeometry(6.46, 1.08, 4.9), jabRedMat);
  jabParapet.position.y = 3.42;
  jabParapet.castShadow = true;
  jabili.add(jabParapet);

  // Raised Modern Jollibee Center Architectural Tower Crown
  const jabTower = new three.Mesh(new three.BoxGeometry(3.48, 0.88, 5.02), jabRedMat);
  jabTower.position.y = 4.26;
  jabTower.castShadow = true;
  jabili.add(jabTower);
  const jabTowerCap = new three.Mesh(new three.BoxGeometry(3.66, 0.14, 5.14), jabYellowMat);
  jabTowerCap.position.y = 4.74;
  jabili.add(jabTowerCap);

  // Crisp Wrapping White & Sunny Yellow Horizontal Fascia Speed-Bands
  const jabTopCap = new three.Mesh(new three.BoxGeometry(6.62, 0.15, 5.06), jabDeepRedMat);
  jabTopCap.position.y = 3.98;
  jabili.add(jabTopCap);
  const jabWhiteBand = new three.Mesh(new three.BoxGeometry(6.58, 0.12, 5.02), kit.whiteMat);
  jabWhiteBand.position.y = 2.94;
  jabili.add(jabWhiteBand);
  const jabYellowBand = new three.Mesh(new three.BoxGeometry(6.64, 0.18, 5.08), jabYellowMat);
  jabYellowBand.position.y = 2.78;
  jabili.add(jabYellowBand);

  // Sleek Cantilevered Crimson & White/Yellow Striped Entry Canopy
  const jabAwning = new three.Mesh(new three.BoxGeometry(5.1, 0.16, 1.18), jabRedMat);
  jabAwning.position.set(0, 2.4, 2.7);
  jabAwning.rotation.x = 0.12;
  jabAwning.castShadow = true;
  jabili.add(jabAwning);
  const jabAwningEdge = new three.Mesh(new three.BoxGeometry(5.16, 0.1, 0.12), jabYellowMat);
  jabAwningEdge.position.set(0, 2.31, 3.28);
  jabili.add(jabAwningEdge);
  for (let s = -2; s <= 2; s += 1) {
    const stripe = new three.Mesh(
      new three.BoxGeometry(0.48, 0.175, 1.19),
      s % 2 === 0 ? kit.whiteMat : jabYellowMat,
    );
    stripe.position.set(s * 0.96, 2.405, 2.7);
    stripe.rotation.x = 0.12;
    jabili.add(stripe);
  }

  // Panoramic Storefront Windows with Warm Dining Booth & Menu Strip Interior Texture
  const jabWinMat = makeGlowWindow("jabili", "#FDE047");
  addStorefrontBay(three, jabili, -1.78, 1.32, 2.2, 1.54, 1.54, jabWinMat, jabRedMat, {
    mullions: 1,
    transomRatio: 0.25,
  });
  addStorefrontBay(three, jabili, 1.78, 1.32, 2.2, 1.54, 1.54, jabWinMat, jabRedMat, {
    mullions: 1,
    transomRatio: 0.25,
  });
  // East Dining Window
  const jabEastWin = new three.Group();
  jabEastWin.position.set(2.97, 1.36, 0);
  jabEastWin.rotation.y = Math.PI / 2;
  addStorefrontBay(three, jabEastWin, 0, 0, 0, 2.3, 1.4, jabWinMat, jabRedMat, { mullions: 2 });
  jabili.add(jabEastWin);
  // West Drive-Thru Service Window + Stainless Counter Shelf
  const jabWestWin = new three.Group();
  jabWestWin.position.set(-2.97, 1.4, -0.35);
  jabWestWin.rotation.y = -Math.PI / 2;
  addStorefrontBay(three, jabWestWin, 0, 0, 0, 1.45, 1.12, jabWinMat, jabRedMat);
  const dtShelf = new three.Mesh(new three.BoxGeometry(1.5, 0.08, 0.34), kit.chromeMat);
  dtShelf.position.set(0, -0.62, 0.14);
  jabWestWin.add(dtShelf);
  jabili.add(jabWestWin);
  // Back Window (360° polish)
  const jabBackWin = new three.Group();
  jabBackWin.position.set(0, 1.38, -2.2);
  jabBackWin.rotation.y = Math.PI;
  addStorefrontBay(three, jabBackWin, 0, 0, 0, 2.8, 1.28, jabWinMat, jabRedMat, { mullions: 2 });
  jabili.add(jabBackWin);

  // Double Glass Entry Doors with Yellow Push Handles & Motion Sensor
  addCommercialDoubleDoor(three, jabili, 2.21, 1.32, 2.02, jabRedMat, jabWinMat, jabYellowMat, true);

  // Iconic Facade Sign + Giant Glowing Circular Bee Head Medallion on Center Tower
  const jabSignTex = createShopSignTexture(three, {
    title: "JABILI",
    subtitle: "CHICKENJOY · SPAG · PIE",
    bg: "#E31837",
    border: "#FFC72C",
    textColor: "#FFFFFF",
    anisotropy,
  });
  const jabSign = makeBatchableSignBox(three, 3.36, 0.9, 0.2, jabSignTex, jabDeepRedMat, 0.38);
  jabSign.position.set(0, 3.44, 2.58);
  jabili.add(jabSign);
  // Crisp sculpted yellow roof fascia drip-molding & rooftop kitchen exhaust hood (0 extra draws!)
  const jabExhaust = new three.Mesh(new three.BoxGeometry(1.15, 0.44, 0.96), kit.darkTrimMat);
  jabExhaust.position.set(1.6, 4.2, -1.1);
  jabili.add(jabExhaust);
  const jabExhaustCap = new three.Mesh(new three.BoxGeometry(1.26, 0.08, 1.06), kit.chromeMat);
  jabExhaustCap.position.set(1.6, 4.46, -1.1);
  jabili.add(jabExhaustCap);

  const jabEmblemTex = createCircularEmblemTexture(three, "jabili", anisotropy);
  const jabEmblemDisc = new three.Mesh(
    new three.CircleGeometry(0.76, 28),
    new three.MeshStandardMaterial({
      map: jabEmblemTex,
      emissive: "#FFFFFF",
      emissiveMap: jabEmblemTex,
      emissiveIntensity: 0.34,
      roughness: 0.3,
    }),
  );
  jabEmblemDisc.position.set(0, 4.72, 2.66);
  jabili.add(jabEmblemDisc);
  const jabEmblemBack = new three.Mesh(
    new three.CylinderGeometry(0.8, 0.8, 0.18, 28),
    jabRedMat,
  );
  jabEmblemBack.rotation.x = Math.PI / 2;
  jabEmblemBack.position.set(0, 4.72, 2.55);
  jabili.add(jabEmblemBack);

  // High-tier Gooseneck Sign Spotlights + Under-Awning Warm LED Bar
  const jabUnderLed = new three.Mesh(
    new three.BoxGeometry(4.8, 0.05, 0.08),
    new three.MeshBasicMaterial({ color: "#FEF08A" }),
  );
  jabUnderLed.position.set(0, 2.28, 2.55);
  jabHigh.add(jabUnderLed);
  for (const sx of [-1.25, 1.25]) {
    const spotArm = new three.Mesh(new three.BoxGeometry(0.06, 0.06, 0.54), kit.darkTrimMat);
    spotArm.position.set(sx, 4.02, 2.8);
    jabHigh.add(spotArm);
    const lampHead = new three.Mesh(
      new three.SphereGeometry(0.095, 7, 6),
      new three.MeshBasicMaterial({ color: "#FEF08A" }),
    );
    lampHead.position.set(sx, 3.96, 3.04);
    jabHigh.add(lampHead);
  }

  // Iconic Tall PH Jollibee Roadside Pylon Signpost (double-sided vertical graphic + planter base)
  const pylonBase = new three.Mesh(new three.BoxGeometry(0.8, 0.46, 0.8), kit.warmStoneMat);
  pylonBase.position.set(3.55, 0.23, 2.2);
  pylonBase.castShadow = true;
  jabili.add(pylonBase);
  const pylonTrim = new three.Mesh(new three.BoxGeometry(0.86, 0.08, 0.86), jabRedMat);
  pylonTrim.position.set(3.55, 0.48, 2.2);
  jabili.add(pylonTrim);
  const pylonMast = new three.Mesh(new three.BoxGeometry(0.28, 3.85, 0.24), jabRedMat);
  pylonMast.position.set(3.55, 2.4, 2.2);
  pylonMast.castShadow = true;
  jabili.add(pylonMast);
  const pylonYellowStrip = new three.Mesh(new three.BoxGeometry(0.32, 3.7, 0.1), jabYellowMat);
  pylonYellowStrip.position.set(3.55, 2.4, 2.2);
  jabili.add(pylonYellowStrip);

  const pylonTex = createJabiliPylonTexture(three, anisotropy);
  const pylonFaceMat = new three.MeshStandardMaterial({
    map: pylonTex,
    emissive: "#FFFFFF",
    emissiveMap: pylonTex,
    emissiveIntensity: 0.42,
    roughness: 0.34,
  });
  // Single mergeable housing + 2 shared-material face planes (2 draws total instead of 6!)
  const pylonHousing = new three.Mesh(new three.BoxGeometry(1.48, 1.88, 0.36), jabRedMat);
  pylonHousing.position.set(3.55, 5.18, 2.2);
  pylonHousing.castShadow = true;
  jabili.add(pylonHousing);
  const pylonCap = new three.Mesh(new three.BoxGeometry(1.56, 0.1, 0.42), jabYellowMat);
  pylonCap.position.set(3.55, 6.14, 2.2);
  jabili.add(pylonCap);
  const pylonFaceGeo = new three.PlaneGeometry(1.44, 1.84);
  const pylonFront = new three.Mesh(pylonFaceGeo, pylonFaceMat);
  pylonFront.position.set(3.55, 5.18, 2.385);
  jabili.add(pylonFront);
  const pylonBack = new three.Mesh(pylonFaceGeo, pylonFaceMat);
  pylonBack.rotation.y = Math.PI;
  pylonBack.position.set(3.55, 5.18, 2.015);
  jabili.add(pylonBack);

  // Standing 3D Waving Jabili Bee Mascot Statue (exact hitbox match at local (-1.35, 2.95))
  const bee = buildJabiliBeeStatue(three, kit, jabRedMat, jabYellowMat);
  bee.position.set(-1.35, 0.16, 2.95);
  jabili.add(bee);
  mascotBees.push(bee);

  // Authentic Drive-Thru Wing: Cantilevered Canopy, "DRIVE-THRU" Header, Clearance Bar & Menu Board!
  const dtCanopy = new three.Mesh(new three.BoxGeometry(1.72, 0.22, 2.5), jabRedMat);
  dtCanopy.position.set(-3.72, 2.46, -0.35);
  dtCanopy.castShadow = true;
  jabili.add(dtCanopy);
  const dtTrim = new three.Mesh(new three.BoxGeometry(1.78, 0.09, 2.56), jabYellowMat);
  dtTrim.position.set(-3.72, 2.34, -0.35);
  jabili.add(dtTrim);
  const dtHeaderTex = createDriveThruBannerTexture(three, "DRIVE-THRU ▸", "#E31837", "#FFC72C", anisotropy);
  const dtHeader = makeBatchableSignBox(three, 1.56, 0.36, 0.1, dtHeaderTex, jabDeepRedMat, 0.38);
  dtHeader.position.set(-3.72, 2.66, 0.88);
  jabili.add(dtHeader);
  // Suspended yellow clearance bar hanging under Drive-Thru entry
  const clearBar = new three.Mesh(new three.CylinderGeometry(0.045, 0.045, 1.38, 8), jabYellowMat);
  clearBar.rotation.z = Math.PI / 2;
  clearBar.position.set(-3.75, 2.08, 0.8);
  jabili.add(clearBar);
  const dtPost = new three.Mesh(new three.CylinderGeometry(0.095, 0.11, 2.42, 10), jabYellowMat);
  dtPost.position.set(-4.2, 1.21, -1.25);
  dtPost.castShadow = true;
  jabili.add(dtPost);

  // Illuminated Drive-Thru Menu Board with Rain Hood & Intercom Post (Balanced/High)
  const dtMenuTex = createShopBoardTexture(three, {
    header: "DRIVE-THRU MENU",
    rows: [
      ["2pc Chickenjoy", "₱165"],
      ["Jolly Spaghetti", "₱62"],
      ["Peach Mango Pie", "₱48"],
      ["Yumburger", "₱42"],
    ],
    bg: "#FFF8EC",
    headerBg: "#E31837",
    accent: "#F59E0B",
    textColor: "#1E293B",
    anisotropy,
  });
  const dtBoardGroup = new three.Group();
  dtBoardGroup.position.set(-3.9, 0, 0.95);
  dtBoardGroup.rotation.y = Math.PI * 0.12;
  const dtBoard = makeBatchableSignBox(three, 1.44, 0.96, 0.16, dtMenuTex, jabRedMat, 0.4);
  dtBoard.position.set(0, 1.46, 0);
  dtBoardGroup.add(dtBoard);
  const dtHood = new three.Mesh(new three.BoxGeometry(1.52, 0.1, 0.42), jabYellowMat);
  dtHood.position.set(0, 1.98, 0.12);
  dtBoardGroup.add(dtHood);
  const dtBoardLeg = new three.Mesh(new three.CylinderGeometry(0.07, 0.09, 1.0, 8), jabDeepRedMat);
  dtBoardLeg.position.set(0, 0.5, 0);
  dtBoardGroup.add(dtBoardLeg);
  jabBal.add(dtBoardGroup);

  // Branded Crimson Fast-Food "THANK YOU" Flap Trash Bin
  const jabTrash = new three.Mesh(new three.BoxGeometry(0.54, 0.88, 0.48), jabRedMat);
  jabTrash.position.set(1.25, 0.52, 2.68);
  jabTrash.castShadow = true;
  jabili.add(jabTrash);
  const jabTrashTop = new three.Mesh(new three.BoxGeometry(0.58, 0.14, 0.52), jabYellowMat);
  jabTrashTop.position.set(1.25, 1.0, 2.68);
  jabili.add(jabTrashTop);
  const jabTrashFlapFrame = new three.Mesh(new three.BoxGeometry(0.38, 0.2, 0.04), jabDeepRedMat);
  jabTrashFlapFrame.position.set(1.25, 0.78, 2.93);
  jabili.add(jabTrashFlapFrame);
  const jabTrashFlap = new three.Mesh(new three.BoxGeometry(0.3, 0.14, 0.045), kit.darkTrimMat);
  jabTrashFlap.position.set(1.25, 0.78, 2.94);
  jabili.add(jabTrashFlap);

  addPatioTable(three, jabili, kit, -2.65, 3.25, jabRedMat, kit.whiteMat, {
    cupAccentMat: jabRedMat,
    valanceMat: jabYellowMat,
  });
  addPatioTable(three, jabili, kit, 2.35, 3.25, jabYellowMat, kit.whiteMat, {
    cupAccentMat: jabRedMat,
    valanceMat: jabRedMat,
  });
  addBush(three, jabili, kit, -3.45, 1.8, jabYellowMat);
  addPorchGlowPool(jabili, 3.25, false);
  parent.add(jabili);

  const jabProxy = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "jabili",
    7.4 * sc.x,
    5.4 * sc.y,
    5.8 * sc.z,
    jabX + 0.3 * sc.x,
    2.7 * sc.y,
    jabZ + 0.4 * sc.z,
  );
  parent.add(jabProxy);
  interactables.push(jabProxy);
}

function buildJabiliBeeStatue(
  three: typeof THREE,
  kit: ShopBuildContext["kit"],
  jabRedMat: THREE.Material,
  jabYellowMat: THREE.Material,
): THREE.Group {
  const bee = new three.Group();
  const beeBase = new three.Mesh(new three.CylinderGeometry(0.48, 0.54, 0.14, 16), jabYellowMat);
  beeBase.position.y = 0.07;
  bee.add(beeBase);
  const beeBaseRim = new three.Mesh(new three.CylinderGeometry(0.52, 0.56, 0.05, 16), jabRedMat);
  beeBaseRim.position.y = 0.025;
  bee.add(beeBaseRim);
  const beeTorso = new three.Mesh(new three.CylinderGeometry(0.24, 0.36, 0.58, 14), jabRedMat);
  beeTorso.position.y = 0.46;
  beeTorso.castShadow = true;
  bee.add(beeTorso);
  const beeBelly = new three.Mesh(new three.SphereGeometry(0.22, 10, 8), jabYellowMat);
  beeBelly.position.set(0, 0.44, 0.18);
  bee.add(beeBelly);

  // Striped bee tail & translucent wings behind torso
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
  const beeSmile = new three.Mesh(new three.TorusGeometry(0.088, 0.018, 6, 12, Math.PI), eyeMat);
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
    const bobble = new three.Mesh(new three.SphereGeometry(0.038, 7, 6), jabYellowMat);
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
  return bee;
}
