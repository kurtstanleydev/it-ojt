import type * as THREE from "three";
import type { GymBuildContext } from "@/lib/world/interiors/moby-gym/gym-shell";

export interface GymCardioHandles {
  bagPivot: THREE.Group;
  tmBeltStripes: THREE.Mesh[];
  airWheel: THREE.Group;
  rowX: number;
  rowAccent: THREE.Mesh;
  rowSeat: THREE.Mesh;
  rowHandle: THREE.Mesh;
  rowChain: THREE.Mesh;
}

/**
 * NE Lockers, Slatted Oak Bench, Water Refill & Snake Plant,
 * SE Unified Commercial Cardio Bay (Concept2 Rower + 3 North-Facing Treadmills + Air Bike),
 * and East Boxing Pavilion Heavy Punching Bag Warm-Up Corner.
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

  // Cold-Water Refill Station tucked beside Lockers (8.55, -5.45) + Biophilic Snake Plant (3.95, -6.15)
  const fountainBody = new three.Mesh(new three.BoxGeometry(0.52, 1.35, 0.46), slateMat);
  fountainBody.position.set(8.55, 0.675, -5.45);
  balancedGroup.add(fountainBody);
  const fountainNiche = new three.Mesh(new three.BoxGeometry(0.32, 0.36, 0.08), screenGlowMat);
  fountainNiche.position.set(8.29, 1.05, -5.45);
  balancedGroup.add(fountainNiche);

  const pot = new three.Mesh(new three.CylinderGeometry(0.24, 0.19, 0.42, 10), steelDarkMat);
  pot.position.set(3.95, 0.21, -6.15);
  balancedGroup.add(pot);
  for (let s = -1; s <= 1; s += 1) {
    const blade = new three.Mesh(new three.BoxGeometry(0.09, 0.72, 0.04), leafMat);
    blade.position.set(3.95 + s * 0.09, 0.72, -6.15);
    blade.rotation.z = s * 0.14;
    balancedGroup.add(blade);
  }

  // 9A. EAST BOXING PAVILION SW WARM-UP CORNER: Heavy Punching Bag bolted to South divider column (10.65, 4.15)
  const bagX = 10.65;
  const bagZ = 4.15;
  const gantry = new three.Mesh(new three.BoxGeometry(1.5, 0.12, 0.12), steelDarkMat);
  gantry.position.set(10.05, 2.88, bagZ);
  root.add(gantry);
  const bagBrace = new three.Mesh(new three.BoxGeometry(0.85, 0.08, 0.08), orangeMat);
  bagBrace.position.set(9.72, 2.55, bagZ);
  bagBrace.rotation.z = 0.65;
  root.add(bagBrace);
  const bagPivot = new three.Group();
  bagPivot.position.set(bagX, 2.82, bagZ);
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
  const bagProxy = makeProxy("workout", "gym-boxing-bag", 1.2, 2.4, 1.2, bagX, 1.4, bagZ);
  root.add(bagProxy);
  interactables.push(bagProxy);

  // 9B. SOUTH-EAST UNIFIED CARDIO BAY: 3 North-Facing Commercial Treadmills (x = 4.35, 5.7, 7.05, z = 4.65)
  const tmDeckGeo = new three.BoxGeometry(0.98, 0.16, 2.12);
  const tmBeltGeo = new three.BoxGeometry(0.74, 0.03, 1.82);
  const tmPostGeo = new three.CylinderGeometry(0.038, 0.038, 1.24, 8);
  const tmHeadGeo = new three.BoxGeometry(0.92, 0.44, 0.28);
  const tmScrGeo = new three.PlaneGeometry(0.68, 0.28);
  for (const tx of [4.35, 5.7, 7.05]) {
    const deck = new three.Mesh(tmDeckGeo, slateMat);
    deck.position.set(tx, 0.08, 4.65);
    deck.castShadow = true;
    root.add(deck);
    const belt = new three.Mesh(tmBeltGeo, rubberMat);
    belt.position.set(tx, 0.175, 4.76);
    root.add(belt);
    for (const ox of [-0.42, 0.42]) {
      const post = new three.Mesh(tmPostGeo, orangeMat);
      post.position.set(tx + ox, 0.7, 3.85);
      root.add(post);
    }
    const head = new three.Mesh(tmHeadGeo, steelDarkMat);
    head.position.set(tx, 1.3, 3.88);
    head.rotation.x = 0.32;
    root.add(head);
    const scr = new three.Mesh(tmScrGeo, screenGlowMat);
    scr.position.set(tx, 1.33, 4.03);
    root.add(scr);
  }
  const treadmillProxy = makeProxy("workout", "gym-treadmill", 3.8, 1.6, 2.4, 5.7, 0.8, 4.65);
  root.add(treadmillProxy);
  interactables.push(treadmillProxy);
  // Scrolling rubber tread stripes on middle treadmill (x = 5.7) scrolling front-to-back (+Z)
  const tmBeltStripes: THREE.Mesh[] = [];
  const stripeGeo = new three.BoxGeometry(0.66, 0.01, 0.06);
  for (let i = 0; i < 3; i += 1) {
    const stMesh = new three.Mesh(stripeGeo, slateMat);
    stMesh.position.set(5.7, 0.194, 4.08 + i * 0.52);
    root.add(stMesh);
    tmBeltStripes.push(stMesh);
  }

  // Assault Air Bike aligned cleanly at East end of Cardio Bay (8.3, 4.65, facing North)
  const bikeBase = new three.Mesh(new three.BoxGeometry(0.58, 0.12, 1.24), steelDarkMat);
  bikeBase.position.set(8.3, 0.06, 4.65);
  root.add(bikeBase);
  const airWheel = new three.Group();
  airWheel.position.set(8.3, 0.56, 4.22);
  airWheel.rotation.y = Math.PI / 2;
  const wheelCage = new three.Mesh(new three.TorusGeometry(0.32, 0.05, 8, 16), orangeMat);
  airWheel.add(wheelCage);
  const wheelSpoke = new three.Mesh(new three.BoxGeometry(0.56, 0.06, 0.04), slateMat);
  const wheelSpoke2 = new three.Mesh(new three.BoxGeometry(0.06, 0.56, 0.04), slateMat);
  airWheel.add(wheelSpoke, wheelSpoke2);
  root.add(airWheel);
  const bikeSeat = new three.Mesh(new three.BoxGeometry(0.24, 0.1, 0.28), slateMat);
  bikeSeat.position.set(8.3, 0.86, 5.08);
  root.add(bikeSeat);
  const bikeSeatPost = new three.Mesh(new three.CylinderGeometry(0.035, 0.035, 0.74, 7), chromeMat);
  bikeSeatPost.position.set(8.3, 0.45, 5.08);
  root.add(bikeSeatPost);

  // Concept2-Style Indoor Rowing Machine aligned at West end of Cardio Bay (2.75, 4.55) — SITTABLE!
  const rowX = 2.75;
  const rowRail = new three.Mesh(new three.BoxGeometry(0.22, 0.1, 1.98), chromeMat);
  rowRail.position.set(rowX, 0.26, 4.6);
  root.add(rowRail);
  const rowFlywheel = new three.Mesh(new three.CylinderGeometry(0.32, 0.32, 0.18, 16), steelDarkMat);
  rowFlywheel.rotation.z = Math.PI / 2;
  rowFlywheel.position.set(rowX, 0.52, 3.72);
  rowFlywheel.castShadow = true;
  root.add(rowFlywheel);
  const rowAccent = new three.Mesh(new three.TorusGeometry(0.26, 0.035, 7, 16), orangeMat);
  rowAccent.rotation.y = Math.PI / 2;
  rowAccent.position.set(rowX + 0.1, 0.52, 3.72);
  root.add(rowAccent);
  const rowSeat = new three.Mesh(new three.BoxGeometry(0.36, 0.08, 0.32), orangeMat);
  rowSeat.position.set(rowX, 0.36, 4.78);
  root.add(rowSeat);
  const rowHandle = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.42, 7), chromeMat);
  rowHandle.rotation.z = Math.PI / 2;
  rowHandle.position.set(rowX, 0.66, 4.04);
  root.add(rowHandle);
  const rowChain = new three.Mesh(unitCableGeo, chromeMat);
  rowChain.position.set(rowX, 0.56, 3.75);
  rowChain.scale.set(1, 1, 0.3);
  root.add(rowChain);
  const rowerProxy = makeProxy("workout", "gym-rower", 1.1, 0.9, 2.2, rowX, 0.45, 4.55);
  root.add(rowerProxy);
  interactables.push(rowerProxy);

  return {
    bagPivot,
    tmBeltStripes,
    airWheel,
    rowX,
    rowAccent,
    rowSeat,
    rowHandle,
    rowChain,
  };
}
