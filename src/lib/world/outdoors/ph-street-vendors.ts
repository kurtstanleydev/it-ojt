import type * as THREE from "three";
import { softBox } from "@/lib/world/model-geometry";
import { createMiniSignTexture } from "@/lib/world/outdoors/district-shared";
import {
  PISO_WIFI_POS,
  SARI_SARI_POS,
} from "@/lib/world/outdoors/filipino-acnh-anchors";
import { buildPhStreetCartsAndSheds } from "@/lib/world/outdoors/ph-street-carts";
import {
  createCorrugatedYeroTexture,
  createPisoWifiPanelTexture,
  createSariSariSachetsTexture,
  createSodaCoolerGlassTexture,
} from "@/lib/world/outdoors/ph-street-textures";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createSoftRadialTexture } from "@/lib/world/three-textures";
import { makeBatchableSignBox, type HitProxyKit } from "@/lib/world/three-utils";

export interface PhStreetVendorsHandles {
  interactables: THREE.Object3D[];
  pisoScreenMat: THREE.MeshStandardMaterial;
  sariBulbMat: THREE.MeshStandardMaterial;
}

/**
 * Builds iconic sculpted Philippine neighborhood vendors & sidewalk hangouts:
 * - Aling Nena's Sari-Sari Store (corrugated yero roof, propped shutter awning, counter candy jars,
 *   sachets curtain, glowing stocked soda cooler, bottle crate, legged bench & sculpted monoblock)
 * - OJT Piso WiFi 5G Vendo + Monoblock Tambayan (hooded vendo box, coin slot, router, X-brace table)
 * - Street Food Carts (Fishball/Kwek-Kwek, Sorbetes, Taho) + Bayside Waiting Shed & Coastal Tambayan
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

  // Quantized shared materials so optimizeStaticSubtree merges ALL vendor trim into minimal draws!
  const concreteMat = new three.MeshLambertMaterial({ color: "#E2E8F0" });
  const yeroRoofMat = new three.MeshStandardMaterial({
    map: createCorrugatedYeroTexture(three, anisotropy),
    roughness: 0.42,
    metalness: 0.5,
  });
  const steelMat = new three.MeshStandardMaterial({ color: "#E2E8F0", roughness: 0.2, metalness: 0.75 });
  const brassMat = new three.MeshStandardMaterial({ color: "#EAB308", roughness: 0.2, metalness: 0.75 });
  const darkMetalMat = new three.MeshLambertMaterial({ color: "#334155" });
  const woodMat = new three.MeshLambertMaterial({ color: "#A97449" });
  const darkWoodMat = new three.MeshLambertMaterial({ color: "#784C2A" });
  const redPlasticMat = new three.MeshLambertMaterial({ color: "#DC2626" });
  const bluePlasticMat = new three.MeshLambertMaterial({ color: "#2563EB" });
  const whitePlasticMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const orangeMat = new three.MeshLambertMaterial({ color: "#F97316" });
  const yellowMat = new three.MeshLambertMaterial({ color: "#FACC15" });
  const greenMat = new three.MeshLambertMaterial({ color: "#15803D" });
  const glassCaseMat = new three.MeshStandardMaterial({
    color: "#E0F2FE",
    roughness: 0.14,
    metalness: 0.15,
    transparent: true,
    opacity: 0.44,
  });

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

  /** Sculpted Pinoy Monoblock plastic chair w/ splayed legs, curved ventilated backrest & seat lip! */
  const addMonoblockChair = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    rotY: number,
    mat: THREE.Material,
  ) => {
    const cg = new three.Group();
    cg.position.set(x, 0, z);
    cg.rotation.y = rotY;
    const seat = new three.Mesh(softBox(three, 0.44, 0.055, 0.42, 0.022), mat);
    seat.position.y = 0.42;
    // Two side backrest stiles + top curved rail creating the classic vertical center vent slot!
    for (const bx of [-0.14, 0.14]) {
      const stile = new three.Mesh(softBox(three, 0.12, 0.42, 0.045, 0.015), mat);
      stile.position.set(bx, 0.64, -0.19);
      stile.rotation.x = -0.1;
      cg.add(stile);
    }
    const topRail = new three.Mesh(softBox(three, 0.42, 0.11, 0.048, 0.018), mat);
    topRail.position.set(0, 0.81, -0.21);
    topRail.rotation.x = -0.1;
    // Splayed tapered molded legs
    for (const [lx, lz, rz, rx] of [
      [-0.17, -0.16, 0.09, -0.09],
      [0.17, -0.16, -0.09, -0.09],
      [-0.17, 0.16, 0.09, 0.09],
      [0.17, 0.16, -0.09, 0.09],
    ] as const) {
      const leg = new three.Mesh(new three.CylinderGeometry(0.026, 0.017, 0.43, 6), mat);
      leg.position.set(lx, 0.21, lz);
      leg.rotation.set(rx, 0, rz);
      cg.add(leg);
    }
    cg.add(seat, topRail);
    parent.add(cg);
  };

  // 1. ALING NENA'S SARI-SARI STORE (East Lawn)
  const sari = new three.Group();
  sari.position.set(to3dX(SARI_SARI_POS.x), 0, to3dZ(SARI_SARI_POS.y));
  const sariAo = new three.Mesh(new three.PlaneGeometry(4.3, 3.7), aoMat);
  sariAo.rotation.x = -Math.PI / 2;
  sariAo.position.y = 0.016;
  const sariPad = new three.Mesh(softBox(three, 3.68, 0.1, 2.76, 0.02), concreteMat);
  sariPad.position.set(0, 0.05, 0.1);
  sariPad.receiveShadow = true;
  const sariWallMat = new three.MeshLambertMaterial({ color: "#FEF3C7" });
  const sariBody = new three.Mesh(softBox(three, 2.95, 2.25, 2.05, 0.03), sariWallMat);
  sariBody.position.set(0, 1.22, -0.15);
  sariBody.castShadow = true;
  sariBody.receiveShadow = true;
  const sariWainscot = new three.Mesh(softBox(three, 3.01, 0.88, 2.09, 0.02), redPlasticMat);
  sariWainscot.position.set(0, 0.54, -0.15);

  // Wooden counter ledge ("pasamano") + recessed window + framed steel grille w/ serving cutout
  const counterLedge = new three.Mesh(softBox(three, 1.98, 0.085, 0.4, 0.018), woodMat);
  counterLedge.position.set(0, 0.98, 1.02);
  const alcove = new three.Mesh(new three.BoxGeometry(1.74, 0.94, 0.12), darkMetalMat);
  alcove.position.set(0, 1.47, 0.84);
  // Complete perimeter steel window grille frame border
  for (const fy of [1.02, 1.93]) {
    const fH = new three.Mesh(new three.BoxGeometry(1.76, 0.04, 0.045), steelMat);
    fH.position.set(0, fy, 0.91);
    sari.add(fH);
  }
  for (const fx of [-0.86, 0.86]) {
    const fV = new three.Mesh(new three.BoxGeometry(0.04, 0.94, 0.045), steelMat);
    fV.position.set(fx, 1.47, 0.91);
    sari.add(fV);
  }
  for (let gx = -0.7; gx <= 0.72; gx += 0.28) {
    const isCutout = Math.abs(gx) < 0.22;
    const bar = new three.Mesh(new three.CylinderGeometry(0.014, 0.014, isCutout ? 0.56 : 0.92, 5), steelMat);
    bar.position.set(gx, isCutout ? 1.65 : 1.47, 0.91);
    sari.add(bar);
  }
  for (const gy of [1.36, 1.66]) {
    const hBar = new three.Mesh(new three.CylinderGeometry(0.013, 0.013, 1.68, 5), steelMat);
    hBar.rotation.z = Math.PI / 2;
    hBar.position.set(0, gy, 0.91);
    sari.add(hBar);
  }
  // Propped-up timber shutter awning ("tukod") w/ corrugated awning ribs + 5 colorful counter candy garapon jars!
  const awningFlap = new three.Mesh(softBox(three, 1.9, 0.05, 0.58, 0.012), darkWoodMat);
  awningFlap.position.set(0, 1.98, 1.12);
  awningFlap.rotation.x = 0.26;
  for (let rx = -0.8; rx <= 0.82; rx += 0.32) {
    const aRib = new three.Mesh(new three.BoxGeometry(0.036, 0.028, 0.56), steelMat);
    aRib.position.set(rx, 2.015, 1.12);
    aRib.rotation.x = 0.26;
    sari.add(aRib);
  }
  for (const ax of [-0.82, 0.82]) {
    const strut = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.52, 5), darkWoodMat);
    strut.position.set(ax, 1.72, 1.05);
    strut.rotation.x = -0.58;
    sari.add(strut);
  }
  const jarLidMats = [redPlasticMat, bluePlasticMat, yellowMat, orangeMat, greenMat] as const;
  jarLidMats.forEach((lidMat, idx) => {
    const jx = -0.76 + idx * 0.2;
    const jarBody = new three.Mesh(new three.CylinderGeometry(0.064, 0.06, 0.165, 8), whitePlasticMat);
    jarBody.position.set(jx, 1.105, 1.06);
    const candyFill = new three.Mesh(new three.CylinderGeometry(0.056, 0.054, 0.09, 7), lidMat);
    candyFill.position.set(jx, 1.08, 1.065);
    const jarLid = new three.Mesh(new three.CylinderGeometry(0.068, 0.068, 0.04, 8), lidMat);
    jarLid.position.set(jx, 1.198, 1.06);
    sari.add(jarBody, candyFill, jarLid);
  });

  // Hanging shampoo / coffee / chichirya sachets curtain + chrome wire rod + 3D flanking sachet rows
  const sachetRod = new three.Mesh(new three.CylinderGeometry(0.012, 0.012, 1.92, 5), steelMat);
  sachetRod.rotation.z = Math.PI / 2;
  sachetRod.position.set(0, 1.94, 1.02);
  sari.add(sachetRod);
  const sachetMats = [redPlasticMat, yellowMat, bluePlasticMat, orangeMat] as const;
  for (const sx of [-0.94, 0.94]) {
    for (let r = 0; r < 4; r += 1) {
      const pkt = new three.Mesh(new three.BoxGeometry(0.11, 0.12, 0.022), sachetMats[r]!);
      pkt.position.set(sx, 1.8 - r * 0.145, 0.97);
      sari.add(pkt);
    }
  }
  const sachetsMat = new three.MeshLambertMaterial({
    map: createSariSariSachetsTexture(three, anisotropy),
    transparent: true,
    alphaTest: 0.2,
    side: three.DoubleSide,
  });
  const sachetsCurtain = new three.Mesh(new three.PlaneGeometry(1.76, 0.82), sachetsMat);
  sachetsCurtain.position.set(0, 1.56, 0.99);

  // Corrugated galvanized yero tin roof + hanging incandescent bulb w/ cord
  const yeroRoof = new three.Mesh(softBox(three, 3.5, 0.1, 3.0, 0.018), yeroRoofMat);
  yeroRoof.position.set(0, 2.49, 0.16);
  yeroRoof.rotation.x = 0.12;
  yeroRoof.castShadow = true;
  const bulbCord = new three.Mesh(new three.CylinderGeometry(0.01, 0.01, 0.22, 5), darkMetalMat);
  bulbCord.position.set(0, 2.28, 1.14);
  const sariBulb = new three.Mesh(new three.SphereGeometry(0.078, 8, 6), sariBulbMat);
  sariBulb.position.set(0, 2.15, 1.14);

  // Beveled red Soda Cooler fridge w/ stocked glass door, bracketed tubular handle & lower vent grille
  const cooler = new three.Mesh(softBox(three, 0.7, 1.5, 0.64, 0.036), redPlasticMat);
  cooler.position.set(1.88, 0.85, 0.18);
  cooler.castShadow = true;
  const coolerGlassTex = createSodaCoolerGlassTexture(three, anisotropy);
  const coolerGlass = new three.Mesh(
    new three.PlaneGeometry(0.54, 1.04),
    new three.MeshStandardMaterial({
      map: coolerGlassTex,
      emissive: "#7DD3FC",
      emissiveMap: coolerGlassTex,
      emissiveIntensity: 0.25,
      roughness: 0.2,
    }),
  );
  coolerGlass.position.set(1.88, 0.96, 0.506);
  const coolerHandle = new three.Mesh(new three.CylinderGeometry(0.014, 0.014, 0.3, 6), steelMat);
  coolerHandle.position.set(1.59, 0.98, 0.545);
  for (const hy of [0.85, 1.11]) {
    const hBrk = new three.Mesh(new three.BoxGeometry(0.025, 0.022, 0.05), steelMat);
    hBrk.position.set(1.59, hy, 0.52);
    sari.add(hBrk);
  }
  const coolerVent = new three.Mesh(new three.BoxGeometry(0.54, 0.16, 0.024), darkMetalMat);
  coolerVent.position.set(1.88, 0.26, 0.502);
  // Neighborhood "Yelo" ice chest w/ hinged chrome carry handle & lid beside softdrink crate
  const iceChest = new three.Mesh(softBox(three, 0.48, 0.36, 0.36, 0.025), bluePlasticMat);
  iceChest.position.set(-1.66, 0.28, 0.08);
  const iceChestLid = new three.Mesh(softBox(three, 0.5, 0.06, 0.38, 0.015), whitePlasticMat);
  iceChestLid.position.set(-1.66, 0.48, 0.08);
  const iceChestHandle = new three.Mesh(new three.TorusGeometry(0.14, 0.014, 5, 10, Math.PI), steelMat);
  iceChestHandle.position.set(-1.66, 0.51, 0.08);

  // Stacked red plastic softdrink crate ("kaha ng softdrinks") next to storefront
  const crate = new three.Mesh(softBox(three, 0.44, 0.3, 0.34, 0.018), redPlasticMat);
  crate.position.set(-1.66, 0.25, 0.58);
  for (let b = 0; b < 3; b += 1) {
    const bottle = new three.Mesh(new three.CylinderGeometry(0.025, 0.035, 0.18, 6), greenMat);
    bottle.position.set(-1.78 + b * 0.12, 0.44, 0.58);
    sari.add(bottle);
  }

  const sariSign = makeBatchableSignBox(
    three, 2.68, 0.48, 0.09,
    createMiniSignTexture(three, "ALING NENA'S SARI-SARI", "E-LOAD · ICE · SOFTDRINKS", "#DC2626", "#FEF08A", anisotropy),
    darkMetalMat, 0.25,
  );
  sariSign.position.set(0, 2.49, 1.6);

  // Grounded Wooden Tambayan Bench WITH legs & stretcher bar + sculpted monoblock
  const sariBench = new three.Mesh(softBox(three, 1.48, 0.075, 0.36, 0.018), woodMat);
  sariBench.position.set(-0.55, 0.44, 1.54);
  for (const bx of [-1.14, 0.04]) {
    const leg = new three.Mesh(softBox(three, 0.07, 0.4, 0.3, 0.012), darkWoodMat);
    leg.position.set(bx, 0.22, 1.54);
    sari.add(leg);
  }
  const benchBrace = new three.Mesh(new three.BoxGeometry(1.16, 0.05, 0.06), darkWoodMat);
  benchBrace.position.set(-0.55, 0.18, 1.54);
  addMonoblockChair(sari, 1.15, 1.56, -0.4, bluePlasticMat);

  sari.add(
    sariAo, sariPad, sariBody, sariWainscot, counterLedge, alcove, awningFlap,
    sachetsCurtain, yeroRoof, bulbCord, sariBulb, cooler, coolerGlass, coolerHandle, coolerVent,
    iceChest, iceChestLid, iceChestHandle, crate, sariSign, sariBench, benchBrace,
  );
  villageRoot.add(sari);
  addZoneProxy("sari-sari", to3dX(SARI_SARI_POS.x), 1.2, to3dZ(SARI_SARI_POS.y), 3.6, 2.5, 2.8);

  // 2. OJT PISO WIFI 5G VENDO + WEST MONOBLOCK TAMBAYAN (West Lawn)
  const piso = new three.Group();
  piso.position.set(to3dX(PISO_WIFI_POS.x), 0, to3dZ(PISO_WIFI_POS.y));
  const pisoPad = new three.Mesh(softBox(three, 3.24, 0.09, 2.64, 0.02), concreteMat);
  pisoPad.position.set(0, 0.045, 0);
  pisoPad.receiveShadow = true;
  const pisoBack = new three.Mesh(softBox(three, 2.54, 2.16, 0.16, 0.024), new three.MeshLambertMaterial({ color: "#E0F2FE" }));
  pisoBack.position.set(0, 1.12, -0.88);
  pisoBack.castShadow = true;
  const pisoRoof = new three.Mesh(softBox(three, 2.94, 0.1, 1.96, 0.018), yeroRoofMat);
  pisoRoof.position.set(0, 2.27, -0.14);
  pisoRoof.rotation.x = 0.09;
  pisoRoof.castShadow = true;
  for (const px of [-1.2, 1.2]) {
    const col = new three.Mesh(new three.CylinderGeometry(0.052, 0.058, 2.18, 7), darkMetalMat);
    col.position.set(px, 1.12, 0.66);
    piso.add(col);
  }

  // Sculpted Piso WiFi cabinet: coin slot bezel, dual angled 5G antennas, side cooling louvers & status LEDs!
  const pisoBox = new three.Mesh(softBox(three, 0.74, 1.44, 0.56, 0.032), bluePlasticMat);
  pisoBox.position.set(-0.62, 0.8, -0.45);
  pisoBox.castShadow = true;
  const pisoRainHood = new three.Mesh(softBox(three, 0.78, 0.055, 0.24, 0.012), steelMat);
  pisoRainHood.position.set(-0.62, 1.5, -0.18);
  pisoRainHood.rotation.x = 0.16;
  const pisoFront = new three.Mesh(new three.PlaneGeometry(0.66, 1.26), pisoScreenMat);
  pisoFront.position.set(-0.62, 0.82, -0.164);
  const coinBezel = new three.Mesh(softBox(three, 0.14, 0.2, 0.048, 0.01), steelMat);
  coinBezel.position.set(-0.78, 0.45, -0.15);
  const coinSlot = new three.Mesh(new three.BoxGeometry(0.022, 0.085, 0.056), darkMetalMat);
  coinSlot.position.set(-0.78, 0.48, -0.148);
  const coinReturn = new three.Mesh(softBox(three, 0.095, 0.06, 0.05, 0.008), darkMetalMat);
  coinReturn.position.set(-0.78, 0.36, -0.148);
  // Side cabinet ventilation cooling louvers (4 slats on each flank)
  for (const sx of [-0.995, -0.245]) {
    for (let lv = 0; lv < 4; lv += 1) {
      const louver = new three.Mesh(new three.BoxGeometry(0.024, 0.032, 0.28), darkMetalMat);
      louver.position.set(sx, 0.96 + lv * 0.075, -0.45);
      louver.rotation.z = sx < -0.6 ? 0.28 : -0.28;
      piso.add(louver);
    }
  }
  // 3 Status indicator LEDs (power green, 5G cyan/white, coin yellow) across header brow
  for (const [lx, mat] of [[-0.84, greenMat], [-0.76, whitePlasticMat], [-0.68, yellowMat]] as const) {
    const led = new three.Mesh(new three.SphereGeometry(0.018, 6, 5), mat);
    led.position.set(lx, 1.44, -0.16);
    piso.add(led);
  }
  const routerBox = new three.Mesh(softBox(three, 0.46, 0.095, 0.24, 0.018), whitePlasticMat);
  routerBox.position.set(-0.62, 1.56, -0.5);
  for (const [ax, tilt] of [[-0.83, 0.18], [-0.41, -0.18]] as const) {
    const antBase = new three.Mesh(new three.CylinderGeometry(0.022, 0.024, 0.05, 6), steelMat);
    antBase.position.set(ax, 1.62, -0.52);
    const ant = new three.Mesh(new three.CylinderGeometry(0.013, 0.017, 0.46, 6), darkMetalMat);
    ant.position.set(ax - tilt * 0.18, 1.84, -0.52);
    ant.rotation.z = tilt;
    const antTip = new three.Mesh(new three.SphereGeometry(0.018, 5, 5), bluePlasticMat);
    antTip.position.set(ax - tilt * 0.4, 2.06, -0.52);
    piso.add(antBase, ant, antTip);
  }

  // Beveled folding plastic table w/ tubular X-braces + 2 iced-drink cups + 3 sculpted Monoblock chairs!
  const tableTop = new three.Mesh(softBox(three, 1.12, 0.065, 0.74, 0.02), bluePlasticMat);
  tableTop.position.set(0.62, 0.72, 0.1);
  for (const [tx, tz] of [[0.14, -0.2], [1.1, -0.2], [0.14, 0.4], [1.1, 0.4]] as const) {
    const tLeg = new three.Mesh(new three.CylinderGeometry(0.022, 0.022, 0.7, 6), steelMat);
    tLeg.position.set(tx, 0.36, tz);
    piso.add(tLeg);
  }
  for (const sx of [0.14, 1.1]) {
    const brace = new three.Mesh(new three.CylinderGeometry(0.014, 0.014, 0.58, 5), steelMat);
    brace.rotation.x = Math.PI / 2;
    brace.position.set(sx, 0.22, 0.1);
    piso.add(brace);
  }
  const cupA = new three.Mesh(new three.CylinderGeometry(0.045, 0.036, 0.12, 7), whitePlasticMat);
  cupA.position.set(0.48, 0.81, 0.18);
  const cupB = new three.Mesh(new three.CylinderGeometry(0.042, 0.035, 0.11, 7), orangeMat);
  cupB.position.set(0.76, 0.805, 0.02);

  addMonoblockChair(piso, 0.62, 0.74, Math.PI, redPlasticMat);
  addMonoblockChair(piso, 1.28, 0.1, -Math.PI / 2, whitePlasticMat);
  addMonoblockChair(piso, 0.16, 0.86, 0.85, bluePlasticMat);

  const pisoSign = makeBatchableSignBox(
    three, 2.38, 0.42, 0.08,
    createMiniSignTexture(three, "OJT PISO WIFI 5G", "₱1 = 15M · ₱5 = 1HR · TAMBAYAN", "#1D4ED8", "#FEF08A", anisotropy),
    darkMetalMat, 0.3,
  );
  pisoSign.position.set(0, 2.26, 0.84);
  piso.add(
    pisoPad, pisoBack, pisoRoof, pisoBox, pisoRainHood, pisoFront,
    coinBezel, coinSlot, coinReturn, routerBox, tableTop, cupA, cupB, pisoSign,
  );
  villageRoot.add(piso);
  addZoneProxy("piso-wifi", to3dX(PISO_WIFI_POS.x), 1.1, to3dZ(PISO_WIFI_POS.y), 3.1, 2.3, 2.5);

  // 3. STREET FOOD CARTS (Fishball, Sorbetes, Taho) + BAYSIDE WAITING SHED & COASTAL TAMBAYAN
  buildPhStreetCartsAndSheds(
    three,
    villageRoot,
    {
      concreteMat, yeroRoofMat, steelMat, darkMetalMat, woodMat,
      redPlasticMat, bluePlasticMat, whitePlasticMat, orangeMat, yellowMat,
      greenMat, brassMat, glassCaseMat, addMonoblockChair,
    },
    addZoneProxy,
    anisotropy,
  );

  return { interactables, pisoScreenMat, sariBulbMat };
}
