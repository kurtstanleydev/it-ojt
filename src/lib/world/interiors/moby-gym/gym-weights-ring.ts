import type * as THREE from "three";
import type { GymBuildContext } from "@/lib/world/interiors/moby-gym/gym-shell";
import { createGymTurfTexture } from "@/lib/world/three-interior-textures";
import { createShopBoardTexture } from "@/lib/world/three-textures";
import { makeFrontSignBox as makeFrontPanel } from "@/lib/world/three-utils";

export interface GymWeightsHandles {
  cageX: number;
  cageZ: number;
  cableX: number;
  sledX: number;
  olyBarGroup: THREE.Group;
  cableStacks: THREE.Mesh[];
  cablePulleys: THREE.Mesh[];
  cableLineL: THREE.Mesh;
  cableLineR: THREE.Mesh;
  sledGroup: THREE.Group;
}

/**
 * NW Olympic Lifting Platform & 4-Post Squat Cage, West Mirror Wall & 24 Instanced Dumbbells,
 * SW Stretching & Mobility Zone, and Center Cable Crossover + Emerald Sprint Turf & Prowler Sled.
 */
export function buildGymWeightsAndTurf(
  ctx: GymBuildContext,
): GymWeightsHandles {
  const {
    three,
    anisotropy,
    halfW,
    dummy,
    mats,
    unitCableGeo,
    root,
    balancedGroup,
    interactables,
    makeProxy,
  } = ctx;
  const {
    steelDarkMat,
    slateMat,
    rubberMat,
    orangeMat,
    whiteMat,
    oakMat,
    redPlateMat,
    bluePlateMat,
    tealMat,
    chromeMat,
    mirrorMat,
  } = mats;

  // 4. NORTH-WEST: Olympic Lifting Platform + 4-Post Squat Cage + Plate Tree + Chalk Stand
  const platX = -6.5;
  const platZ = -4.65;
  const platOak = new three.Mesh(new three.BoxGeometry(1.55, 0.04, 2.65), oakMat);
  platOak.position.set(platX, 0.02, platZ);
  platOak.receiveShadow = true;
  root.add(platOak);
  for (const sx of [-1.3, 1.3]) {
    const dropPad = new three.Mesh(new three.BoxGeometry(1.05, 0.045, 2.65), rubberMat);
    dropPad.position.set(platX + sx, 0.022, platZ);
    dropPad.receiveShadow = true;
    root.add(dropPad);
  }
  const platTrim = new three.Mesh(new three.BoxGeometry(3.7, 0.03, 2.72), orangeMat);
  platTrim.position.set(platX, 0.015, platZ);
  root.add(platTrim);

  // Heavy 4-Post Power Cage
  const cageX = -6.5;
  const cageZ = -5.1;
  const postGeo = new three.BoxGeometry(0.12, 2.55, 0.12);
  for (const [rx, rz] of [
    [-0.86, -0.62],
    [0.86, -0.62],
    [-0.86, 0.62],
    [0.86, 0.62],
  ] as const) {
    const p = new three.Mesh(postGeo, steelDarkMat);
    p.position.set(cageX + rx, 1.29, cageZ + rz);
    p.castShadow = true;
    root.add(p);
  }
  // Top Crossmembers & Chin-Up Bar + Orange Safety Spotter Arms
  for (const rz of [-0.62, 0.62]) {
    const topBar = new three.Mesh(new three.BoxGeometry(1.84, 0.1, 0.1), steelDarkMat);
    topBar.position.set(cageX, 2.52, cageZ + rz);
    root.add(topBar);
  }
  for (const rx of [-0.86, 0.86]) {
    const sideTop = new three.Mesh(new three.BoxGeometry(0.1, 0.1, 1.34), steelDarkMat);
    sideTop.position.set(cageX + rx, 2.52, cageZ);
    root.add(sideTop);
    const safety = new three.Mesh(new three.BoxGeometry(0.08, 0.08, 1.24), orangeMat);
    safety.position.set(cageX + rx, 0.92, cageZ);
    root.add(safety);
  }
  // Animated Loaded Olympic Barbell Group with Color-Coded IWF Bumper Plates (Red 25kg + Blue 20kg)
  const olyBarGroup = new three.Group();
  olyBarGroup.position.set(cageX, 1.38, cageZ - 0.45);
  const olyBar = new three.Mesh(new three.CylinderGeometry(0.032, 0.032, 2.45, 8), chromeMat);
  olyBar.rotation.z = Math.PI / 2;
  olyBarGroup.add(olyBar);
  const plate25Geo = new three.CylinderGeometry(0.3, 0.3, 0.075, 16);
  const plate20Geo = new three.CylinderGeometry(0.27, 0.27, 0.065, 16);
  for (const dir of [-1, 1]) {
    const pRed = new three.Mesh(plate25Geo, redPlateMat);
    pRed.rotation.z = Math.PI / 2;
    pRed.position.x = dir * 0.98;
    olyBarGroup.add(pRed);
    const pBlue = new three.Mesh(plate20Geo, bluePlateMat);
    pBlue.rotation.z = Math.PI / 2;
    pBlue.position.x = dir * 1.08;
    olyBarGroup.add(pBlue);
  }
  root.add(olyBarGroup);
  // Bench inside Squat Cage
  const squatBenchPad = new three.Mesh(new three.BoxGeometry(0.52, 0.14, 1.48), orangeMat);
  squatBenchPad.position.set(cageX, 0.48, cageZ + 0.35);
  squatBenchPad.castShadow = true;
  root.add(squatBenchPad);
  const squatBenchLeg = new three.Mesh(new three.BoxGeometry(0.36, 0.42, 1.12), steelDarkMat);
  squatBenchLeg.position.set(cageX, 0.22, cageZ + 0.35);
  root.add(squatBenchLeg);

  const squatProxy = makeProxy("workout", "gym-squat-bench", 2.4, 2.2, 2.2, cageX, 1.1, cageZ + 0.1);
  root.add(squatProxy);
  interactables.push(squatProxy);

  // Plate Storage Tree (-4.45, -5.85) & Chalk Bucket Stand (-8.35, -5.65)
  const treePost = new three.Mesh(new three.CylinderGeometry(0.06, 0.08, 1.35, 8), steelDarkMat);
  treePost.position.set(-4.45, 0.68, -5.85);
  root.add(treePost);
  for (const [py, r, mat] of [
    [0.34, 0.28, redPlateMat],
    [0.72, 0.24, bluePlateMat],
    [1.06, 0.2, orangeMat],
  ] as const) {
    const pl = new three.Mesh(new three.CylinderGeometry(r, r, 0.14, 14), mat);
    pl.rotation.z = Math.PI / 2;
    pl.position.set(-4.45, py, -5.85);
    balancedGroup.add(pl);
  }
  const chalkStand = new three.Mesh(new three.CylinderGeometry(0.2, 0.16, 0.9, 10), slateMat);
  chalkStand.position.set(-8.35, 0.45, -5.65);
  balancedGroup.add(chalkStand);
  const chalkBowl = new three.Mesh(new three.CylinderGeometry(0.22, 0.18, 0.08, 10), whiteMat);
  chalkBowl.position.set(-8.35, 0.92, -5.65);
  balancedGroup.add(chalkBowl);

  // 5. WEST WALL: Full-Length Backlit Mirror Wall + 24 Instanced Dumbbells + 2 Adjustable Benches
  const mirrorFrame = new three.Mesh(new three.BoxGeometry(0.1, 2.58, 5.56), steelDarkMat);
  mirrorFrame.position.set(-halfW + 0.08, 2.02, 0.5);
  root.add(mirrorFrame);
  const mirrorGlass = new three.Mesh(new three.BoxGeometry(0.06, 2.4, 5.38), mirrorMat);
  mirrorGlass.position.set(-halfW + 0.12, 2.02, 0.5);
  root.add(mirrorGlass);
  for (const mz of [-1.3, 2.3]) {
    const mullion = new three.Mesh(new three.BoxGeometry(0.08, 2.46, 0.07), steelDarkMat);
    mullion.position.set(-halfW + 0.14, 2.02, mz);
    root.add(mullion);
  }

  // 2-Tier Commercial Steel Dumbbell Rack + 24 Instanced Urethane Dumbbells (only 2 draw calls!)
  const dbRack = new three.Mesh(new three.BoxGeometry(0.68, 0.88, 4.18), slateMat);
  dbRack.position.set(-8.45, 0.44, 0.5);
  dbRack.castShadow = true;
  root.add(dbRack);
  const dbHandlesInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.022, 0.022, 0.24, 6),
    chromeMat,
    24,
  );
  const dbHeadsInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.08, 0.08, 0.075, 6),
    rubberMat,
    48,
  );
  let dbIdx = 0;
  let headIdx = 0;
  for (let tier = 0; tier < 2; tier += 1) {
    for (let i = 0; i < 12; i += 1) {
      const dz = -1.42 + i * 0.35;
      const dy = tier === 0 ? 0.54 : 0.94;
      const dx = tier === 0 ? -8.28 : -8.46;
      const weightScale = 0.82 + (i / 11) * 0.48;
      dummy.position.set(dx, dy, dz);
      dummy.rotation.set(0, 0, Math.PI / 2);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dbHandlesInst.setMatrixAt(dbIdx, dummy.matrix);
      dbIdx += 1;
      for (const side of [-1, 1]) {
        dummy.position.set(dx + side * 0.11, dy, dz);
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.scale.set(weightScale, 1, weightScale);
        dummy.updateMatrix();
        dbHeadsInst.setMatrixAt(headIdx, dummy.matrix);
        headIdx += 1;
      }
    }
  }
  dbHandlesInst.instanceMatrix.needsUpdate = true;
  dbHeadsInst.instanceMatrix.needsUpdate = true;
  root.add(dbHandlesInst, dbHeadsInst);

  // 2 Commercial Free-Weight Benches facing the Mirror Wall (Incline Press + Flat Curl Bench)
  const adjBaseGeo = new three.BoxGeometry(1.26, 0.36, 0.44);
  const adjSeatGeo = new three.BoxGeometry(0.5, 0.11, 0.44);
  const adjBackGeo = new three.BoxGeometry(0.78, 0.11, 0.44);
  for (const [bz, incline] of [
    [-0.55, 0.52],
    [1.55, 0],
  ] as const) {
    const bLeg = new three.Mesh(adjBaseGeo, steelDarkMat);
    bLeg.position.set(-6.2, 0.18, bz);
    root.add(bLeg);
    const bSeat = new three.Mesh(adjSeatGeo, orangeMat);
    bSeat.position.set(-6.54, 0.42, bz);
    root.add(bSeat);
    const backPivot = new three.Group();
    backPivot.position.set(-6.29, 0.42, bz);
    backPivot.rotation.z = incline;
    const bBack = new three.Mesh(adjBackGeo, orangeMat);
    bBack.position.set(0.39, 0, 0);
    bBack.castShadow = true;
    backPivot.add(bBack);
    root.add(backPivot);
    if (incline > 0) {
      const strut = new three.Mesh(new three.BoxGeometry(0.08, 0.46, 0.12), steelDarkMat);
      strut.position.set(-5.78, 0.44, bz);
      strut.rotation.z = -0.32;
      root.add(strut);
    }
  }
  const inclineProxy = makeProxy("workout", "gym-incline-press", 1.75, 1.2, 1.15, -6.2, 0.6, -0.55);
  const dbBenchProxy = makeProxy("workout", "gym-db-bench", 1.75, 1.2, 1.15, -6.2, 0.6, 1.55);
  root.add(inclineProxy, dbBenchProxy);
  interactables.push(inclineProxy, dbBenchProxy);

  // 6. SOUTH-WEST: Stretching & Mobility Mats + Foam Roller Rack + Wall Motivation Board
  for (const [mx, mat] of [
    [-7.55, tealMat],
    [-6.05, slateMat],
  ] as const) {
    const yogaMat = new three.Mesh(new three.BoxGeometry(1.05, 0.03, 2.05), mat);
    yogaMat.position.set(mx, 0.015, 4.75);
    yogaMat.receiveShadow = true;
    root.add(yogaMat);
  }
  const mobRack = new three.Mesh(new three.BoxGeometry(0.46, 0.95, 1.32), steelDarkMat);
  mobRack.position.set(-8.55, 0.475, 4.7);
  balancedGroup.add(mobRack);
  const rollerGeo = new three.CylinderGeometry(0.08, 0.08, 0.48, 10);
  for (const [rz, mat] of [
    [4.3, orangeMat],
    [4.7, tealMat],
    [5.1, bluePlateMat],
  ] as const) {
    const roll = new three.Mesh(rollerGeo, mat);
    roll.position.set(-8.52, 1.05, rz);
    balancedGroup.add(roll);
  }
  const posterTex = createShopBoardTexture(three, {
    header: "MOBY HOUSE RULES",
    rows: [
      ["1. Re-rack your plates", "ALWAYS"],
      ["2. Wipe benches after", "CLEAN"],
      ["3. Turf lane = Sled/HIIT", "GO HARD"],
      ["4. Log 486h OJT shifts", "SHIP IT"],
    ],
    bg: "#111827",
    headerBg: "#1E293B",
    accent: "#F97316",
    textColor: "#E2E8F0",
    anisotropy,
  });
  const westPoster = makeFrontPanel(three, 2.4, 1.2, 0.08, posterTex, orangeMat, 0.16);
  westPoster.rotation.y = Math.PI / 2;
  westPoster.position.set(-halfW + 0.08, 2.25, 4.65);
  balancedGroup.add(westPoster);

  const stretchProxy = makeProxy("workout", "gym-stretch-mat", 2.6, 0.9, 2.2, -6.8, 0.45, 4.75);
  root.add(stretchProxy);
  interactables.push(stretchProxy);

  // 7. WEST-CENTER SPINE: Rotated N-S Dual-Tower Cable Crossover + Emerald Functional Sprint Turf + Prowler Sled + Plyo/KB Island
  const cableX = -3.75;
  const cableStacks: THREE.Mesh[] = [];
  const cablePulleys: THREE.Mesh[] = [];
  for (const sz of [-1.95, 1.95]) {
    const tower = new three.Mesh(new three.BoxGeometry(0.88, 2.55, 0.76), steelDarkMat);
    tower.position.set(cableX, 1.275, sz);
    tower.castShadow = true;
    root.add(tower);
    const stack = new three.Mesh(new three.BoxGeometry(0.24, 0.72, 0.42), orangeMat);
    stack.position.set(cableX + 0.36, 0.68, sz);
    root.add(stack);
    cableStacks.push(stack);
    const guide = new three.Mesh(new three.CylinderGeometry(0.025, 0.025, 2.3, 7), chromeMat);
    guide.position.set(cableX, 1.25, sz + (sz < 0 ? 0.38 : -0.38));
    root.add(guide);
    const pulley = new three.Mesh(new three.BoxGeometry(0.18, 0.22, 0.16), orangeMat);
    pulley.position.set(cableX, 1.55, sz + (sz < 0 ? 0.38 : -0.38));
    root.add(pulley);
    cablePulleys.push(pulley);
  }
  const cableBridge = new three.Mesh(new three.BoxGeometry(0.32, 0.16, 4.55), steelDarkMat);
  cableBridge.position.set(cableX, 2.5, 0);
  cableBridge.castShadow = true;
  root.add(cableBridge);
  const bridgeAccent = new three.Mesh(new three.BoxGeometry(0.36, 0.06, 3.5), orangeMat);
  bridgeAccent.position.set(cableX, 2.5, 0);
  root.add(bridgeAccent);
  // Dynamic steel cable lines rendered only while playing Cable Crossover Chest Fly
  const cableLineL = new three.Mesh(unitCableGeo, chromeMat);
  const cableLineR = new three.Mesh(unitCableGeo, chromeMat);
  cableLineL.visible = false;
  cableLineR.visible = false;
  root.add(cableLineL, cableLineR);
  const cableProxy = makeProxy("workout", "gym-cable-crossover", 1.3, 2.5, 4.4, cableX, 1.25, 0);
  root.add(cableProxy);
  interactables.push(cableProxy);

  // Emerald Sprint Turf Strip positioned beside the central entry spine (x: -1.85..0.75, z: -2.15..3.25)
  const turfTex = createGymTurfTexture(three, anisotropy);
  const turfMesh = new three.Mesh(
    new three.PlaneGeometry(2.6, 5.4),
    new three.MeshLambertMaterial({ map: turfTex }),
  );
  turfMesh.rotation.x = -Math.PI / 2;
  turfMesh.position.set(-0.55, 0.016, 0.55);
  turfMesh.receiveShadow = true;
  root.add(turfMesh);

  // Weighted Prowler Push Sled at (-1.15, 0.35) — keeps x=0 entrance-to-reception boulevard 100% open!
  const sledX = -1.15;
  const sledGroup = new three.Group();
  sledGroup.position.set(sledX, 0.02, 0.35);
  for (const sx of [-0.32, 0.32]) {
    const ski = new three.Mesh(new three.BoxGeometry(0.12, 0.06, 1.05), steelDarkMat);
    ski.position.set(sx, 0.03, 0);
    sledGroup.add(ski);
    const pole = new three.Mesh(new three.CylinderGeometry(0.032, 0.032, 0.98, 8), orangeMat);
    pole.position.set(sx, 0.52, 0.36);
    sledGroup.add(pole);
  }
  const sledDeck = new three.Mesh(new three.BoxGeometry(0.76, 0.08, 0.72), slateMat);
  sledDeck.position.set(0, 0.1, 0);
  sledGroup.add(sledDeck);
  const sledPlate = new three.Mesh(new three.CylinderGeometry(0.26, 0.26, 0.14, 14), orangeMat);
  sledPlate.position.set(0, 0.22, 0.08);
  sledGroup.add(sledPlate);
  root.add(sledGroup);
  const sledProxy = makeProxy("workout", "gym-turf-sled", 1.5, 1.2, 2.0, sledX, 0.6, 0.35);
  root.add(sledProxy);
  interactables.push(sledProxy);

  // 3-Step Wood Plyo Jump Boxes + 6 Instanced Kettlebells tucked cleanly at (-3.75, 4.25)
  const plyo1 = new three.Mesh(new three.BoxGeometry(0.66, 0.62, 0.66), oakMat);
  plyo1.position.set(-3.75, 0.31, 3.6);
  plyo1.castShadow = true;
  root.add(plyo1);
  const plyo2 = new three.Mesh(new three.BoxGeometry(0.52, 0.44, 0.52), oakMat);
  plyo2.position.set(-3.75, 0.22, 4.26);
  plyo2.castShadow = true;
  root.add(plyo2);
  const kbStand = new three.Mesh(new three.BoxGeometry(0.58, 0.34, 0.85), steelDarkMat);
  kbStand.position.set(-3.75, 0.17, 4.92);
  root.add(kbStand);
  const kbInst = new three.InstancedMesh(
    new three.SphereGeometry(0.12, 8, 7),
    rubberMat,
    6,
  );
  for (let k = 0; k < 6; k += 1) {
    dummy.position.set(
      -3.88 + (k % 2) * 0.26,
      0.44,
      4.64 + Math.floor(k / 2) * 0.28,
    );
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1.15, 1);
    dummy.updateMatrix();
    kbInst.setMatrixAt(k, dummy.matrix);
  }
  kbInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(kbInst);

  return {
    cageX,
    cageZ,
    cableX,
    sledX,
    olyBarGroup,
    cableStacks,
    cablePulleys,
    cableLineL,
    cableLineR,
    sledGroup,
  };
}
