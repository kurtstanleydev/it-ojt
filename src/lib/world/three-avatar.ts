import type * as THREE from "three";
import { buildAvatarAccessory } from "@/lib/world/avatar-accessories";
import { createSoftRadialTexture } from "@/lib/world/three-textures";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type {
  GymWorkoutLiveState,
  StoreCarryKind,
  StoreRoleplayAction,
  WorldAccessoryId,
  WorldAvatarStyle,
  WorldEmoteId,
  WorldShowcaseAnim,
} from "@/lib/world/types";

export interface AvatarSharedKit {
  legGeo: THREE.CapsuleGeometry;
  cuffGeo: THREE.CylinderGeometry;
  shoeGeo: THREE.SphereGeometry;
  soleGeo: THREE.CylinderGeometry;
  toeCapGeo: THREE.SphereGeometry;
  laceGeo: THREE.BoxGeometry;
  torsoGeo: THREE.CylinderGeometry;
  neckGeo: THREE.CylinderGeometry;
  hemGeo: THREE.TorusGeometry;
  collarGeo: THREE.TorusGeometry;
  pocketGeo: THREE.BoxGeometry;
  lanyardStrapGeo: THREE.TorusGeometry;
  lanyardClipGeo: THREE.TorusGeometry;
  lanyardCardGeo: THREE.BoxGeometry;
  lanyardPhotoGeo: THREE.BoxGeometry;
  packGeo: THREE.BoxGeometry;
  packTopGeo: THREE.CylinderGeometry;
  packPocketGeo: THREE.BoxGeometry;
  packZipGeo: THREE.BoxGeometry;
  packPinGeo: THREE.SphereGeometry;
  packStrapGeo: THREE.TorusGeometry;
  armGeo: THREE.CapsuleGeometry;
  armCuffGeo: THREE.CylinderGeometry;
  handGeo: THREE.SphereGeometry;
  headGeo: THREE.SphereGeometry;
  earGeo: THREE.SphereGeometry;
  eyeGeo: THREE.SphereGeometry;
  catchlightGeo: THREE.SphereGeometry;
  subCatchGeo: THREE.SphereGeometry;
  browGeo: THREE.BoxGeometry;
  smileGeo: THREE.TorusGeometry;
  openMouthGeo: THREE.SphereGeometry;
  focusMouthGeo: THREE.BoxGeometry;
  cheekGeo: THREE.SphereGeometry;
  noseGeo: THREE.SphereGeometry;
  coffeeCupGeo: THREE.CylinderGeometry;
  coffeeLidGeo: THREE.SphereGeometry;
  coffeeStrawGeo: THREE.CylinderGeometry;
  focusHaloGeo: THREE.TorusGeometry;
  shadowGeo: THREE.PlaneGeometry;
  shadowTex: THREE.CanvasTexture;
  pantsMat: THREE.MeshStandardMaterial;
  pantsCuffMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  soleMat: THREE.MeshStandardMaterial;
  collarMat: THREE.MeshStandardMaterial;
  lanyardStrapMat: THREE.MeshStandardMaterial;
  lanyardMat: THREE.MeshStandardMaterial;
  lanyardAccentMat: THREE.MeshStandardMaterial;
  packMat: THREE.MeshStandardMaterial;
  packTrimMat: THREE.MeshStandardMaterial;
  zipMat: THREE.MeshStandardMaterial;
  pinMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  browMat: THREE.MeshStandardMaterial;
  catchlightMat: THREE.MeshBasicMaterial;
  blushMat: THREE.MeshStandardMaterial;
  noseMat: THREE.MeshStandardMaterial;
  openMouthMat: THREE.MeshStandardMaterial;
  coffeeLiquidMat: THREE.MeshStandardMaterial;
  coffeeStrawMat: THREE.MeshStandardMaterial;
  focusHaloMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createAvatarSharedKit(three: typeof THREE): AvatarSharedKit {
  const shadowTex = createSoftRadialTexture(
    three,
    "rgba(18, 36, 20, 0.4)",
    "rgba(18, 36, 20, 0)",
  );

  const kit: AvatarSharedKit = {
    legGeo: new three.CapsuleGeometry(0.086, 0.15, 6, 12),
    cuffGeo: new three.CylinderGeometry(0.095, 0.095, 0.045, 12),
    shoeGeo: new three.SphereGeometry(0.098, 12, 9),
    soleGeo: new three.CylinderGeometry(0.092, 0.096, 0.03, 12),
    toeCapGeo: new three.SphereGeometry(0.068, 9, 7),
    laceGeo: new three.BoxGeometry(0.068, 0.014, 0.022),
    torsoGeo: new three.CylinderGeometry(0.205, 0.295, 0.48, 18),
    neckGeo: new three.CylinderGeometry(0.092, 0.115, 0.14, 12),
    hemGeo: new three.TorusGeometry(0.278, 0.036, 8, 18),
    collarGeo: new three.TorusGeometry(0.185, 0.042, 8, 18),
    pocketGeo: new three.BoxGeometry(0.22, 0.12, 0.035),
    lanyardStrapGeo: new three.TorusGeometry(0.16, 0.016, 6, 14, Math.PI),
    lanyardClipGeo: new three.TorusGeometry(0.022, 0.007, 6, 10),
    lanyardCardGeo: new three.BoxGeometry(0.1, 0.145, 0.022),
    lanyardPhotoGeo: new three.BoxGeometry(0.072, 0.045, 0.026),
    packGeo: new three.BoxGeometry(0.32, 0.34, 0.16),
    packTopGeo: new three.CylinderGeometry(0.08, 0.08, 0.32, 12),
    packPocketGeo: new three.BoxGeometry(0.25, 0.14, 0.065),
    packZipGeo: new three.BoxGeometry(0.22, 0.016, 0.02),
    packPinGeo: new three.SphereGeometry(0.028, 7, 6),
    packStrapGeo: new three.TorusGeometry(0.14, 0.022, 6, 12, Math.PI),
    armGeo: new three.CapsuleGeometry(0.076, 0.17, 6, 12),
    armCuffGeo: new three.CylinderGeometry(0.084, 0.082, 0.045, 12),
    handGeo: new three.SphereGeometry(0.078, 10, 9),
    headGeo: new three.SphereGeometry(0.325, 22, 16),
    earGeo: new three.SphereGeometry(0.07, 10, 8),
    eyeGeo: new three.SphereGeometry(0.046, 12, 9),
    catchlightGeo: new three.SphereGeometry(0.016, 6, 5),
    subCatchGeo: new three.SphereGeometry(0.009, 5, 5),
    browGeo: new three.BoxGeometry(0.078, 0.018, 0.018),
    smileGeo: new three.TorusGeometry(0.05, 0.012, 6, 12, Math.PI),
    openMouthGeo: new three.SphereGeometry(0.042, 10, 8),
    focusMouthGeo: new three.BoxGeometry(0.072, 0.015, 0.016),
    cheekGeo: new three.SphereGeometry(0.056, 8, 8),
    noseGeo: new three.SphereGeometry(0.032, 8, 7),
    coffeeCupGeo: new three.CylinderGeometry(0.075, 0.054, 0.17, 12),
    coffeeLidGeo: new three.SphereGeometry(0.074, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5),
    coffeeStrawGeo: new three.CylinderGeometry(0.011, 0.011, 0.14, 6),
    focusHaloGeo: new three.TorusGeometry(0.36, 0.018, 6, 24),
    shadowGeo: new three.PlaneGeometry(0.84, 0.84),
    shadowTex,
    pantsMat: new three.MeshStandardMaterial({ color: "#364152", roughness: 0.82 }),
    pantsCuffMat: new three.MeshStandardMaterial({ color: "#475569", roughness: 0.78 }),
    shoeMat: new three.MeshStandardMaterial({ color: "#7C4D2B", roughness: 0.55 }),
    soleMat: new three.MeshStandardMaterial({ color: "#FFFDF7", roughness: 0.65 }),
    collarMat: new three.MeshStandardMaterial({ color: "#FFFDF7", roughness: 0.76 }),
    lanyardStrapMat: new three.MeshStandardMaterial({ color: "#2563EB", roughness: 0.6 }),
    lanyardMat: new three.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.35 }),
    lanyardAccentMat: new three.MeshStandardMaterial({ color: "#38BDF8", roughness: 0.4 }),
    packMat: new three.MeshStandardMaterial({ color: "#C68B59", roughness: 0.78 }),
    packTrimMat: new three.MeshStandardMaterial({ color: "#8C5A3B", roughness: 0.72 }),
    zipMat: new three.MeshStandardMaterial({
      color: "#FDE047",
      metalness: 0.72,
      roughness: 0.25,
    }),
    pinMat: new three.MeshStandardMaterial({ color: "#FB7185", roughness: 0.35 }),
    eyeMat: new three.MeshStandardMaterial({ color: "#1A1614", roughness: 0.15, metalness: 0.12 }),
    browMat: new three.MeshStandardMaterial({ color: "#3B2F2F", roughness: 0.7 }),
    catchlightMat: new three.MeshBasicMaterial({ color: "#FFFFFF" }),
    blushMat: new three.MeshStandardMaterial({ color: "#FB92A8", roughness: 0.82 }),
    noseMat: new three.MeshStandardMaterial({ color: "#E9967A", roughness: 0.7 }),
    openMouthMat: new three.MeshStandardMaterial({ color: "#C84B61", roughness: 0.55 }),
    coffeeLiquidMat: new three.MeshStandardMaterial({ color: "#B47B49", roughness: 0.32 }),
    coffeeStrawMat: new three.MeshStandardMaterial({ color: "#00704A", roughness: 0.35 }),
    focusHaloMat: new three.MeshBasicMaterial({
      color: "#38BDF8",
      transparent: true,
      opacity: 0.85,
    }),
    dispose() {
      const entries = Object.values(kit) as unknown[];
      for (const item of entries) {
        if (item && typeof item === "object" && "dispose" in item && typeof item.dispose === "function") {
          item.dispose();
        }
      }
    },
  };
  return kit;
}

export interface ThreeAvatarRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  showcaseMount: THREE.Group;
  leftHandMount: THREE.Group;
  rightHandMount: THREE.Group;
  applyStyle: (style: WorldAvatarStyle) => void;
  updatePose: (options: {
    isMoving: boolean;
    isSprinting: boolean;
    walkPhase: number;
    jumpY: number;
    jumpVy?: number;
    landingSquash?: number;
    turnRate?: number;
    isSittingDesk: boolean;
    isSittingSpot: "lounge" | "campfire" | null;
    activeEmote: WorldEmoteId | null;
    showcaseAnim?: WorldShowcaseAnim | null;
    showcaseTime?: number;
    workoutPose?: GymWorkoutLiveState | null;
    carryKind?: StoreCarryKind | null;
    storeAction?: StoreRoleplayAction | null;
    storeActionTime?: number;
    nowSec: number;
    dt?: number;
    reducedMotion: boolean;
  }) => void;
  dispose: () => void;
}

export interface CreateAvatarRigOptions {
  /** Shopkeeper NPCs skip backpack & intern lanyard and wear a shop apron/accent! */
  apronColor?: string;
  hideBackpack?: boolean;
}

let avatarSeedCounter = 0;

export function createThreeAvatarRig(
  three: typeof THREE,
  kit: AvatarSharedKit,
  style: WorldAvatarStyle,
  opts?: CreateAvatarRigOptions,
): ThreeAvatarRig {
  const blinkOffset = (avatarSeedCounter++ * 1.37) % 3.8;
  const root = new three.Group();
  const bodyGroup = new three.Group();
  root.add(bodyGroup);

  const showcaseMount = new three.Group();
  showcaseMount.position.set(0, 1.54, 0.28);
  bodyGroup.add(showcaseMount);

  const contactShadowMat = new three.MeshBasicMaterial({
    map: kit.shadowTex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const contactShadow = new three.Mesh(kit.shadowGeo, contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.022;
  root.add(contactShadow);

  const shirtMat = new three.MeshStandardMaterial({
    color: style.shirtColor,
    roughness: 0.76,
    metalness: 0.04,
  });
  const skinMat = new three.MeshStandardMaterial({
    color: style.skinColor,
    roughness: 0.68,
    metalness: 0.02,
  });
  const ownedMats: THREE.Material[] = [shirtMat, skinMat, contactShadowMat];
  const ownedGeos: THREE.BufferGeometry[] = [];

  // Chunky Rounded ACNH Legs + Rolled Pants Cuffs + Detailed Sneakers
  function makeLeg(xOffset: number): THREE.Group {
    const pivot = new three.Group();
    pivot.position.set(xOffset, 0.34, 0);
    const leg = new three.Mesh(kit.legGeo, kit.pantsMat);
    leg.position.y = -0.14;
    pivot.add(leg);
    const cuff = new three.Mesh(kit.cuffGeo, kit.pantsCuffMat);
    cuff.position.y = -0.21;
    pivot.add(cuff);
    const shoe = new three.Mesh(kit.shoeGeo, kit.shoeMat);
    shoe.scale.set(1, 0.72, 1.28);
    shoe.position.set(0, -0.265, 0.035);
    pivot.add(shoe);
    const toeCap = new three.Mesh(kit.toeCapGeo, kit.soleMat);
    toeCap.scale.set(1, 0.62, 0.9);
    toeCap.position.set(0, -0.285, 0.11);
    pivot.add(toeCap);
    const lace = new three.Mesh(kit.laceGeo, kit.soleMat);
    lace.position.set(0, -0.215, 0.072);
    pivot.add(lace);
    const sole = new three.Mesh(kit.soleGeo, kit.soleMat);
    sole.position.set(0, -0.324, 0.038);
    pivot.add(sole);
    return pivot;
  }

  const leftLegPivot = makeLeg(-0.112);
  const rightLegPivot = makeLeg(0.112);
  bodyGroup.add(leftLegPivot, rightLegPivot);

  // Plump Pear-Shaped Sweater Torso + Neck Bridge + Ribbed Hem + Collar + Front Pocket
  const torso = new three.Mesh(kit.torsoGeo, shirtMat);
  torso.position.y = 0.58;
  bodyGroup.add(torso);

  const neck = new three.Mesh(kit.neckGeo, skinMat);
  neck.position.y = 0.85;
  bodyGroup.add(neck);

  const hem = new three.Mesh(kit.hemGeo, shirtMat);
  hem.rotation.x = Math.PI / 2;
  hem.position.y = 0.365;
  bodyGroup.add(hem);

  const collar = new three.Mesh(kit.collarGeo, kit.collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.815;
  bodyGroup.add(collar);

  let lanyardCardGroup: THREE.Group | null = null;
  if (opts?.apronColor) {
    const apronMat = new three.MeshStandardMaterial({ color: opts.apronColor, roughness: 0.75 });
    const apronGeo = new three.CylinderGeometry(
      0.218,
      0.308,
      0.42,
      16,
      1,
      false,
      -Math.PI * 0.38,
      Math.PI * 0.76,
    );
    ownedMats.push(apronMat);
    ownedGeos.push(apronGeo);
    const apron = new three.Mesh(apronGeo, apronMat);
    apron.position.y = 0.55;
    bodyGroup.add(apron);
  } else {
    const pocket = new three.Mesh(kit.pocketGeo, shirtMat);
    pocket.position.set(0, 0.45, 0.24);
    bodyGroup.add(pocket);

    const strap = new three.Mesh(kit.lanyardStrapGeo, kit.lanyardStrapMat);
    strap.position.set(0, 0.78, 0.12);
    strap.rotation.set(Math.PI * 0.72, 0, 0);
    bodyGroup.add(strap);

    lanyardCardGroup = new three.Group();
    lanyardCardGroup.position.set(0, 0.66, 0.258);
    const clip = new three.Mesh(kit.lanyardClipGeo, kit.zipMat);
    clip.position.y = 0.005;
    lanyardCardGroup.add(clip);
    const card = new three.Mesh(kit.lanyardCardGeo, kit.lanyardMat);
    card.position.y = -0.075;
    lanyardCardGroup.add(card);
    const photoBar = new three.Mesh(kit.lanyardPhotoGeo, kit.lanyardAccentMat);
    photoBar.position.set(0, -0.04, 0.005);
    lanyardCardGroup.add(photoBar);
    bodyGroup.add(lanyardCardGroup);
  }

  let packGroupRef: THREE.Group | null = null;
  if (!opts?.hideBackpack) {
    const packGroup = new three.Group();
    packGroup.position.set(0, 0.59, -0.26);
    packGroup.add(new three.Mesh(kit.packGeo, kit.packMat));
    const packTop = new three.Mesh(kit.packTopGeo, kit.packMat);
    packTop.rotation.z = Math.PI / 2;
    packTop.position.y = 0.17;
    packGroup.add(packTop);
    const pocket = new three.Mesh(kit.packPocketGeo, kit.packTrimMat);
    pocket.position.set(0, -0.08, -0.09);
    packGroup.add(pocket);
    const zip = new three.Mesh(kit.packZipGeo, kit.zipMat);
    zip.position.set(0, -0.02, -0.12);
    packGroup.add(zip);
    const pin = new three.Mesh(kit.packPinGeo, kit.pinMat);
    pin.position.set(0.08, 0.08, -0.085);
    packGroup.add(pin);
    for (const sx of [-0.13, 0.13]) {
      const s = new three.Mesh(kit.packStrapGeo, kit.packTrimMat);
      s.rotation.y = Math.PI / 2;
      s.position.set(sx, 0.11, 0.18);
      packGroup.add(s);
    }
    bodyGroup.add(packGroup);
    packGroupRef = packGroup;
  }

  // Stubby ACNH Arms with Sweater Cuffs, Rounded Hands & Exact Hand Prop Mounts
  function makeArm(dir: -1 | 1): { pivot: THREE.Group; handMount: THREE.Group } {
    const pivot = new three.Group();
    pivot.position.set(dir * 0.275, 0.76, 0);
    const arm = new three.Mesh(kit.armGeo, shirtMat);
    arm.position.y = -0.12;
    arm.rotation.z = -dir * 0.2;
    pivot.add(arm);
    const cuff = new three.Mesh(kit.armCuffGeo, kit.collarMat);
    cuff.position.set(dir * 0.032, -0.2, 0);
    cuff.rotation.z = -dir * 0.2;
    pivot.add(cuff);
    const hand = new three.Mesh(kit.handGeo, skinMat);
    hand.position.set(dir * 0.044, -0.25, 0);
    pivot.add(hand);
    const handMount = new three.Group();
    handMount.position.set(dir * 0.044, -0.25, 0);
    pivot.add(handMount);
    return { pivot, handMount };
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  const leftArmPivot = leftArm.pivot;
  const rightArmPivot = rightArm.pivot;
  const leftHandMount = leftArm.handMount;
  const rightHandMount = rightArm.handMount;
  bodyGroup.add(leftArmPivot, rightArmPivot);

  // Built-in Zero-Idle-Cost Emote Coffee Cup (only visible during "coffee" emote!)
  const emoteCoffeeCup = new three.Group();
  emoteCoffeeCup.position.set(0, -0.02, 0.09);
  emoteCoffeeCup.rotation.x = Math.PI * 0.45;
  const cupBody = new three.Mesh(kit.coffeeCupGeo, kit.coffeeLiquidMat);
  emoteCoffeeCup.add(cupBody);
  const cupLid = new three.Mesh(kit.coffeeLidGeo, kit.collarMat);
  cupLid.position.y = 0.082;
  emoteCoffeeCup.add(cupLid);
  const cupStraw = new three.Mesh(kit.coffeeStrawGeo, kit.coffeeStrawMat);
  cupStraw.position.set(0.015, 0.14, 0);
  cupStraw.rotation.z = -0.15;
  emoteCoffeeCup.add(cupStraw);
  emoteCoffeeCup.visible = false;
  rightHandMount.add(emoteCoffeeCup);

  // Expressive ACNH Villager Head with Articulated Brows, Dynamic Mouth & Focus Halo
  const headGroup = new three.Group();
  headGroup.position.y = 1.135;
  const head = new three.Mesh(kit.headGeo, skinMat);
  head.scale.set(1.04, 0.98, 0.98);
  headGroup.add(head);

  for (const ex of [-0.315, 0.315]) {
    const ear = new three.Mesh(kit.earGeo, skinMat);
    ear.scale.set(0.58, 1.0, 0.85);
    ear.position.set(ex, -0.02, 0.02);
    headGroup.add(ear);
  }

  const leftEye = new three.Mesh(kit.eyeGeo, kit.eyeMat);
  leftEye.scale.set(0.86, 1.32, 0.6);
  leftEye.position.set(-0.112, 0.01, 0.305);
  headGroup.add(leftEye);
  const leftCatch = new three.Mesh(kit.catchlightGeo, kit.catchlightMat);
  leftCatch.position.set(-0.096, 0.038, 0.332);
  headGroup.add(leftCatch);
  const leftSubCatch = new three.Mesh(kit.subCatchGeo, kit.catchlightMat);
  leftSubCatch.position.set(-0.125, -0.014, 0.33);
  headGroup.add(leftSubCatch);

  const rightEye = new three.Mesh(kit.eyeGeo, kit.eyeMat);
  rightEye.scale.set(0.86, 1.32, 0.6);
  rightEye.position.set(0.112, 0.01, 0.305);
  headGroup.add(rightEye);
  const rightCatch = new three.Mesh(kit.catchlightGeo, kit.catchlightMat);
  rightCatch.position.set(0.128, 0.038, 0.332);
  headGroup.add(rightCatch);
  const rightSubCatch = new three.Mesh(kit.subCatchGeo, kit.catchlightMat);
  rightSubCatch.position.set(0.098, -0.014, 0.33);
  headGroup.add(rightSubCatch);

  const leftBrow = new three.Mesh(kit.browGeo, kit.browMat);
  leftBrow.position.set(-0.112, 0.105, 0.295);
  leftBrow.rotation.z = 0.12;
  headGroup.add(leftBrow);
  const rightBrow = new three.Mesh(kit.browGeo, kit.browMat);
  rightBrow.position.set(0.112, 0.105, 0.295);
  rightBrow.rotation.z = -0.12;
  headGroup.add(rightBrow);

  const smile = new three.Mesh(kit.smileGeo, kit.eyeMat);
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.088, 0.305);
  headGroup.add(smile);

  const openMouth = new three.Mesh(kit.openMouthGeo, kit.openMouthMat);
  openMouth.scale.set(1.15, 0.9, 0.45);
  openMouth.position.set(0, -0.105, 0.302);
  openMouth.visible = false;
  headGroup.add(openMouth);

  const focusMouth = new three.Mesh(kit.focusMouthGeo, kit.eyeMat);
  focusMouth.position.set(0, -0.102, 0.306);
  focusMouth.visible = false;
  headGroup.add(focusMouth);

  for (const cx of [-0.185, 0.185]) {
    const cheek = new three.Mesh(kit.cheekGeo, kit.blushMat);
    cheek.scale.set(1.12, 0.68, 0.35);
    cheek.position.set(cx, -0.056, 0.275);
    headGroup.add(cheek);
  }

  const nose = new three.Mesh(kit.noseGeo, kit.noseMat);
  nose.position.set(0, -0.022, 0.322);
  headGroup.add(nose);

  // Orbiting Zen Focus Halo (hidden unless activeEmote === "focus")
  const focusHalo = new three.Mesh(kit.focusHaloGeo, kit.focusHaloMat);
  focusHalo.rotation.x = Math.PI / 2;
  focusHalo.position.y = 0.56;
  focusHalo.visible = false;
  headGroup.add(focusHalo);

  const accessoryGroup = new three.Group();
  accessoryGroup.add(buildAvatarAccessory(three, style.accessory));
  headGroup.add(accessoryGroup);
  bodyGroup.add(headGroup);

  let currentAccessory: WorldAccessoryId = style.accessory;
  let moveBlend = 0;
  let smoothTurnLean = 0;

  function applyStyle(nextStyle: WorldAvatarStyle) {
    shirtMat.color.set(nextStyle.shirtColor);
    skinMat.color.set(nextStyle.skinColor);
    if (nextStyle.accessory !== currentAccessory) {
      disposeObject3DTree(three, accessoryGroup);
      accessoryGroup.add(buildAvatarAccessory(three, nextStyle.accessory));
      currentAccessory = nextStyle.accessory;
    }
  }

  function setFaceExpression(mode: "neutral" | "happy" | "focus" | "worried" | "sip") {
    smile.visible = mode === "neutral" || mode === "sip";
    openMouth.visible = mode === "happy";
    focusMouth.visible = mode === "focus" || mode === "worried";
    if (mode === "happy") {
      leftBrow.position.y = 0.128;
      rightBrow.position.y = 0.128;
      leftBrow.rotation.z = 0.18;
      rightBrow.rotation.z = -0.18;
    } else if (mode === "focus") {
      leftBrow.position.y = 0.092;
      rightBrow.position.y = 0.092;
      leftBrow.rotation.z = -0.24;
      rightBrow.rotation.z = 0.24;
    } else if (mode === "worried") {
      leftBrow.position.y = 0.115;
      rightBrow.position.y = 0.115;
      leftBrow.rotation.z = 0.32;
      rightBrow.rotation.z = -0.32;
    } else if (mode === "sip") {
      leftBrow.position.y = 0.116;
      rightBrow.position.y = 0.116;
      leftBrow.rotation.z = 0.08;
      rightBrow.rotation.z = -0.08;
    } else {
      leftBrow.position.y = 0.105;
      rightBrow.position.y = 0.105;
      leftBrow.rotation.z = 0.12;
      rightBrow.rotation.z = -0.12;
    }
  }

  function updatePose(poseOpts: {
    isMoving: boolean;
    isSprinting: boolean;
    walkPhase: number;
    jumpY: number;
    jumpVy?: number;
    landingSquash?: number;
    turnRate?: number;
    isSittingDesk: boolean;
    isSittingSpot: "lounge" | "campfire" | null;
    activeEmote: WorldEmoteId | null;
    showcaseAnim?: WorldShowcaseAnim | null;
    showcaseTime?: number;
    workoutPose?: GymWorkoutLiveState | null;
    carryKind?: StoreCarryKind | null;
    storeAction?: StoreRoleplayAction | null;
    storeActionTime?: number;
    nowSec: number;
    dt?: number;
    reducedMotion: boolean;
  }) {
    const dt = Math.min(0.05, poseOpts.dt ?? 0.016);
    const targetMove = poseOpts.isMoving ? 1 : 0;
    moveBlend += (targetMove - moveBlend) * Math.min(1, dt * 14);
    const targetTurn = Math.max(-1, Math.min(1, poseOpts.turnRate ?? 0));
    smoothTurnLean += (targetTurn - smoothTurnLean) * Math.min(1, dt * 10);

    // Organic desynchronized blinking (includes occasional happy squint & double blink)
    const blinkCycle = (poseOpts.nowSec + blinkOffset) % 4.1;
    const isBlinking =
      blinkCycle > 3.96 || (blinkCycle > 3.74 && blinkCycle < 3.84 && blinkOffset > 2.1);
    const eyeScaleY = isBlinking ? 0.14 : 1.32;
    leftEye.scale.y = eyeScaleY;
    rightEye.scale.y = eyeScaleY;
    leftCatch.visible = !isBlinking;
    rightCatch.visible = !isBlinking;
    leftSubCatch.visible = !isBlinking;
    rightSubCatch.visible = !isBlinking;

    const jumpFactor = Math.max(0.42, 1 - poseOpts.jumpY * 0.36);
    contactShadow.scale.setScalar(jumpFactor);
    contactShadowMat.opacity = 0.9 * jumpFactor;

    // Reset base pose & toggle zero-idle emote props off by default
    bodyGroup.position.set(0, 0, 0);
    bodyGroup.rotation.set(0, 0, 0);
    bodyGroup.scale.set(1, 1, 1);
    torso.scale.y = 1;
    headGroup.position.set(0, 1.135, 0);
    headGroup.rotation.set(0, 0, 0);
    accessoryGroup.rotation.set(0, 0, 0);
    leftArmPivot.position.set(-0.275, 0.76, 0);
    rightArmPivot.position.set(0.275, 0.76, 0);
    leftArmPivot.rotation.set(0, 0, 0);
    rightArmPivot.rotation.set(0, 0, 0);
    leftLegPivot.rotation.set(0, 0, 0);
    rightLegPivot.rotation.set(0, 0, 0);
    emoteCoffeeCup.visible = false;
    focusHalo.visible = false;
    setFaceExpression("neutral");

    if (packGroupRef) {
      packGroupRef.visible =
        poseOpts.workoutPose?.kind !== "squat-bench" &&
        poseOpts.workoutPose?.kind !== "incline-db-press";
      packGroupRef.position.y = 0.59;
      packGroupRef.rotation.set(0, 0, 0);
    }
    if (lanyardCardGroup) {
      lanyardCardGroup.rotation.set(0, 0, 0);
    }

    // 1. Gym Mini-Game Poses
    if (poseOpts.workoutPose) {
      const w = poseOpts.workoutPose;
      const p = poseOpts.reducedMotion ? 0.5 : w.phase;
      setFaceExpression("focus");
      if (w.kind === "squat-bench") {
        const lift = Math.max(0, Math.min(1, p));
        bodyGroup.rotation.x = -Math.PI * 0.5;
        bodyGroup.position.set(0, 0.77, 0.56);
        leftLegPivot.rotation.x = Math.PI * 0.48;
        rightLegPivot.rotation.x = Math.PI * 0.48;
        leftArmPivot.rotation.x = -Math.PI * 0.5;
        rightArmPivot.rotation.x = -Math.PI * 0.5;
        leftArmPivot.rotation.z = 0.52 - lift * 0.36;
        rightArmPivot.rotation.z = -0.52 + lift * 0.36;
        leftArmPivot.position.z = lift * 0.14;
        rightArmPivot.position.z = lift * 0.14;
      } else if (w.kind === "incline-db-press") {
        const lift = Math.max(0, Math.min(1, p));
        bodyGroup.rotation.x = -0.52;
        bodyGroup.position.set(0, 0.25, -0.04);
        leftLegPivot.rotation.x = -Math.PI * 0.32;
        rightLegPivot.rotation.x = -Math.PI * 0.32;
        leftArmPivot.rotation.x = -1.05 - lift * 1.25;
        rightArmPivot.rotation.x = -1.05 - lift * 1.25;
        leftArmPivot.rotation.z = 0.56 - lift * 0.42;
        rightArmPivot.rotation.z = -0.56 + lift * 0.42;
        leftArmPivot.position.y = 0.76 + lift * 0.08;
        rightArmPivot.position.y = 0.76 + lift * 0.08;
      } else if (w.kind === "dumbbell-curl") {
        bodyGroup.position.set(0, 0.22, 0);
        leftLegPivot.rotation.x = -Math.PI * 0.46;
        rightLegPivot.rotation.x = -Math.PI * 0.46;
        const curlL = w.side === -1 ? p : w.side === 0 ? p * 0.6 : 0;
        const curlR = w.side === 1 ? p : w.side === 0 ? p * 0.6 : 0;
        leftArmPivot.rotation.x = -0.14 - curlL * 1.56;
        rightArmPivot.rotation.x = -0.14 - curlR * 1.56;
        leftArmPivot.rotation.z = 0.18 - curlL * 0.08;
        rightArmPivot.rotation.z = -0.18 + curlR * 0.08;
        bodyGroup.rotation.y = (curlR - curlL) * 0.14;
      } else if (w.kind === "boxing-bag") {
        const bounce = poseOpts.reducedMotion ? 0 : Math.abs(Math.sin(poseOpts.nowSec * 9)) * 0.045;
        const punch = Math.max(0, Math.min(1, p));
        bodyGroup.position.set(0, bounce, punch * 0.14);
        leftLegPivot.rotation.x = -0.2;
        rightLegPivot.rotation.x = 0.22;
        const jabL = w.side === -1 || w.side === 0 ? punch : 0;
        const crossR = w.side === 1 || w.side === 0 ? punch : 0;
        leftArmPivot.rotation.x = -1.16 - jabL * 0.52;
        rightArmPivot.rotation.x = -1.16 - crossR * 0.52;
        leftArmPivot.rotation.z = -0.2 + jabL * 0.24;
        rightArmPivot.rotation.z = 0.2 - crossR * 0.24;
        bodyGroup.rotation.y = (jabL - crossR) * 0.34;
      } else if (w.kind === "turf-sled") {
        const stride = Math.sin(p * Math.PI * 2) * (0.48 + w.intensity * 0.42);
        bodyGroup.position.set(0, Math.abs(Math.sin(p * Math.PI * 2)) * 0.05, 0);
        bodyGroup.rotation.x = 0.42;
        leftLegPivot.rotation.x = stride;
        rightLegPivot.rotation.x = -stride;
        leftArmPivot.rotation.x = -1.55;
        rightArmPivot.rotation.x = -1.55;
        leftArmPivot.rotation.z = 0.08;
        rightArmPivot.rotation.z = -0.08;
      } else if (w.kind === "treadmill-run") {
        const stride = Math.sin(p * Math.PI * 2) * (0.55 + w.intensity * 0.38);
        bodyGroup.position.set(0, 0.19 + Math.abs(Math.sin(p * Math.PI * 2)) * 0.075, 0);
        bodyGroup.rotation.x = 0.12 + w.intensity * 0.1;
        leftLegPivot.rotation.x = stride;
        rightLegPivot.rotation.x = -stride;
        leftArmPivot.rotation.x = -stride * 0.9 - 0.38;
        rightArmPivot.rotation.x = stride * 0.9 - 0.38;
      } else if (w.kind === "ergo-row") {
        const pull = Math.max(0, Math.min(1, p));
        bodyGroup.position.set(0, 0.18, 0);
        bodyGroup.rotation.x = 0.26 - pull * 0.54;
        leftLegPivot.rotation.x = -1.24 + pull * 0.46;
        rightLegPivot.rotation.x = -1.24 + pull * 0.46;
        leftArmPivot.rotation.x = -1.52 + pull * 0.92;
        rightArmPivot.rotation.x = -1.52 + pull * 0.92;
      } else if (w.kind === "cable-fly") {
        const sq = Math.max(0, Math.min(1, p));
        bodyGroup.position.set(0, 0.01, 0);
        bodyGroup.rotation.x = 0.14 + sq * 0.08;
        leftLegPivot.rotation.x = -0.22;
        rightLegPivot.rotation.x = 0.24;
        leftArmPivot.rotation.x = -0.46 - sq * 0.92;
        rightArmPivot.rotation.x = -0.46 - sq * 0.92;
        leftArmPivot.rotation.z = 1.08 - sq * 1.24;
        rightArmPivot.rotation.z = -1.08 + sq * 1.24;
      } else {
        setFaceExpression("sip");
        const sway = Math.max(-1, Math.min(1, p));
        bodyGroup.position.set(0, 0.02 + Math.sin(poseOpts.nowSec * 2.2) * 0.018, 0);
        bodyGroup.rotation.z = -sway * 0.22;
        rightLegPivot.rotation.x = -0.5;
        rightLegPivot.rotation.z = -0.22;
        leftArmPivot.rotation.x = -Math.PI * 0.86;
        rightArmPivot.rotation.x = -Math.PI * 0.86;
        leftArmPivot.rotation.z = 0.28 + sway * 0.12;
        rightArmPivot.rotation.z = -0.28 + sway * 0.12;
      }
      return;
    }

    // 2. Store Roleplay Actions
    if (poseOpts.storeAction) {
      const t = poseOpts.storeActionTime ?? 0;
      const act = poseOpts.storeAction;
      if (act === "photo-wave" || act === "photo-cheer" || act === "photo-jump") {
        setFaceExpression("happy");
        const hop =
          act === "photo-jump" && !poseOpts.reducedMotion
            ? Math.abs(Math.sin(t * 7.5)) * 0.34
            : !poseOpts.reducedMotion
              ? Math.abs(Math.sin(t * 3.2)) * 0.04
              : 0;
        bodyGroup.position.set(0, hop, 0);
        leftLegPivot.rotation.x = act === "photo-jump" ? -0.35 : 0;
        rightLegPivot.rotation.x = act === "photo-jump" ? 0.35 : 0;
        if (act === "photo-wave") {
          rightArmPivot.rotation.x = -Math.PI * 0.88;
          rightArmPivot.rotation.z = -0.25 + (poseOpts.reducedMotion ? 0 : Math.sin(t * 9) * 0.24);
          leftArmPivot.rotation.x = -0.22;
          leftArmPivot.rotation.z = 0.22;
          headGroup.rotation.z = -0.1;
        } else {
          leftArmPivot.rotation.x = -Math.PI * 0.88;
          rightArmPivot.rotation.x = -Math.PI * 0.88;
          leftArmPivot.rotation.z = 0.38;
          rightArmPivot.rotation.z = -0.38;
        }
        return;
      }
      if (act === "pump-gravy" || act === "dispense-slurpee") {
        const pump = poseOpts.reducedMotion ? 0.5 : (Math.sin(t * 6.5) + 1) * 0.5;
        bodyGroup.rotation.x = 0.08;
        rightArmPivot.rotation.x = -1.48 + pump * 0.36;
        rightArmPivot.rotation.z = -0.06;
        leftArmPivot.rotation.x = -1.16;
        leftArmPivot.rotation.z = -0.14;
        return;
      }
      if (
        act === "brew-cafe" ||
        act === "microwave" ||
        act === "checkout-scan" ||
        act === "condiment"
      ) {
        const wave = poseOpts.reducedMotion ? 0 : Math.sin(t * 6) * 0.12;
        bodyGroup.rotation.x = 0.05;
        rightArmPivot.rotation.x = -1.15 + wave;
        leftArmPivot.rotation.x = -0.82 - wave * 0.5;
        return;
      }
    }

    // 3. Animal Crossing Item Showcase Cutscene
    if (poseOpts.showcaseAnim) {
      const t = poseOpts.showcaseTime ?? 0;
      if (poseOpts.showcaseAnim === "lift") {
        setFaceExpression("focus");
        const rep = poseOpts.reducedMotion ? 0.5 : (Math.sin(t * 7.2 - Math.PI / 2) + 1) * 0.5;
        const armAngle = -Math.PI * (0.58 + rep * 0.36);
        leftArmPivot.rotation.x = armAngle;
        rightArmPivot.rotation.x = armAngle;
        bodyGroup.position.y = rep * 0.09 + poseOpts.jumpY;
        showcaseMount.position.set(0, 1.24 + rep * 0.38, 0.24);
      } else if (poseOpts.showcaseAnim === "sip") {
        setFaceExpression("sip");
        const sipWave = poseOpts.reducedMotion ? 0 : Math.sin(t * 5.8);
        rightArmPivot.rotation.x = -Math.PI * 0.62 - Math.max(0, sipWave) * 0.22;
        rightArmPivot.rotation.z = 0.22;
        leftArmPivot.rotation.x = -0.25;
        leftArmPivot.rotation.z = 0.24;
        headGroup.rotation.x = -Math.max(0, sipWave) * 0.14;
        bodyGroup.position.y = Math.abs(Math.sin(t * 4.5)) * 0.05 + poseOpts.jumpY;
        showcaseMount.position.set(0.24, 0.94 + Math.max(0, sipWave) * 0.12, 0.36);
      } else {
        setFaceExpression("happy");
        const hop = poseOpts.reducedMotion ? 0 : Math.abs(Math.sin(t * 6.5)) * 0.14;
        leftArmPivot.rotation.x = -Math.PI * 0.85;
        rightArmPivot.rotation.x = -Math.PI * 0.85;
        leftArmPivot.rotation.z = 0.2;
        rightArmPivot.rotation.z = -0.2;
        bodyGroup.position.y = hop + poseOpts.jumpY;
        showcaseMount.position.set(0, 1.54, 0.24);
      }
      return;
    }

    // 4. Lively Seated Desk & Break Lounge / Campfire Life
    if (poseOpts.isSittingDesk || poseOpts.isSittingSpot) {
      bodyGroup.position.y = -0.1 + poseOpts.jumpY;
      leftLegPivot.rotation.x = -Math.PI * 0.45;
      rightLegPivot.rotation.x = -Math.PI * 0.45;
      if (poseOpts.storeAction === "eat") {
        setFaceExpression("happy");
        const t = poseOpts.storeActionTime ?? 0;
        const munch = poseOpts.reducedMotion ? 0 : Math.sin(t * 11) * 0.22;
        rightArmPivot.rotation.x = -1.52 + munch;
        rightArmPivot.rotation.z = 0.26;
        leftArmPivot.rotation.x = -0.82;
        leftArmPivot.rotation.z = -0.14;
        headGroup.rotation.x = poseOpts.reducedMotion ? 0 : Math.abs(Math.sin(t * 11)) * 0.12;
      } else if (poseOpts.storeAction === "sip") {
        setFaceExpression("sip");
        const t = poseOpts.storeActionTime ?? 0;
        const lift = poseOpts.reducedMotion ? 1 : Math.sin(Math.min(Math.PI, t * 2.8));
        rightArmPivot.rotation.x = -0.75 - lift * 1.1;
        rightArmPivot.rotation.z = 0.24;
        leftArmPivot.rotation.x = -0.42;
        headGroup.rotation.x = -lift * 0.16;
      } else if (poseOpts.isSittingDesk || poseOpts.storeAction === "laptop-work") {
        // Dynamic code-typing cadence + scanning dual monitors + subtle nod
        const tap = poseOpts.reducedMotion ? 0 : Math.sin(poseOpts.nowSec * 15 + blinkOffset) * 0.15;
        const scan = poseOpts.reducedMotion ? 0 : Math.sin(poseOpts.nowSec * 0.9 + blinkOffset) * 0.2;
        const nod = poseOpts.reducedMotion ? 0 : Math.sin(poseOpts.nowSec * 2.3 + blinkOffset) * 0.05;
        leftArmPivot.rotation.x = -0.96 + tap;
        rightArmPivot.rotation.x = -0.96 - tap;
        headGroup.rotation.y = scan;
        headGroup.rotation.x = 0.06 + nod;
      } else {
        // Relaxed lounge / campfire sway with gentle foot kick
        const chill = poseOpts.reducedMotion ? 0 : Math.sin(poseOpts.nowSec * 1.6 + blinkOffset);
        leftArmPivot.rotation.x = -0.35;
        rightArmPivot.rotation.x = -0.35;
        leftLegPivot.rotation.x = -Math.PI * 0.45 + chill * 0.09;
        rightLegPivot.rotation.x = -Math.PI * 0.45 - chill * 0.09;
        headGroup.rotation.y = chill * 0.16;
        headGroup.rotation.z = chill * 0.05;
      }
      return;
    }

    // 5. Spring-Blended Walk / Sprint + Banking Turns + Jump Squash-and-Stretch + Living Idle
    if (!poseOpts.reducedMotion) {
      const amp = poseOpts.isSprinting ? 0.84 : 0.62;
      const swing = Math.sin(poseOpts.walkPhase) * amp * moveBlend;
      const stepBounce = Math.abs(Math.sin(poseOpts.walkPhase)) * (poseOpts.isSprinting ? 0.088 : 0.064) * moveBlend;
      const breath = Math.sin(poseOpts.nowSec * 2.3 + blinkOffset);
      const idleWeight = 1 - moveBlend;

      bodyGroup.position.y = stepBounce + poseOpts.jumpY;
      bodyGroup.rotation.x = (poseOpts.isSprinting ? 0.15 : 0.06) * moveBlend;
      bodyGroup.rotation.z = -smoothTurnLean * 0.22 * moveBlend + Math.sin(poseOpts.walkPhase) * 0.045 * moveBlend;

      // Jump stretch & landing squash recovery
      const squash = Math.max(0, Math.min(1, poseOpts.landingSquash ?? 0));
      const airStretch = poseOpts.jumpY > 0.03 ? Math.max(-0.08, Math.min(0.14, (poseOpts.jumpVy ?? 0) * 0.024)) : 0;
      const sy = 1 + airStretch - squash * 0.17;
      const sxz = 1 / Math.sqrt(Math.max(0.7, sy));
      bodyGroup.scale.set(sxz, sy, sxz);

      torso.scale.y = 1 + breath * 0.018 * idleWeight;
      headGroup.position.y = 1.135 + breath * 0.014 * idleWeight;
      // Curious periodic idle look-around + slight look into turns while running
      const idleLook = Math.sin(poseOpts.nowSec * 0.62 + blinkOffset * 2.1);
      headGroup.rotation.y = (idleLook > 0.45 ? (idleLook - 0.45) * 0.55 : idleLook < -0.45 ? (idleLook + 0.45) * 0.55 : 0) * idleWeight - smoothTurnLean * 0.28 * moveBlend;
      headGroup.rotation.z = Math.sin(poseOpts.nowSec * 1.15 + blinkOffset) * 0.04 * idleWeight;

      leftLegPivot.rotation.x = swing;
      rightLegPivot.rotation.x = -swing;
      leftArmPivot.rotation.x = -swing * 0.88;
      rightArmPivot.rotation.x = swing * 0.88;
      leftArmPivot.rotation.z = 0.05 * idleWeight;
      rightArmPivot.rotation.z = -0.05 * idleWeight;

      // Secondary bounce on backpack, lanyard ID card & head accessories
      if (packGroupRef) {
        packGroupRef.position.y = 0.59 + stepBounce * 0.55;
        packGroupRef.rotation.x = -0.08 * moveBlend - (poseOpts.jumpVy ?? 0) * 0.02;
      }
      if (lanyardCardGroup) {
        lanyardCardGroup.rotation.x = -0.14 * moveBlend - Math.abs(swing) * 0.16;
        lanyardCardGroup.rotation.z = smoothTurnLean * 0.22 * moveBlend;
      }
      accessoryGroup.rotation.z = Math.sin(poseOpts.walkPhase) * 0.05 * moveBlend + Math.sin(poseOpts.nowSec * 2.6 + blinkOffset) * 0.025;
    } else {
      bodyGroup.position.y = poseOpts.jumpY;
    }

    // 6. Store Carrying Overrides (Jabili/Starsbak Tray & Seven Evelyn Basket/Bag)
    if (
      poseOpts.carryKind === "jabili-tray" ||
      poseOpts.carryKind === "jabili-empty-tray" ||
      poseOpts.carryKind === "starsbak-tray" ||
      poseOpts.carryKind === "starsbak-empty-tray"
    ) {
      leftArmPivot.rotation.x = -Math.PI * 0.5;
      rightArmPivot.rotation.x = -Math.PI * 0.5;
      leftArmPivot.rotation.z = 0;
      rightArmPivot.rotation.z = 0;
    } else if (poseOpts.carryKind === "sev-basket" || poseOpts.carryKind === "sev-bag") {
      rightArmPivot.rotation.x = -0.34;
      rightArmPivot.rotation.z = -0.18;
    }

    // 7. All 8 Expressive Choreographed Emotes & Actions!
    if (!poseOpts.reducedMotion && poseOpts.activeEmote) {
      const t = poseOpts.nowSec;
      const e = poseOpts.activeEmote;
      if (e === "wave") {
        setFaceExpression("happy");
        rightArmPivot.rotation.x = -Math.PI * 0.84;
        rightArmPivot.rotation.z = -0.35 + Math.sin(t * 14) * 0.34;
        leftArmPivot.rotation.z = 0.16;
        headGroup.rotation.z = -0.12 + Math.sin(t * 7) * 0.06;
        bodyGroup.rotation.z = 0.06;
      } else if (e === "cheer") {
        setFaceExpression("happy");
        leftArmPivot.rotation.x = -Math.PI * 0.86 + Math.sin(t * 12) * 0.18;
        rightArmPivot.rotation.x = -Math.PI * 0.86 - Math.sin(t * 12) * 0.18;
        leftArmPivot.rotation.z = 0.28;
        rightArmPivot.rotation.z = -0.28;
        bodyGroup.position.y += Math.abs(Math.sin(t * 9.5)) * 0.2;
        headGroup.rotation.x = -0.12;
      } else if (e === "coffee") {
        setFaceExpression("sip");
        emoteCoffeeCup.visible = true;
        const sip = (Math.sin(t * 4.2) + 1) * 0.5;
        rightArmPivot.rotation.x = -1.25 - sip * 0.65;
        rightArmPivot.rotation.z = 0.28;
        leftArmPivot.rotation.x = -0.25;
        leftArmPivot.rotation.z = 0.18;
        headGroup.rotation.x = -sip * 0.16;
        headGroup.rotation.z = sip * 0.08;
        bodyGroup.position.y += Math.sin(t * 4.2) * 0.025;
      } else if (e === "focus") {
        setFaceExpression("focus");
        focusHalo.visible = true;
        focusHalo.rotation.z = t * 2.4;
        focusHalo.position.y = 0.56 + Math.sin(t * 3.5) * 0.04;
        const pulse = 1 + Math.sin(t * 4.2) * 0.06;
        focusHalo.scale.setScalar(pulse);
        leftArmPivot.rotation.x = -0.82;
        rightArmPivot.rotation.x = -0.82;
        leftArmPivot.rotation.z = -0.22;
        rightArmPivot.rotation.z = 0.22;
        bodyGroup.rotation.x = 0.09;
        headGroup.rotation.x = 0.06 + Math.sin(t * 3.2) * 0.05;
      } else if (e === "help") {
        setFaceExpression("worried");
        leftArmPivot.rotation.x = -Math.PI * 0.85;
        rightArmPivot.rotation.x = -Math.PI * 0.85;
        leftArmPivot.rotation.z = 0.28 + Math.sin(t * 16) * 0.26;
        rightArmPivot.rotation.z = -0.28 - Math.sin(t * 16) * 0.26;
        bodyGroup.position.y += Math.abs(Math.sin(t * 11)) * 0.11;
      } else if (e === "uwian") {
        setFaceExpression("happy");
        bodyGroup.rotation.y = (t * 5.6) % (Math.PI * 2);
        leftArmPivot.rotation.x = -Math.PI * 0.78;
        rightArmPivot.rotation.x = -Math.PI * 0.78;
        leftArmPivot.rotation.z = 0.34;
        rightArmPivot.rotation.z = -0.34;
        bodyGroup.position.y += Math.abs(Math.sin(t * 10)) * 0.17;
      } else if (e === "dance") {
        setFaceExpression("happy");
        const beat = t * 8.4;
        const groove = Math.sin(beat);
        const bounce = Math.abs(Math.sin(beat));
        bodyGroup.position.y += bounce * 0.13;
        bodyGroup.rotation.z = groove * 0.16;
        bodyGroup.rotation.y = Math.sin(beat * 0.5) * 0.28;
        headGroup.rotation.z = -groove * 0.18;
        headGroup.rotation.x = bounce * 0.1;
        leftArmPivot.rotation.x = -1.25 + groove * 0.62;
        rightArmPivot.rotation.x = -1.25 - groove * 0.62;
        leftArmPivot.rotation.z = 0.42 + groove * 0.2;
        rightArmPivot.rotation.z = -0.42 + groove * 0.2;
        leftLegPivot.rotation.x = groove * 0.26;
        rightLegPivot.rotation.x = -groove * 0.26;
      } else if (e === "stretch") {
        setFaceExpression("sip");
        const arc = (Math.sin(t * 2.4 - Math.PI * 0.5) + 1) * 0.5;
        const twist = Math.sin(t * 3.1) * 0.22 * arc;
        leftArmPivot.rotation.x = -Math.PI * (0.15 + arc * 0.8);
        rightArmPivot.rotation.x = -Math.PI * (0.15 + arc * 0.8);
        leftArmPivot.rotation.z = 0.18 + arc * 0.22;
        rightArmPivot.rotation.z = -0.18 - arc * 0.22;
        torso.scale.y = 1 + arc * 0.08;
        bodyGroup.rotation.z = twist;
        bodyGroup.rotation.x = -arc * 0.08;
        headGroup.rotation.x = -arc * 0.16;
      }
    }
  }

  function dispose() {
    disposeObject3DTree(three, accessoryGroup);
    for (const m of ownedMats) m.dispose();
    for (const g of ownedGeos) g.dispose();
  }

  return {
    root,
    bodyGroup,
    showcaseMount,
    leftHandMount,
    rightHandMount,
    applyStyle,
    updatePose,
    dispose,
  };
}
