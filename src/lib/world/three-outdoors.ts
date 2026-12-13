import type * as THREE from "three";
import { PORCH_FLOOR_Y } from "@/lib/world/layout";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import {
  createBarkTexture,
  createBeachSandTexture,
  createCloverMeadowTexture,
  createCobblestoneTexture,
  createSkyDomeTexture,
  createSoftRadialTexture,
  createWaterRippleTexture,
} from "@/lib/world/three-textures";
import { createHitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface ThreeOutdoorsHandles {
  groundMesh: THREE.Mesh;
  skyDome: THREE.Mesh;
  celestialOrb: THREE.Mesh;
  campfireLight: THREE.PointLight;
  interactables: THREE.Object3D[];
  triggerPondSplash: () => void;
  setMailboxUnread: (hasUnread: boolean) => void;
  setQuality: (quality: WorldGraphicsQuality) => void;
  applySky: (sky: SkyPalette) => void;
  animate: (
    nowSec: number,
    dt: number,
    isNight: boolean,
    reducedMotion: boolean,
  ) => void;
}

function buildMergedCobbleRoadsGeometry(
  three: typeof THREE,
  rects: ReadonlyArray<{ x1: number; z1: number; x2: number; z2: number }>,
  yTop: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const uvScale = 0.55;

  let vOffset = 0;
  for (const r of rects) {
    const x1 = to3dX(r.x1);
    const x2 = to3dX(r.x2);
    const z1 = to3dZ(r.z1);
    const z2 = to3dZ(r.z2);

    positions.push(
      x1, yTop, z1,
      x1, yTop, z2,
      x2, yTop, z2,
      x2, yTop, z1,
    );
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    uvs.push(
      x1 * uvScale, z1 * uvScale,
      x1 * uvScale, z2 * uvScale,
      x2 * uvScale, z2 * uvScale,
      x2 * uvScale, z1 * uvScale,
    );
    indices.push(vOffset, vOffset + 1, vOffset + 2, vOffset, vOffset + 2, vOffset + 3);
    vOffset += 4;
  }

  const geo = new three.BufferGeometry();
  geo.setAttribute("position", new three.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new three.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new three.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export function buildThreeIslandOutdoors(
  three: typeof THREE,
  parent: THREE.Object3D,
  isCompactDevice: boolean,
  anisotropy: number,
): ThreeOutdoorsHandles {
  const proxyKit = createHitProxyKit(three);
  const makeHitProxy = (
    _three: typeof THREE,
    zoneId: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => proxyKit.create("interactKind", "zone", "interactId", zoneId, w, h, d, x, y, z);
  const interactables: THREE.Object3D[] = [];
  const dummy = new three.Object3D();
  const balancedGroup = new three.Group();
  const highGroup = new three.Group();
  parent.add(balancedGroup, highGroup);

  // 1. Lush Seamless Meadow Island (6-face materials: grass ONLY on top, earth on cliff sides!)
  const grassTex = createCloverMeadowTexture(three, anisotropy);
  const cliffEarthMat = new three.MeshLambertMaterial({ color: "#A47449" });
  const groundMesh = new three.Mesh(
    new three.BoxGeometry(58, 1.0, 42),
    [
      cliffEarthMat,
      cliffEarthMat,
      new three.MeshLambertMaterial({ map: grassTex }),
      cliffEarthMat,
      cliffEarthMat,
      cliffEarthMat,
    ],
  );
  groundMesh.position.set(0, -0.5, 0.5);
  groundMesh.receiveShadow = true;
  groundMesh.userData.isFloor = true;
  parent.add(groundMesh);

  // Sandy Beach Shelf + Seafoam + Animated Shimmering Turquoise Ocean!
  const sandTex = createBeachSandTexture(three, anisotropy);
  const sandRim = new three.Mesh(
    new three.BoxGeometry(61.8, 0.82, 45.8),
    new three.MeshLambertMaterial({ map: sandTex }),
  );
  sandRim.position.set(0, -1.24, 0.5);
  parent.add(sandRim);

  const seaFoam = new three.Mesh(
    new three.BoxGeometry(63.2, 0.14, 47.2),
    new three.MeshBasicMaterial({
      color: "#E4F7FF",
      transparent: true,
      opacity: 0.72,
    }),
  );
  seaFoam.position.set(0, -1.32, 0.5);
  parent.add(seaFoam);

  const oceanWaterTex = createWaterRippleTexture(three, anisotropy);
  const ocean = new three.Mesh(
    new three.PlaneGeometry(240, 240),
    new three.MeshLambertMaterial({ map: oceanWaterTex }),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -1.4;
  parent.add(ocean);

  // Upgraded Wooden Seaside Pier (spaced planks, mooring bollards, wrought lantern!) + Curved Rowboat with Oars!
  const pierWoodMat = new three.MeshLambertMaterial({ color: "#C28D5A" });
  const pierDarkMat = new three.MeshLambertMaterial({ color: "#7C4D2B" });
  const ropeMat = new three.MeshLambertMaterial({ color: "#E6C79C" });
  const pierGroup = new three.Group();
  pierGroup.position.set(14.5, -0.78, 22.8);
  for (const sx of [-0.95, 0.95]) {
    const stringer = new three.Mesh(new three.BoxGeometry(0.16, 0.16, 7.2), pierDarkMat);
    stringer.position.set(sx, -0.06, 2.2);
    pierGroup.add(stringer);
  }
  // Instanced Pier Planks & Pilings (2 draw calls instead of 20!)
  const plankInst = new three.InstancedMesh(new three.BoxGeometry(2.65, 0.1, 0.42), pierWoodMat, 14);
  plankInst.receiveShadow = true;
  for (let p = 0; p < 14; p += 1) {
    dummy.position.set(0, 0.04, -1.1 + p * 0.51);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    plankInst.setMatrixAt(p, dummy.matrix);
  }
  plankInst.instanceMatrix.needsUpdate = true;
  pierGroup.add(plankInst);

  const pilingInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.15, 0.17, 2.1, 10),
    pierDarkMat,
    6,
  );
  const ropeCoilGeo = new three.TorusGeometry(0.18, 0.045, 7, 12);
  let pileIdx = 0;
  for (const px of [-1.1, 1.1]) {
    for (const pz of [-0.5, 2.2, 4.9]) {
      dummy.position.set(px, -0.35, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pilingInst.setMatrixAt(pileIdx, dummy.matrix);
      pileIdx += 1;
      if (pz === 4.9) {
        const rope = new three.Mesh(ropeCoilGeo, ropeMat);
        rope.rotation.x = Math.PI / 2;
        rope.position.set(px, 0.45, pz);
        pierGroup.add(rope);
      }
    }
  }
  pilingInst.instanceMatrix.needsUpdate = true;
  pierGroup.add(pilingInst);
  const pierLanternBulb = new three.Mesh(
    new three.SphereGeometry(0.19, 9, 8),
    new three.MeshBasicMaterial({ color: "#FFE599" }),
  );
  pierLanternBulb.position.set(1.1, 0.86, 4.9);
  pierGroup.add(pierLanternBulb);
  const pierLanternCap = new three.Mesh(
    new three.ConeGeometry(0.26, 0.18, 8),
    new three.MeshLambertMaterial({ color: "#334155" }),
  );
  pierLanternCap.position.set(1.1, 1.06, 4.9);
  pierGroup.add(pierLanternCap);
  parent.add(pierGroup);

  // Sculpted Curved-Prow Wooden Rowboat with Thwart Benches & Twin Oars!
  const rowboat = new three.Group();
  rowboat.position.set(18.6, -1.26, 26.8);
  rowboat.rotation.y = -0.35;
  const boatRedMat = new three.MeshLambertMaterial({ color: "#E26D5C" });
  const boatTrimMat = new three.MeshLambertMaterial({ color: "#FFF8EC" });
  const boatHull = new three.Mesh(new three.CylinderGeometry(0.75, 0.56, 2.8, 12), boatRedMat);
  boatHull.rotation.x = Math.PI / 2;
  boatHull.scale.set(1.0, 1.0, 0.42);
  rowboat.add(boatHull);
  const boatTrim = new three.Mesh(new three.TorusGeometry(0.95, 0.06, 7, 16), boatTrimMat);
  boatTrim.rotation.x = Math.PI / 2;
  boatTrim.scale.set(0.78, 1.48, 1);
  boatTrim.position.y = 0.24;
  rowboat.add(boatTrim);
  for (const bz of [-0.45, 0.45]) {
    const bench = new three.Mesh(new three.BoxGeometry(1.18, 0.08, 0.34), pierWoodMat);
    bench.position.set(0, 0.18, bz);
    rowboat.add(bench);
  }
  const oarGeo = new three.CylinderGeometry(0.025, 0.025, 1.85, 6);
  for (const ox of [-0.36, 0.36]) {
    const oar = new three.Mesh(oarGeo, ropeMat);
    oar.rotation.x = Math.PI / 2;
    oar.rotation.z = ox < 0 ? 0.14 : -0.14;
    oar.position.set(ox, 0.25, 0);
    rowboat.add(oar);
  }
  parent.add(rowboat);

  // Coastal Beach Umbrella + Cooler (Balanced/High) + Shoreline Boulders & Starfish (High)!
  const beachSpot = new three.Group();
  beachSpot.position.set(-18.5, -0.82, 22.1);
  const umbPole = new three.Mesh(new three.CylinderGeometry(0.045, 0.045, 2.2, 8), ropeMat);
  umbPole.position.y = 1.0;
  umbPole.rotation.z = 0.14;
  beachSpot.add(umbPole);
  const umbCanopy = new three.Mesh(
    new three.ConeGeometry(1.45, 0.52, 12),
    new three.MeshLambertMaterial({ color: "#38BDF8" }),
  );
  umbCanopy.position.set(-0.14, 2.04, 0);
  umbCanopy.rotation.z = 0.14;
  beachSpot.add(umbCanopy);
  const cooler = new three.Mesh(
    new three.BoxGeometry(0.74, 0.44, 0.48),
    new three.MeshLambertMaterial({ color: "#EF4444" }),
  );
  cooler.position.set(1.05, 0.22, 0.25);
  beachSpot.add(cooler);
  const coolerLid = new three.Mesh(
    new three.BoxGeometry(0.78, 0.09, 0.52),
    boatTrimMat,
  );
  coolerLid.position.set(1.05, 0.48, 0.25);
  beachSpot.add(coolerLid);
  balancedGroup.add(beachSpot);

  // High-tier Shoreline Boulders & Colorful Starfish!
  const shoreRockGeo = new three.DodecahedronGeometry(0.55, 0);
  const shoreRockMat = new three.MeshLambertMaterial({ color: "#94A3B8" });
  const shoreRockInst = new three.InstancedMesh(shoreRockGeo, shoreRockMat, 8);
  const rockCoords: ReadonlyArray<[number, number, number]> = [
    [-29.2, 18.5, 1.2], [-27.5, 21.8, 0.85], [28.4, 19.2, 1.1], [27.2, 22.4, 0.78],
    [-29.5, -14.0, 1.15], [29.5, -13.5, 1.05], [-9.2, 22.4, 0.75], [5.8, 22.5, 0.9],
  ];
  rockCoords.forEach(([rx, rz, sc], idx) => {
    dummy.position.set(rx, -0.82, rz);
    dummy.rotation.set(idx * 0.4, idx * 1.1, 0);
    dummy.scale.set(sc * 1.2, sc * 0.72, sc);
    dummy.updateMatrix();
    shoreRockInst.setMatrixAt(idx, dummy.matrix);
  });
  shoreRockInst.instanceMatrix.needsUpdate = true;
  highGroup.add(shoreRockInst);

  // Distant Rolling Pastel Green Neighboring Islands (1 InstancedMesh!)
  const hillSpecs: Array<[number, number, number, number]> = [
    [-46, -34, 18, 5.2],
    [-18, -42, 22, 6.8],
    [22, -40, 20, 6.0],
    [48, -30, 16, 4.8],
    [-52, 8, 15, 4.2],
    [52, 12, 16, 4.4],
  ];
  const hillInst = new three.InstancedMesh(
    new three.SphereGeometry(1, 14, 9),
    new three.MeshLambertMaterial({ color: "#69B375" }),
    hillSpecs.length,
  );
  hillSpecs.forEach(([hx, hz, hr, hh], idx) => {
    dummy.position.set(hx, -1.6, hz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(hr * 1.2, hh, hr * 0.85);
    dummy.updateMatrix();
    hillInst.setMatrixAt(idx, dummy.matrix);
  });
  hillInst.instanceMatrix.needsUpdate = true;
  parent.add(hillInst);

  // 2. Wooden Front Porch + ZERO-OVERLAP Merged Cobblestone Plaza & Boulevards
  const porch = new three.Mesh(
    new three.BoxGeometry(7.1, PORCH_FLOOR_Y, 1.75),
    new three.MeshLambertMaterial({ color: "#C89362" }),
  );
  porch.position.set(to3dX(900), PORCH_FLOOR_Y * 0.5, to3dZ(626));
  porch.receiveShadow = true;
  porch.userData.isFloor = true;
  parent.add(porch);

  const roadRects = [
    { x1: 160, z1: 426, x2: 248, z2: 660 },
    { x1: 1552, z1: 426, x2: 1640, z2: 660 },
    { x1: 160, z1: 660, x2: 1640, z2: 740 },
    { x1: 720, z1: 740, x2: 1080, z2: 940 },
    { x1: 842, z1: 940, x2: 958, z2: 990 },
    { x1: 160, z1: 990, x2: 1640, z2: 1090 },
    { x1: 448, z1: 740, x2: 520, z2: 990 },
    { x1: 1280, z1: 740, x2: 1352, z2: 990 },
  ];
  const cobbleTex = createCobblestoneTexture(three, anisotropy);
  const roadMat = new three.MeshLambertMaterial({
    map: cobbleTex,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const roadMesh = new three.Mesh(
    buildMergedCobbleRoadsGeometry(three, roadRects, 0.024),
    roadMat,
  );
  roadMesh.receiveShadow = true;
  roadMesh.userData.isFloor = true;
  parent.add(roadMesh);

  // 3. Upgraded Slatted Park Benches (with cast-iron armrests!) + Town Signpost + Studio Mailbox
  const benchMat = new three.MeshLambertMaterial({ color: "#A97449" });
  const ironMat = new three.MeshLambertMaterial({ color: "#273345" });
  const benchLegGeo = new three.BoxGeometry(0.1, 0.44, 0.52);
  const benchSeatGeo = new three.BoxGeometry(1.78, 0.08, 0.52);
  const benchSlatGeo = new three.BoxGeometry(1.78, 0.16, 0.07);
  const benchArmGeo = new three.BoxGeometry(0.08, 0.07, 0.5);
  for (const [bx, bz, rot] of [
    [to3dX(755), to3dZ(820), Math.PI / 2],
    [to3dX(1045), to3dZ(820), -Math.PI / 2],
  ] as const) {
    const bg = new three.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = rot;
    for (const lx of [-0.76, 0.76]) {
      const leg = new three.Mesh(benchLegGeo, ironMat);
      leg.position.set(lx, 0.22, 0);
      leg.castShadow = true;
      bg.add(leg);
      const arm = new three.Mesh(benchArmGeo, ironMat);
      arm.position.set(lx, 0.56, 0);
      bg.add(arm);
    }
    const seat = new three.Mesh(benchSeatGeo, benchMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    bg.add(seat);
    for (const sy of [0.6, 0.8]) {
      const slat = new three.Mesh(benchSlatGeo, benchMat);
      slat.position.set(0, sy, -0.24);
      slat.castShadow = true;
      bg.add(slat);
    }
    parent.add(bg);
  }

  // Directional Wooden Town Signpost with Pointed Arrow Planks!
  const signPost = new three.Group();
  signPost.position.set(to3dX(734), 0, to3dZ(754));
  const spPole = new three.Mesh(new three.CylinderGeometry(0.075, 0.095, 1.92, 9), benchMat);
  spPole.position.y = 0.96;
  spPole.castShadow = true;
  signPost.add(spPole);
  const spCap = new three.Mesh(new three.SphereGeometry(0.11, 8, 7), benchMat);
  spCap.position.y = 1.94;
  signPost.add(spCap);
  for (const [ay, rot, col] of [
    [1.62, 0.14, "#E11D2E"],
    [1.34, -0.18, "#00704A"],
    [1.06, 0.08, "#F97316"],
  ] as const) {
    const plank = new three.Mesh(
      new three.BoxGeometry(0.95, 0.2, 0.07),
      new three.MeshLambertMaterial({ color: "#E6C79C" }),
    );
    plank.position.set(0.15, ay, 0.04);
    plank.rotation.y = rot;
    plank.castShadow = true;
    signPost.add(plank);
    const tip = new three.Mesh(
      new three.BoxGeometry(0.16, 0.14, 0.085),
      new three.MeshLambertMaterial({ color: col }),
    );
    tip.position.set(0.54, ay, 0.04 - Math.sin(rot) * 0.42);
    tip.rotation.y = rot;
    signPost.add(tip);
  }
  parent.add(signPost);

  // Interactive Animal Crossing Studio Mailbox (red flag raises & golden badge bobs when notifications await!)
  const mailboxX = to3dX(1042);
  const mailboxZ = to3dZ(634);
  const mailbox = new three.Group();
  mailbox.position.set(mailboxX, 0, mailboxZ);
  const mbPost = new three.Mesh(new three.CylinderGeometry(0.06, 0.075, 1.15, 8), benchMat);
  mbPost.position.y = 0.58;
  mbPost.castShadow = true;
  mailbox.add(mbPost);
  const mbBlueMat = new three.MeshLambertMaterial({ color: "#3B82F6" });
  const mbBox = new three.Mesh(new three.BoxGeometry(0.42, 0.24, 0.58), mbBlueMat);
  mbBox.position.y = 1.2;
  mbBox.castShadow = true;
  mailbox.add(mbBox);
  const mbTop = new three.Mesh(new three.CylinderGeometry(0.21, 0.21, 0.58, 12), mbBlueMat);
  mbTop.rotation.x = Math.PI / 2;
  mbTop.position.y = 1.32;
  mailbox.add(mbTop);
  const mailboxFlagPivot = new three.Group();
  mailboxFlagPivot.position.set(0.23, 1.24, 0.06);
  const mbFlag = new three.Mesh(
    new three.BoxGeometry(0.04, 0.3, 0.14),
    new three.MeshLambertMaterial({ color: "#EF4444" }),
  );
  mbFlag.position.set(0.01, 0.15, 0);
  mailboxFlagPivot.add(mbFlag);
  mailboxFlagPivot.rotation.x = -Math.PI * 0.5;
  mailbox.add(mailboxFlagPivot);

  const mailboxAlertOrb = new three.Mesh(
    new three.OctahedronGeometry(0.14, 0),
    new three.MeshBasicMaterial({ color: "#FACC15" }),
  );
  mailboxAlertOrb.position.set(0, 1.76, 0);
  mailboxAlertOrb.visible = false;
  mailbox.add(mailboxAlertOrb);
  parent.add(mailbox);

  const mailboxProxy = makeHitProxy(three, "mailbox", 1.3, 1.9, 1.3, mailboxX, 0.95, mailboxZ);
  parent.add(mailboxProxy);
  interactables.push(mailboxProxy);

  // 4. Upgraded Branched ACNH Fruit & Leaf Trees (InstancedMesh — 5 draw calls for ALL 14 lush trees!)
  const treeCoords: Array<{ x: number; z: number; scale: number; fruit: boolean }> = [
    { x: -24.5, z: -15.0, scale: 1.15, fruit: true },
    { x: -25.2, z: -5.5, scale: 1.05, fruit: false },
    { x: -24.8, z: 5.5, scale: 1.1, fruit: true },
    { x: -23.5, z: 14.5, scale: 1.02, fruit: false },
    { x: 24.5, z: -15.0, scale: 1.12, fruit: true },
    { x: 25.2, z: -5.5, scale: 1.0, fruit: false },
    { x: 24.8, z: 5.5, scale: 1.08, fruit: true },
    { x: 23.5, z: 14.5, scale: 1.04, fruit: false },
    { x: -12.2, z: 16.0, scale: 1.06, fruit: true },
    { x: 12.2, z: 16.0, scale: 1.06, fruit: true },
    { x: -16.5, z: -16.5, scale: 1.14, fruit: false },
    { x: 16.5, z: -16.5, scale: 1.12, fruit: true },
    { x: -7.5, z: -16.8, scale: 1.04, fruit: true },
    { x: 7.5, z: -16.8, scale: 1.06, fruit: false },
  ];

  const barkTex = createBarkTexture(three, anisotropy);
  const barkMat = new three.MeshLambertMaterial({ map: barkTex });
  const trunkInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.24, 0.44, 1.98, 11),
    barkMat,
    treeCoords.length,
  );
  trunkInst.castShadow = true;

  const branchInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.09, 0.14, 0.9, 7),
    barkMat,
    treeCoords.length * 2,
  );

  const treeAoTex = createSoftRadialTexture(
    three,
    "rgba(18, 40, 22, 0.36)",
    "rgba(18, 40, 22, 0)",
  );
  const treeAoInst = new three.InstancedMesh(
    new three.PlaneGeometry(3.4, 3.4),
    new three.MeshBasicMaterial({
      map: treeAoTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
    treeCoords.length,
  );

  const puffOffsets: ReadonlyArray<[number, number, number, number, boolean]> = [
    [0, 2.95, 0, 1.2, true],
    [-0.84, 2.25, 0.38, 0.92, false],
    [0.84, 2.25, 0.34, 0.92, false],
    [0, 2.3, -0.76, 0.95, false],
    [0, 2.22, 0.72, 0.84, false],
  ];
  const canopyInst = new three.InstancedMesh(
    new three.SphereGeometry(1, 11, 9),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    treeCoords.length * puffOffsets.length,
  );
  canopyInst.castShadow = true;

  const fruitTrees = treeCoords.filter((t) => t.fruit);
  const fruitOffsets: ReadonlyArray<[number, number, number]> = [
    [-0.78, 2.2, 1.0],
    [0.7, 2.6, 0.88],
    [0.05, 2.1, 1.12],
  ];
  const fruitInst = new three.InstancedMesh(
    new three.SphereGeometry(0.19, 8, 8),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    fruitTrees.length * fruitOffsets.length,
  );

  const leafColors = [
    new three.Color("#49A858"),
    new three.Color("#58B963"),
    new three.Color("#3E994F"),
  ];
  const crownHighlightColors = [
    new three.Color("#67C96F"),
    new three.Color("#73D478"),
    new three.Color("#58B963"),
  ];
  const fruitColors = [
    new three.Color("#FB923C"),
    new three.Color("#F472B6"),
    new three.Color("#FACC15"),
  ];

  let puffIdx = 0;
  let fruitIdx = 0;
  let branchIdx = 0;
  treeCoords.forEach((t, idx) => {
    dummy.position.set(t.x, 0.98 * t.scale, t.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    // Twin angled upper branches peeking under the canopy!
    for (const bDir of [-1, 1]) {
      dummy.position.set(t.x + bDir * 0.34 * t.scale, 1.62 * t.scale, t.z);
      dummy.rotation.set(0, 0, -bDir * 0.62);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      branchInst.setMatrixAt(branchIdx, dummy.matrix);
      branchIdx += 1;
    }

    dummy.position.set(t.x, 0.02, t.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    treeAoInst.setMatrixAt(idx, dummy.matrix);
    dummy.rotation.set(0, 0, 0);

    const col = leafColors[idx % leafColors.length]!;
    const hiCol = crownHighlightColors[idx % crownHighlightColors.length]!;
    for (const [ox, oy, oz, r, isCrown] of puffOffsets) {
      dummy.position.set(t.x + ox * t.scale, oy * t.scale, t.z + oz * t.scale);
      dummy.scale.setScalar(r * t.scale);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(puffIdx, dummy.matrix);
      canopyInst.setColorAt(puffIdx, isCrown ? hiCol : col);
      puffIdx += 1;
    }

    if (t.fruit) {
      const fCol = fruitColors[idx % fruitColors.length]!;
      for (const [fx, fy, fz] of fruitOffsets) {
        dummy.position.set(t.x + fx * t.scale, fy * t.scale, t.z + fz * t.scale);
        dummy.scale.setScalar(t.scale);
        dummy.updateMatrix();
        fruitInst.setMatrixAt(fruitIdx, dummy.matrix);
        fruitInst.setColorAt(fruitIdx, fCol);
        fruitIdx += 1;
      }
    }
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  branchInst.instanceMatrix.needsUpdate = true;
  treeAoInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  fruitInst.instanceMatrix.needsUpdate = true;
  if (fruitInst.instanceColor) fruitInst.instanceColor.needsUpdate = true;
  parent.add(trunkInst, branchInst, treeAoInst, canopyInst, fruitInst);

  // 5. Upgraded Multi-Petal ACNH Flower Beds (3 InstancedMeshes for 24 multi-petal blooms!)
  const flowerSpots: ReadonlyArray<[number, number]> = [
    [620, 622], [648, 634], [674, 620], [1126, 622], [1152, 634], [1180, 620],
    [665, 956], [692, 972], [1108, 956], [1135, 972],
    [555, 790], [575, 816], [560, 845], [1225, 790], [1245, 816], [1230, 845],
    [332, 540], [356, 560], [1444, 540], [1468, 560],
    [760, 1132], [790, 1142], [1010, 1132], [1040, 1142],
  ];
  const flowerPalette = [
    new three.Color("#FB7185"),
    new three.Color("#FDE047"),
    new three.Color("#C084FC"),
    new three.Color("#60A5FA"),
    new three.Color("#FDBA74"),
  ];
  const stemInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.028, 0.028, 0.28, 6),
    new three.MeshLambertMaterial({ color: "#22C55E" }),
    flowerSpots.length,
  );
  const centerInst = new three.InstancedMesh(
    new three.SphereGeometry(0.075, 7, 6),
    new three.MeshLambertMaterial({ color: "#FACC15" }),
    flowerSpots.length,
  );
  const flowerPetalInst = new three.InstancedMesh(
    new three.SphereGeometry(0.068, 6, 5),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    flowerSpots.length * 5,
  );
  let fpIdx = 0;
  flowerSpots.forEach(([fx, fy], idx) => {
    const x = to3dX(fx);
    const z = to3dZ(fy);
    const col = flowerPalette[idx % flowerPalette.length]!;
    dummy.position.set(x, 0.14, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    stemInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(x, 0.3, z);
    dummy.scale.set(1, 0.65, 1);
    dummy.updateMatrix();
    centerInst.setMatrixAt(idx, dummy.matrix);

    for (let p = 0; p < 5; p += 1) {
      const pa = (Math.PI * 2 * p) / 5 + idx * 0.4;
      dummy.position.set(x + Math.cos(pa) * 0.095, 0.295, z + Math.sin(pa) * 0.095);
      dummy.scale.set(1.05, 0.48, 1.05);
      dummy.updateMatrix();
      flowerPetalInst.setMatrixAt(fpIdx, dummy.matrix);
      flowerPetalInst.setColorAt(fpIdx, col);
      fpIdx += 1;
    }
  });
  stemInst.instanceMatrix.needsUpdate = true;
  centerInst.instanceMatrix.needsUpdate = true;
  flowerPetalInst.instanceMatrix.needsUpdate = true;
  if (flowerPetalInst.instanceColor) flowerPetalInst.instanceColor.needsUpdate = true;
  parent.add(stemInst, centerInst, flowerPetalInst);

  // 5b. White ACNH Garden Picket Fences + Coastal Perimeter Shrubs
  const fencePostXs = [
    415, 455, 495, 535, 575, 615, 655, 695,
    1105, 1145, 1185, 1225, 1265, 1305, 1345, 1385,
  ];
  const whiteFenceMat = new three.MeshLambertMaterial({ color: "#FFFDF9" });
  const fencePostInst = new three.InstancedMesh(
    new three.BoxGeometry(0.12, 0.74, 0.12),
    whiteFenceMat,
    fencePostXs.length,
  );
  fencePostInst.castShadow = true;
  fencePostXs.forEach((fx, idx) => {
    dummy.position.set(to3dX(fx), 0.37, to3dZ(636));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    fencePostInst.setMatrixAt(idx, dummy.matrix);
  });
  fencePostInst.instanceMatrix.needsUpdate = true;

  const fenceRailInst = new three.InstancedMesh(
    new three.BoxGeometry(7.1, 0.09, 0.06),
    whiteFenceMat,
    4,
  );
  const railSpots: ReadonlyArray<[number, number]> = [
    [to3dX(555), 0.24],
    [to3dX(555), 0.54],
    [to3dX(1245), 0.24],
    [to3dX(1245), 0.54],
  ];
  railSpots.forEach(([rx, ry], idx) => {
    dummy.position.set(rx, ry, to3dZ(636));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    fenceRailInst.setMatrixAt(idx, dummy.matrix);
  });
  fenceRailInst.instanceMatrix.needsUpdate = true;
  parent.add(fencePostInst, fenceRailInst);

  const coastBushes: ReadonlyArray<[number, number, number]> = [
    [-26.5, -18.2, 1.15], [-21.0, -18.5, 0.95], [21.0, -18.5, 1.0], [26.5, -18.2, 1.1],
    [-26.8, 17.5, 1.1], [-19.0, 18.2, 0.95], [19.0, 18.2, 0.95], [26.8, 17.5, 1.15],
    [-27.2, 0.5, 1.05], [27.2, 0.5, 1.05],
  ];
  const coastBushInst = new three.InstancedMesh(
    new three.SphereGeometry(0.66, 10, 8),
    new three.MeshLambertMaterial({ color: "#4DA85A" }),
    coastBushes.length,
  );
  coastBushInst.castShadow = true;
  coastBushes.forEach(([bx, bz, s], idx) => {
    dummy.position.set(bx, 0.42 * s, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(s * 1.2, s * 0.85, s * 1.1);
    dummy.updateMatrix();
    coastBushInst.setMatrixAt(idx, dummy.matrix);
  });
  coastBushInst.instanceMatrix.needsUpdate = true;
  parent.add(coastBushInst);

  // 6. Upgraded Ornate Cast-Iron Vintage Street Lamps (Base plinth + fluted post + hexagonal lantern + pointed cap!)
  const lanternCoords: ReadonlyArray<[number, number]> = [
    [to3dX(698), to3dZ(650)],
    [to3dX(1102), to3dZ(650)],
    [to3dX(430), to3dZ(650)],
    [to3dX(1370), to3dZ(650)],
    [to3dX(690), to3dZ(940)],
    [to3dX(1110), to3dZ(940)],
    [to3dX(535), to3dZ(982)],
    [to3dX(1265), to3dZ(982)],
  ];
  const lampBaseInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.14, 0.2, 0.32, 8),
    ironMat,
    lanternCoords.length,
  );
  const postInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.06, 0.095, 2.05, 8),
    ironMat,
    lanternCoords.length,
  );
  postInst.castShadow = true;

  const lanternBulbMat = new three.MeshStandardMaterial({
    color: "#FFF6D6",
    emissive: "#FFCA6B",
    emissiveIntensity: 1.0,
    roughness: 0.25,
  });
  const bulbInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.22, 0.16, 0.36, 6),
    lanternBulbMat,
    lanternCoords.length,
  );
  const lampCapInst = new three.InstancedMesh(
    new three.ConeGeometry(0.29, 0.22, 6),
    ironMat,
    lanternCoords.length,
  );

  const warmGlowTex = createSoftRadialTexture(
    three,
    "rgba(255, 214, 128, 0.55)",
    "rgba(255, 214, 128, 0)",
  );
  const lampGlowPoolMat = new three.MeshBasicMaterial({
    map: warmGlowTex,
    transparent: true,
    opacity: 0.15,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const glowPoolInst = new three.InstancedMesh(
    new three.PlaneGeometry(4.4, 4.4),
    lampGlowPoolMat,
    lanternCoords.length,
  );

  lanternCoords.forEach(([lx, lz], idx) => {
    dummy.position.set(lx, 0.16, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    lampBaseInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 1.24, lz);
    dummy.updateMatrix();
    postInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 2.4, lz);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 2.68, lz);
    dummy.updateMatrix();
    lampCapInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 0.042, lz);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    glowPoolInst.setMatrixAt(idx, dummy.matrix);
  });
  lampBaseInst.instanceMatrix.needsUpdate = true;
  postInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  lampCapInst.instanceMatrix.needsUpdate = true;
  glowPoolInst.instanceMatrix.needsUpdate = true;
  parent.add(lampBaseInst, postInst, bulbInst, lampCapInst, glowPoolInst);

  // 7. Upgraded Baroque Wishing Pond Fountain + Multi-Petal Lotus + Animated Swimming Koi Fish!
  const pondGroup = new three.Group();
  const pondX = to3dX(900);
  const pondZ = to3dZ(818);
  pondGroup.position.set(pondX, 0, pondZ);

  const stoneMat = new three.MeshLambertMaterial({ color: "#E5DFD5" });
  const stoneTrimMat = new three.MeshLambertMaterial({ color: "#D6CFC4" });
  const pondRim = new three.Mesh(new three.TorusGeometry(1.6, 0.25, 10, 28), stoneMat);
  pondRim.rotation.x = Math.PI / 2;
  pondRim.position.y = 0.2;
  pondRim.castShadow = true;
  pondGroup.add(pondRim);
  const pondCoping = new three.Mesh(new three.TorusGeometry(1.6, 0.14, 7, 28), stoneTrimMat);
  pondCoping.rotation.x = Math.PI / 2;
  pondCoping.position.y = 0.36;
  pondGroup.add(pondCoping);

  const pondWater = new three.Mesh(
    new three.CylinderGeometry(1.5, 1.5, 0.14, 28),
    new three.MeshStandardMaterial({
      color: "#38BDF8",
      emissive: "#0284C7",
      emissiveIntensity: 0.25,
      roughness: 0.16,
      metalness: 0.14,
    }),
  );
  pondWater.position.y = 0.14;
  pondGroup.add(pondWater);

  // 2-Tier Sculpted Stone Fountain Centerpiece
  const fBase = new three.Mesh(new three.CylinderGeometry(0.26, 0.42, 0.56, 14), stoneMat);
  fBase.position.y = 0.4;
  fBase.castShadow = true;
  pondGroup.add(fBase);
  const fLowerBowl = new three.Mesh(new three.CylinderGeometry(0.68, 0.32, 0.2, 16), stoneMat);
  fLowerBowl.position.y = 0.72;
  fLowerBowl.castShadow = true;
  pondGroup.add(fLowerBowl);
  const fUpperStem = new three.Mesh(new three.CylinderGeometry(0.14, 0.2, 0.38, 12), stoneTrimMat);
  fUpperStem.position.y = 0.96;
  pondGroup.add(fUpperStem);
  const fUpperBowl = new three.Mesh(new three.CylinderGeometry(0.36, 0.16, 0.14, 14), stoneMat);
  fUpperBowl.position.y = 1.15;
  pondGroup.add(fUpperBowl);
  const fSpire = new three.Mesh(
    new three.SphereGeometry(0.12, 10, 8),
    new three.MeshStandardMaterial({ color: "#FACC15", metalness: 0.65, roughness: 0.25 }),
  );
  fSpire.position.y = 1.3;
  pondGroup.add(fSpire);

  // Floating Lily Pads + Multi-Petal Pink Lotus
  const padMat = new three.MeshLambertMaterial({ color: "#22C55E" });
  for (const [px, pz, r] of [
    [-0.92, 0.38, 0.3],
    [0.86, -0.46, 0.26],
    [0.45, 0.92, 0.22],
  ] as const) {
    const pad = new three.Mesh(new three.CylinderGeometry(r, r, 0.03, 12), padMat);
    pad.position.set(px, 0.23, pz);
    pondGroup.add(pad);
  }
  const lotusMat = new three.MeshLambertMaterial({ color: "#F472B6" });
  for (let lp = 0; lp < 5; lp += 1) {
    const la = (Math.PI * 2 * lp) / 5;
    const petal = new three.Mesh(new three.SphereGeometry(0.085, 7, 6), lotusMat);
    petal.scale.set(1.2, 0.55, 0.75);
    petal.position.set(-0.92 + Math.cos(la) * 0.09, 0.29, 0.38 + Math.sin(la) * 0.09);
    petal.rotation.y = -la;
    pondGroup.add(petal);
  }

  // Animated Swimming Koi Fish gliding inside the Wishing Pond (Balanced/High)!
  const koiGroup = new three.Group();
  const koiFish: THREE.Group[] = [];
  for (const [col, accent] of [
    ["#F97316", "#FFFFFF"],
    ["#FFFFFF", "#EF4444"],
  ] as const) {
    const fish = new three.Group();
    const fBody = new three.Mesh(
      new three.SphereGeometry(0.11, 8, 7),
      new three.MeshLambertMaterial({ color: col }),
    );
    fBody.scale.set(0.65, 0.45, 1.8);
    fish.add(fBody);
    const fTail = new three.Mesh(
      new three.ConeGeometry(0.08, 0.16, 4),
      new three.MeshLambertMaterial({ color: accent }),
    );
    fTail.rotation.x = Math.PI / 2;
    fTail.position.z = -0.22;
    fish.add(fTail);
    koiGroup.add(fish);
    koiFish.push(fish);
  }
  pondGroup.add(koiGroup);

  const pondSplashRing = new three.Mesh(
    new three.RingGeometry(0.22, 0.34, 24),
    new three.MeshBasicMaterial({
      color: "#FEF08A",
      transparent: true,
      opacity: 0,
      side: three.DoubleSide,
      depthWrite: false,
    }),
  );
  pondSplashRing.rotation.x = -Math.PI / 2;
  pondSplashRing.position.y = 0.24;
  pondGroup.add(pondSplashRing);

  const dropInst = new three.InstancedMesh(
    new three.SphereGeometry(0.065, 6, 5),
    new three.MeshBasicMaterial({ color: "#E0F7FF" }),
    8,
  );
  pondGroup.add(dropInst);
  parent.add(pondGroup);

  const pondProxy = makeHitProxy(three, "fountain", 3.6, 1.5, 3.6, pondX, 0.75, pondZ);
  parent.add(pondProxy);
  interactables.push(pondProxy);

  // 8. Upgraded South Park Campfire Hangout (Ember Bed + 3-Layer Flames + Rising Sparks + Stump Seats!)
  const campGroup = new three.Group();
  const campX = to3dX(900);
  const campZ = to3dZ(1050);
  campGroup.position.set(campX, 0, campZ);

  // Instanced campfire stone ring (1 draw call instead of 10!)
  const pitRockInst = new three.InstancedMesh(
    new three.DodecahedronGeometry(0.21, 0),
    new three.MeshLambertMaterial({ color: "#94A3B8" }),
    10,
  );
  for (let i = 0; i < 10; i += 1) {
    const a = (Math.PI * 2 * i) / 10;
    dummy.position.set(Math.cos(a) * 0.66, 0.11, Math.sin(a) * 0.66);
    dummy.rotation.set(i * 0.5, i * 0.8, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    pitRockInst.setMatrixAt(i, dummy.matrix);
  }
  pitRockInst.instanceMatrix.needsUpdate = true;
  campGroup.add(pitRockInst);
  const emberBed = new three.Mesh(
    new three.CylinderGeometry(0.52, 0.56, 0.08, 12),
    new three.MeshBasicMaterial({ color: "#EA580C" }),
  );
  emberBed.position.y = 0.05;
  campGroup.add(emberBed);

  const logMat = new three.MeshLambertMaterial({ color: "#7C4D2B" });
  const stumpTopMat = new three.MeshLambertMaterial({ color: "#E6C79C" });
  const fireLogGeo = new three.CylinderGeometry(0.105, 0.115, 1.12, 8);
  for (let l = 0; l < 3; l += 1) {
    const log = new three.Mesh(fireLogGeo, logMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (Math.PI * l) / 3 + 0.25;
    log.position.y = 0.15;
    campGroup.add(log);
  }
  const campfireFlames: THREE.Mesh[] = [];
  for (const f of [
    { color: "#EF4444", r: 0.36, h: 0.84, y: 0.48 },
    { color: "#F97316", r: 0.26, h: 0.68, y: 0.44 },
    { color: "#FEF08A", r: 0.16, h: 0.46, y: 0.38 },
  ]) {
    const flame = new three.Mesh(
      new three.ConeGeometry(f.r, f.h, 8),
      new three.MeshBasicMaterial({ color: f.color }),
    );
    flame.position.y = f.y;
    campGroup.add(flame);
    campfireFlames.push(flame);
  }

  // Rising Campfire Sparks (Balanced/High)
  const sparkInst = new three.InstancedMesh(
    new three.SphereGeometry(0.042, 5, 5),
    new three.MeshBasicMaterial({ color: "#FEF08A" }),
    6,
  );
  campGroup.add(sparkInst);

  // Split Log Bench + Twin Carved Tree-Stump Seats!
  const logBench = new three.Mesh(new three.CylinderGeometry(0.24, 0.24, 1.95, 12), logMat);
  logBench.rotation.z = Math.PI / 2;
  logBench.position.set(0, 0.24, -1.62);
  logBench.castShadow = true;
  campGroup.add(logBench);
  for (const sx of [-1.55, 1.55]) {
    const stump = new three.Mesh(
      new three.CylinderGeometry(0.28, 0.34, 0.42, 10),
      [logMat, stumpTopMat, logMat],
    );
    stump.position.set(sx, 0.21, -0.35);
    stump.castShadow = true;
    campGroup.add(stump);
  }
  parent.add(campGroup);

  const campfireLight = new three.PointLight("#FF9E44", 1.6, 15, 1.3);
  campfireLight.position.set(campX, 1.0, campZ);
  parent.add(campfireLight);

  const campProxy = makeHitProxy(three, "campfire", 2.8, 1.4, 3.0, campX, 0.7, campZ - 0.35);
  parent.add(campProxy);
  interactables.push(campProxy);

  // 9. Distant Stylized Manila Skyline Silhouettes + Rooftop Spires (InstancedMesh!)
  const towers = [
    { x: -14, z: -24, w: 3.0, h: 7.5 },
    { x: -8.5, z: -26, w: 3.4, h: 10.4 },
    { x: -2.5, z: -24.5, w: 2.8, h: 6.8 },
    { x: 3.0, z: -27, w: 3.6, h: 11.2 },
    { x: 9.0, z: -25, w: 3.0, h: 8.4 },
    { x: 14.5, z: -24, w: 2.8, h: 7.2 },
  ];
  const towerInst = new three.InstancedMesh(
    new three.BoxGeometry(1, 1, 2.4),
    new three.MeshLambertMaterial({ color: "#415275" }),
    towers.length,
  );
  const skylineWinMat = new three.MeshBasicMaterial({
    color: "#FEF08A",
    transparent: true,
    opacity: 0.45,
  });
  const winInst = new three.InstancedMesh(
    new three.BoxGeometry(1, 0.3, 0.08),
    skylineWinMat,
    towers.length * 3,
  );
  let wIdx = 0;
  towers.forEach((t, idx) => {
    dummy.position.set(t.x, t.h * 0.5 - 2.2, t.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(t.w, t.h, 1);
    dummy.updateMatrix();
    towerInst.setMatrixAt(idx, dummy.matrix);

    for (let row = 0; row < 3; row += 1) {
      dummy.position.set(t.x, 1.0 + row * 1.6, t.z + 1.25);
      dummy.scale.set(t.w * 0.62, 1, 1);
      dummy.updateMatrix();
      winInst.setMatrixAt(wIdx, dummy.matrix);
      wIdx += 1;
    }
  });
  towerInst.instanceMatrix.needsUpdate = true;
  winInst.instanceMatrix.needsUpdate = true;
  parent.add(towerInst, winInst);

  // 10. Sky Dome, Sun/Moon, Fluffy Multi-Puff Clouds, Fireflies, Petals & Butterflies!
  const skyDome = new three.Mesh(
    new three.SphereGeometry(95, 18, 12),
    new three.MeshBasicMaterial({ side: three.BackSide, fog: false }),
  );
  parent.add(skyDome);

  const celestialOrb = new three.Mesh(
    new three.SphereGeometry(2.8, 14, 14),
    new three.MeshBasicMaterial({ color: "#FFF7C2", fog: false }),
  );
  parent.add(celestialOrb);

  const haloTex = createSoftRadialTexture(
    three,
    "rgba(255, 245, 200, 0.6)",
    "rgba(255, 245, 200, 0)",
  );
  const celestialHalo = new three.Mesh(
    new three.PlaneGeometry(16, 16),
    new three.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.72,
      blending: three.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  parent.add(celestialHalo);

  const cloudBases = Array.from({ length: 6 }, (_, c) => ({
    x: -32 + c * 13,
    y: 13.5 + (c % 2) * 2.2,
    z: -22 - (c % 3) * 4.5,
    speed: 0.35 + c * 0.07,
  }));
  const cloudPuffs: ReadonlyArray<[number, number, number]> = [
    [-1.25, -0.05, 0.95],
    [-0.35, 0.38, 1.38],
    [0.65, 0.22, 1.2],
    [1.45, -0.05, 0.92],
  ];
  const cloudInst = new three.InstancedMesh(
    new three.SphereGeometry(1, 10, 8),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    cloudBases.length * cloudPuffs.length,
  );
  parent.add(cloudInst);

  const ambientCount = isCompactDevice ? 12 : 20;
  const fireflyData = Array.from({ length: ambientCount }, (_, i) => {
    const a = (Math.PI * 2 * i) / ambientCount;
    return {
      baseX: Math.cos(a) * (15 + (i % 5) * 2.1),
      baseY: 0.8 + (i % 4) * 0.5,
      baseZ: Math.sin(a) * (10.5 + (i % 4) * 1.8),
      phase: i * 1.3,
    };
  });
  const fireflyInst = new three.InstancedMesh(
    new three.SphereGeometry(0.085, 6, 5),
    new three.MeshBasicMaterial({ color: "#FDE047" }),
    ambientCount,
  );
  fireflyInst.visible = false;
  parent.add(fireflyInst);

  const petalData = Array.from({ length: ambientCount }, (_, i) => ({
    x: -22 + ((i * 2.4) % 44),
    y: 1.5 + (i % 6) * 1.1,
    z: -10 + ((i * 3.1) % 24),
    vx: 0.45 + (i % 3) * 0.14,
    vy: -0.32 - (i % 2) * 0.1,
    vz: 0.18,
    rx: i * 0.6,
    ry: i * 0.9,
    phase: i * 0.9,
  }));
  const petalInst = new three.InstancedMesh(
    new three.PlaneGeometry(0.16, 0.11),
    new three.MeshBasicMaterial({
      color: "#FFFFFF",
      transparent: true,
      opacity: 0.78,
      side: three.DoubleSide,
    }),
    ambientCount,
  );
  const pinkCol = new three.Color("#FBCFE8");
  const creamCol = new three.Color("#FEF08A");
  for (let i = 0; i < ambientCount; i += 1) {
    petalInst.setColorAt(i, i % 2 === 0 ? pinkCol : creamCol);
  }
  if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
  parent.add(petalInst);

  const butterflyCount = 6;
  const butterflyData = Array.from({ length: butterflyCount }, (_, i) => ({
    cx: (i - 2.5) * 3.8,
    cz: 2.5 + (i % 2) * 4.5,
    rad: 1.8 + (i % 3) * 0.7,
    phase: i * 1.4,
  }));
  const butterflyInst = new three.InstancedMesh(
    new three.PlaneGeometry(0.28, 0.18),
    new three.MeshBasicMaterial({
      color: "#FFFFFF",
      side: three.DoubleSide,
    }),
    butterflyCount,
  );
  const bCols = [
    new three.Color("#FDE047"),
    new three.Color("#38BDF8"),
    new three.Color("#F472B6"),
  ];
  for (let i = 0; i < butterflyCount; i += 1) {
    butterflyInst.setColorAt(i, bCols[i % bCols.length]!);
  }
  if (butterflyInst.instanceColor) butterflyInst.instanceColor.needsUpdate = true;
  butterflyInst.visible = false;
  parent.add(butterflyInst);

  function syncClouds() {
    let idx = 0;
    for (const c of cloudBases) {
      for (const [ox, oy, r] of cloudPuffs) {
        dummy.position.set(c.x + ox, c.y + oy, c.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(r);
        dummy.updateMatrix();
        cloudInst.setMatrixAt(idx, dummy.matrix);
        idx += 1;
      }
    }
    cloudInst.instanceMatrix.needsUpdate = true;
  }
  syncClouds();

  let splashAge = 2;
  let mailboxHasUnread = false;
  let activeQuality: WorldGraphicsQuality = isCompactDevice ? "eco" : "balanced";

  function setMailboxUnread(hasUnread: boolean) {
    mailboxHasUnread = hasUnread;
    mailboxFlagPivot.rotation.x = hasUnread ? 0 : -Math.PI * 0.5;
    mailboxAlertOrb.visible = hasUnread;
  }

  function setQuality(quality: WorldGraphicsQuality) {
    activeQuality = quality;
    balancedGroup.visible = quality !== "eco";
    highGroup.visible = quality === "high";
    koiGroup.visible = quality !== "eco";
    sparkInst.visible = quality !== "eco";
    const targetCount =
      quality === "eco"
        ? Math.min(8, ambientCount)
        : quality === "high"
          ? ambientCount
          : Math.min(14, ambientCount);
    fireflyInst.count = targetCount;
    petalInst.count = targetCount;
  }

  let lastSkyKey = "";
  function applySky(sky: SkyPalette) {
    const skyKey = `${sky.skyTop}|${sky.skyHorizon}|${sky.isNight}`;
    if (skyKey !== lastSkyKey) {
      lastSkyKey = skyKey;
      const domeMat = skyDome.material as THREE.MeshBasicMaterial;
      if (domeMat.map) domeMat.map.dispose();
      domeMat.map = createSkyDomeTexture(three, sky.skyTop, sky.skyHorizon, sky.isNight);
      domeMat.needsUpdate = true;
    }

    const orbMat = celestialOrb.material as THREE.MeshBasicMaterial;
    orbMat.color.set(sky.isNight ? "#F8FAFC" : "#FEF08A");
    const orbX = sky.sunPos[0] * 2.2;
    const orbY = Math.max(15, sky.sunPos[1] * 1.4);
    celestialOrb.position.set(orbX, orbY, -48);
    celestialHalo.position.set(orbX, orbY, -47.5);
    (celestialHalo.material as THREE.MeshBasicMaterial).opacity = sky.isNight ? 0.55 : 0.75;

    lanternBulbMat.emissiveIntensity = sky.isNight
      ? 1.9
      : Math.max(0.2, sky.lanternIntensity);
    lampGlowPoolMat.opacity = sky.isNight ? 0.62 : sky.phase === "uwian" ? 0.34 : 0;
    glowPoolInst.visible = lampGlowPoolMat.opacity > 0.01;
    skylineWinMat.opacity = sky.litWindowAlpha;
  }

  function animate(
    nowSec: number,
    dt: number,
    isNight: boolean,
    reducedMotion: boolean,
  ) {
    campfireLight.intensity = (isNight ? 2.4 : 1.1) + Math.sin(nowSec * 9.5) * 0.25;
    campfireFlames.forEach((fl, idx) => {
      fl.scale.set(1, 1 + Math.sin(nowSec * (8 + idx * 3) + idx) * 0.14, 1);
    });

    if (!reducedMotion) {
      for (const c of cloudBases) {
        c.x += c.speed * dt;
        if (c.x > 44) c.x = -44;
      }
      syncClouds();

      if (activeQuality !== "eco") {
        oceanWaterTex.offset.x = (oceanWaterTex.offset.x + dt * 0.035) % 1;
        oceanWaterTex.offset.y = (oceanWaterTex.offset.y + dt * 0.015) % 1;
        rowboat.position.y = -1.26 + Math.sin(nowSec * 1.8) * 0.06;
        rowboat.rotation.z = Math.sin(nowSec * 1.4) * 0.04;

        // Animated Swimming Koi Fish circling the Wishing Pond!
        koiFish.forEach((fish, idx) => {
          const ang = nowSec * (0.62 + idx * 0.18) + idx * Math.PI;
          const r = 0.88 + idx * 0.16;
          fish.position.set(Math.cos(ang) * r, 0.2, Math.sin(ang) * r);
          fish.rotation.y = -ang;
        });

        // Floating rising campfire ember sparks!
        for (let s = 0; s < 6; s += 1) {
          const ph = (nowSec * 0.72 + s / 6) % 1;
          const sa = s * 1.9 + nowSec * 1.4;
          dummy.position.set(Math.cos(sa) * 0.28 * ph, 0.52 + ph * 1.35, Math.sin(sa) * 0.28 * ph);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(Math.max(0.05, 1 - ph));
          dummy.updateMatrix();
          sparkInst.setMatrixAt(s, dummy.matrix);
        }
        sparkInst.instanceMatrix.needsUpdate = true;
      }

      dropInst.visible = activeQuality !== "eco";
      if (dropInst.visible) {
        for (let d = 0; d < 8; d += 1) {
          const phase = (nowSec * 1.15 + d / 8) % 1;
          const angle = (Math.PI * 2 * d) / 8;
          const rad = phase * 0.64;
          const arcY = 1.18 + Math.sin(phase * Math.PI) * 0.36 - phase * 0.9;
          dummy.position.set(
            Math.cos(angle) * rad,
            Math.max(0.22, arcY),
            Math.sin(angle) * rad,
          );
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(1 - phase * 0.35);
          dummy.updateMatrix();
          dropInst.setMatrixAt(d, dummy.matrix);
        }
        dropInst.instanceMatrix.needsUpdate = true;
      }
    }

    fireflyInst.visible = isNight && activeQuality !== "eco";
    if (fireflyInst.visible) {
      const count = fireflyInst.count;
      for (let i = 0; i < count; i += 1) {
        const ff = fireflyData[i]!;
        const pulse = 0.55 + 0.55 * Math.abs(Math.sin(nowSec * 2.2 + ff.phase));
        dummy.position.set(
          ff.baseX + Math.sin(nowSec * 0.9 + ff.phase) * 1.0,
          ff.baseY + Math.cos(nowSec * 1.4 + ff.phase) * 0.35,
          ff.baseZ,
        );
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(pulse);
        dummy.updateMatrix();
        fireflyInst.setMatrixAt(i, dummy.matrix);
      }
      fireflyInst.instanceMatrix.needsUpdate = true;
    }

    const showPetals = !isNight && !reducedMotion && activeQuality !== "eco";
    petalInst.visible = showPetals;
    if (showPetals) {
      const count = petalInst.count;
      for (let i = 0; i < count; i += 1) {
        const pt = petalData[i]!;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += Math.sin(nowSec + pt.phase) * pt.vz * dt;
        pt.rx += dt * 1.4;
        pt.ry += dt * 1.1;
        if (pt.y < 0.2) {
          pt.y = 7.5;
          pt.x = -24 + ((i * 3.7 + nowSec * 4) % 48);
        }
        dummy.position.set(pt.x, pt.y, pt.z);
        dummy.rotation.set(pt.rx, pt.ry, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        petalInst.setMatrixAt(i, dummy.matrix);
      }
      petalInst.instanceMatrix.needsUpdate = true;
    }

    const showButterflies = !isNight && !reducedMotion && activeQuality === "high";
    butterflyInst.visible = showButterflies;
    if (showButterflies) {
      for (let i = 0; i < butterflyCount; i += 1) {
        const bf = butterflyData[i]!;
        const a = nowSec * 0.85 + bf.phase;
        const bx = bf.cx + Math.cos(a) * bf.rad;
        const bz = bf.cz + Math.sin(a * 1.3) * bf.rad * 0.7;
        const by = 0.85 + Math.sin(nowSec * 3.4 + bf.phase) * 0.28;
        dummy.position.set(bx, by, bz);
        dummy.rotation.set(0.3, -a, Math.sin(nowSec * 16 + i) * 0.45);
        dummy.scale.set(1, 0.55 + Math.abs(Math.sin(nowSec * 16 + i)) * 0.5, 1);
        dummy.updateMatrix();
        butterflyInst.setMatrixAt(i, dummy.matrix);
      }
      butterflyInst.instanceMatrix.needsUpdate = true;
    }

    if (mailboxHasUnread && !reducedMotion) {
      mailboxAlertOrb.position.y = 1.76 + Math.sin(nowSec * 3.8) * 0.09;
      mailboxAlertOrb.rotation.y = nowSec * 2.2;
    }

    if (splashAge < 1.1) {
      splashAge += dt;
      const t = Math.min(1, splashAge / 1.1);
      pondSplashRing.scale.setScalar(0.5 + t * 3.6);
      (pondSplashRing.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
    } else {
      (pondSplashRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }
  }

  return {
    groundMesh,
    skyDome,
    celestialOrb,
    campfireLight,
    interactables,
    triggerPondSplash: () => {
      splashAge = 0;
    },
    setMailboxUnread,
    setQuality,
    applySky,
    animate,
  };
}
