import type * as THREE from "three";
import { softBox } from "@/lib/world/model-geometry";
import { createCurvedWindscreenGeometry } from "@/lib/world/outdoors/motorcycle-parts";
import type { MotorcycleModelId } from "@/lib/world/outdoors/motorcycle-specs";

export {
  createBikeBadgeTexture,
  createPhPlateTexture,
  createRiderVestTexture,
  createShowcaseMotorcycleSpec,
  generateRandomMotorcycleFleet,
  MOTORCYCLE_MODEL_SPECS,
  type MotorcycleModelId,
  type MotorcycleModelSpec,
  type MotorcycleRiderBrand,
  type MotorcycleSpawnSpec,
} from "@/lib/world/outdoors/motorcycle-specs";

/**
 * Extrudes a 2D side silhouette (`[forwardZ, heightY]`) into a sculpted beveled 3D body shell
 * centered cleanly along `X = 0` with forward aligned to `+Z`.
 */
export function createSculptedProfileGeometry(
  three: typeof THREE,
  points: ReadonlyArray<readonly [number, number]>,
  width: number,
  bevel = 0.032,
): THREE.BufferGeometry {
  const shape = new three.Shape();
  points.forEach(([px, py], i) => {
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  });
  shape.closePath();

  const depth = Math.max(0.04, width - bevel * 2);
  const geo = new three.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Dual-lens LED projector headlights + swept DRL eyebrows inside a recessed dark nose cowl. */
function addDualProjectorHeadlight(
  three: typeof THREE,
  g: THREE.Group,
  y: number,
  z: number,
  spreadX: number,
  tiltZ: number,
  darkMat: THREE.Material,
  headlightMat: THREE.Material,
): void {
  for (const dir of [-1, 1] as const) {
    const ring = new three.Mesh(new three.TorusGeometry(0.042, 0.011, 5, 10), darkMat);
    ring.position.set(dir * spreadX, y - 0.012, z + 0.012);
    const lens = new three.Mesh(new three.CylinderGeometry(0.036, 0.036, 0.03, 10), headlightMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(dir * spreadX, y - 0.012, z + 0.008);
    const brow = new three.Mesh(new three.BoxGeometry(0.145, 0.024, 0.038), headlightMat);
    brow.position.set(dir * (spreadX + 0.015), y + 0.042, z + 0.005);
    brow.rotation.set(0, dir * 0.22, dir * tiltZ);
    g.add(ring, lens, brow);
  }
}

/** Tapered sculpted side tank shrouds / aero winglets flanking front fairings. */
function addSideShrouds(
  three: typeof THREE,
  g: THREE.Group,
  offsetX: number,
  y: number,
  z: number,
  mat: THREE.Material,
  wingMat: THREE.Material,
): void {
  const shroudGeo = createSculptedProfileGeometry(
    three,
    [[-0.18, -0.09], [0.22, -0.04], [0.16, 0.11], [-0.14, 0.08]],
    0.042,
    0.008,
  );
  for (const dir of [-1, 1] as const) {
    const shroud = new three.Mesh(shroudGeo, mat);
    shroud.position.set(dir * offsetX, y, z);
    shroud.rotation.y = dir * 0.12;
    const wing = new three.Mesh(softBox(three, 0.068, 0.02, 0.15, 0.006), wingMat);
    wing.position.set(dir * (offsetX + 0.038), y - 0.02, z + 0.14);
    wing.rotation.z = dir * -0.18;
    g.add(shroud, wing);
  }
}

/** Shared under-chassis scooter mechanical detail: left CVT belt housing + dual rear shocks. */
function addScooterUnderbody(
  three: typeof THREE,
  g: THREE.Group,
  darkMat: THREE.Material,
  alloyMat: THREE.Material,
  shockMat: THREE.Material,
  withSubTank: boolean,
): void {
  // Left-side CVT transmission belt cover + airbox intake
  const cvtCase = new three.Mesh(softBox(three, 0.13, 0.19, 0.58, 0.035), darkMat);
  cvtCase.position.set(-0.17, 0.34, -0.36);
  g.add(cvtCase);
  const airbox = new three.Mesh(softBox(three, 0.12, 0.14, 0.34, 0.03), darkMat);
  airbox.position.set(-0.18, 0.5, -0.44);
  g.add(airbox);

  // Dual rear coil shock absorbers (optional gold gas sub-tanks!)
  for (const sx of [-0.17, 0.17]) {
    const coil = new three.Mesh(new three.CylinderGeometry(0.031, 0.031, 0.38, 8), shockMat);
    coil.position.set(sx, 0.44, -0.52);
    coil.rotation.x = 0.36;
    g.add(coil);
    const shockCap = new three.Mesh(new three.CylinderGeometry(0.036, 0.036, 0.045, 7), alloyMat);
    shockCap.position.set(sx, 0.6, -0.45);
    shockCap.rotation.x = 0.36;
    g.add(shockCap);
    if (withSubTank) {
      const subTank = new three.Mesh(new three.CylinderGeometry(0.023, 0.023, 0.14, 8), shockMat);
      subTank.position.set(sx, 0.56, -0.43);
      subTank.rotation.x = 0.36;
      g.add(subTank);
    }
  }
}

/**
 * Builds unmistakable sculpted side-body fairing shells, curved windscreens, recessed headlight
 * cowls, CVT/engine blocks, shocks, and trim for each of the 5 Philippine motorcycle models.
 */
export function buildModelSculptedBody(
  three: typeof THREE,
  model: MotorcycleModelId,
  bodyMat: THREE.Material,
  accentMat: THREE.Material,
  darkMat: THREE.Material,
  seatMat: THREE.Material,
  glassMat: THREE.Material,
  alloyMat: THREE.Material,
  goldMat: THREE.Material,
  headlightMat: THREE.Material,
): THREE.Group {
  const g = new three.Group();

  if (model === "pcx") {
    const mainShell = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [
          [-0.84, 0.62], [-0.6, 0.78], [-0.1, 0.66], [0.16, 0.56],
          [0.36, 0.7], [0.56, 0.94], [0.8, 0.72], [0.75, 0.44],
          [0.44, 0.24], [-0.46, 0.26], [-0.8, 0.46],
        ],
        0.43,
        0.042,
      ),
      bodyMat,
    );
    mainShell.castShadow = true;
    g.add(mainShell);

    // Sculpted center tunnel spine + dark rubber step floorboard ribs
    const centerSpine = new three.Mesh(softBox(three, 0.18, 0.2, 0.52, 0.035), darkMat);
    centerSpine.position.set(0, 0.48, 0.14);
    g.add(centerSpine);

    // Recessed glossy black headlight mask + signature PCX winged-V DRL eyes
    const noseMask = new three.Mesh(softBox(three, 0.34, 0.22, 0.08, 0.02), darkMat);
    noseMask.position.set(0, 0.74, 0.77);
    noseMask.rotation.x = 0.22;
    g.add(noseMask);

    const saddle = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [[-0.76, 0.77], [-0.42, 0.84], [-0.28, 0.75], [0.08, 0.72], [0.09, 0.65], [-0.72, 0.69]],
        0.34,
        0.026,
      ),
      seatMat,
    );
    g.add(saddle);

    // Curved smoked touring windscreen
    const screen = new three.Mesh(createCurvedWindscreenGeometry(three, 0.36, 0.42, 0.09), glassMat);
    screen.position.set(0, 1.07, 0.54);
    screen.rotation.x = -0.46;
    g.add(screen);

    addDualProjectorHeadlight(three, g, 0.74, 0.8, 0.09, 0.36, darkMat, headlightMat);
    addSideShrouds(three, g, 0.22, 0.68, 0.44, accentMat, darkMat);
    const rearGrab = new three.Mesh(new three.TorusGeometry(0.16, 0.022, 6, 12, Math.PI), alloyMat);
    rearGrab.rotation.x = Math.PI / 2;
    rearGrab.rotation.z = Math.PI;
    rearGrab.position.set(0, 0.79, -0.78);
    g.add(rearGrab);

    addScooterUnderbody(three, g, darkMat, alloyMat, alloyMat, false);
    return g;
  }

  if (model === "aerox") {
    const mainShell = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [
          [-0.88, 0.77], [-0.48, 0.83], [-0.12, 0.68], [0.16, 0.65],
          [0.44, 0.95], [0.76, 0.78], [0.66, 0.46], [0.36, 0.26],
          [-0.3, 0.28], [-0.74, 0.63],
        ],
        0.39,
        0.03,
      ),
      bodyMat,
    );
    mainShell.castShadow = true;
    g.add(mainShell);

    // Signature Yamaha Aerox X-motif side boomerang + sporty belly undercowl
    for (const sx of [-0.205, 0.205]) {
      const xStripe = new three.Mesh(softBox(three, 0.036, 0.12, 0.64, 0.01), accentMat);
      xStripe.position.set(sx, 0.62, -0.06);
      xStripe.rotation.x = -0.34;
      g.add(xStripe);
      const winglet = new three.Mesh(softBox(three, 0.055, 0.06, 0.22, 0.012), darkMat);
      winglet.position.set(sx * 1.05, 0.64, 0.56);
      winglet.rotation.x = 0.24;
      g.add(winglet);
    }

    const saddle = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [[-0.79, 0.85], [-0.44, 0.9], [-0.28, 0.79], [0.06, 0.76], [0.07, 0.7], [-0.75, 0.77]],
        0.3,
        0.022,
      ),
      seatMat,
    );
    g.add(saddle);

    const visor = new three.Mesh(createCurvedWindscreenGeometry(three, 0.28, 0.24, 0.075), glassMat);
    visor.position.set(0, 1.0, 0.48);
    visor.rotation.x = -0.56;
    g.add(visor);

    const eyeCowl = new three.Mesh(softBox(three, 0.3, 0.18, 0.08, 0.018), darkMat);
    eyeCowl.position.set(0, 0.78, 0.72);
    g.add(eyeCowl);
    addDualProjectorHeadlight(three, g, 0.78, 0.755, 0.085, -0.32, darkMat, headlightMat);

    addScooterUnderbody(three, g, darkMat, alloyMat, goldMat, true);
    return g;
  }

  if (model === "click160") {
    const frontApron = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [[0.34, 0.28], [0.32, 0.88], [0.54, 0.94], [0.74, 0.7], [0.66, 0.42], [0.48, 0.26]],
        0.39,
        0.03,
      ),
      bodyMat,
    );
    frontApron.castShadow = true;
    g.add(frontApron);

    // Textured flat commuter floorboard + raised side foot-guards
    const floorDeck = new three.Mesh(softBox(three, 0.42, 0.085, 0.58, 0.018), darkMat);
    floorDeck.position.set(0, 0.3, 0.14);
    g.add(floorDeck);

    const rearCowl = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [[-0.84, 0.65], [-0.48, 0.77], [-0.08, 0.68], [-0.06, 0.3], [-0.46, 0.3], [-0.79, 0.53]],
        0.37,
        0.03,
      ),
      bodyMat,
    );
    rearCowl.castShadow = true;
    g.add(rearCowl);

    const saddle = new three.Mesh(softBox(three, 0.31, 0.12, 0.73, 0.032), seatMat);
    saddle.position.set(0, 0.76, -0.36);
    g.add(saddle);

    const grabRail = new three.Mesh(new three.TorusGeometry(0.145, 0.022, 6, 12, Math.PI), alloyMat);
    grabRail.rotation.x = Math.PI / 2;
    grabRail.rotation.z = Math.PI;
    grabRail.position.set(0, 0.78, -0.73);
    g.add(grabRail);

    const noseBezel = new three.Mesh(softBox(three, 0.28, 0.16, 0.07, 0.016), darkMat);
    noseBezel.position.set(0, 0.74, 0.7);
    g.add(noseBezel);
    addDualProjectorHeadlight(three, g, 0.74, 0.735, 0.08, 0.34, darkMat, headlightMat);
    addSideShrouds(three, g, 0.2, 0.68, 0.48, accentMat, darkMat);

    addScooterUnderbody(three, g, darkMat, alloyMat, darkMat, false);
    return g;
  }

  if (model === "nmax") {
    const mainShell = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [
          [-0.86, 0.66], [-0.5, 0.8], [-0.1, 0.68], [0.16, 0.6],
          [0.38, 0.75], [0.56, 0.97], [0.8, 0.74], [0.74, 0.44],
          [0.44, 0.25], [-0.44, 0.26], [-0.8, 0.5],
        ],
        0.47,
        0.044,
      ),
      bodyMat,
    );
    mainShell.castShadow = true;
    g.add(mainShell);

    const boomGeo = createSculptedProfileGeometry(
      three,
      [[-0.58, 0.69], [-0.08, 0.54], [0.35, 0.67], [0.43, 0.58], [-0.08, 0.44], [-0.62, 0.58]],
      0.044,
      0.009,
    );
    for (const sx of [-0.24, 0.24]) {
      const boom = new three.Mesh(boomGeo, accentMat);
      boom.position.x = sx;
      g.add(boom);
    }

    const saddle = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [[-0.78, 0.8], [-0.42, 0.86], [-0.28, 0.76], [0.09, 0.73], [0.09, 0.67], [-0.74, 0.71]],
        0.37,
        0.026,
      ),
      seatMat,
    );
    g.add(saddle);

    const screen = new three.Mesh(createCurvedWindscreenGeometry(three, 0.4, 0.46, 0.105), glassMat);
    screen.position.set(0, 1.13, 0.54);
    screen.rotation.x = -0.36;
    g.add(screen);

    const lampBezel = new three.Mesh(softBox(three, 0.36, 0.15, 0.08, 0.018), darkMat);
    lampBezel.position.set(0, 0.77, 0.76);
    g.add(lampBezel);
    addDualProjectorHeadlight(three, g, 0.77, 0.795, 0.1, 0.22, darkMat, headlightMat);
    addSideShrouds(three, g, 0.24, 0.7, 0.45, accentMat, darkMat);

    addScooterUnderbody(three, g, darkMat, alloyMat, goldMat, true);
    return g;
  }

  // Supersport (Yamaha R15M / Kawasaki Ninja / Honda CBR)
  const raceFairing = new three.Mesh(
    createSculptedProfileGeometry(
      three,
      [
        [-0.22, 0.3], [0.56, 0.3], [0.86, 0.68], [0.66, 0.93],
        [0.38, 0.93], [0.14, 0.99], [-0.14, 0.8], [-0.26, 0.54],
      ],
      0.43,
      0.038,
    ),
    bodyMat,
  );
  raceFairing.castShadow = true;
  g.add(raceFairing);

  // Sculpted race fuel tank knee-shell + filler cap
  const tankTop = new three.Mesh(softBox(three, 0.35, 0.16, 0.44, 0.048), accentMat);
  tankTop.position.set(0, 0.95, 0.12);
  tankTop.rotation.x = 0.22;
  g.add(tankTop);
  const fuelCap = new three.Mesh(new three.CylinderGeometry(0.045, 0.048, 0.02, 8), alloyMat);
  fuelCap.position.set(0, 1.03, 0.18);
  g.add(fuelCap);

  // Exposed mechanical engine crankcase, twin-spar perimeter frame, monoshock & aero winglets
  const engineBlock = new three.Mesh(softBox(three, 0.34, 0.28, 0.38, 0.03), darkMat);
  engineBlock.position.set(0, 0.48, 0.14);
  g.add(engineBlock);
  const monoshock = new three.Mesh(new three.CylinderGeometry(0.038, 0.038, 0.34, 8), goldMat);
  monoshock.position.set(0, 0.54, -0.32);
  monoshock.rotation.x = 0.48;
  g.add(monoshock);

  for (const sx of [-0.22, 0.22]) {
    const spar = new three.Mesh(softBox(three, 0.04, 0.075, 0.56, 0.01), alloyMat);
    spar.position.set(sx, 0.68, -0.04);
    spar.rotation.x = -0.32;
    g.add(spar);

    // MotoGP-style front aero winglets
    const aeroWing = new three.Mesh(softBox(three, 0.09, 0.025, 0.18, 0.008), darkMat);
    aeroWing.position.set(sx * 1.15, 0.64, 0.62);
    aeroWing.rotation.z = sx > 0 ? -0.18 : 0.18;
    g.add(aeroWing);
  }

  const raceTail = new three.Mesh(
    createSculptedProfileGeometry(
      three,
      [[-0.94, 0.97], [-0.54, 0.91], [-0.22, 0.76], [-0.28, 0.66], [-0.86, 0.87]],
      0.3,
      0.024,
    ),
    bodyMat,
  );
  raceTail.castShadow = true;
  g.add(raceTail);

  const seat = new three.Mesh(softBox(three, 0.28, 0.085, 0.42, 0.024), seatMat);
  seat.position.set(0, 0.78, -0.24);
  g.add(seat);

  const bubble = new three.Mesh(createCurvedWindscreenGeometry(three, 0.33, 0.32, 0.095), glassMat);
  bubble.position.set(0, 1.0, 0.56);
  bubble.rotation.x = -0.76;
  g.add(bubble);

  // Sculpted tapered side tank shrouds + MotoGP front aero winglets + dual LED projectors
  addSideShrouds(three, g, 0.225, 0.78, 0.24, accentMat, darkMat);
  const ramAir = new three.Mesh(softBox(three, 0.12, 0.09, 0.07, 0.015), darkMat);
  ramAir.position.set(0, 0.73, 0.84);
  g.add(ramAir);
  addDualProjectorHeadlight(three, g, 0.75, 0.835, 0.105, -0.28, darkMat, headlightMat);
  return g;
}
