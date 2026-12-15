import type * as THREE from "three";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import { createMiniSignTexture } from "@/lib/world/outdoors/district-shared";
import {
  BAYSIDE_SHED_POS,
  BAYSIDE_TAMBAYAN_POS,
  EMPANADA_CART_POS,
  FISHBALL_CART_POS,
  SORBETES_CART_POS,
  TAHO_CART_POS,
} from "@/lib/world/outdoors/filipino-acnh-anchors";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { makeFrontSignBox } from "@/lib/world/three-utils";

export interface StreetCartSharedKit {
  readonly concreteMat: THREE.Material;
  readonly yeroRoofMat: THREE.Material;
  readonly steelMat: THREE.Material;
  readonly darkMetalMat: THREE.Material;
  readonly woodMat: THREE.Material;
  readonly redPlasticMat: THREE.Material;
  readonly bluePlasticMat: THREE.Material;
  readonly whitePlasticMat: THREE.Material;
  readonly orangeMat: THREE.Material;
  readonly yellowMat: THREE.Material;
  readonly greenMat: THREE.Material;
  readonly brassMat: THREE.Material;
  readonly glassCaseMat: THREE.Material;
  readonly addMonoblockChair: (
    parent: THREE.Object3D,
    x: number,
    z: number,
    rotY: number,
    mat: THREE.Material,
  ) => void;
}

/** Builds a realistic spoked bicycle-style kariton cart wheel (torus tire + rim + spokes). */
function addSpokedCartWheel(
  three: typeof THREE,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  radius: number,
  darkMat: THREE.Material,
  steelMat: THREE.Material,
): void {
  const wg = new three.Group();
  wg.position.set(x, y, z);
  const tire = new three.Mesh(new three.TorusGeometry(radius - 0.03, 0.032, 7, 14), darkMat);
  const hub = new three.Mesh(new three.CylinderGeometry(0.036, 0.036, 0.06, 8), steelMat);
  hub.rotation.x = Math.PI / 2;
  wg.add(tire, hub);
  const spokeGeo = new three.BoxGeometry(0.012, (radius - 0.04) * 1.9, 0.012);
  for (let s = 0; s < 4; s += 1) {
    const sp = new three.Mesh(spokeGeo, steelMat);
    sp.rotation.z = (Math.PI * s) / 4;
    wg.add(sp);
  }
  parent.add(wg);
}

/** Builds an alternating two-tone scalloped beach umbrella (merges into static vertex-color batch!). */
function addStripedBeachUmbrella(
  three: typeof THREE,
  parent: THREE.Object3D,
  yPoleCenter: number,
  poleH: number,
  radius: number,
  matA: THREE.Material,
  matB: THREE.Material,
  steelMat: THREE.Material,
): void {
  const pole = new three.Mesh(new three.CylinderGeometry(0.036, 0.038, poleH, 7), steelMat);
  pole.position.set(0, yPoleCenter, 0);
  parent.add(pole);

  const apexY = yPoleCenter + poleH * 0.5 + 0.14;
  const gores = 8;
  const goreArc = (Math.PI * 2) / gores;
  for (let i = 0; i < gores; i += 1) {
    const mat = i % 2 === 0 ? matA : matB;
    const gore = new three.Mesh(
      new three.ConeGeometry(radius, 0.48, 2, 1, false, i * goreArc, goreArc),
      mat,
    );
    gore.position.set(0, apexY - 0.12, 0);
    gore.castShadow = i % 2 === 0;
    parent.add(gore);

    const trim = new three.Mesh(
      new three.CylinderGeometry(radius - 0.01, radius, 0.11, 2, 1, true, i * goreArc, goreArc),
      i % 2 === 0 ? matB : matA,
    );
    trim.position.set(0, apexY - 0.41, 0);
    parent.add(trim);
  }
  const finial = new three.Mesh(new three.SphereGeometry(0.055, 7, 6), steelMat);
  finial.position.set(0, apexY + 0.13, 0);
  parent.add(finial);
}

/**
 * Builds sculpted Philippine street food carts & coastal hangouts inside `villageRoot`:
 * - Fishball / Kikiam / Kwek-Kwek Cart (LPG tank, turned wok, sneeze guard, spoked wheels, striped umbrella)
 * - Sorbetes ("Dirty Ice Cream") Cart (knobbed canister lids, waffle cones, brass bell, spoked wheels)
 * - Manong's Taho Vendor Station (turned ribbed aluminum buckets, half-open tofu lid, bowed pingga & cups)
 * - Bayside Concrete Waiting Shed (grounded front columns + striped bumpers + concrete pedestal bench!)
 * - Coastal Monoblock Tambayan (X-leg folding table, striped umbrella, sculpted monoblocks & ice cooler!)
 */
export function buildPhStreetCartsAndSheds(
  three: typeof THREE,
  villageRoot: THREE.Object3D,
  kit: StreetCartSharedKit,
  addZoneProxy: (id: string, x: number, y: number, z: number, w: number, h: number, d: number) => void,
  anisotropy: number,
): void {
  const {
    concreteMat, yeroRoofMat, steelMat, darkMetalMat, woodMat,
    redPlasticMat, bluePlasticMat, whitePlasticMat, orangeMat, yellowMat,
    greenMat, brassMat, glassCaseMat, addMonoblockChair,
  } = kit;

  // 1. FISHBALL / KIKIAM / KWEK-KWEK STREET FOOD CART
  const fb = new three.Group();
  fb.position.set(to3dX(FISHBALL_CART_POS.x), 0, to3dZ(FISHBALL_CART_POS.y));
  const fbBody = new three.Mesh(softBox(three, 1.48, 0.68, 0.88, 0.025), woodMat);
  fbBody.position.set(0, 0.72, 0);
  fbBody.castShadow = true;
  const fbCounter = new three.Mesh(softBox(three, 1.56, 0.075, 0.96, 0.018), steelMat);
  fbCounter.position.set(0, 1.09, 0);
  // Under-shelf + turned blue LPG gas tank w/ brass valve!
  const fbShelf = new three.Mesh(new three.BoxGeometry(1.36, 0.05, 0.78), woodMat);
  fbShelf.position.set(0, 0.28, 0);
  const lpgTank = new three.Mesh(
    turnedProfile(three, [
      [0.14, 0], [0.16, 0.05], [0.16, 0.28], [0.12, 0.34], [0.05, 0.36], [0.08, 0.42], [0.08, 0.44],
    ], 10),
    bluePlasticMat,
  );
  lpgTank.position.set(-0.36, 0.3, 0);
  const lpgValve = new three.Mesh(new three.CylinderGeometry(0.03, 0.03, 0.05, 6), brassMat);
  lpgValve.position.set(-0.36, 0.71, 0);
  // Twin wooden push-handles extending right
  for (const hz of [-0.34, 0.34]) {
    const handle = new three.Mesh(new three.CylinderGeometry(0.024, 0.028, 0.46, 6), woodMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0.92, 0.94, hz);
    fb.add(handle);
  }
  // Turned concave kawali wok + sizzling golden oil + floating fishballs + skimmer ladle
  const wok = new three.Mesh(
    turnedProfile(three, [[0.08, 0], [0.18, 0.03], [0.27, 0.11], [0.29, 0.15], [0.26, 0.15]], 12),
    darkMetalMat,
  );
  wok.position.set(-0.38, 1.12, 0);
  const oilSurface = new three.Mesh(new three.CircleGeometry(0.24, 12), yellowMat);
  oilSurface.rotation.x = -Math.PI / 2;
  oilSurface.position.set(-0.38, 1.225, 0);
  const skimmer = new three.Mesh(new three.CylinderGeometry(0.012, 0.012, 0.38, 5), steelMat);
  skimmer.position.set(-0.18, 1.32, -0.1);
  skimmer.rotation.z = -0.62;
  // Clear glass sneeze-guard showcase over bright orange kwek-kwek & bamboo skewer cup
  const kwekTray = new three.Mesh(softBox(three, 0.38, 0.045, 0.34, 0.01), steelMat);
  kwekTray.position.set(0.08, 1.15, -0.06);
  const sneezeGuard = new three.Mesh(new three.BoxGeometry(0.42, 0.24, 0.38), glassCaseMat);
  sneezeGuard.position.set(0.08, 1.26, -0.06);
  for (let k = 0; k < 4; k += 1) {
    const ball = new three.Mesh(new three.SphereGeometry(0.052, 7, 6), orangeMat);
    ball.position.set(0.0 + (k % 2) * 0.14, 1.21, -0.12 + Math.floor(k / 2) * 0.14);
    fb.add(ball);
  }
  const skewerCup = new three.Mesh(new three.CylinderGeometry(0.045, 0.038, 0.14, 8), whitePlasticMat);
  skewerCup.position.set(0.26, 1.19, 0.26);
  // 3 Dipping sauce jars (Manong's sweet brown, spicy red, sukang sili) w/ serving ladles
  const sauceColors = ["#78350F", "#B91C1C", "#FEF3C7"] as const;
  sauceColors.forEach((hex, sIdx) => {
    const jarZ = -0.24 + sIdx * 0.24;
    const jar = new three.Mesh(
      new three.CylinderGeometry(0.072, 0.068, 0.18, 9),
      new three.MeshLambertMaterial({ color: hex }),
    );
    jar.position.set(0.5, 1.21, jarZ);
    const ladle = new three.Mesh(new three.CylinderGeometry(0.008, 0.008, 0.18, 5), steelMat);
    ladle.position.set(0.52, 1.32, jarZ);
    ladle.rotation.z = -0.28;
    fb.add(jar, ladle);
  });
  for (const wx of [-0.54, 0.54]) {
    for (const wz of [-0.47, 0.47]) {
      addSpokedCartWheel(three, fb, wx, 0.26, wz, 0.26, darkMetalMat, steelMat);
    }
  }
  addStripedBeachUmbrella(three, fb, 1.78, 1.5, 1.24, orangeMat, whitePlasticMat, steelMat);
  const fbSign = makeFrontSignBox(
    three, 1.38, 0.34, 0.06,
    createMiniSignTexture(three, "FISHBALL · KWEK-KWEK", "KIKIAM · SQUIDBALL · ₱10", "#EA580C", "#FEF08A", anisotropy),
    darkMetalMat, 0.22,
  );
  fbSign.position.set(0, 0.72, 0.465);
  fb.add(fbBody, fbCounter, fbShelf, lpgTank, lpgValve, wok, oilSurface, skimmer, kwekTray, sneezeGuard, skewerCup, fbSign);
  villageRoot.add(fb);
  addZoneProxy("fishball-cart", to3dX(FISHBALL_CART_POS.x), 1.0, to3dZ(FISHBALL_CART_POS.y), 1.8, 2.2, 1.3);

  // 2. TORBETET ("DIRTY ICE CREAM") CARRETA CART
  const sorb = new three.Group();
  sorb.position.set(to3dX(SORBETES_CART_POS.x), 0, to3dZ(SORBETES_CART_POS.y));
  const cartBodyMat = new three.MeshLambertMaterial({ color: "#38BDF8" });
  const cartPinkMat = new three.MeshLambertMaterial({ color: "#FB7185" });
  const cartBox = new three.Mesh(softBox(three, 1.38, 0.72, 0.86, 0.03), cartBodyMat);
  cartBox.position.set(0, 0.68, 0);
  cartBox.castShadow = true;
  const cartStripe = new three.Mesh(softBox(three, 1.42, 0.18, 0.89, 0.015), yellowMat);
  cartStripe.position.set(0, 0.68, 0);
  const cartTrimTop = new three.Mesh(softBox(three, 1.44, 0.075, 0.92, 0.018), steelMat);
  cartTrimTop.position.set(0, 1.07, 0);
  // 3 stainless ice-cream tub covers w/ round brass pull knobs + cone holder rack + hanging hand-bell!
  for (const cx of [-0.36, 0, 0.36]) {
    const tub = new three.Mesh(new three.CylinderGeometry(0.145, 0.145, 0.07, 10), steelMat);
    tub.position.set(cx, 1.13, -0.04);
    const knob = new three.Mesh(new three.SphereGeometry(0.03, 7, 6), brassMat);
    knob.position.set(cx, 1.18, -0.04);
    sorb.add(tub, knob);
  }
  const coneStand = new three.Mesh(new three.CylinderGeometry(0.055, 0.065, 0.24, 8), woodMat);
  coneStand.position.set(0.58, 1.22, 0.26);
  const brassBell = new three.Mesh(new three.ConeGeometry(0.065, 0.1, 8), brassMat);
  brassBell.position.set(-0.74, 0.96, 0.28);
  for (const hz of [-0.3, 0.3]) {
    const handle = new three.Mesh(new three.CylinderGeometry(0.022, 0.026, 0.44, 6), woodMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(-0.88, 0.92, hz);
    sorb.add(handle);
  }
  for (const wx of [-0.52, 0.52]) {
    for (const wz of [-0.47, 0.47]) {
      addSpokedCartWheel(three, sorb, wx, 0.28, wz, 0.28, darkMetalMat, steelMat);
    }
  }
  addStripedBeachUmbrella(three, sorb, 1.74, 1.46, 1.18, cartPinkMat, yellowMat, steelMat);
  const cartSign = makeFrontSignBox(
    three, 1.28, 0.3, 0.06,
    createMiniSignTexture(three, "TORBETET & HALO-HALO", "CHEESE · UBE · MANGO", "#0284C7", "#FEF08A", anisotropy),
    darkMetalMat, 0.22,
  );
  cartSign.position.set(0, 0.72, 0.465);
  sorb.add(cartBox, cartStripe, cartTrimTop, coneStand, brassBell, cartSign);
  villageRoot.add(sorb);
  addZoneProxy("sorbetes-cart", to3dX(SORBETES_CART_POS.x), 1.0, to3dZ(SORBETES_CART_POS.y), 1.7, 2.2, 1.2);

  // 3. MANONG'S TAHO VENDOR STATION (flush atop Bayan Terminal NE concrete pad y=0.036m)
  const taho = new three.Group();
  taho.position.set(to3dX(TAHO_CART_POS.x), 0.036, to3dZ(TAHO_CART_POS.y));
  const tahoBucketGeo = turnedProfile(
    three,
    [
      [0.19, 0], [0.21, 0.03], [0.215, 0.18], [0.23, 0.2], [0.218, 0.22],
      [0.23, 0.4], [0.245, 0.42], [0.235, 0.44], [0.25, 0.56], [0.22, 0.56], [0.22, 0.5],
    ],
    12,
  );
  const silkenTofuMat = new three.MeshLambertMaterial({ color: "#FFFDF5" });
  const arnibalMat = new three.MeshLambertMaterial({ color: "#78350F" });
  for (const bx of [-0.46, 0.46]) {
    const bucket = new three.Mesh(tahoBucketGeo, steelMat);
    bucket.position.set(bx, 0, 0);
    bucket.castShadow = true;
    taho.add(bucket);
    if (bx < 0) {
      // Closed main tofu bucket with raised handle knob
      const lid = new three.Mesh(new three.CylinderGeometry(0.245, 0.245, 0.035, 12), steelMat);
      lid.position.set(bx, 0.57, 0);
      const knob = new three.Mesh(new three.BoxGeometry(0.14, 0.04, 0.03), steelMat);
      knob.position.set(bx, 0.605, 0);
      taho.add(lid, knob);
    } else {
      // Open bucket showing silken tofu + rich brown arnibal & sago surface + scooped ladle!
      const tofu = new three.Mesh(new three.CircleGeometry(0.215, 12), silkenTofuMat);
      tofu.rotation.x = -Math.PI / 2;
      tofu.position.set(bx, 0.525, 0);
      const arnibalPool = new three.Mesh(new three.CircleGeometry(0.11, 10), arnibalMat);
      arnibalPool.rotation.x = -Math.PI / 2;
      arnibalPool.position.set(bx + 0.04, 0.532, 0.03);
      const scoop = new three.Mesh(new three.CylinderGeometry(0.01, 0.01, 0.28, 5), steelMat);
      scoop.position.set(bx + 0.06, 0.62, -0.04);
      scoop.rotation.z = -0.35;
      taho.add(tofu, arnibalPool, scoop);
    }
    // Twin sling rods linking bucket lugs up to the pingga pole
    for (const sz of [-0.18, 0.18]) {
      const sling = new three.Mesh(new three.CylinderGeometry(0.01, 0.01, 0.34, 5), darkMetalMat);
      sling.position.set(bx, 0.62, sz * 0.5);
      sling.rotation.x = sz > 0 ? 0.45 : -0.45;
      taho.add(sling);
    }
  }
  const pingga = new three.Mesh(softBox(three, 1.38, 0.065, 0.085, 0.018), woodMat);
  pingga.position.set(0, 0.76, 0);
  // Mini stack of clear/white taho cups beside bucket
  for (let c = 0; c < 3; c += 1) {
    const cup = new three.Mesh(new three.CylinderGeometry(0.055, 0.04, 0.1, 8), whitePlasticMat);
    cup.position.set(0.02, 0.05 + c * 0.085, 0.22);
    taho.add(cup);
  }
  const tahoSign = makeFrontSignBox(
    three, 0.96, 0.28, 0.05,
    createMiniSignTexture(three, "TAHO! MAINIIIT!", "EXTRA ARNIBAL · ₱20", "#B45309", "#FEF9C3", anisotropy),
    woodMat, 0.2,
  );
  tahoSign.position.set(0, 0.98, 0.04);
  taho.add(pingga, tahoSign);
  villageRoot.add(taho);
  addZoneProxy("taho-cart", to3dX(TAHO_CART_POS.x), 0.6, to3dZ(TAHO_CART_POS.y), 1.4, 1.2, 0.9);

  // 4. BAYSIDE CONCRETE WAITING SHED (facing South toward South Baywalk Expressway & camera!)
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
  // Two sturdy front concrete/steel columns with yellow safety bands facing South (+Z)
  for (const sx of [-1.42, 1.42]) {
    const col = new three.Mesh(new three.CylinderGeometry(0.072, 0.085, 2.18, 8), concreteMat);
    col.position.set(sx, 1.12, 0.82);
    col.castShadow = true;
    const band = new three.Mesh(new three.CylinderGeometry(0.082, 0.085, 0.28, 8), yellowMat);
    band.position.set(sx, 0.68, 0.82);
    // Side low windbreak half-wall tying column to rear wall
    const wing = new three.Mesh(softBox(three, 0.12, 0.86, 1.56, 0.02), concreteMat);
    wing.position.set(sx, 0.52, 0);
    shed.add(col, band, wing);
  }
  const shedRoof = new three.Mesh(softBox(three, 3.56, 0.12, 2.48, 0.02), yeroRoofMat);
  shedRoof.position.set(0, 2.26, -0.04);
  shedRoof.rotation.x = 0.09;
  shedRoof.castShadow = true;
  // Grounded pedestal concrete bench facing South
  const shedBench = new three.Mesh(softBox(three, 2.6, 0.11, 0.52, 0.02), concreteMat);
  shedBench.position.set(0, 0.48, -0.44);
  for (const bx of [-0.96, 0.96]) {
    const ped = new three.Mesh(softBox(three, 0.2, 0.4, 0.42, 0.02), bluePlasticMat);
    ped.position.set(bx, 0.24, -0.44);
    shed.add(ped);
  }
  const shedSign = makeFrontSignBox(
    three, 2.6, 0.42, 0.08,
    createMiniSignTexture(three, "BAYSIDE WAITING SHED", "BAYWALK STOP · BAWAL MAGKALAT", "#1E40AF", "#FEF08A", anisotropy),
    darkMetalMat, 0.22,
  );
  shedSign.position.set(0, 2.28, 1.2);
  shed.add(shedPad, shedBack, shedStripe, shedRoof, shedBench, shedSign);
  villageRoot.add(shed);

  // 5. COASTAL MONOBLOCK TAMBAYAN (X-brace folding table, striped umbrella, ice chest & sculpted chairs!)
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
  // Portable red/white picnic cooler box beside tambayan table
  const iceBox = new three.Mesh(softBox(three, 0.48, 0.34, 0.32, 0.03), redPlasticMat);
  iceBox.position.set(1.18, 0.25, 0.62);
  const iceLid = new three.Mesh(softBox(three, 0.5, 0.06, 0.34, 0.016), whitePlasticMat);
  iceLid.position.set(1.18, 0.43, 0.62);
  addStripedBeachUmbrella(three, bayTambayan, 1.56, 1.75, 1.4, greenMat, whitePlasticMat, steelMat);
  addMonoblockChair(bayTambayan, -0.95, 0, Math.PI / 2, redPlasticMat);
  addMonoblockChair(bayTambayan, 0.95, 0, -Math.PI / 2, bluePlasticMat);
  addMonoblockChair(bayTambayan, 0, -0.78, 0, whitePlasticMat);
  bayTambayan.add(bayPad, bayTable, iceBox, iceLid);
  villageRoot.add(bayTambayan);

  // 6. ILOCOS EMPANADA STREET CART (Downtown Promenade facing North City Blvd)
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
  // Sizzling flat frying pan w/ golden oil
  const flatPan = new three.Mesh(new three.CylinderGeometry(0.24, 0.22, 0.05, 14), darkMetalMat);
  flatPan.position.set(-0.44, 1.15, -0.04);
  const panOil = new three.Mesh(new three.CircleGeometry(0.2, 12), yellowMat);
  panOil.rotation.x = -Math.PI / 2;
  panOil.position.set(-0.44, 1.178, -0.04);
  // Clear glass food warmer showcasing 5 plump crispy orange half-moon Ilocos Empanadas!
  const empTray = new three.Mesh(softBox(three, 0.56, 0.04, 0.36, 0.01), steelMat);
  empTray.position.set(0.04, 1.145, -0.04);
  const empWarmer = new three.Mesh(new three.BoxGeometry(0.6, 0.26, 0.4), glassCaseMat);
  empWarmer.position.set(0.04, 1.28, -0.04);
  const empShape = new three.Shape();
  empShape.moveTo(-0.085, 0);
  empShape.absarc(0, 0, 0.085, Math.PI, 0, true);
  empShape.closePath();
  const halfMoonGeo = new three.ExtrudeGeometry(empShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 10,
  });
  halfMoonGeo.center();
  for (let e = 0; e < 5; e += 1) {
    const pie = new three.Mesh(halfMoonGeo, orangeMat);
    pie.rotation.set(-0.22, (e - 2) * 0.24, 0.08);
    pie.position.set(-0.15 + e * 0.095, 1.21, -0.09 + (e % 2) * 0.11);
    emp.add(pie);
  }
  // Shredded green papaya/cabbage prep bowl + dark glass Sukang Iloko bottle w/ red cap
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
  for (const wx of [-0.54, 0.54]) {
    for (const wz of [-0.47, 0.47]) {
      addSpokedCartWheel(three, emp, wx, 0.26, wz, 0.26, darkMetalMat, steelMat);
    }
  }
  addStripedBeachUmbrella(three, emp, 1.78, 1.5, 1.24, orangeMat, whitePlasticMat, steelMat);
  const empSign = makeFrontSignBox(
    three, 1.38, 0.34, 0.06,
    createMiniSignTexture(three, "ILOCOS EMPANADA", "SUKANG ILOKO · LONGGANISA · ₱55", "#C2410C", "#FEF08A", anisotropy),
    darkMetalMat, 0.22,
  );
  empSign.position.set(0, 0.72, 0.465);
  emp.add(
    empBody, empCounter, empShelf, flatPan, panOil, empTray, empWarmer,
    bowl, papaya, sukaBottle, sukaNeck, sukaCap, empSign,
  );
  villageRoot.add(emp);
  addZoneProxy("empanada-cart", to3dX(EMPANADA_CART_POS.x), 1.0, to3dZ(EMPANADA_CART_POS.y), 1.8, 2.2, 1.3);
}
