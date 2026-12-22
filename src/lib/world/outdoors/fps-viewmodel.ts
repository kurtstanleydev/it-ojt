import type * as THREE from "three";
import type { FpsCombatantState, FpsWeaponId } from "@/lib/world/fps/fps-types";
import { getFpsWeaponSpec } from "@/lib/world/fps/fps-weapons";
import {
  buildDetailedFpsWeaponModel,
  createFpsWeaponMaterials,
  type BuiltFpsWeaponModel,
} from "@/lib/world/outdoors/fps-weapon-models";
import { disposeObject3DTree } from "@/lib/world/three-utils";

export interface FpsViewmodelRig {
  root: THREE.Group;
  sync: (self: FpsCombatantState, dt: number, aspect?: number, strafeInput?: number, allowDynamicLight?: boolean) => void;
  dispose: () => void;
}

/**
 * First-person 3D weapon & gloved-hands viewmodel rig attached to the camera.
 * Supports multi-stage reload animations (tilt -> mag drop -> mag insert -> bolt/pump rack),
 * equip draw raise, per-weapon cycling (Deagle slide, Shotgun pump, AWP bolt, Knife slash),
 * strafe banking, figure-8 walk bob, and jump-landing spring dip.
 */
export function createFpsViewmodelRig(three: typeof THREE): FpsViewmodelRig {
  const root = new three.Group();
  const pivot = new three.Group();
  root.add(pivot);

  const mats = createFpsWeaponMaterials(three);
  const weapons: Record<FpsWeaponId, BuiltFpsWeaponModel> = {
    knife: buildDetailedFpsWeaponModel(three, "knife", mats),
    usp: buildDetailedFpsWeaponModel(three, "usp", mats),
    deagle: buildDetailedFpsWeaponModel(three, "deagle", mats),
    ak47: buildDetailedFpsWeaponModel(three, "ak47", mats),
    m4a1: buildDetailedFpsWeaponModel(three, "m4a1", mats),
    famas: buildDetailedFpsWeaponModel(three, "famas", mats),
    mp5: buildDetailedFpsWeaponModel(three, "mp5", mats),
    p90: buildDetailedFpsWeaponModel(three, "p90", mats),
    shotgun: buildDetailedFpsWeaponModel(three, "shotgun", mats),
    scout: buildDetailedFpsWeaponModel(three, "scout", mats),
    awp: buildDetailedFpsWeaponModel(three, "awp", mats),
  };

  for (const w of Object.values(weapons)) {
    w.root.visible = false;
    // Prevent camera-attached viewmodel parts from vanishing at steep pitch/angles
    w.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) obj.frustumCulled = false;
    });
    pivot.add(w.root);
  }

  const flashMat = new three.MeshBasicMaterial({
    color: "#FEF08A",
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    side: three.DoubleSide,
  });
  const flashCoreMat = new three.MeshBasicMaterial({
    color: "#FFFFFF",
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const muzzleFlash = new three.Group();
  const bladeGeo = new three.PlaneGeometry(0.18, 0.055);
  const b1 = new three.Mesh(bladeGeo, flashMat);
  const b2 = new three.Mesh(bladeGeo, flashMat);
  b2.rotation.z = Math.PI * 0.5;
  const b3 = new three.Mesh(bladeGeo, flashMat);
  b3.rotation.z = Math.PI * 0.25;
  const b4 = new three.Mesh(bladeGeo, flashMat);
  b4.rotation.z = -Math.PI * 0.25;
  const flashCore = new three.Mesh(new three.OctahedronGeometry(0.036, 0), flashCoreMat);
  muzzleFlash.add(b1, b2, b3, b4, flashCore);
  muzzleFlash.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) obj.frustumCulled = false;
  });
  muzzleFlash.visible = false;
  pivot.add(muzzleFlash);

  const muzzleLight = new three.PointLight("#FDE047", 0, 5.5, 2);
  muzzleLight.position.set(0, 0.04, -0.65);
  pivot.add(muzzleLight);

  let currentWeapon: FpsWeaponId | null = null;
  let lastShotSeq = -1;
  let wasGrounded = true;
  let kickZ = 0;
  let kickPitch = 0;
  let adsBlend = 0;
  let slashT = 0;
  let slashSide = 1;
  let cycleT = 0;
  let strafeRoll = 0;
  let sprintBlend = 0;
  let crouchBlend = 0;
  let kickRoll = 0;
  let landDip = 0;
  let landVel = 0;
  let prevYaw = 0;
  let prevPitch = 0;
  let swayX = 0;
  let swayY = 0;
  let idleTime = 0;

  return {
    root,
    sync(self: FpsCombatantState, dt: number, aspect = 1.6, strafeInput = 0, allowDynamicLight = true) {
      const activeSpec = getFpsWeaponSpec(self.weapon);
      root.visible = self.alive && !(self.scoped && activeSpec.hasScope);
      if (!root.visible) return;

      if (currentWeapon !== self.weapon) {
        if (currentWeapon) weapons[currentWeapon].root.visible = false;
        currentWeapon = self.weapon;
        weapons[currentWeapon].root.visible = true;
        cycleT = 0;
        slashT = 0;
      }

      const model = weapons[currentWeapon];
      const spec = getFpsWeaponSpec(currentWeapon);
      const isKnife = currentWeapon === "knife";

      // Detect newly fired shot via monotonic shotSeq
      if (lastShotSeq !== -1 && self.shotSeq !== lastShotSeq) {
        if (isKnife) {
          slashT = 1;
          slashSide = -slashSide;
        } else {
          kickZ = Math.min(0.13, 0.055 + spec.recoilPitchRad * 0.95);
          kickPitch = Math.min(0.28, 0.08 + spec.recoilPitchRad * 1.9);
          kickRoll = (Math.random() - 0.5) * Math.min(0.14, 0.05 + spec.recoilPitchRad * 1.2);
          cycleT = 1;
        }
      }
      lastShotSeq = self.shotSeq;

      // Smooth spring-damped mouse look-sway inertia + subtle breathing idle
      idleTime += dt;
      let dYaw = self.yaw - prevYaw;
      if (dYaw > Math.PI) dYaw -= Math.PI * 2;
      if (dYaw < -Math.PI) dYaw += Math.PI * 2;
      const dPitch = self.pitch - prevPitch;
      prevYaw = self.yaw;
      prevPitch = self.pitch;
      const swayClamp = (v: number) => Math.max(-0.045, Math.min(0.045, v));
      const swayMult = 1 - adsBlend * 0.75;
      swayX += (swayClamp(-dYaw * 0.42 * swayMult) - swayX) * Math.min(1, dt * 13);
      swayY += (swayClamp(-dPitch * 0.34 * swayMult) - swayY) * Math.min(1, dt * 13);
      const breathY = Math.sin(idleTime * 2.15) * 0.0028 * swayMult;
      const breathX = Math.cos(idleTime * 1.075) * 0.0018 * swayMult;

      // Landing spring dip when transitioning airborne -> grounded
      if (!wasGrounded && self.grounded) {
        landVel = -0.58;
      }
      wasGrounded = self.grounded;
      landDip += landVel * dt;
      landVel += (-landDip * 85 - landVel * 14) * dt;
      landDip = Math.max(-0.085, Math.min(0.04, landDip));

      // Decay recoil kick, slash, and weapon action cycle
      kickZ += (0 - kickZ) * Math.min(1, dt * 18);
      kickPitch += (0 - kickPitch) * Math.min(1, dt * 16);
      kickRoll += (0 - kickRoll) * Math.min(1, dt * 18);
      slashT = Math.max(0, slashT - dt * 4.8);
      const cycleSpeed = currentWeapon === "awp" ? 1.05 : currentWeapon === "scout" ? 1.35 : currentWeapon === "shotgun" ? 1.8 : 9.5;
      cycleT = Math.max(0, cycleT - dt * cycleSpeed);

      // Smooth ADS + sprint tilt + crouch tactical cant + strafe banking + figure-8 walk bob
      adsBlend += ((self.scoped ? 1 : 0) - adsBlend) * Math.min(1, dt * 16);
      sprintBlend += ((self.sprinting ? 1 : 0) - sprintBlend) * Math.min(1, dt * 11);
      crouchBlend += ((self.crouching ? 1 : 0) - crouchBlend) * Math.min(1, dt * 12);
      strafeRoll += (-strafeInput * 0.065 - strafeRoll) * Math.min(1, dt * 12);

      const speed = Math.min(1, Math.hypot(self.vx, self.vz) / 7.2);
      const bobScale = (1 - adsBlend * 0.72) * (self.grounded ? 1 : 0.25);
      const bobX = Math.cos(self.walkPhase) * 0.015 * speed * bobScale;
      const bobY = Math.abs(Math.sin(self.walkPhase)) * 0.015 * speed * bobScale;
      const airDip = self.grounded ? 0 : Math.max(-0.045, Math.min(0.045, -self.vy * 0.006));

      // Equip draw raise curve (0 when ready, 1 right on switch)
      const equipFrac = spec.equipSec > 0 ? Math.min(1, self.equipTimer / spec.equipSec) : 0;
      const equipEase = equipFrac * equipFrac;

      // Multi-stage reload animation (tilt -> mag drop -> mag insert -> bolt/pump rack)
      let relPosX = 0;
      let relPosY = 0;
      let relPosZ = 0;
      let relRotX = 0;
      let relRotY = 0;
      let relRotZ = 0;

      // Reset animated sub-parts to rest positions before applying stage offsets
      if (model.magGroup && model.magRestPos) {
        model.magGroup.position.copy(model.magRestPos);
        model.magGroup.rotation.set(0, 0, 0);
      }
      if (model.boltMesh && model.boltRestZ !== undefined) {
        model.boltMesh.position.z = model.boltRestZ;
        model.boltMesh.rotation.z = 0;
      }
      if (model.pumpMesh && model.pumpRestZ !== undefined) {
        model.pumpMesh.position.z = model.pumpRestZ;
      }
      model.leftArm.position.copy(model.leftArmRestPos);

      if (self.reloadTimer > 0 && spec.reloadSec > 0) {
        const p = Math.max(0, Math.min(1, 1 - self.reloadTimer / spec.reloadSec));
        const tilt = p < 0.18 ? p / 0.18 : p > 0.86 ? (1 - p) / 0.14 : 1;
        relRotZ = 0.42 * tilt;
        relRotX = -0.22 * tilt;
        relRotY = 0.18 * tilt;
        relPosX = -0.04 * tilt;
        relPosY = -0.055 * tilt;

        if (model.magGroup && model.magRestPos) {
          if (p >= 0.18 && p < 0.48) {
            const d = (p - 0.18) / 0.3;
            model.magGroup.position.y = model.magRestPos.y - d * 0.24;
            model.leftArm.position.y = model.leftArmRestPos.y - d * 0.16;
          } else if (p >= 0.48 && p < 0.74) {
            const u = 1 - (p - 0.48) / 0.26;
            model.magGroup.position.y = model.magRestPos.y - u * 0.24;
            model.leftArm.position.y = model.leftArmRestPos.y - u * 0.16;
            if (p > 0.7) relPosY += 0.018; // mag seat jolt
          }
        }
        if (p >= 0.74 && p < 0.94) {
          const rack = Math.sin(((p - 0.74) / 0.2) * Math.PI);
          if (model.boltMesh && model.boltRestZ !== undefined) {
            model.boltMesh.position.z = model.boltRestZ + rack * 0.08;
          }
          if (model.pumpMesh && model.pumpRestZ !== undefined) {
            model.pumpMesh.position.z = model.pumpRestZ + rack * 0.11;
            model.leftArm.position.z = model.leftArmRestPos.z + rack * 0.11;
          }
          relPosZ += rack * 0.025;
        }
      } else if (cycleT > 0 && !isKnife) {
        // Post-shot weapon cycling (Deagle blowback, Shotgun pump, AWP bolt-lift)
        const pulse = Math.sin(cycleT * Math.PI);
        if ((currentWeapon === "deagle" || currentWeapon === "usp") && model.boltMesh && model.boltRestZ !== undefined) {
          model.boltMesh.position.z = model.boltRestZ + pulse * 0.065;
        } else if (currentWeapon === "shotgun" && model.pumpMesh && model.pumpRestZ !== undefined && cycleT < 0.78) {
          const pumpArc = Math.sin((cycleT / 0.78) * Math.PI);
          model.pumpMesh.position.z = model.pumpRestZ + pumpArc * 0.11;
          model.leftArm.position.z = model.leftArmRestPos.z + pumpArc * 0.11;
          relRotX += pumpArc * 0.12;
        } else if ((currentWeapon === "awp" || currentWeapon === "scout") && model.boltMesh && model.boltRestZ !== undefined && cycleT < 0.82) {
          const boltArc = Math.sin((cycleT / 0.82) * Math.PI);
          model.boltMesh.position.z = model.boltRestZ + boltArc * 0.085;
          model.boltMesh.rotation.z = boltArc * 0.55;
          relRotZ += boltArc * 0.16;
        }
      }

      const hipX = aspect < 0.85 ? 0.16 : 0.245;
      const adsX = hipX * (1 - adsBlend);
      const adsY = -0.225 + 0.068 * adsBlend;
      const slashForward = isKnife ? -Math.sin(slashT * Math.PI) * 0.26 : 0;
      const slashRoll = isKnife ? Math.sin(slashT * Math.PI) * 0.98 * slashSide : 0;

      pivot.position.set(
        adsX + bobX + breathX + swayX + relPosX - sprintBlend * 0.055,
        adsY - bobY + breathY + swayY + landDip + airDip - equipEase * 0.26 + relPosY - sprintBlend * 0.045,
        -0.46 + kickZ + slashForward + relPosZ,
      );
      pivot.rotation.set(
        self.recoilPitch * 1.15 + kickPitch - equipEase * 0.52 + relRotX - Math.abs(slashRoll) * 0.32 - sprintBlend * 0.18 + swayY * 1.6,
        -self.recoilYaw * 0.95 + relRotY + slashRoll * 0.48 + sprintBlend * 0.38 - swayX * 2.2,
        strafeRoll + kickRoll + crouchBlend * 0.065 * (1 - adsBlend) + relRotZ + slashRoll + sprintBlend * 0.14 - swayX * 1.4,
      );

      muzzleFlash.visible = self.muzzleFlashTimer > 0 && !isKnife;
      if (muzzleFlash.visible) {
        muzzleFlash.position.set(0, model.muzzleY, model.muzzleZ);
        muzzleFlash.rotation.z = Math.random() * Math.PI;
        const s = 0.72 + Math.random() * 0.58;
        muzzleFlash.scale.set(s, s, s);
        muzzleLight.position.set(0, model.muzzleY + 0.02, model.muzzleZ);
        muzzleLight.intensity = allowDynamicLight ? 2.4 : 0;
      } else if (muzzleLight.intensity > 0) {
        muzzleLight.intensity = 0;
      }
    },
    dispose() {
      disposeObject3DTree(three, root);
    },
  };
}
