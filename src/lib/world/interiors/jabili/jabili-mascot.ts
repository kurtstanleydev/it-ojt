import type * as THREE from "three";
import type { JabiliBuildContext } from "@/lib/world/interiors/jabili/jabili-shell";

export interface JabiliMascotPartyHandles {
  mascotGroup: THREE.Group;
  mascotLeftArm: THREE.Group;
  mascotRightArm: THREE.Group;
  balloonCluster: THREE.Group;
}

/**
 * East Wing North: Full-Scale 3D Jabili Bee Mascot Photo-Op Stage,
 * and East Wing South: Jabili Kids' Birthday Party Zone & Balloon Cluster.
 */
export function buildJabiliMascotAndParty(
  ctx: JabiliBuildContext,
): JabiliMascotPartyHandles {
  const {
    three,
    dummy,
    mats,
    root,
    balancedGroup,
    interactables,
    makeProxy,
    addTropicalPlanter,
  } = ctx;
  const { redMat, yellowMat, oakMat, whiteMat, creamMat, darkMat, pinkMat } = mats;

  // 9. EAST WING NORTH: Iconic Full-Scale 3D Jabili Bee Mascot Photo-Op Stage (7.25, -1.15)
  const stageBase = new three.Mesh(new three.CylinderGeometry(0.86, 0.92, 0.18, 22), redMat);
  stageBase.position.set(7.25, 0.09, -1.15);
  stageBase.castShadow = true;
  root.add(stageBase);
  const stageRim = new three.Mesh(new three.TorusGeometry(0.87, 0.045, 8, 24), yellowMat);
  stageRim.rotation.x = Math.PI / 2;
  stageRim.position.set(7.25, 0.18, -1.15);
  root.add(stageRim);

  const mascotGroup = new three.Group();
  mascotGroup.position.set(7.25, 0.18, -1.15);
  const beeTorso = new three.Mesh(new three.CylinderGeometry(0.28, 0.4, 0.64, 14), redMat);
  beeTorso.position.y = 0.46;
  beeTorso.castShadow = true;
  mascotGroup.add(beeTorso);
  const beeBelly = new three.Mesh(new three.SphereGeometry(0.25, 10, 8), yellowMat);
  beeBelly.position.set(0, 0.45, 0.2);
  mascotGroup.add(beeBelly);
  const beeTail = new three.Mesh(new three.SphereGeometry(0.2, 10, 8), yellowMat);
  beeTail.scale.set(0.95, 0.85, 1.3);
  beeTail.position.set(0, 0.36, -0.3);
  mascotGroup.add(beeTail);
  const beeStripe = new three.Mesh(new three.TorusGeometry(0.17, 0.036, 6, 12), darkMat);
  beeStripe.position.set(0, 0.36, -0.32);
  mascotGroup.add(beeStripe);
  const wingMat = new three.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.8 });
  for (const wx of [-0.26, 0.26]) {
    const wing = new three.Mesh(new three.SphereGeometry(0.19, 8, 7), wingMat);
    wing.scale.set(1.25, 0.72, 0.26);
    wing.position.set(wx, 0.66, -0.28);
    wing.rotation.y = wx < 0 ? 0.35 : -0.35;
    mascotGroup.add(wing);
  }
  const beeHead = new three.Mesh(new three.SphereGeometry(0.36, 14, 12), yellowMat);
  beeHead.position.y = 1.06;
  beeHead.castShadow = true;
  mascotGroup.add(beeHead);
  const beeSmile = new three.Mesh(new three.TorusGeometry(0.095, 0.02, 6, 12, Math.PI), darkMat);
  beeSmile.rotation.z = Math.PI;
  beeSmile.position.set(0, 0.96, 0.33);
  mascotGroup.add(beeSmile);
  for (const ex of [-0.125, 0.125]) {
    const eye = new three.Mesh(new three.SphereGeometry(0.052, 8, 7), darkMat);
    eye.position.set(ex, 1.1, 0.32);
    mascotGroup.add(eye);
    const cheek = new three.Mesh(new three.SphereGeometry(0.064, 7, 7), pinkMat);
    cheek.scale.set(1.1, 0.7, 0.5);
    cheek.position.set(ex * 1.6, 1.0, 0.3);
    mascotGroup.add(cheek);
    const ant = new three.Mesh(new three.CylinderGeometry(0.02, 0.02, 0.32, 6), darkMat);
    ant.position.set(ex * 1.4, 1.46, 0.08);
    ant.rotation.z = ex < 0 ? 0.35 : -0.35;
    mascotGroup.add(ant);
    const bob = new three.Mesh(new three.SphereGeometry(0.042, 7, 6), yellowMat);
    bob.position.set(ex * 2.0, 1.6, 0.08);
    mascotGroup.add(bob);
  }
  const beeChef = new three.Mesh(new three.CylinderGeometry(0.27, 0.3, 0.22, 14), whiteMat);
  beeChef.position.y = 1.48;
  mascotGroup.add(beeChef);
  for (const [px, py, pr] of [
    [0, 1.66, 0.24],
    [-0.18, 1.6, 0.18],
    [0.18, 1.6, 0.18],
  ] as const) {
    const puff = new three.Mesh(new three.SphereGeometry(pr, 9, 8), whiteMat);
    puff.position.set(px, py, 0);
    mascotGroup.add(puff);
  }
  const beeBow = new three.Mesh(new three.BoxGeometry(0.3, 0.12, 0.11), redMat);
  beeBow.position.set(0, 0.74, 0.3);
  mascotGroup.add(beeBow);
  for (const sx of [-0.16, 0.16]) {
    const shoe = new three.Mesh(new three.SphereGeometry(0.13, 9, 7), redMat);
    shoe.scale.set(1, 0.65, 1.38);
    shoe.position.set(sx, 0.1, 0.06);
    mascotGroup.add(shoe);
  }
  function makeMascotArm(dir: -1 | 1): THREE.Group {
    const piv = new three.Group();
    piv.position.set(dir * 0.34, 0.68, 0.04);
    const arm = new three.Mesh(new three.CapsuleGeometry(0.082, 0.28, 5, 8), redMat);
    arm.position.set(dir * 0.12, -0.06, 0);
    arm.rotation.z = dir * 0.55;
    piv.add(arm);
    const glove = new three.Mesh(new three.SphereGeometry(0.1, 8, 7), whiteMat);
    glove.position.set(dir * 0.24, -0.14, 0.04);
    piv.add(glove);
    return piv;
  }
  const mascotLeftArm = makeMascotArm(-1);
  const mascotRightArm = makeMascotArm(1);
  mascotRightArm.rotation.z = 1.1;
  mascotGroup.add(mascotLeftArm, mascotRightArm);
  root.add(mascotGroup);

  const mascotProxy = makeProxy("experience", "jabili-mascot-station", 2.0, 2.2, 2.0, 7.25, 1.1, -1.15);
  root.add(mascotProxy);
  interactables.push(mascotProxy);

  // 10. EAST WING SOUTH: Jabili Kids' Birthday Party Zone (6.85, 2.85)
  const partyTable = new three.Mesh(new three.CylinderGeometry(1.02, 1.02, 0.09, 20), oakMat);
  partyTable.position.set(6.85, 0.74, 2.85);
  partyTable.castShadow = true;
  root.add(partyTable);
  const partyMat = new three.Mesh(new three.CylinderGeometry(0.74, 0.74, 0.02, 18), redMat);
  partyMat.position.set(6.85, 0.795, 2.85);
  root.add(partyMat);
  const partyLeg = new three.Mesh(new three.CylinderGeometry(0.14, 0.34, 0.74, 12), darkMat);
  partyLeg.position.set(6.85, 0.37, 2.85);
  root.add(partyLeg);

  // 3-Tier Jabili Birthday Cake with Glowing Candles + Instanced Colorful Party Hats!
  const cake1 = new three.Mesh(new three.CylinderGeometry(0.32, 0.34, 0.18, 14), creamMat);
  cake1.position.set(6.85, 0.89, 2.85);
  const cake2 = new three.Mesh(new three.CylinderGeometry(0.22, 0.24, 0.15, 14), yellowMat);
  cake2.position.set(6.85, 1.05, 2.85);
  const cakeTop = new three.Mesh(new three.SphereGeometry(0.08, 8, 7), redMat);
  cakeTop.position.set(6.85, 1.18, 2.85);
  root.add(cake1, cake2, cakeTop);

  const hatInst = new three.InstancedMesh(
    new three.ConeGeometry(0.095, 0.22, 10),
    new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    4,
  );
  const hatColors = ["#E11D2E", "#FACC15", "#38BDF8", "#22C55E"].map((c) => new three.Color(c));
  for (let h = 0; h < 4; h += 1) {
    const a = (h * Math.PI) / 2 + 0.4;
    dummy.position.set(6.85 + Math.cos(a) * 0.64, 0.9, 2.85 + Math.sin(a) * 0.64);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    hatInst.setMatrixAt(h, dummy.matrix);
    const hatColor = hatColors[h];
    if (hatColor) hatInst.setColorAt(h, hatColor);
  }
  hatInst.instanceMatrix.needsUpdate = true;
  if (hatInst.instanceColor) hatInst.instanceColor.needsUpdate = true;
  balancedGroup.add(hatInst);

  // Sittable Red Party Bench Seat on North side of Party Table (6.85, 1.52)
  const pSeat = new three.Mesh(new three.CylinderGeometry(0.34, 0.3, 0.44, 14), redMat);
  pSeat.position.set(6.85, 0.22, 1.52);
  pSeat.castShadow = true;
  root.add(pSeat);
  const pSeatRing = new three.Mesh(new three.TorusGeometry(0.33, 0.04, 7, 14), yellowMat);
  pSeatRing.rotation.x = Math.PI / 2;
  pSeatRing.position.set(6.85, 0.43, 1.52);
  root.add(pSeatRing);
  const partySeatProxy = makeProxy("seat", "jabili-party-seat", 1.2, 1.0, 1.2, 6.85, 0.5, 1.52);
  root.add(partySeatProxy);
  interactables.push(partySeatProxy);

  // Decorative Helium Balloon Cluster behind Party Zone (Balanced/High) + Corner Tropical Plant
  const balloonCluster = new three.Group();
  balloonCluster.position.set(8.25, 1.75, 2.75);
  const balloonGeo = new three.SphereGeometry(0.22, 10, 9);
  for (const [bx, by, bz, mat] of [
    [0, 0.42, 0, redMat],
    [-0.24, 0.24, 0.14, yellowMat],
    [0.2, 0.22, -0.14, whiteMat],
    [-0.08, 0.62, -0.1, yellowMat],
  ] as const) {
    const b = new three.Mesh(balloonGeo, mat);
    b.scale.set(0.92, 1.15, 0.92);
    b.position.set(bx, by, bz);
    balloonCluster.add(b);
  }
  const balloonStem = new three.Mesh(new three.CylinderGeometry(0.015, 0.015, 1.75, 5), whiteMat);
  balloonStem.position.y = -0.85;
  balloonCluster.add(balloonStem);
  balancedGroup.add(balloonCluster);
  addTropicalPlanter(balancedGroup, 8.35, 4.85);

  return {
    mascotGroup,
    mascotLeftArm,
    mascotRightArm,
    balloonCluster,
  };
}
