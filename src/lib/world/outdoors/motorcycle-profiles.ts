import type * as THREE from "three";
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

/**
 * Builds the unmistakable sculpted side-body fairing shells for each Philippine motorcycle model
 * (Honda PCX 160, Yamaha Aerox 155, Honda Click 160, Yamaha NMAX 155, Supersport R15/Ninja).
 */
export function buildModelSculptedBody(
  three: typeof THREE,
  model: MotorcycleModelId,
  bodyMat: THREE.Material,
  accentMat: THREE.Material,
  darkMat: THREE.Material,
  seatMat: THREE.Material,
  glassMat: THREE.Material,
  chromeMat: THREE.Material,
  headlightMat: THREE.Material,
): THREE.Group {
  const g = new three.Group();

  if (model === "pcx") {
    const mainShell = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [
          [-0.82, 0.62], [-0.58, 0.78], [-0.1, 0.66], [0.14, 0.56],
          [0.34, 0.68], [0.54, 0.92], [0.78, 0.72], [0.74, 0.44],
          [0.44, 0.24], [-0.46, 0.26], [-0.78, 0.46],
        ],
        0.42,
        0.04,
      ),
      bodyMat,
    );
    mainShell.castShadow = true;
    g.add(mainShell);

    const saddle = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [[-0.74, 0.77], [-0.42, 0.83], [-0.3, 0.74], [0.06, 0.71], [0.08, 0.65], [-0.7, 0.69]],
        0.34,
        0.024,
      ),
      seatMat,
    );
    g.add(saddle);

    const screen = new three.Mesh(new three.BoxGeometry(0.36, 0.4, 0.04), glassMat);
    screen.position.set(0, 1.07, 0.54);
    screen.rotation.x = -0.48;
    g.add(screen);

    for (const dir of [-1, 1]) {
      const drl = new three.Mesh(new three.BoxGeometry(0.18, 0.045, 0.05), headlightMat);
      drl.position.set(dir * 0.11, 0.74, 0.78);
      drl.rotation.z = dir * 0.44;
      drl.rotation.y = dir * 0.28;
      g.add(drl);
    }
    return g;
  }

  if (model === "aerox") {
    const mainShell = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [
          [-0.86, 0.76], [-0.48, 0.82], [-0.12, 0.68], [0.16, 0.64],
          [0.42, 0.94], [0.74, 0.78], [0.64, 0.46], [0.36, 0.26],
          [-0.3, 0.28], [-0.72, 0.62],
        ],
        0.38,
        0.028,
      ),
      bodyMat,
    );
    mainShell.castShadow = true;
    g.add(mainShell);

    for (const sx of [-0.205, 0.205]) {
      const xStripe = new three.Mesh(new three.BoxGeometry(0.03, 0.12, 0.62), accentMat);
      xStripe.position.set(sx, 0.62, -0.08);
      xStripe.rotation.x = -0.34;
      g.add(xStripe);
    }

    const saddle = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [[-0.78, 0.84], [-0.44, 0.89], [-0.28, 0.79], [0.05, 0.76], [0.06, 0.7], [-0.74, 0.76]],
        0.3,
        0.02,
      ),
      seatMat,
    );
    g.add(saddle);

    const goldMat = new three.MeshStandardMaterial({
      color: "#FACC15",
      roughness: 0.22,
      metalness: 0.82,
    });
    for (const sx of [-0.17, 0.17]) {
      const coil = new three.Mesh(new three.CylinderGeometry(0.032, 0.032, 0.38, 8), goldMat);
      coil.position.set(sx, 0.44, -0.52);
      coil.rotation.x = 0.36;
      g.add(coil);
      const subTank = new three.Mesh(new three.CylinderGeometry(0.024, 0.024, 0.14, 8), goldMat);
      subTank.position.set(sx, 0.56, -0.44);
      subTank.rotation.x = 0.36;
      g.add(subTank);
    }

    const visor = new three.Mesh(new three.BoxGeometry(0.28, 0.22, 0.04), glassMat);
    visor.position.set(0, 1.0, 0.48);
    visor.rotation.x = -0.58;
    g.add(visor);
    for (const dir of [-1, 1]) {
      const eye = new three.Mesh(new three.BoxGeometry(0.14, 0.055, 0.05), headlightMat);
      eye.position.set(dir * 0.1, 0.78, 0.74);
      eye.rotation.z = dir * -0.32;
      g.add(eye);
    }
    return g;
  }

  if (model === "click160") {
    const frontApron = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [[0.34, 0.28], [0.32, 0.88], [0.54, 0.94], [0.72, 0.7], [0.64, 0.42], [0.48, 0.26]],
        0.38,
        0.028,
      ),
      bodyMat,
    );
    frontApron.castShadow = true;
    g.add(frontApron);

    const floorDeck = new three.Mesh(new three.BoxGeometry(0.4, 0.08, 0.56), darkMat);
    floorDeck.position.set(0, 0.3, 0.14);
    g.add(floorDeck);

    const rearCowl = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [[-0.82, 0.64], [-0.48, 0.76], [-0.08, 0.68], [-0.06, 0.3], [-0.46, 0.3], [-0.78, 0.52]],
        0.36,
        0.028,
      ),
      bodyMat,
    );
    rearCowl.castShadow = true;
    g.add(rearCowl);

    const saddle = new three.Mesh(new three.BoxGeometry(0.3, 0.11, 0.72), seatMat);
    saddle.position.set(0, 0.76, -0.36);
    g.add(saddle);
    const grabRail = new three.Mesh(new three.TorusGeometry(0.14, 0.022, 6, 12, Math.PI), chromeMat);
    grabRail.rotation.x = Math.PI / 2;
    grabRail.rotation.z = Math.PI;
    grabRail.position.set(0, 0.78, -0.72);
    g.add(grabRail);

    for (const dir of [-1, 1]) {
      const fang = new three.Mesh(new three.BoxGeometry(0.14, 0.045, 0.05), headlightMat);
      fang.position.set(dir * 0.1, 0.74, 0.72);
      fang.rotation.z = dir * 0.38;
      g.add(fang);
    }
    return g;
  }

  if (model === "nmax") {
    const mainShell = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [
          [-0.84, 0.66], [-0.5, 0.79], [-0.1, 0.68], [0.16, 0.6],
          [0.38, 0.74], [0.54, 0.96], [0.78, 0.74], [0.72, 0.44],
          [0.44, 0.25], [-0.44, 0.26], [-0.78, 0.5],
        ],
        0.46,
        0.042,
      ),
      bodyMat,
    );
    mainShell.castShadow = true;
    g.add(mainShell);

    const boomGeo = createSculptedProfileGeometry(
      three,
      [[-0.56, 0.68], [-0.08, 0.54], [0.34, 0.66], [0.42, 0.58], [-0.08, 0.44], [-0.6, 0.58]],
      0.04,
      0.008,
    );
    for (const sx of [-0.235, 0.235]) {
      const boom = new three.Mesh(boomGeo, accentMat);
      boom.position.x = sx;
      g.add(boom);
    }

    const saddle = new three.Mesh(
      createSculptedProfileGeometry(
        three,
        [[-0.76, 0.79], [-0.42, 0.85], [-0.28, 0.76], [0.08, 0.73], [0.08, 0.67], [-0.72, 0.71]],
        0.36,
        0.024,
      ),
      seatMat,
    );
    g.add(saddle);

    const screen = new three.Mesh(new three.BoxGeometry(0.4, 0.44, 0.04), glassMat);
    screen.position.set(0, 1.12, 0.54);
    screen.rotation.x = -0.38;
    g.add(screen);

    const lamp = new three.Mesh(new three.BoxGeometry(0.32, 0.09, 0.06), headlightMat);
    lamp.position.set(0, 0.77, 0.78);
    g.add(lamp);
    return g;
  }

  // Supersport (R15 / Kawasaki Ninja / Honda CBR)
  const raceFairing = new three.Mesh(
    createSculptedProfileGeometry(
      three,
      [
        [-0.22, 0.3], [0.54, 0.3], [0.84, 0.68], [0.64, 0.92],
        [0.38, 0.92], [0.14, 0.98], [-0.14, 0.8], [-0.26, 0.54],
      ],
      0.42,
      0.036,
    ),
    bodyMat,
  );
  raceFairing.castShadow = true;
  g.add(raceFairing);

  const tankTop = new three.Mesh(new three.BoxGeometry(0.34, 0.14, 0.42), accentMat);
  tankTop.position.set(0, 0.94, 0.12);
  tankTop.rotation.x = 0.24;
  g.add(tankTop);

  const raceTail = new three.Mesh(
    createSculptedProfileGeometry(
      three,
      [[-0.92, 0.96], [-0.54, 0.9], [-0.22, 0.76], [-0.28, 0.66], [-0.84, 0.86]],
      0.3,
      0.022,
    ),
    bodyMat,
  );
  raceTail.castShadow = true;
  g.add(raceTail);

  const seat = new three.Mesh(new three.BoxGeometry(0.28, 0.08, 0.42), seatMat);
  seat.position.set(0, 0.78, -0.24);
  g.add(seat);
  const bubble = new three.Mesh(new three.BoxGeometry(0.32, 0.3, 0.04), glassMat);
  bubble.position.set(0, 1.0, 0.56);
  bubble.rotation.x = -0.78;
  g.add(bubble);

  for (const dir of [-1, 1]) {
    const slit = new three.Mesh(new three.BoxGeometry(0.13, 0.055, 0.05), headlightMat);
    slit.position.set(dir * 0.11, 0.74, 0.84);
    slit.rotation.z = dir * -0.26;
    g.add(slit);
  }
  return g;
}
