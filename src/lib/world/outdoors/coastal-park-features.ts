import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox } from "@/lib/world/model-geometry";
import { enableInstancedFrustumCulling } from "@/lib/world/three-utils";

export interface CoastalParkFeaturesHandles {
  bangkaBoat: THREE.Group;
  sailBoat: THREE.Group;
  lighthouseBeaconPivot: THREE.Group;
  lighthouseBeamMat: THREE.MeshBasicMaterial;
  lighthouseLanternMat: THREE.MeshStandardMaterial;
}

/**
 * Builds offshore & shoreline coastal landmarks:
 * - Red-and-white striped coastal lighthouse on rocky sea-stack with keeper's cottage & beacon
 * - Wooden seaside pier with instanced planks/pilings, crates, life ring & pier lantern
 * - Moored Philippine Bangka outrigger boat & distant gliding sailboat
 * - Tropical beach lounge cove & high-tier shoreline boulders
 */
export function buildCoastalParkFeatures(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  highGroup: THREE.Group,
  dummy: THREE.Object3D,
): CoastalParkFeaturesHandles {
  // 3. Iconic Red-and-White Striped Coastal Lighthouse on Offshore Rocky Islet!
  const lhGroup = new three.Group();
  lhGroup.position.set(124.0, -1.42, -68.0);
  const lhRockMat = new three.MeshLambertMaterial({ color: "#7B8794" });
  const lhWhiteMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const lhRedMat = new three.MeshLambertMaterial({ color: "#DC2626" });
  const lhIronMat = new three.MeshLambertMaterial({ color: "#1E293B" });

  // Rocky sea-stack base + seafoam ring
  const lhIslet = new three.Mesh(new three.CylinderGeometry(3.2, 4.4, 1.5, 10), lhRockMat);
  lhIslet.position.y = 0.72;
  lhGroup.add(lhIslet);
  const lhFoam = new three.Mesh(
    new three.RingGeometry(4.2, 5.1, 18),
    new three.MeshBasicMaterial({ color: "#E8FAFF", transparent: true, opacity: 0.65, side: three.DoubleSide, depthWrite: false }),
  );
  lhFoam.rotation.x = -Math.PI / 2;
  lhFoam.position.y = 0.08;
  lhGroup.add(lhFoam);

  // Striped tapered lighthouse tower (5 alternating bands)
  const lhBands: ReadonlyArray<[number, number, number, boolean]> = [
    [1.18, 1.38, 1.5, false], [1.02, 1.18, 1.4, true], [0.88, 1.02, 1.4, false], [0.76, 0.88, 1.4, true], [0.66, 0.76, 1.2, false],
  ];
  let lhY = 1.42;
  for (const [rTop, rBot, h, isRed] of lhBands) {
    const seg = new three.Mesh(new three.CylinderGeometry(rTop, rBot, h, 14), isRed ? lhRedMat : lhWhiteMat);
    seg.position.y = lhY + h * 0.5;
    lhGroup.add(seg);
    lhY += h;
  }

  // Gallery catwalk deck + circular iron railing + lantern-room vertical mullions + crimson cupola
  const lhGallery = new three.Mesh(new three.CylinderGeometry(1.06, 0.92, 0.22, 14), lhIronMat);
  lhGallery.position.y = lhY + 0.1;
  lhGroup.add(lhGallery);
  // Circular gallery handrail, mid-rail & 12 stanchion posts
  for (const ry of [0.56, 0.36]) {
    const rail = new three.Mesh(new three.TorusGeometry(1.02, 0.024, 5, 20), lhIronMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = lhY + ry;
    lhGroup.add(rail);
  }
  for (let p = 0; p < 12; p += 1) {
    const a = (Math.PI * 2 * p) / 12;
    const post = new three.Mesh(new three.CylinderGeometry(0.02, 0.02, 0.42, 5), lhIronMat);
    post.position.set(Math.cos(a) * 1.02, lhY + 0.36, Math.sin(a) * 1.02);
    lhGroup.add(post);
  }
  const lighthouseLanternMat = new three.MeshStandardMaterial({
    color: "#FFFBEB",
    emissive: "#FDE047",
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });
  const lhLantern = new three.Mesh(
    new three.CylinderGeometry(0.62, 0.62, 0.96, 12),
    lighthouseLanternMat,
  );
  lhLantern.position.y = lhY + 0.66;
  lhGroup.add(lhLantern);
  // Lantern-room vertical iron mullions + upper & lower cornice rings
  for (const cy of [0.22, 1.12]) {
    const cornice = new three.Mesh(new three.TorusGeometry(0.66, 0.035, 5, 14), lhIronMat);
    cornice.rotation.x = Math.PI / 2;
    cornice.position.y = lhY + cy;
    lhGroup.add(cornice);
  }
  for (let m = 0; m < 6; m += 1) {
    const ma = (Math.PI * 2 * m) / 6;
    const mullion = new three.Mesh(new three.CylinderGeometry(0.026, 0.026, 0.96, 5), lhIronMat);
    mullion.position.set(Math.cos(ma) * 0.64, lhY + 0.66, Math.sin(ma) * 0.64);
    lhGroup.add(mullion);
  }
  const lhRoof = new three.Mesh(new three.ConeGeometry(0.84, 0.86, 12), lhRedMat);
  lhRoof.position.y = lhY + 1.54;
  lhGroup.add(lhRoof);
  const lhSpire = new three.Mesh(new three.CylinderGeometry(0.03, 0.04, 0.58, 6), lhIronMat);
  lhSpire.position.y = lhY + 2.15;
  lhGroup.add(lhSpire);

  // Cute keeper's red-roofed cottage beside tower w/ door, window frame & chimney
  const keeperHut = new three.Mesh(new three.BoxGeometry(1.7, 1.15, 1.5), lhWhiteMat);
  keeperHut.position.set(-1.55, 1.98, 0.75);
  const keeperDoor = new three.Mesh(new three.BoxGeometry(0.42, 0.74, 0.08), lhRedMat);
  keeperDoor.position.set(-1.55, 1.78, 1.5);
  const keeperChimney = new three.Mesh(new three.BoxGeometry(0.24, 0.62, 0.24), lhIronMat);
  keeperChimney.position.set(-2.02, 2.86, 0.42);
  const keeperRoof = new three.Mesh(new three.ConeGeometry(1.45, 0.75, 4), lhRedMat);
  keeperRoof.rotation.y = Math.PI / 4;
  keeperRoof.position.set(-1.55, 2.92, 0.75);
  lhGroup.add(keeperHut, keeperDoor, keeperChimney, keeperRoof);

  // Rotating Golden Lighthouse Light Beam (visible at sunset/night in Balanced & High!)
  const lighthouseBeaconPivot = new three.Group();
  lighthouseBeaconPivot.position.set(0, lhY + 0.68, 0);
  const lighthouseBeamMat = new three.MeshBasicMaterial({
    color: "#FEF08A",
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: three.AdditiveBlending,
    depthWrite: false,
    side: three.DoubleSide,
  });
  const beamGeo = new three.ConeGeometry(1.85, 14.5, 12, 8, true);
  const uv = beamGeo.getAttribute("uv");
  const fade = new three.Float32BufferAttribute(new Float32Array(uv.count * 4), 4);
  for (let i = 0; i < uv.count; i++) fade.setXYZW(i, 1, 1, 1, uv.getY(i) ** 1.6);
  beamGeo.setAttribute("color", fade);
  for (const dir of [-1, 1]) {
    const beam = new three.Mesh(beamGeo, lighthouseBeamMat);
    beam.rotation.z = dir * (Math.PI / 2);
    beam.position.x = dir * 7.6;
    lighthouseBeaconPivot.add(beam);
  }
  lhGroup.add(lighthouseBeaconPivot);
  parent.add(lhGroup);
  optimizeStaticSubtree(three, lhGroup, {
    liveRoots: new Set<THREE.Object3D>([lighthouseBeaconPivot]),
    liveMaterials: new Set<THREE.Material>([lighthouseLanternMat]),
    disposeReplaced: false,
  });

  // 4. Upgraded Wooden Seaside Pier + Crates + Life Ring + Moored Philippine Bangka!
  const pierWoodMat = new three.MeshLambertMaterial({ color: "#C28D5A" });
  const pierDarkMat = new three.MeshLambertMaterial({ color: "#7C4D2B" });
  const ropeMat = new three.MeshLambertMaterial({ color: "#E6C79C" });
  const pierGroup = new three.Group();
  pierGroup.position.set(54.0, -0.78, 89.2);
  for (const sx of [-0.95, 0.95]) {
    const stringer = new three.Mesh(new three.BoxGeometry(0.16, 0.16, 7.6), pierDarkMat);
    stringer.position.set(sx, -0.06, 2.4);
    pierGroup.add(stringer);
  }

  const plankInst = new three.InstancedMesh(new three.BoxGeometry(2.7, 0.1, 0.42), pierWoodMat, 15);
  plankInst.receiveShadow = true;
  for (let p = 0; p < 15; p += 1) {
    dummy.position.set(0, 0.04, -1.1 + p * 0.51);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    plankInst.setMatrixAt(p, dummy.matrix);
  }
  plankInst.instanceMatrix.needsUpdate = true;
  enableInstancedFrustumCulling(plankInst);
  pierGroup.add(plankInst);

  const pilingInst = new three.InstancedMesh(
    new three.CylinderGeometry(0.15, 0.17, 2.15, 10),
    pierDarkMat,
    6,
  );
  const ropeCoilGeo = new three.TorusGeometry(0.18, 0.045, 7, 12);
  let pileIdx = 0;
  for (const px of [-1.12, 1.12]) {
    for (const pz of [-0.5, 2.4, 5.3]) {
      dummy.position.set(px, -0.35, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pilingInst.setMatrixAt(pileIdx, dummy.matrix);
      pileIdx += 1;
      if (pz === 5.3) {
        const rope = new three.Mesh(ropeCoilGeo, ropeMat);
        rope.rotation.x = Math.PI / 2;
        rope.position.set(px, 0.46, pz);
        pierGroup.add(rope);
      }
    }
  }
  pilingInst.instanceMatrix.needsUpdate = true;
  enableInstancedFrustumCulling(pilingInst);
  pierGroup.add(pilingInst);

  // Stacked timber shipping crates + red/white maritime life ring
  const crateA = new three.Mesh(new three.BoxGeometry(0.68, 0.56, 0.68), pierWoodMat);
  crateA.position.set(-0.72, 0.36, 3.8);
  pierGroup.add(crateA);
  const crateB = new three.Mesh(new three.BoxGeometry(0.48, 0.44, 0.48), ropeMat);
  crateB.position.set(-0.68, 0.84, 3.85);
  crateB.rotation.y = 0.28;
  pierGroup.add(crateB);
  const lifeRing = new three.Mesh(new three.TorusGeometry(0.28, 0.08, 8, 16), lhRedMat);
  lifeRing.position.set(-1.12, 0.56, 2.4);
  lifeRing.rotation.y = Math.PI / 2;
  pierGroup.add(lifeRing);

  const pierLanternBulb = new three.Mesh(
    new three.SphereGeometry(0.19, 9, 8),
    new three.MeshBasicMaterial({ color: "#FFE599" }),
  );
  pierLanternBulb.position.set(1.12, 0.88, 5.3);
  pierGroup.add(pierLanternBulb);
  const pierLanternCap = new three.Mesh(new three.ConeGeometry(0.26, 0.18, 8), lhIronMat);
  pierLanternCap.position.set(1.12, 1.08, 5.3);
  pierGroup.add(pierLanternCap);
  parent.add(pierGroup);
  optimizeStaticSubtree(three, pierGroup, { disposeReplaced: false });

  // Moored Philippine Bangka (Sculpted Tapered Wooden Hull Prow/Stern + Curved Bamboo Katig + Lashings!)
  const bangkaBoat = new three.Group();
  bangkaBoat.position.set(59.0, -1.26, 94.0);
  bangkaBoat.rotation.y = -0.35;
  const boatBlueMat = new three.MeshLambertMaterial({ color: "#0284C7" });
  const boatAccentMat = new three.MeshLambertMaterial({ color: "#F97316" });
  const boatTrimMat = new three.MeshLambertMaterial({ color: "#FFF8EC" });
  const bambooMat = new three.MeshLambertMaterial({ color: "#D6B26B" });

  // Sculpted double-ended Bangka keel hull (extruded side silhouette + tapered prow & stern noses!)
  const hullShape = new three.Shape();
  hullShape.moveTo(-1.85, 0.44);
  hullShape.lineTo(-1.38, -0.06);
  hullShape.lineTo(-0.85, -0.2);
  hullShape.lineTo(0.85, -0.2);
  hullShape.lineTo(1.38, -0.06);
  hullShape.lineTo(1.98, 0.56);
  hullShape.lineTo(1.78, 0.58);
  hullShape.lineTo(1.18, 0.24);
  hullShape.lineTo(-1.18, 0.24);
  hullShape.lineTo(-1.68, 0.46);
  hullShape.closePath();
  const hullGeo = new three.ExtrudeGeometry(hullShape, {
    depth: 0.72, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.14, bevelThickness: 0.18,
  });
  hullGeo.translate(0, 0, -0.36);
  hullGeo.rotateY(Math.PI / 2);
  // Taper hull width smoothly toward pointed prow (+Z) and stern (-Z)
  const hPos = hullGeo.attributes.position;
  if (hPos) {
    for (let i = 0; i < hPos.count; i += 1) {
      const x = hPos.getX(i);
      const y = hPos.getY(i);
      const z = hPos.getZ(i);
      const zNorm = Math.min(1, Math.abs(z) / 2.02);
      const widthTaper = Math.max(0.12, 1 - zNorm * zNorm * 0.88);
      const keelTaper = y < 0 ? 0.65 : 1;
      hPos.setXYZ(i, x * widthTaper * keelTaper, y, z);
    }
    hPos.needsUpdate = true;
    hullGeo.computeVertexNormals();
  }
  const boatHull = new three.Mesh(hullGeo, boatBlueMat);
  bangkaBoat.add(boatHull);

  // Orange gunwale accent stripe + interior slatted floorboard + sweeping bow ornament tip
  for (const gx of [-0.46, 0.46]) {
    const gunwale = new three.Mesh(softBox(three, 0.08, 0.08, 2.32, 0.02), boatAccentMat);
    gunwale.position.set(gx, 0.34, 0);
    bangkaBoat.add(gunwale);
  }
  const boatDeck = new three.Mesh(new three.BoxGeometry(0.68, 0.05, 1.92), pierDarkMat);
  boatDeck.position.set(0, 0.08, 0);
  const prowTip = new three.Mesh(new three.ConeGeometry(0.08, 0.36, 6), boatTrimMat);
  prowTip.rotation.x = 0.78;
  prowTip.position.set(0, 0.6, 2.02);
  bangkaBoat.add(boatDeck, prowTip);

  for (const bz of [-0.58, 0.58]) {
    const bench = new three.Mesh(softBox(three, 0.88, 0.075, 0.32, 0.018), pierWoodMat);
    bench.position.set(0, 0.24, bz);
    bangkaBoat.add(bench);
    // Transverse arched bamboo outrigger cross-beams (tarik) dipping cleanly to pontoons
    const crossBeam = new three.Mesh(new three.CylinderGeometry(0.036, 0.036, 3.16, 6), bambooMat);
    crossBeam.rotation.z = Math.PI / 2;
    crossBeam.position.set(0, 0.26, bz);
    bangkaBoat.add(crossBeam);
    for (const dir of [-1, 1] as const) {
      const dipArm = new three.Mesh(new three.CylinderGeometry(0.028, 0.032, 0.44, 6), bambooMat);
      dipArm.position.set(dir * 1.48, 0.14, bz);
      dipArm.rotation.z = dir * 0.42;
      // Dark braided rattan lashing wraps at cross-beam / katig joints
      const lash = new three.Mesh(new three.TorusGeometry(0.068, 0.018, 5, 8), pierDarkMat);
      lash.position.set(dir * 1.56, 0.04, bz);
      const gunwaleLash = new three.Mesh(new three.TorusGeometry(0.046, 0.014, 5, 8), pierDarkMat);
      gunwaleLash.position.set(dir * 0.46, 0.28, bz);
      bangkaBoat.add(dipArm, lash, gunwaleLash);
    }
  }
  // Twin curved bamboo outrigger pontoons (katig) with upturned curved bow & stern tips + node rings
  for (const kx of [-1.56, 1.56]) {
    const katig = new three.Mesh(new three.CylinderGeometry(0.062, 0.062, 2.38, 7), bambooMat);
    katig.rotation.x = Math.PI / 2;
    katig.position.set(kx, 0.04, 0);
    bangkaBoat.add(katig);
    for (const endDir of [-1, 1] as const) {
      const tip = new three.Mesh(new three.CylinderGeometry(0.034, 0.058, 0.62, 7), bambooMat);
      tip.position.set(kx, 0.16, endDir * 1.42);
      tip.rotation.x = endDir * (Math.PI / 2 - 0.42);
      bangkaBoat.add(tip);
    }
    for (const nz of [-0.85, 0, 0.85]) {
      const node = new three.Mesh(new three.TorusGeometry(0.066, 0.01, 4, 8), pierDarkMat);
      node.position.set(kx, 0.04, nz);
      bangkaBoat.add(node);
    }
  }
  parent.add(bangkaBoat);
  optimizeStaticSubtree(three, bangkaBoat, { keepRootDynamic: true, disposeReplaced: false });

  // Distant Gliding Sailboat Along Far Sea Horizon (Balanced/High)
  const sailBoat = new three.Group();
  sailBoat.position.set(-96, -1.24, 106);
  const sailHull = new three.Mesh(new three.BoxGeometry(1.9, 0.34, 0.72), lhWhiteMat);
  sailBoat.add(sailHull);
  const sailMast = new three.Mesh(new three.CylinderGeometry(0.035, 0.045, 2.3, 6), pierDarkMat);
  sailMast.position.y = 1.2;
  sailBoat.add(sailMast);
  const sailCanvas = new three.Mesh(
    new three.ConeGeometry(0.85, 1.85, 3),
    new three.MeshLambertMaterial({ color: "#FEF3C7" }),
  );
  sailCanvas.position.set(0.18, 1.32, 0);
  sailCanvas.scale.set(1.0, 1.0, 0.16);
  sailBoat.add(sailCanvas);
  balancedGroup.add(sailBoat);
  optimizeStaticSubtree(three, sailBoat, { keepRootDynamic: true, disposeReplaced: false });

  // 5. Upgraded Tropical Beach Lounge Cove (Striped Ribbed Umbrella, Slatted Sun Loungers, Cooler, Beach Ball)
  const beachSpot = new three.Group();
  beachSpot.position.set(-72.0, -0.82, 89.0);
  const umbGroup = new three.Group();
  umbGroup.rotation.z = 0.14;
  const umbPole = new three.Mesh(new three.CylinderGeometry(0.044, 0.048, 2.25, 8), ropeMat);
  umbPole.position.y = 1.06;
  umbGroup.add(umbPole);
  const umbBlueMat = new three.MeshLambertMaterial({ color: "#0EA5E9" });
  const umbCoralMat = new three.MeshLambertMaterial({ color: "#FB7185" });
  const gores = 8;
  const goreArc = (Math.PI * 2) / gores;
  for (let g = 0; g < gores; g += 1) {
    const goreMat = g % 2 === 0 ? umbBlueMat : boatTrimMat;
    const gore = new three.Mesh(
      new three.ConeGeometry(1.52, 0.56, 2, 1, false, g * goreArc, goreArc),
      goreMat,
    );
    gore.position.y = 2.08;
    const valance = new three.Mesh(
      new three.CylinderGeometry(1.51, 1.52, 0.12, 2, 1, true, g * goreArc, goreArc),
      g % 2 === 0 ? boatTrimMat : umbCoralMat,
    );
    valance.position.y = 1.76;
    // Underside wooden umbrella radial rib
    const ribA = g * goreArc;
    const rib = new three.Mesh(new three.BoxGeometry(0.025, 0.025, 1.48), pierDarkMat);
    rib.position.set(Math.sin(ribA) * 0.72, 1.94, Math.cos(ribA) * 0.72);
    rib.rotation.set(0, ribA, 0);
    rib.rotateX(0.32);
    umbGroup.add(gore, valance, rib);
  }
  const umbFinial = new three.Mesh(new three.SphereGeometry(0.07, 7, 6), pierWoodMat);
  umbFinial.position.y = 2.38;
  umbGroup.add(umbFinial);
  beachSpot.add(umbGroup);

  // Twin Slatted Wooden Sun Loungers w/ Tilted Slatted Backrests, Coral & Mint Towels & Head Pillows
  const towelCols = ["#FB7185", "#34D399"] as const;
  towelCols.forEach((towelColor, i) => {
    const lx = -1.6 + i * 1.45;
    const towelMat = new three.MeshLambertMaterial({ color: towelColor });
    // Side wooden rails + 4 legs
    for (const sx of [-0.36, 0.36]) {
      const rail = new three.Mesh(new three.BoxGeometry(0.06, 0.08, 1.62), pierDarkMat);
      rail.position.set(lx + sx, 0.2, 0.56);
      beachSpot.add(rail);
      for (const lz of [-0.12, 1.24]) {
        const leg = new three.Mesh(new three.BoxGeometry(0.065, 0.22, 0.065), pierDarkMat);
        leg.position.set(lx + sx, 0.11, lz);
        beachSpot.add(leg);
      }
    }
    // 6 horizontal wooden bed slats
    for (let s = 0; s < 6; s += 1) {
      const slat = new three.Mesh(new three.BoxGeometry(0.7, 0.036, 0.19), pierWoodMat);
      slat.position.set(lx, 0.24, 0.02 + s * 0.24);
      beachSpot.add(slat);
    }
    // Tilted backrest frame + 3 individual wooden slats + support prop
    const backPivot = new three.Group();
    backPivot.position.set(lx, 0.24, -0.06);
    backPivot.rotation.x = 0.58;
    for (const sx of [-0.35, 0.35]) {
      const bRail = new three.Mesh(new three.BoxGeometry(0.055, 0.06, 0.64), pierDarkMat);
      bRail.position.set(sx, 0, -0.32);
      backPivot.add(bRail);
    }
    for (let bs = 0; bs < 3; bs += 1) {
      const bSlat = new three.Mesh(new three.BoxGeometry(0.68, 0.032, 0.15), pierWoodMat);
      bSlat.position.set(0, 0.02, -0.14 - bs * 0.2);
      backPivot.add(bSlat);
    }
    const pillow = new three.Mesh(softBox(three, 0.44, 0.09, 0.18, 0.035), boatTrimMat);
    pillow.position.set(0, 0.075, -0.48);
    backPivot.add(pillow);
    beachSpot.add(backPivot);

    const towel = new three.Mesh(softBox(three, 0.58, 0.035, 1.12, 0.012), towelMat);
    towel.position.set(lx, 0.272, 0.62);
    beachSpot.add(towel);
  });

  const cooler = new three.Mesh(
    new three.BoxGeometry(0.74, 0.44, 0.48),
    new three.MeshLambertMaterial({ color: "#EF4444" }),
  );
  cooler.position.set(1.25, 0.22, 0.25);
  beachSpot.add(cooler);
  const coolerLid = new three.Mesh(new three.BoxGeometry(0.78, 0.09, 0.52), boatTrimMat);
  coolerLid.position.set(1.25, 0.48, 0.25);
  beachSpot.add(coolerLid);
  const beachBall = new three.Mesh(
    new three.SphereGeometry(0.24, 10, 8),
    new three.MeshLambertMaterial({ color: "#FACC15" }),
  );
  beachBall.position.set(2.1, 0.24, 0.8);
  beachSpot.add(beachBall);
  balancedGroup.add(beachSpot);
  optimizeStaticSubtree(three, beachSpot, { disposeReplaced: false });

  // High-tier Shoreline Boulders & Colorful Starfish!
  const shoreRockGeo = new three.DodecahedronGeometry(0.58, 0);
  const shoreRockMat = new three.MeshLambertMaterial({ color: "#94A3B8" });
  const rockCoords: ReadonlyArray<[number, number, number]> = [
    [-114.8, 76.0, 1.35], [-104.0, 89.8, 1.0], [114.2, 76.0, 1.25], [104.0, 89.8, 0.94],
    [-114.8, -56.0, 1.28], [114.8, -56.0, 1.18], [-38.0, 90.2, 0.9], [22.5, 90.2, 1.0],
    [-82.5, -74.8, 1.14], [58.0, -74.8, 1.02],
  ];
  const shoreRockInst = new three.InstancedMesh(shoreRockGeo, shoreRockMat, rockCoords.length);
  rockCoords.forEach(([rx, rz, sc], idx) => {
    dummy.position.set(rx, -0.82, rz);
    dummy.rotation.set(idx * 0.4, idx * 1.1, 0);
    dummy.scale.set(sc * 1.2, sc * 0.72, sc);
    dummy.updateMatrix();
    shoreRockInst.setMatrixAt(idx, dummy.matrix);
  });
  shoreRockInst.instanceMatrix.needsUpdate = true;
  enableInstancedFrustumCulling(shoreRockInst);
  highGroup.add(shoreRockInst);

  return {
    bangkaBoat,
    sailBoat,
    lighthouseBeaconPivot,
    lighthouseBeamMat,
    lighthouseLanternMat,
  };
}
