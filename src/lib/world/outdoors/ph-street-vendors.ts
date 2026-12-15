import type * as THREE from "three";
import { createMiniSignTexture } from "@/lib/world/outdoors/district-shared";
import {
  BAYSIDE_SHED_POS,
  BAYSIDE_TAMBAYAN_POS,
  FISHBALL_CART_POS,
  PISO_WIFI_POS,
  SARI_SARI_POS,
  SORBETES_CART_POS,
  TAHO_CART_POS,
} from "@/lib/world/outdoors/filipino-acnh-anchors";
import {
  createPisoWifiPanelTexture,
  createSariSariSachetsTexture,
} from "@/lib/world/outdoors/ph-street-textures";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createSoftRadialTexture } from "@/lib/world/three-textures";
import { makeFrontSignBox, type HitProxyKit } from "@/lib/world/three-utils";

export interface PhStreetVendorsHandles {
  interactables: THREE.Object3D[];
  pisoScreenMat: THREE.MeshStandardMaterial;
  sariBulbMat: THREE.MeshStandardMaterial;
}

/**
 * Builds iconic Philippine neighborhood vendors & sidewalk hangouts:
 * - Aling Nena's Sari-Sari Store (steel window grille, hanging sachets, soda cooler, monoblocks)
 * - Piso WiFi / PisoNet Vendo Station + Monoblock Tambayan
 * - Fishball / Kikiam / Kwek-Kwek Cart (bright orange umbrella, fryer wok, 3 dipping sauce jars)
 * - Sorbetes ("Dirty Ice Cream") Cart + Manong's Taho Buckets ("Pingga")
 * - Bayside Concrete Waiting Shed + Coastal Tambayan Table (replacing southern Bahay Kubos)
 */
export function buildPhStreetVendors(
  three: typeof THREE,
  villageRoot: THREE.Object3D,
  proxyKit: HitProxyKit,
  anisotropy: number,
): PhStreetVendorsHandles {
  const interactables: THREE.Object3D[] = [];
  const addZoneProxy = (
    id: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => {
    const proxy = proxyKit.create("interactKind", "zone", "interactId", id, w, h, d, x, y, z);
    villageRoot.add(proxy);
    interactables.push(proxy);
  };

  const concreteMat = new three.MeshLambertMaterial({ color: "#E2E8F0" });
  const roofGalvMat = new three.MeshStandardMaterial({ color: "#94A3B8", roughness: 0.42, metalness: 0.55 });
  const steelMat = new three.MeshStandardMaterial({ color: "#E2E8F0", roughness: 0.24, metalness: 0.72 });
  const darkMetalMat = new three.MeshLambertMaterial({ color: "#334155" });
  const woodMat = new three.MeshLambertMaterial({ color: "#A97449" });
  const redPlasticMat = new three.MeshLambertMaterial({ color: "#DC2626" });
  const bluePlasticMat = new three.MeshLambertMaterial({ color: "#2563EB" });
  const whitePlasticMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const orangeUmbMat = new three.MeshLambertMaterial({ color: "#F97316" });
  const yellowMat = new three.MeshLambertMaterial({ color: "#FACC15" });
  const greenMat = new three.MeshLambertMaterial({ color: "#15803D" });

  const sariBulbMat = new three.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FDE047",
    emissiveIntensity: 0.4,
    roughness: 0.25,
  });
  const pisoScreenMat = new three.MeshStandardMaterial({
    map: createPisoWifiPanelTexture(three, anisotropy),
    emissive: "#38BDF8",
    emissiveIntensity: 0.28,
    roughness: 0.3,
  });

  const aoTex = createSoftRadialTexture(three, "rgba(20, 32, 24, 0.38)", "rgba(20, 32, 24, 0)");
  const aoMat = new three.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false });

  const addMonoblockChair = (parent: THREE.Object3D, x: number, z: number, rotY: number, mat: THREE.Material) => {
    const cg = new three.Group();
    cg.position.set(x, 0, z);
    cg.rotation.y = rotY;
    const seat = new three.Mesh(new three.BoxGeometry(0.42, 0.05, 0.4), mat);
    seat.position.y = 0.42;
    const back = new three.Mesh(new three.BoxGeometry(0.4, 0.42, 0.05), mat);
    back.position.set(0, 0.64, -0.18);
    for (const [lx, lz] of [[-0.17, -0.16], [0.17, -0.16], [-0.17, 0.16], [0.17, 0.16]] as const) {
      const leg = new three.Mesh(new three.CylinderGeometry(0.022, 0.02, 0.42, 6), mat);
      leg.position.set(lx, 0.21, lz);
      cg.add(leg);
    }
    cg.add(seat, back);
    parent.add(cg);
  };

  // 1. ALING NENA'S SARI-SARI STORE (East Lawn — freed Bahay Kubo spot!)
  const sari = new three.Group();
  sari.position.set(to3dX(SARI_SARI_POS.x), 0, to3dZ(SARI_SARI_POS.y));
  const sariAo = new three.Mesh(new three.PlaneGeometry(4.2, 3.6), aoMat);
  sariAo.rotation.x = -Math.PI / 2;
  sariAo.position.y = 0.016;
  const sariPad = new three.Mesh(new three.BoxGeometry(3.6, 0.1, 2.7), concreteMat);
  sariPad.position.set(0, 0.05, 0.1);
  sariPad.receiveShadow = true;
  const sariWallMat = new three.MeshLambertMaterial({ color: "#FEF3C7" });
  const sariBody = new three.Mesh(new three.BoxGeometry(2.95, 2.25, 2.05), sariWallMat);
  sariBody.position.set(0, 1.22, -0.15);
  sariBody.castShadow = true;
  sariBody.receiveShadow = true;
  // Red lower concrete wainscot + stainless serving counter ledge
  const sariWainscot = new three.Mesh(new three.BoxGeometry(3.0, 0.88, 2.08), redPlasticMat);
  sariWainscot.position.set(0, 0.54, -0.15);
  const counterLedge = new three.Mesh(new three.BoxGeometry(1.9, 0.08, 0.36), woodMat);
  counterLedge.position.set(0, 0.98, 1.0);
  // Dark interior counter alcove + security steel window grilles
  const alcove = new three.Mesh(new three.BoxGeometry(1.72, 0.92, 0.12), darkMetalMat);
  alcove.position.set(0, 1.46, 0.84);
  for (let gx = -0.7; gx <= 0.72; gx += 0.28) {
    const bar = new three.Mesh(new three.CylinderGeometry(0.015, 0.015, 0.92, 5), steelMat);
    bar.position.set(gx, 1.46, 0.91);
    sari.add(bar);
  }
  // Hanging shampoo / coffee sachets curtain!
  const sachetsMat = new three.MeshLambertMaterial({
    map: createSariSariSachetsTexture(three, anisotropy),
    transparent: true,
    alphaTest: 0.2,
    side: three.DoubleSide,
  });
  const sachetsCurtain = new three.Mesh(new three.PlaneGeometry(1.75, 0.82), sachetsMat);
  sachetsCurtain.position.set(0, 1.56, 0.98);
  // Slanted galvanized Yero tin roof + protruding rain awning + warm hanging bulb
  const yeroRoof = new three.Mesh(new three.BoxGeometry(3.45, 0.1, 2.95), roofGalvMat);
  yeroRoof.position.set(0, 2.48, 0.15);
  yeroRoof.rotation.x = 0.12;
  yeroRoof.castShadow = true;
  const sariBulb = new three.Mesh(new three.SphereGeometry(0.08, 8, 6), sariBulbMat);
  sariBulb.position.set(0, 2.18, 1.12);
  // Iconic red branded Soda Cooler fridge beside storefront
  const cooler = new three.Mesh(new three.BoxGeometry(0.68, 1.48, 0.62), redPlasticMat);
  cooler.position.set(1.88, 0.84, 0.18);
  cooler.castShadow = true;
  const coolerGlass = new three.Mesh(new three.BoxGeometry(0.54, 0.92, 0.04), new three.MeshLambertMaterial({ color: "#BAE6FD" }));
  coolerGlass.position.set(1.88, 1.0, 0.49);
  // Front Sari-Sari signboard ("ALING NENA'S SARI-SARI STORE · LOAD · ICE · SOFTDRINKS")
  const sariSign = makeFrontSignBox(
    three, 2.65, 0.48, 0.09,
    createMiniSignTexture(three, "ALING NENA'S SARI-SARI", "E-LOAD · ICE · SOFTDRINKS", "#DC2626", "#FEF08A", anisotropy),
    darkMetalMat, 0.25,
  );
  sariSign.position.set(0, 2.48, 1.58);
  // Wooden Tambayan bench + monoblock stools out front
  const sariBench = new three.Mesh(new three.BoxGeometry(1.45, 0.08, 0.36), woodMat);
  sariBench.position.set(-0.55, 0.42, 1.52);
  addMonoblockChair(sari, 1.15, 1.55, -0.4, bluePlasticMat);
  sari.add(sariAo, sariPad, sariBody, sariWainscot, counterLedge, alcove, sachetsCurtain, yeroRoof, sariBulb, cooler, coolerGlass, sariSign, sariBench);
  villageRoot.add(sari);
  addZoneProxy("sari-sari", to3dX(SARI_SARI_POS.x), 1.2, to3dZ(SARI_SARI_POS.y), 3.6, 2.5, 2.8);

  // 2. PISO WIFI / PISONET VENDO + WEST MONOBLOCK TAMBAYAN (West Lawn — freed Bahay Kubo spot!)
  const piso = new three.Group();
  piso.position.set(to3dX(PISO_WIFI_POS.x), 0, to3dZ(PISO_WIFI_POS.y));
  const pisoPad = new three.Mesh(new three.BoxGeometry(3.2, 0.09, 2.6), concreteMat);
  pisoPad.position.set(0, 0.045, 0);
  pisoPad.receiveShadow = true;
  // Concrete overhang shed covering the Piso WiFi machine
  const pisoBack = new three.Mesh(new three.BoxGeometry(2.5, 2.15, 0.16), new three.MeshLambertMaterial({ color: "#E0F2FE" }));
  pisoBack.position.set(0, 1.12, -0.88);
  pisoBack.castShadow = true;
  const pisoRoof = new three.Mesh(new three.BoxGeometry(2.9, 0.1, 1.9), roofGalvMat);
  pisoRoof.position.set(0, 2.26, -0.15);
  pisoRoof.rotation.x = 0.09;
  pisoRoof.castShadow = true;
  for (const px of [-1.2, 1.2]) {
    const col = new three.Mesh(new three.CylinderGeometry(0.05, 0.05, 2.16, 7), darkMetalMat);
    col.position.set(px, 1.12, 0.65);
    piso.add(col);
  }
  // Glowing Piso WiFi metal cabinet + WiFi router antennae
  const pisoBox = new three.Mesh(new three.BoxGeometry(0.72, 1.42, 0.56), bluePlasticMat);
  pisoBox.position.set(-0.62, 0.8, -0.45);
  pisoBox.castShadow = true;
  const pisoFront = new three.Mesh(new three.PlaneGeometry(0.66, 1.26), pisoScreenMat);
  pisoFront.position.set(-0.62, 0.82, -0.16);
  for (const ax of [-0.82, -0.42]) {
    const ant = new three.Mesh(new three.CylinderGeometry(0.014, 0.018, 0.42, 5), darkMetalMat);
    ant.position.set(ax, 1.72, -0.52);
    piso.add(ant);
  }
  // Blue folding plastic table + 3 classic PH Monoblock chairs (red/white/blue!)
  const tableTop = new three.Mesh(new three.BoxGeometry(1.1, 0.06, 0.72), bluePlasticMat);
  tableTop.position.set(0.62, 0.72, 0.1);
  for (const [tx, tz] of [[0.14, -0.2], [1.1, -0.2], [0.14, 0.4], [1.1, 0.4]] as const) {
    const tLeg = new three.Mesh(new three.CylinderGeometry(0.022, 0.022, 0.7, 6), steelMat);
    tLeg.position.set(tx, 0.36, tz);
    piso.add(tLeg);
  }
  addMonoblockChair(piso, 0.62, 0.72, Math.PI, redPlasticMat);
  addMonoblockChair(piso, 1.26, 0.1, -Math.PI / 2, whitePlasticMat);
  addMonoblockChair(piso, 0.02, 0.55, 0.5, bluePlasticMat);
  const pisoSign = makeFrontSignBox(
    three, 2.35, 0.42, 0.08,
    createMiniSignTexture(three, "OJT PISO WIFI 5G", "₱1 = 15M · ₱5 = 1HR · TAMBAYAN", "#1D4ED8", "#FEF08A", anisotropy),
    darkMetalMat, 0.3,
  );
  pisoSign.position.set(0, 2.24, 0.82);
  piso.add(pisoPad, pisoBack, pisoRoof, pisoBox, pisoFront, tableTop, pisoSign);
  villageRoot.add(piso);
  addZoneProxy("piso-wifi", to3dX(PISO_WIFI_POS.x), 1.1, to3dZ(PISO_WIFI_POS.y), 3.1, 2.3, 2.5);

  // 3. FISHBALL / KIKIAM / KWEK-KWEK STREET FOOD CART (replaces Bamboo Papag beside Campfire!)
  const fb = new three.Group();
  fb.position.set(to3dX(FISHBALL_CART_POS.x), 0, to3dZ(FISHBALL_CART_POS.y));
  const fbBody = new three.Mesh(new three.BoxGeometry(1.48, 0.74, 0.88), woodMat);
  fbBody.position.set(0, 0.68, 0);
  fbBody.castShadow = true;
  const fbCounter = new three.Mesh(new three.BoxGeometry(1.54, 0.08, 0.94), steelMat);
  fbCounter.position.set(0, 1.07, 0);
  // Stainless frying wok + bright orange kwek-kwek tray + 3 dipping sauce jars (sweet, spicy, sukang sili)
  const wok = new three.Mesh(new three.CylinderGeometry(0.28, 0.18, 0.14, 12), darkMetalMat);
  wok.position.set(-0.36, 1.15, 0);
  const oilSurface = new three.Mesh(new three.CircleGeometry(0.24, 12), yellowMat);
  oilSurface.rotation.x = -Math.PI / 2;
  oilSurface.position.set(-0.36, 1.215, 0);
  const kwekTray = new three.Mesh(new three.BoxGeometry(0.36, 0.05, 0.32), steelMat);
  kwekTray.position.set(0.08, 1.13, -0.08);
  for (let k = 0; k < 4; k += 1) {
    const ball = new three.Mesh(new three.SphereGeometry(0.055, 7, 6), orangeUmbMat);
    ball.position.set(0.0 + (k % 2) * 0.14, 1.19, -0.14 + Math.floor(k / 2) * 0.14);
    fb.add(ball);
  }
  const sauceColors = ["#78350F", "#B91C1C", "#FEF3C7"] as const;
  sauceColors.forEach((hex, sIdx) => {
    const jar = new three.Mesh(new three.CylinderGeometry(0.07, 0.07, 0.18, 8), new three.MeshLambertMaterial({ color: hex }));
    jar.position.set(0.48, 1.2, -0.22 + sIdx * 0.22);
    fb.add(jar);
  });
  for (const wx of [-0.54, 0.54]) {
    for (const wz of [-0.46, 0.46]) {
      const wheel = new three.Mesh(new three.CylinderGeometry(0.26, 0.26, 0.08, 10), darkMetalMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.26, wz);
      fb.add(wheel);
    }
  }
  const fbPole = new three.Mesh(new three.CylinderGeometry(0.038, 0.038, 1.5, 7), steelMat);
  fbPole.position.set(0, 1.76, 0);
  const fbUmb = new three.Mesh(new three.ConeGeometry(1.22, 0.5, 8), orangeUmbMat);
  fbUmb.position.set(0, 2.42, 0);
  fbUmb.castShadow = true;
  const fbTrim = new three.Mesh(new three.CylinderGeometry(1.2, 1.22, 0.11, 8, 1, true), yellowMat);
  fbTrim.position.set(0, 2.13, 0);
  const fbSign = makeFrontSignBox(
    three, 1.38, 0.34, 0.06,
    createMiniSignTexture(three, "FISHBALL · KWEK-KWEK", "KIKIAM · SQUIDBALL · ₱10", "#EA580C", "#FEF08A", anisotropy),
    darkMetalMat, 0.22,
  );
  fbSign.position.set(0, 0.72, 0.46);
  fb.add(fbBody, fbCounter, wok, oilSurface, kwekTray, fbPole, fbUmb, fbTrim, fbSign);
  villageRoot.add(fb);
  addZoneProxy("fishball-cart", to3dX(FISHBALL_CART_POS.x), 1.0, to3dZ(FISHBALL_CART_POS.y), 1.8, 2.2, 1.3);

  // 4. SORBETES ("DIRTY ICE CREAM") CART (kept & upgraded with 1-tap click proxy!)
  const sorb = new three.Group();
  sorb.position.set(to3dX(SORBETES_CART_POS.x), 0, to3dZ(SORBETES_CART_POS.y));
  const cartBodyMat = new three.MeshLambertMaterial({ color: "#38BDF8" });
  const cartPinkMat = new three.MeshLambertMaterial({ color: "#FB7185" });
  const cartBox = new three.Mesh(new three.BoxGeometry(1.38, 0.72, 0.86), cartBodyMat);
  cartBox.position.set(0, 0.68, 0);
  cartBox.castShadow = true;
  const cartStripe = new three.Mesh(new three.BoxGeometry(1.42, 0.2, 0.88), yellowMat);
  cartStripe.position.set(0, 0.68, 0);
  const cartLid = new three.Mesh(new three.BoxGeometry(1.44, 0.08, 0.92), steelMat);
  cartLid.position.set(0, 1.07, 0);
  for (const cx of [-0.36, 0, 0.36]) {
    const tub = new three.Mesh(new three.CylinderGeometry(0.14, 0.14, 0.08, 10), steelMat);
    tub.position.set(cx, 1.13, 0);
    sorb.add(tub);
  }
  for (const wx of [-0.52, 0.52]) {
    for (const wz of [-0.46, 0.46]) {
      const wheel = new three.Mesh(new three.CylinderGeometry(0.28, 0.28, 0.08, 10), darkMetalMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.28, wz);
      sorb.add(wheel);
    }
  }
  const umbPole = new three.Mesh(new three.CylinderGeometry(0.04, 0.04, 1.45, 7), steelMat);
  umbPole.position.set(0, 1.72, 0);
  const umbTop = new three.Mesh(new three.ConeGeometry(1.18, 0.48, 8), cartPinkMat);
  umbTop.position.set(0, 2.38, 0);
  umbTop.castShadow = true;
  const umbTrim = new three.Mesh(new three.CylinderGeometry(1.16, 1.18, 0.12, 8, 1, true), yellowMat);
  umbTrim.position.set(0, 2.1, 0);
  const cartSign = makeFrontSignBox(
    three, 1.28, 0.3, 0.06,
    createMiniSignTexture(three, "SORBETES & HALO-HALO", "CHEESE · UBE · MANGO", "#0284C7", "#FEF08A", anisotropy),
    darkMetalMat, 0.22,
  );
  cartSign.position.set(0, 0.72, 0.45);
  sorb.add(cartBox, cartStripe, cartLid, umbPole, umbTop, umbTrim, cartSign);
  villageRoot.add(sorb);
  addZoneProxy("sorbetes-cart", to3dX(SORBETES_CART_POS.x), 1.0, to3dZ(SORBETES_CART_POS.y), 1.7, 2.2, 1.2);

  // 5. MANONG'S TAHO VENDOR STATION (twin shiny aluminum buckets on wooden pingga pole!)
  const taho = new three.Group();
  taho.position.set(to3dX(TAHO_CART_POS.x), 0, to3dZ(TAHO_CART_POS.y));
  for (const bx of [-0.46, 0.46]) {
    const bucket = new three.Mesh(new three.CylinderGeometry(0.24, 0.2, 0.56, 12), steelMat);
    bucket.position.set(bx, 0.28, 0);
    bucket.castShadow = true;
    const lid = new three.Mesh(new three.CylinderGeometry(0.25, 0.25, 0.04, 12), steelMat);
    lid.position.set(bx, 0.57, 0);
    taho.add(bucket, lid);
  }
  const pingga = new three.Mesh(new three.BoxGeometry(1.36, 0.06, 0.08), woodMat);
  pingga.position.set(0, 0.64, 0);
  const tahoSign = makeFrontSignBox(
    three, 0.96, 0.28, 0.05,
    createMiniSignTexture(three, "TAHO! MAINIIIT!", "EXTRA ARNIBAL · ₱20", "#B45309", "#FEF9C3", anisotropy),
    woodMat, 0.2,
  );
  tahoSign.position.set(0, 0.88, 0.04);
  taho.add(pingga, tahoSign);
  villageRoot.add(taho);
  addZoneProxy("taho-cart", to3dX(TAHO_CART_POS.x), 0.6, to3dZ(TAHO_CART_POS.y), 1.4, 1.2, 0.9);

  // 6. BAYSIDE CONCRETE WAITING SHED & COASTAL MONOBLOCK TAMBAYAN (replacing southern Bahay Kubos!)
  const shed = new three.Group();
  shed.position.set(to3dX(BAYSIDE_SHED_POS.x), 0, to3dZ(BAYSIDE_SHED_POS.y));
  const shedPad = new three.Mesh(new three.BoxGeometry(3.4, 0.1, 2.2), concreteMat);
  shedPad.position.y = 0.05;
  shedPad.receiveShadow = true;
  const shedBack = new three.Mesh(new three.BoxGeometry(3.1, 2.1, 0.16), new three.MeshLambertMaterial({ color: "#DBEAFE" }));
  shedBack.position.set(0, 1.1, 0.82);
  shedBack.castShadow = true;
  const shedRoof = new three.Mesh(new three.BoxGeometry(3.5, 0.12, 2.4), roofGalvMat);
  shedRoof.position.set(0, 2.24, 0.05);
  shedRoof.rotation.x = -0.08;
  shedRoof.castShadow = true;
  const shedBench = new three.Mesh(new three.BoxGeometry(2.6, 0.12, 0.52), concreteMat);
  shedBench.position.set(0, 0.48, 0.42);
  const shedSign = makeFrontSignBox(
    three, 2.6, 0.4, 0.08,
    createMiniSignTexture(three, "BRGY. WAITING SHED", "BAYSIDE STOP · BAWAL MAGKALAT", "#1E40AF", "#FEF08A", anisotropy),
    darkMetalMat, 0.22,
  );
  shedSign.position.set(0, 2.24, -1.16);
  shedSign.rotation.y = Math.PI;
  shed.add(shedPad, shedBack, shedRoof, shedBench, shedSign);
  villageRoot.add(shed);

  const bayTambayan = new three.Group();
  bayTambayan.position.set(to3dX(BAYSIDE_TAMBAYAN_POS.x), 0, to3dZ(BAYSIDE_TAMBAYAN_POS.y));
  const bayPad = new three.Mesh(new three.BoxGeometry(3.2, 0.09, 2.4), concreteMat);
  bayPad.position.y = 0.045;
  bayPad.receiveShadow = true;
  const bayTable = new three.Mesh(new three.BoxGeometry(1.4, 0.07, 0.84), whitePlasticMat);
  bayTable.position.set(0, 0.72, 0);
  for (const [tx, tz] of [[-0.58, -0.32], [0.58, -0.32], [-0.58, 0.32], [0.58, 0.32]] as const) {
    const leg = new three.Mesh(new three.CylinderGeometry(0.025, 0.025, 0.7, 6), steelMat);
    leg.position.set(tx, 0.36, tz);
    bayTambayan.add(leg);
  }
  const bayPole = new three.Mesh(new three.CylinderGeometry(0.04, 0.04, 1.75, 7), steelMat);
  bayPole.position.set(0, 1.56, 0);
  const bayUmb = new three.Mesh(new three.ConeGeometry(1.38, 0.52, 8), greenMat);
  bayUmb.position.set(0, 2.42, 0);
  bayUmb.castShadow = true;
  addMonoblockChair(bayTambayan, -0.95, 0, Math.PI / 2, redPlasticMat);
  addMonoblockChair(bayTambayan, 0.95, 0, -Math.PI / 2, bluePlasticMat);
  addMonoblockChair(bayTambayan, 0, -0.78, 0, whitePlasticMat);
  bayTambayan.add(bayPad, bayTable, bayPole, bayUmb);
  villageRoot.add(bayTambayan);

  return { interactables, pisoScreenMat, sariBulbMat };
}
