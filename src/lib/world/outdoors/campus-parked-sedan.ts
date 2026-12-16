import type * as THREE from "three";
import { softBox } from "@/lib/world/model-geometry";
import type { DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { to3dX, to3dZ } from "@/lib/world/three-room";

/**
 * Builds a richly sculpted modern PH compact fastback sedan (merged into campusRoot -> 0 extra draws!):
 * lower sculpted chassis + tapered greenhouse cabin, flush tinted glass panes framed by A/B/C pillars,
 * slatted front grille + badge + LED DRL headlamps + fog lights, hood wipers, chrome door handles,
 * shark-fin roof antenna, rear trunk lip spoiler, dual exhausts, and 5-spoke deep-dish alloy wheels.
 */
export function buildCampusParkedSedan(
  three: typeof THREE,
  mats: DistrictMaterials,
  x: number,
  z: number,
): THREE.Group {
  const car = new three.Group();
  car.position.set(x, 0, z);

  const carPaintMat = new three.MeshStandardMaterial({ color: "#CBD5E1", roughness: 0.2, metalness: 0.5 });
  const cabinTintMat = new three.MeshStandardMaterial({ color: "#152944", roughness: 0.2, metalness: 0.5 });
  const matteDarkMat = new three.MeshLambertMaterial({ color: "#181C24" });
  const headlampMat = new three.MeshLambertMaterial({ color: "#FFFBEB" });
  const tailRedMat = new three.MeshLambertMaterial({ color: "#DC2626" });
  const plateMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const { chromeMat, tireMat } = mats;

  // 1. Sculpted Lower Body Shell (sloped hood, character waist beltline & fastback rear deck)
  const lowerShape = new three.Shape();
  lowerShape.moveTo(-1.18, 0.2);
  lowerShape.lineTo(1.18, 0.2);
  lowerShape.lineTo(1.23, 0.44);
  lowerShape.lineTo(1.14, 0.65);
  lowerShape.lineTo(0.56, 0.72);
  lowerShape.lineTo(-0.96, 0.74);
  lowerShape.lineTo(-1.18, 0.67);
  lowerShape.lineTo(-1.22, 0.4);
  lowerShape.closePath();
  const lowerGeo = new three.ExtrudeGeometry(lowerShape, {
    depth: 1.44,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.052,
    bevelThickness: 0.052,
  });
  lowerGeo.translate(0, 0, -0.72);
  lowerGeo.rotateY(-Math.PI / 2);
  lowerGeo.computeVertexNormals();
  const lowerBody = new three.Mesh(lowerGeo, carPaintMat);
  lowerBody.castShadow = true;
  car.add(lowerBody);

  // 2. Narrower Tapered Greenhouse Cabin (leaves realistic shoulder beltline so side windows sit flush!)
  const cabinShape = new three.Shape();
  cabinShape.moveTo(0.54, 0.68);
  cabinShape.lineTo(0.2, 1.12);
  cabinShape.lineTo(-0.52, 1.12);
  cabinShape.lineTo(-0.94, 0.71);
  cabinShape.closePath();
  const cabinGeo = new three.ExtrudeGeometry(cabinShape, {
    depth: 1.24,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.036,
    bevelThickness: 0.036,
  });
  cabinGeo.translate(0, 0, -0.62);
  cabinGeo.rotateY(-Math.PI / 2);
  cabinGeo.computeVertexNormals();
  const cabin = new three.Mesh(cabinGeo, carPaintMat);
  cabin.castShadow = true;
  car.add(cabin);

  // Flush sloped windshield, fastback rear glass & recessed side greenhouse glazing
  const frontGlass = new three.Mesh(new three.BoxGeometry(1.18, 0.46, 0.04), cabinTintMat);
  frontGlass.position.set(0, 0.92, 0.39);
  frontGlass.rotation.x = -0.68;
  const rearGlass = new three.Mesh(new three.BoxGeometry(1.16, 0.5, 0.04), cabinTintMat);
  rearGlass.position.set(0, 0.93, -0.74);
  rearGlass.rotation.x = 0.78;
  const sideGlass = new three.Mesh(new three.BoxGeometry(1.33, 0.3, 0.98), cabinTintMat);
  sideGlass.position.set(0, 0.91, -0.17);
  // Subtle roof rails, shark-fin antenna, hood character ribs & rear lip spoiler
  const sharkFin = new three.Mesh(softBox(three, 0.036, 0.075, 0.14, 0.008), matteDarkMat);
  sharkFin.position.set(0, 1.175, -0.42);
  sharkFin.rotation.x = -0.25;
  const lipSpoiler = new three.Mesh(softBox(three, 1.36, 0.05, 0.12, 0.012), matteDarkMat);
  lipSpoiler.position.set(0, 0.765, -1.14);
  lipSpoiler.rotation.x = 0.18;
  car.add(frontGlass, rearGlass, sideGlass, sharkFin, lipSpoiler);

  // Front slatted grille, chrome emblem bar, lower splitter lip, wipers & PH license plates
  const grille = new three.Mesh(softBox(three, 0.78, 0.2, 0.06, 0.015), matteDarkMat);
  grille.position.set(0, 0.44, 1.245);
  const grilleBar = new three.Mesh(new three.BoxGeometry(0.72, 0.032, 0.075), chromeMat);
  grilleBar.position.set(0, 0.48, 1.25);
  const badge = new three.Mesh(new three.CylinderGeometry(0.048, 0.048, 0.025, 10), chromeMat);
  badge.rotation.x = Math.PI / 2;
  badge.position.set(0, 0.48, 1.28);
  const frontBumper = new three.Mesh(softBox(three, 1.54, 0.13, 0.12, 0.03), matteDarkMat);
  frontBumper.position.set(0, 0.24, 1.23);
  const rearBumper = new three.Mesh(softBox(three, 1.54, 0.14, 0.12, 0.03), matteDarkMat);
  rearBumper.position.set(0, 0.25, -1.23);
  const frontPlate = new three.Mesh(new three.BoxGeometry(0.34, 0.11, 0.02), plateMat);
  frontPlate.position.set(0, 0.29, 1.295);
  const rearPlate = new three.Mesh(new three.BoxGeometry(0.34, 0.11, 0.02), plateMat);
  rearPlate.position.set(0, 0.43, -1.255);
  car.add(grille, grilleBar, badge, frontBumper, rearBumper, frontPlate, rearPlate);

  for (const sx of [-1, 1] as const) {
    // Swept LED headlamps, lower fog lamps, tail clusters, dual exhaust tips, side rub strips, door handles & mirrors
    const hl = new three.Mesh(softBox(three, 0.28, 0.095, 0.06, 0.015), headlampMat);
    hl.position.set(sx * 0.52, 0.55, 1.23);
    const fog = new three.Mesh(new three.CylinderGeometry(0.038, 0.038, 0.04, 8), headlampMat);
    fog.rotation.x = Math.PI / 2;
    fog.position.set(sx * 0.56, 0.34, 1.26);
    const tl = new three.Mesh(softBox(three, 0.32, 0.11, 0.06, 0.015), tailRedMat);
    tl.position.set(sx * 0.5, 0.58, -1.23);
    const tailpipe = new three.Mesh(new three.CylinderGeometry(0.036, 0.036, 0.12, 8), chromeMat);
    tailpipe.rotation.x = Math.PI / 2;
    tailpipe.position.set(sx * 0.44, 0.21, -1.26);
    const mirror = new three.Mesh(softBox(three, 0.15, 0.08, 0.1, 0.02), carPaintMat);
    mirror.position.set(sx * 0.78, 0.79, 0.3);
    const bPillar = new three.Mesh(new three.BoxGeometry(0.05, 0.36, 0.075), matteDarkMat);
    bPillar.position.set(sx * 0.655, 0.91, -0.14);
    const skirtTrim = new three.Mesh(new three.BoxGeometry(0.04, 0.06, 1.32), matteDarkMat);
    skirtTrim.position.set(sx * 0.77, 0.24, 0);
    for (const hz of [0.16, -0.34]) {
      const handle = new three.Mesh(softBox(three, 0.032, 0.026, 0.11, 0.006), chromeMat);
      handle.position.set(sx * 0.775, 0.63, hz);
      car.add(handle);
    }
    const wiper = new three.Mesh(new three.BoxGeometry(0.38, 0.014, 0.014), matteDarkMat);
    wiper.position.set(sx * 0.24, 0.75, 0.55);
    wiper.rotation.z = 0.08;
    car.add(hl, fog, tl, tailpipe, mirror, bPillar, skirtTrim, wiper);
  }

  // 4 Sculpted 5-Spoke Deep-Dish Alloy Wheels (outer R = 0.175 + 0.065 = 0.24 flush at y=0!)
  const carTireGeo = new three.TorusGeometry(0.175, 0.065, 8, 14);
  const carDishGeo = new three.CylinderGeometry(0.14, 0.14, 0.085, 12);
  const carRimGeo = new three.TorusGeometry(0.135, 0.018, 6, 12);
  const spokeGeo = new three.BoxGeometry(0.032, 0.24, 0.022);
  for (const [wx, wz] of [[-0.75, -0.7], [0.75, -0.7], [-0.75, 0.7], [0.75, 0.7]] as const) {
    const side = Math.sign(wx);
    const tire = new three.Mesh(carTireGeo, tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.position.set(wx, 0.24, wz);
    const dish = new three.Mesh(carDishGeo, matteDarkMat);
    dish.rotation.z = Math.PI / 2;
    dish.position.set(wx, 0.24, wz);
    const rim = new three.Mesh(carRimGeo, chromeMat);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(wx + side * 0.044, 0.24, wz);
    car.add(tire, dish, rim);
    for (let s = 0; s < 5; s += 1) {
      const sp = new three.Mesh(spokeGeo, chromeMat);
      sp.position.set(wx + side * 0.046, 0.24, wz);
      sp.rotation.x = (Math.PI * 2 * s) / 5;
      car.add(sp);
    }
  }
  return car;
}

/**
 * Replaces blocky parking hedges with sculpted multi-lobe organic garden shrubs
 * + stone border curbs (merges cleanly into campusRoot vertex-color batch -> 0 extra draws!).
 */
export function addCampusSculptedHedges(
  three: typeof THREE,
  parent: THREE.Object3D,
  mats: DistrictMaterials,
): void {
  const leafDarkMat = new three.MeshLambertMaterial({ color: "#2D7A3B" });
  const leafBrightMat = new three.MeshLambertMaterial({ color: "#58B963" });
  const bloomMat = new three.MeshLambertMaterial({ color: "#FDE047" });
  const puffGeo = new three.IcosahedronGeometry(0.24, 1);
  const bloomGeo = new three.SphereGeometry(0.052, 6, 5);

  for (const [hx, hz, w] of [
    [2710, 718, 0.85], [2810, 718, 0.85], [640, 740, 1.2], [920, 740, 1.2],
  ] as const) {
    const cx = to3dX(hx);
    const cz = to3dZ(hz);
    const curb = new three.Mesh(softBox(three, w + 0.14, 0.1, 0.56, 0.02), mats.concreteMat);
    curb.position.set(cx, 0.05, cz);
    parent.add(curb);
    const count = w > 1 ? 4 : 3;
    for (let i = 0; i < count; i += 1) {
      const ox = -w * 0.36 + (i / (count - 1)) * w * 0.72;
      const lobe = new three.Mesh(puffGeo, i % 2 === 0 ? mats.hedgeMat : leafDarkMat);
      lobe.scale.set(1.08, 0.92 + (i % 2) * 0.16, 1.02);
      lobe.position.set(cx + ox, 0.27 + (i % 2) * 0.04, cz + ((i % 2) - 0.5) * 0.06);
      lobe.rotation.y = i * 1.1;
      lobe.castShadow = i === 1;
      parent.add(lobe);
      if (i % 2 === 1) {
        const crown = new three.Mesh(puffGeo, leafBrightMat);
        crown.scale.set(0.75, 0.65, 0.75);
        crown.position.set(cx + ox, 0.44, cz);
        parent.add(crown);
        const bloom = new three.Mesh(bloomGeo, bloomMat);
        bloom.position.set(cx + ox + 0.08, 0.5, cz + 0.12);
        parent.add(bloom);
      }
    }
  }
}
