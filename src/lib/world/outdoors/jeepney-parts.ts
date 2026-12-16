import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";

/** Extrudes a 2D `[x, y]` silhouette along Z centered at `Z = 0` (Jeepney native axes). */
export function extrudeSideProfileZ(
  three: typeof THREE,
  points: ReadonlyArray<readonly [number, number]>,
  widthZ: number,
  bevel = 0.024,
): THREE.BufferGeometry {
  const shape = new three.Shape();
  points.forEach(([px, py], i) => {
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  });
  shape.closePath();
  const depth = Math.max(0.02, widthZ - bevel * 2);
  const geo = new three.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

export interface JeepneyPartMaterials {
  readonly chromeMat: THREE.Material;
  readonly hoodMat: THREE.Material;
  readonly stripeMat: THREE.Material;
  readonly tireMat: THREE.Material;
  readonly glassMat: THREE.Material;
  readonly grilleMat: THREE.Material;
  readonly placardMat: THREE.Material;
  readonly headlightMat: THREE.Material;
  readonly taillightMat: THREE.Material;
  readonly skinMat: THREE.Material;
  readonly driverShirtMat: THREE.Material;
  readonly driverCapMat: THREE.Material;
  readonly sampaguitaMat: THREE.Material;
}

/**
 * Adds sculpted Sarao/Patok hood, arched front fenders, whip antennas, stainless bullbar,
 * rearing chrome Mustang hood horses, quad headlights, crowned roof + open tubular luggage rack,
 * split windshield + sun visor, mirrors, driver & illuminated route placards onto `bodyPivot`.
 */
export function buildJeepneyFrontAndRoof(
  three: typeof THREE,
  bodyPivot: THREE.Group,
  m: JeepneyPartMaterials,
): void {
  const {
    chromeMat, hoodMat, stripeMat, tireMat, glassMat, grilleMat, placardMat,
    headlightMat, taillightMat, skinMat, driverShirtMat, driverCapMat, sampaguitaMat,
  } = m;

  // 1. Sculpted Tapered Sarao Hood, Speed-Stripe Band, Hood Air-Scoop & Arched Front Fenders
  const sculptedHood = new three.Mesh(
    extrudeSideProfileZ(
      three,
      [[-2.14, 0.44], [-2.14, 0.98], [-1.96, 1.07], [-0.92, 1.15], [-0.92, 0.44]],
      1.26,
      0.036,
    ),
    hoodMat,
  );
  sculptedHood.castShadow = true;
  bodyPivot.add(sculptedHood);

  const hoodStripe = new three.Mesh(
    extrudeSideProfileZ(
      three,
      [[-2.16, 0.76], [-2.16, 0.9], [-0.91, 0.96], [-0.91, 0.82]],
      1.31,
      0.012,
    ),
    stripeMat,
  );
  bodyPivot.add(hoodStripe);

  const hoodScoop = new three.Mesh(
    extrudeSideProfileZ(
      three,
      [[-1.68, 1.07], [-1.58, 1.16], [-1.14, 1.17], [-1.14, 1.12]],
      0.42,
      0.016,
    ),
    stripeMat,
  );
  bodyPivot.add(hoodScoop);

  const frontFenderGeo = extrudeSideProfileZ(
    three,
    [
      [-2.06, 0.44], [-1.92, 0.78], [-1.44, 0.88], [-1.02, 0.78],
      [-0.92, 0.4], [-1.06, 0.4], [-1.15, 0.68], [-1.44, 0.75],
      [-1.78, 0.68], [-1.93, 0.44],
    ],
    0.28,
    0.016,
  );
  for (const sz of [-1, 1] as const) {
    const fender = new three.Mesh(frontFenderGeo, chromeMat);
    fender.position.z = sz * 0.73;
    bodyPivot.add(fender);

    // Flared parabolic front wheel-well rubber lip
    const frontArchLip = new three.Mesh(
      new three.TorusGeometry(0.41, 0.024, 5, 12, Math.PI),
      tireMat,
    );
    frontArchLip.position.set(-1.44, 0.36, sz * 0.86);
    bodyPivot.add(frontArchLip);

    // Hood side cooling louver slats (5 angled Sarao engine bay vents per side)
    for (let lv = 0; lv < 5; lv += 1) {
      const lx = -1.78 + lv * 0.13;
      const louver = new three.Mesh(new three.BoxGeometry(0.032, 0.19, 0.028), chromeMat);
      louver.position.set(lx, 0.85, sz * 0.655);
      louver.rotation.z = 0.2;
      bodyPivot.add(louver);
    }

    // Classic curved chrome whip antennas sweeping sleekly from front fender corners (clear of placard!)
    const whip = new three.Mesh(new three.CylinderGeometry(0.008, 0.013, 1.12, 5), chromeMat);
    whip.position.set(-2.02, 1.32, sz * 0.78);
    whip.rotation.z = -0.15;
    bodyPivot.add(whip);
    const whipTip = new three.Mesh(new three.SphereGeometry(0.022, 6, 5), stripeMat);
    whipTip.position.set(-1.93, 1.87, sz * 0.78);
    bodyPivot.add(whipTip);
  }

  // 2. Crowned Stainless Roof + Triple Roof-Brow Air Horns + Open Tubular Luggage Rack & Grab Bars
  const crownedRoof = new three.Mesh(
    extrudeSideProfileZ(
      three,
      [[-1.06, 1.9], [-0.94, 2.02], [1.88, 2.02], [2.0, 1.9], [1.96, 1.88], [-1.02, 1.88]],
      1.64,
      0.024,
    ),
    chromeMat,
  );
  bodyPivot.add(crownedRoof);

  // Triple staggered chrome roof-brow trumpet air horns above windshield sun visor
  for (const [hz, len] of [[-0.48, 0.3], [0, 0.38], [0.48, 0.3]] as const) {
    const hornTube = new three.Mesh(new three.CylinderGeometry(0.015, 0.02, len, 6), chromeMat);
    hornTube.rotation.z = Math.PI / 2;
    hornTube.position.set(-1.02 - len * 0.35, 1.99, hz);
    bodyPivot.add(hornTube);
    const hornBell = new three.Mesh(new three.ConeGeometry(0.048, 0.12, 8), chromeMat);
    hornBell.rotation.z = -Math.PI / 2;
    hornBell.position.set(-1.05 - len * 0.85, 1.99, hz);
    bodyPivot.add(hornBell);
  }

  for (const rz of [-0.62, 0.62]) {
    const sideRail = new three.Mesh(new three.CylinderGeometry(0.022, 0.022, 2.38, 6), chromeMat);
    sideRail.rotation.z = Math.PI / 2;
    sideRail.position.set(0.56, 2.13, rz);
    bodyPivot.add(sideRail);
    for (const fx of [-0.56, 0.56, 1.68]) {
      const foot = new three.Mesh(new three.CylinderGeometry(0.018, 0.022, 0.14, 5), chromeMat);
      foot.position.set(fx, 2.06, rz);
      bodyPivot.add(foot);
    }
  }
  for (const rx of [-0.62, 0.16, 0.96, 1.74]) {
    const crossRail = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 1.24, 6), chromeMat);
    crossRail.rotation.x = Math.PI / 2;
    crossRail.position.set(rx, 2.12, 0);
    bodyPivot.add(crossRail);
  }

  for (const rz of [-0.32, 0.32]) {
    const grabBar = new three.Mesh(new three.CylinderGeometry(0.02, 0.02, 2.32, 6), chromeMat);
    grabBar.rotation.z = Math.PI / 2;
    grabBar.position.set(0.65, 1.82, rz);
    bodyPivot.add(grabBar);
    for (const sx of [0.1, 0.95]) {
      const strap = new three.Mesh(new three.TorusGeometry(0.055, 0.012, 5, 10), stripeMat);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(sx, 1.74, rz);
      bodyPivot.add(strap);
    }
  }
  const cabinLightStrip = new three.Mesh(new three.BoxGeometry(2.05, 0.04, 0.14), headlightMat);
  cabinLightStrip.position.set(0.65, 1.86, 0);
  bodyPivot.add(cabinLightStrip);

  for (const [px, pz] of [
    [-0.94, -0.72], [-0.94, 0.72], [-0.12, -0.72], [-0.12, 0.72],
    [0.86, -0.72], [0.86, 0.72], [1.86, -0.72], [1.86, 0.72],
  ] as const) {
    const pillar = new three.Mesh(new three.CylinderGeometry(0.036, 0.036, 0.78, 6), chromeMat);
    pillar.position.set(px, 1.52, pz);
    bodyPivot.add(pillar);
  }

  // 3. Split Windshield, Stainless Sun Visor ("Eyebrow"), Side Mirrors, Sampaguita & Driver
  const jWindshield = new three.Mesh(new three.BoxGeometry(0.05, 0.62, 1.38), glassMat);
  jWindshield.position.set(-0.92, 1.54, 0);
  jWindshield.rotation.z = 0.12;
  bodyPivot.add(jWindshield);
  const centerMullion = new three.Mesh(new three.BoxGeometry(0.07, 0.64, 0.045), chromeMat);
  centerMullion.position.set(-0.92, 1.54, 0);
  centerMullion.rotation.z = 0.12;
  bodyPivot.add(centerMullion);

  const sunVisor = new three.Mesh(softBox(three, 0.36, 0.055, 1.58, 0.015), chromeMat);
  sunVisor.position.set(-1.14, 1.86, 0);
  sunVisor.rotation.z = 0.24;
  bodyPivot.add(sunVisor);

  for (const sz of [-1, 1] as const) {
    const bracket = new three.Mesh(new three.CylinderGeometry(0.014, 0.014, 0.24, 5), chromeMat);
    bracket.rotation.x = Math.PI / 2;
    bracket.position.set(-0.94, 1.58, sz * 0.84);
    bodyPivot.add(bracket);
    const mirrorHead = new three.Mesh(softBox(three, 0.05, 0.22, 0.12, 0.012), chromeMat);
    mirrorHead.position.set(-0.94, 1.56, sz * 0.94);
    bodyPivot.add(mirrorHead);
  }

  // Interior rearview mirror + hanging multi-bead sampaguita garland & charm
  const rearMirror = new three.Mesh(softBox(three, 0.036, 0.075, 0.24, 0.01), driverCapMat);
  rearMirror.position.set(-0.83, 1.72, 0);
  bodyPivot.add(rearMirror);
  const mirrorStem = new three.Mesh(new three.CylinderGeometry(0.01, 0.01, 0.12, 5), chromeMat);
  mirrorStem.position.set(-0.85, 1.79, 0);
  bodyPivot.add(mirrorStem);
  const garland = new three.Mesh(new three.TorusGeometry(0.068, 0.018, 5, 10), sampaguitaMat);
  garland.rotation.y = Math.PI / 2;
  garland.position.set(-0.83, 1.62, 0);
  bodyPivot.add(garland);
  const charmTassel = new three.Mesh(new three.ConeGeometry(0.022, 0.06, 6), stripeMat);
  charmTassel.position.set(-0.83, 1.53, 0);
  bodyPivot.add(charmTassel);

  const steeringWheel = new three.Mesh(new three.TorusGeometry(0.16, 0.022, 6, 12), driverCapMat);
  steeringWheel.rotation.y = Math.PI / 2;
  steeringWheel.rotation.x = 0.45;
  steeringWheel.position.set(-0.74, 1.18, -0.34);
  bodyPivot.add(steeringWheel);
  const driverHead = new three.Mesh(new three.SphereGeometry(0.155, 9, 8), skinMat);
  driverHead.position.set(-0.48, 1.54, -0.34);
  bodyPivot.add(driverHead);
  const driverCap = new three.Mesh(new three.CylinderGeometry(0.16, 0.16, 0.075, 10), driverCapMat);
  driverCap.position.set(-0.48, 1.64, -0.34);
  bodyPivot.add(driverCap);
  const driverBrim = new three.Mesh(new three.BoxGeometry(0.14, 0.022, 0.18), driverCapMat);
  driverBrim.position.set(-0.6, 1.61, -0.34);
  bodyPivot.add(driverBrim);
  const driverTorso = new three.Mesh(softBox(three, 0.28, 0.42, 0.38, 0.045), driverShirtMat);
  driverTorso.position.set(-0.48, 1.24, -0.34);
  bodyPivot.add(driverTorso);

  // 4. Illuminated Single-Draw Windshield Placard & Roof Lightbox (shared placardMat!)
  const frontPlacardHousing = new three.Mesh(softBox(three, 0.055, 0.33, 0.96, 0.014), chromeMat);
  frontPlacardHousing.position.set(-0.97, 1.36, 0.18);
  bodyPivot.add(frontPlacardHousing);
  const frontPlacardFace = new three.Mesh(new three.PlaneGeometry(0.92, 0.3), placardMat);
  frontPlacardFace.rotation.y = -Math.PI / 2;
  frontPlacardFace.position.set(-1.005, 1.36, 0.18);
  bodyPivot.add(frontPlacardFace);

  const roofLightboxHousing = new three.Mesh(softBox(three, 0.14, 0.34, 1.28, 0.024), hoodMat);
  roofLightboxHousing.position.set(-1.02, 2.12, 0);
  roofLightboxHousing.castShadow = true;
  bodyPivot.add(roofLightboxHousing);
  const roofLightboxFace = new three.Mesh(new three.PlaneGeometry(1.22, 0.3), placardMat);
  roofLightboxFace.rotation.y = -Math.PI / 2;
  roofLightboxFace.position.set(-1.096, 2.12, 0);
  bodyPivot.add(roofLightboxFace);

  // 5. Slatted Radiator Grille (proud of -2.176 beveled hood nose!), Bullbar, Rearing Horses & Quad Headlights
  const grilleFace = new three.Mesh(new three.PlaneGeometry(1.04, 0.44), grilleMat);
  grilleFace.rotation.y = -Math.PI / 2;
  grilleFace.position.set(-2.184, 0.72, 0);
  bodyPivot.add(grilleFace);

  const jBumper = new three.Mesh(softBox(three, 0.2, 0.18, 1.6, 0.03), chromeMat);
  jBumper.position.set(-2.24, 0.4, 0);
  bodyPivot.add(jBumper);
  const bullbarTop = new three.Mesh(new three.CylinderGeometry(0.024, 0.024, 1.28, 6), chromeMat);
  bullbarTop.rotation.x = Math.PI / 2;
  bullbarTop.position.set(-2.31, 0.72, 0);
  bodyPivot.add(bullbarTop);
  for (const bz of [-0.46, 0.46]) {
    const upright = new three.Mesh(new three.CylinderGeometry(0.026, 0.028, 0.36, 6), chromeMat);
    upright.position.set(-2.31, 0.55, bz);
    bodyPivot.add(upright);
  }

  const horseGeo = extrudeSideProfileZ(
    three,
    [
      [-0.16, 0], [-0.09, 0.11], [-0.16, 0.22], [-0.1, 0.3], [-0.02, 0.32],
      [0.05, 0.24], [0.14, 0.19], [0.19, 0.07], [0.12, 0], [0.04, 0.09],
      [-0.02, 0.09], [-0.07, 0],
    ],
    0.046,
    0.008,
  );
  for (const hz of [-0.23, 0.23]) {
    const pedestal = new three.Mesh(softBox(three, 0.32, 0.055, 0.085, 0.012), stripeMat);
    pedestal.position.set(-1.86, 1.09, hz);
    bodyPivot.add(pedestal);
    const horse = new three.Mesh(horseGeo, chromeMat);
    horse.position.set(-1.86, 1.12, hz);
    bodyPivot.add(horse);
  }
  // Center winged chrome Sarao hood eagle/crest ornament
  const eagleBase = new three.Mesh(softBox(three, 0.18, 0.045, 0.08, 0.01), chromeMat);
  eagleBase.position.set(-2.02, 1.08, 0);
  bodyPivot.add(eagleBase);
  for (const wz of [-1, 1] as const) {
    const wing = new three.Mesh(softBox(three, 0.14, 0.026, 0.16, 0.008), chromeMat);
    wing.position.set(-2.0, 1.13, wz * 0.08);
    wing.rotation.set(wz * -0.42, wz * 0.34, -0.22);
    bodyPivot.add(wing);
  }

  for (const fz of [-0.64, 0.64]) {
    const fogBezel = new three.Mesh(new three.CylinderGeometry(0.068, 0.068, 0.07, 8), chromeMat);
    fogBezel.rotation.z = Math.PI / 2;
    fogBezel.position.set(-2.29, 0.46, fz);
    bodyPivot.add(fogBezel);
    const fogLens = new three.Mesh(new three.CylinderGeometry(0.052, 0.052, 0.082, 8), stripeMat);
    fogLens.rotation.z = Math.PI / 2;
    fogLens.position.set(-2.3, 0.46, fz);
    bodyPivot.add(fogLens);
  }
  for (const hz of [-0.52, -0.35, 0.35, 0.52]) {
    const bezel = new three.Mesh(new three.CylinderGeometry(0.095, 0.098, 0.075, 10), chromeMat);
    bezel.rotation.z = Math.PI / 2;
    bezel.position.set(-2.18, 0.74, hz);
    bodyPivot.add(bezel);
    const hl = new three.Mesh(new three.CylinderGeometry(0.076, 0.076, 0.09, 10), headlightMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(-2.19, 0.74, hz);
    bodyPivot.add(hl);
  }
  for (const hz of [-0.56, 0.56]) {
    const tl = new three.Mesh(softBox(three, 0.07, 0.16, 0.25, 0.015), taillightMat);
    tl.position.set(1.94, 0.72, hz);
    bodyPivot.add(tl);
  }
}

/** Builds 2 spinning front/rear deep-dish chrome Jeepney axle assemblies (4 wheels -> 4 draws total!). */
export function buildJeepneyWheels(
  three: typeof THREE,
  bodyPivot: THREE.Group,
  tireMat: THREE.Material,
  chromeMat: THREE.Material,
): THREE.Group[] {
  const tireGeo = new three.TorusGeometry(0.24, 0.105, 8, 16);
  const dishRimGeo = turnedProfile(
    three,
    [
      [0.01, -0.11], [0.19, -0.11], [0.205, -0.05],
      [0.145, 0.02], [0.155, 0.08], [0.205, 0.11], [0.19, 0.12],
      [0.11, 0.11], [0.09, 0.135], [0.01, 0.135],
    ],
    12,
  );
  const hubSpokeGeo = new three.BoxGeometry(0.026, 0.3, 0.022);
  const lugGeo = new three.CylinderGeometry(0.015, 0.015, 0.032, 5);
  const spinnerGeo = new three.SphereGeometry(0.052, 8, 6);
  const axles: THREE.Group[] = [];
  for (const wx of [-1.44, 1.18] as const) {
    const axlePivot = new three.Group();
    axlePivot.position.set(wx, 0.34, 0);
    for (const wz of [-0.76, 0.76] as const) {
      const side = Math.sign(wz);
      const tire = new three.Mesh(tireGeo, tireMat);
      tire.position.z = wz;
      axlePivot.add(tire);
      const rim = new three.Mesh(dishRimGeo, chromeMat);
      rim.position.z = wz;
      rim.rotation.x = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      axlePivot.add(rim);
      // 5-spoke lug-nut chrome hubcap + domed center spinner (merges into existing 1 chrome rim draw!)
      const spinner = new three.Mesh(spinnerGeo, chromeMat);
      spinner.scale.set(1, 1, 0.65);
      spinner.position.set(0, 0, wz + side * 0.13);
      axlePivot.add(spinner);
      for (let s = 0; s < 5; s += 1) {
        const ang = (Math.PI * 2 * s) / 5;
        const sp = new three.Mesh(hubSpokeGeo, chromeMat);
        sp.position.set(0, 0, wz + side * 0.095);
        sp.rotation.z = ang;
        axlePivot.add(sp);
        const lug = new three.Mesh(lugGeo, chromeMat);
        lug.rotation.x = Math.PI / 2;
        lug.position.set(Math.cos(ang) * 0.088, Math.sin(ang) * 0.088, wz + side * 0.125);
        axlePivot.add(lug);
      }
    }
    optimizeStaticSubtree(three, axlePivot, { keepRootDynamic: true, disposeReplaced: false });
    bodyPivot.add(axlePivot);
    axles.push(axlePivot);
  }
  return axles;
}
