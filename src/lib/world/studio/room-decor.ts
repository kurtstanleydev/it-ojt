import type * as THREE from "three";
import { TTT_TABLE_POS, UNO_TABLE_POS, WORLD_ZONES } from "@/lib/world/layout";
import { turnedProfile } from "@/lib/world/model-geometry";
import {
  to3dX,
  to3dZ,
  type RoomGeometryBounds,
  type RoomShellMaterials,
  type ThreeRoomHandles,
  type ZoneProxyBuilder,
} from "@/lib/world/studio/room-types";
import {
  createCorkboardTexture,
  createExpeditionMapTexture,
  createSoftRadialTexture,
  createShopSignTexture,
  createWhiteboardTexture,
} from "@/lib/world/three-textures";
import { makeBatchableSignBox } from "@/lib/world/three-utils";
import type { WorldMemberSnapshot } from "@/lib/world/types";

export interface RoomDecorResult {
  serverLeds: ThreeRoomHandles["serverLeds"];
  interactables: THREE.Object3D[];
  ceilingFanPivot: THREE.Group;
  clockHourHand: THREE.Object3D;
  clockMinuteHand: THREE.Object3D;
  studioLight: THREE.PointLight;
  pendantPools: ThreeRoomHandles["pendantPools"];
  pendantBulbMat: THREE.MeshStandardMaterial;
  corkNoteGroup: THREE.Group;
  syncCorkCount: (count: number) => void;
}

export function buildRoomDecor(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedDetailGroup: THREE.Group,
  bounds: RoomGeometryBounds,
  mats: RoomShellMaterials,
  members: readonly WorldMemberSnapshot[],
  anisotropy: number,
  makeZoneProxy: ZoneProxyBuilder,
): RoomDecorResult {
  const { centerX, centerZ, northZ, southZ, westX, fY, sX, sZ } = bounds;
  const { woodTrimMat, darkWoodMat, terracottaMat, brassMat, chromeMat } = mats;
  const serverLeds: ThreeRoomHandles["serverLeds"] = [];
  const interactables: THREE.Object3D[] = [];

  // West Wall Feature 1: Crisp "OJT SPRINT BOARD" Kanban Whiteboard + Markers & Eraser (y = 237)
  const wbZ = sZ(237);
  const wbTex = createWhiteboardTexture(three, anisotropy);
  const whiteboard = makeBatchableSignBox(three, 3.2, 1.62, 0.1, wbTex, woodTrimMat, 0.04, true);
  whiteboard.rotation.y = Math.PI / 2;
  whiteboard.position.set(westX + 0.08, fY + 2.04, wbZ);
  parent.add(whiteboard);
  const wbLedge = new three.Mesh(new three.BoxGeometry(0.16, 0.05, 3.0), chromeMat);
  wbLedge.position.set(westX + 0.14, fY + 1.22, wbZ);
  const wbEraser = new three.Mesh(new three.BoxGeometry(0.08, 0.045, 0.2), new three.MeshLambertMaterial({ color: "#1E293B" }));
  wbEraser.position.set(westX + 0.16, fY + 1.265, wbZ + 0.85);
  const wbMarkerA = new three.Mesh(new three.CylinderGeometry(0.015, 0.015, 0.18, 6), new three.MeshLambertMaterial({ color: "#2563EB" }));
  wbMarkerA.rotation.x = Math.PI / 2;
  wbMarkerA.position.set(westX + 0.16, fY + 1.26, wbZ - 0.55);
  const wbMarkerB = new three.Mesh(new three.CylinderGeometry(0.015, 0.015, 0.18, 6), new three.MeshLambertMaterial({ color: "#EF4444" }));
  wbMarkerB.rotation.x = Math.PI / 2;
  wbMarkerB.position.set(westX + 0.16, fY + 1.26, wbZ - 0.32);
  parent.add(wbLedge, wbEraser, wbMarkerA, wbMarkerB);

  const wbProxy = makeZoneProxy("whiteboard", 0.9, 2.0, 3.5, westX + 0.25, fY + 2.0, wbZ);
  parent.add(wbProxy);
  interactables.push(wbProxy);

  // West Wall Feature 2: Open Multi-Shelf Wooden Tech Bookcase + Dual-Antenna Wi-Fi 6 Router (y = 374)
  const shelfX = sX(396);
  const shelfZ = sZ(374);
  const shelfBack = new three.Mesh(new three.BoxGeometry(0.06, 1.9, 1.56), darkWoodMat);
  shelfBack.position.set(shelfX - 0.24, fY + 0.95, shelfZ);
  parent.add(shelfBack);
  for (const sz of [-0.75, 0.75]) {
    const side = new three.Mesh(new three.BoxGeometry(0.54, 1.9, 0.07), woodTrimMat);
    side.position.set(shelfX, fY + 0.95, shelfZ + sz);
    side.castShadow = true;
    parent.add(side);
  }
  for (const sy of [0.1, 0.7, 1.3, 1.88]) {
    const plank = new three.Mesh(new three.BoxGeometry(0.54, 0.06, 1.52), woodTrimMat);
    plank.position.set(shelfX, fY + sy, shelfZ);
    parent.add(plank);
  }
  const bookGeo = new three.BoxGeometry(0.32, 0.3, 0.15);
  const bookMats = ["#EF4444", "#3B82F6", "#10B981", "#F59E0B", "#8B5CF6", "#EC4899"].map(
    (c) => new three.MeshLambertMaterial({ color: c }),
  );
  for (let row = 0; row < 3; row += 1) {
    for (let b = 0; b < 5; b += 1) {
      const hScale = 0.93 + ((b + row) % 3) * 0.16;
      const book = new three.Mesh(bookGeo, bookMats[(b + row * 2) % bookMats.length]!);
      book.scale.y = hScale;
      book.position.set(shelfX + 0.04, fY + 0.13 + row * 0.6 + 0.15 * hScale, shelfZ - 0.46 + b * 0.22);
      if (b === 4) book.rotation.x = 0.22;
      parent.add(book);
    }
  }
  const routerMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  const router = new three.Mesh(new three.BoxGeometry(0.32, 0.08, 0.48), routerMat);
  router.position.set(shelfX + 0.04, fY + 1.95, shelfZ - 0.1);
  parent.add(router);
  for (const az of [-0.26, 0.06]) {
    const ant = new three.Mesh(new three.CylinderGeometry(0.012, 0.014, 0.34, 6), routerMat);
    ant.position.set(shelfX - 0.06, fY + 2.13, shelfZ + az);
    ant.rotation.z = 0.16;
    parent.add(ant);
  }
  const routerLed = new three.Mesh(
    new three.BoxGeometry(0.05, 0.04, 0.06),
    new three.MeshBasicMaterial({ color: "#4ADE80" }),
  );
  routerLed.position.set(shelfX + 0.21, fY + 1.95, shelfZ + 0.04);
  parent.add(routerLed);
  serverLeds.push({ mesh: routerLed, phase: 0.7, speed: 3.4 });

  // Cozy Wooden Porch Signboard ("OJT STUDIO")
  const studioSignTex = createShopSignTexture(three, {
    title: "OJT STUDIO",
    subtitle: "HEADQUARTERS",
    bg: "#FFF8EC",
    border: "#A97449",
    textColor: "#4A321F",
    anisotropy,
  });
  const porchSignPost = new three.Mesh(
    new three.CylinderGeometry(0.06, 0.075, 1.48, 8),
    woodTrimMat,
  );
  porchSignPost.position.set(sX(744), 0.74, southZ + 0.52);
  porchSignPost.castShadow = true;
  parent.add(porchSignPost);
  const porchSignBoard = makeBatchableSignBox(
    three, 1.76, 0.66, 0.09, studioSignTex, woodTrimMat, 0.08, true,
  );
  porchSignBoard.position.set(sX(744), 1.4, southZ + 0.52);
  parent.add(porchSignBoard);

  // Welcome Doormat + Doorway Umbrella Stand (778, 574) + Sculpted Multi-Frond Studio Potted Plants
  const doormat = new three.Mesh(
    new three.BoxGeometry(2.65, 0.026, 1.05),
    new three.MeshLambertMaterial({ color: "#C68B59" }),
  );
  doormat.position.set(sX(900), fY + 0.013, southZ - 0.36);
  doormat.receiveShadow = true;
  parent.add(doormat);

  const umbX = sX(778);
  const umbZ = sZ(574);
  const umbStand = new three.Mesh(
    new three.CylinderGeometry(0.18, 0.15, 0.56, 12),
    darkWoodMat,
  );
  umbStand.position.set(umbX, fY + 0.28, umbZ);
  umbStand.castShadow = true;
  parent.add(umbStand);
  for (const [ux, col, rot] of [
    [0.04, "#38BDF8", -0.18],
    [-0.04, "#FB7185", 0.16],
  ] as const) {
    const umb = new three.Mesh(
      new three.CylinderGeometry(0.028, 0.028, 0.48, 6),
      new three.MeshLambertMaterial({ color: col }),
    );
    umb.position.set(umbX + ux, fY + 0.64, umbZ);
    umb.rotation.z = rot;
    parent.add(umb);
  }

  // Sculpted Multi-Frond Tropical Monstera/Ficus Studio Potted Plants (turned terracotta pot + soil + broad sculpted leaves!)
  const potGeo = turnedProfile(
    three,
    [[0, 0], [0.21, 0], [0.24, 0.16], [0.28, 0.39], [0.305, 0.42], [0.305, 0.47], [0.25, 0.47], [0.24, 0.4]],
    14,
  );
  const soilGeo = new three.CylinderGeometry(0.245, 0.245, 0.04, 12);
  const soilMat = new three.MeshLambertMaterial({ color: "#4E3422" });
  const stemGeo = new three.CylinderGeometry(0.022, 0.032, 0.5, 6);
  const leafGeo = new three.SphereGeometry(0.2, 8, 6);
  const plantLeafMat = new three.MeshLambertMaterial({ color: "#3A9446" });
  const plantBrightMat = new three.MeshLambertMaterial({ color: "#5CC265" });
  const plantDeepMat = new three.MeshLambertMaterial({ color: "#2D7A3B" });
  for (const [px, pz] of [
    [sX(414), sZ(142)],
    [sX(1386), sZ(418)],
    [sX(1184), sZ(562)],
  ] as const) {
    const pot = new three.Mesh(potGeo, terracottaMat);
    pot.position.set(px, fY, pz);
    pot.castShadow = true;
    const soil = new three.Mesh(soilGeo, soilMat);
    soil.position.set(px, fY + 0.41, pz);
    parent.add(pot, soil);
    // 5 radiating arched leafy fronds + central upright shoot (all merge cleanly into Lambert VC batch!)
    for (let f = 0; f < 6; f += 1) {
      const fa = (Math.PI * 2 * f) / 5 + (f === 5 ? 0.5 : 0);
      const isTop = f === 5;
      const rad = isTop ? 0.02 : 0.22;
      const st = new three.Mesh(stemGeo, darkWoodMat);
      st.position.set(px + Math.cos(fa) * rad * 0.45, fY + (isTop ? 0.68 : 0.6), pz + Math.sin(fa) * rad * 0.45);
      st.rotation.set(Math.sin(fa) * (isTop ? 0.1 : 0.36), 0, -Math.cos(fa) * (isTop ? 0.1 : 0.36));
      const lf = new three.Mesh(leafGeo, isTop ? plantBrightMat : f % 2 === 0 ? plantLeafMat : plantDeepMat);
      lf.scale.set(isTop ? 1.05 : 1.32, 0.28, isTop ? 1.05 : 0.92);
      lf.position.set(px + Math.cos(fa) * rad * 1.12, fY + (isTop ? 0.96 : 0.78 + (f % 2) * 0.08), pz + Math.sin(fa) * rad * 1.12);
      lf.rotation.set(Math.sin(fa) * 0.32, -fa, Math.cos(fa) * -0.32);
      if (isTop) lf.castShadow = true;
      parent.add(st, lf);
    }
  }

  // 3. Sightline-Clear Warm Floor Light Pools + Perimeter Wall Sconces (zero mid-room ceiling beams!)
  const pendantBulbMat = new three.MeshStandardMaterial({
    color: "#FFF7D6",
    emissive: "#FFD27D",
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const sconceShadeGeo = turnedProfile(three, [
    [0.17, -0.09], [0.18, -0.05], [0.14, 0.02], [0.08, 0.07], [0, 0.08],
  ], 14);
  const shadeMat = new three.MeshStandardMaterial({
    color: "#A54A32", roughness: 0.38, metalness: 0.2, side: three.DoubleSide,
  });
  const sconceBulbGeo = new three.SphereGeometry(0.078, 9, 7);
  const sconceBracketGeo = new three.BoxGeometry(0.08, 0.08, 0.14);
  const studioPoolCenters = [
    [sX(876), sZ(224)],
    [sX(699), sZ(365)],
    [sX(1053), sZ(365)],
  ] as const;
  const poolCoords = [
    ...studioPoolCenters,
    [to3dX(UNO_TABLE_POS.x), to3dZ(UNO_TABLE_POS.y)],
    [to3dX(TTT_TABLE_POS.x), to3dZ(TTT_TABLE_POS.y)],
  ] as const;
  const pendantPools = new three.InstancedMesh(
    new three.PlaneGeometry(7.4, 5.8),
    new three.MeshBasicMaterial({
      map: createSoftRadialTexture(three, "rgba(255,166,65,0.68)", "rgba(255,166,65,0)"),
      transparent: true, depthWrite: false, blending: three.AdditiveBlending, toneMapped: false,
    }),
    poolCoords.length,
  );
  const stamp = new three.Matrix4().makeRotationX(-Math.PI / 2);
  parent.add(pendantPools);
  for (const [index, [px, pz]] of poolCoords.entries()) {
    pendantPools.setMatrixAt(index, stamp.setPosition(px, fY + 0.023, pz));
  }
  pendantPools.instanceMatrix.needsUpdate = true;
  pendantPools.frustumCulled = false;

  // Wall-mounted terracotta & brass sconces on North & West walls (100% open diorama sightline!)
  const wallSconces: ReadonlyArray<readonly [number, number, number, number]> = [
    [sX(612), northZ + 0.12, 0, 0.05],
    [sX(792), northZ + 0.12, 0, 0.05],
    [sX(962), northZ + 0.12, 0, 0.05],
    [sX(1148), northZ + 0.12, 0, 0.05],
    [westX + 0.14, sZ(162), Math.PI * 0.5, 0],
    [westX + 0.14, sZ(312), Math.PI * 0.5, 0],
  ];
  for (const [sx, sz, rotY, zOut] of wallSconces) {
    const xOut = rotY > 0 ? 0.05 : 0;
    const bracket = new three.Mesh(sconceBracketGeo, brassMat);
    bracket.position.set(sx, fY + 2.66, sz);
    bracket.rotation.y = rotY;
    const shade = new three.Mesh(sconceShadeGeo, shadeMat);
    shade.position.set(sx + xOut, fY + 2.58, sz + zOut);
    const globe = new three.Mesh(sconceBulbGeo, pendantBulbMat);
    globe.position.set(sx + xOut, fY + 2.48, sz + zOut);
    balancedDetailGroup.add(bracket, shade, globe);
  }
  const studioLight = new three.PointLight("#FFE1A8", 1.35, 32, 1.15);
  studioLight.position.set(centerX, 3.55, centerZ);
  parent.add(studioLight);

  // Kept as an unobstructed pivot handle for ThreeRoomHandles compatibility (zero mid-room ceiling clutter)
  const ceilingFanPivot = new three.Group();
  parent.add(ceilingFanPivot);

  // 4. Wall Corkboard (Pillar 2, x = 702) w/ real speckled natural cork grain texture
  const corkZone = WORLD_ZONES[0]!;
  const corkX = to3dX(corkZone.rect.x + corkZone.rect.w * 0.5);
  const corkGroup = new three.Group();
  corkGroup.position.set(corkX, fY + 1.9, northZ + 0.08);
  const corkFrame = new three.Mesh(new three.BoxGeometry(3.84, 1.76, 0.12), woodTrimMat);
  corkFrame.castShadow = true;
  corkGroup.add(corkFrame);
  corkGroup.add(
    new three.Mesh(
      new three.BoxGeometry(3.52, 1.44, 0.15),
      new three.MeshLambertMaterial({ map: createCorkboardTexture(three, anisotropy) }),
    ),
  );
  const corkNoteGroup = new three.Group();
  corkNoteGroup.position.z = 0.1;
  corkGroup.add(corkNoteGroup);
  parent.add(corkGroup);

  const corkProxy = makeZoneProxy("corkboard", 4.0, 2.0, 0.6, corkX, fY + 1.9, northZ + 0.15);
  parent.add(corkProxy);
  interactables.push(corkProxy);

  const noteMats = [
    new three.MeshLambertMaterial({ color: "#FEF08A" }),
    new three.MeshLambertMaterial({ color: "#BAE6FD" }),
    new three.MeshLambertMaterial({ color: "#A7F3D0" }),
    new three.MeshLambertMaterial({ color: "#FECDD3" }),
  ] as const;
  const sharedNoteGeo = new three.BoxGeometry(0.42, 0.42, 0.03);
  const pinGeo = new three.SphereGeometry(0.04, 6, 5);
  const pinMat = new three.MeshLambertMaterial({ color: "#EF4444" });

  function syncCorkCount(count: number) {
    corkNoteGroup.clear();
    const total = Math.min(8, Math.max(1, count));
    for (let idx = 0; idx < total; idx += 1) {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const m = new three.Mesh(sharedNoteGeo, noteMats[idx % noteMats.length]!);
      m.position.set(-1.15 + col * 0.76, 0.28 - row * 0.62, 0);
      m.rotation.z = ((idx % 3) - 1) * 0.09;
      corkNoteGroup.add(m);
      const p = new three.Mesh(pinGeo, pinMat);
      p.position.set(-1.15 + col * 0.76, 0.44 - row * 0.62, 0.03);
      corkNoteGroup.add(p);
    }
  }
  syncCorkCount(4);

  // 5. 486h Illuminated Expedition Wall Plaque (Pillar 3, x = 1056)
  const expZone = WORLD_ZONES.find((z) => z.id === "expedition")!;
  const expX = to3dX(expZone.rect.x + expZone.rect.w * 0.5);
  const expMapTex = createExpeditionMapTexture(three, anisotropy);
  const expGroup = new three.Group();
  expGroup.position.set(expX, fY + 1.9, northZ + 0.08);
  expGroup.add(new three.Mesh(new three.BoxGeometry(4.56, 1.76, 0.12), woodTrimMat));
  const expFace = makeBatchableSignBox(three, 4.28, 1.5, 0.15, expMapTex, woodTrimMat, 0.3);
  expGroup.add(expFace);

  const dotGeo = new three.SphereGeometry(0.1, 8, 8);
  const dotGoldMat = new three.MeshBasicMaterial({ color: "#FDE047" });
  const dotBlueMat = new three.MeshBasicMaterial({ color: "#7DD3FC" });
  for (let i = 0; i < Math.min(8, Math.max(1, members.length)); i += 1) {
    const pct = members[i]?.percentComplete ?? 0;
    const dot = new three.Mesh(dotGeo, pct >= 100 ? dotGoldMat : dotBlueMat);
    dot.position.set(-1.7 + (pct / 100) * 3.4, 0.08 + (i % 2) * 0.18, 0.13);
    expGroup.add(dot);
  }
  parent.add(expGroup);

  const expProxy = makeZoneProxy("expedition", 4.7, 2.0, 0.6, expX, fY + 1.9, northZ + 0.15);
  parent.add(expProxy);
  interactables.push(expProxy);

  // 6. Wall Clock mounted cleanly on Pillar 4 above the East Server Rack (x = 1392)
  const clockGroup = new three.Group();
  clockGroup.position.set(sX(1392), fY + 2.42, northZ + 0.14);
  const clockRim = new three.Mesh(new three.CylinderGeometry(0.44, 0.44, 0.08, 24), woodTrimMat);
  clockRim.rotation.x = Math.PI / 2;
  clockGroup.add(clockRim);
  const clockFace = new three.Mesh(
    new three.CylinderGeometry(0.37, 0.37, 0.1, 24),
    new three.MeshLambertMaterial({ color: "#FFFDF9" }),
  );
  clockFace.rotation.x = Math.PI / 2;
  clockGroup.add(clockFace);
  const tickGeo = new three.BoxGeometry(0.025, 0.055, 0.02);
  const tickMat = new three.MeshBasicMaterial({ color: "#475569" });
  for (let h = 0; h < 12; h += 1) {
    const a = (Math.PI * 2 * h) / 12;
    const tick = new three.Mesh(tickGeo, tickMat);
    tick.position.set(Math.sin(a) * 0.29, Math.cos(a) * 0.29, 0.058);
    tick.rotation.z = -a;
    clockGroup.add(tick);
  }
  const clockHourHand = new three.Group();
  clockHourHand.position.z = 0.072;
  const hrBar = new three.Mesh(
    new three.BoxGeometry(0.048, 0.19, 0.02),
    new three.MeshBasicMaterial({ color: "#1E293B" }),
  );
  hrBar.position.y = 0.08;
  clockHourHand.add(hrBar);
  clockGroup.add(clockHourHand);

  const clockMinuteHand = new three.Group();
  clockMinuteHand.position.z = 0.09;
  const minBar = new three.Mesh(
    new three.BoxGeometry(0.03, 0.27, 0.02),
    new three.MeshBasicMaterial({ color: "#2563EB" }),
  );
  minBar.position.y = 0.12;
  clockMinuteHand.add(minBar);
  clockGroup.add(clockMinuteHand);

  const pinCap = new three.Mesh(new three.SphereGeometry(0.032, 7, 6), brassMat);
  pinCap.position.z = 0.105;
  clockGroup.add(pinCap);
  parent.add(clockGroup);

  return {
    serverLeds,
    interactables,
    ceilingFanPivot,
    clockHourHand,
    clockMinuteHand,
    studioLight,
    pendantPools,
    pendantBulbMat,
    corkNoteGroup,
    syncCorkCount,
  };
}
