import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { STUDIO_OX, STUDIO_OY } from "@/lib/world/layout";
import {
  createMiniSignTexture,
  type DistrictMaterials,
} from "@/lib/world/outdoors/district-shared";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import { createConcretePaverPadTexture } from "@/lib/world/three-textures";
import { makeFrontSignBox } from "@/lib/world/three-utils";
import { isLowQuality } from "@/lib/world/graphics-profile";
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

/**
 * Builds the perimeter campus, street infrastructure & south waterfront zones:
 * - NW Staff Parking Bay (paved stalls, parked silver sedan, municipal transformer)
 * - NE 24/7 Campus Security Guardhouse with auto-raising boom barrier
 * - South Seaside Waterfront Boardwalks with viewing benches, coastal telescopes & solar bollards
 * - Roadside Fire Hydrants & North Studio Rear Utility Yard (AC condensers + trimmed hedges)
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

  const campusRoot = new three.Group();
  parent.add(campusRoot);
  // 1. NW STAFF PARKING BAY (640..920, 440..720): Textured Concrete Apron, Parked Sedan & Utility Box
  const parkApronTex = createConcretePaverPadTexture(three, anisotropy);
  parkApronTex.repeat.set(2, 2);
  const parkApron = new three.Mesh(
    new three.BoxGeometry(7.0, 0.03, 7.0),
    new three.MeshStandardMaterial({ map: parkApronTex, roughness: 0.88, metalness: 0.04 }),
  );
  parkApron.position.set(to3dX(780), 0.015, to3dZ(580));
  parkApron.receiveShadow = true;
  parkApron.userData.isFloor = true;
  campusRoot.add(parkApron);
  for (const px of [692, 788, 884]) {
    const line = new three.Mesh(new three.BoxGeometry(0.08, 0.01, 3.15), whiteMat);
    line.position.set(to3dX(px), 0.032, to3dZ(580));
    campusRoot.add(line);
  }
  const wheelStop = new three.Mesh(new three.BoxGeometry(1.5, 0.1, 0.14), jeepGoldMat);
  wheelStop.position.set(to3dX(740), 0.05, to3dZ(528));
  campusRoot.add(wheelStop);

  // Parked Compact Silver Sedan (702..778, 533..627)
  const car = new three.Group();
  car.position.set(to3dX(740), 0, to3dZ(580));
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
  campusRoot.add(car);

  // Green Municipal Power Transformer Box (715..765, 452..480)
  const xform = new three.Mesh(
    new three.BoxGeometry(1.2, 0.94, 0.68),
    new three.MeshStandardMaterial({ color: "#15803D", roughness: 0.55, metalness: 0.2 }),
  );
  xform.position.set(to3dX(740), 0.47, to3dZ(466));
  xform.castShadow = true;
  campusRoot.add(xform);

  // 2. NE 24/7 CAMPUS SECURITY GUARDHOUSE (2726..2794, 626..694) with Auto-Raising Boom Barrier!
  const guardX = to3dX(2760);
  const guardZ = to3dZ(660);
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
  campusRoot.add(guard);

  // 3. SOUTH SEASIDE WATERFRONT BOARDWALKS (instanced posts & rails -> saves 24 draw calls!)
  const bwSpans: ReadonlyArray<[number, number]> = [
    [-320, 1400],
    [1800, 3520],
  ];
  const postCount = 12;
  const railBarInst = new three.InstancedMesh(new three.BoxGeometry(1, 0.06, 0.075), whiteMat, bwSpans.length * 2);
  const railPostInst = new three.InstancedMesh(
    new three.BoxGeometry(0.09, 0.78, 0.09),
    whiteMat,
    bwSpans.length * (postCount + 1),
  );
  let barIdx = 0;
  let postIdx = 0;
  for (const [bx1, bx2] of bwSpans) {
    const bw = (bx2 - bx1) * 0.025;
    const bcx = to3dX((bx1 + bx2) * 0.5);
    const deck = new three.Mesh(new three.BoxGeometry(bw, 0.045, 2.75), deckWoodMat);
    deck.position.set(bcx, 0.022, to3dZ(2850));
    deck.receiveShadow = true;
    deck.userData.isFloor = true;
    parent.add(deck);

    for (const ry of [0.74, 0.42]) {
      dummy.position.set(bcx, ry, to3dZ(2914));
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(bw, 1, 1);
      dummy.updateMatrix();
      railBarInst.setMatrixAt(barIdx++, dummy.matrix);
    }
    for (let i = 0; i <= postCount; i += 1) {
      dummy.position.set(to3dX(bx1 + ((bx2 - bx1) * i) / postCount), 0.39, to3dZ(2914));
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      railPostInst.setMatrixAt(postIdx++, dummy.matrix);
    }
  }
  railBarInst.instanceMatrix.needsUpdate = true;
  railPostInst.instanceMatrix.needsUpdate = true;
  railBarInst.frustumCulled = false;
  railPostInst.frustumCulled = false;
  parent.add(railBarInst, railPostInst);

  // 4 Seaside Viewing Benches facing South toward the bay
  for (const bx of [120, 960, 2240, 3080]) {
    const sb = new three.Group();
    sb.position.set(to3dX(bx), 0.04, to3dZ(2886));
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
    campusRoot.add(sb);
  }

  // 2 Brass Coastal Viewing Binoculars / Telescopes
  const brassMat = new three.MeshStandardMaterial({ color: "#EAB308", roughness: 0.26, metalness: 0.78 });
  for (const tx of [540, 2660]) {
    const tg = new three.Group();
    tg.position.set(to3dX(tx), 0.04, to3dZ(2888));
    const stand = new three.Mesh(new three.CylinderGeometry(0.055, 0.085, 1.15, 8), darkIronMat);
    stand.position.y = 0.575;
    tg.add(stand);
    const scope = new three.Mesh(new three.CylinderGeometry(0.075, 0.055, 0.42, 10), brassMat);
    scope.rotation.x = Math.PI / 2 + 0.14;
    scope.position.set(0, 1.2, 0.04);
    tg.add(scope);
    campusRoot.add(tg);
  }
  optimizeStaticSubtree(three, campusRoot, {
    liveRoots: new Set<THREE.Object3D>([barrierPivot]),
    liveMaterials: new Set<THREE.Material>([guardWinMat]),
    chunkSize: 32,
    disposeReplaced: false,
  });
  optimizeStaticSubtree(three, barrierPivot, { keepRootDynamic: true, disposeReplaced: false });

  // 12 Glowing Solar Bollard Path Lights along the Waterfront Boardwalk (InstancedMesh!)
  const bollardXs = [-240, 80, 400, 720, 1040, 1320, 1880, 2160, 2480, 2800, 3120, 3440];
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
    const z3 = to3dZ(2796);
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
  bollardBodyInst.computeBoundingSphere();
  bollardLampInst.computeBoundingSphere();
  // Keep collider-backed bollards visible on ALL 4 tiers (1:1 collider parity).
  parent.add(bollardBodyInst);
  balancedGroup.add(bollardLampInst);

  // Roadside Municipal Fire Hydrants (InstancedMesh!)
  const hydrantSpots: ReadonlyArray<[number, number]> = [
    [646, 1212],
    [2554, 1212],
    [646, 2348],
    [2554, 2348],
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
  hydrantInst.computeBoundingSphere();
  parent.add(hydrantInst);

  // 4. NORTH STUDIO REAR UTILITY YARD (2 Spinning Exterior AC Condensers behind OJT Studio)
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
    parent.add(acUnit);
  }
  for (const [hx, hz, w] of [
    [2710, 718, 0.85],
    [2810, 718, 0.85],
    [640, 740, 1.2],
    [920, 740, 1.2],
  ] as const) {
    const hedge = new three.Mesh(new three.BoxGeometry(w, 0.48, 0.48), hedgeMat);
    hedge.position.set(to3dX(hx), 0.24, to3dZ(hz));
    parent.add(hedge);
  }

  let barrierAngle = 0;

  function applySky(sky: SkyPalette) {
    guardWinMat.emissiveIntensity = sky.isNight ? 1.15 : sky.phase === "uwian" ? 0.6 : 0.15;
    bollardLampMat.emissiveIntensity = sky.isNight ? 1.9 : sky.phase === "uwian" ? 1.1 : 0.2;
  }

  function animate(
    _nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
  ) {
    // Guardhouse Boom Barrier automatically raises when player approaches!
    const distGuard = Math.hypot(playerX3d - (guardX + 1.4), playerZ3d - (guardZ + 0.6));
    const targetBarrier = distGuard < 3.4 ? 1.25 : 0;
    barrierAngle += (targetBarrier - barrierAngle) * Math.min(1, dt * 6);
    barrierPivot.rotation.z = barrierAngle;

    if (!reducedMotion && !isLowQuality(quality)) {
      for (const f of acFanBlades) f.rotation.z -= dt * 7.5;
    }
  }

  return {
    applySky,
    animate,
  };
}
