import type * as THREE from "three";
import { softBox } from "@/lib/world/model-geometry";
import {
  createRiderVestTexture,
  type MotorcycleModelSpec,
  type MotorcycleSpawnSpec,
} from "@/lib/world/outdoors/motorcycle-specs";

/**
 * Builds a sleek curved acrylic windscreen (convex horizontal arc) oriented facing `+Z`.
 * Replaces flat rectangular slabs on PCX, NMAX, Aerox, and Supersport fairings.
 */
export function createCurvedWindscreenGeometry(
  three: typeof THREE,
  width: number,
  height: number,
  curveDepth: number,
  thickness = 0.022,
): THREE.BufferGeometry {
  const halfW = width * 0.5;
  const shape = new three.Shape();
  const segs = 6;
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const x = -halfW + width * t;
    const z = Math.sin(t * Math.PI) * curveDepth;
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  for (let i = segs; i >= 0; i -= 1) {
    const t = i / segs;
    const x = -halfW + width * t;
    const z = Math.sin(t * Math.PI) * curveDepth - thickness;
    shape.lineTo(x, z);
  }
  shape.closePath();

  const geo = new three.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    steps: 1,
  });
  // Extrude runs along +Z; rotate +PI/2 around X so width=X, height=Y, convex bulge=+Z
  geo.translate(0, 0, -height * 0.5);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sculpted 5-spoke Y-split cast alloy motorcycle wheel with grooved hub & brake rotor.
 * Oriented so wheel rolls along `+Z` (rotates around `X`).
 */
export function buildSculptedMotoWheel(
  three: typeof THREE,
  zPos: number,
  wheelR: number,
  tireTube: number,
  isFront: boolean,
  isSport: boolean,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  darkAlloyMat: THREE.Material,
  alloyMat: THREE.Material,
  castTireShadow = true,
): THREE.Group {
  const pivot = new three.Group();
  pivot.position.set(0, wheelR, zPos);

  const tubeR = tireTube * 0.9;
  const tire = new three.Mesh(
    new three.TorusGeometry(wheelR - tubeR, tubeR, 10, 20),
    tireMat,
  );
  tire.rotation.y = Math.PI / 2;
  tire.castShadow = castTireShadow;
  pivot.add(tire);

  const rimInnerR = wheelR - tubeR * 1.92;
  const rimRing = new three.Mesh(
    new three.TorusGeometry(rimInnerR, 0.02, 6, 16),
    rimMat,
  );
  rimRing.rotation.y = Math.PI / 2;
  pivot.add(rimRing);

  const hub = new three.Mesh(
    new three.CylinderGeometry(0.056, 0.056, tireTube * 1.65, 8),
    darkAlloyMat,
  );
  hub.rotation.z = Math.PI / 2;
  pivot.add(hub);

  // 5 cast Y-split alloy spokes (lightweight, authentic mag-wheel silhouette!)
  const spokeLen = Math.max(0.06, rimInnerR - 0.03);
  const spokeGeo = new three.BoxGeometry(0.02, spokeLen, 0.02);
  for (let s = 0; s < 5; s += 1) {
    const baseAngle = (Math.PI * 2 * s) / 5;
    for (const spread of [-0.14, 0.14] as const) {
      const a = baseAngle + spread;
      const sp = new three.Mesh(spokeGeo, rimMat);
      const midR = spokeLen * 0.52;
      sp.position.set(0, Math.cos(a) * midR, Math.sin(a) * midR);
      sp.rotation.x = a;
      pivot.add(sp);
    }
  }

  // Cross-drilled wave brake disc rotor (8-petal scalloped contour) + carrier bolts + rear sprocket!
  const discR = isFront ? wheelR * 0.62 : wheelR * 0.46;
  const waveShape = new three.Shape();
  const petals = 8;
  const wavePts = petals * 4;
  for (let i = 0; i <= wavePts; i += 1) {
    const a = (i / wavePts) * Math.PI * 2;
    const r = discR * (0.93 + 0.07 * Math.cos(a * petals));
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) waveShape.moveTo(px, py);
    else waveShape.lineTo(px, py);
  }
  const waveRotorGeo = new three.ExtrudeGeometry(waveShape, { depth: 0.011, bevelEnabled: false, steps: 1 });
  waveRotorGeo.translate(0, 0, -0.0055);
  waveRotorGeo.rotateY(Math.PI / 2);
  waveRotorGeo.computeVertexNormals();

  const discOffsets = isFront && isSport ? [-0.072, 0.072] : [0.068];
  for (const dx of discOffsets) {
    const disc = new three.Mesh(waveRotorGeo, alloyMat);
    disc.position.x = dx;
    pivot.add(disc);
    const carrier = new three.Mesh(new three.CylinderGeometry(discR * 0.52, discR * 0.52, 0.016, 10), darkAlloyMat);
    carrier.rotation.z = Math.PI / 2;
    carrier.position.x = dx;
    pivot.add(carrier);
    // 5 cross-drilled rotor carrier bobbins
    for (let b = 0; b < 5; b += 1) {
      const ba = (Math.PI * 2 * b) / 5;
      const bobbin = new three.Mesh(new three.CylinderGeometry(0.01, 0.01, 0.019, 5), alloyMat);
      bobbin.rotation.z = Math.PI / 2;
      bobbin.position.set(dx, Math.cos(ba) * discR * 0.52, Math.sin(ba) * discR * 0.52);
      pivot.add(bobbin);
    }
  }
  if (!isFront) {
    // Rear driven chain sprocket toothed disc on left wheel hub (-X)
    const sprocket = new three.Mesh(new three.CylinderGeometry(wheelR * 0.42, wheelR * 0.42, 0.014, 14), alloyMat);
    sprocket.rotation.z = Math.PI / 2;
    sprocket.position.x = -0.078;
    const sprocketHub = new three.Mesh(new three.CylinderGeometry(wheelR * 0.24, wheelR * 0.24, 0.018, 8), darkAlloyMat);
    sprocketHub.rotation.z = Math.PI / 2;
    sprocketHub.position.x = -0.078;
    pivot.add(sprocket, sprocketHub);
  }
  return pivot;
}

/**
 * Builds articulated front steering assembly: USD/telescopic forks, triple-tree clamps,
 * radial brake caliper, contoured mudguard, handlebars, grips, brake levers, mirrors & TFT dash.
 */
export function buildFrontSteeringAssembly(
  three: typeof THREE,
  frontForkPivot: THREE.Group,
  info: MotorcycleModelSpec,
  isSport: boolean,
  isUsdFork: boolean,
  bodyMat: THREE.Material,
  darkMat: THREE.Material,
  alloyMat: THREE.Material,
  goldForkMat: THREE.Material,
  caliperMat: THREE.Material,
): void {
  const wheelR = info.wheelRadius;
  const axleZ = info.wheelbaseHalf - info.barZ;
  const forkMat = isUsdFork ? goldForkMat : alloyMat;

  for (const fx of [-0.105, 0.105]) {
    // Upper outer fork stanchion
    const upperFork = new three.Mesh(
      new three.CylinderGeometry(isUsdFork ? 0.028 : 0.023, 0.024, 0.44, 8),
      forkMat,
    );
    upperFork.position.set(fx, 0.68, axleZ - 0.15);
    upperFork.rotation.x = -0.34;
    frontForkPivot.add(upperFork);

    // Lower slider leg down to axle
    const lowerFork = new three.Mesh(
      new three.CylinderGeometry(0.02, 0.023, 0.34, 8),
      isUsdFork ? alloyMat : darkMat,
    );
    lowerFork.position.set(fx, 0.4, axleZ - 0.05);
    lowerFork.rotation.x = -0.34;
    frontForkPivot.add(lowerFork);
  }

  // Triple-tree steering yoke clamp
  const tripleClamp = new three.Mesh(softBox(three, 0.27, 0.045, 0.1, 0.012), darkMat);
  tripleClamp.position.set(0, info.barY - 0.14, -0.02);
  frontForkPivot.add(tripleClamp);

  // Radial brake caliper + mounting bracket hugging the wave front rotor
  const caliper = new three.Mesh(softBox(three, 0.052, 0.1, 0.078, 0.014), caliperMat);
  caliper.position.set(0.088, wheelR + 0.07, axleZ - 0.085);
  const caliperMount = new three.Mesh(new three.BoxGeometry(0.022, 0.09, 0.042), darkMat);
  caliperMount.position.set(0.095, wheelR + 0.08, axleZ - 0.04);
  frontForkPivot.add(caliper, caliperMount);

  // Curved hugging front mudguard fender (sweeps from front over exact tire crown)
  const frontFender = new three.Mesh(
    new three.CylinderGeometry(wheelR + 0.042, wheelR + 0.042, 0.155, 12, 1, true, 0.35, 1.45),
    bodyMat,
  );
  frontFender.rotation.z = Math.PI / 2;
  frontFender.position.set(0, wheelR, axleZ);
  frontForkPivot.add(frontFender);

  // Handlebars, rubber grips, front brake levers, contoured side mirrors & TFT digital dash
  const barW = isSport ? 0.56 : 0.66;
  const bar = new three.Mesh(
    new three.CylinderGeometry(0.019, 0.019, barW, 7),
    isSport ? darkMat : alloyMat,
  );
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, info.barY, 0);
  frontForkPivot.add(bar);

  for (const dir of [-1, 1]) {
    const grip = new three.Mesh(new three.CylinderGeometry(0.027, 0.027, 0.14, 7), darkMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(dir * (barW * 0.44), info.barY, 0);
    frontForkPivot.add(grip);

    // Weighted machined bar-end stabilizers outboard of each grip
    const barEnd = new three.Mesh(new three.CylinderGeometry(0.022, 0.025, 0.042, 7), alloyMat);
    barEnd.rotation.z = Math.PI / 2;
    barEnd.position.set(dir * (barW * 0.44 + 0.086), info.barY, 0);
    frontForkPivot.add(barEnd);

    // Metallic brake/clutch lever ahead of each grip
    const lever = new three.Mesh(new three.BoxGeometry(0.11, 0.014, 0.018), alloyMat);
    lever.position.set(dir * (barW * 0.4), info.barY - 0.008, 0.055);
    lever.rotation.y = dir * 0.14;
    frontForkPivot.add(lever);

    // Swept mirror stalk & aerodynamic polygonal mirror head
    const stalk = new three.Mesh(new three.CylinderGeometry(0.009, 0.01, 0.19, 6), darkMat);
    stalk.position.set(dir * 0.24, info.barY + 0.09, 0.04);
    stalk.rotation.z = -dir * 0.36;
    frontForkPivot.add(stalk);

    const mirror = new three.Mesh(softBox(three, 0.12, 0.068, 0.032, 0.012), darkMat);
    mirror.position.set(dir * 0.3, info.barY + 0.185, 0.04);
    mirror.rotation.z = -dir * 0.08;
    frontForkPivot.add(mirror);
  }

  // Sculpted hooded instrument dash pod + TFT cluster (Lambert merges into fork batch -> -1 draw!)
  const dashPod = new three.Mesh(softBox(three, 0.22, 0.11, 0.075, 0.016), darkMat);
  dashPod.position.set(0, info.barY + 0.042, 0.09);
  dashPod.rotation.x = -0.48;
  const dashHood = new three.Mesh(softBox(three, 0.23, 0.028, 0.09, 0.008), darkMat);
  dashHood.position.set(0, info.barY + 0.096, 0.078);
  dashHood.rotation.x = -0.25;
  const dashScreen = new three.Mesh(
    new three.BoxGeometry(0.16, 0.068, 0.014),
    new three.MeshLambertMaterial({ color: isSport ? "#E2E8F0" : "#38BDF8" }),
  );
  dashScreen.position.set(0, info.barY + 0.046, 0.058);
  dashScreen.rotation.x = -0.48;
  frontForkPivot.add(dashPod, dashHood, dashScreen);
}

/** Builds a beveled TNVS / Givi delivery top-box with rack mount & red rear safety reflector. */
export function buildMotoTopBox(
  three: typeof THREE,
  spec: MotorcycleSpawnSpec,
  wb: number,
  darkMat: THREE.Material,
  taillightMat: THREE.Material,
): THREE.Group {
  const boxGroup = new three.Group();
  const boxColor =
    spec.rider === "joyride"
      ? "#1D4ED8"
      : spec.rider === "move-it"
        ? "#DC2626"
        : spec.rider === "angkas"
          ? "#00A8E8"
          : "#27272A";
  const boxMat = new three.MeshLambertMaterial({ color: boxColor });

  const rack = new three.Mesh(softBox(three, 0.32, 0.04, 0.32, 0.01), darkMat);
  rack.position.set(0, 0.81, -wb - 0.1);
  boxGroup.add(rack);

  const mainBox = new three.Mesh(softBox(three, 0.43, 0.34, 0.41, 0.045), boxMat);
  mainBox.position.set(0, 1.0, -wb - 0.11);
  mainBox.castShadow = true;
  boxGroup.add(mainBox);

  const lidSeam = new three.Mesh(new three.BoxGeometry(0.44, 0.025, 0.42), darkMat);
  lidSeam.position.set(0, 1.08, -wb - 0.11);
  boxGroup.add(lidSeam);

  const reflector = new three.Mesh(new three.BoxGeometry(0.24, 0.048, 0.02), taillightMat);
  reflector.position.set(0, 0.99, -wb - 0.315);
  boxGroup.add(reflector);

  return boxGroup;
}

/** Builds a contoured seated TNVS / civilian / Kamote motorcycle rider with curved visor. */
export function buildSeatedMotoRider(
  three: typeof THREE,
  spec: MotorcycleSpawnSpec,
  info: MotorcycleModelSpec,
  isSport: boolean,
  darkMat: THREE.Material,
  anisotropy: number,
): THREE.Group {
  const riderGroup = new three.Group();
  const isKamote = spec.rider === "kamote";
  const vestColor =
    spec.rider === "move-it"
      ? "#DC2626"
      : spec.rider === "joyride"
        ? "#1D4ED8"
        : spec.rider === "angkas"
          ? "#00A8E8"
          : isKamote
            ? "#F59E0B"
            : "#334155";
  const helmetColor =
    spec.rider === "move-it"
      ? "#DC2626"
      : spec.rider === "joyride"
        ? "#FACC15"
        : spec.rider === "angkas"
          ? "#00A8E8"
          : isKamote
            ? "#E6B89C"
            : "#1E293B";

  const vestMat = new three.MeshLambertMaterial({ color: vestColor });
  const jeansMat = new three.MeshLambertMaterial({ color: isKamote ? "#475569" : "#1E293B" });
  const bootMat = new three.MeshLambertMaterial({ color: "#18181B" });
  const helmetMat = new three.MeshStandardMaterial({
    color: helmetColor,
    roughness: isKamote ? 0.6 : 0.2,
    metalness: isKamote ? 0.0 : 0.5,
  });

  // Legs + riding shoes resting on footboard/rearsets
  for (const lx of [-0.19, 0.19]) {
    const leg = new three.Mesh(new three.CapsuleGeometry(0.068, 0.34, 4, 7), jeansMat);
    leg.position.set(lx, info.seatY - 0.16, info.seatZ + (isSport ? 0.08 : 0.26));
    leg.rotation.x = isSport ? -0.58 : 0.35;
    riderGroup.add(leg);

    const shoe = new three.Mesh(softBox(three, 0.11, 0.08, 0.2, 0.024), bootMat);
    shoe.position.set(lx, 0.33, isSport ? info.seatZ - 0.06 : info.seatZ + 0.38);
    riderGroup.add(shoe);
  }

  // Beveled riding jacket torso (non-shadow so rider merges into 1 Lambert batch!) + TNVS brand patch
  const torso = new three.Mesh(softBox(three, 0.39, 0.48, 0.25, 0.055), vestMat);
  torso.position.set(0, info.seatY + 0.3, info.seatZ + (isSport ? 0.08 : 0));
  torso.rotation.x = isSport ? 0.56 : isKamote ? 0.34 : 0.16;
  riderGroup.add(torso);

  if (spec.rider !== "civilian") {
    const vestTex = createRiderVestTexture(three, spec.rider, anisotropy);
    const patch = new three.Mesh(
      new three.PlaneGeometry(0.32, 0.28),
      new three.MeshLambertMaterial({ map: vestTex }),
    );
    patch.position.set(0, 0.02, -0.13);
    patch.rotation.y = Math.PI;
    torso.add(patch);
  }

  const gripSpread = isSport ? 0.24 : 0.27;
  for (const dir of [-1, 1] as const) {
    const arm = new three.Mesh(new three.CapsuleGeometry(0.052, 0.42, 4, 7), vestMat);
    arm.position.set(dir * 0.24, info.seatY + 0.3, info.barZ - 0.24);
    arm.rotation.x = Math.PI * 0.5 + (isSport ? 0.24 : 0.12);
    // Gloved riding hand gripping handlebar + gauntlet cuff
    const glove = new three.Mesh(softBox(three, 0.075, 0.064, 0.095, 0.018), darkMat);
    glove.position.set(dir * gripSpread, info.barY + 0.01, info.barZ - 0.01);
    riderGroup.add(arm, glove);
  }

  const headY = info.seatY + (isSport ? 0.62 : 0.72);
  const headZ = info.seatZ + (isSport ? 0.24 : 0.06);
  const helmet = new three.Mesh(new three.SphereGeometry(isKamote ? 0.16 : 0.185, 12, 10), helmetMat);
  helmet.position.set(0, headY, headZ);
  helmet.castShadow = true;
  riderGroup.add(helmet);

  if (isKamote) {
    const capMat = new three.MeshLambertMaterial({ color: "#DC2626" });
    const capCrown = new three.Mesh(
      new three.SphereGeometry(0.168, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
      capMat,
    );
    capCrown.position.set(0, headY + 0.02, headZ);
    riderGroup.add(capCrown);
    const capBrim = new three.Mesh(softBox(three, 0.18, 0.028, 0.14, 0.01), capMat);
    capBrim.position.set(0, headY + 0.04, headZ - 0.16);
    riderGroup.add(capBrim);
  } else {
    // Contoured curved tinted helmet visor + full-face chin bar + forehead & chin intake vents
    const visor = new three.Mesh(
      new three.CylinderGeometry(0.19, 0.19, 0.105, 10, 1, true, -0.92, 1.84),
      darkMat,
    );
    visor.position.set(0, headY + 0.008, headZ);
    const chinBar = new three.Mesh(softBox(three, 0.19, 0.078, 0.13, 0.024), helmetMat);
    chinBar.position.set(0, headY - 0.088, headZ + 0.135);
    chinBar.rotation.x = 0.24;
    const chinVent = new three.Mesh(new three.BoxGeometry(0.072, 0.026, 0.024), darkMat);
    chinVent.position.set(0, headY - 0.084, headZ + 0.198);
    const topVent = new three.Mesh(softBox(three, 0.088, 0.024, 0.11, 0.008), darkMat);
    topVent.position.set(0, headY + 0.175, headZ + 0.03);
    const spoiler = new three.Mesh(softBox(three, 0.2, 0.04, 0.1, 0.012), helmetMat);
    spoiler.position.set(0, headY + 0.06, headZ - 0.16);
    spoiler.rotation.x = 0.28;
    riderGroup.add(visor, chinBar, chinVent, topVent, spoiler);
  }

  return riderGroup;
}
