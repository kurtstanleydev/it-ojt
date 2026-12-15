import type * as THREE from "three";
import type { SevenEvelynBuildContext } from "@/lib/world/interiors/seven-evelyn/seven-shell";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import {
  createSevenChillerTexture,
  createSevenCliqqTexture,
} from "@/lib/world/three-interior-textures";

export interface SevenAislesRefs {
  cliqqPulseMat: THREE.MeshBasicMaterial;
  cliqqSlip: THREE.Mesh;
}

/**
 * Builds the Seven Evelyn retail floor & SE lounge:
 * West snack gondolas (48 instanced packs), SW CLiQQ kiosk & ATM,
 * Center-East Grab-and-Go Busog Meal island, East 6-bay chiller wall,
 * and SE Communal Oak Table, Window High Bar & CLAYGO bin.
 */
export function buildSevenEvelynAisles(ctx: SevenEvelynBuildContext): SevenAislesRefs {
  const { three, anisotropy, root, balancedGroup, highGroup, interactables, makeProxy, mats, dummy } = ctx;

  // 6. WEST WING: 2 Double-Sided Retail Snack Gondolas with 48 Instanced Snack Packs (1 draw call!)
  const gondolaGeo = softBox(three, 1.04, 1.68, 3.8, 0.04);
  const gondolaCapGeo = softBox(three, 1.1, 0.11, 3.88, 0.03);
  for (const gx of [-6.6, -3.55]) {
    const rack = new three.Mesh(gondolaGeo, mats.whiteMat);
    rack.position.set(gx, 0.84, -0.15);
    rack.castShadow = true;
    root.add(rack);
    const cap = new three.Mesh(gondolaCapGeo, mats.sevGreen);
    cap.position.set(gx, 1.72, -0.15);
    root.add(cap);
  }
  const snackInst = new three.InstancedMesh(
    new three.BoxGeometry(0.18, 0.28, 0.36),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    48,
  );
  const snackPalette = ["#EF4444", "#FACC15", "#38BDF8", "#F97316", "#22C55E", "#A855F7"].map(
    (c) => new three.Color(c),
  );
  let sIdx = 0;
  for (const gx of [-6.6, -3.55]) {
    for (const face of [-1, 1] as const) {
      for (let shelf = 0; shelf < 2; shelf += 1) {
        for (let col = 0; col < 6; col += 1) {
          dummy.position.set(gx + face * 0.54, 0.62 + shelf * 0.56, -1.6 + col * 0.58);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          snackInst.setMatrixAt(sIdx, dummy.matrix);
          snackInst.setColorAt(sIdx, snackPalette[(sIdx + shelf) % snackPalette.length]!);
          sIdx += 1;
        }
      }
    }
  }
  snackInst.instanceMatrix.needsUpdate = true;
  if (snackInst.instanceColor) snackInst.instanceColor.needsUpdate = true;
  root.add(snackInst);

  const snacksProxyA = makeProxy("experience", "sev-snacks-station", 1.3, 1.8, 3.9, -6.6, 0.9, -0.15);
  const snacksProxyB = makeProxy("experience", "sev-snacks-station", 1.3, 1.8, 3.9, -3.55, 0.9, -0.15);
  root.add(snacksProxyA, snacksProxyB);
  interactables.push(snacksProxyA, snacksProxyB);

  // 7. SOUTH-WEST: Slim Vertical CLiQQ Self-Service Kiosk (-8.32, 3.75) + Human-Scale 24/7 ATM (-8.28, 5.15)
  const cliqqBody = new three.Mesh(softBox(three, 0.48, 1.54, 0.68, 0.038), mats.sevGreen);
  cliqqBody.position.set(-8.32, 0.77, 3.75);
  cliqqBody.castShadow = true;
  root.add(cliqqBody);
  const cliqqHeader = new three.Mesh(softBox(three, 0.52, 0.14, 0.72, 0.03), mats.sevOrange);
  cliqqHeader.position.set(-8.32, 1.58, 3.75);
  root.add(cliqqHeader);
  const cliqqBezel = new three.Mesh(softBox(three, 0.05, 0.88, 0.54, 0.018), mats.darkMat);
  cliqqBezel.position.set(-8.06, 1.06, 3.75);
  cliqqBezel.rotation.z = 0.05;
  root.add(cliqqBezel);
  const cliqqTex = createSevenCliqqTexture(three, anisotropy);
  const cliqqScreen = new three.Mesh(
    new three.PlaneGeometry(0.48, 0.82),
    new three.MeshStandardMaterial({
      map: cliqqTex,
      emissive: "#FFFFFF",
      emissiveMap: cliqqTex,
      emissiveIntensity: 0.36,
      roughness: 0.26,
    }),
  );
  cliqqScreen.rotation.y = Math.PI / 2;
  cliqqScreen.rotation.x = 0;
  cliqqScreen.position.set(-8.03, 1.06, 3.75);
  root.add(cliqqScreen);
  const cliqqPulseMat = new three.MeshBasicMaterial({
    color: "#F97316",
    transparent: true,
    opacity: 0,
  });
  const cliqqPulse = new three.Mesh(new three.PlaneGeometry(0.54, 0.88), cliqqPulseMat);
  cliqqPulse.rotation.y = Math.PI / 2;
  cliqqPulse.position.set(-8.01, 1.06, 3.75);
  root.add(cliqqPulse);
  const cliqqSlip = new three.Mesh(new three.BoxGeometry(0.018, 0.2, 0.14), mats.creamMat);
  cliqqSlip.position.set(-8.04, 0.54, 3.75);
  cliqqSlip.visible = false;
  root.add(cliqqSlip);

  const cliqqProxy = makeProxy("experience", "sev-cliqq-station", 1.15, 1.7, 1.05, -8.1, 0.85, 3.75);
  root.add(cliqqProxy);
  interactables.push(cliqqProxy);

  // Recessed Human-Scale 24/7 Bank ATM (-8.28, 5.15)
  const atmBody = new three.Mesh(softBox(three, 0.56, 1.66, 0.76, 0.04), mats.blueMat);
  atmBody.position.set(-8.28, 0.83, 5.15);
  atmBody.castShadow = true;
  root.add(atmBody);
  const atmScr = new three.Mesh(new three.PlaneGeometry(0.48, 0.4), mats.cyanGlowMat);
  atmScr.rotation.y = Math.PI / 2;
  atmScr.position.set(-7.99, 1.16, 5.15);
  root.add(atmScr);
  const atmProxy = makeProxy("experience", "sev-atm-station", 1.15, 1.75, 1.1, -8.08, 0.88, 5.15);
  root.add(atmProxy);
  interactables.push(atmProxy);

  // 8. CENTER-EAST: Fresh Grab-and-Go Ready-to-Eat Island (2.45, -0.15) with 16 Instanced Busog Meals!
  const islandBase = new three.Mesh(softBox(three, 1.64, 0.96, 2.38, 0.045), mats.darkMat);
  islandBase.position.set(2.45, 0.48, -0.15);
  islandBase.castShadow = true;
  root.add(islandBase);
  const islandRim = new three.Mesh(softBox(three, 1.72, 0.11, 2.46, 0.03), mats.sevGreen);
  islandRim.position.set(2.45, 0.98, -0.15);
  root.add(islandRim);
  const mealInst = new three.InstancedMesh(
    new three.BoxGeometry(0.32, 0.12, 0.24),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    16,
  );
  const mealColors = ["#F97316", "#EF4444", "#FACC15", "#22C55E"].map((c) => new three.Color(c));
  let mIdx = 0;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      dummy.position.set(1.92 + col * 0.36, 1.08, -0.92 + row * 0.5);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mealInst.setMatrixAt(mIdx, dummy.matrix);
      mealInst.setColorAt(mIdx, mealColors[(row + col) % mealColors.length]!);
      mIdx += 1;
    }
  }
  mealInst.instanceMatrix.needsUpdate = true;
  if (mealInst.instanceColor) mealInst.instanceColor.needsUpdate = true;
  root.add(mealInst);

  const freshProxy = makeProxy("experience", "sev-fresh-station", 1.9, 1.3, 2.6, 2.45, 0.65, -0.15);
  root.add(freshProxy);
  interactables.push(freshProxy);

  // 9. EAST WALL: 6-Bay Illuminated Cold Beverage Chiller Wall (8.45, -0.05)
  const chillerTex = createSevenChillerTexture(three, anisotropy);
  const chillerBox = new three.Mesh(new three.BoxGeometry(1.06, 2.55, 4.78), mats.darkMat);
  chillerBox.position.set(8.48, 1.275, -0.05);
  chillerBox.castShadow = true;
  root.add(chillerBox);
  const chillerFront = new three.Mesh(
    new three.PlaneGeometry(4.56, 2.28),
    new three.MeshStandardMaterial({
      map: chillerTex,
      emissive: "#E0F7FF",
      emissiveMap: chillerTex,
      emissiveIntensity: 0.44,
      roughness: 0.2,
    }),
  );
  chillerFront.rotation.y = -Math.PI / 2;
  chillerFront.position.set(7.94, 1.3, -0.05);
  root.add(chillerFront);
  const chillerGlow = new three.Mesh(new three.PlaneGeometry(1.6, 4.7), mats.chillerFloorGlowMat);
  chillerGlow.rotation.x = -Math.PI / 2;
  chillerGlow.position.set(7.1, 0.016, -0.05);
  highGroup.add(chillerGlow);

  const chillerProxy = makeProxy("experience", "sev-chiller-station", 1.8, 2.4, 4.8, 7.6, 1.2, -0.05);
  root.add(chillerProxy);
  interactables.push(chillerProxy);

  // 10. SOUTH-EAST: Communal Oak Study/Dining Table + Window Bar + CLAYGO Station (3 Sittable Seats!)
  const commTable = new three.Mesh(softBox(three, 2.38, 0.095, 1.0, 0.032), mats.oakMat);
  commTable.position.set(4.55, 0.74, 3.65);
  commTable.castShadow = true;
  root.add(commTable);
  for (const lx of [3.65, 5.45]) {
    const leg = new three.Mesh(new three.BoxGeometry(0.12, 0.72, 0.76), mats.darkMat);
    leg.position.set(lx, 0.36, 3.65);
    root.add(leg);
  }
  const chargeStrip = new three.Mesh(new three.BoxGeometry(0.75, 0.04, 0.12), mats.darkMat);
  chargeStrip.position.set(4.55, 0.8, 3.65);
  balancedGroup.add(chargeStrip);

  const stoolStemGeo = turnedProfile(three, [
    [0.15, 0], [0.14, 0.03], [0.05, 0.08], [0.045, 0.38], [0.09, 0.4],
  ], 12);
  const stoolCushionGeo = turnedProfile(three, [
    [0.24, 0], [0.27, 0.03], [0.27, 0.075], [0.23, 0.105], [0, 0.11],
  ], 14);
  for (const [sx, sz, id] of [
    [4.55, 2.74, "sev-table-north"],
    [4.55, 4.56, "sev-table-south"],
  ] as const) {
    const stem = new three.Mesh(stoolStemGeo, mats.darkMat);
    stem.position.set(sx, 0, sz);
    const stool = new three.Mesh(stoolCushionGeo, mats.sevOrange);
    stool.position.set(sx, 0.38, sz);
    stool.castShadow = true;
    root.add(stem, stool);
    const sProxy = makeProxy("seat", id, 1.4, 1.0, 1.1, sx, 0.5, sz);
    root.add(sProxy);
    interactables.push(sProxy);
  }

  // East Window High Dining Bar (8.35, 4.35) + Twin Bar Stools
  const winBar = new three.Mesh(softBox(three, 0.86, 0.09, 2.4, 0.03), mats.oakMat);
  winBar.position.set(8.35, 0.82, 4.35);
  winBar.castShadow = true;
  root.add(winBar);
  const winBarLeg = new three.Mesh(new three.BoxGeometry(0.16, 0.8, 2.1), mats.darkMat);
  winBarLeg.position.set(8.56, 0.4, 4.35);
  root.add(winBarLeg);
  const highStemGeo = turnedProfile(three, [
    [0.14, 0], [0.13, 0.03], [0.045, 0.08], [0.04, 0.48], [0.08, 0.5],
  ], 12);
  for (const sz of [3.85, 4.85]) {
    const bStem = new three.Mesh(highStemGeo, mats.darkMat);
    bStem.position.set(7.42, 0, sz);
    const barStool = new three.Mesh(stoolCushionGeo, mats.sevGreen);
    barStool.scale.setScalar(0.9);
    barStool.position.set(7.42, 0.46, sz);
    barStool.castShadow = true;
    root.add(bStem, barStool);
  }
  const winBarProxy = makeProxy("seat", "sev-window-bar", 1.5, 1.1, 2.3, 7.65, 0.55, 4.35);
  root.add(winBarProxy);
  interactables.push(winBarProxy);

  // CLAYGO Clean-As-You-Go Waste & Tray Sorting Bin (2.85, 5.55)
  const claygoBody = new three.Mesh(new three.BoxGeometry(0.84, 0.96, 0.58), mats.sevGreen);
  claygoBody.position.set(2.85, 0.48, 5.55);
  claygoBody.castShadow = true;
  root.add(claygoBody);
  const claygoTop = new three.Mesh(new three.BoxGeometry(0.88, 0.1, 0.62), mats.sevOrange);
  claygoTop.position.set(2.85, 1.0, 5.55);
  root.add(claygoTop);
  const claygoProxy = makeProxy("experience", "sev-claygo-station", 1.2, 1.3, 1.0, 2.85, 0.65, 5.55);
  root.add(claygoProxy);
  interactables.push(claygoProxy);

  return { cliqqPulseMat, cliqqSlip };
}
