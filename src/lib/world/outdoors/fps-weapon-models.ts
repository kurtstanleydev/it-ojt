import type * as THREE from "three";
import type { FpsWeaponId } from "@/lib/world/fps/fps-types";
import { buildExtraFpsWeaponModel } from "@/lib/world/outdoors/fps-weapon-models-extra";
import { createFpsWeaponTexturePack } from "@/lib/world/textures/fps-weapon-textures";

export interface FpsWeaponMaterials {
  darkSteel: THREE.MeshStandardMaterial;
  gunmetal: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  olive: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  polymer: THREE.MeshStandardMaterial;
  sleeve: THREE.MeshStandardMaterial;
  glove: THREE.MeshStandardMaterial;
  knuckle: THREE.MeshStandardMaterial;
  reticleGlow: THREE.MeshBasicMaterial;
  watchGlow: THREE.MeshBasicMaterial;
  brass: THREE.MeshStandardMaterial;
  scopeLens: THREE.MeshStandardMaterial;
}

export interface BuiltFpsWeaponModel {
  root: THREE.Group;
  magGroup?: THREE.Group;
  magRestPos?: THREE.Vector3;
  boltMesh?: THREE.Object3D;
  boltRestZ?: number;
  pumpMesh?: THREE.Object3D;
  pumpRestZ?: number;
  leftArm: THREE.Group;
  leftArmRestPos: THREE.Vector3;
  muzzleZ: number;
  muzzleY: number;
}

export function createFpsWeaponMaterials(three: typeof THREE): FpsWeaponMaterials {
  const tex = createFpsWeaponTexturePack(three);
  return {
    darkSteel: new three.MeshStandardMaterial({ color: "#273449", map: tex.brushedSteel, roughness: 0.36, metalness: 0.68 }),
    gunmetal: new three.MeshStandardMaterial({ color: "#64748B", map: tex.brushedSteel, roughness: 0.3, metalness: 0.74 }),
    wood: new three.MeshStandardMaterial({ color: "#B57135", map: tex.laminatedWood, roughness: 0.64, metalness: 0.06 }),
    olive: new three.MeshStandardMaterial({ color: "#4D7C0F", map: tex.stipplePolymer, roughness: 0.56, metalness: 0.14 }),
    chrome: new three.MeshStandardMaterial({ color: "#E2E8F0", map: tex.brushedSteel, roughness: 0.18, metalness: 0.88 }),
    polymer: new three.MeshStandardMaterial({ color: "#1E2530", map: tex.stipplePolymer, roughness: 0.64, metalness: 0.2 }),
    sleeve: new three.MeshStandardMaterial({ color: "#334155", map: tex.tacticalFabric, roughness: 0.84, metalness: 0.05 }),
    glove: new three.MeshStandardMaterial({ color: "#27272A", map: tex.stipplePolymer, roughness: 0.76, metalness: 0.1 }),
    knuckle: new three.MeshStandardMaterial({ color: "#52525B", roughness: 0.4, metalness: 0.45 }),
    reticleGlow: new three.MeshBasicMaterial({ color: "#34D399" }),
    watchGlow: new three.MeshBasicMaterial({ color: "#38BDF8" }),
    brass: new three.MeshStandardMaterial({ color: "#FACC15", roughness: 0.25, metalness: 0.86 }),
    scopeLens: new three.MeshStandardMaterial({ color: "#0EA5E9", roughness: 0.08, metalness: 0.78, emissive: "#0284C7", emissiveIntensity: 0.42 }),
  };
}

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

function createGlovedArm(
  three: typeof THREE,
  mats: FpsWeaponMaterials,
  isLeft: boolean,
): THREE.Group {
  const arm = new three.Group();
  const sign = isLeft ? -1 : 1;
  // Tactical cuffed forearm sleeve angled back toward the shoulder
  const forearm = addBox(three, arm, 0.088, 0.082, 0.34, mats.sleeve, sign * 0.045, -0.05, 0.19, -0.22, sign * 0.28, 0);
  forearm.name = isLeft ? "left-forearm" : "right-forearm";
  // Wrist cuff strap + tactical sports watch on left wrist
  addBox(three, arm, 0.094, 0.088, 0.032, mats.polymer, sign * 0.015, -0.015, 0.045, -0.1, sign * 0.14, 0);
  if (isLeft) {
    addBox(three, arm, 0.042, 0.018, 0.044, mats.darkSteel, 0, 0.042, 0.046);
    addBox(three, arm, 0.028, 0.008, 0.03, mats.watchGlow, 0, 0.05, 0.046);
  }
  // Gloved palm
  addBox(three, arm, 0.078, 0.068, 0.095, mats.glove, 0, 0, -0.01);
  // Carbon knuckle guard + thumb wrap
  addBox(three, arm, 0.082, 0.022, 0.032, mats.knuckle, 0, 0.028, -0.025);
  addBox(three, arm, 0.03, 0.034, 0.068, mats.glove, -sign * 0.042, 0.008, -0.028, 0.15, sign * 0.25, 0);
  // Wrapped fingers
  addBox(three, arm, 0.072, 0.05, 0.042, mats.glove, -sign * 0.012, -0.018, -0.055, 0.25, 0, 0);
  return arm;
}

/**
 * Builds a sculpted low-poly first-person weapon model with gloved tactical hands
 * and animatable sub-parts (magazine, bolt/slide, pump forend).
 */
export function buildDetailedFpsWeaponModel(
  three: typeof THREE,
  id: FpsWeaponId,
  mats: FpsWeaponMaterials,
): BuiltFpsWeaponModel {
  const root = new three.Group();
  const rightArm = createGlovedArm(three, mats, false);
  const leftArm = createGlovedArm(three, mats, true);

  if (id === "usp" || id === "p90" || id === "famas" || id === "scout") {
    return buildExtraFpsWeaponModel(three, id, mats, root, rightArm, leftArm);
  }

  if (id === "knife") {
    rightArm.position.set(0.02, -0.04, 0.09);
    leftArm.visible = false;
    root.add(rightArm, leftArm);

    addBox(three, root, 0.042, 0.046, 0.15, mats.polymer, 0, -0.004, 0.05);
    addBox(three, root, 0.046, 0.05, 0.025, mats.knuckle, 0, -0.004, 0.115);
    addBox(three, root, 0.088, 0.028, 0.022, mats.gunmetal, 0, 0.008, -0.022);
    // Tanto blade + bevel tip + fuller groove
    addBox(three, root, 0.014, 0.052, 0.21, mats.chrome, 0, 0.012, -0.13);
    addBox(three, root, 0.016, 0.012, 0.14, mats.darkSteel, 0, 0.024, -0.12);
    addBox(three, root, 0.012, 0.034, 0.068, mats.chrome, 0, 0.004, -0.25, 0.34, 0, 0);

    return { root, leftArm, leftArmRestPos: leftArm.position.clone(), muzzleZ: -0.3, muzzleY: 0.01 };
  }

  if (id === "deagle") {
    rightArm.position.set(0.015, -0.08, 0.11);
    leftArm.position.set(-0.045, -0.095, 0.085);
    leftArm.rotation.set(0.12, -0.32, 0.18);
    root.add(rightArm, leftArm);

    // Lower receiver & grip
    addBox(three, root, 0.052, 0.042, 0.3, mats.darkSteel, 0, -0.002, -0.04);
    addBox(three, root, 0.048, 0.145, 0.082, mats.polymer, 0, -0.078, 0.068, 0.24, 0, 0);
    addBox(three, root, 0.014, 0.045, 0.06, mats.darkSteel, 0, -0.035, -0.015);
    // Beveled chrome blowback slide (animatable!)
    const slide = new three.Group();
    addBox(three, slide, 0.06, 0.072, 0.34, mats.chrome, 0, 0.048, -0.065);
    addBox(three, slide, 0.046, 0.018, 0.33, mats.gunmetal, 0, 0.088, -0.065);
    addBox(three, slide, 0.016, 0.016, 0.022, mats.darkSteel, 0, 0.1, -0.21);
    addBox(three, slide, 0.006, 0.006, 0.006, mats.reticleGlow, 0, 0.105, -0.2);
    addBox(three, slide, 0.044, 0.015, 0.018, mats.darkSteel, 0, 0.098, 0.085);
    addBox(three, slide, 0.005, 0.005, 0.005, mats.reticleGlow, -0.014, 0.103, 0.086);
    addBox(three, slide, 0.005, 0.005, 0.005, mats.reticleGlow, 0.014, 0.103, 0.086);
    root.add(slide);
    // Magazine inside grip
    const magGroup = new three.Group();
    magGroup.position.set(0, -0.095, 0.072);
    addBox(three, magGroup, 0.036, 0.14, 0.062, mats.gunmetal, 0, 0, 0, 0.24, 0, 0);
    root.add(magGroup);

    return {
      root,
      magGroup,
      magRestPos: magGroup.position.clone(),
      boltMesh: slide,
      boltRestZ: 0,
      leftArm,
      leftArmRestPos: leftArm.position.clone(),
      muzzleZ: -0.28,
      muzzleY: 0.048,
    };
  }

  if (id === "ak47") {
    rightArm.position.set(0.02, -0.09, 0.16);
    leftArm.position.set(-0.03, -0.05, -0.26);
    leftArm.rotation.set(0.15, -0.35, 0.25);
    root.add(rightArm, leftArm);

    // Receiver + dust cover + pistol grip + laminated wood stock
    addBox(three, root, 0.068, 0.092, 0.42, mats.darkSteel, 0, 0, 0.01);
    addBox(three, root, 0.056, 0.028, 0.34, mats.gunmetal, 0, 0.056, 0.04);
    addBox(three, root, 0.044, 0.13, 0.068, mats.wood, 0, -0.09, 0.11, 0.28, 0, 0);
    addBox(three, root, 0.058, 0.105, 0.24, mats.wood, 0, -0.02, 0.32, -0.08, 0, 0);
    // Wood handguard + gas tube + barrel + muzzle brake + front sight post
    addBox(three, root, 0.072, 0.076, 0.25, mats.wood, 0, 0.002, -0.29);
    addCyl(three, root, 0.014, 0.014, 0.24, 8, mats.darkSteel, 0, 0.045, -0.31);
    addCyl(three, root, 0.015, 0.016, 0.42, 8, mats.gunmetal, 0, 0.018, -0.49);
    addCyl(three, root, 0.022, 0.02, 0.065, 8, mats.darkSteel, 0, 0.018, -0.7);
    addBox(three, root, 0.018, 0.055, 0.026, mats.darkSteel, 0, 0.056, -0.62);
    addBox(three, root, 0.006, 0.006, 0.006, mats.reticleGlow, 0, 0.082, -0.618);
    // Ejection port brass glint + charging handle (animatable!)
    addBox(three, root, 0.01, 0.022, 0.068, mats.brass, 0.032, 0.028, -0.04);
    const bolt = addBox(three, root, 0.045, 0.018, 0.032, mats.chrome, 0.048, 0.03, -0.04);
    // Iconic curved banana mag (2 angled segments)
    const magGroup = new three.Group();
    magGroup.position.set(0, -0.11, -0.11);
    addBox(three, magGroup, 0.044, 0.13, 0.078, mats.wood, 0, 0, 0, -0.18, 0, 0);
    addBox(three, magGroup, 0.042, 0.12, 0.074, mats.wood, 0, -0.1, -0.038, -0.44, 0, 0);
    root.add(magGroup);

    return {
      root,
      magGroup,
      magRestPos: magGroup.position.clone(),
      boltMesh: bolt,
      boltRestZ: -0.04,
      leftArm,
      leftArmRestPos: leftArm.position.clone(),
      muzzleZ: -0.76,
      muzzleY: 0.02,
    };
  }

  if (id === "m4a1") {
    rightArm.position.set(0.02, -0.09, 0.16);
    leftArm.position.set(-0.028, -0.055, -0.28);
    leftArm.rotation.set(0.14, -0.32, 0.22);
    root.add(rightArm, leftArm);

    // Upper/lower receiver + buffer tube & collapsible stock + grip
    addBox(three, root, 0.064, 0.094, 0.42, mats.darkSteel, 0, 0.002, 0.02);
    addBox(three, root, 0.042, 0.13, 0.068, mats.polymer, 0, -0.09, 0.12, 0.25, 0, 0);
    addCyl(three, root, 0.024, 0.024, 0.22, 8, mats.gunmetal, 0, 0.018, 0.31);
    addBox(three, root, 0.056, 0.12, 0.12, mats.polymer, 0, -0.01, 0.38);
    // Picatinny quad rail + suppressor
    addBox(three, root, 0.068, 0.072, 0.3, mats.gunmetal, 0, 0.008, -0.31);
    addBox(three, root, 0.03, 0.014, 0.56, mats.darkSteel, 0, 0.052, -0.15);
    addCyl(three, root, 0.024, 0.024, 0.28, 10, mats.polymer, 0, 0.014, -0.58);
    // Holographic optic hood + tinted lens + glowing reticle dot
    addBox(three, root, 0.052, 0.014, 0.11, mats.polymer, 0, 0.062, 0.01);
    addBox(three, root, 0.008, 0.048, 0.09, mats.polymer, -0.024, 0.09, 0.01);
    addBox(three, root, 0.008, 0.048, 0.09, mats.polymer, 0.024, 0.09, 0.01);
    addBox(three, root, 0.056, 0.01, 0.09, mats.polymer, 0, 0.114, 0.01);
    addBox(three, root, 0.007, 0.007, 0.007, mats.reticleGlow, 0, 0.09, -0.02);
    addBox(three, root, 0.01, 0.022, 0.064, mats.brass, 0.031, 0.024, -0.02);
    // Charging handle + STANAG mag
    const bolt = addBox(three, root, 0.056, 0.018, 0.036, mats.gunmetal, 0, 0.056, 0.19);
    const magGroup = new three.Group();
    magGroup.position.set(0, -0.12, -0.095);
    addBox(three, magGroup, 0.042, 0.2, 0.076, mats.gunmetal, 0, 0, 0, -0.1, 0, 0);
    root.add(magGroup);

    return {
      root,
      magGroup,
      magRestPos: magGroup.position.clone(),
      boltMesh: bolt,
      boltRestZ: 0.19,
      leftArm,
      leftArmRestPos: leftArm.position.clone(),
      muzzleZ: -0.74,
      muzzleY: 0.016,
    };
  }

  if (id === "mp5") {
    rightArm.position.set(0.02, -0.08, 0.14);
    leftArm.position.set(-0.026, -0.045, -0.2);
    leftArm.rotation.set(0.12, -0.34, 0.22);
    root.add(rightArm, leftArm);

    addBox(three, root, 0.058, 0.086, 0.36, mats.darkSteel, 0, 0, 0.01);
    addBox(three, root, 0.04, 0.125, 0.064, mats.polymer, 0, -0.085, 0.1, 0.24, 0, 0);
    addBox(three, root, 0.062, 0.064, 0.18, mats.polymer, 0, -0.005, -0.22);
    addCyl(three, root, 0.017, 0.017, 0.2, 8, mats.gunmetal, 0, 0.016, -0.34);
    // Hooded front sight + drum rear sight
    addCyl(three, root, 0.02, 0.02, 0.03, 8, mats.darkSteel, 0, 0.05, -0.32);
    addCyl(three, root, 0.018, 0.018, 0.028, 8, mats.gunmetal, 0, 0.052, 0.08, 0);
    const bolt = addBox(three, root, 0.036, 0.016, 0.024, mats.chrome, -0.042, 0.034, -0.22);
    const magGroup = new three.Group();
    magGroup.position.set(0, -0.125, -0.085);
    addBox(three, magGroup, 0.034, 0.21, 0.054, mats.gunmetal, 0, 0, 0, -0.18, 0, 0);
    root.add(magGroup);

    return {
      root,
      magGroup,
      magRestPos: magGroup.position.clone(),
      boltMesh: bolt,
      boltRestZ: -0.22,
      leftArm,
      leftArmRestPos: leftArm.position.clone(),
      muzzleZ: -0.46,
      muzzleY: 0.018,
    };
  }

  if (id === "shotgun") {
    rightArm.position.set(0.02, -0.085, 0.18);
    leftArm.position.set(-0.026, -0.052, -0.33);
    leftArm.rotation.set(0.14, -0.3, 0.2);
    root.add(rightArm, leftArm);

    addBox(three, root, 0.072, 0.09, 0.42, mats.darkSteel, 0, 0, 0.02);
    addBox(three, root, 0.06, 0.105, 0.24, mats.wood, 0, -0.025, 0.3, -0.12, 0, 0);
    addCyl(three, root, 0.021, 0.021, 0.6, 10, mats.gunmetal, 0, 0.028, -0.4);
    addCyl(three, root, 0.018, 0.018, 0.54, 8, mats.darkSteel, 0, -0.014, -0.38);
    // Sliding pump forend (animatable!)
    const pump = addBox(three, root, 0.078, 0.068, 0.22, mats.wood, 0, -0.018, -0.34);
    const bolt = addBox(three, root, 0.016, 0.032, 0.09, mats.chrome, 0.036, 0.015, -0.04);

    return {
      root,
      boltMesh: bolt,
      boltRestZ: -0.04,
      pumpMesh: pump,
      pumpRestZ: -0.34,
      leftArm,
      leftArmRestPos: leftArm.position.clone(),
      muzzleZ: -0.72,
      muzzleY: 0.028,
    };
  }

  // AWP Magnum Sniper
  rightArm.position.set(0.02, -0.09, 0.18);
  leftArm.position.set(-0.028, -0.055, -0.3);
  leftArm.rotation.set(0.14, -0.3, 0.2);
  root.add(rightArm, leftArm);

  addBox(three, root, 0.072, 0.098, 0.54, mats.olive, 0, -0.004, 0.02);
  addBox(three, root, 0.062, 0.11, 0.24, mats.olive, 0, -0.018, 0.34);
  addCyl(three, root, 0.019, 0.023, 0.7, 10, mats.darkSteel, 0, 0.026, -0.56);
  addBox(three, root, 0.046, 0.04, 0.08, mats.gunmetal, 0, 0.026, -0.92);
  // Multi-ring telescopic scope + tinted front lens
  addCyl(three, root, 0.028, 0.026, 0.36, 10, mats.polymer, 0, 0.105, -0.04);
  addCyl(three, root, 0.036, 0.028, 0.09, 10, mats.polymer, 0, 0.105, -0.24);
  addCyl(three, root, 0.03, 0.03, 0.012, 10, mats.scopeLens, 0, 0.105, -0.285);
  addBox(three, root, 0.036, 0.038, 0.026, mats.gunmetal, 0, 0.068, -0.12);
  addBox(three, root, 0.036, 0.038, 0.026, mats.gunmetal, 0, 0.068, 0.06);
  // Folded tactical bipod legs + bolt handle (animatable!)
  addCyl(three, root, 0.008, 0.008, 0.24, 6, mats.gunmetal, -0.036, -0.035, -0.44);
  addCyl(three, root, 0.008, 0.008, 0.24, 6, mats.gunmetal, 0.036, -0.035, -0.44);
  const bolt = addBox(three, root, 0.062, 0.02, 0.022, mats.chrome, 0.052, 0.036, 0.08);
  const magGroup = new three.Group();
  magGroup.position.set(0, -0.095, -0.08);
  addBox(three, magGroup, 0.048, 0.135, 0.095, mats.polymer, 0, 0, 0);
  root.add(magGroup);

  return {
    root,
    magGroup,
    magRestPos: magGroup.position.clone(),
    boltMesh: bolt,
    boltRestZ: 0.08,
    leftArm,
    leftArmRestPos: leftArm.position.clone(),
    muzzleZ: -0.96,
    muzzleY: 0.028,
  };
}
