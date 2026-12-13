import type * as THREE from "three";
import type { GymBuildContext } from "@/lib/world/interiors/moby-gym/gym-shell";

export interface GymCardioHandles {
  bagPivot: THREE.Group;
  tmBeltStripes: THREE.Mesh[];
  airWheel: THREE.Group;
  rowAccent: THREE.Mesh;
  rowSeat: THREE.Mesh;
  rowHandle: THREE.Mesh;
  rowChain: THREE.Mesh;
}

/**
 * NE Lockers, Slatted Oak Bench, Water Refill & Snake Plant, plus
 * East Wall Heavy Boxing Bag, 3 Commercial Treadmills, Assault Air Bike & Concept2 Rower.
 */
export function buildGymLockersAndCardio(
  ctx: GymBuildContext,
): GymCardioHandles {
  const {
    three,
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
    oakMat,
    redPlateMat,
    leafMat,
    screenGlowMat,
    chromeMat,
  } = mats;

  // 8. NORTH-EAST: 8 Instanced Matte-Black Industrial Lockers + Slatted Oak Bench + Water Refill + Plant
  const lockerInst = new three.InstancedMesh(
    new three.BoxGeometry(0.5, 2.08, 0.56),
    slateMat,
    8,
  );
  lockerInst.castShadow = true;
  const lockerBadgeInst = new three.InstancedMesh(
    new three.BoxGeometry(0.18, 0.1, 0.04),
    orangeMat,
    8,
  );
  for (let l = 0; l < 8; l += 1) {
    const lx = 4.65 + l * 0.55;
    dummy.position.set(lx, 1.04, -6.32);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    lockerInst.setMatrixAt(l, dummy.matrix);

    dummy.position.set(lx, 1.82, -6.03);
    dummy.updateMatrix();
    lockerBadgeInst.setMatrixAt(l, dummy.matrix);
  }
  lockerInst.instanceMatrix.needsUpdate = true;
  lockerBadgeInst.instanceMatrix.needsUpdate = true;
  root.add(lockerInst, lockerBadgeInst);

  // Slatted Oak & Black-Pipe Locker Bench (SITTABLE!)
  const lBenchTop = new three.Mesh(new three.BoxGeometry(2.36, 0.09, 0.5), oakMat);
  lBenchTop.position.set(6.55, 0.45, -4.55);
  lBenchTop.castShadow = true;
  root.add(lBenchTop);
  for (const bx of [5.65, 7.45]) {
    const bLeg = new three.Mesh(new three.BoxGeometry(0.1, 0.44, 0.44), steelDarkMat);
    bLeg.position.set(bx, 0.22, -4.55);
    root.add(bLeg);
  }
  const lockerBenchProxy = makeProxy("seat", "gym-locker-bench", 2.5, 0.9, 0.85, 6.55, 0.45, -4.55);
  root.add(lockerBenchProxy);
  interactables.push(lockerBenchProxy);

  // Cold-Water Refill Station (8.55, -4.65) + Biophilic Snake Plant (4.05, -6.15)
  const fountainBody = new three.Mesh(new three.BoxGeometry(0.52, 1.35, 0.46), slateMat);
  fountainBody.position.set(8.55, 0.675, -4.65);
  balancedGroup.add(fountainBody);
  const fountainNiche = new three.Mesh(new three.BoxGeometry(0.32, 0.36, 0.08), screenGlowMat);
  fountainNiche.position.set(8.29, 1.05, -4.65);
  balancedGroup.add(fountainNiche);

  const pot = new three.Mesh(new three.CylinderGeometry(0.24, 0.19, 0.42, 10), steelDarkMat);
  pot.position.set(4.05, 0.21, -6.15);
  balancedGroup.add(pot);
  for (let s = -1; s <= 1; s += 1) {
    const blade = new three.Mesh(new three.BoxGeometry(0.09, 0.72, 0.04), leafMat);
    blade.position.set(4.05 + s * 0.09, 0.72, -6.15);
    blade.rotation.z = s * 0.14;
    balancedGroup.add(blade);
  }

  // 9. EAST WALL: Boxing Corner + 3 Commercial Treadmills + Assault Air Bike + Concept2 Rower
  const gantry = new three.Mesh(new three.BoxGeometry(1.5, 0.12, 0.12), steelDarkMat);
  gantry.position.set(8.45, 2.88, -1.75);
  root.add(gantry);
  const bagPivot = new three.Group();
  bagPivot.position.set(7.85, 2.82, -1.75);
  const bagChain = new three.Mesh(new three.CylinderGeometry(0.02, 0.02, 0.6, 6), chromeMat);
  bagChain.position.y = -0.3;
  bagPivot.add(bagChain);
  const heavyBag = new three.Mesh(new three.CapsuleGeometry(0.24, 1.02, 7, 12), redPlateMat);
  heavyBag.position.y = -1.25;
  heavyBag.castShadow = true;
  bagPivot.add(heavyBag);
  const bagBand = new three.Mesh(new three.CylinderGeometry(0.245, 0.245, 0.16, 12), orangeMat);
  bagBand.position.y = -1.0;
  bagPivot.add(bagBand);
  root.add(bagPivot);
  const bagProxy = makeProxy("workout", "gym-boxing-bag", 1.2, 2.4, 1.2, 7.85, 1.4, -1.75);
  root.add(bagProxy);
  interactables.push(bagProxy);

  // 3 Commercial Treadmills along East Wall (shared geometries -> minimal buffers!)
  const tmDeckGeo = new three.BoxGeometry(2.15, 0.16, 0.98);
  const tmBeltGeo = new three.BoxGeometry(1.85, 0.03, 0.74);
  const tmPostGeo = new three.CylinderGeometry(0.038, 0.038, 1.24, 8);
  const tmHeadGeo = new three.BoxGeometry(0.28, 0.44, 0.92);
  const tmScrGeo = new three.PlaneGeometry(0.68, 0.28);
  for (const tz of [0.0, 1.35, 2.7]) {
    const deck = new three.Mesh(tmDeckGeo, slateMat);
    deck.position.set(7.72, 0.08, tz);
    deck.castShadow = true;
    root.add(deck);
    const belt = new three.Mesh(tmBeltGeo, rubberMat);
    belt.position.set(7.6, 0.175, tz);
    root.add(belt);
    for (const oz of [-0.42, 0.42]) {
      const post = new three.Mesh(tmPostGeo, orangeMat);
      post.position.set(8.52, 0.7, tz + oz);
      root.add(post);
    }
    const head = new three.Mesh(tmHeadGeo, steelDarkMat);
    head.position.set(8.5, 1.3, tz);
    head.rotation.z = 0.32;
    root.add(head);
    const scr = new three.Mesh(tmScrGeo, screenGlowMat);
    scr.rotation.y = -Math.PI / 2;
    scr.position.set(8.35, 1.33, tz);
    root.add(scr);
  }
  const treadmillProxy = makeProxy("workout", "gym-treadmill", 2.4, 1.6, 3.8, 7.72, 0.8, 1.35);
  root.add(treadmillProxy);
  interactables.push(treadmillProxy);
  // Scrolling rubber tread stripes on middle treadmill for vivid pace feedback
  const tmBeltStripes: THREE.Mesh[] = [];
  const stripeGeo = new three.BoxGeometry(0.06, 0.01, 0.66);
  for (let i = 0; i < 3; i += 1) {
    const stMesh = new three.Mesh(stripeGeo, slateMat);
    stMesh.position.set(6.85 + i * 0.52, 0.194, 1.35);
    root.add(stMesh);
    tmBeltStripes.push(stMesh);
  }

  // Assault Air Bike (7.65, 4.65) with Spinning Fan Wheel!
  const bikeBase = new three.Mesh(new three.BoxGeometry(1.24, 0.12, 0.58), steelDarkMat);
  bikeBase.position.set(7.65, 0.06, 4.65);
  root.add(bikeBase);
  const airWheel = new three.Group();
  airWheel.position.set(7.22, 0.56, 4.65);
  const wheelCage = new three.Mesh(new three.TorusGeometry(0.32, 0.05, 8, 16), orangeMat);
  airWheel.add(wheelCage);
  const wheelSpoke = new three.Mesh(new three.BoxGeometry(0.56, 0.06, 0.04), slateMat);
  const wheelSpoke2 = new three.Mesh(new three.BoxGeometry(0.06, 0.56, 0.04), slateMat);
  airWheel.add(wheelSpoke, wheelSpoke2);
  root.add(airWheel);
  const bikeSeat = new three.Mesh(new three.BoxGeometry(0.28, 0.1, 0.24), slateMat);
  bikeSeat.position.set(8.08, 0.86, 4.65);
  root.add(bikeSeat);
  const bikeSeatPost = new three.Mesh(new three.CylinderGeometry(0.035, 0.035, 0.74, 7), chromeMat);
  bikeSeatPost.position.set(8.08, 0.45, 4.65);
  root.add(bikeSeatPost);

  // Concept2-Style Indoor Rowing Machine (4.85, 4.25) — SITTABLE!
  const rowRail = new three.Mesh(new three.BoxGeometry(0.22, 0.1, 1.98), chromeMat);
  rowRail.position.set(4.85, 0.26, 4.3);
  root.add(rowRail);
  const rowFlywheel = new three.Mesh(new three.CylinderGeometry(0.32, 0.32, 0.18, 16), steelDarkMat);
  rowFlywheel.rotation.z = Math.PI / 2;
  rowFlywheel.position.set(4.85, 0.52, 3.42);
  rowFlywheel.castShadow = true;
  root.add(rowFlywheel);
  const rowAccent = new three.Mesh(new three.TorusGeometry(0.26, 0.035, 7, 16), orangeMat);
  rowAccent.rotation.y = Math.PI / 2;
  rowAccent.position.set(4.95, 0.52, 3.42);
  root.add(rowAccent);
  const rowSeat = new three.Mesh(new three.BoxGeometry(0.36, 0.08, 0.32), orangeMat);
  rowSeat.position.set(4.85, 0.36, 4.48);
  root.add(rowSeat);
  const rowHandle = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.42, 7), chromeMat);
  rowHandle.rotation.z = Math.PI / 2;
  rowHandle.position.set(4.85, 0.66, 3.74);
  root.add(rowHandle);
  const rowChain = new three.Mesh(unitCableGeo, chromeMat);
  rowChain.position.set(4.85, 0.56, 3.45);
  rowChain.scale.set(1, 1, 0.3);
  root.add(rowChain);
  const rowerProxy = makeProxy("workout", "gym-rower", 1.1, 0.9, 2.2, 4.85, 0.45, 4.25);
  root.add(rowerProxy);
  interactables.push(rowerProxy);

  return {
    bagPivot,
    tmBeltStripes,
    airWheel,
    rowAccent,
    rowSeat,
    rowHandle,
    rowChain,
  };
}
