import {
  STARSBAK_DT_ARCH_POS,
  STARSBAK_DT_MENU_POS,
  STARSBAK_PARKED_SEDANS,
  STARSBAK_PARKING_BAYS,
  STARSBAK_PERGOLA_POS,
  STARSBAK_PLANTERS,
  STARSBAK_PYLON,
} from "@/lib/world/exteriors/shop-compound-anchors";
import {
  addCompoundBollards,
  addCompoundParkedSedans,
  addCompoundParkingBays,
  addCompoundPergolaDeck,
  addCompoundPlanters,
  addCompoundPylonTotem,
  addDriveThruCompoundKit,
  addWorldPatioTables,
} from "@/lib/world/exteriors/shop-compound-props";
import {
  addBush,
  addCommercialDoubleDoor,
  addPatioTable,
  addStorefrontBay,
  type ShopBuildContext,
} from "@/lib/world/exteriors/shop-exterior-kit";
import { SHOP_CENTERS, SHOP_EXTERIOR_SCALES } from "@/lib/world/layout";
import { softBox } from "@/lib/world/model-geometry";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import {
  createChalkboardTexture,
  createCircularEmblemTexture,
  createShopSignTexture,
} from "@/lib/world/three-textures";
import { makeBatchableSignBox } from "@/lib/world/three-utils";

/**
 * Builds the flagship modern tropical-contemporary Starbucks PH pavilion ("Starsbak").
 * All terrace deck & exterior prop coordinates align 1:1 with `buildWorldHitboxes`.
 */
export function buildStarsbakExterior(ctx: ShopBuildContext): void {
  const {
    three,
    parent,
    anisotropy,
    kit,
    proxyKit,
    balancedDetailGroup,
    highDetailGroup,
    interactables,
    makeGlowWindow,
    addShopGroundAo,
    addPorchGlowPool,
  } = ctx;

  const sbX = to3dX(SHOP_CENTERS.starsbak.x);
  const sbZ = to3dZ(SHOP_CENTERS.starsbak.y);
  const sc = SHOP_EXTERIOR_SCALES.starsbak;
  const starsbak = new three.Group();
  starsbak.position.set(sbX, 0, sbZ);
  starsbak.scale.set(sc.x, sc.y, sc.z);
  const sbBal = new three.Group();
  sbBal.position.set(sbX, 0, sbZ);
  sbBal.scale.set(sc.x, sc.y, sc.z);
  balancedDetailGroup.add(sbBal);
  const sbHigh = new three.Group();
  sbHigh.position.set(sbX, 0, sbZ);
  sbHigh.scale.set(sc.x, sc.y, sc.z);
  highDetailGroup.add(sbHigh);

  const sbGreenMat = new three.MeshLambertMaterial({ color: "#00704A" });
  const sbDarkGreenMat = new three.MeshLambertMaterial({ color: "#0B4635" });
  const sbCharcoalMat = new three.MeshLambertMaterial({ color: "#1E2422" });
  const sbEspressoMat = new three.MeshLambertMaterial({ color: "#2D211B" });
  const sbDeckMat = new three.MeshLambertMaterial({ color: "#C49E76" });

  addShopGroundAo(starsbak, 8.3, 6.9);

  // Warm Natural Timber Al Fresco Deck Base (6.7m x 5.3m -> 268 x 212 exact hitbox)
  const sbBase = new three.Mesh(new three.BoxGeometry(6.7, 0.16, 5.3), sbDeckMat);
  sbBase.position.y = 0.08;
  sbBase.receiveShadow = true;
  starsbak.add(sbBase);
  const sbDeckEdge = new three.Mesh(new three.BoxGeometry(6.76, 0.06, 5.36), sbCharcoalMat);
  sbDeckEdge.position.y = 0.03;
  starsbak.add(sbDeckEdge);

  const sbMat = new three.Mesh(kit.matGeo, sbDarkGreenMat);
  sbMat.position.set(0, 0.176, 2.5);
  starsbak.add(sbMat);

  // Dark Architectural Steel & Espresso Café Core + Dark Stacked Stone Lower Plinth
  const sbBody = new three.Mesh(new three.BoxGeometry(5.92, 2.74, 4.38), sbEspressoMat);
  sbBody.position.y = 1.53;
  sbBody.castShadow = true;
  sbBody.receiveShadow = true;
  starsbak.add(sbBody);

  const sbStonePlinth = new three.Mesh(new three.BoxGeometry(6.02, 0.56, 4.48), kit.darkStoneMat);
  sbStonePlinth.position.y = 0.44;
  starsbak.add(sbStonePlinth);

  // Corner Charcoal Steel Structural Columns
  const sbColGeo = new three.BoxGeometry(0.28, 2.9, 0.28);
  for (const [cx, cz] of [
    [-2.92, 2.16],
    [2.92, 2.16],
    [-2.92, -2.16],
    [2.92, -2.16],
  ] as const) {
    const col = new three.Mesh(sbColGeo, sbCharcoalMat);
    col.position.set(cx, 1.62, cz);
    col.castShadow = true;
    starsbak.add(col);
  }

  // Architectural Vertical Cedar Timber Louver Screen Wrapping East Corner (Balanced/High)
  const finGeo = new three.BoxGeometry(0.11, 2.72, 0.22);
  for (let f = 0; f < 6; f += 1) {
    const fin = new three.Mesh(finGeo, kit.cedarSlatMat);
    fin.position.set(3.04, 1.54, -1.6 + f * 0.64);
    fin.castShadow = true;
    sbBal.add(fin);
  }

  // Signature Warm Cedar Timber Cladding Fascia + Floating Deep Cantilevered Pavilion Roof!
  const sbCedarFascia = new three.Mesh(new three.BoxGeometry(6.48, 0.78, 5.04), kit.cedarSlatMat);
  sbCedarFascia.position.set(0, 3.22, 0.16);
  sbCedarFascia.castShadow = true;
  starsbak.add(sbCedarFascia);

  // Deep Floating Matte-Charcoal Cantilevered Roof Slab + Double-Height Reserve Clerestory Monitor!
  const sbRoofSlab = new three.Mesh(softBox(three, 7.12, 0.28, 5.84, 0.04), sbCharcoalMat);
  sbRoofSlab.position.set(0, 3.74, 0.36);
  sbRoofSlab.castShadow = true;
  starsbak.add(sbRoofSlab);
  const sbWoodSoffit = new three.Mesh(new three.BoxGeometry(6.92, 0.06, 5.64), kit.cedarSlatMat);
  sbWoodSoffit.position.set(0, 3.58, 0.36);
  starsbak.add(sbWoodSoffit);
  const sbGreenRoofStrip = new three.Mesh(new three.BoxGeometry(7.18, 0.1, 5.9), sbGreenMat);
  sbGreenRoofStrip.position.set(0, 3.92, 0.36);
  starsbak.add(sbGreenRoofStrip);
  // Sculpted Upper Reserve Clerestory Lounge Monitor + Solar Array
  const sbMonitor = new three.Mesh(softBox(three, 4.4, 0.68, 3.2, 0.04), sbCharcoalMat);
  sbMonitor.position.set(0, 4.26, -0.15);
  sbMonitor.castShadow = true;
  starsbak.add(sbMonitor);
  const sbMonitorGlass = new three.Mesh(
    new three.BoxGeometry(4.1, 0.32, 3.26),
    new three.MeshBasicMaterial({ color: "#FDE68A" }),
  );
  sbMonitorGlass.position.set(0, 4.24, -0.15);
  sbHigh.add(sbMonitorGlass);
  const sbMonitorCap = new three.Mesh(softBox(three, 4.72, 0.12, 3.52, 0.03), kit.cedarSlatMat);
  sbMonitorCap.position.set(0, 4.64, -0.15);
  starsbak.add(sbMonitorCap);
  // East Reserve Drive-Thru Pickup Window Canopy projecting off East facade
  const sbDtCanopy = new three.Mesh(softBox(three, 1.55, 0.16, 2.5, 0.03), sbCharcoalMat);
  sbDtCanopy.position.set(3.72, 2.48, -0.25);
  sbDtCanopy.castShadow = true;
  const sbDtSoffit = new three.Mesh(new three.BoxGeometry(1.45, 0.06, 2.38), kit.cedarSlatMat);
  sbDtSoffit.position.set(3.72, 2.38, -0.25);
  starsbak.add(sbDtCanopy, sbDtSoffit);

  // Sleek Low-Profile Emerald Entry Awning with Dark Steel Brackets
  const sbAwning = new three.Mesh(new three.BoxGeometry(5.28, 0.13, 1.06), sbDarkGreenMat);
  sbAwning.position.set(0, 2.38, 2.66);
  sbAwning.rotation.x = 0.14;
  sbAwning.castShadow = true;
  starsbak.add(sbAwning);

  // Floor-to-Ceiling Black-Mullioned Glazing Showing Warm Golden Café Interior & Edison Globes
  const sbWinMat = makeGlowWindow("starsbak", "#F59E0B");
  addStorefrontBay(three, starsbak, -1.78, 1.32, 2.2, 1.58, 1.62, sbWinMat, sbCharcoalMat, {
    mullions: 1,
    transomRatio: 0.26,
  });
  addStorefrontBay(three, starsbak, 1.78, 1.32, 2.2, 1.58, 1.62, sbWinMat, sbCharcoalMat, {
    mullions: 1,
    transomRatio: 0.26,
  });
  // West Terrace Window
  const sbWestWin = new three.Group();
  sbWestWin.position.set(-2.98, 1.36, 0);
  sbWestWin.rotation.y = -Math.PI / 2;
  addStorefrontBay(three, sbWestWin, 0, 0, 0, 2.4, 1.48, sbWinMat, sbCharcoalMat, { mullions: 2 });
  starsbak.add(sbWestWin);
  // Rear Glazing
  const sbBackWin = new three.Group();
  sbBackWin.position.set(0, 1.38, -2.21);
  sbBackWin.rotation.y = Math.PI;
  addStorefrontBay(three, sbBackWin, 0, 0, 0, 2.9, 1.36, sbWinMat, sbCharcoalMat, { mullions: 2 });
  starsbak.add(sbBackWin);

  // Dark-Oak & Espresso Double Glass Café Doors with Brushed Brass Handles
  addCommercialDoubleDoor(three, starsbak, 2.21, 1.28, 2.02, sbDarkGreenMat, sbWinMat, kit.brassMat);

  // Iconic Circular Backlit Emerald Siren Medallion + Architectural Wordmark Sign
  const sbEmblemTex = createCircularEmblemTexture(three, "starsbak", anisotropy);
  const sbMedallionBacking = new three.Mesh(
    new three.CylinderGeometry(0.84, 0.84, 0.16, 28),
    sbDarkGreenMat,
  );
  sbMedallionBacking.rotation.x = Math.PI / 2;
  sbMedallionBacking.position.set(-2.12, 3.68, 3.25);
  starsbak.add(sbMedallionBacking);
  const sbMedallionFace = new three.Mesh(
    new three.CircleGeometry(0.81, 28),
    new three.MeshStandardMaterial({
      map: sbEmblemTex,
      emissive: "#FFFFFF",
      emissiveMap: sbEmblemTex,
      emissiveIntensity: 0.34,
      roughness: 0.32,
    }),
  );
  sbMedallionFace.position.set(-2.12, 3.68, 3.35);
  starsbak.add(sbMedallionFace);

  const sbSignTex = createShopSignTexture(three, {
    title: "STARSBAK",
    subtitle: "COFFEE · RESERVE · WI-FI",
    bg: "#1B2421",
    border: "#00704A",
    textColor: "#FFFFFF",
    anisotropy,
  });
  const sbSign = makeBatchableSignBox(three, 3.45, 0.74, 0.16, sbSignTex, sbCharcoalMat, 0.38);
  sbSign.position.set(0.68, 3.22, 2.78);
  starsbak.add(sbSign);

  // Hand-Lettered Wooden A-Frame Chalkboard Menu + Rear Easel Leg (local (1.08, 2.92) -> exact hitbox)
  const chalkTex = createChalkboardTexture(three, anisotropy);
  const chalk = makeBatchableSignBox(three, 0.64, 0.9, 0.08, chalkTex, kit.woodMat, 0.16, true);
  chalk.position.set(1.08, 0.5, 2.92);
  chalk.rotation.x = -0.18;
  chalk.rotation.y = -0.22;
  starsbak.add(chalk);
  const chalkRear = new three.Mesh(new three.BoxGeometry(0.58, 0.86, 0.05), kit.woodMat);
  chalkRear.position.set(1.02, 0.48, 2.72);
  chalkRear.rotation.x = 0.22;
  chalkRear.rotation.y = -0.22;
  starsbak.add(chalkRear);
  // Exposed architectural fascia outrigger rafters under deep floating roof (0 extra draws!)
  for (let r = -2; r <= 2; r += 1) {
    const rafter = new three.Mesh(new three.BoxGeometry(0.12, 0.12, 0.52), sbCharcoalMat);
    rafter.position.set(r * 1.45, 3.55, 2.94);
    starsbak.add(rafter);
  }

  // Cute Parked Mint Café Bicycle on West Sidewalk (local (-3.65, 0.55) -> exact hitbox)
  const bike = new three.Group();
  bike.position.set(-3.65, 0, 0.55);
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
  const bikeHandle = new three.Mesh(new three.BoxGeometry(0.46, 0.05, 0.05), kit.chromeMat);
  bikeHandle.position.set(0, 0.82, 0.38);
  bike.add(bikeHandle);
  const bikeBasket = new three.Mesh(new three.BoxGeometry(0.26, 0.2, 0.22), kit.coirMat);
  bikeBasket.position.set(0, 0.74, 0.52);
  bike.add(bikeBasket);
  sbBal.add(bike);

  // Cedar Planter Troughs Flanking Entrance (local (-1.25, 2.52) & (1.72, 2.52))
  for (const px of [-1.25, 1.72]) {
    const trough = new three.Mesh(new three.BoxGeometry(0.84, 0.44, 0.46), kit.cedarSlatMat);
    trough.position.set(px, 0.29, 2.52);
    trough.castShadow = true;
    starsbak.add(trough);
    const hedge = new three.Mesh(new three.BoxGeometry(0.76, 0.38, 0.38), kit.leafMat);
    hedge.position.set(px, 0.64, 2.52);
    starsbak.add(hedge);
    const crown = new three.Mesh(new three.BoxGeometry(0.56, 0.16, 0.26), kit.leafDarkMat);
    crown.position.set(px, 0.86, 2.52);
    starsbak.add(crown);
  }

  // High-tier Warm Edison Patio Catenary String Lights + Recessed Soffit Downlights
  const sbWire = new three.Mesh(new three.BoxGeometry(5.6, 0.025, 0.025), sbCharcoalMat);
  sbWire.position.set(0, 2.7, 3.02);
  sbHigh.add(sbWire);
  const sbStringMat = new three.MeshBasicMaterial({ color: "#FFE8A3" });
  const sbBulbGeo = new three.SphereGeometry(0.082, 7, 6);
  for (let i = 0; i < 7; i += 1) {
    const bx = -2.55 + i * 0.85;
    const bulb = new three.Mesh(sbBulbGeo, sbStringMat);
    bulb.position.set(bx, 2.63 - Math.sin((i / 6) * Math.PI) * 0.16, 3.02);
    sbHigh.add(bulb);
  }

  addPatioTable(three, starsbak, kit, -2.55, 3.25, sbGreenMat, kit.whiteMat, {
    cupAccentMat: sbGreenMat,
    tableTopMat: sbDeckMat,
    chairMat: sbEspressoMat,
    valanceMat: sbDarkGreenMat,
  });
  addPatioTable(three, starsbak, kit, 2.55, 3.25, sbDarkGreenMat, kit.whiteMat, {
    cupAccentMat: sbGreenMat,
    tableTopMat: sbDeckMat,
    chairMat: sbEspressoMat,
    valanceMat: sbGreenMat,
  });
  addBush(three, starsbak, kit, -3.4, 1.8, kit.whiteMat);
  addBush(three, starsbak, kit, 3.4, 1.8, sbGreenMat);
  addPorchGlowPool(starsbak, 3.25, false);
  parent.add(starsbak);

  const sbProxy = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "starsbak",
    7.0 * sc.x,
    4.9 * sc.y,
    5.8 * sc.z,
    sbX,
    2.45 * sc.y,
    sbZ + 0.35 * sc.z,
  );
  parent.add(sbProxy);
  interactables.push(sbProxy);

  // Full-Block Starsbak Reserve Compound (North Parking, East Reserve Drive-Thru, West Cedar Pergola & Garden Courtyard)
  addCompoundParkingBays(three, parent, STARSBAK_PARKING_BAYS);
  addCompoundParkedSedans(three, parent, STARSBAK_PARKED_SEDANS);
  addCompoundPlanters(three, parent, kit, STARSBAK_PLANTERS);
  addCompoundPylonTotem(ctx, STARSBAK_PYLON);
  addDriveThruCompoundKit(ctx, {
    archWx: STARSBAK_DT_ARCH_POS.wx,
    archWy: STARSBAK_DT_ARCH_POS.wy,
    menuWx: STARSBAK_DT_MENU_POS.wx,
    menuWy: STARSBAK_DT_MENU_POS.wy,
    primaryHex: "#1B2421",
    accentHex: "#00704A",
    menuTitle: "RESERVE DRIVE-THRU",
    menuSubtitle: "SPANISH LATTE · MATCHA · COLD BREW",
    faceEast: true,
  });
  addCompoundPergolaDeck(ctx, {
    wx: STARSBAK_PERGOLA_POS.wx,
    wy: STARSBAK_PERGOLA_POS.wy,
    w: 2.8,
    d: 4.6,
    postHex: "#1E2422",
    slatMat: kit.cedarSlatMat,
    deckMat: sbDeckMat,
    accentMat: sbDarkGreenMat,
  });
  addWorldPatioTables(ctx, [[2935, 2145], [3095, 2145]], sbGreenMat, kit.whiteMat, {
    cupAccentMat: sbGreenMat,
    tableTopMat: sbDeckMat,
    chairMat: sbEspressoMat,
    valanceMat: sbDarkGreenMat,
  });
  addCompoundBollards(
    ctx,
    [
      [2745, 2120],
      [2845, 2295],
      [3045, 2295],
      [3190, 2140],
      [3190, 1960],
    ],
    "#FDE68A",
  );
}
