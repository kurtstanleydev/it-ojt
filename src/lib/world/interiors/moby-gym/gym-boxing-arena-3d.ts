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
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  skinMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  gloveMat: THREE.MeshStandardMaterial;
  lastSkinHex: string;
  lastHairHex: string;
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
    return { shoulder, elbow };
  };
  const left = makeArm(1);
  const right = makeArm(-1);
  torso.add(left.shoulder, right.shoulder);

  return {
    root, shadow, pelvis, torso, head,
    leftShoulder: left.shoulder, leftElbow: left.elbow,
    rightShoulder: right.shoulder, rightElbow: right.elbow,
    leftLeg, rightLeg, skinMat, hairMat, gloveMat,
    lastSkinHex: skinHex, lastHairHex: hairHex,
  };
}

function animateBoxerRig(rig: BoxerRig, f: BoxingSimFighter, nowSec: number, reducedMotion: boolean): void {
  if (f.skinHex !== rig.lastSkinHex) { rig.lastSkinHex = f.skinHex; rig.skinMat.color.set(f.skinHex); }
  if (f.hairHex !== rig.lastHairHex) { rig.lastHairHex = f.hairHex; rig.hairMat.color.set(f.hairHex); }

  rig.root.position.set(GYM_BOXING_RING_CENTER.x + f.ringX, GYM_BOXING_RING_CENTER.deckY, GYM_BOXING_RING_CENTER.z);
  rig.root.rotation.y = f.facing === 1 ? Math.PI * 0.5 : -Math.PI * 0.5;

  const glowing = f.special >= 100 || f.activeMove === "special" || f.counterReady;
  if (glowing) {
    rig.gloveMat.emissive.setHex(f.activeMove === "special" ? 0xf59e0b : 0xfacc15);
    rig.gloveMat.emissiveIntensity = f.activeMove === "special" ? 0.85 : 0.32 + Math.sin(nowSec * 10) * 0.16;
  } else {
    rig.gloveMat.emissiveIntensity = 0;
  }

  const p = f.phaseDur > 0 ? clamp01(1 - f.phaseTimer / f.phaseDur) : 0;
  const bounce = reducedMotion ? 0 : Math.sin(nowSec * 9.5 + (f.corner === "blue" ? 0 : 1.7));
  const step = f.moveDir !== 0 && !reducedMotion ? Math.sin(nowSec * 16) : 0;

  let py = 0.58 + bounce * 0.024, prX = 0, prZ = 0;
  let tX = 0.1, tY = -0.22, tZ = 0, hX = -0.05, hY = 0.2;
  let lX = -1.08 + bounce * 0.05, lY = 0.16, lZ = -0.14, lEl = -1.62;
  let rX = -1.02 - bounce * 0.05, rY = -0.18, rZ = 0.18, rEl = -1.82;
  let llX = -0.12 + step * 0.42, rlX = 0.12 - step * 0.42;
  rig.shadow.visible = true;

  if (f.phase === "windup") {
    const e = easeOutCubic(p);
    if (f.activeMove === "jab") { tY = -0.22 - 0.18 * e; lX = -1.08 + 0.26 * e; lEl = -1.85; }
    else if (f.activeMove === "cross") { tY = -0.22 - 0.48 * e; rX = -0.82 + 0.45 * e; rEl = -1.95; }
    else if (f.activeMove === "hook") { py -= 0.05 * e; tY = -0.22 - 0.58 * e; rX = -1.25; rY = -0.95 * e; rZ = 0.92 * e; rEl = -1.15; }
    else if (f.activeMove === "special") { py -= 0.16 * e; tX = 0.26 * e; tY = -0.55 * e; rX = 0.45 * e; rEl = -1.55; }
  } else if (f.phase === "strike") {
    const e = easeOutCubic(p);
    if (f.activeMove === "jab") { tY = -0.22 + 0.52 * e; tX = 0.18; lX = -1.58; lY = -0.12; lEl = -0.14 * e - 1.2 * (1 - e); }
    else if (f.activeMove === "cross") { tY = 0.68 * e - 0.35 * (1 - e); tX = 0.24; rX = -1.62; rY = 0.2; rEl = -0.1 * e - 1.2 * (1 - e); lX = -0.95; lEl = -1.95; }
    else if (f.activeMove === "hook") { tY = 0.82 * e - 0.55 * (1 - e); tX = 0.16; rX = -1.48; rY = -0.9 * (1 - e) + 0.65 * e; rZ = 0.85 * (1 - e) + 0.18 * e; rEl = -1.05; }
    else if (f.activeMove === "special") { py = 0.58 - 0.12 * (1 - e) + 0.14 * e; tY = 0.85 * e - 0.4 * (1 - e); tX = -0.16 * e; rX = -2.42 * e + 0.3 * (1 - e); rY = 0.18; rEl = -0.45; llX = -0.26; rlX = 0.3; }
  } else if (f.phase === "recover") {
    const k = 1 - p; tY = -0.22 + 0.32 * k; rX = -1.02 - 0.35 * k; rEl = -1.82 + 0.7 * k;
  } else if (f.phase === "block") {
    py -= 0.04; tX = 0.18; tY = -0.05; lX = -1.42; lY = -0.42; lZ = -0.28; lEl = -2.02; rX = -1.42; rY = 0.42; rZ = 0.28; rEl = -2.02;
  } else if (f.phase === "slip") {
    const a = Math.sin(p * Math.PI); py -= 0.22 * a; tX = 0.32 * a; tZ = 0.44 * a; hX = 0.22 * a; llX = -0.45 * a; rlX = 0.45 * a;
  } else if (f.phase === "hurt") {
    const r = Math.sin(p * Math.PI); tX = -0.36 * r; hX = -0.62 * r; hY = 0.42 * r; lX = -0.55; lZ = -0.65 * r; lEl = -0.95; rX = -0.55; rZ = 0.65 * r; rEl = -0.95;
  } else if (f.phase === "ko") {
    const fall = easeOutCubic(p); py = 0.58 - 0.4 * fall; prX = -Math.PI * 0.48 * fall; prZ = 0.25 * fall; hX = -0.4 * fall;
    lX = -0.2; lZ = -1.1 * fall; lEl = -0.3; rX = -0.2; rZ = 1.1 * fall; rEl = -0.3; llX = 0.15; rlX = -0.1; rig.shadow.visible = fall < 0.85;
  } else if (f.phase === "victory") {
    const pump = reducedMotion ? 0 : Math.abs(Math.sin(nowSec * 6.5));
    py = 0.58 + pump * 0.1; tY = 0; hY = 0; lX = -2.75 - pump * 0.25; lZ = -0.38; lEl = -0.25; rX = -2.75 - pump * 0.25; rZ = 0.38; rEl = -0.25;
  }

  rig.pelvis.position.y = py;
  rig.pelvis.rotation.set(prX, 0, prZ);
  rig.torso.rotation.set(tX, tY, tZ);
  rig.head.rotation.set(hX, hY, 0);
  rig.leftShoulder.rotation.set(lX, lY, lZ);
  rig.leftElbow.rotation.x = lEl;
  rig.rightShoulder.rotation.set(rX, rY, rZ);
  rig.rightElbow.rotation.x = rEl;
  rig.leftLeg.rotation.x = llX;
  rig.rightLeg.rotation.x = rlX;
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
      lastImpactSeq = 0;
      sparkTimer = 0;
      return;
    }
    const potato = isPotatoQuality(quality);
    const eco = quality === "eco";
    arenaGroup.visible = true;
    animateBoxerRig(blueRig, pose.blue, nowSec, reducedMotion || potato);
    animateBoxerRig(redRig, pose.red, nowSec, reducedMotion || potato);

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
