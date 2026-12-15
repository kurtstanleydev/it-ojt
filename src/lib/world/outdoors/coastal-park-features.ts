import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";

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
    new three.MeshBasicMaterial({
      color: "#E8FAFF",
      transparent: true,
      opacity: 0.65,
      side: three.DoubleSide,
      depthWrite: false,
    }),
  );
  lhFoam.rotation.x = -Math.PI / 2;
  lhFoam.position.y = 0.08;
  lhGroup.add(lhFoam);

  // Striped tapered lighthouse tower (5 alternating bands)
  const lhBands: ReadonlyArray<[number, number, number, boolean]> = [
    [1.18, 1.38, 1.5, false],
    [1.02, 1.18, 1.4, true],
    [0.88, 1.02, 1.4, false],
    [0.76, 0.88, 1.4, true],
    [0.66, 0.76, 1.2, false],
  ];
  let lhY = 1.42;
  for (const [rTop, rBot, h, isRed] of lhBands) {
    const seg = new three.Mesh(
      new three.CylinderGeometry(rTop, rBot, h, 14),
      isRed ? lhRedMat : lhWhiteMat,
    );
    seg.position.y = lhY + h * 0.5;
    lhGroup.add(seg);
    lhY += h;
  }

  // Gallery catwalk deck + glowing lantern room + crimson cupola dome
  const lhGallery = new three.Mesh(new three.CylinderGeometry(1.06, 0.92, 0.22, 14), lhIronMat);
  lhGallery.position.y = lhY + 0.1;
  lhGroup.add(lhGallery);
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
  const lhRoof = new three.Mesh(new three.ConeGeometry(0.84, 0.86, 12), lhRedMat);
  lhRoof.position.y = lhY + 1.54;
  lhGroup.add(lhRoof);
  const lhSpire = new three.Mesh(new three.CylinderGeometry(0.03, 0.04, 0.58, 6), lhIronMat);
  lhSpire.position.y = lhY + 2.15;
  lhGroup.add(lhSpire);

  // Cute keeper's red-roofed cottage beside tower
  const keeperHut = new three.Mesh(new three.BoxGeometry(1.7, 1.15, 1.5), lhWhiteMat);
  keeperHut.position.set(-1.55, 1.98, 0.75);
  lhGroup.add(keeperHut);
  const keeperRoof = new three.Mesh(new three.ConeGeometry(1.45, 0.75, 4), lhRedMat);
  keeperRoof.rotation.y = Math.PI / 4;
  keeperRoof.position.set(-1.55, 2.92, 0.75);
  lhGroup.add(keeperRoof);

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
  plankInst.computeBoundingSphere();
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

  // Moored Philippine Bangka (Colorful Painted Outrigger Boat with Twin Bamboo Katig!)
  const bangkaBoat = new three.Group();
  bangkaBoat.position.set(59.0, -1.26, 94.0);
  bangkaBoat.rotation.y = -0.35;
  const boatBlueMat = new three.MeshLambertMaterial({ color: "#0284C7" });
  const boatAccentMat = new three.MeshLambertMaterial({ color: "#F97316" });
  const boatTrimMat = new three.MeshLambertMaterial({ color: "#FFF8EC" });
  const bambooMat = new three.MeshLambertMaterial({ color: "#D6B26B" });

  const boatHull = new three.Mesh(new three.CylinderGeometry(0.62, 0.46, 3.1, 12), boatBlueMat);
  boatHull.rotation.x = Math.PI / 2;
  boatHull.scale.set(1.0, 1.0, 0.44);
  bangkaBoat.add(boatHull);
  const boatStripe = new three.Mesh(new three.TorusGeometry(0.95, 0.06, 7, 16), boatAccentMat);
  boatStripe.rotation.x = Math.PI / 2;
  boatStripe.scale.set(0.66, 1.62, 1);
  boatStripe.position.y = 0.24;
  bangkaBoat.add(boatStripe);
  for (const bz of [-0.55, 0.55]) {
    const bench = new three.Mesh(new three.BoxGeometry(1.02, 0.08, 0.32), pierWoodMat);
    bench.position.set(0, 0.18, bz);
    bangkaBoat.add(bench);
    // Transverse bamboo outrigger cross-beams
    const crossBeam = new three.Mesh(new three.CylinderGeometry(0.04, 0.04, 3.1, 6), bambooMat);
    crossBeam.rotation.z = Math.PI / 2;
    crossBeam.position.set(0, 0.22, bz);
    bangkaBoat.add(crossBeam);
  }
  // Twin curved bamboo outrigger pontoons (katig)
  for (const kx of [-1.52, 1.52]) {
    const katig = new three.Mesh(new three.CylinderGeometry(0.065, 0.065, 2.75, 7), bambooMat);
    katig.rotation.x = Math.PI / 2;
    katig.position.set(kx, 0.04, 0);
    bangkaBoat.add(katig);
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

  // 5. Upgraded Tropical Beach Lounge Cove (Umbrella, Twin Sun Loungers, Towels, Cooler, Beach Ball)
  const beachSpot = new three.Group();
  beachSpot.position.set(-72.0, -0.82, 89.0);
  const umbPole = new three.Mesh(new three.CylinderGeometry(0.045, 0.045, 2.25, 8), ropeMat);
  umbPole.position.y = 1.04;
  umbPole.rotation.z = 0.14;
  beachSpot.add(umbPole);
  const umbCanopy = new three.Mesh(
    new three.ConeGeometry(1.5, 0.54, 12),
    new three.MeshLambertMaterial({ color: "#0EA5E9" }),
  );
  umbCanopy.position.set(-0.15, 2.08, 0);
  umbCanopy.rotation.z = 0.14;
  beachSpot.add(umbCanopy);
  const umbRing = new three.Mesh(
    new three.CylinderGeometry(1.48, 1.48, 0.12, 12, 1, true),
    boatTrimMat,
  );
  umbRing.position.set(-0.12, 1.78, 0);
  umbRing.rotation.z = 0.14;
  beachSpot.add(umbRing);

  // Twin Slatted Sun Loungers with Coral & Mint Towels
  const towelCols = ["#FB7185", "#34D399"] as const;
  towelCols.forEach((towelColor, i) => {
    const lx = -1.6 + i * 1.45;
    const lounger = new three.Mesh(new three.BoxGeometry(0.76, 0.12, 1.56), pierWoodMat);
    lounger.position.set(lx, 0.18, 0.62);
    beachSpot.add(lounger);
    const back = new three.Mesh(new three.BoxGeometry(0.76, 0.1, 0.56), pierWoodMat);
    back.position.set(lx, 0.38, -0.26);
    back.rotation.x = 0.55;
    beachSpot.add(back);
    const towel = new three.Mesh(
      new three.BoxGeometry(0.62, 0.04, 1.24),
      new three.MeshLambertMaterial({ color: towelColor }),
    );
    towel.position.set(lx, 0.25, 0.62);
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
  shoreRockInst.frustumCulled = false;
  rockCoords.forEach(([rx, rz, sc], idx) => {
    dummy.position.set(rx, -0.82, rz);
    dummy.rotation.set(idx * 0.4, idx * 1.1, 0);
    dummy.scale.set(sc * 1.2, sc * 0.72, sc);
    dummy.updateMatrix();
    shoreRockInst.setMatrixAt(idx, dummy.matrix);
  });
  shoreRockInst.instanceMatrix.needsUpdate = true;
  highGroup.add(shoreRockInst);

  return {
    bangkaBoat,
    sailBoat,
    lighthouseBeaconPivot,
    lighthouseBeamMat,
    lighthouseLanternMat,
  };
}
