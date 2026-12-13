import type * as THREE from "three";
import type { SteamPuffSlot, ZoneProxyBuilder } from "@/lib/world/studio/room-types";
import type { StudioZoneSharedMaterials } from "@/lib/world/studio/studio-zones";

export interface ZoneLayoutHelpers {
  fY: number;
  northZ: number;
  westX: number;
  to3dX: (wx: number) => number;
  to3dZ: (wy: number) => number;
  makeZoneProxy: ZoneProxyBuilder;
  counterTopMat: THREE.MeshLambertMaterial;
  darkTrimMat: THREE.MeshLambertMaterial;
  mugGeo: THREE.CylinderGeometry;
}

export interface PantryZoneResult {
  interactables: THREE.Object3D[];
  steamPool: SteamPuffSlot[];
  spawnSteam: (count: number) => void;
}

/**
 * Built-In L-Shaped SW Office Pantry & 2-Group Espresso Bar (flush with SW corner walls),
 * floating mug shelf, hot/cold water dispenser, and pooled espresso steam puffs.
 */
export function buildPantryZone(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedDetailGroup: THREE.Group,
  mats: StudioZoneSharedMaterials,
  ctx: ZoneLayoutHelpers,
): PantryZoneResult {
  const { fY, westX, to3dX, to3dZ, makeZoneProxy, counterTopMat, darkTrimMat, mugGeo } = ctx;
  const interactables: THREE.Object3D[] = [];

  const pantryTile = new three.Mesh(
    new three.BoxGeometry(5.55, 0.022, 3.04),
    new three.MeshLambertMaterial({ color: "#F1E9DC" }),
  );
  pantryTile.position.set(to3dX(495), fY + 0.011, to3dZ(529));
  pantryTile.receiveShadow = true;
  parent.add(pantryTile);

  const cabinetMat = new three.MeshLambertMaterial({ color: "#6FA58F" });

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

  return { interactables, steamPool, spawnSteam };
}
