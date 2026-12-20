import type * as THREE from "three";
import type { FpsCombatantState, FpsWeaponId } from "@/lib/world/fps/fps-types";

export interface FpsOpponentAssetCache {
  legGeo: THREE.BoxGeometry;
  bootGeo: THREE.BoxGeometry;
  kneePadGeo: THREE.BoxGeometry;
  torsoGeo: THREE.BoxGeometry;
  vestGeo: THREE.BoxGeometry;
  packGeo: THREE.BoxGeometry;
  antennaGeo: THREE.CylinderGeometry;
  pouchGeo: THREE.BoxGeometry;
  shoulderGeo: THREE.BoxGeometry;
  armGeo: THREE.BoxGeometry;
  headGeo: THREE.SphereGeometry;
  helmetGeo: THREE.SphereGeometry;
  nvgGeo: THREE.BoxGeometry;
  visorGeo: THREE.BoxGeometry;
  hpBgGeo: THREE.PlaneGeometry;
  hpFillGeo: THREE.PlaneGeometry;
  shieldGeo: THREE.RingGeometry;
  rifleGeo: THREE.BoxGeometry;
  sniperGeo: THREE.BoxGeometry;
  pistolGeo: THREE.BoxGeometry;
  knifeGeo: THREE.BoxGeometry;
  flashGeo: THREE.OctahedronGeometry;
  skinMat: THREE.MeshLambertMaterial;
  pantsMat: THREE.MeshLambertMaterial;
  bootMat: THREE.MeshLambertMaterial;
  helmetMat: THREE.MeshLambertMaterial;
  gunMat: THREE.MeshLambertMaterial;
  pouchMat: THREE.MeshLambertMaterial;
  hpBgMat: THREE.MeshBasicMaterial;
  shieldMat: THREE.MeshBasicMaterial;
  flashMat: THREE.MeshBasicMaterial;
}

export interface ArticulatedOpponentRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  upperBody: THREE.Group;
  armsGroup: THREE.Group;
  vestMat: THREE.MeshStandardMaterial;
  weaponMeshes: Record<"rifle" | "sniper" | "pistol" | "knife", THREE.Mesh>;
  muzzleFlash: THREE.Mesh;
  hpFill: THREE.Mesh;
  hpBarGroup: THREE.Group;
  shieldRing: THREE.Mesh;
  baseTeamHex: string;
}

export function createFpsOpponentAssetCache(three: typeof THREE): FpsOpponentAssetCache {
  return {
    legGeo: new three.BoxGeometry(0.22, 0.48, 0.24),
    bootGeo: new three.BoxGeometry(0.24, 0.14, 0.3),
    kneePadGeo: new three.BoxGeometry(0.18, 0.12, 0.08),
    torsoGeo: new three.BoxGeometry(0.56, 0.56, 0.34),
    vestGeo: new three.BoxGeometry(0.62, 0.44, 0.4),
    packGeo: new three.BoxGeometry(0.42, 0.44, 0.18),
    antennaGeo: new three.CylinderGeometry(0.01, 0.012, 0.46, 5),
    pouchGeo: new three.BoxGeometry(0.14, 0.16, 0.08),
    shoulderGeo: new three.BoxGeometry(0.18, 0.16, 0.24),
    armGeo: new three.BoxGeometry(0.15, 0.15, 0.44),
    headGeo: new three.SphereGeometry(0.26, 12, 10),
    helmetGeo: new three.SphereGeometry(0.295, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    nvgGeo: new three.BoxGeometry(0.12, 0.08, 0.09),
    visorGeo: new three.BoxGeometry(0.34, 0.1, 0.1),
    hpBgGeo: new three.PlaneGeometry(0.86, 0.11),
    hpFillGeo: new three.PlaneGeometry(0.82, 0.075),
    shieldGeo: new three.RingGeometry(0.45, 0.56, 18),
    rifleGeo: new three.BoxGeometry(0.08, 0.11, 0.78),
    sniperGeo: new three.BoxGeometry(0.085, 0.12, 1.05),
    pistolGeo: new three.BoxGeometry(0.06, 0.09, 0.32),
    knifeGeo: new three.BoxGeometry(0.03, 0.05, 0.34),
    flashGeo: new three.OctahedronGeometry(0.11, 0),
    skinMat: new three.MeshLambertMaterial({ color: "#F6D5B0" }),
    pantsMat: new three.MeshLambertMaterial({ color: "#1E293B" }),
    bootMat: new three.MeshLambertMaterial({ color: "#0F172A" }),
    helmetMat: new three.MeshLambertMaterial({ color: "#334155" }),
    gunMat: new three.MeshLambertMaterial({ color: "#111827" }),
    pouchMat: new three.MeshLambertMaterial({ color: "#475569" }),
    hpBgMat: new three.MeshBasicMaterial({ color: "#0F172A", side: three.DoubleSide }),
    shieldMat: new three.MeshBasicMaterial({ color: "#38BDF8", side: three.DoubleSide, transparent: true, opacity: 0.7 }),
    flashMat: new three.MeshBasicMaterial({ color: "#FDE047" }),
  };
}

function weaponCategory(w: FpsWeaponId): "rifle" | "sniper" | "pistol" | "knife" {
  if (w === "awp" || w === "scout") return "sniper";
  if (w === "deagle" || w === "usp") return "pistol";
  if (w === "knife") return "knife";
  return "rifle";
}

/**
 * Creates a stylized articulated tactical fighter rig (~1.68m tall, matching physics hitbox 1:1)
 * using shared BufferGeometries for near-zero GPU memory and draw overhead.
 */
export function createArticulatedOpponentRig(
  three: typeof THREE,
  cache: FpsOpponentAssetCache,
  teamColor: string,
  castShadow: boolean,
): ArticulatedOpponentRig {
  const root = new three.Group();
  const bodyPivot = new three.Group();
  root.add(bodyPivot);

  const vestMat = new three.MeshStandardMaterial({
    color: teamColor,
    roughness: 0.65,
    metalness: 0.12,
    emissive: "#000000",
    emissiveIntensity: 0,
  });

  // Articulated legs pivoted at hips (y = 0.56)
  const makeLeg = (xOff: number) => {
    const leg = new three.Group();
    leg.position.set(xOff, 0.56, 0);
    const thigh = new three.Mesh(cache.legGeo, cache.pantsMat);
    thigh.position.y = -0.24;
    thigh.castShadow = castShadow;
    const boot = new three.Mesh(cache.bootGeo, cache.bootMat);
    boot.position.set(0, -0.49, 0.03);
    const knee = new three.Mesh(cache.kneePadGeo, cache.pouchMat);
    knee.position.set(0, -0.26, 0.13);
    leg.add(thigh, boot, knee);
    return leg;
  };
  const leftLeg = makeLeg(-0.16);
  const rightLeg = makeLeg(0.16);
  bodyPivot.add(leftLeg, rightLeg);

  // Articulated upper body pivoted at waist (y = 0.58)
  const upperBody = new three.Group();
  upperBody.position.set(0, 0.58, 0);
  bodyPivot.add(upperBody);

  const torso = new three.Mesh(cache.torsoGeo, cache.pantsMat);
  torso.position.y = 0.28;
  torso.castShadow = castShadow;

  const vest = new three.Mesh(cache.vestGeo, vestMat);
  vest.position.y = 0.3;
  vest.castShadow = castShadow;

  const pouchL = new three.Mesh(cache.pouchGeo, cache.pouchMat);
  pouchL.position.set(-0.15, 0.22, 0.21);
  const pouchR = new three.Mesh(cache.pouchGeo, cache.pouchMat);
  pouchR.position.set(0.15, 0.22, 0.21);

  const pack = new three.Mesh(cache.packGeo, cache.helmetMat);
  pack.position.set(0, 0.32, -0.24);
  const antenna = new three.Mesh(cache.antennaGeo, cache.bootMat);
  antenna.position.set(0.14, 0.72, -0.26);

  const shL = new three.Mesh(cache.shoulderGeo, vestMat);
  shL.position.set(-0.36, 0.44, 0);
  const shR = new three.Mesh(cache.shoulderGeo, vestMat);
  shR.position.set(0.36, 0.44, 0);

  // Head + tactical helmet + NVG mount + glowing visor (matches head sphere at y ~ 1.44)
  const head = new three.Mesh(cache.headGeo, cache.skinMat);
  head.position.y = 0.84;
  head.castShadow = castShadow;

  const helmet = new three.Mesh(cache.helmetGeo, cache.helmetMat);
  helmet.position.y = 0.87;

  const nvg = new three.Mesh(cache.nvgGeo, cache.bootMat);
  nvg.position.set(0, 1.04, 0.24);

  const visor = new three.Mesh(cache.visorGeo, vestMat);
  visor.position.set(0, 0.85, 0.22);

  // Aiming arms + switchable held weapon silhouettes
  const armsGroup = new three.Group();
  armsGroup.position.set(0, 0.4, 0.12);
  const armR = new three.Mesh(cache.armGeo, cache.pantsMat);
  armR.position.set(0.32, -0.02, 0.16);
  const armL = new three.Mesh(cache.armGeo, cache.pantsMat);
  armL.position.set(-0.22, -0.05, 0.22);
  armL.rotation.y = 0.42;

  const rifle = new three.Mesh(cache.rifleGeo, cache.gunMat);
  rifle.position.set(0.24, -0.02, 0.38);
  const sniper = new three.Mesh(cache.sniperGeo, cache.gunMat);
  sniper.position.set(0.24, -0.01, 0.48);
  sniper.visible = false;
  const pistol = new three.Mesh(cache.pistolGeo, cache.gunMat);
  pistol.position.set(0.24, -0.01, 0.34);
  pistol.visible = false;
  const knife = new three.Mesh(cache.knifeGeo, cache.pouchMat);
  knife.position.set(0.28, -0.04, 0.3);
  knife.visible = false;

  const muzzleFlash = new three.Mesh(cache.flashGeo, cache.flashMat);
  muzzleFlash.position.set(0.24, 0.0, 0.84);
  muzzleFlash.visible = false;

  armsGroup.add(armR, armL, rifle, sniper, pistol, knife, muzzleFlash);
  upperBody.add(torso, vest, pouchL, pouchR, pack, antenna, shL, shR, head, helmet, nvg, visor, armsGroup);

  // Overhead compact HP bar
  const hpBarGroup = new three.Group();
  hpBarGroup.position.set(0, 1.98, 0);
  const hpBg = new three.Mesh(cache.hpBgGeo, cache.hpBgMat);
  const hpFill = new three.Mesh(
    cache.hpFillGeo,
    new three.MeshBasicMaterial({ color: teamColor, side: three.DoubleSide }),
  );
  hpFill.position.z = 0.005;
  hpBarGroup.add(hpBg, hpFill);

  const shieldRing = new three.Mesh(cache.shieldGeo, cache.shieldMat);
  shieldRing.rotation.x = -Math.PI / 2;
  shieldRing.position.y = 0.05;
  shieldRing.visible = false;

  root.add(hpBarGroup, shieldRing);
  // Prevent articulated limbs/weapons from frustum-culling pop-out at close range or steep angles
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) obj.frustumCulled = false;
  });

  return {
    root,
    bodyPivot,
    leftLeg,
    rightLeg,
    upperBody,
    armsGroup,
    vestMat,
    weaponMeshes: { rifle, sniper, pistol, knife },
    muzzleFlash,
    hpFill,
    hpBarGroup,
    shieldRing,
    baseTeamHex: teamColor,
  };
}

export function syncArticulatedOpponentRig(
  rig: ArticulatedOpponentRig,
  c: FpsCombatantState,
  self: FpsCombatantState,
): void {
  const dying = !c.alive && c.deathAnimTimer > 0;
  rig.root.visible = c.alive || dying;
  if (!rig.root.visible) return;

  rig.root.position.set(c.x, c.y, c.z);
  rig.root.rotation.y = c.yaw;

  if (dying) {
    // Smooth death collapse onto floor over 0.48s
    const t = Math.min(1, 1 - c.deathAnimTimer / 0.48);
    const ease = 1 - (1 - t) * (1 - t);
    rig.bodyPivot.rotation.set(-ease * 1.48, 0, ease * 0.28);
    rig.bodyPivot.position.y = -ease * 0.14;
    rig.hpBarGroup.visible = false;
    rig.shieldRing.visible = false;
    rig.muzzleFlash.visible = false;
    return;
  }

  rig.bodyPivot.rotation.set(0, 0, 0);
  rig.bodyPivot.position.y = 0;

  // Walk cycle stride swing & crouch posture
  const speed = Math.min(1, Math.hypot(c.vx, c.vz) / 6.5);
  const stride = Math.sin(c.walkPhase) * 0.62 * speed;
  rig.leftLeg.rotation.x = stride + (c.crouching ? -0.45 : 0);
  rig.rightLeg.rotation.x = -stride + (c.crouching ? -0.45 : 0);

  const flinch = c.hurtFlinchTimer > 0 ? Math.sin((c.hurtFlinchTimer / 0.18) * Math.PI) : 0;
  rig.upperBody.position.y = (c.crouching ? 0.36 : 0.58) + Math.abs(Math.cos(c.walkPhase)) * 0.03 * speed;
  rig.upperBody.rotation.x = (c.crouching ? 0.12 : 0) - flinch * 0.32;
  rig.upperBody.rotation.z = flinch * 0.14;

  // Aim pitch on arms
  rig.armsGroup.rotation.x = Math.max(-0.65, Math.min(0.65, -c.pitch));

  // Emissive hit flash feedback on vest
  if (c.hitFlashTimer > 0) {
    rig.vestMat.emissive.set("#FFFFFF");
    rig.vestMat.emissiveIntensity = Math.min(0.75, c.hitFlashTimer * 4.5);
  } else if (rig.vestMat.emissiveIntensity > 0) {
    rig.vestMat.emissiveIntensity = 0;
  }

  // Visible held weapon silhouette
  const cat = weaponCategory(c.weapon);
  rig.weaponMeshes.rifle.visible = cat === "rifle";
  rig.weaponMeshes.sniper.visible = cat === "sniper";
  rig.weaponMeshes.pistol.visible = cat === "pistol";
  rig.weaponMeshes.knife.visible = cat === "knife";
  rig.muzzleFlash.visible = c.muzzleFlashTimer > 0 && cat !== "knife";
  if (rig.muzzleFlash.visible) {
    rig.muzzleFlash.position.z = cat === "sniper" ? 1.02 : cat === "pistol" ? 0.52 : 0.8;
    rig.muzzleFlash.rotation.z += 0.7;
  }

  // Overhead HP bar & spawn shield
  rig.hpBarGroup.visible = true;
  rig.hpBarGroup.position.y = c.crouching ? 1.66 : 1.98;
  rig.hpBarGroup.lookAt(self.x, self.y + self.eyeHeight, self.z);
  const hpRatio = Math.max(0.01, c.hp / c.maxHp);
  rig.hpFill.scale.x = hpRatio;
  rig.hpFill.position.x = -(1 - hpRatio) * 0.41;
  rig.shieldRing.visible = c.spawnShieldTimer > 0;
}
