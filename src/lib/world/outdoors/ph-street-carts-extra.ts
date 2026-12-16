import type * as THREE from "three";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import { createMiniSignTexture } from "@/lib/world/outdoors/district-shared";
import {
  BAYSIDE_SHED_POS,
  BAYSIDE_TAMBAYAN_POS,
  EMPANADA_CART_POS,
  TAHO_CART_POS,
} from "@/lib/world/outdoors/filipino-acnh-anchors";
import type { StreetCartSharedKit } from "@/lib/world/outdoors/ph-street-carts";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { makeBatchableSignBox } from "@/lib/world/three-utils";

export interface CartHelperFns {
  readonly addSpokedCartWheel: (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    radius: number,
  ) => void;
  readonly addStripedBeachUmbrella: (
    parent: THREE.Object3D,
    yPoleCenter: number,
    poleH: number,
    radius: number,
    matA: THREE.Material,
    matB: THREE.Material,
  ) => void;
}

/**
 * Builds the remaining PH streetscape stations inside `villageRoot`:
 * - Manong's Taho Pingga (hammered stainless buckets w/ ladles, cup stack, arched bamboo shoulder pole)
 * - Bayside Concrete Waiting Shed (ribbed steel roof trusses, painted bench slats)
 * - Coastal Monoblock Tambayan
 * - Ilocos Empanada Cart (griddle pan, orange empanadas, hanging vinegar jars, menu board)
 */
export function buildExtraPhStreetCartsAndSheds(
  three: typeof THREE,
  villageRoot: THREE.Object3D,
  kit: StreetCartSharedKit,
  helpers: CartHelperFns,
  addZoneProxy: (id: string, x: number, y: number, z: number, w: number, h: number, d: number) => void,
  anisotropy: number,
): void {
  const {
    concreteMat, yeroRoofMat, steelMat, darkMetalMat, woodMat,
    redPlasticMat, bluePlasticMat, whitePlasticMat, orangeMat, yellowMat,
    greenMat, glassCaseMat, addMonoblockChair,
  } = kit;
  const { addSpokedCartWheel, addStripedBeachUmbrella } = helpers;

  // 3. MANONG'S TAHO PINGGA (flush atop Bayan Terminal NE concrete pad y=0.036m)
  const taho = new three.Group();
  taho.position.set(to3dX(TAHO_CART_POS.x), 0.036, to3dZ(TAHO_CART_POS.y));
  const tahoBucketGeo = turnedProfile(
    three,
    [
      [0.19, 0], [0.21, 0.03], [0.215, 0.18], [0.232, 0.2], [0.218, 0.22],
      [0.23, 0.4], [0.248, 0.42], [0.235, 0.44], [0.25, 0.56], [0.22, 0.56], [0.22, 0.5],
    ],
    12,
  );
  const silkenTofuMat = new three.MeshLambertMaterial({ color: "#FFFDF5" });
  const arnibalMat = new three.MeshLambertMaterial({ color: "#78350F" });
  const bambooMat = new three.MeshLambertMaterial({ color: "#CFA45E" });
  for (const bx of [-0.46, 0.46]) {
    const bucket = new three.Mesh(tahoBucketGeo, steelMat);
    bucket.position.set(bx, 0, 0);
    bucket.castShadow = true;
    taho.add(bucket);
    // Hammered stainless reinforcement hoops + side handle lugs
    for (const hy of [0.19, 0.41]) {
      const hoop = new three.Mesh(new three.TorusGeometry(0.242, 0.008, 4, 12), steelMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(bx, hy, 0);
      taho.add(hoop);
    }
    if (bx < 0) {
      const lid = new three.Mesh(new three.CylinderGeometry(0.245, 0.245, 0.035, 12), steelMat);
      lid.position.set(bx, 0.57, 0);
      const knob = new three.Mesh(new three.BoxGeometry(0.14, 0.04, 0.03), steelMat);
      knob.position.set(bx, 0.605, 0);
      taho.add(lid, knob);
    } else {
      const tofu = new three.Mesh(new three.CircleGeometry(0.215, 12), silkenTofuMat);
      tofu.rotation.x = -Math.PI / 2;
      tofu.position.set(bx, 0.525, 0);
      const arnibalPool = new three.Mesh(new three.CircleGeometry(0.11, 10), arnibalMat);
      arnibalPool.rotation.x = -Math.PI / 2;
      arnibalPool.position.set(bx + 0.04, 0.532, 0.03);
      // Wide flat aluminum taho skimmer + long-handled arnibal syrup ladle
      const skimmerBlade = new three.Mesh(new three.CylinderGeometry(0.068, 0.068, 0.008, 10), steelMat);
      skimmerBlade.position.set(bx - 0.06, 0.54, 0.02);
      skimmerBlade.rotation.z = 0.25;
      const skimmerRod = new three.Mesh(new three.CylinderGeometry(0.008, 0.008, 0.26, 5), steelMat);
      skimmerRod.position.set(bx - 0.12, 0.64, 0.02);
      skimmerRod.rotation.z = 0.42;
      const syrupLadle = new three.Mesh(new three.CylinderGeometry(0.01, 0.01, 0.3, 5), steelMat);
      syrupLadle.position.set(bx + 0.07, 0.63, -0.04);
      syrupLadle.rotation.z = -0.35;
      const ladleBowl = new three.Mesh(new three.SphereGeometry(0.032, 7, 5), steelMat);
      ladleBowl.position.set(bx + 0.03, 0.53, -0.04);
      taho.add(tofu, arnibalPool, skimmerBlade, skimmerRod, syrupLadle, ladleBowl);
    }
    for (const sz of [-0.18, 0.18]) {
      const sling = new three.Mesh(new three.CylinderGeometry(0.01, 0.01, 0.36, 5), darkMetalMat);
      sling.position.set(bx, 0.62, sz * 0.5);
      sling.rotation.x = sz > 0 ? 0.45 : -0.45;
      taho.add(sling);
    }
  }
  // Arched bamboo shoulder pole (pingga) w/ bamboo node rings & wrapped crimson shoulder cloth
  const pinggaCenter = new three.Mesh(softBox(three, 0.54, 0.06, 0.082, 0.016), bambooMat);
  pinggaCenter.position.set(0, 0.8, 0);
  const shoulderCloth = new three.Mesh(softBox(three, 0.26, 0.072, 0.092, 0.014), redPlasticMat);
  shoulderCloth.position.set(0, 0.8, 0);
  taho.add(pinggaCenter, shoulderCloth);
  for (const dir of [-1, 1] as const) {
    const bowArm = new three.Mesh(softBox(three, 0.46, 0.055, 0.078, 0.014), bambooMat);
    bowArm.position.set(dir * 0.46, 0.76, 0);
    bowArm.rotation.z = dir * -0.17;
    const nodeRing = new three.Mesh(new three.BoxGeometry(0.022, 0.066, 0.088), woodMat);
    nodeRing.position.set(dir * 0.3, 0.785, 0);
    taho.add(bowArm, nodeRing);
  }
  // Nested cup stack + plastic spoon cup beside buckets
  for (let c = 0; c < 4; c += 1) {
    const cup = new three.Mesh(new three.CylinderGeometry(0.055, 0.04, 0.095, 8), whitePlasticMat);
    cup.position.set(0.02, 0.048 + c * 0.078, 0.22);
    taho.add(cup);
  }
  const spoonCup = new three.Mesh(new three.CylinderGeometry(0.036, 0.03, 0.09, 7), bluePlasticMat);
  spoonCup.position.set(-0.14, 0.045, 0.24);
  taho.add(spoonCup);
  const tahoSign = makeBatchableSignBox(
    three, 0.96, 0.28, 0.05,
    createMiniSignTexture(three, "TAHO! MAINIIIT!", "EXTRA ARNIBAL · ₱20", "#B45309", "#FEF9C3", anisotropy),
    woodMat, 0.2,
  );
  tahoSign.position.set(0, 1.0, 0.04);
  taho.add(tahoSign);
  villageRoot.add(taho);
  addZoneProxy("taho-cart", to3dX(TAHO_CART_POS.x), 0.6, to3dZ(TAHO_CART_POS.y), 1.4, 1.2, 0.9);

  // 4. BAYSIDE CONCRETE WAITING SHED (ribbed steel roof trusses + painted wooden bench slats!)
  const shed = new three.Group();
  shed.position.set(to3dX(BAYSIDE_SHED_POS.x), 0, to3dZ(BAYSIDE_SHED_POS.y));
  const shedPad = new three.Mesh(softBox(three, 3.44, 0.1, 2.24, 0.02), concreteMat);
  shedPad.position.y = 0.05;
  shedPad.receiveShadow = true;
  const shedBack = new three.Mesh(softBox(three, 3.12, 2.12, 0.18, 0.025), new three.MeshLambertMaterial({ color: "#DBEAFE" }));
  shedBack.position.set(0, 1.12, -0.82);
  shedBack.castShadow = true;
  const shedStripe = new three.Mesh(new three.BoxGeometry(3.16, 0.16, 0.2), bluePlasticMat);
  shedStripe.position.set(0, 0.86, -0.82);
  for (const sx of [-1.42, 1.42]) {
    const col = new three.Mesh(new three.CylinderGeometry(0.072, 0.085, 2.18, 8), concreteMat);
    col.position.set(sx, 1.12, 0.82);
    const band = new three.Mesh(new three.CylinderGeometry(0.082, 0.085, 0.28, 8), yellowMat);
    band.position.set(sx, 0.68, 0.82);
    const wing = new three.Mesh(softBox(three, 0.12, 0.86, 1.56, 0.02), concreteMat);
    wing.position.set(sx, 0.52, 0);
    // Side triangular steel roof truss chord & diagonal web brace
    const trussChord = new three.Mesh(new three.BoxGeometry(0.06, 0.06, 1.72), darkMetalMat);
    trussChord.position.set(sx, 2.08, 0);
    const trussDiag = new three.Mesh(new three.BoxGeometry(0.045, 0.045, 0.72), darkMetalMat);
    trussDiag.position.set(sx, 1.88, 0.54);
    trussDiag.rotation.x = 0.68;
    shed.add(col, band, wing, trussChord, trussDiag);
  }
  const shedRoof = new three.Mesh(softBox(three, 3.56, 0.12, 2.48, 0.02), yeroRoofMat);
  shedRoof.position.set(0, 2.26, -0.04);
  shedRoof.rotation.x = 0.09;
  shedRoof.castShadow = true;
  // Underside longitudinal steel roof purlin ribs
  for (const pz of [-0.66, 0, 0.66]) {
    const purlin = new three.Mesh(new three.BoxGeometry(3.22, 0.055, 0.06), steelMat);
    purlin.position.set(0, 2.17 - pz * 0.09, pz);
    shed.add(purlin);
  }
  // Grounded concrete pedestals + 3 alternating painted blue/white slatted bench planks + backrest rail
  for (const [idx, bz] of ([-0.6, -0.44, -0.28] as const).entries()) {
    const slat = new three.Mesh(
      softBox(three, 2.64, 0.055, 0.13, 0.014),
      idx % 2 === 0 ? bluePlasticMat : whitePlasticMat,
    );
    slat.position.set(0, 0.48, bz);
    shed.add(slat);
  }
  const benchBackRail = new three.Mesh(softBox(three, 2.64, 0.14, 0.055, 0.014), yellowMat);
  benchBackRail.position.set(0, 0.76, -0.71);
  for (const bx of [-0.96, 0.96]) {
    const ped = new three.Mesh(softBox(three, 0.2, 0.42, 0.44, 0.02), concreteMat);
    ped.position.set(bx, 0.24, -0.44);
    shed.add(ped);
  }
  const shedSign = makeBatchableSignBox(
    three, 2.6, 0.42, 0.08,
    createMiniSignTexture(three, "BAYSIDE WAITING SHED", "BAYWALK STOP · BAWAL MAGKALAT", "#1E40AF", "#FEF08A", anisotropy),
    darkMetalMat, 0.22,
  );
  shedSign.position.set(0, 2.28, 1.2);
  shed.add(shedPad, shedBack, shedStripe, shedRoof, benchBackRail, shedSign);
  villageRoot.add(shed);

  // 5. COASTAL MONOBLOCK TAMBAYAN
  const bayTambayan = new three.Group();
  bayTambayan.position.set(to3dX(BAYSIDE_TAMBAYAN_POS.x), 0, to3dZ(BAYSIDE_TAMBAYAN_POS.y));
  const bayPad = new three.Mesh(softBox(three, 3.24, 0.09, 2.44, 0.02), concreteMat);
  bayPad.position.y = 0.045;
  bayPad.receiveShadow = true;
  const bayTable = new three.Mesh(softBox(three, 1.42, 0.07, 0.86, 0.02), whitePlasticMat);
  bayTable.position.set(0, 0.72, 0);
  for (const [tx, tz] of [[-0.58, -0.32], [0.58, -0.32], [-0.58, 0.32], [0.58, 0.32]] as const) {
    const leg = new three.Mesh(new three.CylinderGeometry(0.024, 0.024, 0.7, 6), steelMat);
    leg.position.set(tx, 0.36, tz);
    bayTambayan.add(leg);
  }
  for (const sx of [-0.58, 0.58]) {
    const brace = new three.Mesh(new three.CylinderGeometry(0.015, 0.015, 0.64, 5), steelMat);
    brace.rotation.x = Math.PI / 2;
    brace.position.set(sx, 0.22, 0);
    bayTambayan.add(brace);
  }
  const iceBox = new three.Mesh(softBox(three, 0.48, 0.34, 0.32, 0.03), redPlasticMat);
  iceBox.position.set(1.18, 0.25, 0.62);
  const iceLid = new three.Mesh(softBox(three, 0.5, 0.06, 0.34, 0.016), whitePlasticMat);
  iceLid.position.set(1.18, 0.43, 0.62);
  const iceHandle = new three.Mesh(new three.TorusGeometry(0.14, 0.014, 5, 10, Math.PI), steelMat);
  iceHandle.position.set(1.18, 0.45, 0.62);
  addStripedBeachUmbrella(bayTambayan, 1.56, 1.75, 1.4, greenMat, whitePlasticMat);
  addMonoblockChair(bayTambayan, -0.95, 0, Math.PI / 2, redPlasticMat);
  addMonoblockChair(bayTambayan, 0.95, 0, -Math.PI / 2, bluePlasticMat);
  addMonoblockChair(bayTambayan, 0, -0.78, 0, whitePlasticMat);
  bayTambayan.add(bayPad, bayTable, iceBox, iceLid, iceHandle);
  villageRoot.add(bayTambayan);

  // 6. ILOCOS EMPANADA STREET CART (Griddle Pan, Orange Empanadas, Hanging Vinegar Jars & Menu Board!)
  const emp = new three.Group();
  emp.position.set(to3dX(EMPANADA_CART_POS.x), 0, to3dZ(EMPANADA_CART_POS.y));
  const empWoodMat = new three.MeshLambertMaterial({ color: "#C2410C" });
  const empBody = new three.Mesh(softBox(three, 1.48, 0.68, 0.88, 0.025), empWoodMat);
  empBody.position.set(0, 0.72, 0);
  empBody.castShadow = true;
  const empCounter = new three.Mesh(softBox(three, 1.56, 0.075, 0.96, 0.018), steelMat);
  empCounter.position.set(0, 1.09, 0);
  const empShelf = new three.Mesh(new three.BoxGeometry(1.36, 0.05, 0.78), woodMat);
  empShelf.position.set(0, 0.28, 0);
  for (const hz of [-0.32, 0.32]) {
    const handle = new three.Mesh(new three.CylinderGeometry(0.022, 0.026, 0.44, 6), woodMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0.9, 0.94, hz);
    emp.add(handle);
  }
  // Rimmed cast-iron frying griddle pan w/ side loop handles, golden oil & stainless turner spatula
  const flatPan = new three.Mesh(new three.CylinderGeometry(0.25, 0.22, 0.06, 14), darkMetalMat);
  flatPan.position.set(-0.44, 1.15, -0.04);
  const panRim = new three.Mesh(new three.TorusGeometry(0.245, 0.014, 5, 14), darkMetalMat);
  panRim.rotation.x = Math.PI / 2;
  panRim.position.set(-0.44, 1.18, -0.04);
  for (const phz of [-0.26, 0.26]) {
    const pHandle = new three.Mesh(new three.TorusGeometry(0.036, 0.009, 4, 8, Math.PI), steelMat);
    pHandle.rotation.x = phz > 0 ? Math.PI / 2 : -Math.PI / 2;
    pHandle.position.set(-0.44, 1.17, -0.04 + phz);
    emp.add(pHandle);
  }
  const panOil = new three.Mesh(new three.CircleGeometry(0.21, 12), yellowMat);
  panOil.rotation.x = -Math.PI / 2;
  panOil.position.set(-0.44, 1.182, -0.04);
  const spatula = new three.Mesh(new three.BoxGeometry(0.045, 0.01, 0.24), steelMat);
  spatula.position.set(-0.26, 1.21, 0.14);
  spatula.rotation.set(0.24, -0.4, 0);
  // Stainless-framed clear glass warmer showcasing 5 plump crispy orange half-moon Ilocos Empanadas!
  const empTray = new three.Mesh(softBox(three, 0.56, 0.04, 0.36, 0.01), steelMat);
  empTray.position.set(0.04, 1.145, -0.04);
  const empWarmer = new three.Mesh(new three.BoxGeometry(0.6, 0.26, 0.4), glassCaseMat);
  empWarmer.position.set(0.04, 1.28, -0.04);
  for (const [fx, fz] of [[-0.295, -0.195], [0.375, -0.195], [-0.295, 0.115], [0.375, 0.115]] as const) {
    const post = new three.Mesh(new three.CylinderGeometry(0.009, 0.009, 0.27, 5), steelMat);
    post.position.set(fx, 1.28, fz);
    emp.add(post);
  }
  const empShape = new three.Shape();
  empShape.moveTo(-0.085, 0);
  empShape.absarc(0, 0, 0.085, Math.PI, 0, true);
  empShape.closePath();
  const halfMoonGeo = new three.ExtrudeGeometry(empShape, {
    depth: 0.032, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 10,
  });
  halfMoonGeo.center();
  for (let e = 0; e < 5; e += 1) {
    const pie = new three.Mesh(halfMoonGeo, orangeMat);
    pie.rotation.set(-0.22, (e - 2) * 0.24, 0.08);
    pie.position.set(-0.15 + e * 0.095, 1.21, -0.09 + (e % 2) * 0.11);
    emp.add(pie);
  }
  const fryingPie = new three.Mesh(halfMoonGeo, orangeMat);
  fryingPie.rotation.x = Math.PI / 2;
  fryingPie.position.set(-0.46, 1.198, -0.06);
  emp.add(fryingPie);

  // Papaya/cabbage prep bowl + counter Sukang Iloko bottle + overhead hanging vinegar jar bar!
  const bowl = new three.Mesh(new three.CylinderGeometry(0.11, 0.075, 0.1, 10), whitePlasticMat);
  bowl.position.set(0.52, 1.18, -0.14);
  const papaya = new three.Mesh(new three.SphereGeometry(0.095, 9, 7), greenMat);
  papaya.scale.set(1, 0.55, 1);
  papaya.position.set(0.52, 1.23, -0.14);
  const sukaMat = new three.MeshLambertMaterial({ color: "#29150A" });
  const sukaBottle = new three.Mesh(new three.CylinderGeometry(0.042, 0.046, 0.2, 9), sukaMat);
  sukaBottle.position.set(0.54, 1.23, 0.18);
  const sukaNeck = new three.Mesh(new three.CylinderGeometry(0.02, 0.036, 0.08, 8), sukaMat);
  sukaNeck.position.set(0.54, 1.36, 0.18);
  const sukaCap = new three.Mesh(new three.CylinderGeometry(0.023, 0.023, 0.032, 8), redPlasticMat);
  sukaCap.position.set(0.54, 1.41, 0.18);
  // Hanging vinegar jars suspended from side stainless hook bar
  const jarRailPost = new three.Mesh(new three.CylinderGeometry(0.014, 0.014, 0.72, 6), steelMat);
  jarRailPost.position.set(0.7, 1.48, 0.34);
  const jarRailBar = new three.Mesh(new three.CylinderGeometry(0.012, 0.012, 0.56, 6), steelMat);
  jarRailBar.rotation.z = Math.PI / 2;
  jarRailBar.position.set(0.46, 1.82, 0.34);
  emp.add(jarRailPost, jarRailBar);
  for (const jx of [0.3, 0.54]) {
    const cord = new three.Mesh(new three.CylinderGeometry(0.005, 0.005, 0.12, 4), steelMat);
    cord.position.set(jx, 1.76, 0.34);
    const hangJar = new three.Mesh(new three.CylinderGeometry(0.042, 0.045, 0.13, 8), sukaMat);
    hangJar.position.set(jx, 1.63, 0.34);
    const hangCap = new three.Mesh(new three.CylinderGeometry(0.032, 0.032, 0.026, 8), redPlasticMat);
    hangCap.position.set(jx, 1.705, 0.34);
    emp.add(cord, hangJar, hangCap);
  }
  // Side wooden A-frame chalkboard menu board (0 extra draw calls — merges into Lambert VC!)
  const menuGroup = new three.Group();
  menuGroup.position.set(-1.12, 0, 0.24);
  menuGroup.rotation.y = 0.32;
  const menuFrame = new three.Mesh(softBox(three, 0.54, 0.78, 0.06, 0.015), woodMat);
  menuFrame.position.set(0, 0.44, 0);
  menuFrame.rotation.x = -0.14;
  const menuBoard = new three.Mesh(new three.BoxGeometry(0.46, 0.66, 0.072), darkMetalMat);
  menuBoard.position.set(0, 0.44, 0);
  menuBoard.rotation.x = -0.14;
  const menuHeader = new three.Mesh(new three.BoxGeometry(0.38, 0.09, 0.08), orangeMat);
  menuHeader.position.set(0, 0.65, 0.028);
  menuHeader.rotation.x = -0.14;
  for (const my of [0.5, 0.38, 0.26]) {
    const chalkLine = new three.Mesh(new three.BoxGeometry(0.34, 0.03, 0.08), whitePlasticMat);
    chalkLine.position.set(0, my, (0.44 - my) * 0.14);
    chalkLine.rotation.x = -0.14;
    menuGroup.add(chalkLine);
  }
  const menuProp = new three.Mesh(new three.BoxGeometry(0.46, 0.72, 0.04), woodMat);
  menuProp.position.set(0, 0.38, -0.2);
  menuProp.rotation.x = 0.26;
  menuGroup.add(menuFrame, menuBoard, menuHeader, menuProp);
  emp.add(menuGroup);

  for (const wx of [-0.54, 0.54]) {
    for (const wz of [-0.47, 0.47]) {
      addSpokedCartWheel(emp, wx, 0.26, wz, 0.26);
    }
  }
  addStripedBeachUmbrella(emp, 1.78, 1.5, 1.24, orangeMat, whitePlasticMat);
  const empSign = makeBatchableSignBox(
    three, 1.38, 0.34, 0.06,
    createMiniSignTexture(three, "ILOCOS EMPANADA", "SUKANG ILOKO · LONGGANISA · ₱55", "#C2410C", "#FEF08A", anisotropy),
    darkMetalMat, 0.22,
  );
  empSign.position.set(0, 0.72, 0.465);
  emp.add(
    empBody, empCounter, empShelf, flatPan, panRim, panOil, spatula, empTray, empWarmer,
    bowl, papaya, sukaBottle, sukaNeck, sukaCap, empSign,
  );
  villageRoot.add(emp);
  addZoneProxy("empanada-cart", to3dX(EMPANADA_CART_POS.x), 1.0, to3dZ(EMPANADA_CART_POS.y), 1.8, 2.2, 1.3);
}
