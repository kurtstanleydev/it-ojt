import type * as THREE from "three";
import type {
  StudioZoneSharedMaterials,
  StudioZonesHandles,
} from "@/lib/world/studio/studio-zones";
import type { ZoneLayoutHelpers } from "@/lib/world/studio/zone-pantry";
import {
  createServerMonitorTexture,
  createWovenRugTexture,
} from "@/lib/world/three-textures";
import { makeFaceBox } from "@/lib/world/three-utils";

export interface ServerRoomZoneResult {
  serverLeds: StudioZonesHandles["serverLeds"];
  reviewBeacon: THREE.Mesh;
  interactables: THREE.Object3D[];
}

export interface CredenzaLoungeZoneResult {
  serverLeds: StudioZonesHandles["serverLeds"];
  interactables: THREE.Object3D[];
}

/**
 * NE L-Shaped Glass-Partitioned Server & IT Ops Room (x: 1224..1414, y: 114..262)
 * with solid rear accent wall, dual racks, review beacon, and uptime screen.
 */
export function buildServerRoomZone(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedDetailGroup: THREE.Group,
  mats: StudioZoneSharedMaterials,
  ctx: ZoneLayoutHelpers,
  anisotropy: number,
): ServerRoomZoneResult {
  const { fY, northZ, to3dX, to3dZ, makeZoneProxy } = ctx;
  const serverLeds: StudioZonesHandles["serverLeds"] = [];
  const interactables: THREE.Object3D[] = [];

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

  return { serverLeds, reviewBeacon, interactables };
}

/**
 * Mid-East IT Print & Supply Credenza + SE Plush Break & Huddle Lounge
 * (exact 1:1 with sofa 1230..1378 x 454..492 & table 1254..1354 x 540..572).
 */
export function buildCredenzaAndLoungeZone(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedDetailGroup: THREE.Group,
  mats: StudioZoneSharedMaterials,
  ctx: ZoneLayoutHelpers,
  anisotropy: number,
): CredenzaLoungeZoneResult {
  const { fY, to3dX, to3dZ, makeZoneProxy, counterTopMat, darkTrimMat, mugGeo } = ctx;
  const serverLeds: StudioZonesHandles["serverLeds"] = [];
  const interactables: THREE.Object3D[] = [];

  // Mid-East IT Print & Supply Credenza (x: 1354..1412, y: 304..396)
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

  // SE Plush Break & Huddle Lounge (exact 1:1 with sofa 1230..1378 x 454..492 & table 1254..1354 x 540..572)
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

  return { serverLeds, interactables };
}
