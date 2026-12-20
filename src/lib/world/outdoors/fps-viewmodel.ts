import type * as THREE from "three";
import type { FpsCombatantState, FpsWeaponId } from "@/lib/world/fps/fps-types";
import { disposeObject3DTree } from "@/lib/world/three-utils";

export interface FpsViewmodelRig {
  root: THREE.Group;
  sync: (self: FpsCombatantState, dt: number, aspect?: number) => void;
  dispose: () => void;
}

function buildWeaponSilhouette(
  three: typeof THREE,
  id: FpsWeaponId,
  darkSteel: THREE.Material,
  gunmetal: THREE.Material,
  woodMat: THREE.Material,
  oliveMat: THREE.Material,
  chromeMat: THREE.Material,
): THREE.Group {
  const g = new three.Group();
  if (id === "knife") {
    const handle = new three.Mesh(new three.BoxGeometry(0.045, 0.045, 0.16), darkSteel);
    handle.position.set(0, 0, 0.06);
    const guard = new three.Mesh(new three.BoxGeometry(0.09, 0.03, 0.025), gunmetal);
    guard.position.set(0, 0.01, -0.02);
    const blade = new three.Mesh(new three.BoxGeometry(0.018, 0.055, 0.24), chromeMat);
    blade.position.set(0, 0.01, -0.14);
    g.add(handle, guard, blade);
    return g;
  }
  if (id === "deagle") {
    const slide = new three.Mesh(new three.BoxGeometry(0.058, 0.072, 0.34), chromeMat);
    slide.position.set(0, 0.045, -0.06);
    const frame = new three.Mesh(new three.BoxGeometry(0.052, 0.04, 0.28), darkSteel);
    frame.position.set(0, 0.0, -0.03);
    const grip = new three.Mesh(new three.BoxGeometry(0.048, 0.14, 0.085), darkSteel);
    grip.position.set(0, -0.075, 0.07);
    grip.rotation.x = 0.22;
    g.add(slide, frame, grip);
    return g;
  }
  if (id === "ak47") {
    const body = new three.Mesh(new three.BoxGeometry(0.068, 0.095, 0.44), darkSteel);
    const handguard = new three.Mesh(new three.BoxGeometry(0.072, 0.082, 0.26), woodMat);
    handguard.position.set(0, 0.005, -0.28);
    const barrel = new three.Mesh(new three.CylinderGeometry(0.016, 0.016, 0.42, 8), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.022, -0.44);
    const mag = new three.Mesh(new three.BoxGeometry(0.046, 0.22, 0.085), woodMat);
    mag.position.set(0, -0.14, -0.12);
    mag.rotation.x = -0.24;
    const stock = new three.Mesh(new three.BoxGeometry(0.06, 0.11, 0.24), woodMat);
    stock.position.set(0, -0.02, 0.32);
    g.add(body, handguard, barrel, mag, stock);
    return g;
  }
  if (id === "m4a1") {
    const body = new three.Mesh(new three.BoxGeometry(0.066, 0.095, 0.46), darkSteel);
    const rail = new three.Mesh(new three.BoxGeometry(0.068, 0.078, 0.3), gunmetal);
    rail.position.set(0, 0.006, -0.3);
    const suppressor = new three.Mesh(new three.CylinderGeometry(0.024, 0.024, 0.26, 8), darkSteel);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.018, -0.54);
    const sight = new three.Mesh(new three.BoxGeometry(0.045, 0.048, 0.12), gunmetal);
    sight.position.set(0, 0.072, 0.02);
    const mag = new three.Mesh(new three.BoxGeometry(0.044, 0.19, 0.078), gunmetal);
    mag.position.set(0, -0.13, -0.1);
    g.add(body, rail, suppressor, sight, mag);
    return g;
  }
  if (id === "mp5") {
    const body = new three.Mesh(new three.BoxGeometry(0.062, 0.088, 0.38), darkSteel);
    const barrel = new three.Mesh(new three.CylinderGeometry(0.018, 0.018, 0.22, 8), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.015, -0.28);
    const mag = new three.Mesh(new three.BoxGeometry(0.036, 0.2, 0.056), gunmetal);
    mag.position.set(0, -0.13, -0.08);
    mag.rotation.x = -0.18;
    g.add(body, barrel, mag);
    return g;
  }
  if (id === "shotgun") {
    const body = new three.Mesh(new three.BoxGeometry(0.074, 0.092, 0.44), darkSteel);
    const barrel = new three.Mesh(new three.CylinderGeometry(0.022, 0.022, 0.56, 8), gunmetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.028, -0.36);
    const pump = new three.Mesh(new three.BoxGeometry(0.076, 0.068, 0.22), woodMat);
    pump.position.set(0, -0.018, -0.32);
    g.add(body, barrel, pump);
    return g;
  }
  // AWP Magnum Sniper
  const body = new three.Mesh(new three.BoxGeometry(0.072, 0.1, 0.56), oliveMat);
  const barrel = new three.Mesh(new three.CylinderGeometry(0.018, 0.022, 0.66, 8), darkSteel);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.026, -0.54);
  const scope = new three.Mesh(new three.CylinderGeometry(0.032, 0.028, 0.34, 10), darkSteel);
  scope.rotation.x = Math.PI / 2;
  scope.position.set(0, 0.098, -0.04);
  const mag = new three.Mesh(new three.BoxGeometry(0.048, 0.14, 0.095), darkSteel);
  mag.position.set(0, -0.1, -0.08);
  g.add(body, barrel, scope, mag);
  return g;
}

/**
 * Builds the first-person 3D weapon viewmodel rig attached to the camera.
 * Features distinct sculpted CS weapon silhouettes, smooth walk bob, recoil kickback,
 * reload dip animation, and additive muzzle flash.
 */
export function createFpsViewmodelRig(three: typeof THREE): FpsViewmodelRig {
  const root = new three.Group();
  const pivot = new three.Group();
  root.add(pivot);

  const darkSteel = new three.MeshStandardMaterial({ color: "#1E293B", roughness: 0.42, metalness: 0.55 });
  const gunmetal = new three.MeshStandardMaterial({ color: "#475569", roughness: 0.38, metalness: 0.6 });
  const woodMat = new three.MeshStandardMaterial({ color: "#9A5B25", roughness: 0.72, metalness: 0.05 });
  const oliveMat = new three.MeshStandardMaterial({ color: "#365314", roughness: 0.62, metalness: 0.12 });
  const chromeMat = new three.MeshStandardMaterial({ color: "#CBD5E1", roughness: 0.25, metalness: 0.8 });

  const weapons: Record<FpsWeaponId, THREE.Group> = {
    knife: buildWeaponSilhouette(three, "knife", darkSteel, gunmetal, woodMat, oliveMat, chromeMat),
    deagle: buildWeaponSilhouette(three, "deagle", darkSteel, gunmetal, woodMat, oliveMat, chromeMat),
    ak47: buildWeaponSilhouette(three, "ak47", darkSteel, gunmetal, woodMat, oliveMat, chromeMat),
    m4a1: buildWeaponSilhouette(three, "m4a1", darkSteel, gunmetal, woodMat, oliveMat, chromeMat),
    mp5: buildWeaponSilhouette(three, "mp5", darkSteel, gunmetal, woodMat, oliveMat, chromeMat),
    shotgun: buildWeaponSilhouette(three, "shotgun", darkSteel, gunmetal, woodMat, oliveMat, chromeMat),
    awp: buildWeaponSilhouette(three, "awp", darkSteel, gunmetal, woodMat, oliveMat, chromeMat),
  };

  for (const w of Object.values(weapons)) {
    w.visible = false;
    pivot.add(w);
  }

  const flashMat = new three.MeshBasicMaterial({
    color: "#FDE047",
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const muzzleFlash = new three.Mesh(new three.OctahedronGeometry(0.085, 0), flashMat);
  muzzleFlash.position.set(0, 0.02, -0.68);
  muzzleFlash.visible = false;
  pivot.add(muzzleFlash);

  let currentWeapon: FpsWeaponId | null = null;
  let kickZ = 0;
  let adsBlend = 0;
  let slashT = 0;

  return {
    root,
    sync(self: FpsCombatantState, dt: number, aspect = 1.6) {
      root.visible = self.alive && !(self.scoped && self.weapon === "awp");
      if (!root.visible) return;

      if (currentWeapon !== self.weapon) {
        if (currentWeapon) weapons[currentWeapon].visible = false;
        currentWeapon = self.weapon;
        weapons[currentWeapon].visible = true;
      }

      const speed = Math.min(1, Math.hypot(self.vx, self.vz) / 7.2);
      const bobX = Math.cos(self.walkPhase) * 0.014 * speed;
      const bobY = Math.abs(Math.sin(self.walkPhase)) * 0.014 * speed;

      const isKnife = self.weapon === "knife";
      if (isKnife && self.muzzleFlashTimer > 0) {
        slashT = 1;
      } else {
        slashT = Math.max(0, slashT - dt * 5.2);
      }

      const targetKick = !isKnife && self.muzzleFlashTimer > 0 ? 0.095 : 0;
      kickZ += (targetKick - kickZ) * Math.min(1, dt * 24);

      adsBlend += ((self.scoped ? 1 : 0) - adsBlend) * Math.min(1, dt * 16);
      const hipX = aspect < 0.85 ? 0.165 : 0.25;
      const adsX = hipX * (1 - adsBlend);
      const adsY = -0.23 + 0.07 * adsBlend;

      const reloadDip = self.reloadTimer > 0 ? -0.18 : 0;
      const reloadTilt = self.reloadTimer > 0 ? -0.65 : 0;
      const slashForward = isKnife ? -Math.sin(slashT * Math.PI) * 0.22 : 0;
      const slashRoll = isKnife ? Math.sin(slashT * Math.PI) * 0.9 : 0;

      pivot.position.set(adsX + bobX, adsY - bobY + reloadDip, -0.46 + kickZ + slashForward);
      pivot.rotation.set(
        self.recoilPitch * 1.45 + reloadTilt - slashRoll * 0.35,
        -self.recoilYaw * 1.1 + slashRoll * 0.45,
        (self.reloadTimer > 0 ? 0.35 : 0) + slashRoll,
      );

      muzzleFlash.visible = self.muzzleFlashTimer > 0 && !isKnife;
      if (muzzleFlash.visible) {
        muzzleFlash.rotation.z += dt * 38;
        const s = 0.8 + Math.random() * 0.55;
        muzzleFlash.scale.set(s, s, s * 1.6);
      }
    },
    dispose() {
      disposeObject3DTree(three, root);
    },
  };
}
