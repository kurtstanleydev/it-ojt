import type * as THREE from "three";
import { OFFICE_FLOOR_Y, OFFICE_LEFT, OFFICE_TOP, STUDIO_OX, STUDIO_OY } from "@/lib/world/layout";
import { to3dX as worldTo3dX, to3dZ as worldTo3dZ, type SteamPuffSlot } from "@/lib/world/three-room";
import {
  createServerMonitorTexture,
  createStudioCarpetTexture,
  createWovenRugTexture,
} from "@/lib/world/three-textures";
import { createHitProxyKit, makeFaceBox } from "@/lib/world/three-utils";

export interface StudioZonesHandles {
  serverLeds: Array<{ mesh: THREE.Mesh; phase: number; speed: number }>;
  reviewBeacon: THREE.Mesh;
  steamPool: SteamPuffSlot[];
  interactables: THREE.Object3D[];
  spawnSteam: (count: number) => void;
}

export interface StudioZoneSharedMaterials {
  woodTrimMat: THREE.MeshLambertMaterial;
  darkWoodMat: THREE.MeshLambertMaterial;
  brassMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  pendantBulbMat: THREE.MeshStandardMaterial;
}

/**
 * Builds the organized interior zones of the OJT Studio:
 * - Architectural floor zoning carpets (North Row, West/East Squad Pods, Entrance Runner, Standup Mat)
 * - NE L-shaped glass-partitioned Server & IT Ops Room with solid rear accent wall
 * - Built-in L-shaped SW Office Pantry & 2-Group Espresso Bar (flush with corner walls)
 * - Mid-East IT Print & Supply Credenza
 * - SE Plush Break & Huddle Lounge (exact 1:1 hitbox alignment)
 */
export function buildStudioZones(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedDetailGroup: THREE.Group,
  mats: StudioZoneSharedMaterials,
  anisotropy: number,
): StudioZonesHandles {
  const fY = OFFICE_FLOOR_Y;
  const northZ = worldTo3dZ(OFFICE_TOP);
  const westX = worldTo3dX(OFFICE_LEFT);
  const to3dX = (wx: number) => worldTo3dX(wx + STUDIO_OX);
  const to3dZ = (wy: number) => worldTo3dZ(wy + STUDIO_OY);
  const proxyKit = createHitProxyKit(three);
  const makeZoneProxy = (
    zoneId: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => proxyKit.create("interactKind", "zone", "interactId", zoneId, w, h, d, x, y, z);

  const interactables: THREE.Object3D[] = [];
  const serverLeds: StudioZonesHandles["serverLeds"] = [];

  // 1. Architectural Floor Zoning Carpets (strictly non-overlapping, zero Z-fighting!)
  const workCarpetTex = createStudioCarpetTexture(
    three,
    "#DCE3DF",
    "#8DA69B",
    "rgba(94, 139, 126, 0.08)",
    anisotropy,
  );
  const workCarpetEdgeMat = new three.MeshLambertMaterial({ color: "#8DA69B" });
  const workCarpetTopMat = new three.MeshLambertMaterial({ map: workCarpetTex });
  const workCarpetMats = [
    workCarpetEdgeMat,
    workCarpetEdgeMat,
    workCarpetTopMat,
    workCarpetEdgeMat,
    workCarpetEdgeMat,
    workCarpetEdgeMat,
  ];

  // North Engineering Row (#01-#03), West Squad Pod (#04-#05), East Squad Pod (#06-#07)
  for (const [cx, cz, w, d] of [
    [to3dX(876), to3dZ(237), 12.5, 2.65],
    [to3dX(696), to3dZ(379), 7.0, 2.65],
    [to3dX(1056), to3dZ(379), 7.0, 2.65],
  ] as const) {
    const carpet = new three.Mesh(new three.BoxGeometry(w, 0.02, d), workCarpetMats);
    carpet.position.set(cx, fY + 0.01, cz);
    carpet.receiveShadow = true;
    parent.add(carpet);
  }

  // Central Entrance Welcome Runner guiding straight from South Doorway into the Central Aisle
  const runnerTex = createStudioCarpetTexture(
    three,
    "#EFE4D4",
    "#C88561",
    "rgba(200, 133, 97, 0.12)",
    anisotropy,
  );
  const runnerEdgeMat = new three.MeshLambertMaterial({ color: "#C88561" });
  const runner = new three.Mesh(new three.BoxGeometry(1.72, 0.02, 2.52), [
    runnerEdgeMat,
    runnerEdgeMat,
    new three.MeshLambertMaterial({ map: runnerTex }),
    runnerEdgeMat,
    runnerEdgeMat,
    runnerEdgeMat,
  ]);
  runner.position.set(to3dX(876), fY + 0.01, to3dZ(503));
  runner.receiveShadow = true;
  parent.add(runner);

  // NW Standup Huddle Mat right in front of the Sprint Whiteboard
  const standupTex = createStudioCarpetTexture(
    three,
    "#E7EFEA",
    "#7EA695",
    "rgba(126, 166, 149, 0.1)",
    anisotropy,
  );
  const standupMat = new three.MeshLambertMaterial({ color: "#7EA695" });
  const standupRug = new three.Mesh(new three.BoxGeometry(2.96, 0.02, 3.05), [
    standupMat,
    standupMat,
    new three.MeshLambertMaterial({ map: standupTex }),
    standupMat,
    standupMat,
    standupMat,
  ]);
  standupRug.position.set(to3dX(474), fY + 0.01, to3dZ(238));
  standupRug.receiveShadow = true;
  parent.add(standupRug);

  // 2. NE L-Shaped Glass-Partitioned Server & IT Ops Room (x: 1224..1414, y: 114..262)
  const srvCenterX = to3dX(1319);
  const srvCenterZ = to3dZ(188);
  const srvPad = new three.Mesh(
    new three.BoxGeometry(4.75, 0.026, 3.7),
    new three.MeshLambertMaterial({ color: "#94A3B8" }),
  );
  srvPad.position.set(srvCenterX, fY + 0.013, srvCenterZ);
  srvPad.receiveShadow = true;
  parent.add(srvPad);

  // Solid dark-slate back accent wall inside Server Room so the Uptime Monitor mounts cleanly
  const srvBackWall = new three.Mesh(
    new three.BoxGeometry(4.72, 3.28, 0.08),
    new three.MeshLambertMaterial({ color: "#334155" }),
  );
  srvBackWall.position.set(srvCenterX, fY + 1.66, northZ + 0.05);
  parent.add(srvBackWall);

  const glassPartMat = new three.MeshBasicMaterial({
    color: "#7DD3FC",
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  const mullionMat = new three.MeshLambertMaterial({ color: "#334155" });

  // West glass partition wall (x = 1224)
  const partX = to3dX(1224);
  const westGlass = new three.Mesh(new three.BoxGeometry(0.06, 2.4, 3.62), glassPartMat);
  westGlass.position.set(partX, fY + 1.2, srvCenterZ);
  parent.add(westGlass);
  for (const mz of [-1.81, 0, 1.81]) {
    const post = new three.Mesh(new three.BoxGeometry(0.1, 2.48, 0.08), mullionMat);
    post.position.set(partX, fY + 1.24, srvCenterZ + mz);
    parent.add(post);
  }
  const westTopRail = new three.Mesh(new three.BoxGeometry(0.1, 0.08, 3.7), mullionMat);
  westTopRail.position.set(partX, fY + 2.44, srvCenterZ);
  parent.add(westTopRail);

  // South glass partition wall (y = 262) with central framed glass entry door & chrome pull handle
  const southPartZ = to3dZ(262);
  for (const [gx1, gx2] of [
    [1226, 1292],
    [1346, 1412],
  ] as const) {
    const gw = (gx2 - gx1) * 0.025;
    const panel = new three.Mesh(new three.BoxGeometry(gw, 2.4, 0.06), glassPartMat);
    panel.position.set(to3dX((gx1 + gx2) * 0.5), fY + 1.2, southPartZ);
    parent.add(panel);
  }
  const doorGlass = new three.Mesh(new three.BoxGeometry(1.3, 2.32, 0.05), glassPartMat);
  doorGlass.position.set(to3dX(1319), fY + 1.16, southPartZ);
  parent.add(doorGlass);
  for (const dx of [1292, 1346, 1413] as const) {
    const post = new three.Mesh(new three.BoxGeometry(0.08, 2.48, 0.1), mullionMat);
    post.position.set(to3dX(dx), fY + 1.24, southPartZ);
    parent.add(post);
  }
  const southTopRail = new three.Mesh(new three.BoxGeometry(4.78, 0.08, 0.1), mullionMat);
  southTopRail.position.set(srvCenterX, fY + 2.44, southPartZ);
  parent.add(southTopRail);
  const doorHandle = new three.Mesh(new three.CylinderGeometry(0.02, 0.02, 0.44, 7), mats.chromeMat);
  doorHandle.position.set(to3dX(1338), fY + 1.12, southPartZ + 0.07);
  parent.add(doorHandle);

  const rackMat = new three.MeshStandardMaterial({
    color: "#1E293B",
    roughness: 0.45,
    metalness: 0.35,
  });
  const unitMat = new three.MeshLambertMaterial({ color: "#0F172A" });
  const rackGeo = new three.BoxGeometry(1.32, 2.28, 1.32);
  const unitGeo = new three.BoxGeometry(1.1, 0.18, 0.06);
  const ledGeo = new three.BoxGeometry(0.11, 0.055, 0.04);
  const ledMats = [0x4ade80, 0x38bdf8, 0xfbbf24].map(
    (color) => new three.MeshBasicMaterial({ color }),
  );

  for (let r = 0; r < 2; r += 1) {
    const rx = to3dX(1276 + r * 82);
    const rz = to3dZ(180);
    const rack = new three.Mesh(rackGeo, rackMat);
    rack.position.set(rx, fY + 1.14, rz);
    rack.castShadow = true;
    rack.receiveShadow = true;
    parent.add(rack);

    for (let u = 0; u < 6; u += 1) {
      const unit = new three.Mesh(unitGeo, unitMat);
      unit.position.set(rx, fY + 0.42 + u * 0.29, rz + 0.66);
      parent.add(unit);
      const led = new three.Mesh(ledGeo, ledMats[u % 3]!);
      led.position.set(rx - 0.35 + (u % 2) * 0.24, fY + 0.42 + u * 0.29, rz + 0.705);
      parent.add(led);
      serverLeds.push({ mesh: led, phase: u * 1.1 + r * 2.3, speed: 2.3 + (u % 3) * 1.2 });
    }
  }
  const srvGlowBar = new three.Mesh(
    new three.BoxGeometry(3.35, 0.06, 0.08),
    new three.MeshBasicMaterial({ color: "#38BDF8" }),
  );
  srvGlowBar.position.set(to3dX(1317), fY + 2.35, to3dZ(180) + 0.68);
  balancedDetailGroup.add(srvGlowBar);

  // Admin Pending-Review Alert Beacon perched atop Server Rack 1
  const reviewBeacon = new three.Mesh(
    new three.SphereGeometry(0.16, 10, 8),
    new three.MeshBasicMaterial({ color: "#F59E0B" }),
  );
  reviewBeacon.position.set(to3dX(1276), fY + 2.44, to3dZ(180));
  reviewBeacon.visible = false;
  parent.add(reviewBeacon);

  // Wall-mounted Server Uptime Screen anchored on the solid slate back wall
  const srvMonTex = createServerMonitorTexture(three, anisotropy);
  const srvMon = makeFaceBox(
    three,
    1.62,
    0.9,
    0.08,
    new three.MeshBasicMaterial({ map: srvMonTex }),
    rackMat,
    4,
  );
  srvMon.position.set(to3dX(1317), fY + 2.74, northZ + 0.13);
  parent.add(srvMon);

  const srvProxy = makeZoneProxy("server-rack", 4.8, 2.6, 3.8, srvCenterX, fY + 1.3, srvCenterZ);
  parent.add(srvProxy);
  interactables.push(srvProxy);

  // 3. Built-In L-Shaped SW Office Pantry & Espresso Bar (flush with SW corner walls!)
  const pantryTile = new three.Mesh(
    new three.BoxGeometry(5.55, 0.022, 3.04),
    new three.MeshLambertMaterial({ color: "#F1E9DC" }),
  );
  pantryTile.position.set(to3dX(495), fY + 0.011, to3dZ(529));
  pantryTile.receiveShadow = true;
  parent.add(pantryTile);

  const cabinetMat = new three.MeshLambertMaterial({ color: "#6FA58F" });
  const counterTopMat = new three.MeshLambertMaterial({ color: "#C69060" });
  const darkTrimMat = new three.MeshLambertMaterial({ color: "#1E293B" });

  // West counter leg (x: 384..444, y: 476..588) — flush against West Wall
  const westCab = new three.Mesh(new three.BoxGeometry(1.42, 0.9, 2.74), cabinetMat);
  westCab.position.set(to3dX(414), fY + 0.45, to3dZ(532));
  westCab.castShadow = true;
  westCab.receiveShadow = true;
  parent.add(westCab);
  const westTop = new three.Mesh(new three.BoxGeometry(1.5, 0.1, 2.8), counterTopMat);
  westTop.position.set(to3dX(414), fY + 0.95, to3dZ(532));
  westTop.castShadow = true;
  parent.add(westTop);

  // South counter leg (x: 444..558, y: 530..588) — flush against South cutaway rail
  const southCab = new three.Mesh(new three.BoxGeometry(2.85, 0.9, 1.38), cabinetMat);
  southCab.position.set(to3dX(501), fY + 0.45, to3dZ(559));
  southCab.castShadow = true;
  southCab.receiveShadow = true;
  parent.add(southCab);
  const southTop = new three.Mesh(new three.BoxGeometry(2.92, 0.1, 1.46), counterTopMat);
  southTop.position.set(to3dX(501), fY + 0.95, to3dZ(559));
  southTop.castShadow = true;
  parent.add(southTop);

  // Under-counter mini-fridge door accent facing North into the pantry bay
  const fridgeDoor = new three.Mesh(
    new three.BoxGeometry(0.92, 0.72, 0.06),
    new three.MeshLambertMaterial({ color: "#F8FAFC" }),
  );
  fridgeDoor.position.set(to3dX(486), fY + 0.44, to3dZ(531));
  parent.add(fridgeDoor);
  const fridgeHandle = new three.Mesh(new three.BoxGeometry(0.04, 0.28, 0.06), mats.chromeMat);
  fridgeHandle.position.set(to3dX(471), fY + 0.5, to3dZ(529));
  parent.add(fridgeHandle);

  // 2-Group Commercial Espresso Machine mounted on West counter facing EAST (+x)
  const espX = to3dX(414);
  const espZ = to3dZ(514);
  const espGroup = new three.Group();
  espGroup.position.set(espX, fY + 1.0, espZ);
  espGroup.rotation.y = Math.PI / 2;

  const espresso = new three.Mesh(
    new three.BoxGeometry(1.04, 0.7, 0.66),
    new three.MeshLambertMaterial({ color: "#E26D5C" }),
  );
  espresso.position.y = 0.35;
  espresso.castShadow = true;
  espGroup.add(espresso);
  const espChromeFront = new three.Mesh(new three.BoxGeometry(0.94, 0.4, 0.06), mats.chromeMat);
  espChromeFront.position.set(0, 0.3, 0.33);
  espGroup.add(espChromeFront);
  const dripTray = new three.Mesh(new three.BoxGeometry(0.94, 0.06, 0.26), mats.chromeMat);
  dripTray.position.set(0, 0.03, 0.39);
  espGroup.add(dripTray);
  for (const gx of [-0.22, 0.22]) {
    const groupHead = new three.Mesh(new three.CylinderGeometry(0.078, 0.068, 0.1, 10), mats.chromeMat);
    groupHead.position.set(gx, 0.36, 0.4);
    espGroup.add(groupHead);
    const portafilter = new three.Mesh(new three.CylinderGeometry(0.02, 0.025, 0.22, 6), darkTrimMat);
    portafilter.rotation.x = Math.PI / 2;
    portafilter.position.set(gx, 0.32, 0.54);
    espGroup.add(portafilter);
  }
  const cupRail = new three.Mesh(new three.BoxGeometry(0.96, 0.06, 0.56), mats.chromeMat);
  cupRail.position.set(0, 0.73, 0);
  espGroup.add(cupRail);
  parent.add(espGroup);

  // Floating Oak Wall Mug Shelf above espresso machine on West Wall
  const mugShelf = new three.Mesh(new three.BoxGeometry(0.32, 0.06, 1.56), mats.woodTrimMat);
  mugShelf.position.set(westX + 0.18, fY + 2.18, espZ);
  balancedDetailGroup.add(mugShelf);
  const mugGeo = new three.CylinderGeometry(0.08, 0.07, 0.16, 10);
  for (const [mz, col] of [
    [-0.45, "#FDE047"],
    [0, "#7DD3FC"],
    [0.45, "#FB7185"],
  ] as const) {
    const wallMug = new three.Mesh(mugGeo, new three.MeshLambertMaterial({ color: col }));
    wallMug.position.set(westX + 0.2, fY + 2.29, espZ + mz);
    balancedDetailGroup.add(wallMug);
  }

  // Pastel mugs & coffee bean canister on South counter top
  for (const [mx, col] of [
    [to3dX(466), "#FDE047"],
    [to3dX(482), "#7DD3FC"],
    [to3dX(498), "#FB7185"],
  ] as const) {
    const mug = new three.Mesh(mugGeo, new three.MeshLambertMaterial({ color: col }));
    mug.position.set(mx, fY + 1.08, to3dZ(556));
    parent.add(mug);
  }
  const beanJar = new three.Mesh(
    new three.CylinderGeometry(0.11, 0.11, 0.24, 10),
    new three.MeshLambertMaterial({ color: "#6F4E37" }),
  );
  beanJar.position.set(to3dX(526), fY + 1.12, to3dZ(556));
  balancedDetailGroup.add(beanJar);

  // Hot/Cold Water Dispenser at right end of Pantry (x: 562..598, y: 559) facing North
  const coolerX = to3dX(580);
  const coolerZ = to3dZ(559);
  const coolerBase = new three.Mesh(
    new three.BoxGeometry(0.7, 0.96, 0.7),
    new three.MeshLambertMaterial({ color: "#FFFDF9" }),
  );
  coolerBase.position.set(coolerX, fY + 0.48, coolerZ);
  coolerBase.castShadow = true;
  parent.add(coolerBase);
  for (const [tx, col] of [
    [-0.11, "#EF4444"],
    [0.11, "#38BDF8"],
  ] as const) {
    const tap = new three.Mesh(
      new three.BoxGeometry(0.06, 0.08, 0.08),
      new three.MeshLambertMaterial({ color: col }),
    );
    tap.position.set(coolerX + tx, fY + 0.72, coolerZ - 0.36);
    parent.add(tap);
  }
  const waterJug = new three.Mesh(
    new three.CylinderGeometry(0.26, 0.26, 0.56, 14),
    new three.MeshLambertMaterial({ color: "#7DD3FC", transparent: true, opacity: 0.74 }),
  );
  waterJug.position.set(coolerX, fY + 1.24, coolerZ);
  parent.add(waterJug);

  const coffeeProxy = makeZoneProxy(
    "coffee-bar",
    5.4,
    2.0,
    2.9,
    to3dX(495),
    fY + 1.0,
    to3dZ(532),
  );
  parent.add(coffeeProxy);
  interactables.push(coffeeProxy);

  const steamGeo = new three.SphereGeometry(0.11, 6, 5);
  const steamPool: SteamPuffSlot[] = Array.from({ length: 10 }, () => {
    const mesh = new three.Mesh(
      steamGeo,
      new three.MeshBasicMaterial({
        color: "#FFFFFF",
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    mesh.visible = false;
    parent.add(mesh);
    return { mesh, active: false, age: 0, maxAge: 1.4, vx: 0, vz: 0 };
  });

  function spawnSteam(count: number) {
    let spawned = 0;
    for (const slot of steamPool) {
      if (slot.active) continue;
      slot.active = true;
      slot.age = 0;
      slot.maxAge = 1.25 + Math.random() * 0.55;
      slot.vx = (Math.random() - 0.5) * 0.22;
      slot.vz = (Math.random() - 0.5) * 0.22;
      slot.mesh.position.set(
        espX + 0.14 + (Math.random() - 0.5) * 0.2,
        fY + 1.8,
        espZ + (Math.random() - 0.5) * 0.26,
      );
      slot.mesh.scale.setScalar(1);
      slot.mesh.visible = true;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  // 4. Mid-East IT Print & Supply Credenza (x: 1354..1412, y: 304..396)
  const credX = to3dX(1383);
  const credZ = to3dZ(350);
  const credBody = new three.Mesh(new three.BoxGeometry(1.32, 0.78, 2.22), mats.woodTrimMat);
  credBody.position.set(credX, fY + 0.39, credZ);
  credBody.castShadow = true;
  credBody.receiveShadow = true;
  parent.add(credBody);
  const credTop = new three.Mesh(new three.BoxGeometry(1.4, 0.07, 2.28), counterTopMat);
  credTop.position.set(credX, fY + 0.81, credZ);
  credTop.castShadow = true;
  parent.add(credTop);
  for (const dz of [-0.55, 0.55]) {
    const door = new three.Mesh(new three.BoxGeometry(0.04, 0.62, 0.96), mats.darkWoodMat);
    door.position.set(credX - 0.67, fY + 0.4, credZ + dz);
    parent.add(door);
  }
  // Office Laser Printer facing West (-x)
  const printerBody = new three.Mesh(
    new three.BoxGeometry(0.68, 0.42, 0.78),
    new three.MeshLambertMaterial({ color: "#F1F5F9" }),
  );
  printerBody.position.set(credX + 0.04, fY + 1.05, credZ - 0.46);
  printerBody.castShadow = true;
  parent.add(printerBody);
  const printerLid = new three.Mesh(new three.BoxGeometry(0.64, 0.06, 0.74), darkTrimMat);
  printerLid.position.set(credX + 0.04, fY + 1.28, credZ - 0.46);
  parent.add(printerLid);
  const paperTray = new three.Mesh(
    new three.BoxGeometry(0.24, 0.03, 0.42),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
  );
  paperTray.position.set(credX - 0.38, fY + 0.96, credZ - 0.46);
  parent.add(paperTray);
  const printerLed = new three.Mesh(
    new three.BoxGeometry(0.04, 0.04, 0.08),
    new three.MeshBasicMaterial({ color: "#4ADE80" }),
  );
  printerLed.position.set(credX - 0.31, fY + 1.18, credZ - 0.22);
  parent.add(printerLed);
  serverLeds.push({ mesh: printerLed, phase: 1.9, speed: 1.8 });

  // Stacked DTR Binders & Cable Supply Crate
  for (const [idx, col] of ["#3B82F6", "#10B981", "#F59E0B"].entries()) {
    const binder = new three.Mesh(
      new three.BoxGeometry(0.42, 0.07, 0.56),
      new three.MeshLambertMaterial({ color: col }),
    );
    binder.position.set(credX + 0.06, fY + 0.88 + idx * 0.075, credZ + 0.58);
    binder.rotation.y = (idx - 1) * 0.08;
    balancedDetailGroup.add(binder);
  }

  // 5. SE Plush Break & Huddle Lounge (exact 1:1 with sofa 1230..1378 x 454..492 & table 1254..1354 x 540..572)
  const sofaX = to3dX(1304);
  const sofaZ = to3dZ(473);
  const rugTex = createWovenRugTexture(three, anisotropy);
  const rugEdgeMat = new three.MeshLambertMaterial({ color: "#D97757" });
  const rug = new three.Mesh(
    new three.CylinderGeometry(1.92, 1.92, 0.022, 28),
    [rugEdgeMat, new three.MeshLambertMaterial({ map: rugTex }), rugEdgeMat],
  );
  rug.position.set(sofaX, fY + 0.011, to3dZ(514));
  rug.receiveShadow = true;
  parent.add(rug);

  const sofaMat = new three.MeshLambertMaterial({ color: "#5E8B7E" });
  const sofaCushionMat = new three.MeshLambertMaterial({ color: "#6FA193" });
  const pillowMat = new three.MeshLambertMaterial({ color: "#F6BD60" });
  const blanketMat = new three.MeshLambertMaterial({ color: "#E07A5F" });

  const sofaFrame = new three.Mesh(new three.BoxGeometry(3.68, 0.22, 0.96), sofaMat);
  sofaFrame.position.set(sofaX, fY + 0.2, sofaZ);
  sofaFrame.castShadow = true;
  parent.add(sofaFrame);
  for (const [lx, lz] of [
    [-1.64, -0.38],
    [1.64, -0.38],
    [-1.64, 0.38],
    [1.64, 0.38],
  ] as const) {
    const leg = new three.Mesh(new three.CylinderGeometry(0.045, 0.032, 0.14, 7), mats.darkWoodMat);
    leg.position.set(sofaX + lx, fY + 0.07, sofaZ + lz);
    parent.add(leg);
  }
  const seatCushGeo = new three.BoxGeometry(1.1, 0.22, 0.84);
  for (const cx of [-1.14, 0, 1.14]) {
    const sc = new three.Mesh(seatCushGeo, sofaCushionMat);
    sc.position.set(sofaX + cx, fY + 0.41, sofaZ + 0.04);
    sc.castShadow = true;
    parent.add(sc);
  }
  const sofaBack = new three.Mesh(new three.BoxGeometry(3.68, 0.7, 0.24), sofaMat);
  sofaBack.position.set(sofaX, fY + 0.72, to3dZ(459));
  sofaBack.castShadow = true;
  parent.add(sofaBack);
  const armGeo = new three.BoxGeometry(0.28, 0.56, 0.96);
  for (const ax of [-1.74, 1.74]) {
    const arm = new three.Mesh(armGeo, sofaMat);
    arm.position.set(sofaX + ax, fY + 0.39, sofaZ);
    arm.castShadow = true;
    parent.add(arm);
  }
  const blanket = new three.Mesh(new three.BoxGeometry(0.34, 0.4, 0.52), blanketMat);
  blanket.position.set(sofaX + 1.74, fY + 0.49, sofaZ + 0.1);
  parent.add(blanket);

  const pillowGeo = new three.BoxGeometry(0.44, 0.38, 0.2);
  for (const ox of [-1.18, 1.18]) {
    const cushion = new three.Mesh(pillowGeo, pillowMat);
    cushion.position.set(sofaX + ox, fY + 0.66, to3dZ(469));
    cushion.rotation.z = ox < 0 ? 0.16 : -0.16;
    parent.add(cushion);
  }

  // Tall Brass Standing Floor Lamp beside sofa (1394, 468)
  const lampX = to3dX(1394);
  const lampZ = to3dZ(468);
  const flBase = new three.Mesh(new three.CylinderGeometry(0.22, 0.24, 0.06, 12), mats.brassMat);
  flBase.position.set(lampX, fY + 0.03, lampZ);
  balancedDetailGroup.add(flBase);
  const flPole = new three.Mesh(new three.CylinderGeometry(0.03, 0.035, 1.9, 8), mats.brassMat);
  flPole.position.set(lampX, fY + 0.98, lampZ);
  balancedDetailGroup.add(flPole);
  const flShade = new three.Mesh(new three.CylinderGeometry(0.22, 0.32, 0.34, 14), mats.pendantBulbMat);
  flShade.position.set(lampX, fY + 1.98, lampZ);
  balancedDetailGroup.add(flShade);

  // Slatted Wooden Lounge Coffee Table (1254..1354, y: 540..572)
  const tableZ = to3dZ(556);
  const tableTop = new three.Mesh(new three.BoxGeometry(2.5, 0.08, 0.8), counterTopMat);
  tableTop.position.set(sofaX, fY + 0.36, tableZ);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  parent.add(tableTop);
  const tableShelf = new three.Mesh(new three.BoxGeometry(2.16, 0.05, 0.62), mats.darkWoodMat);
  tableShelf.position.set(sofaX, fY + 0.16, tableZ);
  parent.add(tableShelf);
  for (const [tx, tz] of [
    [-1.1, -0.32],
    [1.1, -0.32],
    [-1.1, 0.32],
    [1.1, 0.32],
  ] as const) {
    const leg = new three.Mesh(new three.BoxGeometry(0.08, 0.34, 0.08), mats.darkWoodMat);
    leg.position.set(sofaX + tx, fY + 0.17, tableZ + tz);
    parent.add(leg);
  }
  const notebook = new three.Mesh(
    new three.BoxGeometry(0.44, 0.04, 0.32),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
  );
  notebook.position.set(sofaX - 0.42, fY + 0.42, tableZ);
  notebook.rotation.y = 0.22;
  parent.add(notebook);
  const loungeMug = new three.Mesh(mugGeo, new three.MeshLambertMaterial({ color: "#F59E0B" }));
  loungeMug.position.set(sofaX + 0.48, fY + 0.48, tableZ - 0.06);
  parent.add(loungeMug);

  const loungeProxy = makeZoneProxy("lounge", 4.1, 1.5, 3.2, sofaX, fY + 0.75, to3dZ(514));
  parent.add(loungeProxy);
  interactables.push(loungeProxy);

  return {
    serverLeds,
    reviewBeacon,
    steamPool,
    interactables,
    spawnSteam,
  };
}
