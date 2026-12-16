import type * as THREE from "three";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import { createMiniSignTexture } from "@/lib/world/outdoors/district-shared";
import {
  FISHBALL_CART_POS,
  SORBETES_CART_POS,
} from "@/lib/world/outdoors/filipino-acnh-anchors";
import { buildExtraPhStreetCartsAndSheds } from "@/lib/world/outdoors/ph-street-carts-extra";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { makeBatchableSignBox } from "@/lib/world/three-utils";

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

/** Builds a realistic 6-spoke bicycle-style kariton cart wheel (tire + chrome rim + 6 spokes + hub). */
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
  const rim = new three.Mesh(new three.TorusGeometry(radius - 0.056, 0.012, 5, 14), steelMat);
  const hub = new three.Mesh(new three.CylinderGeometry(0.038, 0.038, 0.068, 8), steelMat);
  hub.rotation.x = Math.PI / 2;
  wg.add(tire, rim, hub);
  const spokeGeo = new three.BoxGeometry(0.01, (radius - 0.058) * 1.92, 0.01);
  for (let s = 0; s < 6; s += 1) {
    const sp = new three.Mesh(spokeGeo, steelMat);
    sp.rotation.z = (Math.PI * s) / 6;
    wg.add(sp);
  }
  parent.add(wg);
}

/** Builds an alternating two-tone scalloped beach umbrella w/ underside radial ribs (0 shadow splits!). */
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
    const trim = new three.Mesh(
      new three.CylinderGeometry(radius - 0.01, radius, 0.11, 2, 1, true, i * goreArc, goreArc),
      i % 2 === 0 ? matB : matA,
    );
    trim.position.set(0, apexY - 0.41, 0);
    parent.add(gore, trim);
    if (i % 2 === 0) {
      const ra = i * goreArc;
      const rib = new three.Mesh(new three.BoxGeometry(0.018, 0.018, radius * 0.96), steelMat);
      rib.position.set(Math.sin(ra) * radius * 0.46, apexY - 0.25, Math.cos(ra) * radius * 0.46);
      rib.rotation.set(0, ra, 0);
      rib.rotateX(0.32);
      parent.add(rib);
    }
  }
  const finial = new three.Mesh(new three.SphereGeometry(0.055, 7, 6), steelMat);
  finial.position.set(0, apexY + 0.13, 0);
  parent.add(finial);
}

/**
 * Builds sculpted Philippine street food carts & coastal hangouts inside `villageRoot`:
 * - Fishball / Kikiam / Kwek-Kwek Cart (spoked wheels, framed sneeze guard, squeeze sauce bottles, wok + skewer stand)
 * - Sorbetes ("Torbetet") Cart (scalloped metal canopy hood, spoked wheels, pastel cone dispenser, brass bell)
 * - Taho Pingga, Bayside Waiting Shed, Coastal Tambayan & Ilocos Empanada Cart (delegated to `ph-street-carts-extra.ts`)
 */
export function buildPhStreetCartsAndSheds(
  three: typeof THREE,
  villageRoot: THREE.Object3D,
  kit: StreetCartSharedKit,
  addZoneProxy: (id: string, x: number, y: number, z: number, w: number, h: number, d: number) => void,
  anisotropy: number,
): void {
  const {
    steelMat, darkMetalMat, woodMat,
    redPlasticMat, bluePlasticMat, whitePlasticMat, orangeMat, yellowMat,
    brassMat, glassCaseMat,
  } = kit;

  const addWheel = (p: THREE.Object3D, x: number, y: number, z: number, r: number) =>
    addSpokedCartWheel(three, p, x, y, z, r, darkMetalMat, steelMat);
  const addUmbrella = (
    p: THREE.Object3D,
    y: number,
    h: number,
    r: number,
    mA: THREE.Material,
    mB: THREE.Material,
  ) => addStripedBeachUmbrella(three, p, y, h, r, mA, mB, steelMat);

  // 1. FISHBALL / KIKIAM / KWEK-KWEK STREET FOOD CART
  const fb = new three.Group();
  fb.position.set(to3dX(FISHBALL_CART_POS.x), 0, to3dZ(FISHBALL_CART_POS.y));
  const fbBody = new three.Mesh(softBox(three, 1.48, 0.68, 0.88, 0.025), woodMat);
  fbBody.position.set(0, 0.72, 0);
  fbBody.castShadow = true;
  const fbCounter = new three.Mesh(softBox(three, 1.56, 0.075, 0.96, 0.018), steelMat);
  fbCounter.position.set(0, 1.09, 0);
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
  for (const hz of [-0.34, 0.34]) {
    const handle = new three.Mesh(new three.CylinderGeometry(0.024, 0.028, 0.46, 6), woodMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0.92, 0.94, hz);
    fb.add(handle);
  }
  // Turned concave kawali wok + sizzling golden oil + floating fishballs + wire skimmer ladle
  const wok = new three.Mesh(
    turnedProfile(three, [[0.08, 0], [0.18, 0.03], [0.27, 0.11], [0.29, 0.15], [0.26, 0.15]], 12),
    darkMetalMat,
  );
  wok.position.set(-0.38, 1.12, 0);
  const oilSurface = new three.Mesh(new three.CircleGeometry(0.24, 12), yellowMat);
  oilSurface.rotation.x = -Math.PI / 2;
  oilSurface.position.set(-0.38, 1.225, 0);
  for (const [fx, fz] of [[-0.45, -0.05], [-0.32, 0.04], [-0.42, 0.08], [-0.31, -0.08]] as const) {
    const fbBall = new three.Mesh(new three.SphereGeometry(0.032, 6, 5), whitePlasticMat);
    fbBall.scale.set(1.15, 0.55, 1.15);
    fbBall.position.set(fx, 1.232, fz);
    fb.add(fbBall);
  }
  const skimmer = new three.Mesh(new three.CylinderGeometry(0.012, 0.012, 0.38, 5), steelMat);
  skimmer.position.set(-0.18, 1.32, -0.1);
  skimmer.rotation.z = -0.62;
  const skimmerRing = new three.Mesh(new three.TorusGeometry(0.06, 0.008, 5, 10), steelMat);
  skimmerRing.rotation.x = Math.PI / 2;
  skimmerRing.position.set(-0.29, 1.23, -0.1);
  // Stainless-framed glass sneeze-guard showcase over bright orange kwek-kwek + bamboo skewer stand
  const kwekTray = new three.Mesh(softBox(three, 0.38, 0.045, 0.34, 0.01), steelMat);
  kwekTray.position.set(0.08, 1.15, -0.06);
  const sneezeGuard = new three.Mesh(new three.BoxGeometry(0.42, 0.24, 0.38), glassCaseMat);
  sneezeGuard.position.set(0.08, 1.26, -0.06);
  for (const [px, pz] of [[-0.125, -0.245], [0.285, -0.245], [-0.125, 0.125], [0.285, 0.125]] as const) {
    const sgPost = new three.Mesh(new three.CylinderGeometry(0.009, 0.009, 0.25, 5), steelMat);
    sgPost.position.set(px, 1.26, pz);
    fb.add(sgPost);
  }
  const sgTopBar = new three.Mesh(new three.BoxGeometry(0.42, 0.016, 0.016), steelMat);
  sgTopBar.position.set(0.08, 1.385, 0.125);
  for (let k = 0; k < 4; k += 1) {
    const ball = new three.Mesh(new three.SphereGeometry(0.052, 7, 6), orangeMat);
    ball.position.set(0.0 + (k % 2) * 0.14, 1.21, -0.12 + Math.floor(k / 2) * 0.14);
    fb.add(ball);
  }
  const skewerCup = new three.Mesh(new three.CylinderGeometry(0.048, 0.038, 0.15, 8), whitePlasticMat);
  skewerCup.position.set(0.24, 1.195, 0.26);
  for (let st = 0; st < 5; st += 1) {
    const stick = new three.Mesh(new three.CylinderGeometry(0.005, 0.005, 0.24, 4), woodMat);
    stick.position.set(0.22 + (st % 3) * 0.02, 1.27, 0.24 + Math.floor(st / 3) * 0.03);
    stick.rotation.z = (st - 2) * 0.08;
    fb.add(stick);
  }
  // 3 Dipping sauce jars w/ ladles + 3 upright squeeze sauce bottles w/ conical nozzles
  const sauceColors = ["#78350F", "#B91C1C", "#FEF3C7"] as const;
  sauceColors.forEach((hex, sIdx) => {
    const jarZ = -0.24 + sIdx * 0.24;
    const jarMat = new three.MeshLambertMaterial({ color: hex });
    const jar = new three.Mesh(new three.CylinderGeometry(0.072, 0.068, 0.18, 9), jarMat);
    jar.position.set(0.5, 1.21, jarZ);
    const ladle = new three.Mesh(new three.CylinderGeometry(0.008, 0.008, 0.18, 5), steelMat);
    ladle.position.set(0.52, 1.32, jarZ);
    ladle.rotation.z = -0.28;
    fb.add(jar, ladle);
  });
  const squeezeMats = [redPlasticMat, yellowMat, whitePlasticMat] as const;
  squeezeMats.forEach((sMat, idx) => {
    const bx = -0.16 + idx * 0.11;
    const bottle = new three.Mesh(new three.CylinderGeometry(0.028, 0.03, 0.14, 7), sMat);
    bottle.position.set(bx, 1.19, 0.34);
    const tip = new three.Mesh(new three.ConeGeometry(0.024, 0.055, 7), sMat);
    tip.position.set(bx, 1.285, 0.34);
    fb.add(bottle, tip);
  });
  for (const wx of [-0.54, 0.54]) {
    for (const wz of [-0.47, 0.47]) {
      addWheel(fb, wx, 0.26, wz, 0.26);
    }
  }
  addUmbrella(fb, 1.78, 1.5, 1.24, orangeMat, whitePlasticMat);
  const fbSign = makeBatchableSignBox(
    three, 1.38, 0.34, 0.06,
    createMiniSignTexture(three, "FISHBALL · KWEK-KWEK", "KIKIAM · SQUIDBALL · ₱10", "#EA580C", "#FEF08A", anisotropy),
    darkMetalMat, 0.22,
  );
  fbSign.position.set(0, 0.72, 0.465);
  fb.add(fbBody, fbCounter, fbShelf, lpgTank, lpgValve, wok, oilSurface, skimmer, skimmerRing, kwekTray, sneezeGuard, sgTopBar, skewerCup, fbSign);
  villageRoot.add(fb);
  addZoneProxy("fishball-cart", to3dX(FISHBALL_CART_POS.x), 1.0, to3dZ(FISHBALL_CART_POS.y), 1.8, 2.2, 1.3);

  // 2. TORBETET ("DIRTY ICE CREAM") CARRETA CART w/ Scalloped Metal Canopy, Spoked Wheels & Cone Dispenser!
  const sorb = new three.Group();
  sorb.position.set(to3dX(SORBETES_CART_POS.x), 0, to3dZ(SORBETES_CART_POS.y));
  const cartBodyMat = new three.MeshLambertMaterial({ color: "#38BDF8" });
  const cartPinkMat = new three.MeshLambertMaterial({ color: "#FB7185" });
  const coneWaferMat = new three.MeshLambertMaterial({ color: "#F59E0B" });
  const cartBox = new three.Mesh(softBox(three, 1.38, 0.72, 0.86, 0.03), cartBodyMat);
  cartBox.position.set(0, 0.68, 0);
  cartBox.castShadow = true;
  const cartStripe = new three.Mesh(softBox(three, 1.42, 0.18, 0.89, 0.015), yellowMat);
  cartStripe.position.set(0, 0.68, 0);
  const cartTrimTop = new three.Mesh(softBox(three, 1.44, 0.075, 0.92, 0.018), steelMat);
  cartTrimTop.position.set(0, 1.07, 0);
  // 3 stainless ice-cream tub covers w/ round brass pull knobs
  for (const cx of [-0.36, 0, 0.36]) {
    const tub = new three.Mesh(new three.CylinderGeometry(0.145, 0.145, 0.07, 10), steelMat);
    tub.position.set(cx, 1.13, -0.04);
    const knob = new three.Mesh(new three.SphereGeometry(0.03, 7, 6), brassMat);
    knob.position.set(cx, 1.18, -0.04);
    sorb.add(tub, knob);
  }
  // Colorful stacked wafer cone dispenser tube + scoop + hanging brass bell w/ wooden grip
  const coneTube = new three.Mesh(new three.CylinderGeometry(0.062, 0.058, 0.28, 9), steelMat);
  coneTube.position.set(0.56, 1.23, 0.24);
  for (let c = 0; c < 4; c += 1) {
    const cone = new three.Mesh(new three.ConeGeometry(0.048, 0.11, 7), c % 2 === 0 ? coneWaferMat : cartPinkMat);
    cone.rotation.x = Math.PI;
    cone.position.set(0.56, 1.36 + c * 0.045, 0.24);
    sorb.add(cone);
  }
  const brassBell = new three.Mesh(new three.ConeGeometry(0.065, 0.1, 8), brassMat);
  brassBell.position.set(-0.74, 0.96, 0.28);
  const bellGrip = new three.Mesh(new three.CylinderGeometry(0.014, 0.016, 0.09, 6), woodMat);
  bellGrip.position.set(-0.74, 1.05, 0.28);
  for (const hz of [-0.3, 0.3]) {
    const handle = new three.Mesh(new three.CylinderGeometry(0.022, 0.026, 0.44, 6), woodMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(-0.88, 0.92, hz);
    sorb.add(handle);
  }
  // Classic painted Pinoy sorbetes arched scalloped sheet-metal canopy hood on 4 corner posts!
  for (const [px, pz] of [[-0.64, -0.38], [0.64, -0.38], [-0.64, 0.38], [0.64, 0.38]] as const) {
    const post = new three.Mesh(new three.CylinderGeometry(0.02, 0.022, 1.08, 6), steelMat);
    post.position.set(px, 1.62, pz);
    sorb.add(post);
  }
  const canopyArch = new three.Mesh(
    new three.CylinderGeometry(0.56, 0.56, 1.54, 12, 1, false, 0, Math.PI),
    cartPinkMat,
  );
  canopyArch.rotation.set(0, Math.PI / 2, Math.PI / 2);
  canopyArch.scale.set(0.48, 1, 1);
  canopyArch.position.set(0, 2.12, 0);
  const canopyStripe = new three.Mesh(new three.BoxGeometry(1.56, 0.07, 0.28), yellowMat);
  canopyStripe.position.set(0, 2.38, 0);
  const canopyFinial = new three.Mesh(new three.SphereGeometry(0.06, 7, 6), brassMat);
  canopyFinial.position.set(0, 2.45, 0);
  // Alternating pink & yellow scalloped valance tabs around front & back canopy eaves
  for (let sc = 0; sc < 7; sc += 1) {
    const sx = -0.66 + sc * 0.22;
    const scMat = sc % 2 === 0 ? yellowMat : cartPinkMat;
    for (const sz of [-0.55, 0.55]) {
      const tab = new three.Mesh(new three.CylinderGeometry(0.095, 0.095, 0.028, 7), scMat);
      tab.rotation.x = Math.PI / 2;
      tab.position.set(sx, 2.09, sz);
      sorb.add(tab);
    }
  }
  for (const wx of [-0.52, 0.52]) {
    for (const wz of [-0.47, 0.47]) {
      addWheel(sorb, wx, 0.28, wz, 0.28);
    }
  }
  const cartSign = makeBatchableSignBox(
    three, 1.28, 0.3, 0.06,
    createMiniSignTexture(three, "TORBETET & HALO-HALO", "CHEESE · UBE · MANGO", "#0284C7", "#FEF08A", anisotropy),
    darkMetalMat, 0.22,
  );
  cartSign.position.set(0, 0.72, 0.465);
  sorb.add(cartBox, cartStripe, cartTrimTop, coneTube, brassBell, bellGrip, canopyArch, canopyStripe, canopyFinial, cartSign);
  villageRoot.add(sorb);
  addZoneProxy("sorbetes-cart", to3dX(SORBETES_CART_POS.x), 1.0, to3dZ(SORBETES_CART_POS.y), 1.7, 2.2, 1.2);

  // 3-6. Taho Pingga, Bayside Waiting Shed, Coastal Tambayan & Ilocos Empanada Cart
  buildExtraPhStreetCartsAndSheds(
    three,
    villageRoot,
    kit,
    { addSpokedCartWheel: addWheel, addStripedBeachUmbrella: addUmbrella },
    addZoneProxy,
    anisotropy,
  );
}
