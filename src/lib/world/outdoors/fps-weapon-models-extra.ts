import type * as THREE from "three";
import type {
  BuiltFpsWeaponModel,
  FpsWeaponMaterials,
} from "@/lib/world/outdoors/fps-weapon-models";

function addBox(
  three: typeof THREE,
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.Mesh {
  const m = new three.Mesh(new three.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function addCyl(
  three: typeof THREE,
  parent: THREE.Object3D,
  rt: number,
  rb: number,
  h: number,
  seg: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = Math.PI / 2,
): THREE.Mesh {
  const m = new three.Mesh(new three.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.rotation.x = rx;
  parent.add(m);
  return m;
}

/**
 * Builds detailed first-person 3D models for the extended Classic CS arsenal:
 * USP .45 Tactical (suppressed), FN P90 (bullpup top-mag), FAMAS F1 (carry handle), and Steyr Scout.
 */
export function buildExtraFpsWeaponModel(
  three: typeof THREE,
  id: "usp" | "p90" | "famas" | "scout",
  mats: FpsWeaponMaterials,
  root: THREE.Group,
  rightArm: THREE.Group,
  leftArm: THREE.Group,
): BuiltFpsWeaponModel {
  if (id === "usp") {
    rightArm.position.set(0.015, -0.075, 0.11);
    leftArm.position.set(-0.042, -0.09, 0.082);
    leftArm.rotation.set(0.12, -0.32, 0.18);
    root.add(rightArm, leftArm);

    addBox(three, root, 0.044, 0.036, 0.25, mats.polymer, 0, -0.002, -0.02);
    addBox(three, root, 0.042, 0.135, 0.074, mats.polymer, 0, -0.074, 0.064, 0.22, 0, 0);
    // Cylindrical suppressor on barrel tip
    addCyl(three, root, 0.022, 0.022, 0.24, 10, mats.darkSteel, 0, 0.042, -0.31);
    // Blowback matte-steel slide + tritium sights
    const slide = new three.Group();
    addBox(three, slide, 0.048, 0.056, 0.27, mats.darkSteel, 0, 0.042, -0.035);
    addBox(three, slide, 0.006, 0.006, 0.006, mats.reticleGlow, 0, 0.074, -0.155);
    addBox(three, slide, 0.005, 0.005, 0.005, mats.reticleGlow, -0.012, 0.073, 0.082);
    addBox(three, slide, 0.005, 0.005, 0.005, mats.reticleGlow, 0.012, 0.073, 0.082);
    root.add(slide);
    const magGroup = new three.Group();
    magGroup.position.set(0, -0.085, 0.066);
    addBox(three, magGroup, 0.032, 0.125, 0.054, mats.gunmetal, 0, 0, 0, 0.22, 0, 0);
    root.add(magGroup);

    return {
      root,
      magGroup,
      magRestPos: magGroup.position.clone(),
      boltMesh: slide,
      boltRestZ: 0,
      leftArm,
      leftArmRestPos: leftArm.position.clone(),
      muzzleZ: -0.45,
      muzzleY: 0.042,
    };
  }

  if (id === "p90") {
    rightArm.position.set(0.02, -0.075, 0.12);
    leftArm.position.set(-0.024, -0.05, -0.16);
    leftArm.rotation.set(0.14, -0.34, 0.2);
    root.add(rightArm, leftArm);

    // Iconic compact bullpup polymer body + ergonomic thumbhole stock
    addBox(three, root, 0.074, 0.115, 0.48, mats.polymer, 0, -0.008, 0.04);
    addBox(three, root, 0.064, 0.09, 0.18, mats.darkSteel, 0, 0.022, -0.22);
    addCyl(three, root, 0.016, 0.016, 0.14, 8, mats.gunmetal, 0, 0.015, -0.34);
    // Integrated reflex sight housing + glowing dot
    addBox(three, root, 0.042, 0.048, 0.095, mats.darkSteel, 0, 0.092, -0.16);
    addBox(three, root, 0.007, 0.007, 0.007, mats.reticleGlow, 0, 0.096, -0.18);
    // Signature top-mounted horizontal 50-round magazine (animatable!)
    const magGroup = new three.Group();
    magGroup.position.set(0, 0.062, 0.02);
    addBox(three, magGroup, 0.058, 0.032, 0.3, mats.brass, 0, 0, 0);
    addBox(three, magGroup, 0.062, 0.036, 0.06, mats.polymer, 0, 0, -0.13);
    root.add(magGroup);
    const bolt = addBox(three, root, 0.024, 0.016, 0.028, mats.chrome, -0.045, 0.022, -0.24);

    return {
      root,
      magGroup,
      magRestPos: magGroup.position.clone(),
      boltMesh: bolt,
      boltRestZ: -0.24,
      leftArm,
      leftArmRestPos: leftArm.position.clone(),
      muzzleZ: -0.44,
      muzzleY: 0.016,
    };
  }

  if (id === "famas") {
    rightArm.position.set(0.02, -0.085, 0.12);
    leftArm.position.set(-0.028, -0.055, -0.22);
    leftArm.rotation.set(0.14, -0.32, 0.22);
    root.add(rightArm, leftArm);

    // Bullpup receiver + signature tall FAMAS carry handle arch
    addBox(three, root, 0.068, 0.1, 0.56, mats.darkSteel, 0, -0.004, 0.06);
    addBox(three, root, 0.042, 0.125, 0.065, mats.polymer, 0, -0.085, -0.04, 0.22, 0, 0);
    addBox(three, root, 0.032, 0.018, 0.44, mats.polymer, 0, 0.098, 0.04);
    addBox(three, root, 0.032, 0.06, 0.042, mats.polymer, 0, 0.065, -0.16);
    addBox(three, root, 0.032, 0.06, 0.042, mats.polymer, 0, 0.065, 0.22);
    addBox(three, root, 0.006, 0.006, 0.006, mats.reticleGlow, 0, 0.104, -0.16);
    addCyl(three, root, 0.016, 0.016, 0.34, 8, mats.gunmetal, 0, 0.018, -0.36);
    const bolt = addBox(three, root, 0.026, 0.024, 0.03, mats.chrome, 0, 0.062, -0.02);
    // Rear bullpup magazine
    const magGroup = new three.Group();
    magGroup.position.set(0, -0.11, 0.22);
    addBox(three, magGroup, 0.04, 0.18, 0.072, mats.gunmetal, 0, 0, 0, -0.06, 0, 0);
    root.add(magGroup);

    return {
      root,
      magGroup,
      magRestPos: magGroup.position.clone(),
      boltMesh: bolt,
      boltRestZ: -0.02,
      leftArm,
      leftArmRestPos: leftArm.position.clone(),
      muzzleZ: -0.56,
      muzzleY: 0.018,
    };
  }

  // Steyr Scout (sleek matte grey-charcoal polymer sniper w/ long barrel & compact scope)
  rightArm.position.set(0.02, -0.085, 0.16);
  leftArm.position.set(-0.026, -0.05, -0.28);
  leftArm.rotation.set(0.14, -0.3, 0.2);
  root.add(rightArm, leftArm);

  addBox(three, root, 0.062, 0.082, 0.52, mats.gunmetal, 0, -0.004, 0.02);
  addBox(three, root, 0.054, 0.095, 0.22, mats.polymer, 0, -0.016, 0.32);
  addCyl(three, root, 0.015, 0.018, 0.62, 10, mats.darkSteel, 0, 0.024, -0.5);
  // Sleek forward-mounted scout optic + reflective lens
  addCyl(three, root, 0.024, 0.022, 0.3, 10, mats.polymer, 0, 0.09, -0.06);
  addCyl(three, root, 0.026, 0.026, 0.012, 10, mats.scopeLens, 0, 0.09, -0.215);
  addBox(three, root, 0.03, 0.034, 0.022, mats.gunmetal, 0, 0.058, -0.14);
  addBox(three, root, 0.03, 0.034, 0.022, mats.gunmetal, 0, 0.058, 0.02);
  const bolt = addBox(three, root, 0.054, 0.018, 0.02, mats.chrome, 0.046, 0.032, 0.08);
  const magGroup = new three.Group();
  magGroup.position.set(0, -0.08, -0.06);
  addBox(three, magGroup, 0.042, 0.11, 0.075, mats.polymer, 0, 0, 0);
  root.add(magGroup);

  return {
    root,
    magGroup,
    magRestPos: magGroup.position.clone(),
    boltMesh: bolt,
    boltRestZ: 0.08,
    leftArm,
    leftArmRestPos: leftArm.position.clone(),
    muzzleZ: -0.84,
    muzzleY: 0.024,
  };
}
