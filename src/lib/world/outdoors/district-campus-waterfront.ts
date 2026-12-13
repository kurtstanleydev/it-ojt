import type * as THREE from "three";
import { STUDIO_OX, STUDIO_OY } from "@/lib/world/layout";
import {
  createMiniSignTexture,
  type DistrictMaterials,
} from "@/lib/world/outdoors/district-shared";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { makeFrontSignBox } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface CampusWaterfrontHandles {
  applySky: (sky: SkyPalette) => void;
  animate: (
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
  ) => void;
}

function setTrafficSignalPhase(
  r: THREE.MeshStandardMaterial,
  a: THREE.MeshStandardMaterial,
  g: THREE.MeshStandardMaterial,
  t: number,
): void {
  g.emissiveIntensity = t < 7.5 ? 2.2 : 0.08;
  a.emissiveIntensity = t >= 7.5 && t < 9.5 ? 2.2 : 0.08;
  r.emissiveIntensity = t >= 9.5 ? 2.2 : 0.08;
}

/**
 * Builds the perimeter campus, street infrastructure & south waterfront zones:
 * - Cycling 3-color intersection traffic signals & instanced fire hydrants
 * - NW Staff Parking Bay (paved stalls, parked silver sedan, municipal transformer)
 * - NE 24/7 Campus Security Guardhouse with auto-raising boom barrier
 * - South Seaside Waterfront Boardwalks with viewing benches, coastal telescopes & solar bollards
 * - North Studio Rear Utility Yard (2 spinning AC condenser units + trimmed hedges)
 */
export function buildCampusAndWaterfrontDistrict(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  highGroup: THREE.Group,
  dummy: THREE.Object3D,
  mats: DistrictMaterials,
  anisotropy: number,
): CampusWaterfrontHandles {
  const {
    darkIronMat,
    woodMat,
    deckWoodMat,
    whiteMat,
    concreteMat,
    tireMat,
    glassMat,
    hedgeMat,
    jeepRedMat,
    jeepGoldMat,
  } = mats;

  // 1. Working Cycling 3-Color Traffic Signals at Main Boulevard Intersections (534, 750) & (1266, 750)
  const makeLensMat = (color: string) =>
    new three.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.12,
      roughness: 0.25,
    });
  const sigRedA = makeLensMat("#EF4444");
  const sigAmberA = makeLensMat("#F59E0B");
  const sigGreenA = makeLensMat("#22C55E");
  const sigRedB = makeLensMat("#EF4444");
  const sigAmberB = makeLensMat("#F59E0B");
  const sigGreenB = makeLensMat("#22C55E");

  const signalSpecs: ReadonlyArray<
    [
      number,
      number,
      number,
      THREE.MeshStandardMaterial,
      THREE.MeshStandardMaterial,
      THREE.MeshStandardMaterial,
    ]
  > = [
    [662, 854, -1, sigRedA, sigAmberA, sigGreenA],
    [1938, 854, 1, sigRedB, sigAmberB, sigGreenB],
  ];
  for (const [sx, sz, armDir, rMat, aMat, gMat] of signalSpecs) {
    const sg = new three.Group();
    sg.position.set(to3dX(sx), 0, to3dZ(sz));
    const pole = new three.Mesh(new three.CylinderGeometry(0.075, 0.095, 3.35, 8), darkIronMat);
    pole.position.y = 1.675;
    pole.castShadow = true;
    sg.add(pole);
    const arm = new three.Mesh(new three.BoxGeometry(1.15, 0.09, 0.09), darkIronMat);
    arm.position.set(armDir * 0.56, 3.22, 0);
    sg.add(arm);
    const box = new three.Mesh(new three.BoxGeometry(0.32, 0.78, 0.24), darkIronMat);
    box.position.set(armDir * 0.96, 2.9, 0);
    sg.add(box);
    const lensGeo = new three.SphereGeometry(0.078, 8, 7);
    const lenses: ReadonlyArray<[number, THREE.MeshStandardMaterial]> = [
      [3.12, rMat],
      [2.9, aMat],
      [2.68, gMat],
    ];
    for (const [ly, mat] of lenses) {
      for (const fz of [-0.12, 0.12]) {
        const lens = new three.Mesh(lensGeo, mat);
        lens.position.set(armDir * 0.96, ly, fz);
        sg.add(lens);
      }
    }
    parent.add(sg);
  }

  // 4. NW STAFF PARKING BAY (500..690, 460..640): Concrete Apron, Parked Silver Sedan & Utility Box
  const parkApron = new three.Mesh(new three.BoxGeometry(4.75, 0.028, 4.65), concreteMat);
  parkApron.position.set(to3dX(595), 0.014, to3dZ(564));
  parkApron.receiveShadow = true;
  parkApron.userData.isFloor = true;
  parent.add(parkApron);
  for (const px of [548, 632, 682]) {
    const line = new three.Mesh(new three.BoxGeometry(0.08, 0.01, 2.9), whiteMat);
    line.position.set(to3dX(px), 0.032, to3dZ(564));
    parent.add(line);
  }
  const wheelStop = new three.Mesh(new three.BoxGeometry(1.5, 0.1, 0.14), jeepGoldMat);
  wheelStop.position.set(to3dX(590), 0.05, to3dZ(514));
  parent.add(wheelStop);

  // Parked Compact Silver Sedan (552..628, 514..608)
  const car = new three.Group();
  car.position.set(to3dX(590), 0, to3dZ(561));
  const carPaintMat = new three.MeshStandardMaterial({ color: "#CBD5E1", roughness: 0.25, metalness: 0.55 });
  const carLower = new three.Mesh(new three.BoxGeometry(1.52, 0.56, 2.3), carPaintMat);
  carLower.position.y = 0.46;
  carLower.castShadow = true;
  car.add(carLower);
  const carCabin = new three.Mesh(new three.BoxGeometry(1.36, 0.48, 1.24), carPaintMat);
  carCabin.position.set(0, 0.94, -0.06);
  carCabin.castShadow = true;
  car.add(carCabin);
  const carGlass = new three.Mesh(new three.BoxGeometry(1.39, 0.36, 1.12), glassMat);
  carGlass.position.set(0, 0.94, -0.06);
  car.add(carGlass);
  const carWheelGeo = new three.CylinderGeometry(0.24, 0.24, 0.16, 12);
  for (const [wx, wz] of [
    [-0.74, -0.68],
    [0.74, -0.68],
    [-0.74, 0.68],
    [0.74, 0.68],
  ] as const) {
    const cw = new three.Mesh(carWheelGeo, tireMat);
    cw.rotation.z = Math.PI / 2;
    cw.position.set(wx, 0.24, wz);
    car.add(cw);
  }
  parent.add(car);

  // Green Municipal Power Transformer Box (565..615, 456..484)
  const xform = new three.Mesh(
    new three.BoxGeometry(1.2, 0.94, 0.68),
    new three.MeshStandardMaterial({ color: "#15803D", roughness: 0.55, metalness: 0.2 }),
  );
  xform.position.set(to3dX(590), 0.47, to3dZ(470));
  xform.castShadow = true;
  parent.add(xform);

  // 5. NE 24/7 CAMPUS SECURITY GUARDHOUSE (2182..2250, 534..602) with Auto-Raising Boom Barrier!
  const guardX = to3dX(2216);
  const guardZ = to3dZ(568);
  const guard = new three.Group();
  guard.position.set(guardX, 0, guardZ);
  const gPad = new three.Mesh(new three.BoxGeometry(2.15, 0.04, 2.25), concreteMat);
  gPad.position.y = 0.02;
  guard.add(gPad);
  const gBase = new three.Mesh(
    new three.BoxGeometry(1.64, 0.95, 1.64),
    new three.MeshLambertMaterial({ color: "#1E3A8A" }),
  );
  gBase.position.y = 0.5;
  gBase.castShadow = true;
  guard.add(gBase);
  const guardWinMat = new three.MeshStandardMaterial({
    color: "#E0F2FE",
    emissive: "#FEF08A",
    emissiveIntensity: 0.25,
    roughness: 0.18,
  });
  const gWin = new three.Mesh(new three.BoxGeometry(1.56, 0.88, 1.56), guardWinMat);
  gWin.position.y = 1.4;
  guard.add(gWin);
  const gRoof = new three.Mesh(
    new three.BoxGeometry(2.04, 0.16, 2.04),
    new three.MeshStandardMaterial({ color: "#334155", roughness: 0.5 }),
  );
  gRoof.position.y = 1.92;
  gRoof.castShadow = true;
  guard.add(gRoof);
  const gSignTex = createMiniSignTexture(
    three,
    "SECURITY",
    "24/7 CAMPUS POST",
    "#0F172A",
    "#38BDF8",
    anisotropy,
  );
  const gSign = makeFrontSignBox(three, 1.56, 0.36, 0.06, gSignTex, darkIronMat, 0.35);
  gSign.position.set(0, 2.16, 0.84);
  guard.add(gSign);

  // Animated Red-and-White Boom Barrier Arm extending east toward Seven Evelyn avenue
  const barrierPivot = new three.Group();
  barrierPivot.position.set(0.92, 0.92, 0.62);
  const bArm = new three.Mesh(new three.BoxGeometry(1.45, 0.08, 0.07), whiteMat);
  bArm.position.x = 0.72;
  barrierPivot.add(bArm);
  for (const bx of [0.25, 0.72, 1.18]) {
    const bStripe = new three.Mesh(new three.BoxGeometry(0.2, 0.086, 0.078), jeepRedMat);
    bStripe.position.x = bx;
    barrierPivot.add(bStripe);
  }
  guard.add(barrierPivot);
  parent.add(guard);

  // 6. SOUTH SEASIDE WATERFRONT BOARDWALKS, BENCHES, TELESCOPES & SOLAR BOLLARDS (y: 1612..1716)
  for (const [bx1, bx2] of [
    [200, 1060],
    [1540, 2400],
  ] as const) {
    const bw = (bx2 - bx1) * 0.025;
    const bcx = to3dX((bx1 + bx2) * 0.5);
    const deck = new three.Mesh(new three.BoxGeometry(bw, 0.045, 2.2), deckWoodMat);
    deck.position.set(bcx, 0.022, to3dZ(1656));
    deck.receiveShadow = true;
    deck.userData.isFloor = true;
    parent.add(deck);

    // Continuous white nautical balustrade railing along southern cliff edge (y = 1712)
    const railTop = new three.Mesh(new three.BoxGeometry(bw, 0.07, 0.08), whiteMat);
    railTop.position.set(bcx, 0.74, to3dZ(1712));
    parent.add(railTop);
    const railMid = new three.Mesh(new three.BoxGeometry(bw, 0.05, 0.06), whiteMat);
    railMid.position.set(bcx, 0.42, to3dZ(1712));
    parent.add(railMid);
    const postCount = 8;
    for (let i = 0; i <= postCount; i += 1) {
      const px = to3dX(bx1 + ((bx2 - bx1) * i) / postCount);
      const rPost = new three.Mesh(new three.BoxGeometry(0.09, 0.78, 0.09), whiteMat);
      rPost.position.set(px, 0.39, to3dZ(1712));
      parent.add(rPost);
    }
  }

  // 4 Seaside Viewing Benches facing South toward the bay
  for (const bx of [420, 840, 1760, 2180]) {
    const sb = new three.Group();
    sb.position.set(to3dX(bx), 0.04, to3dZ(1692));
    const seat = new three.Mesh(new three.BoxGeometry(1.66, 0.08, 0.46), woodMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    sb.add(seat);
    const back = new three.Mesh(new three.BoxGeometry(1.66, 0.24, 0.07), woodMat);
    back.position.set(0, 0.68, -0.2);
    sb.add(back);
    for (const lx of [-0.72, 0.72]) {
      const leg = new three.Mesh(new three.BoxGeometry(0.08, 0.42, 0.44), darkIronMat);
      leg.position.set(lx, 0.21, 0);
      sb.add(leg);
    }
    parent.add(sb);
  }

  // 2 Brass Coastal Viewing Binoculars / Telescopes (630, 1694) & (1970, 1694)
  const brassMat = new three.MeshStandardMaterial({ color: "#EAB308", roughness: 0.26, metalness: 0.78 });
  for (const tx of [630, 1970]) {
    const tg = new three.Group();
    tg.position.set(to3dX(tx), 0.04, to3dZ(1694));
    const stand = new three.Mesh(new three.CylinderGeometry(0.055, 0.085, 1.15, 8), darkIronMat);
    stand.position.y = 0.575;
    tg.add(stand);
    const scope = new three.Mesh(new three.CylinderGeometry(0.075, 0.055, 0.42, 10), brassMat);
    scope.rotation.x = Math.PI / 2 + 0.14;
    scope.position.set(0, 1.2, 0.04);
    tg.add(scope);
    parent.add(tg);
  }

  // 12 Glowing Solar Bollard Path Lights along the Waterfront Boardwalk (InstancedMesh!)
  const bollardXs = [240, 400, 560, 720, 880, 1030, 1570, 1720, 1880, 2040, 2200, 2360];
  const bollardBodyInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.06, 0.07, 0.52, 8),
    darkIronMat,
    bollardXs.length,
  );
  const bollardLampMat = new three.MeshStandardMaterial({
    color: "#FEF08A",
    emissive: "#FBBF24",
    emissiveIntensity: 0.3,
    roughness: 0.25,
  });
  const bollardLampInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.055, 0.055, 0.12, 8),
    bollardLampMat,
    bollardXs.length,
  );
  bollardXs.forEach((bx, idx) => {
    const x3 = to3dX(bx);
    const z3 = to3dZ(1614);
    dummy.position.set(x3, 0.28, z3);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bollardBodyInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(x3, 0.56, z3);
    dummy.updateMatrix();
    bollardLampInst.setMatrixAt(idx, dummy.matrix);
  });
  bollardBodyInst.instanceMatrix.needsUpdate = true;
  bollardLampInst.instanceMatrix.needsUpdate = true;
  balancedGroup.add(bollardBodyInst, bollardLampInst);

  // Roadside Municipal Street Details: Red Fire Hydrants (InstancedMesh!)
  const hydrantSpots: ReadonlyArray<[number, number]> = [
    [548, 852],
    [2052, 852],
    [548, 1366],
    [2052, 1366],
  ];
  const hydrantInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.09, 0.11, 0.48, 8),
    jeepRedMat,
    hydrantSpots.length,
  );
  hydrantSpots.forEach(([hx, hz], idx) => {
    dummy.position.set(to3dX(hx), 0.24, to3dZ(hz));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    hydrantInst.setMatrixAt(idx, dummy.matrix);
  });
  hydrantInst.instanceMatrix.needsUpdate = true;
  highGroup.add(hydrantInst);

  // 7. NORTH STUDIO REAR UTILITY YARD (2 Spinning Exterior AC Condensers behind OJT Studio)
  const acFanBlades: THREE.Object3D[] = [];
  for (const ax of [852 + STUDIO_OX, 904 + STUDIO_OX]) {
    const acUnit = new three.Group();
    acUnit.position.set(to3dX(ax), 0, to3dZ(90 + STUDIO_OY));
    const box = new three.Mesh(new three.BoxGeometry(0.86, 0.62, 0.42), whiteMat);
    box.position.y = 0.34;
    box.castShadow = true;
    acUnit.add(box);
    const fanPivot = new three.Group();
    fanPivot.position.set(-0.12, 0.34, -0.22);
    for (let b = 0; b < 3; b += 1) {
      const blade = new three.Mesh(new three.BoxGeometry(0.32, 0.07, 0.02), darkIronMat);
      blade.rotation.z = (Math.PI * 2 * b) / 3;
      fanPivot.add(blade);
    }
    acUnit.add(fanPivot);
    acFanBlades.push(fanPivot);
    balancedGroup.add(acUnit);
  }
  // Trimmed hedges flanking the Guardhouse & Campus Lawns
  for (const [hx, hz, w] of [
    [2172, 616, 0.85],
    [2258, 616, 0.85],
    [480, 650, 1.2],
    [720, 650, 1.2],
  ] as const) {
    const hedge = new three.Mesh(new three.BoxGeometry(w, 0.48, 0.48), hedgeMat);
    hedge.position.set(to3dX(hx), 0.24, to3dZ(hz));
    balancedGroup.add(hedge);
  }

  let barrierAngle = 0;

  function applySky(sky: SkyPalette) {
    guardWinMat.emissiveIntensity = sky.isNight ? 1.15 : sky.phase === "uwian" ? 0.6 : 0.15;
    bollardLampMat.emissiveIntensity = sky.isNight ? 1.9 : sky.phase === "uwian" ? 1.1 : 0.2;
  }

  function animate(
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
  ) {
    // 1. Live 18-second Traffic Light Cycle (Phase A: 0-8s Green, 8-10s Amber, 10-18s Red; Phase B offset!)
    const cycle = nowSec % 18;
    setTrafficSignalPhase(sigRedA, sigAmberA, sigGreenA, cycle);
    setTrafficSignalPhase(sigRedB, sigAmberB, sigGreenB, (cycle + 9) % 18);

    // 2. Guardhouse Boom Barrier automatically raises when player approaches!
    const distGuard = Math.hypot(playerX3d - (guardX + 1.4), playerZ3d - (guardZ + 0.6));
    const targetBarrier = distGuard < 3.4 ? 1.25 : 0;
    barrierAngle += (targetBarrier - barrierAngle) * Math.min(1, dt * 6);
    barrierPivot.rotation.z = barrierAngle;

    // 3. Exterior Studio AC Condenser Exhaust Fans
    if (!reducedMotion && quality !== "eco") {
      for (const f of acFanBlades) f.rotation.z -= dt * 7.5;
    }
  }

  return {
    applySky,
    animate,
  };
}
