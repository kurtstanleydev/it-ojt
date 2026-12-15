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
  createExpeditionMapTexture,
  createSoftRadialTexture,
  createShopSignTexture,
  createWhiteboardTexture,
} from "@/lib/world/three-textures";
import { makeFaceBox } from "@/lib/world/three-utils";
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
  const { officeW, centerX, centerZ, northZ, southZ, westX, wallH, fY, sX, sZ } = bounds;
  const { woodTrimMat, darkWoodMat, terracottaMat, brassMat, chromeMat } = mats;
  const serverLeds: ThreeRoomHandles["serverLeds"] = [];
  const interactables: THREE.Object3D[] = [];

  // West Wall Feature 1: Crisp "OJT SPRINT BOARD" Kanban Whiteboard (y = 237)
  const wbZ = sZ(237);
  const wbTex = createWhiteboardTexture(three, anisotropy);
  const whiteboard = makeFaceBox(
    three,
    0.1,
    1.62,
    3.2,
    new three.MeshLambertMaterial({ map: wbTex }),
    woodTrimMat,
    0,
  );
  whiteboard.position.set(westX + 0.08, fY + 2.04, wbZ);
  whiteboard.castShadow = true;
  parent.add(whiteboard);
  const wbLedge = new three.Mesh(new three.BoxGeometry(0.16, 0.05, 3.0), chromeMat);
  wbLedge.position.set(westX + 0.14, fY + 1.22, wbZ);
  parent.add(wbLedge);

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
  const porchSignBoard = makeFaceBox(
    three,
    1.76,
    0.66,
    0.09,
    new three.MeshLambertMaterial({ map: studioSignTex }),
    woodTrimMat,
    4,
  );
  porchSignBoard.position.set(sX(744), 1.4, southZ + 0.52);
  porchSignBoard.castShadow = true;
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

  // Sculpted Multi-Frond Studio Potted Plants (NW Standup, Mid-East Credenza, SE Foyer)
  const potGeo = new three.CylinderGeometry(0.28, 0.22, 0.44, 12);
  const potRimGeo = new three.TorusGeometry(0.28, 0.035, 7, 14);
  const stemGeo = new three.CylinderGeometry(0.045, 0.055, 0.42, 7);
  const frondGeo = new three.SphereGeometry(0.26, 9, 8);
  const plantLeafMat = new three.MeshLambertMaterial({ color: "#4CAF50" });
  const plantBrightMat = new three.MeshLambertMaterial({ color: "#66BB6A" });
  for (const [px, pz] of [
    [sX(414), sZ(142)],
    [sX(1386), sZ(418)],
    [sX(1184), sZ(562)],
  ] as const) {
    const pot = new three.Mesh(potGeo, terracottaMat);
    pot.position.set(px, fY + 0.22, pz);
    pot.castShadow = true;
    parent.add(pot);
    const rim = new three.Mesh(potRimGeo, terracottaMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(px, fY + 0.43, pz);
    parent.add(rim);
    const stem = new three.Mesh(stemGeo, darkWoodMat);
    stem.position.set(px, fY + 0.56, pz);
    parent.add(stem);
    const topFrond = new three.Mesh(frondGeo, plantBrightMat);
    topFrond.position.set(px, fY + 0.92, pz);
    topFrond.castShadow = true;
    parent.add(topFrond);
    for (let f = 0; f < 3; f += 1) {
      const fa = (Math.PI * 2 * f) / 3;
      const fr = new three.Mesh(frondGeo, plantLeafMat);
      fr.scale.set(1.1, 0.65, 0.9);
      fr.position.set(px + Math.cos(fa) * 0.2, fY + 0.72, pz + Math.sin(fa) * 0.2);
      parent.add(fr);
    }
  }

  // 3. Exposed Overhead Timber Ceiling Beams + 3 Balanced Hanging Pendant Lamps over North Row & Twin Pods
  const beamGeo = new three.BoxGeometry(officeW + 0.08, 0.22, 0.24);
  for (const bz of [sZ(224), sZ(365), sZ(488)] as const) {
    const crossBeam = new three.Mesh(beamGeo, darkWoodMat);
    crossBeam.position.set(centerX, fY + wallH + 0.42, bz);
    if (bz === sZ(365)) parent.add(crossBeam);
    else balancedDetailGroup.add(crossBeam);
  }

  const pendantBulbMat = new three.MeshStandardMaterial({
    color: "#FFF7D6",
    emissive: "#FFD27D",
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const rodGeo = new three.CylinderGeometry(0.026, 0.026, 0.56, 7);
  const shadeGeo = turnedProfile(three, [
    [0.47, -0.15], [0.48, -0.115], [0.425, -0.035], [0.27, 0.074],
    [0.126, 0.119], [0.11, 0.19], [0, 0.19],
  ]);
  const shadeMat = new three.MeshStandardMaterial({
    color: "#A54A32", roughness: 0.39, metalness: 0.21, side: three.DoubleSide,
  });
  const shadeTrimGeo = new three.TorusGeometry(0.47, 0.022, 7, 18);
  const globeGeo = new three.SphereGeometry(0.18, 10, 8);
  const pendants = [
    [sX(876), sZ(224)],
    [sX(699), sZ(365)],
    [sX(1053), sZ(365)],
  ] as const;
  const poolCoords = [
    ...pendants,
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
  balancedDetailGroup.add(pendantPools);
  for (const [index, [px, pz]] of poolCoords.entries()) {
    pendantPools.setMatrixAt(index, stamp.setPosition(px, fY + 0.023, pz));
  }
  pendantPools.instanceMatrix.needsUpdate = true;
  pendantPools.frustumCulled = false;
  for (const [px, pz] of pendants) {
    const rod = new three.Mesh(rodGeo, darkWoodMat);
    rod.position.set(px, fY + wallH + 0.14, pz);
    parent.add(rod);
    const shade = new three.Mesh(shadeGeo, shadeMat);
    shade.position.set(px, 3.68, pz);
    parent.add(shade);
    const trim = new three.Mesh(shadeTrimGeo, brassMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.set(px, 3.53, pz);
    parent.add(trim);
    const globe = new three.Mesh(globeGeo, pendantBulbMat);
    globe.position.set(px, 3.5, pz);
    parent.add(globe);
  }
  const studioLight = new three.PointLight("#FFE1A8", 1.35, 32, 1.15);
  studioLight.position.set(centerX, 3.55, centerZ);
  parent.add(studioLight);

  // Tropical-Modern Walnut & Brass Studio Ceiling Fan centered above the Main Cross-Aisle
  const ceilingFanPivot = new three.Group();
  ceilingFanPivot.position.set(sX(876), fY + wallH + 0.02, sZ(300));
  const fanRod = new three.Mesh(new three.CylinderGeometry(0.04, 0.04, 0.42, 8), brassMat);
  fanRod.position.y = 0.22;
  ceilingFanPivot.add(fanRod);
  const fanHub = new three.Mesh(new three.CylinderGeometry(0.24, 0.22, 0.14, 14), brassMat);
  ceilingFanPivot.add(fanHub);
  const fanCap = new three.Mesh(new three.SphereGeometry(0.15, 10, 7), pendantBulbMat);
  fanCap.scale.set(1, 0.55, 1);
  fanCap.position.y = -0.09;
  ceilingFanPivot.add(fanCap);
  const fanBladeGeo = new three.BoxGeometry(1.18, 0.032, 0.24);
  for (let b = 0; b < 4; b += 1) {
    const ba = (Math.PI * 2 * b) / 4;
    const holder = new three.Group();
    holder.rotation.y = ba;
    const blade = new three.Mesh(fanBladeGeo, darkWoodMat);
    blade.position.set(0.76, 0, 0);
    blade.rotation.x = 0.14;
    holder.add(blade);
    ceilingFanPivot.add(holder);
  }
  balancedDetailGroup.add(ceilingFanPivot);

  // 4. Wall Corkboard (Pillar 2, x = 702)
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
      new three.MeshLambertMaterial({ color: "#D6A77A" }),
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
  const expFace = makeFaceBox(
    three,
    4.28,
    1.5,
    0.15,
    new three.MeshStandardMaterial({
      map: expMapTex,
      emissive: "#FFFFFF",
      emissiveMap: expMapTex,
      emissiveIntensity: 0.3,
      roughness: 0.4,
    }),
    woodTrimMat,
    4,
  );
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
