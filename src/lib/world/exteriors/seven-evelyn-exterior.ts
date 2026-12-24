import {
  createAtmHeaderTexture,
  createSevenLogoBoxTexture,
} from "@/lib/world/exteriors/exterior-textures";
import {
  SEVEN_PARKED_SEDANS,
  SEVEN_PARKING_BAYS,
  SEVEN_PLANTERS,
  SEVEN_PYLON,
  SEVEN_SCOOTERS,
} from "@/lib/world/exteriors/shop-compound-anchors";
import {
  addCompoundBollards,
  addCompoundParkedSedans,
  addCompoundParkingBays,
  addCompoundPlanters,
  addCompoundPylonTotem,
  addCompoundScooters,
  addWorldPatioTables,
} from "@/lib/world/exteriors/shop-compound-props";
import {
  addBush,
  addCommercialDoubleDoor,
  addStorefrontBay,
  type ShopBuildContext,
} from "@/lib/world/exteriors/shop-exterior-kit";
import { SHOP_CENTERS, SHOP_EXTERIOR_SCALES } from "@/lib/world/layout";
import { softBox } from "@/lib/world/model-geometry";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createShopSignTexture } from "@/lib/world/three-textures";
import { makeBatchableSignBox } from "@/lib/world/three-utils";

/**
 * Builds the authentic PH 7-Eleven-inspired Seven Evelyn 24/7 convenience store.
 * All footprint & sidewalk props align 1:1 with `buildWorldHitboxes`.
 */
export function buildSevenEvelynExterior(ctx: ShopBuildContext): void {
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

  const sevX = to3dX(SHOP_CENTERS["seven-evelyn"].x);
  const sevZ = to3dZ(SHOP_CENTERS["seven-evelyn"].y);
  const sc = SHOP_EXTERIOR_SCALES["seven-evelyn"];
  const seven = new three.Group();
  seven.position.set(sevX, 0, sevZ);
  seven.scale.set(sc.x, sc.y, sc.z);
  const sevBal = new three.Group();
  sevBal.position.set(sevX, 0, sevZ);
  sevBal.scale.set(sc.x, sc.y, sc.z);
  balancedDetailGroup.add(sevBal);
  const sevHigh = new three.Group();
  sevHigh.position.set(sevX, 0, sevZ);
  sevHigh.scale.set(sc.x, sc.y, sc.z);
  highDetailGroup.add(sevHigh);

  const sevConcreteMat = new three.MeshLambertMaterial({ color: "#E2E8F0" });
  const sevKickMat = new three.MeshLambertMaterial({ color: "#475569" });
  const sevOrangeMat = new three.MeshLambertMaterial({ color: "#F48120" });
  const sevGreenMat = new three.MeshLambertMaterial({ color: "#008163" });
  const sevRedMat = new three.MeshLambertMaterial({ color: "#EE2526" });
  const sevYellowBenchMat = new three.MeshLambertMaterial({ color: "#FACC15" });

  addShopGroundAo(seven, 7.8, 6.5);

  // Sidewalk Concrete Base Pad (6.1m x 4.9m -> 244 x 196 exact hitbox match)
  const sevBase = new three.Mesh(new three.BoxGeometry(6.1, 0.16, 4.9), sevConcreteMat);
  sevBase.position.y = 0.08;
  sevBase.receiveShadow = true;
  seven.add(sevBase);

  const sevMat = new three.Mesh(kit.matGeo, sevGreenMat);
  sevMat.position.set(0, 0.176, 2.34);
  seven.add(sevMat);

  // Crisp White Modern Convenience Store Volume + Dark Slate Ceramic Lower Kickplate
  const sevBody = new three.Mesh(new three.BoxGeometry(5.44, 2.66, 4.06), kit.whitePlasterMat);
  sevBody.position.y = 1.49;
  sevBody.castShadow = true;
  sevBody.receiveShadow = true;
  seven.add(sevBody);

  const sevKick = new three.Mesh(new three.BoxGeometry(5.52, 0.42, 4.14), sevKickMat);
  sevKick.position.y = 0.37;
  seven.add(sevKick);

  // Signature Deep Wrap-Around Cantilevered Canopy with Iconic Continuous O-G-R Stripes!
  const sevParapetTop = new three.Mesh(new three.BoxGeometry(6.2, 0.44, 5.04), kit.whiteMat);
  sevParapetTop.position.set(0, 3.74, 0.28);
  sevParapetTop.castShadow = true;
  seven.add(sevParapetTop);

  // Crisp Metallic Roof Coping Cap
  const sevCoping = new three.Mesh(new three.BoxGeometry(6.28, 0.08, 5.12), sevConcreteMat);
  sevCoping.position.set(0, 3.98, 0.28);
  seven.add(sevCoping);

  // Continuous 7-Eleven Tri-Color Fascia Bands with Crisp Thin White Pinstripes Between!
  const sevStripeBacking = new three.Mesh(new three.BoxGeometry(6.14, 0.82, 4.98), kit.whiteMat);
  sevStripeBacking.position.set(0, 3.16, 0.28);
  sevStripeBacking.castShadow = true;
  seven.add(sevStripeBacking);

  for (const st of [
    { mat: sevOrangeMat, y: 3.43 },
    { mat: sevGreenMat, y: 3.16 },
    { mat: sevRedMat, y: 2.89 },
  ] as const) {
    const band = new three.Mesh(new three.BoxGeometry(6.2, 0.21, 5.04), st.mat);
    band.position.set(0, st.y, 0.28);
    seven.add(band);
  }

  // Bright Under-Canopy White Soffit + Fluorescent LED Tube Strips (signature 24/7 glow!)
  const sevSoffit = new three.Mesh(new three.BoxGeometry(6.1, 0.08, 4.92), kit.whiteMat);
  sevSoffit.position.set(0, 2.74, 0.28);
  seven.add(sevSoffit);

  const ledMat = new three.MeshBasicMaterial({ color: "#F0FDFF" });
  for (const lz of [2.36, 2.6]) {
    const strip = new three.Mesh(new three.BoxGeometry(5.6, 0.045, 0.075), ledMat);
    strip.position.set(0, 2.69, lz);
    sevHigh.add(strip);
  }

  // Panoramic Storefront Glass with Bright Stocked Aisles, Chillers & PH Promo Decals!
  const sevWinMat = makeGlowWindow("seven-evelyn", "#CCFBF1");
  addStorefrontBay(three, seven, -1.48, 1.32, 2.04, 1.66, 1.72, sevWinMat, kit.darkTrimMat, {
    mullions: 1,
    transomRatio: 0.28,
  });
  addStorefrontBay(three, seven, 1.48, 1.32, 2.04, 1.66, 1.72, sevWinMat, kit.darkTrimMat, {
    mullions: 1,
    transomRatio: 0.28,
  });
  // West Display Window
  const sevSideWin = new three.Group();
  sevSideWin.position.set(-2.74, 1.36, 0);
  sevSideWin.rotation.y = -Math.PI / 2;
  addStorefrontBay(three, sevSideWin, 0, 0, 0, 2.2, 1.5, sevWinMat, kit.darkTrimMat, {
    mullions: 2,
  });
  seven.add(sevSideWin);
  // East Side Window (360° polish)
  const sevEastWin = new three.Group();
  sevEastWin.position.set(2.74, 1.36, 0);
  sevEastWin.rotation.y = Math.PI / 2;
  addStorefrontBay(three, sevEastWin, 0, 0, 0, 1.9, 1.44, sevWinMat, kit.darkTrimMat);
  seven.add(sevEastWin);

  // Automatic Sliding Double Glass Doors framed in 7-Eleven Green with Motion Sensor Bar
  addCommercialDoubleDoor(three, seven, 2.06, 1.18, 2.02, sevGreenMat, sevWinMat, kit.chromeMat, true);

  // Iconic Centered Protruding Illuminated "7 EVELYN" Square Lightbox Breaking the Tri-Stripes!
  const sevLogoBoxTex = createSevenLogoBoxTexture(three, anisotropy);
  const sevCenterBox = makeBatchableSignBox(three, 1.48, 1.42, 0.28, sevLogoBoxTex, kit.whiteMat, 0.54, true);
  sevCenterBox.position.set(0, 3.44, 2.94);
  seven.add(sevCenterBox);

  // Flanking Illuminated Convenience Fascia Ribbon Signs + Side Mini Lightbox
  const sevSubSignTex = createShopSignTexture(three, {
    title: "SEVEN EVELYN",
    subtitle: "24/7 · CLiQQ · SLURPEE",
    bg: "#FFFFFF",
    border: "#008163",
    textColor: "#EE2526",
    stripeColors: ["#F48120", "#008163", "#EE2526"],
    badgeNumber: "7",
    badgeBg: "#008163",
    anisotropy,
  });
  const sevWestSideSign = makeBatchableSignBox(three, 2.2, 0.78, 0.14, sevSubSignTex, kit.whiteMat, 0.42);
  sevWestSideSign.rotation.y = -Math.PI / 2;
  sevWestSideSign.position.set(-3.16, 3.24, 0.28);
  seven.add(sevWestSideSign);

  // Classic Bright Yellow Perforated Steel Outdoor Bench (local (-1.55, 2.74) -> exact hitbox)
  const sevBench = new three.Mesh(new three.BoxGeometry(1.78, 0.1, 0.5), sevYellowBenchMat);
  sevBench.position.set(-1.55, 0.42, 2.74);
  sevBench.castShadow = true;
  seven.add(sevBench);
  const sevBenchBack = new three.Mesh(new three.BoxGeometry(1.78, 0.34, 0.08), sevYellowBenchMat);
  sevBenchBack.position.set(-1.55, 0.66, 2.52);
  seven.add(sevBenchBack);
  for (const lx of [-2.28, -0.82]) {
    const leg = new three.Mesh(new three.BoxGeometry(0.08, 0.42, 0.46), kit.darkTrimMat);
    leg.position.set(lx, 0.21, 2.74);
    seven.add(leg);
  }

  // Iconic Giant Slurpee / Big Gulp Sculpted Standee with Dome Lid & Straw (local (1.85, 2.7))
  const gulpCupMat = new three.MeshLambertMaterial({ color: "#0EA5E9" });
  const gulpStandee = new three.Mesh(new three.CylinderGeometry(0.28, 0.2, 0.94, 16), gulpCupMat);
  gulpStandee.position.set(1.85, 0.56, 2.7);
  gulpStandee.castShadow = true;
  seven.add(gulpStandee);
  const gulpBand = new three.Mesh(new three.CylinderGeometry(0.27, 0.24, 0.22, 16), sevRedMat);
  gulpBand.position.set(1.85, 0.65, 2.7);
  seven.add(gulpBand);
  const gulpDome = new three.Mesh(
    new three.SphereGeometry(0.28, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    kit.whiteMat,
  );
  gulpDome.position.set(1.85, 1.02, 2.7);
  seven.add(gulpDome);
  const gulpStraw = new three.Mesh(new three.CylinderGeometry(0.032, 0.032, 0.48, 8), sevRedMat);
  gulpStraw.position.set(1.9, 1.32, 2.7);
  gulpStraw.rotation.z = -0.18;
  seven.add(gulpStraw);

  // Authentic Recessed Blue Sidewalk 24/7 ATM Kiosk with Illuminated Header & Privacy Hood
  const atmBlueMat = new three.MeshLambertMaterial({ color: "#1D4ED8" });
  const atmBody = new three.Mesh(new three.BoxGeometry(0.74, 1.66, 0.52), atmBlueMat);
  atmBody.position.set(-2.55, 0.91, 2.26);
  atmBody.castShadow = true;
  seven.add(atmBody);
  const atmHeaderTex = createAtmHeaderTexture(three, anisotropy);
  const atmHeader = makeBatchableSignBox(three, 0.76, 0.24, 0.14, atmHeaderTex, atmBlueMat, 0.48);
  atmHeader.position.set(-2.55, 1.72, 2.5);
  seven.add(atmHeader);
  // ATM card reader bezel & privacy cheek wings + bench armrests (0 extra draws!)
  for (const ax of [-2.88, -2.22]) {
    const hoodWing = new three.Mesh(new three.BoxGeometry(0.05, 0.52, 0.22), atmBlueMat);
    hoodWing.position.set(ax, 1.32, 2.56);
    seven.add(hoodWing);
  }
  for (const bx of [-2.4, -0.7]) {
    const arm = new three.Mesh(new three.BoxGeometry(0.06, 0.22, 0.48), kit.darkTrimMat);
    arm.position.set(bx, 0.56, 2.74);
    seven.add(arm);
  }
  const atmScreen = new three.Mesh(
    new three.PlaneGeometry(0.46, 0.36),
    new three.MeshBasicMaterial({ color: "#7DD3FC" }),
  );
  atmScreen.position.set(-2.55, 1.28, 2.54);
  seven.add(atmScreen);
  const atmPad = new three.Mesh(new three.BoxGeometry(0.46, 0.08, 0.2), kit.chromeMat);
  atmPad.position.set(-2.55, 0.96, 2.55);
  seven.add(atmPad);

  // Orange Safety Bollards with Reflective White Bands (exact hitbox match)
  const bollardGeo = new three.CylinderGeometry(0.075, 0.075, 0.68, 10);
  const bolStripeGeo = new three.CylinderGeometry(0.079, 0.079, 0.11, 10);
  for (const bx of [-0.72, 0.72]) {
    const bol = new three.Mesh(bollardGeo, sevOrangeMat);
    bol.position.set(bx, 0.37, 2.88);
    bol.castShadow = true;
    seven.add(bol);
    const st = new three.Mesh(bolStripeGeo, kit.whiteMat);
    st.position.set(bx, 0.56, 2.88);
    sevHigh.add(st);
  }

  // Rooftop Commercial AC Split Units, Solar Panel Strip & Illuminated Corner "7" Beacon Cube (Balanced/High)
  for (const rx of [-1.6, 1.4]) {
    const ac = new three.Mesh(softBox(three, 0.95, 0.52, 0.78, 0.03), sevConcreteMat);
    ac.position.set(rx, 4.24, -0.8);
    ac.castShadow = true;
    sevBal.add(ac);
  }
  const sevSolar = new three.Mesh(
    new three.BoxGeometry(2.2, 0.06, 1.05),
    new three.MeshStandardMaterial({ color: "#1E3A5F", roughness: 0.25, metalness: 0.45 }),
  );
  sevSolar.position.set(0, 4.18, 0.45);
  sevSolar.rotation.x = 0.18;
  sevBal.add(sevSolar);
  // East-side commercial ice chest & beverage cooler outside service wall
  const iceChest = new three.Mesh(softBox(three, 0.62, 0.86, 1.15, 0.03), kit.whiteMat);
  iceChest.position.set(3.04, 0.51, -0.35);
  iceChest.castShadow = true;
  const iceStripe = new three.Mesh(new three.BoxGeometry(0.64, 0.14, 1.18), sevGreenMat);
  iceStripe.position.set(3.04, 0.78, -0.35);
  seven.add(iceChest, iceStripe);

  addBush(three, seven, kit, 3.05, 1.9, sevOrangeMat);
  addPorchGlowPool(seven, 2.95, true);
  parent.add(seven);

  const sevProxy = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "seven-evelyn",
    6.4 * sc.x,
    4.9 * sc.y,
    5.4 * sc.z,
    sevX,
    2.45 * sc.y,
    sevZ + 0.3 * sc.z,
  );
  parent.add(sevProxy);
  interactables.push(sevProxy);

  // Full-Tile Seven Evelyn Compound (West Quick-Stop Parking + Moto Bay, East 24/7 Tambayan & Pylon)
  addCompoundParkingBays(three, parent, SEVEN_PARKING_BAYS);
  addCompoundParkedSedans(three, parent, SEVEN_PARKED_SEDANS);
  addCompoundScooters(three, parent, kit, SEVEN_SCOOTERS);
  addCompoundPlanters(three, parent, kit, SEVEN_PLANTERS);
  addCompoundPylonTotem(ctx, SEVEN_PYLON);
  addWorldPatioTables(ctx, [[3480, 695], [3480, 560]], sevGreenMat, kit.whiteMat, {
    cupAccentMat: sevOrangeMat,
    valanceMat: sevOrangeMat,
  });
  addCompoundBollards(
    ctx,
    [
      [3095, 795],
      [3385, 795],
      [3555, 650],
    ],
    "#CCFBF1",
  );
}
