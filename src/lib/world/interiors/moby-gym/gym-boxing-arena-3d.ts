import type * as THREE from "three";
import type { BoxingLivePose, BoxingSimFighter } from "@/lib/world/games/boxing-sim";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import { GYM_BOXING_RING_CENTER } from "@/lib/world/interiors/moby-gym/gym-boxing-ring";
import { softBox } from "@/lib/world/model-geometry";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

interface BoxerRig {
  root: THREE.Group;
  shadow: THREE.Mesh;
  pelvis: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftGlove: THREE.Mesh;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightGlove: THREE.Mesh;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  skinMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  gloveMat: THREE.MeshStandardMaterial;
  lastSkinHex: string;
  lastHairHex: string;
  smoothX: number;
  sPy: number; sPrX: number; sPrY: number; sPrZ: number;
  sTX: number; sTY: number; sTZ: number;
  sHX: number; sHY: number;
  sLX: number; sLY: number; sLZ: number; sLEl: number;
  sRX: number; sRY: number; sRZ: number; sREl: number;
  sLLX: number; sRLX: number;
  initialized: boolean;
}

export interface GymBoxingArena3dHandle {
  group: THREE.Group;
  updateBoxingPose: (
    pose: BoxingLivePose | null,
    dt: number,
    nowSec: number,
    reducedMotion: boolean,
    quality?: WorldGraphicsQuality,
  ) => void;
  dispose: () => void;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOutCubic = (t: number) => 1 - (1 - clamp01(t)) ** 3;

interface BoxerSharedKit {
  whiteMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  scleraMat: THREE.MeshBasicMaterial;
  eyeMat: THREE.MeshBasicMaterial;
  mouthMat: THREE.MeshBasicMaterial;
  shadowMat: THREE.MeshBasicMaterial;
  gloveGeo: THREE.SphereGeometry;
  thumbGeo: THREE.SphereGeometry;
  cuffGeo: THREE.CylinderGeometry;
  shoulderGeo: THREE.SphereGeometry;
  armGeo: THREE.CapsuleGeometry;
  legGeo: THREE.CapsuleGeometry;
  bootGeo: THREE.BufferGeometry;
  soleGeo: THREE.BufferGeometry;
  bootCuffGeo: THREE.CylinderGeometry;
  scleraGeo: THREE.SphereGeometry;
  eyeGeo: THREE.SphereGeometry;
  browGeo: THREE.BoxGeometry;
  mouthGeo: THREE.BoxGeometry;
  hairLockGeo: THREE.BufferGeometry;
}

function buildBoxerRig(three: typeof THREE, corner: "blue" | "red", kit: BoxerSharedKit): BoxerRig {
  const isBlue = corner === "blue";
  const skinHex = isBlue ? "#E5B68F" : "#D59C74";
  const hairHex = isBlue ? "#2563EB" : "#DC2626";
  const skinMat = new three.MeshStandardMaterial({ color: skinHex, roughness: 0.62 });
  const hairMat = new three.MeshStandardMaterial({ color: hairHex, roughness: 0.55 });
  const shortsMat = new three.MeshStandardMaterial({ color: isBlue ? "#1D4ED8" : "#B91C1C", roughness: 0.7 });
  const bootMat = new three.MeshStandardMaterial({ color: isBlue ? "#2563EB" : "#DC2626", roughness: 0.5 });
  const gloveMat = new three.MeshStandardMaterial({
    color: isBlue ? 0x2563eb : 0xdc2626, roughness: 0.28, metalness: 0.08, emissive: 0x000000, emissiveIntensity: 0,
  });

  const root = new three.Group();
  const shadow = new three.Mesh(new three.CircleGeometry(0.36, 16), kit.shadowMat);
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.014;
  root.add(shadow);

  const pelvis = new three.Group();
  pelvis.position.set(0, 0.58, 0);
  root.add(pelvis);

  const shortsBody = new three.Mesh(new three.CylinderGeometry(0.185, 0.218, 0.23, 14), shortsMat);
  shortsBody.position.y = -0.02;
  shortsBody.castShadow = true;
  const waistband = new three.Mesh(new three.CylinderGeometry(0.19, 0.19, 0.068, 14), kit.whiteMat);
  waistband.position.y = 0.08;
  const beltPatch = new three.Mesh(new three.BoxGeometry(0.11, 0.056, 0.04), kit.goldMat);
  beltPatch.position.set(0, 0.08, 0.178);
  pelvis.add(shortsBody, waistband, beltPatch);

  const makeLeg = (xOff: number, zOff: number) => {
    const legPivot = new three.Group();
    legPivot.position.set(xOff, -0.05, zOff);
    const shortLeg = new three.Mesh(new three.CylinderGeometry(0.095, 0.105, 0.18, 9), shortsMat);
    shortLeg.position.y = -0.09;
    const shin = new three.Mesh(kit.legGeo, skinMat);
    shin.position.y = -0.32;
    shin.castShadow = true;
    const boot = new three.Mesh(kit.bootGeo, bootMat);
    boot.position.set(0, -0.48, 0.04);
    boot.castShadow = true;
    const sole = new three.Mesh(kit.soleGeo, kit.whiteMat);
    sole.position.set(0, -0.535, 0.042);
    const cuff = new three.Mesh(kit.bootCuffGeo, kit.whiteMat);
    cuff.position.set(0, -0.41, 0);
    legPivot.add(shortLeg, shin, boot, sole, cuff);
    return legPivot;
  };
  const leftLeg = makeLeg(0.115, 0.07);
  const rightLeg = makeLeg(-0.115, -0.07);
  pelvis.add(leftLeg, rightLeg);

  const torso = new three.Group();
  torso.position.set(0, 0.09, 0);
  pelvis.add(torso);
  const chest = new three.Mesh(new three.CylinderGeometry(0.225, 0.162, 0.44, 14), skinMat);
  chest.position.y = 0.22;
  chest.scale.set(1.14, 1, 0.8);
  chest.castShadow = true;
  const pecGeo = new three.SphereGeometry(0.095, 10, 8);
  for (const s of [-1, 1] as const) {
    const pec = new three.Mesh(pecGeo, skinMat);
    pec.scale.set(1.05, 0.78, 0.62);
    pec.position.set(s * 0.095, 0.31, 0.128);
    torso.add(pec);
  }
  const neck = new three.Mesh(new three.CylinderGeometry(0.066, 0.082, 0.11, 10), skinMat);
  neck.position.y = 0.47;
  torso.add(chest, neck);

  const head = new three.Group();
  head.position.set(0, 0.585, 0.02);
  torso.add(head);
  const cranium = new three.Mesh(new three.SphereGeometry(0.168, 16, 14), skinMat);
  cranium.scale.set(0.96, 1.05, 1.0);
  cranium.castShadow = true;
  const nose = new three.Mesh(new three.SphereGeometry(0.024, 8, 6), skinMat);
  nose.scale.set(0.85, 1.0, 1.2);
  nose.position.set(0, -0.004, 0.168);
  const mouth = new three.Mesh(kit.mouthGeo, kit.mouthMat);
  mouth.position.set(0, -0.062, 0.156);
  head.add(cranium, nose, mouth);
  for (const s of [-1, 1] as const) {
    const sclera = new three.Mesh(kit.scleraGeo, kit.scleraMat);
    sclera.scale.set(1.0, 1.12, 0.65);
    sclera.position.set(s * 0.056, 0.024, 0.148);
    const eye = new three.Mesh(kit.eyeGeo, kit.eyeMat);
    eye.position.set(s * 0.056, 0.024, 0.162);
    const brow = new three.Mesh(kit.browGeo, hairMat);
    brow.position.set(s * 0.056, 0.064, 0.156);
    brow.rotation.z = s * 0.24;
    const ear = new three.Mesh(kit.scleraGeo, skinMat);
    ear.scale.set(0.65, 1.25, 0.8);
    ear.position.set(s * 0.158, 0.005, 0);
    head.add(sclera, eye, brow, ear);
  }
  // Sculpted smooth athletic swept hair + sleek white-trimmed boxer headband
  const hairCap = new three.Mesh(
    new three.SphereGeometry(0.178, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat,
  );
  hairCap.position.set(0, 0.022, -0.012);
  const hairCrown = new three.Mesh(kit.hairLockGeo, hairMat);
  hairCrown.scale.set(1.08, 0.72, 1.38);
  hairCrown.position.set(0, 0.155, 0.028);
  hairCrown.rotation.x = -0.18;
  const hairSweep = new three.Mesh(kit.hairLockGeo, hairMat);
  hairSweep.scale.set(0.88, 0.58, 1.25);
  hairSweep.position.set(0, 0.138, -0.055);
  hairSweep.rotation.x = 0.24;
  const headband = new three.Mesh(
    new three.CylinderGeometry(0.175, 0.175, 0.032, 16, 1, true),
    kit.whiteMat,
  );
  headband.position.set(0, 0.072, 0);
  head.add(hairCap, hairCrown, hairSweep, headband);

  const makeArm = (s: 1 | -1) => {
    const shoulder = new three.Group();
    shoulder.position.set(s * 0.265, 0.4, s > 0 ? 0.04 : -0.03);
    const deltoid = new three.Mesh(kit.shoulderGeo, skinMat);
    deltoid.scale.set(1.05, 0.95, 0.95);
    const upper = new three.Mesh(kit.armGeo, skinMat);
    upper.position.y = -0.11;
    upper.castShadow = true;
    const elbow = new three.Group();
    elbow.position.set(0, -0.22, 0);
    const fore = new three.Mesh(kit.armGeo, skinMat);
    fore.scale.setScalar(0.92);
    fore.position.y = -0.1;
    const cuff = new three.Mesh(kit.cuffGeo, kit.whiteMat);
    cuff.position.y = -0.21;
    const glove = new three.Mesh(kit.gloveGeo, gloveMat);
    glove.scale.set(1.08, 1.0, 1.26);
    glove.position.set(0, -0.31, 0.02);
    glove.castShadow = true;
    const thumb = new three.Mesh(kit.thumbGeo, gloveMat);
    thumb.position.set(-s * 0.082, -0.29, 0.062);
    elbow.add(fore, cuff, glove, thumb);
    shoulder.add(deltoid, upper, elbow);
    return { shoulder, elbow, glove };
  };
  const left = makeArm(1);
  const right = makeArm(-1);
  torso.add(left.shoulder, right.shoulder);

  return {
    root, shadow, pelvis, torso, head,
    leftShoulder: left.shoulder, leftElbow: left.elbow, leftGlove: left.glove,
    rightShoulder: right.shoulder, rightElbow: right.elbow, rightGlove: right.glove,
    leftLeg, rightLeg, skinMat, hairMat, gloveMat,
    lastSkinHex: skinHex, lastHairHex: hairHex,
    smoothX: 0, sPy: 0.58, sPrX: 0, sPrY: 0, sPrZ: 0,
    sTX: 0.1, sTY: -0.22, sTZ: 0, sHX: -0.05, sHY: 0.2,
    sLX: -1.08, sLY: 0.16, sLZ: -0.14, sLEl: -1.62,
    sRX: -1.02, sRY: -0.18, sRZ: 0.18, sREl: -1.82,
    sLLX: -0.12, sRLX: 0.12, initialized: false,
  };
}

function animateBoxerRig(rig: BoxerRig, f: BoxingSimFighter, dt: number, nowSec: number, reducedMotion: boolean): void {
  if (f.skinHex !== rig.lastSkinHex) { rig.lastSkinHex = f.skinHex; rig.skinMat.color.set(f.skinHex); }
  if (f.hairHex !== rig.lastHairHex) { rig.lastHairHex = f.hairHex; rig.hairMat.color.set(f.hairHex); }

  const targetX = GYM_BOXING_RING_CENTER.x + f.ringX;
  const posAlpha = !rig.initialized || reducedMotion ? 1 : Math.min(1, dt * 24);
  rig.smoothX = rig.initialized ? rig.smoothX + (targetX - rig.smoothX) * posAlpha : targetX;
  rig.root.position.set(rig.smoothX, GYM_BOXING_RING_CENTER.deckY, GYM_BOXING_RING_CENTER.z);
  rig.root.rotation.y = f.facing === 1 ? Math.PI * 0.5 : -Math.PI * 0.5;

  const glowing = f.special >= 100 || f.activeMove === "special" || f.counterReady;
  if (glowing) {
    rig.gloveMat.emissive.setHex(f.activeMove === "special" ? 0xf59e0b : 0xfacc15);
    rig.gloveMat.emissiveIntensity = f.activeMove === "special" ? 0.92 : 0.34 + Math.sin(nowSec * 10) * 0.16;
  } else {
    rig.gloveMat.emissiveIntensity = 0;
  }

  const p = f.phaseDur > 0 ? clamp01(1 - f.phaseTimer / f.phaseDur) : 0;
  const phaseOff = f.corner === "blue" ? 0 : 1.7;
  const bounce = reducedMotion ? 0 : Math.sin(nowSec * 9.5 + phaseOff);
  const weave = reducedMotion ? 0 : Math.sin(nowSec * 4.4 + phaseOff);
  const step = f.moveDir !== 0 && !reducedMotion ? Math.sin(nowSec * 17) : 0;
  const againstRopes = Math.abs(f.ringX) > 1.16 ? 0.08 * Math.sign(f.ringX) * f.facing : 0;

  let py = 0.58 + Math.abs(bounce) * 0.028, prX = 0, prY = weave * 0.07, prZ = 0;
  let tX = 0.12 - againstRopes, tY = -0.24 + weave * 0.08, tZ = weave * 0.085, hX = -0.04, hY = 0.22 - weave * 0.06;
  let lX = -1.12 + bounce * 0.07, lY = 0.18, lZ = -0.15, lEl = -1.66;
  let rX = -1.04 - bounce * 0.07, rY = -0.2, rZ = 0.2, rEl = -1.86;
  let llX = -0.14 + step * 0.46, rlX = 0.14 - step * 0.46;
  let lStretch = 1.26, rStretch = 1.26;
  rig.shadow.visible = true;

  if (f.phase === "windup") {
    const e = easeOutCubic(p);
    if (f.activeMove === "jab") { py -= 0.03 * e; tY = -0.24 - 0.22 * e; lX = -1.08 + 0.32 * e; lEl = -1.92; }
    else if (f.activeMove === "cross") { py -= 0.05 * e; prY = -0.24 * e; tY = -0.24 - 0.54 * e; rX = -0.78 + 0.5 * e; rEl = -2.02; rlX = 0.32 * e; }
    else if (f.activeMove === "hook") { py -= 0.08 * e; prY = -0.28 * e; tY = -0.24 - 0.66 * e; tZ = -0.16 * e; rX = -1.28; rY = -1.02 * e; rZ = 0.98 * e; rEl = -1.12; }
    else if (f.activeMove === "special") { py -= 0.2 * e; prY = -0.34 * e; tX = 0.34 * e; tY = -0.64 * e; rX = 0.52 * e; rEl = -1.62; llX = -0.38 * e; rlX = 0.44 * e; }
  } else if (f.phase === "strike") {
    const e = easeOutCubic(p);
    const snap = Math.sin(e * Math.PI);
    if (f.activeMove === "jab") {
      prY = 0.18 * e; tY = -0.22 + 0.6 * e; tX = 0.22; lX = -1.62; lY = -0.14; lEl = -0.08 * e - 1.15 * (1 - e);
      lStretch = 1.26 + snap * 0.32;
    } else if (f.activeMove === "cross") {
      prY = 0.34 * e; tY = 0.76 * e - 0.36 * (1 - e); tX = 0.28; rX = -1.66; rY = 0.22; rEl = -0.06 * e - 1.18 * (1 - e);
      lX = -0.92; lEl = -2.0; llX = -0.26; rlX = 0.34; rStretch = 1.26 + snap * 0.38;
    } else if (f.activeMove === "hook") {
      prY = 0.42 * e; tY = 0.92 * e - 0.58 * (1 - e); tX = 0.18; tZ = 0.18 * e;
      rX = -1.5; rY = -0.95 * (1 - e) + 0.72 * e; rZ = 0.9 * (1 - e) + 0.16 * e; rEl = -1.02;
      llX = -0.28; rlX = 0.32; rStretch = 1.26 + snap * 0.42;
    } else if (f.activeMove === "special") {
      py = 0.58 - 0.14 * (1 - e) + 0.2 * e; prY = 0.48 * e; tY = 0.94 * e - 0.42 * (1 - e); tX = -0.22 * e;
      rX = -2.52 * e + 0.32 * (1 - e); rY = 0.2; rEl = -0.35; llX = -0.34; rlX = 0.38;
      rStretch = 1.26 + snap * 0.52;
    }
  } else if (f.phase === "recover") {
    const k = 1 - p; prY = 0.16 * k; tY = -0.22 + 0.36 * k; rX = -1.02 - 0.38 * k; rEl = -1.82 + 0.75 * k;
  } else if (f.phase === "block") {
    py -= 0.06; tX = 0.22; tY = -0.04; tZ = 0; lX = -1.48; lY = -0.46; lZ = -0.3; lEl = -2.08;
    rX = -1.48; rY = 0.46; rZ = 0.3; rEl = -2.08; llX = -0.2; rlX = 0.2;
  } else if (f.phase === "slip") {
    const a = Math.sin(p * Math.PI); py -= 0.25 * a; prY = -0.22 * a; tX = 0.36 * a; tZ = 0.52 * a; hX = 0.26 * a; llX = -0.52 * a; rlX = 0.52 * a;
  } else if (f.phase === "hurt") {
    const r = Math.sin(p * Math.PI); const wob = Math.sin(p * Math.PI * 3) * 0.12 * r;
    py -= 0.07 * r; tX = -0.44 * r; tZ = wob; hX = -0.74 * r; hY = 0.52 * r;
    lX = -0.48; lZ = -0.76 * r; lEl = -0.88; rX = -0.48; rZ = 0.76 * r; rEl = -0.88; llX = -0.28 * r; rlX = 0.22 * r;
  } else if (f.phase === "ko") {
    const fall = easeOutCubic(p); const bounceMat = p > 0.74 ? Math.sin(((p - 0.74) / 0.26) * Math.PI) * 0.055 : 0;
    py = 0.58 - 0.42 * fall + bounceMat; prX = -Math.PI * 0.48 * fall; prZ = 0.28 * fall; hX = -0.48 * fall;
    lX = -0.18; lZ = -1.16 * fall; lEl = -0.28; rX = -0.18; rZ = 1.16 * fall; rEl = -0.28;
    llX = 0.22 * fall; rlX = -0.16 * fall; rig.shadow.visible = fall < 0.86;
  } else if (f.phase === "victory") {
    const pump = reducedMotion ? 0 : Math.abs(Math.sin(nowSec * 7.2));
    const alt = reducedMotion ? 0 : Math.sin(nowSec * 7.2);
    py = 0.58 + pump * 0.13; tY = alt * 0.22; tZ = -alt * 0.1; hY = -alt * 0.12;
    lX = -2.72 - pump * 0.28 + alt * 0.18; lZ = -0.42; lEl = -0.24;
    rX = -2.72 - pump * 0.28 - alt * 0.18; rZ = 0.42; rEl = -0.24;
    llX = -0.18 * alt; rlX = 0.18 * alt;
  }

  const rate = f.phase === "strike" || f.phase === "hurt" ? 34 : 20;
  const k = !rig.initialized || reducedMotion ? 1 : Math.min(1, dt * rate);
  rig.initialized = true;
  rig.sPy += (py - rig.sPy) * k; rig.sPrX += (prX - rig.sPrX) * k; rig.sPrY += (prY - rig.sPrY) * k; rig.sPrZ += (prZ - rig.sPrZ) * k;
  rig.sTX += (tX - rig.sTX) * k; rig.sTY += (tY - rig.sTY) * k; rig.sTZ += (tZ - rig.sTZ) * k;
  rig.sHX += (hX - rig.sHX) * k; rig.sHY += (hY - rig.sHY) * k;
  rig.sLX += (lX - rig.sLX) * k; rig.sLY += (lY - rig.sLY) * k; rig.sLZ += (lZ - rig.sLZ) * k; rig.sLEl += (lEl - rig.sLEl) * k;
  rig.sRX += (rX - rig.sRX) * k; rig.sRY += (rY - rig.sRY) * k; rig.sRZ += (rZ - rig.sRZ) * k; rig.sREl += (rEl - rig.sREl) * k;
  rig.sLLX += (llX - rig.sLLX) * k; rig.sRLX += (rlX - rig.sRLX) * k;

  rig.pelvis.position.y = rig.sPy;
  rig.pelvis.rotation.set(rig.sPrX, rig.sPrY, rig.sPrZ);
  rig.torso.rotation.set(rig.sTX, rig.sTY, rig.sTZ);
  rig.head.rotation.set(rig.sHX, rig.sHY, 0);
  rig.leftShoulder.rotation.set(rig.sLX, rig.sLY, rig.sLZ);
  rig.leftElbow.rotation.x = rig.sLEl;
  rig.rightShoulder.rotation.set(rig.sRX, rig.sRY, rig.sRZ);
  rig.rightElbow.rotation.x = rig.sREl;
  rig.leftLeg.rotation.x = rig.sLLX;
  rig.rightLeg.rotation.x = rig.sRLX;
  rig.leftGlove.scale.set(1.08, 1.0, lStretch);
  rig.rightGlove.scale.set(1.08, 1.0, rStretch);
}

/**
 * Zero-allocation 3D Two-Boxer Arena Controller mounted on the Moby Gym Championship Ring.
 * Renders articulated Blue & Red corner boxers + pooled starburst hit-spark & shockwave VFX!
 */
export function buildGymBoxingArena3d(three: typeof THREE, root: THREE.Group): GymBoxingArena3dHandle {
  const arenaGroup = new three.Group();
  arenaGroup.visible = false;
  root.add(arenaGroup);

  const kit: BoxerSharedKit = {
    whiteMat: new three.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.45 }),
    goldMat: new three.MeshStandardMaterial({ color: "#FACC15", roughness: 0.3, metalness: 0.55 }),
    scleraMat: new three.MeshBasicMaterial({ color: "#FFFFFF" }),
    eyeMat: new three.MeshBasicMaterial({ color: "#0F172A" }),
    mouthMat: new three.MeshBasicMaterial({ color: "#F1F5F9" }),
    shadowMat: new three.MeshBasicMaterial({ color: "#020617", transparent: true, opacity: 0.38, depthWrite: false }),
    gloveGeo: new three.SphereGeometry(0.122, 14, 12),
    thumbGeo: new three.SphereGeometry(0.054, 8, 6),
    cuffGeo: new three.CylinderGeometry(0.07, 0.07, 0.065, 10),
    shoulderGeo: new three.SphereGeometry(0.072, 10, 8),
    armGeo: new three.CapsuleGeometry(0.058, 0.14, 5, 8),
    legGeo: new three.CapsuleGeometry(0.064, 0.24, 5, 8),
    bootGeo: softBox(three, 0.132, 0.135, 0.238, 0.032),
    soleGeo: softBox(three, 0.138, 0.032, 0.254, 0.012),
    bootCuffGeo: new three.CylinderGeometry(0.07, 0.074, 0.044, 10),
    scleraGeo: new three.SphereGeometry(0.026, 8, 6),
    eyeGeo: new three.SphereGeometry(0.015, 7, 6),
    browGeo: new three.BoxGeometry(0.056, 0.016, 0.02),
    mouthGeo: new three.BoxGeometry(0.062, 0.018, 0.014),
    hairLockGeo: new three.SphereGeometry(0.095, 12, 10),
  };
  const blueRig = buildBoxerRig(three, "blue", kit);
  const redRig = buildBoxerRig(three, "red", kit);
  arenaGroup.add(blueRig.root, redRig.root);

  // Pooled Zero-GC Hit Spark Starburst + Expanding Shockwave Ring + Tapered Radial Streaks
  const sparkGroup = new three.Group();
  sparkGroup.visible = false;
  arenaGroup.add(sparkGroup);

  const coreMat = new three.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false });
  const spikeMat = new three.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.95, depthWrite: false });
  const ringMat = new three.MeshBasicMaterial({ color: 0xfef08a, side: three.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false });
  const coreMesh = new three.Mesh(new three.SphereGeometry(0.125, 10, 8), coreMat);
  const shockRing = new three.Mesh(new three.RingGeometry(0.15, 0.22, 24), ringMat);
  sparkGroup.add(coreMesh, shockRing);

  const spikeGeo = new three.ConeGeometry(0.032, 0.36, 4);
  spikeGeo.translate(0, 0.2, 0);
  const spikes: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i += 1) {
    const spike = new three.Mesh(spikeGeo, spikeMat);
    spike.rotation.set(i % 2 === 0 ? 0.2 : -0.2, 0, (i / 8) * Math.PI * 2);
    sparkGroup.add(spike);
    spikes.push(spike);
  }
  const streakGeo = new three.ConeGeometry(0.014, 0.32, 4);
  streakGeo.rotateZ(-Math.PI * 0.5);
  streakGeo.translate(0.24, 0, 0);
  const streaks: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i += 1) {
    const st = new three.Mesh(streakGeo, coreMat);
    st.rotation.z = (i / 6) * Math.PI * 2 + 0.35;
    sparkGroup.add(st);
    streaks.push(st);
  }

  let lastImpactSeq = 0;
  let sparkTimer = 0;
  let sparkDur = 0.22;
  let sparkScaleMax = 1.0;

  function updateBoxingPose(
    pose: BoxingLivePose | null,
    dt: number,
    nowSec: number,
    reducedMotion: boolean,
    quality: WorldGraphicsQuality = "balanced",
  ): void {
    if (!pose || !pose.active) {
      arenaGroup.visible = false;
      sparkGroup.visible = false;
      blueRig.initialized = false;
      redRig.initialized = false;
      lastImpactSeq = 0;
      sparkTimer = 0;
      return;
    }
    const potato = isPotatoQuality(quality);
    const eco = quality === "eco";
    arenaGroup.visible = true;
    animateBoxerRig(blueRig, pose.blue, dt, nowSec, reducedMotion || potato);
    animateBoxerRig(redRig, pose.red, dt, nowSec, reducedMotion || potato);

    if (pose.impactSeq !== lastImpactSeq) {
      lastImpactSeq = pose.impactSeq;
      if (potato) {
        sparkTimer = 0;
      } else {
        sparkGroup.position.set(pose.impactX, pose.impactY, pose.impactZ + 0.08);
        if (pose.impactKind === "block") {
          coreMat.color.setHex(0xe0f2fe); spikeMat.color.setHex(0x38bdf8); ringMat.color.setHex(0x7dd3fc);
          sparkDur = 0.2; sparkScaleMax = 0.92;
        } else if (pose.impactKind === "special" || pose.impactKind === "ko") {
          coreMat.color.setHex(0xffffff); spikeMat.color.setHex(0xf97316); ringMat.color.setHex(0xfacc15);
          sparkDur = 0.34; sparkScaleMax = 1.65;
        } else if (pose.impactKind === "counter") {
          coreMat.color.setHex(0xffffff); spikeMat.color.setHex(0xf59e0b); ringMat.color.setHex(0xfef08a);
          sparkDur = 0.28; sparkScaleMax = 1.38;
        } else {
          coreMat.color.setHex(0xfffbeb); spikeMat.color.setHex(0xfacc15); ringMat.color.setHex(0xfde047);
          sparkDur = 0.22; sparkScaleMax = 1.1;
        }
        sparkTimer = eco ? sparkDur * 0.72 : sparkDur;
      }
    }

    if (sparkTimer > 0 && !potato) {
      sparkTimer = Math.max(0, sparkTimer - Math.max(0.008, dt));
      const t = 1 - sparkTimer / sparkDur;
      const expand = 0.35 + easeOutCubic(t) * sparkScaleMax * (eco ? 0.8 : 1);
      const fade = 1 - t * t;
      sparkGroup.visible = true;
      sparkGroup.rotation.z = t * 0.9;
      coreMesh.scale.setScalar(expand * 0.72);
      shockRing.scale.setScalar(expand * 1.45);
      for (let i = 0; i < spikes.length; i += 1) {
        spikes[i]!.visible = !eco || i % 2 === 0;
        spikes[i]!.scale.set(1, expand * (i % 2 === 0 ? 1.15 : 0.8), 1);
      }
      for (let i = 0; i < streaks.length; i += 1) {
        streaks[i]!.visible = !eco;
        streaks[i]!.scale.set(expand * 1.1, 1, 1);
      }
      coreMat.opacity = fade;
      spikeMat.opacity = fade;
      ringMat.opacity = fade * 0.85;
    } else {
      sparkGroup.visible = false;
    }
  }

  function dispose(): void {
    disposeObject3DTree(three, arenaGroup);
    root.remove(arenaGroup);
  }

  return { group: arenaGroup, updateBoxingPose, dispose };
}
