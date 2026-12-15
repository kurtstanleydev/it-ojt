import type { StarsbakBuildContext } from "@/lib/world/interiors/starsbak/starsbak-shell-bar";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import { createStarsbakMuralTexture } from "@/lib/world/three-interior-textures";
import { makeFrontSignBox as makeFrontPanel } from "@/lib/world/three-utils";

/**
 * Builds the Starsbak café floor & perimeter furnishings:
 * NW Retail Merch Shelf (12 instanced tumblers), NE Coffee Bean Roaster,
 * Center Live-Edge Community Coworking Table, West Wing Plush Sofa Lounge,
 * East Self-Serve Condiment & CLAYGO Bar, Sunlit Window Coffee Bar, and Olive Planters.
 */
export function buildStarsbakSeatingAndMerch(ctx: StarsbakBuildContext): void {
  const { three, anisotropy, halfW, root, balancedGroup, interactables, makeProxy, mats, tmpDummy } = ctx;

  // =========================================================================
  // 3. NORTH-WEST MERCH & WHOLE-BEAN WALL SHELF + NORTH-EAST ROASTER CORNER
  // =========================================================================
  const shelfFrame = new three.Mesh(new three.BoxGeometry(3.45, 2.45, 0.12), mats.walnutMat);
  shelfFrame.position.set(-7.0, 1.225, -6.36);
  shelfFrame.castShadow = true;
  root.add(shelfFrame);
  for (const sx of [-8.7, -5.3]) {
    const post = new three.Mesh(new three.BoxGeometry(0.1, 2.48, 0.54), mats.ironMat);
    post.position.set(sx, 1.24, -6.12);
    root.add(post);
  }
  for (const sy of [0.62, 1.24, 1.86, 2.44]) {
    const plank = new three.Mesh(new three.BoxGeometry(3.38, 0.06, 0.52), mats.liveOakMat);
    plank.position.set(-7.0, sy, -6.12);
    root.add(plank);
  }
  // 12 Instanced Collectible Tumblers & Whole-Bean Bags standing clearly on open shelves (1 draw call!)
  const tumblerGeo = new three.CylinderGeometry(0.08, 0.066, 0.28, 10);
  const tumblerMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  const tumblerInst = new three.InstancedMesh(tumblerGeo, tumblerMat, 12);
  const tmpCol = new three.Color();
  const tumblerPalette = ["#00704A", "#D4A359", "#F8FAFC", "#0F766E", "#F59E0B", "#E2E8F0"];
  for (let i = 0; i < 12; i += 1) {
    const row = Math.floor(i / 4);
    const colIdx = i % 4;
    tmpDummy.position.set(-8.15 + colIdx * 0.76, 0.79 + row * 0.62, -6.02);
    tmpDummy.rotation.set(0, 0, 0);
    tmpDummy.scale.setScalar(1);
    tmpDummy.updateMatrix();
    tumblerInst.setMatrixAt(i, tmpDummy.matrix);
    tumblerInst.setColorAt(i, tmpCol.set(tumblerPalette[i % tumblerPalette.length]!));
  }
  tumblerInst.instanceMatrix.needsUpdate = true;
  if (tumblerInst.instanceColor) tumblerInst.instanceColor.needsUpdate = true;
  root.add(tumblerInst);

  const merchProxy = makeProxy("experience", "starsbak-merch-station", 3.55, 2.3, 1.2, -7.0, 1.15, -5.85);
  root.add(merchProxy);
  interactables.push(merchProxy);

  // NE Brass & Black Coffee Bean Roaster Display Drum (decorative landmark)
  const roasterBase = new three.Mesh(new three.CylinderGeometry(0.68, 0.76, 1.15, 14), mats.ironMat);
  roasterBase.position.set(7.55, 0.575, -5.25);
  roasterBase.castShadow = true;
  root.add(roasterBase);
  const roasterDrum = new three.Mesh(new three.CylinderGeometry(0.42, 0.42, 0.85, 12), mats.brassMat);
  roasterDrum.rotation.z = Math.PI * 0.5;
  roasterDrum.position.set(7.55, 1.38, -5.25);
  balancedGroup.add(roasterDrum);
  const roasterHopper = new three.Mesh(new three.ConeGeometry(0.32, 0.42, 10), mats.brassMat);
  roasterHopper.rotation.x = Math.PI;
  roasterHopper.position.set(7.55, 1.98, -5.25);
  balancedGroup.add(roasterHopper);

  // =========================================================================
  // 4. CENTER LIVE-EDGE TIMBER COMMUNITY COWORKING TABLE (2 SITTABLE SEATS)
  // =========================================================================
  const commTop = new three.Mesh(softBox(three, 4.02, 0.11, 1.28, 0.04), mats.liveOakMat);
  commTop.position.set(0, 0.73, 0.45);
  commTop.castShadow = true;
  commTop.receiveShadow = true;
  root.add(commTop);
  // Centered Brass Pop-Up Power & USB Outlet Strip + Reserve Ceramic Coffee Mugs
  const powerStrip = new three.Mesh(new three.BoxGeometry(2.2, 0.025, 0.14), mats.brassMat);
  powerStrip.position.set(0, 0.79, 0.45);
  const mugGeo = new three.CylinderGeometry(0.055, 0.048, 0.12, 10);
  for (const [mx, mz] of [[-0.9, 0.12], [0.78, 0.76]] as const) {
    const mug = new three.Mesh(mugGeo, mats.whiteMat);
    mug.position.set(mx, 0.84, mz);
    balancedGroup.add(mug);
  }
  balancedGroup.add(powerStrip);
  // 4 Sculpted Café Wooden Stools w/ Brass Footrest Rings (2 North, 2 South)
  const commLegGeo = softBox(three, 0.14, 0.72, 1.02, 0.025);
  for (const lx of [-1.55, 1.55]) {
    const leg = new three.Mesh(commLegGeo, mats.ironMat);
    leg.position.set(lx, 0.36, 0.45);
    root.add(leg);
  }
  const stoolSeatGeo = turnedProfile(three, [
    [0.21, 0], [0.24, 0.028], [0.24, 0.068], [0.2, 0.095], [0, 0.1],
  ], 14);
  const stoolStemGeo = turnedProfile(three, [
    [0.14, 0], [0.13, 0.03], [0.048, 0.08], [0.042, 0.4], [0.08, 0.42],
  ], 12);
  const stoolFootGeo = new three.TorusGeometry(0.125, 0.013, 6, 14);
  for (const [sx, sz] of [
    [-0.65, -0.68],
    [0.85, -0.68],
    [-0.85, 1.58],
    [0.65, 1.58],
  ] as const) {
    const seat = new three.Mesh(stoolSeatGeo, mats.walnutMat);
    seat.position.set(sx, 0.41, sz);
    seat.castShadow = true;
    const stem = new three.Mesh(stoolStemGeo, mats.ironMat);
    stem.position.set(sx, 0, sz);
    const ring = new three.Mesh(stoolFootGeo, mats.brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(sx, 0.16, sz);
    root.add(seat, stem, ring);
  }
  const commNorthProxy = makeProxy("seat", "starsbak-community-north", 1.8, 1.1, 1.1, -0.65, 0.55, -0.45);
  const commSouthProxy = makeProxy("seat", "starsbak-community-south", 1.8, 1.1, 1.1, 0.65, 0.55, 1.35);
  root.add(commNorthProxy, commSouthProxy);
  interactables.push(commNorthProxy, commSouthProxy);

  // =========================================================================
  // 5. WEST WING PLUSH "THIRD PLACE" LIVING-ROOM LOUNGE (2 SITTABLE SOFAS)
  // =========================================================================
  const muralTex = createStarsbakMuralTexture(three, anisotropy);
  const westMural = makeFrontPanel(three, 4.4, 2.0, 0.1, muralTex, mats.walnutMat, 0.18);
  westMural.rotation.y = Math.PI * 0.5;
  westMural.position.set(-halfW + 0.14, 2.75, 0.35);
  root.add(westMural);

  const rugGeo = new three.BoxGeometry(3.2, 0.02, 2.45);
  const coffeeTblGeo = softBox(three, 1.38, 0.085, 0.8, 0.032);
  const coffeeLegGeo = new three.BoxGeometry(0.08, 0.5, 0.64);
  const sofaSeatGeo = softBox(three, 2.1, 0.42, 0.88, 0.065);
  const sofaBackGeo = softBox(three, 2.12, 0.72, 0.24, 0.065);
  const sofaArmGeo = softBox(three, 0.2, 0.54, 0.88, 0.055);
  const pillowGeo = softBox(three, 0.34, 0.28, 0.12, 0.048);
  for (const [loungeId, tableZ, sofaZ, backZ, cushionMat] of [
    ["starsbak-lounge-north", -1.65, -2.55, -3.02, mats.sbForestMat],
    ["starsbak-lounge-south", 2.35, 3.25, 3.72, mats.leatherMat],
  ] as const) {
    const rug = new three.Mesh(rugGeo, mats.creamRugMat);
    rug.position.set(-6.8, 0.01, (tableZ + sofaZ) * 0.5);
    rug.receiveShadow = true;
    root.add(rug);
    const tbl = new three.Mesh(coffeeTblGeo, mats.walnutMat);
    tbl.position.set(-6.8, 0.52, tableZ);
    tbl.castShadow = true;
    root.add(tbl);
    for (const lx of [-7.35, -6.25]) {
      const leg = new three.Mesh(coffeeLegGeo, mats.ironMat);
      leg.position.set(lx, 0.25, tableZ);
      root.add(leg);
    }
    const sofaSeat = new three.Mesh(sofaSeatGeo, cushionMat);
    sofaSeat.position.set(-6.8, 0.21, sofaZ);
    sofaSeat.castShadow = true;
    const sofaBack = new three.Mesh(sofaBackGeo, cushionMat);
    sofaBack.position.set(-6.8, 0.64, backZ);
    sofaBack.castShadow = true;
    root.add(sofaSeat, sofaBack);
    for (const ax of [-7.78, -5.82]) {
      const arm = new three.Mesh(sofaArmGeo, cushionMat);
      arm.position.set(ax, 0.34, sofaZ);
      root.add(arm);
    }
    const pillow = new three.Mesh(pillowGeo, mats.creamRugMat);
    pillow.position.set(-7.35, 0.54, sofaZ + (tableZ > sofaZ ? -0.22 : 0.22));
    pillow.rotation.z = 0.18;
    balancedGroup.add(pillow);
    const proxy = makeProxy("seat", loungeId, 2.2, 1.15, 1.9, -6.8, 0.58, (tableZ + sofaZ) * 0.5);
    root.add(proxy);
    interactables.push(proxy);
  }

  // SW Brass Floor Lamp & Corner Fiddle-Leaf Fig
  const lampPost = new three.Mesh(new three.CylinderGeometry(0.03, 0.04, 1.9, 8), mats.brassMat);
  lampPost.position.set(-8.35, 0.95, 5.15);
  balancedGroup.add(lampPost);
  const lampShade = new three.Mesh(new three.CylinderGeometry(0.22, 0.3, 0.34, 12), mats.warmGlowMat);
  lampShade.position.set(-8.35, 1.92, 5.15);
  balancedGroup.add(lampShade);

  // =========================================================================
  // 6. EAST WALL: SELF-SERVE CONDIMENT & CLAYGO BAR + SUNLIT WINDOW COFFEE BAR
  // =========================================================================
  const condBody = new three.Mesh(softBox(three, 0.84, 0.96, 2.68, 0.035), mats.walnutMat);
  condBody.position.set(8.15, 0.48, -1.2);
  condBody.castShadow = true;
  root.add(condBody);
  const condTop = new three.Mesh(softBox(three, 0.94, 0.09, 2.76, 0.03), mats.quartzMat);
  condTop.position.set(8.15, 1.0, -1.2);
  root.add(condTop);
  const carafeGeo = new three.CylinderGeometry(0.09, 0.1, 0.32, 10);
  for (const cz of [-2.0, -1.55]) {
    const carafe = new three.Mesh(carafeGeo, mats.chromeMat);
    carafe.position.set(8.12, 1.2, cz);
    root.add(carafe);
  }
  const condimentTray = new three.Mesh(new three.BoxGeometry(0.28, 0.08, 0.58), mats.ironMat);
  condimentTray.position.set(8.12, 1.08, -0.88);
  root.add(condimentTray);
  const chuteRing = new three.Mesh(new three.CylinderGeometry(0.18, 0.18, 0.04, 12), mats.sbGreenMat);
  chuteRing.position.set(8.12, 1.05, -0.2);
  root.add(chuteRing);
  const condProxy = makeProxy("experience", "starsbak-condiment-station", 1.3, 1.8, 2.8, 8.0, 0.9, -1.2);
  root.add(condProxy);
  interactables.push(condProxy);

  // East Wall South Sunlit Window Coffee Bar + 3 Shared-Geo Barstools (1 sittable!)
  const winBar = new three.Mesh(new three.BoxGeometry(0.78, 0.09, 3.05), mats.liveOakMat);
  winBar.position.set(8.22, 0.94, 2.95);
  winBar.castShadow = true;
  root.add(winBar);
  const winGlow = new three.Mesh(
    new three.PlaneGeometry(2.85, 1.65),
    new three.MeshBasicMaterial({ color: "#FEF3C7" }),
  );
  winGlow.rotation.y = -Math.PI * 0.5;
  winGlow.position.set(halfW - 0.05, 2.35, 2.95);
  root.add(winGlow);
  const barStoolTopGeo = new three.CylinderGeometry(0.22, 0.2, 0.06, 10);
  const barStoolLegGeo = new three.CylinderGeometry(0.04, 0.14, 0.62, 8);
  for (const bz of [2.15, 2.95, 3.75]) {
    const stoolTop = new three.Mesh(barStoolTopGeo, mats.leatherMat);
    stoolTop.position.set(7.22, 0.64, bz);
    root.add(stoolTop);
    const stoolLeg = new three.Mesh(barStoolLegGeo, mats.ironMat);
    stoolLeg.position.set(7.22, 0.31, bz);
    root.add(stoolLeg);
  }
  const winProxy = makeProxy("seat", "starsbak-window-bar", 1.5, 1.35, 1.8, 7.6, 0.72, 2.95);
  root.add(winProxy);
  interactables.push(winProxy);

  // Flanking South Entrance Olive-Tree Planters (shared geometries!)
  const olivePotGeo = new three.CylinderGeometry(0.32, 0.24, 0.52, 10);
  const oliveLeafGeo = new three.SphereGeometry(0.42, 10, 8);
  for (const px of [-2.45, 2.45]) {
    const pot = new three.Mesh(olivePotGeo, mats.walnutMat);
    pot.position.set(px, 0.26, 5.55);
    root.add(pot);
    const foliage = new three.Mesh(oliveLeafGeo, mats.leafMat);
    foliage.position.set(px, 0.92, 5.55);
    balancedGroup.add(foliage);
  }
}
