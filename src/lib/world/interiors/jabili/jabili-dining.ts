import type * as THREE from "three";
import type { JabiliBuildContext } from "@/lib/world/interiors/jabili/jabili-shell";
import { softBox } from "@/lib/world/model-geometry";
import {
  createJabiliKioskTexture,
  createJabiliMuralTexture,
} from "@/lib/world/three-interior-textures";
import { makeFrontSignBox as makeFrontPanel } from "@/lib/world/three-utils";

export interface JabiliDiningHandles {
  kioskPulseMat: THREE.MeshBasicMaterial;
  kioskReceipt: THREE.Mesh;
  gravyPumpPlunger: THREE.Group;
  gravyStream: THREE.Mesh;
  gravyFill: THREE.Mesh;
}

/**
 * Center-West Twin Self-Order Kiosks, Center-East Unlimited Gravy & Condiment Island,
 * West Wing Double-Sided Family Booths, SW Tropical Corner Banquette & Feature Murals.
 */
export function buildJabiliKioskAndDining(
  ctx: JabiliBuildContext,
): JabiliDiningHandles {
  const {
    three,
    anisotropy,
    halfW,
    mats,
    root,
    balancedGroup,
    interactables,
    makeProxy,
  } = ctx;
  const {
    redMat,
    yellowMat,
    warmGoldMat,
    gravyMat,
    oakMat,
    whiteMat,
    creamMat,
    darkMat,
    chromeMat,
  } = mats;

  // 6. CENTER-WEST: Twin Human-Scale Vertical Touchscreen Self-Order Kiosks (-2.65, 1.15)
  const kioskBase = new three.Mesh(softBox(three, 1.6, 0.1, 0.56, 0.028), darkMat);
  kioskBase.position.set(-2.65, 0.05, 1.15);
  root.add(kioskBase);
  const kioskTex = createJabiliKioskTexture(three, anisotropy);
  const kioskScreenMat = new three.MeshStandardMaterial({
    map: kioskTex,
    emissive: "#FFFFFF",
    emissiveMap: kioskTex,
    emissiveIntensity: 0.36,
    roughness: 0.26,
  });
  const kioskBodyGeo = softBox(three, 0.54, 1.44, 0.26, 0.04);
  const kioskBezelGeo = softBox(three, 0.46, 0.8, 0.05, 0.02);
  const kioskScreenGeo = new three.PlaneGeometry(0.41, 0.73);
  const kioskCapGeo = softBox(three, 0.56, 0.06, 0.28, 0.02);
  for (const kx of [-3.06, -2.24]) {
    const body = new three.Mesh(kioskBodyGeo, redMat);
    body.position.set(kx, 0.8, 1.15);
    body.castShadow = true;
    root.add(body);
    const cap = new three.Mesh(kioskCapGeo, yellowMat);
    cap.position.set(kx, 1.54, 1.15);
    root.add(cap);
    const frame = new three.Mesh(kioskBezelGeo, darkMat);
    frame.position.set(kx, 1.1, 1.29);
    frame.rotation.x = -0.05;
    root.add(frame);
    const screen = new three.Mesh(kioskScreenGeo, kioskScreenMat);
    screen.position.set(kx, 1.1, 1.32);
    screen.rotation.x = -0.05;
    root.add(screen);
    const tapPad = new three.Mesh(softBox(three, 0.22, 0.11, 0.08, 0.015), darkMat);
    tapPad.position.set(kx, 0.58, 1.3);
    balancedGroup.add(tapPad);
  }
  // Animated Order Pulse Ring & Popping Receipt during Self-Order Rush!
  const kioskPulseMat = new three.MeshBasicMaterial({
    color: "#FACC15",
    transparent: true,
    opacity: 0,
  });
  const kioskPulse = new three.Mesh(new three.PlaneGeometry(1.36, 0.82), kioskPulseMat);
  kioskPulse.position.set(-2.65, 1.1, 1.34);
  root.add(kioskPulse);
  const kioskReceipt = new three.Mesh(new three.BoxGeometry(0.14, 0.2, 0.018), creamMat);
  kioskReceipt.position.set(-2.24, 0.52, 1.32);
  kioskReceipt.visible = false;
  root.add(kioskReceipt);

  const kioskProxy = makeProxy("experience", "jabili-kiosk-station", 1.85, 1.65, 1.1, -2.65, 0.82, 1.15);
  root.add(kioskProxy);
  interactables.push(kioskProxy);

  // 7. CENTER-EAST: Unlimited Gravy & Condiment Island (2.65, 1.15)
  const condBase = new three.Mesh(softBox(three, 1.66, 0.92, 0.72, 0.04), whiteMat);
  condBase.position.set(2.65, 0.46, 1.15);
  condBase.castShadow = true;
  root.add(condBase);
  const condTop = new three.Mesh(softBox(three, 1.76, 0.09, 0.8, 0.03), oakMat);
  condTop.position.set(2.65, 0.96, 1.15);
  root.add(condTop);
  const condStripe = new three.Mesh(new three.BoxGeometry(1.68, 0.12, 0.74), redMat);
  condStripe.position.set(2.65, 0.14, 1.15);
  root.add(condStripe);

  // Iconic Filipino Stainless Unli-Gravy Dispenser Vat + Animated Pump Plunger + Live Filling Saucer!
  const gravyVat = new three.Mesh(new three.CylinderGeometry(0.2, 0.2, 0.34, 14), chromeMat);
  gravyVat.position.set(2.65, 1.17, 1.12);
  root.add(gravyVat);
  const gravyLabel = new three.Mesh(new three.CylinderGeometry(0.205, 0.205, 0.12, 14), yellowMat);
  gravyLabel.position.set(2.65, 1.18, 1.12);
  root.add(gravyLabel);
  const gravyPumpPlunger = new three.Group();
  gravyPumpPlunger.position.set(2.65, 1.44, 1.12);
  const pumpRod = new three.Mesh(new three.CylinderGeometry(0.025, 0.025, 0.22, 8), chromeMat);
  gravyPumpPlunger.add(pumpRod);
  const pumpCap = new three.Mesh(new three.CylinderGeometry(0.07, 0.07, 0.04, 10), warmGoldMat);
  pumpCap.position.y = 0.11;
  gravyPumpPlunger.add(pumpCap);
  const pumpSpout = new three.Mesh(new three.BoxGeometry(0.04, 0.04, 0.22), chromeMat);
  pumpSpout.position.set(0, 0.02, 0.14);
  gravyPumpPlunger.add(pumpSpout);
  root.add(gravyPumpPlunger);

  const gravyStream = new three.Mesh(new three.CylinderGeometry(0.018, 0.022, 0.32, 8), gravyMat);
  gravyStream.position.set(2.65, 1.24, 1.32);
  gravyStream.visible = false;
  root.add(gravyStream);

  const gravySaucer = new three.Mesh(new three.CylinderGeometry(0.11, 0.08, 0.05, 12), whiteMat);
  gravySaucer.position.set(2.65, 1.03, 1.32);
  root.add(gravySaucer);
  const gravyFill = new three.Mesh(new three.CylinderGeometry(0.095, 0.095, 0.04, 12), gravyMat);
  gravyFill.position.set(2.65, 1.045, 1.32);
  gravyFill.scale.set(0.1, 1, 0.1);
  root.add(gravyFill);

  // Side Napkin Box, Ketchup Dispenser & Utensil Caddy
  const ketchupDisp = new three.Mesh(new three.CylinderGeometry(0.11, 0.11, 0.26, 10), redMat);
  ketchupDisp.position.set(2.12, 1.13, 1.12);
  balancedGroup.add(ketchupDisp);
  const napkinBox = new three.Mesh(new three.BoxGeometry(0.32, 0.2, 0.24), creamMat);
  napkinBox.position.set(3.18, 1.1, 1.12);
  balancedGroup.add(napkinBox);

  const gravyProxy = makeProxy("experience", "jabili-gravy-station", 1.9, 1.5, 1.2, 2.65, 0.75, 1.15);
  root.add(gravyProxy);
  interactables.push(gravyProxy);

  // 8. WEST WING: 2 Double-Sided Family Dining Booths + SW Tropical Banquette + Flagship Mural
  const boothTableGeo = softBox(three, 1.8, 0.09, 0.96, 0.035);
  const boothLegGeo = new three.BoxGeometry(0.24, 0.72, 0.42);
  const boothSeatGeo = softBox(three, 1.82, 0.42, 0.56, 0.055);
  const boothBackGeo = softBox(three, 1.86, 0.78, 0.2, 0.055);
  const boothCapGeo = softBox(three, 1.9, 0.08, 0.24, 0.025);

  for (const [bz, boothId] of [
    [-1.35, "jabili-booth-1"],
    [1.85, "jabili-booth-2"],
  ] as const) {
    const tbl = new three.Mesh(boothTableGeo, oakMat);
    tbl.position.set(-7.4, 0.74, bz);
    tbl.castShadow = true;
    root.add(tbl);
    const leg = new three.Mesh(boothLegGeo, darkMat);
    leg.position.set(-7.4, 0.36, bz);
    root.add(leg);

    // North bench (sittable!) + high divider backrest
    const nSeat = new three.Mesh(boothSeatGeo, redMat);
    nSeat.position.set(-7.4, 0.21, bz - 0.8);
    nSeat.castShadow = true;
    root.add(nSeat);
    const nBack = new three.Mesh(boothBackGeo, yellowMat);
    nBack.position.set(-7.4, 0.72, bz - 1.12);
    root.add(nBack);
    const nCap = new three.Mesh(boothCapGeo, oakMat);
    nCap.position.set(-7.4, 1.13, bz - 1.12);
    root.add(nCap);

    // South bench facing table
    const sSeat = new three.Mesh(boothSeatGeo, redMat);
    sSeat.position.set(-7.4, 0.21, bz + 0.84);
    sSeat.castShadow = true;
    root.add(sSeat);
    const sBack = new three.Mesh(boothBackGeo, redMat);
    sBack.position.set(-7.4, 0.68, bz + 1.08);
    root.add(sBack);

    // Tabletop condiments (Balanced/High)
    const kBottle = new three.Mesh(new three.CylinderGeometry(0.045, 0.05, 0.19, 8), redMat);
    kBottle.position.set(-7.95, 0.88, bz - 0.15);
    const gPitcher = new three.Mesh(new three.CylinderGeometry(0.06, 0.05, 0.15, 8), yellowMat);
    gPitcher.position.set(-7.75, 0.86, bz + 0.14);
    balancedGroup.add(kBottle, gPitcher);

    const bProxy = makeProxy("seat", boothId, 2.0, 1.2, 2.2, -7.4, 0.6, bz);
    root.add(bProxy);
    interactables.push(bProxy);
  }

  // SW Tropical Corner Banquette & Round Bistro Table (-7.95, 4.75)
  const swBench = new three.Mesh(softBox(three, 0.58, 0.42, 1.56, 0.055), redMat);
  swBench.position.set(-8.12, 0.21, 4.75);
  swBench.castShadow = true;
  root.add(swBench);
  const swBack = new three.Mesh(softBox(three, 0.2, 0.72, 1.56, 0.05), yellowMat);
  swBack.position.set(-8.48, 0.68, 4.75);
  root.add(swBack);
  const swTable = new three.Mesh(new three.CylinderGeometry(0.5, 0.5, 0.07, 16), oakMat);
  swTable.position.set(-6.95, 0.72, 4.75);
  swTable.castShadow = true;
  root.add(swTable);
  const swLeg = new three.Mesh(new three.CylinderGeometry(0.06, 0.18, 0.72, 8), darkMat);
  swLeg.position.set(-6.95, 0.36, 4.75);
  root.add(swLeg);
  const swProxy = makeProxy("seat", "jabili-booth-3", 2.0, 1.1, 1.7, -7.5, 0.55, 4.75);
  root.add(swProxy);
  interactables.push(swProxy);

  // Backlit Modern-Tropical "BIDA ANG SAYA!" Feature Murals on West & East Walls!
  const muralTex = createJabiliMuralTexture(three, anisotropy);
  const westMural = makeFrontPanel(three, 4.1, 1.85, 0.1, muralTex, oakMat, 0.24);
  westMural.rotation.y = Math.PI / 2;
  westMural.position.set(-halfW + 0.1, 2.38, 0.25);
  root.add(westMural);
  const eastMural = makeFrontPanel(three, 3.8, 1.75, 0.1, muralTex, yellowMat, 0.28);
  eastMural.rotation.y = -Math.PI / 2;
  eastMural.position.set(halfW - 0.1, 2.38, -1.15);
  root.add(eastMural);

  return {
    kioskPulseMat,
    kioskReceipt,
    gravyPumpPlunger,
    gravyStream,
    gravyFill,
  };
}
