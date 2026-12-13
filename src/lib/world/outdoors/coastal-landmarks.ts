import type * as THREE from "three";
import type { SkyPalette } from "@/lib/world/sky";
import { createWaterBumpTexture } from "@/lib/world/three-graphics";
import {
  createBarkTexture,
  createBeachSandTexture,
  createCloverMeadowTexture,
  createSoftRadialTexture,
  createWaterRippleTexture,
  makeCanvasTexture,
} from "@/lib/world/three-textures";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface CoastalLandmarksHandles {
  groundMesh: THREE.Mesh;
  oceanWaterTex: THREE.CanvasTexture;
  bangkaBoat: THREE.Group;
  sailBoat: THREE.Group;
  lighthouseBeaconPivot: THREE.Group;
  lighthouseBeamMat: THREE.MeshBasicMaterial;
  lighthouseLanternMat: THREE.MeshStandardMaterial;
  seaFoam: THREE.Mesh;
  applyCoastSky: (sky: SkyPalette) => void;
  animateCoast: (
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
  ) => void;
}

/**
 * Builds the layered tropical Philippine island coastline: terraced grassy cliff
 * lip, sandy beach cove, shallow turquoise lagoon, instanced curved coconut palms,
 * offshore striped coastal lighthouse with rotating beam, upgraded wooden pier
 * with moored Philippine Bangka outrigger boat, and tropical beach lounge cove.
 *
 * Every coastal landmark sits strictly outside `OUTDOOR_WORLD_BOUNDS` so walkable
 * movement and hitboxes remain 100% unaffected.
 */
export function buildCoastalLandmarks(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  highGroup: THREE.Group,
  anisotropy: number,
): CoastalLandmarksHandles {
  const dummy = new three.Object3D();

  // 1. Layered Island Base: Clover Meadow Top + Overhanging Turf Lip + Terracotta Cliff + Sand Cove + Ocean
  const grassTex = createCloverMeadowTexture(three, anisotropy);
  const cliffEarthMat = new three.MeshLambertMaterial({ color: "#A47449" });
  const cliffLowerMat = new three.MeshLambertMaterial({ color: "#8C603B" });
  const turfLipMat = new three.MeshLambertMaterial({ color: "#68B55B" });

  const groundMesh = new three.Mesh(
    new three.BoxGeometry(80, 1.0, 60),
    [
      cliffEarthMat,
      cliffEarthMat,
      new three.MeshLambertMaterial({ map: grassTex }),
      cliffEarthMat,
      cliffEarthMat,
      cliffEarthMat,
    ],
  );
  groundMesh.position.set(0, -0.5, 0.5);
  groundMesh.receiveShadow = true;
  groundMesh.userData.isFloor = true;
  parent.add(groundMesh);

  // Subtle rounded grass turf overhang collar around cliff top (adds ACNH silhouette richness)
  const turfCollar = new three.Mesh(new three.BoxGeometry(80.5, 0.22, 60.5), turfLipMat);
  turfCollar.position.set(0, -0.14, 0.5);
  parent.add(turfCollar);

  // Lower rocky earthen bluff terrace stepping down onto the sandy beach
  const bluffTerrace = new three.Mesh(new three.BoxGeometry(81.6, 0.44, 61.6), cliffLowerMat);
  bluffTerrace.position.set(0, -0.78, 0.5);
  parent.add(bluffTerrace);

  // Wide Golden Sandy Beach Shelf + Shallow Turquoise Lagoon Collar + Animated Seafoam + Deep Ocean
  const sandTex = createBeachSandTexture(three, anisotropy);
  const sandRim = new three.Mesh(
    new three.BoxGeometry(86.0, 0.82, 66.0),
    new three.MeshLambertMaterial({ map: sandTex }),
  );
  sandRim.position.set(0, -1.24, 0.5);
  sandRim.receiveShadow = true;
  parent.add(sandRim);

  const seaFoam = new three.Mesh(
    new three.BoxGeometry(87.8, 0.14, 67.8),
    new three.MeshBasicMaterial({
      color: "#E8FAFF",
      transparent: true,
      opacity: 0.72,
    }),
  );
  seaFoam.position.set(0, -1.33, 0.5);
  parent.add(seaFoam);

  const lagoonTex = makeCanvasTexture(
    three,
    128,
    128,
    (ctx) => {
      ctx.filter = "blur(9px)";
      ctx.fillStyle = "rgba(94, 213, 238, 0.72)";
      ctx.beginPath();
      ctx.roundRect(14, 14, 100, 100, 24);
      ctx.fill();
      ctx.filter = "none";
    },
    { mipmaps: false },
  );
  const shallowLagoon = new three.Mesh(
    new three.PlaneGeometry(108, 88),
    new three.MeshBasicMaterial({
      map: lagoonTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  shallowLagoon.rotation.x = -Math.PI / 2;
  shallowLagoon.position.set(0, -1.36, 0.5);
  parent.add(shallowLagoon);

  const oceanWaterTex = createWaterRippleTexture(three, anisotropy);
  const oceanBumpTex = createWaterBumpTexture(three, anisotropy);
  const ocean = new three.Mesh(
    new three.PlaneGeometry(340, 340),
    new three.MeshStandardMaterial({
      map: oceanWaterTex,
      bumpMap: oceanBumpTex,
      bumpScale: 0.09,
      roughness: 0.24,
      metalness: 0.16,
    }),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -1.42;
  parent.add(ocean);

  // Soft sun/moon horizon water sparkle path synced to sky azimuth
  const shimmerTex = createSoftRadialTexture(
    three,
    "rgba(255, 250, 224, 0.72)",
    "rgba(255, 250, 224, 0)",
  );
  const oceanShimmerMat = new three.MeshBasicMaterial({
    map: shimmerTex,
    color: "#FFF6CC",
    transparent: true,
    opacity: 0.32,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  const oceanShimmer = new three.Mesh(new three.PlaneGeometry(28, 66), oceanShimmerMat);
  oceanShimmer.rotation.x = -Math.PI / 2;
  oceanShimmer.position.set(16, -1.39, -54);
  balancedGroup.add(oceanShimmer);

  // 2. Instanced Curved Tropical Coconut Palm Trees (16 coastal palms -> still 3 draw calls!)
  const palmSpecs: ReadonlyArray<{ x: number; z: number; yaw: number; scale: number; yBase: number }> = [
    { x: -41.2, z: 23.5, yaw: 0.4, scale: 1.08, yBase: -0.82 },
    { x: -37.8, z: 31.6, yaw: 1.1, scale: 1.14, yBase: -0.82 },
    { x: -24.0, z: 31.8, yaw: 1.5, scale: 1.02, yBase: -0.82 },
    { x: -11.5, z: 32.0, yaw: 1.4, scale: 1.06, yBase: -0.82 },
    { x: 0.5, z: 32.0, yaw: 1.7, scale: 1.04, yBase: -0.82 },
    { x: 12.2, z: 31.8, yaw: 1.9, scale: 1.1, yBase: -0.82 },
    { x: 34.5, z: 31.4, yaw: 2.3, scale: 1.12, yBase: -0.82 },
    { x: 41.4, z: 22.0, yaw: 2.7, scale: 1.04, yBase: -0.82 },
    { x: 41.4, z: 6.0, yaw: 3.0, scale: 1.02, yBase: -0.82 },
    { x: 41.4, z: -10.0, yaw: 3.3, scale: 1.06, yBase: -0.82 },
    { x: 40.8, z: -25.0, yaw: 3.9, scale: 1.08, yBase: -0.82 },
    { x: 28.0, z: -30.8, yaw: 4.5, scale: 1.0, yBase: -0.82 },
    { x: -28.0, z: -30.8, yaw: -1.3, scale: 1.02, yBase: -0.82 },
    { x: -40.8, z: -25.0, yaw: -0.5, scale: 1.08, yBase: -0.82 },
    { x: -41.4, z: -9.5, yaw: -0.1, scale: 1.02, yBase: -0.82 },
    { x: -41.4, z: 6.5, yaw: 0.2, scale: 1.04, yBase: -0.82 },
  ];

  const palmBarkMat = new three.MeshLambertMaterial({
    map: createBarkTexture(three, anisotropy),
    color: "#B68C63",
  });
  const palmSegGeo = new three.CylinderGeometry(0.16, 0.21, 1.08, 7);
  const palmTrunkInst = new three.InstancedMesh(palmSegGeo, palmBarkMat, palmSpecs.length * 4);
  palmTrunkInst.castShadow = true;

  const palmFrondGeo = new three.BoxGeometry(0.38, 0.06, 1.75);
  const palmFrondMat = new three.MeshLambertMaterial({ color: "#4CAF50" });
  const palmFrondInst = new three.InstancedMesh(palmFrondGeo, palmFrondMat, palmSpecs.length * 6);
  palmFrondInst.castShadow = true;

  const coconutGeo = new three.SphereGeometry(0.16, 7, 6);
  const coconutMat = new three.MeshLambertMaterial({ color: "#6D4C2F" });
  const coconutInst = new three.InstancedMesh(coconutGeo, coconutMat, palmSpecs.length * 3);

  interface PalmFrondMeta {
    x: number;
    y: number;
    z: number;
    yaw: number;
    scale: number;
    phase: number;
  }
  const palmFrondMeta: PalmFrondMeta[] = [];

  let segIdx = 0;
  let frondIdx = 0;
  let nutIdx = 0;
  palmSpecs.forEach((p, pIdx) => {
    const dxDir = Math.cos(p.yaw);
    const dzDir = Math.sin(p.yaw);
    let topX = p.x;
    let topY = p.yBase;
    let topZ = p.z;
    for (let s = 0; s < 4; s += 1) {
      const lean = (s + 0.5) * 0.22 * p.scale;
      const sx = p.x + dxDir * lean * (s * 0.42);
      const sy = p.yBase + (s + 0.5) * 0.92 * p.scale;
      const sz = p.z + dzDir * lean * (s * 0.42);
      const shrink = 1 - s * 0.14;
      dummy.position.set(sx, sy, sz);
      dummy.rotation.set(dzDir * (0.08 + s * 0.07), 0, -dxDir * (0.08 + s * 0.07));
      dummy.scale.set(p.scale * shrink, p.scale, p.scale * shrink);
      dummy.updateMatrix();
      palmTrunkInst.setMatrixAt(segIdx, dummy.matrix);
      segIdx += 1;
      if (s === 3) {
        topX = sx + dxDir * 0.22 * p.scale;
        topY = sy + 0.46 * p.scale;
        topZ = sz + dzDir * 0.22 * p.scale;
      }
    }
    for (let c = 0; c < 3; c += 1) {
      const ca = (Math.PI * 2 * c) / 3 + p.yaw;
      dummy.position.set(
        topX + Math.cos(ca) * 0.22 * p.scale,
        topY - 0.16 * p.scale,
        topZ + Math.sin(ca) * 0.22 * p.scale,
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      coconutInst.setMatrixAt(nutIdx, dummy.matrix);
      nutIdx += 1;
    }
    for (let f = 0; f < 6; f += 1) {
      const fa = (Math.PI * 2 * f) / 6 + p.yaw;
      const fx = topX + Math.sin(fa) * 0.82 * p.scale;
      const fy = topY + 0.08 * p.scale;
      const fz = topZ + Math.cos(fa) * 0.82 * p.scale;
      palmFrondMeta.push({ x: fx, y: fy, z: fz, yaw: fa, scale: p.scale, phase: pIdx * 0.7 + f * 0.45 });
      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(0.32, fa, 0);
      dummy.scale.set(p.scale, p.scale, p.scale);
      dummy.updateMatrix();
      palmFrondInst.setMatrixAt(frondIdx, dummy.matrix);
      frondIdx += 1;
    }
  });
  palmTrunkInst.instanceMatrix.needsUpdate = true;
  palmFrondInst.instanceMatrix.needsUpdate = true;
  coconutInst.instanceMatrix.needsUpdate = true;
  parent.add(palmTrunkInst, palmFrondInst, coconutInst);

  // 3. Iconic Red-and-White Striped Coastal Lighthouse on Offshore Rocky Islet!
  const lhGroup = new three.Group();
  lhGroup.position.set(48.5, -1.42, -24.5);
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
    transparent: true,
    opacity: 0,
    blending: three.AdditiveBlending,
    depthWrite: false,
    side: three.DoubleSide,
  });
  const beamGeo = new three.ConeGeometry(1.85, 14.5, 12, 1, true);
  for (const dir of [-1, 1]) {
    const beam = new three.Mesh(beamGeo, lighthouseBeamMat);
    beam.rotation.z = dir * (Math.PI / 2);
    beam.position.x = dir * 7.6;
    lighthouseBeaconPivot.add(beam);
  }
  lhGroup.add(lighthouseBeaconPivot);
  parent.add(lhGroup);

  // 4. Upgraded Wooden Seaside Pier + Crates + Life Ring + Moored Philippine Bangka!
  const pierWoodMat = new three.MeshLambertMaterial({ color: "#C28D5A" });
  const pierDarkMat = new three.MeshLambertMaterial({ color: "#7C4D2B" });
  const ropeMat = new three.MeshLambertMaterial({ color: "#E6C79C" });
  const pierGroup = new three.Group();
  pierGroup.position.set(20.5, -0.78, 32.0);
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

  // Moored Philippine Bangka (Colorful Painted Outrigger Boat with Twin Bamboo Katig!)
  const bangkaBoat = new three.Group();
  bangkaBoat.position.set(25.0, -1.26, 36.6);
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

  // Distant Gliding Sailboat Along Far Sea Horizon (Balanced/High)
  const sailBoat = new three.Group();
  sailBoat.position.set(-38, -1.24, 44);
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

  // 5. Upgraded Tropical Beach Lounge Cove (Umbrella, Twin Sun Loungers, Towels, Cooler, Beach Ball)
  const beachSpot = new three.Group();
  beachSpot.position.set(-26.5, -0.82, 31.6);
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
  for (let i = 0; i < 2; i += 1) {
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
      new three.MeshLambertMaterial({ color: towelCols[i] }),
    );
    towel.position.set(lx, 0.25, 0.62);
    beachSpot.add(towel);
  }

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

  // High-tier Shoreline Boulders & Colorful Starfish!
  const shoreRockGeo = new three.DodecahedronGeometry(0.58, 0);
  const shoreRockMat = new three.MeshLambertMaterial({ color: "#94A3B8" });
  const rockCoords: ReadonlyArray<[number, number, number]> = [
    [-41.8, 27.2, 1.3], [-38.5, 32.2, 0.96], [41.2, 27.8, 1.2], [38.2, 32.2, 0.88],
    [-41.8, -20.0, 1.22], [41.8, -19.5, 1.12], [-14.0, 32.4, 0.85], [8.5, 32.4, 0.96],
    [-31.5, -31.2, 1.1], [21.0, -31.2, 0.98],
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
  highGroup.add(shoreRockInst);

  // 7. Three Soaring Coastal Seagulls with Articulated Flapping Wings (Balanced/High)
  const gullBodyGeo = new three.SphereGeometry(0.14, 7, 6);
  const gullWingGeo = new three.BoxGeometry(0.54, 0.035, 0.18);
  const gullMat = new three.MeshLambertMaterial({ color: "#FFFDF9" });
  const gullTipMat = new three.MeshLambertMaterial({ color: "#475569" });
  const gullBeakMat = new three.MeshLambertMaterial({ color: "#F59E0B" });
  const gullBeakGeo = new three.ConeGeometry(0.035, 0.12, 5);
  const gulls: Array<{
    root: THREE.Group;
    leftWing: THREE.Group;
    rightWing: THREE.Group;
    cx: number;
    cz: number;
    radius: number;
    alt: number;
    speed: number;
    phase: number;
  }> = [];

  for (const [cx, cz, radius, alt, speed, phase] of [
    [38, -20, 12.5, 10.2, 0.4, 0.0],
    [-30, 22, 14.0, 11.4, 0.34, 2.2],
    [6, -28, 16.5, 12.2, 0.3, 4.4],
  ] as const) {
    const gRoot = new three.Group();
    const body = new three.Mesh(gullBodyGeo, gullMat);
    body.scale.set(0.85, 0.65, 1.9);
    gRoot.add(body);
    const beak = new three.Mesh(gullBeakGeo, gullBeakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.z = 0.28;
    gRoot.add(beak);

    const makeWing = (dir: -1 | 1) => {
      const wp = new three.Group();
      wp.position.set(dir * 0.08, 0.02, 0);
      const inner = new three.Mesh(gullWingGeo, gullMat);
      inner.position.x = dir * 0.26;
      wp.add(inner);
      const tip = new three.Mesh(gullWingGeo, gullTipMat);
      tip.scale.set(0.38, 0.9, 0.78);
      tip.position.set(dir * 0.56, 0, -0.02);
      wp.add(tip);
      gRoot.add(wp);
      return wp;
    };
    const leftWing = makeWing(-1);
    const rightWing = makeWing(1);
    balancedGroup.add(gRoot);
    gulls.push({ root: gRoot, leftWing, rightWing, cx, cz, radius, alt, speed, phase });
  }

  function applyCoastSky(sky: SkyPalette) {
    oceanShimmerMat.color.set(
      sky.isNight
        ? "#93C5FD"
        : sky.phase === "uwian"
          ? "#FDBA74"
          : sky.phase === "dawn"
            ? "#FDE68A"
            : "#FFFDF5",
    );
    oceanShimmerMat.opacity = sky.isNight ? 0.22 : sky.phase === "uwian" ? 0.44 : 0.3;
    oceanShimmer.position.x = sky.sunPos[0] * 1.45;
  }

  function animateCoast(
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
  ) {
    if (reducedMotion || quality === "eco") return;
    oceanWaterTex.offset.x = (oceanWaterTex.offset.x + dt * 0.032) % 1;
    oceanWaterTex.offset.y = (oceanWaterTex.offset.y + dt * 0.014) % 1;
    oceanBumpTex.offset.x = (oceanBumpTex.offset.x - dt * 0.024) % 1;
    oceanBumpTex.offset.y = (oceanBumpTex.offset.y + dt * 0.018) % 1;
    oceanShimmer.scale.x = 1 + Math.sin(nowSec * 1.8) * 0.1;

    // Gentle tropical breeze swaying all 12 coconut palm crowns
    for (let i = 0; i < palmFrondMeta.length; i += 1) {
      const m = palmFrondMeta[i]!;
      const sway = Math.sin(nowSec * 1.65 + m.phase) * 0.085;
      dummy.position.set(m.x, m.y + sway * 0.18, m.z);
      dummy.rotation.set(0.32 + sway, m.yaw, sway * 0.45);
      dummy.scale.setScalar(m.scale);
      dummy.updateMatrix();
      palmFrondInst.setMatrixAt(i, dummy.matrix);
    }
    palmFrondInst.instanceMatrix.needsUpdate = true;

    // Soaring coastal seagulls gliding & flapping over the tropical lagoon
    for (const g of gulls) {
      const a = nowSec * g.speed + g.phase;
      const gx = g.cx + Math.cos(a) * g.radius;
      const gz = g.cz + Math.sin(a) * g.radius;
      const gy = g.alt + Math.sin(nowSec * 1.2 + g.phase) * 0.45;
      g.root.position.set(gx, gy, gz);
      g.root.rotation.y = -a;
      g.root.rotation.z = -0.18;
      // Alternating calm glide & rhythmic wing flaps
      const flapCycle = Math.sin(nowSec * 0.55 + g.phase) > -0.15 ? Math.sin(nowSec * 6.8 + g.phase) * 0.45 : 0.12;
      g.leftWing.rotation.z = flapCycle;
      g.rightWing.rotation.z = -flapCycle;
    }
  }

  return {
    groundMesh,
    oceanWaterTex,
    bangkaBoat,
    sailBoat,
    lighthouseBeaconPivot,
    lighthouseBeamMat,
    lighthouseLanternMat,
    seaFoam,
    applyCoastSky,
    animateCoast,
  };
}
