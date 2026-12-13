import type * as THREE from "three";
import { createSoftRadialTexture } from "@/lib/world/three-textures";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type {
  GymWorkoutLiveState,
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
  torsoGeo: THREE.CylinderGeometry;
  hemGeo: THREE.TorusGeometry;
  collarGeo: THREE.TorusGeometry;
  lanyardStrapGeo: THREE.TorusGeometry;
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
  cheekGeo: THREE.SphereGeometry;
  noseGeo: THREE.SphereGeometry;
  shadowGeo: THREE.PlaneGeometry;
  shadowTex: THREE.CanvasTexture;
  pantsMat: THREE.MeshLambertMaterial;
  pantsCuffMat: THREE.MeshLambertMaterial;
  shoeMat: THREE.MeshLambertMaterial;
  soleMat: THREE.MeshLambertMaterial;
  collarMat: THREE.MeshLambertMaterial;
  lanyardStrapMat: THREE.MeshLambertMaterial;
  lanyardMat: THREE.MeshLambertMaterial;
  lanyardAccentMat: THREE.MeshLambertMaterial;
  packMat: THREE.MeshLambertMaterial;
  packTrimMat: THREE.MeshLambertMaterial;
  zipMat: THREE.MeshStandardMaterial;
  pinMat: THREE.MeshLambertMaterial;
  eyeMat: THREE.MeshLambertMaterial;
  browMat: THREE.MeshLambertMaterial;
  catchlightMat: THREE.MeshBasicMaterial;
  blushMat: THREE.MeshLambertMaterial;
  noseMat: THREE.MeshLambertMaterial;
  dispose: () => void;
}

export function createAvatarSharedKit(three: typeof THREE): AvatarSharedKit {
  const shadowTex = createSoftRadialTexture(
    three,
    "rgba(18, 36, 20, 0.38)",
    "rgba(18, 36, 20, 0)",
  );

  const kit: AvatarSharedKit = {
    legGeo: new three.CapsuleGeometry(0.086, 0.15, 6, 10),
    cuffGeo: new three.CylinderGeometry(0.095, 0.095, 0.045, 10),
    shoeGeo: new three.SphereGeometry(0.098, 10, 8),
    soleGeo: new three.CylinderGeometry(0.092, 0.096, 0.03, 12),
    toeCapGeo: new three.SphereGeometry(0.068, 8, 6),
    torsoGeo: new three.CylinderGeometry(0.205, 0.295, 0.48, 16),
    hemGeo: new three.TorusGeometry(0.278, 0.036, 7, 16),
    collarGeo: new three.TorusGeometry(0.185, 0.042, 8, 16),
    lanyardStrapGeo: new three.TorusGeometry(0.16, 0.016, 6, 14, Math.PI),
    lanyardCardGeo: new three.BoxGeometry(0.1, 0.145, 0.022),
    lanyardPhotoGeo: new three.BoxGeometry(0.072, 0.045, 0.026),
    packGeo: new three.BoxGeometry(0.32, 0.34, 0.16),
    packTopGeo: new three.CylinderGeometry(0.08, 0.08, 0.32, 10),
    packPocketGeo: new three.BoxGeometry(0.25, 0.14, 0.065),
    packZipGeo: new three.BoxGeometry(0.22, 0.016, 0.02),
    packPinGeo: new three.SphereGeometry(0.028, 7, 6),
    packStrapGeo: new three.TorusGeometry(0.14, 0.022, 6, 12, Math.PI),
    armGeo: new three.CapsuleGeometry(0.076, 0.17, 6, 10),
    armCuffGeo: new three.CylinderGeometry(0.084, 0.082, 0.045, 10),
    handGeo: new three.SphereGeometry(0.078, 8, 8),
    headGeo: new three.SphereGeometry(0.325, 18, 14),
    earGeo: new three.SphereGeometry(0.07, 9, 8),
    eyeGeo: new three.SphereGeometry(0.046, 10, 8),
    catchlightGeo: new three.SphereGeometry(0.016, 6, 5),
    subCatchGeo: new three.SphereGeometry(0.009, 5, 5),
    browGeo: new three.BoxGeometry(0.078, 0.018, 0.018),
    smileGeo: new three.TorusGeometry(0.05, 0.012, 6, 12, Math.PI),
    cheekGeo: new three.SphereGeometry(0.056, 8, 8),
    noseGeo: new three.SphereGeometry(0.032, 8, 7),
    shadowGeo: new three.PlaneGeometry(0.8, 0.8),
    shadowTex,
    pantsMat: new three.MeshLambertMaterial({ color: "#364152" }),
    pantsCuffMat: new three.MeshLambertMaterial({ color: "#475569" }),
    shoeMat: new three.MeshLambertMaterial({ color: "#7C4D2B" }),
    soleMat: new three.MeshLambertMaterial({ color: "#FFFDF7" }),
    collarMat: new three.MeshLambertMaterial({ color: "#FFFDF7" }),
    lanyardStrapMat: new three.MeshLambertMaterial({ color: "#2563EB" }),
    lanyardMat: new three.MeshLambertMaterial({ color: "#FFFFFF" }),
    lanyardAccentMat: new three.MeshLambertMaterial({ color: "#38BDF8" }),
    packMat: new three.MeshLambertMaterial({ color: "#C68B59" }),
    packTrimMat: new three.MeshLambertMaterial({ color: "#8C5A3B" }),
    zipMat: new three.MeshStandardMaterial({
      color: "#FDE047",
      metalness: 0.65,
      roughness: 0.3,
    }),
    pinMat: new three.MeshLambertMaterial({ color: "#FB7185" }),
    eyeMat: new three.MeshLambertMaterial({ color: "#1E1B18" }),
    browMat: new three.MeshLambertMaterial({ color: "#3B2F2F" }),
    catchlightMat: new three.MeshBasicMaterial({ color: "#FFFFFF" }),
    blushMat: new three.MeshLambertMaterial({ color: "#FB92A8" }),
    noseMat: new three.MeshLambertMaterial({ color: "#E9967A" }),
    dispose() {
      kit.legGeo.dispose();
      kit.cuffGeo.dispose();
      kit.shoeGeo.dispose();
      kit.soleGeo.dispose();
      kit.toeCapGeo.dispose();
      kit.torsoGeo.dispose();
      kit.hemGeo.dispose();
      kit.collarGeo.dispose();
      kit.lanyardStrapGeo.dispose();
      kit.lanyardCardGeo.dispose();
      kit.lanyardPhotoGeo.dispose();
      kit.packGeo.dispose();
      kit.packTopGeo.dispose();
      kit.packPocketGeo.dispose();
      kit.packZipGeo.dispose();
      kit.packPinGeo.dispose();
      kit.packStrapGeo.dispose();
      kit.armGeo.dispose();
      kit.armCuffGeo.dispose();
      kit.handGeo.dispose();
      kit.headGeo.dispose();
      kit.earGeo.dispose();
      kit.eyeGeo.dispose();
      kit.catchlightGeo.dispose();
      kit.subCatchGeo.dispose();
      kit.browGeo.dispose();
      kit.smileGeo.dispose();
      kit.cheekGeo.dispose();
      kit.noseGeo.dispose();
      kit.shadowGeo.dispose();
      kit.shadowTex.dispose();
      kit.pantsMat.dispose();
      kit.pantsCuffMat.dispose();
      kit.shoeMat.dispose();
      kit.soleMat.dispose();
      kit.collarMat.dispose();
      kit.lanyardStrapMat.dispose();
      kit.lanyardMat.dispose();
      kit.lanyardAccentMat.dispose();
      kit.packMat.dispose();
      kit.packTrimMat.dispose();
      kit.zipMat.dispose();
      kit.pinMat.dispose();
      kit.eyeMat.dispose();
      kit.browMat.dispose();
      kit.catchlightMat.dispose();
      kit.blushMat.dispose();
      kit.noseMat.dispose();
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
    isSittingDesk: boolean;
    isSittingSpot: "lounge" | "campfire" | null;
    activeEmote: WorldEmoteId | null;
    showcaseAnim?: WorldShowcaseAnim | null;
    showcaseTime?: number;
    workoutPose?: GymWorkoutLiveState | null;
    nowSec: number;
    reducedMotion: boolean;
  }) => void;
  dispose: () => void;
}

function buildAccessory(
  three: typeof THREE,
  accessory: WorldAccessoryId,
): THREE.Group {
  const g = new three.Group();

  if (accessory !== "beanie" && accessory !== "sunhat") {
    const hairMat = new three.MeshLambertMaterial({ color: "#362928" });
    const hairSheenMat = new three.MeshLambertMaterial({ color: "#4E3C39" });
    // Sculpted back-tilted crown so forehead, eyebrows & sparkling eyes show cleanly!
    const hair = new three.Mesh(
      new three.SphereGeometry(0.34, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
      hairMat,
    );
    hair.position.set(0, 0.04, -0.028);
    hair.rotation.x = -0.34;
    g.add(hair);

    // Subtle top hair highlight band for rich Animal Crossing silhouette
    const sheen = new three.Mesh(
      new three.TorusGeometry(0.24, 0.032, 6, 14, Math.PI * 0.72),
      hairSheenMat,
    );
    sheen.position.set(0, 0.23, 0.03);
    sheen.rotation.set(-0.6, 0, Math.PI * 0.14);
    g.add(sheen);

    // Layered rear nape bob + soft side-locks framing ears for 360° & Follow views
    const backHair = new three.Mesh(
      new three.SphereGeometry(
        0.33,
        14,
        10,
        Math.PI * 0.18,
        Math.PI * 0.64,
        Math.PI * 0.3,
        Math.PI * 0.45,
      ),
      hairMat,
    );
    backHair.rotation.y = Math.PI;
    backHair.position.set(0, 0.01, -0.016);
    g.add(backHair);

    const sideLockGeo = new three.CapsuleGeometry(0.052, 0.12, 5, 7);
    for (const sx of [-0.28, 0.28]) {
      const lock = new three.Mesh(sideLockGeo, hairMat);
      lock.position.set(sx, 0.06, 0.09);
      lock.rotation.z = sx < 0 ? 0.16 : -0.16;
      g.add(lock);
    }

    // Sculpted parted forehead bangs cleanly ABOVE the eyebrows!
    const bangGeo = new three.SphereGeometry(0.095, 9, 7);
    for (const [bx, by, bz, sx] of [
      [-0.145, 0.22, 0.22, 1.1],
      [0.0, 0.24, 0.235, 1.2],
      [0.145, 0.215, 0.215, 1.08],
    ] as const) {
      const tuft = new three.Mesh(bangGeo, hairMat);
      tuft.scale.set(sx, 0.62, 0.64);
      tuft.position.set(bx, by, bz);
      g.add(tuft);
    }
  }

  if (accessory === "none") return g;

  if (accessory === "headphones") {
    const bandMat = new three.MeshLambertMaterial({ color: "#1E293B" });
    const band = new three.Mesh(
      new three.TorusGeometry(0.34, 0.042, 8, 18, Math.PI),
      bandMat,
    );
    band.position.y = 0.05;
    g.add(band);
    const padMat = new three.MeshLambertMaterial({ color: "#334155" });
    const cupMat = new three.MeshStandardMaterial({
      color: "#60A5FA",
      roughness: 0.35,
      metalness: 0.25,
    });
    const cupGeo = new three.CylinderGeometry(0.115, 0.115, 0.075, 12);
    const cushionGeo = new three.TorusGeometry(0.095, 0.032, 7, 12);
    for (const sx of [-0.345, 0.345]) {
      const cup = new three.Mesh(cupGeo, cupMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(sx, 0.0, 0.01);
      g.add(cup);
      const pad = new three.Mesh(cushionGeo, padMat);
      pad.rotation.y = Math.PI / 2;
      pad.position.set(sx * 0.9, 0.0, 0.01);
      g.add(pad);
    }
    // Sleek boom mic on left earcup
    const micBoom = new three.Mesh(
      new three.CylinderGeometry(0.012, 0.012, 0.22, 6),
      bandMat,
    );
    micBoom.position.set(-0.29, -0.08, 0.16);
    micBoom.rotation.set(Math.PI / 2.2, 0, -0.35);
    g.add(micBoom);
    return g;
  }

  if (accessory === "cap") {
    const capMat = new three.MeshLambertMaterial({ color: "#3B82F6" });
    const capTrimMat = new three.MeshLambertMaterial({ color: "#FFFDF7" });
    const dome = new three.Mesh(
      new three.SphereGeometry(0.35, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      capMat,
    );
    dome.position.y = 0.06;
    g.add(dome);
    const topBtn = new three.Mesh(new three.SphereGeometry(0.04, 7, 6), capTrimMat);
    topBtn.position.y = 0.41;
    g.add(topBtn);
    const patch = new three.Mesh(new three.BoxGeometry(0.14, 0.09, 0.03), capTrimMat);
    patch.position.set(0, 0.21, 0.32);
    patch.rotation.x = -0.32;
    g.add(patch);
    const brim = new three.Mesh(
      new three.CylinderGeometry(0.28, 0.31, 0.04, 14),
      new three.MeshLambertMaterial({ color: "#1D4ED8" }),
    );
    brim.position.set(0, 0.11, 0.25);
    brim.scale.set(1.06, 1, 0.76);
    brim.rotation.x = 0.08;
    g.add(brim);
    return g;
  }

  if (accessory === "glasses") {
    const frameMat = new three.MeshStandardMaterial({
      color: "#292524",
      metalness: 0.45,
      roughness: 0.35,
    });
    const lensMat = new three.MeshBasicMaterial({
      color: "#E0F2FE",
      transparent: true,
      opacity: 0.28,
    });
    const ringGeo = new three.TorusGeometry(0.088, 0.017, 7, 16);
    const glassGeo = new three.CircleGeometry(0.08, 14);
    const armGeo = new three.BoxGeometry(0.016, 0.016, 0.28);
    for (const gx of [-0.112, 0.112]) {
      const ring = new three.Mesh(ringGeo, frameMat);
      ring.position.set(gx, 0.01, 0.32);
      g.add(ring);
      const lens = new three.Mesh(glassGeo, lensMat);
      lens.position.set(gx, 0.01, 0.318);
      g.add(lens);
      const arm = new three.Mesh(armGeo, frameMat);
      arm.position.set(gx * 2.25, 0.02, 0.18);
      g.add(arm);
    }
    const bridge = new three.Mesh(new three.BoxGeometry(0.065, 0.018, 0.018), frameMat);
    bridge.position.set(0, 0.02, 0.32);
    g.add(bridge);
    return g;
  }

  if (accessory === "sunhat") {
    const strawMat = new three.MeshLambertMaterial({ color: "#F3D28B" });
    const strawBandMat = new three.MeshLambertMaterial({ color: "#E5BA68" });
    const brim = new three.Mesh(new three.CylinderGeometry(0.58, 0.62, 0.045, 22), strawMat);
    brim.position.y = 0.21;
    g.add(brim);
    const brimEdge = new three.Mesh(new three.TorusGeometry(0.6, 0.025, 7, 22), strawBandMat);
    brimEdge.rotation.x = Math.PI / 2;
    brimEdge.position.y = 0.2;
    g.add(brimEdge);
    const crown = new three.Mesh(new three.CylinderGeometry(0.27, 0.34, 0.24, 16), strawMat);
    crown.position.y = 0.33;
    g.add(crown);
    const ribbonMat = new three.MeshLambertMaterial({ color: "#FB7185" });
    const ribbon = new three.Mesh(new three.CylinderGeometry(0.32, 0.335, 0.065, 16), ribbonMat);
    ribbon.position.y = 0.255;
    g.add(ribbon);
    // Cute ribbon bow at side
    for (const bx of [-0.06, 0.06]) {
      const bowLoop = new three.Mesh(new three.SphereGeometry(0.065, 7, 6), ribbonMat);
      bowLoop.scale.set(1.2, 0.7, 0.6);
      bowLoop.position.set(0.32, 0.26, bx);
      g.add(bowLoop);
    }
    return g;
  }

  if (accessory === "beanie") {
    const dome = new three.Mesh(
      new three.SphereGeometry(0.355, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new three.MeshLambertMaterial({ color: "#E07A5F" }),
    );
    dome.position.y = 0.065;
    g.add(dome);
    const cuff = new three.Mesh(
      new three.TorusGeometry(0.325, 0.058, 8, 18),
      new three.MeshLambertMaterial({ color: "#F2CC8F" }),
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = 0.1;
    g.add(cuff);
    const pom = new three.Mesh(
      new three.SphereGeometry(0.095, 9, 8),
      new three.MeshLambertMaterial({ color: "#FFFDF7" }),
    );
    pom.position.y = 0.44;
    g.add(pom);
    return g;
  }

  if (accessory === "sprout") {
    const stem = new three.Mesh(
      new three.CylinderGeometry(0.022, 0.028, 0.22, 7),
      new three.MeshLambertMaterial({ color: "#16A34A" }),
    );
    stem.position.y = 0.42;
    g.add(stem);
    const leafMat = new three.MeshLambertMaterial({ color: "#4ADE80" });
    const leafGeo = new three.SphereGeometry(0.115, 9, 7);
    for (const dir of [-1, 1]) {
      const leaf = new three.Mesh(leafGeo, leafMat);
      leaf.scale.set(1.38, 0.42, 0.72);
      leaf.position.set(dir * 0.12, 0.51, 0);
      leaf.rotation.z = dir * 0.42;
      g.add(leaf);
    }
    const bud = new three.Mesh(
      new three.SphereGeometry(0.042, 7, 6),
      new three.MeshLambertMaterial({ color: "#FEF08A" }),
    );
    bud.position.y = 0.54;
    g.add(bud);
    return g;
  }

  // 486h Royal Jeweled Golden Crown!
  const crownMat = new three.MeshStandardMaterial({
    color: "#FACC15",
    emissive: "#EAB308",
    emissiveIntensity: 0.48,
    metalness: 0.72,
    roughness: 0.22,
  });
  const base = new three.Mesh(new three.CylinderGeometry(0.23, 0.2, 0.14, 14), crownMat);
  base.position.y = 0.38;
  g.add(base);
  const velvet = new three.Mesh(
    new three.SphereGeometry(0.18, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new three.MeshLambertMaterial({ color: "#BE123C" }),
  );
  velvet.position.y = 0.41;
  g.add(velvet);
  const tipGeo = new three.ConeGeometry(0.052, 0.15, 7);
  const gemGeo = new three.OctahedronGeometry(0.036, 0);
  const gemMats = [
    new three.MeshBasicMaterial({ color: "#FB7185" }),
    new three.MeshBasicMaterial({ color: "#38BDF8" }),
    new three.MeshBasicMaterial({ color: "#34D399" }),
    new three.MeshBasicMaterial({ color: "#FB7185" }),
  ];
  for (let i = 0; i < 4; i += 1) {
    const a = (Math.PI * 2 * i) / 4;
    const tip = new three.Mesh(tipGeo, crownMat);
    tip.position.set(Math.cos(a) * 0.17, 0.49, Math.sin(a) * 0.17);
    g.add(tip);
    const gem = new three.Mesh(gemGeo, gemMats[i]!);
    gem.position.set(Math.cos(a) * 0.22, 0.39, Math.sin(a) * 0.22);
    g.add(gem);
  }
  return g;
}

export interface CreateAvatarRigOptions {
  /** Shopkeeper NPCs skip backpack & intern lanyard and wear a shop apron/accent! */
  apronColor?: string;
  hideBackpack?: boolean;
}

export function createThreeAvatarRig(
  three: typeof THREE,
  kit: AvatarSharedKit,
  style: WorldAvatarStyle,
  opts?: CreateAvatarRigOptions,
): ThreeAvatarRig {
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

  const shirtMat = new three.MeshLambertMaterial({ color: style.shirtColor });
  const skinMat = new three.MeshLambertMaterial({ color: style.skinColor });
  const ownedMats: THREE.Material[] = [shirtMat, skinMat, contactShadowMat];
  const ownedGeos: THREE.BufferGeometry[] = [];

  // Chunky Rounded ACNH Legs + Rolled Pants Cuffs + Sneakers with Toe-Cap & White Soles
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
    const sole = new three.Mesh(kit.soleGeo, kit.soleMat);
    sole.position.set(0, -0.324, 0.038);
    pivot.add(sole);
    return pivot;
  }

  const leftLegPivot = makeLeg(-0.112);
  const rightLegPivot = makeLeg(0.112);
  bodyGroup.add(leftLegPivot, rightLegPivot);

  // Plump Pear-Shaped Sweater Torso + Ribbed Hem + Collar + Intern Lanyard / Shop Apron!
  const torso = new three.Mesh(kit.torsoGeo, shirtMat);
  torso.position.y = 0.58;
  bodyGroup.add(torso);

  const hem = new three.Mesh(kit.hemGeo, shirtMat);
  hem.rotation.x = Math.PI / 2;
  hem.position.y = 0.365;
  bodyGroup.add(hem);

  const collar = new three.Mesh(kit.collarGeo, kit.collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.815;
  bodyGroup.add(collar);

  if (opts?.apronColor) {
    const apronMat = new three.MeshLambertMaterial({ color: opts.apronColor });
    const apronGeo = new three.CylinderGeometry(
      0.218,
      0.308,
      0.42,
      14,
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
    // Detailed OJT Intern Neck Lanyard + Photo ID Card!
    const strap = new three.Mesh(kit.lanyardStrapGeo, kit.lanyardStrapMat);
    strap.position.set(0, 0.78, 0.12);
    strap.rotation.set(Math.PI * 0.72, 0, 0);
    bodyGroup.add(strap);

    const card = new three.Mesh(kit.lanyardCardGeo, kit.lanyardMat);
    card.position.set(0, 0.58, 0.265);
    bodyGroup.add(card);
    const photoBar = new three.Mesh(kit.lanyardPhotoGeo, kit.lanyardAccentMat);
    photoBar.position.set(0, 0.615, 0.27);
    bodyGroup.add(photoBar);
  }

  let packGroupRef: THREE.Group | null = null;
  if (!opts?.hideBackpack) {
    // Upgraded Sculpted IT Laptop Backpack with Rounded Top, Shoulder Straps, Zipper & Pin!
    const packGroup = new three.Group();
    packGroup.position.set(0, 0.59, -0.26);
    const packMain = new three.Mesh(kit.packGeo, kit.packMat);
    packGroup.add(packMain);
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

  // Stubby ACNH Arms with Sweater Cuffs, Rounded Hands & Exact Hand Prop Mounts!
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

  // Expressive ACNH Villager Head: Ears, Eyebrows, Double-Catchlight Eyes, Blush & Smile!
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

  for (const bx of [-0.112, 0.112]) {
    const brow = new three.Mesh(kit.browGeo, kit.browMat);
    brow.position.set(bx, 0.105, 0.295);
    brow.rotation.z = bx < 0 ? 0.12 : -0.12;
    headGroup.add(brow);
  }

  const smile = new three.Mesh(kit.smileGeo, kit.eyeMat);
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.088, 0.305);
  headGroup.add(smile);

  for (const cx of [-0.185, 0.185]) {
    const cheek = new three.Mesh(kit.cheekGeo, kit.blushMat);
    cheek.scale.set(1.12, 0.68, 0.35);
    cheek.position.set(cx, -0.056, 0.275);
    headGroup.add(cheek);
  }

  const nose = new three.Mesh(kit.noseGeo, kit.noseMat);
  nose.position.set(0, -0.022, 0.322);
  headGroup.add(nose);

  const accessoryGroup = new three.Group();
  accessoryGroup.add(buildAccessory(three, style.accessory));
  headGroup.add(accessoryGroup);
  bodyGroup.add(headGroup);

  let currentAccessory: WorldAccessoryId = style.accessory;

  function applyStyle(nextStyle: WorldAvatarStyle) {
    shirtMat.color.set(nextStyle.shirtColor);
    skinMat.color.set(nextStyle.skinColor);
    if (nextStyle.accessory !== currentAccessory) {
      disposeObject3DTree(three, accessoryGroup);
      accessoryGroup.add(buildAccessory(three, nextStyle.accessory));
      currentAccessory = nextStyle.accessory;
    }
  }

  function updatePose(poseOpts: {
    isMoving: boolean;
    isSprinting: boolean;
    walkPhase: number;
    jumpY: number;
    isSittingDesk: boolean;
    isSittingSpot: "lounge" | "campfire" | null;
    activeEmote: WorldEmoteId | null;
    showcaseAnim?: WorldShowcaseAnim | null;
    showcaseTime?: number;
    workoutPose?: GymWorkoutLiveState | null;
    nowSec: number;
    reducedMotion: boolean;
  }) {
    const blinkCycle = poseOpts.nowSec % 3.8;
    const isBlinking = blinkCycle > 3.68;
    const eyeScaleY = isBlinking ? 0.15 : 1.32;
    leftEye.scale.y = eyeScaleY;
    rightEye.scale.y = eyeScaleY;
    leftCatch.visible = !isBlinking;
    rightCatch.visible = !isBlinking;
    leftSubCatch.visible = !isBlinking;
    rightSubCatch.visible = !isBlinking;

    const jumpFactor = Math.max(0.42, 1 - poseOpts.jumpY * 0.36);
    contactShadow.scale.setScalar(jumpFactor);
    contactShadowMat.opacity = 0.9 * jumpFactor;

    bodyGroup.position.set(0, 0, 0);
    bodyGroup.rotation.set(0, 0, 0);
    torso.scale.y = 1;
    headGroup.position.y = 1.135;
    headGroup.rotation.x = 0;
    leftArmPivot.position.set(-0.275, 0.76, 0);
    rightArmPivot.position.set(0.275, 0.76, 0);
    leftArmPivot.rotation.z = 0;
    rightArmPivot.rotation.z = 0;
    leftLegPivot.rotation.z = 0;
    rightLegPivot.rotation.z = 0;
    if (packGroupRef) {
      packGroupRef.visible =
        poseOpts.workoutPose?.kind !== "squat-bench" &&
        poseOpts.workoutPose?.kind !== "incline-db-press";
    }

    if (poseOpts.workoutPose) {
      const w = poseOpts.workoutPose;
      const p = poseOpts.reducedMotion ? 0.5 : w.phase;
      if (w.kind === "squat-bench") {
        // Barbell Bench Press: lying flat on back on the bench, knees bent over edge, arms pressing bar straight up!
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
        // Incline Dumbbell Press: reclined flush onto the angled backrest, pressing hand-mounted dumbbells straight up!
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
        // Seated Dumbbell Bicep Curls: seated cleanly ON TOP of the flat bench pad, alternating curls with hand-mounted dumbbells!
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
        // Heavy Bag Boxing: high guard stance, crisp jab/cross/hook lunge with hand-mounted boxing gloves!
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
        // Prowler Sled Push: aggressive 45-deg drive with both hands locked onto the upright orange push poles!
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
        // Treadmill Tempo Run: upright running form cleanly on top of the moving belt!
        const stride = Math.sin(p * Math.PI * 2) * (0.55 + w.intensity * 0.38);
        bodyGroup.position.set(0, 0.19 + Math.abs(Math.sin(p * Math.PI * 2)) * 0.075, 0);
        bodyGroup.rotation.x = 0.12 + w.intensity * 0.1;
        leftLegPivot.rotation.x = stride;
        rightLegPivot.rotation.x = -stride;
        leftArmPivot.rotation.x = -stride * 0.9 - 0.38;
        rightArmPivot.rotation.x = stride * 0.9 - 0.38;
      } else if (w.kind === "ergo-row") {
        // Indoor Rowing Ergometer: seated cleanly on sliding Concept2 seat, extending legs & pulling handle into ribs!
        const pull = Math.max(0, Math.min(1, p));
        bodyGroup.position.set(0, 0.18, 0);
        bodyGroup.rotation.x = 0.26 - pull * 0.54;
        leftLegPivot.rotation.x = -1.24 + pull * 0.46;
        rightLegPivot.rotation.x = -1.24 + pull * 0.46;
        leftArmPivot.rotation.x = -1.52 + pull * 0.92;
        rightArmPivot.rotation.x = -1.52 + pull * 0.92;
      } else if (w.kind === "cable-fly") {
        // Cable Crossover Chest Fly: athletic staggered stance sweeping arms from WIDE outward to INWARD chest squeeze!
        const sq = Math.max(0, Math.min(1, p));
        bodyGroup.position.set(0, 0.01, 0);
        bodyGroup.rotation.x = 0.14 + sq * 0.08;
        leftLegPivot.rotation.x = -0.22;
        rightLegPivot.rotation.x = 0.24;
        leftArmPivot.rotation.x = -0.46 - sq * 0.92;
        rightArmPivot.rotation.x = -0.46 - sq * 0.92;
        leftArmPivot.rotation.z = 1.08 - sq * 1.24;
        rightArmPivot.rotation.z = -1.08 + sq * 1.24;
      } else if (w.kind === "jabili-fryer") {
        // Chickenjoy Fryer Drop: right arm lifts & shakes fry basket out of oil, left hand holds tongs!
        const lift = Math.max(0, Math.min(1, p));
        bodyGroup.position.set(0, lift * 0.055, 0);
        bodyGroup.rotation.x = 0.09 - lift * 0.08;
        leftLegPivot.rotation.x = -0.08;
        rightLegPivot.rotation.x = 0.08;
        rightArmPivot.rotation.x = -1.25 - lift * 0.68;
        rightArmPivot.rotation.z = -0.1 + lift * 0.08;
        leftArmPivot.rotation.x = -0.95 - lift * 0.35;
        leftArmPivot.rotation.z = 0.16;
      } else if (w.kind === "jabili-burger") {
        // Yumburger Grill Flip: alternating brisk left/right spatula flicks over the sizzling flat-top!
        const flip = Math.max(0, Math.min(1, p));
        const flipL = w.side === -1 ? flip : 0;
        const flipR = w.side === 1 ? flip : 0;
        bodyGroup.position.set(0, Math.sin(flip * Math.PI) * 0.04, 0);
        bodyGroup.rotation.x = 0.08;
        bodyGroup.rotation.y = (flipL - flipR) * 0.24;
        leftLegPivot.rotation.x = -0.1;
        rightLegPivot.rotation.x = 0.1;
        leftArmPivot.rotation.x = -0.92 - flipL * 0.96;
        rightArmPivot.rotation.x = -0.92 - flipR * 0.96;
        leftArmPivot.rotation.z = 0.16;
        rightArmPivot.rotation.z = -0.16;
      } else if (w.kind === "jabili-gravy") {
        // Unli Gravy Pour: right arm pumps brass gravy plunger down while left hand steadies the saucer!
        const fill = Math.max(0, Math.min(1, p));
        bodyGroup.position.set(0, 0, 0);
        bodyGroup.rotation.x = 0.06 + fill * 0.09;
        leftLegPivot.rotation.x = 0;
        rightLegPivot.rotation.x = 0;
        rightArmPivot.rotation.x = -1.48 + fill * 0.38;
        rightArmPivot.rotation.z = -0.06;
        leftArmPivot.rotation.x = -1.12;
        leftArmPivot.rotation.z = -0.18;
      } else if (w.kind === "jabili-kiosk" || w.kind === "sev-cliqq") {
        // Touchscreen Self-Order / CLiQQ Rush: brisk tapping left/center/right across screen!
        const tap = Math.max(0, Math.min(1, p));
        const tapL = w.side === -1 || w.side === 0 ? tap : 0;
        const tapR = w.side === 1 || w.side === 0 ? tap : 0;
        bodyGroup.position.set(0, tap * 0.045, 0);
        bodyGroup.rotation.y = (tapL - tapR) * 0.18;
        leftLegPivot.rotation.x = 0;
        rightLegPivot.rotation.x = 0;
        leftArmPivot.rotation.x = -0.78 - tapL * 0.96;
        rightArmPivot.rotation.x = -0.78 - tapR * 0.96;
        leftArmPivot.rotation.z = 0.22 - tapL * 0.16;
        rightArmPivot.rotation.z = -0.22 + tapR * 0.16;
      } else if (w.kind === "jabili-tray" || w.kind === "sev-restock") {
        // Tray Balance Delivery / Midnight Chiller Crate Balance: both arms forward cradling load!
        const sway = Math.max(-1, Math.min(1, p));
        const step = poseOpts.reducedMotion ? 0 : Math.sin(poseOpts.nowSec * 5.2) * 0.22;
        bodyGroup.position.set(0, Math.abs(step) * 0.08, 0);
        bodyGroup.rotation.z = -sway * 0.28;
        leftLegPivot.rotation.x = step;
        rightLegPivot.rotation.x = -step;
        leftArmPivot.rotation.x = -Math.PI * 0.5;
        rightArmPivot.rotation.x = -Math.PI * 0.5;
        leftArmPivot.rotation.z = 0;
        rightArmPivot.rotation.z = 0;
      } else if (w.kind === "sev-slurpee") {
        // Slurpee Mountain Swirl: right hand pulls freeze lever down while left hand steadies cup!
        const fill = Math.max(0, Math.min(1, p));
        bodyGroup.position.set(0, 0, 0);
        bodyGroup.rotation.x = 0.06 + fill * 0.08;
        leftLegPivot.rotation.x = 0;
        rightLegPivot.rotation.x = 0;
        rightArmPivot.rotation.x = -1.55 + fill * 0.45;
        rightArmPivot.rotation.z = -0.06;
        leftArmPivot.rotation.x = -1.18;
        leftArmPivot.rotation.z = -0.14;
      } else if (w.kind === "sev-siopao") {
        // Siopao Steamer Grab: left hand reaches with tongs to lift hot stamped bun from steamer!
        const lift = Math.max(0, Math.min(1, p));
        bodyGroup.position.set(0, lift * 0.05, 0);
        bodyGroup.rotation.x = 0.08 - lift * 0.06;
        leftLegPivot.rotation.x = -0.08;
        rightLegPivot.rotation.x = 0.08;
        leftArmPivot.rotation.x = -1.16 - lift * 0.68;
        leftArmPivot.rotation.z = 0.12;
        rightArmPivot.rotation.x = -0.85 - lift * 0.25;
        rightArmPivot.rotation.z = -0.14;
      } else if (w.kind === "sev-citycafe") {
        // City Café Foam Froth: rhythmic steam frothing with steady pitcher hand!
        const steam = Math.max(0, Math.min(1, w.intensity));
        const pulse = poseOpts.reducedMotion ? 0 : Math.sin(p * Math.PI * 2) * 0.16 * steam;
        bodyGroup.position.set(0, Math.abs(pulse) * 0.18, 0);
        bodyGroup.rotation.x = 0.07;
        leftLegPivot.rotation.x = 0;
        rightLegPivot.rotation.x = 0;
        leftArmPivot.rotation.x = -1.16 - steam * 0.24;
        leftArmPivot.rotation.z = -0.12;
        rightArmPivot.rotation.x = -1.28 + pulse;
        rightArmPivot.rotation.z = 0.1;
      } else if (w.kind === "sev-checkout") {
        // Barcode Scanner Rush: brisk wrist-sweep scanning items across laser window!
        const sweep = Math.max(0, Math.min(1, p));
        bodyGroup.position.set(0, sweep * 0.035, 0);
        bodyGroup.rotation.x = 0.06;
        bodyGroup.rotation.y = -w.side * sweep * 0.22;
        leftLegPivot.rotation.x = 0;
        rightLegPivot.rotation.x = 0;
        rightArmPivot.rotation.x = -1.12 - sweep * 0.36;
        rightArmPivot.rotation.z = w.side * 0.36;
        leftArmPivot.rotation.x = -0.88 - sweep * 0.28;
        leftArmPivot.rotation.z = 0.16;
      } else if (w.kind === "jabili-mascot") {
        // Jabili Bee Dance-Off: joyful synchronized waves & happy jump alongside the 3D mascot!
        const d = Math.max(0, Math.min(1, p));
        const hop = w.side === 0 ? Math.sin(d * Math.PI) * 0.34 : Math.sin(d * Math.PI) * 0.1;
        bodyGroup.position.set(0, hop, 0);
        bodyGroup.rotation.z = -w.side * d * 0.22;
        bodyGroup.rotation.y = w.side * d * 0.35;
        leftLegPivot.rotation.x = w.side === 0 ? -d * 0.35 : 0;
        rightLegPivot.rotation.x = w.side === 0 ? d * 0.35 : 0;
        const upL = w.side === -1 || w.side === 0 ? d : 0.25;
        const upR = w.side === 1 || w.side === 0 ? d : 0.25;
        leftArmPivot.rotation.x = -Math.PI * (0.25 + upL * 0.68);
        rightArmPivot.rotation.x = -Math.PI * (0.25 + upR * 0.68);
        leftArmPivot.rotation.z = 0.25 + upL * 0.28;
        rightArmPivot.rotation.z = -0.25 - upR * 0.28;
      } else {
        // Mat Mobility & Balance: serene single-leg tree balance pose!
        const sway = Math.max(-1, Math.min(1, p));
        bodyGroup.position.set(0, 0.02 + Math.sin(poseOpts.nowSec * 2.2) * 0.018, 0);
        bodyGroup.rotation.z = -sway * 0.22;
        leftLegPivot.rotation.x = 0;
        rightLegPivot.rotation.x = -0.5;
        rightLegPivot.rotation.z = -0.22;
        leftArmPivot.rotation.x = -Math.PI * 0.86;
        rightArmPivot.rotation.x = -Math.PI * 0.86;
        leftArmPivot.rotation.z = 0.28 + sway * 0.12;
        rightArmPivot.rotation.z = -0.28 + sway * 0.12;
      }
      return;
    }

    if (poseOpts.showcaseAnim) {
      const t = poseOpts.showcaseTime ?? 0;
      leftLegPivot.rotation.x = 0;
      rightLegPivot.rotation.x = 0;
      if (poseOpts.showcaseAnim === "lift") {
        const rep = poseOpts.reducedMotion
          ? 0.5
          : (Math.sin(t * 7.2 - Math.PI / 2) + 1) * 0.5;
        const armAngle = -Math.PI * (0.58 + rep * 0.36);
        leftArmPivot.rotation.x = armAngle;
        rightArmPivot.rotation.x = armAngle;
        bodyGroup.position.y = rep * 0.09 + poseOpts.jumpY;
        showcaseMount.position.set(0, 1.24 + rep * 0.38, 0.24);
      } else if (poseOpts.showcaseAnim === "sip") {
        const sipWave = poseOpts.reducedMotion ? 0 : Math.sin(t * 5.8);
        rightArmPivot.rotation.x = -Math.PI * 0.62 - Math.max(0, sipWave) * 0.22;
        rightArmPivot.rotation.z = 0.22;
        leftArmPivot.rotation.x = -0.25;
        leftArmPivot.rotation.z = 0.24;
        headGroup.rotation.x = -Math.max(0, sipWave) * 0.14;
        bodyGroup.position.y = Math.abs(Math.sin(t * 4.5)) * 0.05 + poseOpts.jumpY;
        showcaseMount.position.set(0.24, 0.94 + Math.max(0, sipWave) * 0.12, 0.36);
      } else {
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

    if (poseOpts.isSittingDesk || poseOpts.isSittingSpot) {
      bodyGroup.position.y = -0.1 + poseOpts.jumpY;
      leftLegPivot.rotation.x = -Math.PI * 0.45;
      rightLegPivot.rotation.x = -Math.PI * 0.45;
      if (poseOpts.isSittingDesk) {
        const tap = poseOpts.reducedMotion ? 0 : Math.sin(poseOpts.nowSec * 14) * 0.16;
        leftArmPivot.rotation.x = -0.95 + tap;
        rightArmPivot.rotation.x = -0.95 - tap;
      } else {
        leftArmPivot.rotation.x = -0.35;
        rightArmPivot.rotation.x = -0.35;
      }
      return;
    }

    if (poseOpts.isMoving && !poseOpts.reducedMotion) {
      const amp = poseOpts.isSprinting ? 0.8 : 0.62;
      const swing = Math.sin(poseOpts.walkPhase) * amp;
      bodyGroup.position.y = Math.abs(Math.sin(poseOpts.walkPhase)) * 0.065 + poseOpts.jumpY;
      leftLegPivot.rotation.x = swing;
      rightLegPivot.rotation.x = -swing;
      leftArmPivot.rotation.x = -swing * 0.85;
      rightArmPivot.rotation.x = swing * 0.85;
    } else {
      bodyGroup.position.y = poseOpts.jumpY;
      if (!poseOpts.reducedMotion) {
        const breath = Math.sin(poseOpts.nowSec * 2.4);
        torso.scale.y = 1 + breath * 0.018;
        headGroup.position.y = 1.135 + breath * 0.014;
      }
      leftLegPivot.rotation.x = 0;
      rightLegPivot.rotation.x = 0;
      leftArmPivot.rotation.x = 0;
      rightArmPivot.rotation.x = 0;
    }

    if (!poseOpts.reducedMotion && poseOpts.activeEmote) {
      if (poseOpts.activeEmote === "wave") {
        rightArmPivot.rotation.x = -Math.PI * 0.82;
        rightArmPivot.rotation.z = -0.35 + Math.sin(poseOpts.nowSec * 14) * 0.35;
      } else if (poseOpts.activeEmote === "cheer") {
        leftArmPivot.rotation.x = -Math.PI * 0.85;
        rightArmPivot.rotation.x = -Math.PI * 0.85;
        bodyGroup.position.y += Math.abs(Math.sin(poseOpts.nowSec * 9)) * 0.18;
      } else if (poseOpts.activeEmote === "help") {
        leftArmPivot.rotation.x = -Math.PI * 0.85;
        rightArmPivot.rotation.x = -Math.PI * 0.85;
        leftArmPivot.rotation.z = 0.25 + Math.sin(poseOpts.nowSec * 16) * 0.25;
        rightArmPivot.rotation.z = -0.25 - Math.sin(poseOpts.nowSec * 16) * 0.25;
      } else if (poseOpts.activeEmote === "uwian") {
        bodyGroup.rotation.y = (poseOpts.nowSec * 5.2) % (Math.PI * 2);
        leftArmPivot.rotation.x = -Math.PI * 0.72;
        rightArmPivot.rotation.x = -Math.PI * 0.72;
        bodyGroup.position.y += Math.abs(Math.sin(poseOpts.nowSec * 10)) * 0.14;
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
