import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import {
  buildAvatarBodyFeatures,
  buildAvatarHeadFeatures,
  buildWheelchairRig,
} from "@/lib/world/avatar/avatar-custom-meshes";
import { buildPickleballGlamOverlay } from "@/lib/world/avatar/avatar-pickleball-glam";
import { resolveAvatarStyle } from "@/lib/world/avatar/avatar-style-catalog";
import type {
  AvatarRigParts,
  AvatarSharedKit,
  CreateAvatarRigOptions,
} from "@/lib/world/avatar/avatar-types";
import type { WorldAvatarStyle } from "@/lib/world/types";

export function buildAvatarRigParts(
  three: typeof THREE,
  kit: AvatarSharedKit,
  style: WorldAvatarStyle,
  opts?: CreateAvatarRigOptions,
): AvatarRigParts {
  const resolvedStyle = resolveAvatarStyle(style);
  const root = new three.Group();
  const bodyGroup = new three.Group();
  root.add(bodyGroup);
  const wheelchairMount = new three.Group();
  root.add(wheelchairMount);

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

  const liveClothMap = opts?.staticStyle ? null : kit.clothTex;
  const shirtMat = new three.MeshLambertMaterial({ color: resolvedStyle.shirtColor, map: liveClothMap });
  const skinMat = new three.MeshLambertMaterial({ color: resolvedStyle.skinColor });
  const pantsMat = new three.MeshLambertMaterial({ color: resolvedStyle.pantsColor, map: liveClothMap });
  const shoeMat = new three.MeshLambertMaterial({ color: resolvedStyle.shoeColor });
  const ownedMats: THREE.Material[] = [shirtMat, skinMat, pantsMat, shoeMat, contactShadowMat];
  const ownedGeos: THREE.BufferGeometry[] = [];

  // Chunky Rounded ACNH Legs + Rolled Pants Cuffs + Detailed Sneakers (only leg casts shadow!)
  function makeLeg(xOffset: number): THREE.Group {
    const pivot = new three.Group();
    pivot.position.set(xOffset, 0.34, 0);
    const leg = new three.Mesh(kit.legGeo, pantsMat);
    leg.position.y = -0.14;
    leg.castShadow = true;
    const cuff = new three.Mesh(kit.cuffGeo, kit.pantsCuffMat);
    cuff.position.y = -0.21;
    const shoe = new three.Mesh(kit.shoeGeo, shoeMat);
    shoe.scale.set(1, 0.79, 1.29);
    shoe.position.set(0, -0.265, 0.035);
    const toeCap = new three.Mesh(kit.toeCapGeo, kit.soleMat);
    toeCap.scale.set(1.12, 0.56, 0.84);
    toeCap.position.set(0, -0.28, 0.119);
    const tongue = new three.Mesh(kit.laceGeo, kit.pantsCuffMat);
    tongue.scale.set(0.92, 1.55, 0.88);
    tongue.position.set(0, -0.184, 0.056);
    tongue.rotation.x = -0.42;
    const lace = new three.Mesh(kit.laceGeo, kit.soleMat);
    lace.position.set(0, -0.194, 0.082);
    const midsole = new three.Mesh(kit.soleGeo, kit.pantsCuffMat);
    midsole.scale.set(1.03, 0.42, 1.44);
    midsole.position.set(0, -0.307, 0.038);
    const sole = new three.Mesh(kit.soleGeo, kit.soleMat);
    sole.scale.z = 1.42;
    sole.position.set(0, -0.324, 0.038);
    pivot.add(leg, cuff, shoe, toeCap, tongue, lace, midsole, sole);
    return pivot;
  }

  const leftLegPivot = makeLeg(-0.112);
  const rightLegPivot = makeLeg(0.112);
  bodyGroup.add(leftLegPivot, rightLegPivot);

  // Plump Pear-Shaped (or organically curved Kuba/Yuko) Torso + Neck + Hem + Collar
  const initialTorsoGeo =
    resolvedStyle.posture === "hunchback"
      ? kit.kubaTorsoGeo
      : resolvedStyle.posture === "slouch"
        ? kit.slouchTorsoGeo
        : kit.torsoGeo;
  const torso = new three.Mesh(initialTorsoGeo, shirtMat);
  torso.position.y = 0.58;
  torso.castShadow = true;
  const neck = new three.Mesh(kit.neckGeo, skinMat);
  neck.position.y = 0.85;
  const hem = new three.Mesh(kit.hemGeo, shirtMat);
  hem.rotation.x = Math.PI / 2;
  hem.position.y = 0.365;
  const collar = new three.Mesh(kit.collarGeo, kit.collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.815;
  bodyGroup.add(torso, neck, hem, collar);

  let lanyardCardGroup: THREE.Group | null = null;
  let pocketMesh: THREE.Mesh | null = null;
  let lanyardStrapMesh: THREE.Mesh | null = null;
  if (opts?.apronColor) {
    const apronMat = new three.MeshLambertMaterial({ color: opts.apronColor });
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
    pocket.position.set(0, 0.45, 0.276);
    pocket.rotation.x = -0.21;
    bodyGroup.add(pocket);
    pocketMesh = pocket;

    const strap = new three.Mesh(kit.lanyardStrapGeo, kit.lanyardStrapMat);
    strap.position.set(0, 0.78, 0.12);
    strap.rotation.set(Math.PI * 0.72, 0, 0);
    bodyGroup.add(strap);
    lanyardStrapMesh = strap;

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
    const packBody = new three.Mesh(kit.packGeo, kit.packMat);
    packBody.castShadow = true;
    const packTop = new three.Mesh(kit.packTopGeo, kit.packTrimMat);
    packTop.position.y = 0.185;
    const pocket = new three.Mesh(kit.packPocketGeo, kit.packTrimMat);
    pocket.position.set(0, -0.08, -0.09);
    const zip = new three.Mesh(kit.packZipGeo, kit.zipMat);
    zip.position.set(0, -0.029, -0.131);
    // Zipper pull tab + side mesh water-bottle pocket & tumbler (merges into pack VC draws!)
    const zipPull = new three.Mesh(kit.packZipGeo, kit.zipMat);
    zipPull.scale.set(0.14, 1.55, 0.72);
    zipPull.position.set(0.068, -0.052, -0.136);
    const bottlePocket = new three.Mesh(kit.armCuffGeo, kit.packTrimMat);
    bottlePocket.scale.set(0.68, 1.95, 0.68);
    bottlePocket.position.set(0.186, -0.085, 0.005);
    const waterBottle = new three.Mesh(kit.coffeeCupGeo, kit.lanyardAccentMat);
    waterBottle.scale.set(0.64, 0.92, 0.64);
    waterBottle.position.set(0.186, -0.025, 0.005);
    const bottleCap = new three.Mesh(kit.soleGeo, kit.collarMat);
    bottleCap.scale.set(0.38, 0.7, 0.38);
    bottleCap.position.set(0.186, 0.062, 0.005);
    const pin = new three.Mesh(kit.packPinGeo, kit.pinMat);
    pin.position.set(0.084, 0.086, -0.089);
    packGroup.add(packBody, packTop, pocket, zip, zipPull, bottlePocket, waterBottle, bottleCap, pin);
    for (const sx of [-0.13, 0.13]) {
      const s = new three.Mesh(kit.packStrapGeo, kit.packTrimMat);
      s.rotation.y = Math.PI / 2;
      s.position.set(sx, 0.11, 0.18);
      packGroup.add(s);
    }
    bodyGroup.add(packGroup);
    packGroupRef = packGroup;
  }

  // Stubby ACNH Arms with Tapered Wrist Cuffs, Rounded Hands & Exact Hand Prop Mounts
  function makeArm(dir: -1 | 1): {
    pivot: THREE.Group;
    handMount: THREE.Group;
    sleeve: THREE.Mesh;
    cuff: THREE.Mesh;
  } {
    const pivot = new three.Group();
    pivot.position.set(dir * 0.275, 0.76, 0);
    const isSando = resolvedStyle.outfitStyle === "sando";
    const arm = new three.Mesh(kit.armGeo, isSando ? skinMat : shirtMat);
    arm.position.set(dir * 0.016, -0.12, 0);
    arm.rotation.z = dir * 0.2;
    arm.castShadow = true;
    const cuff = new three.Mesh(kit.armCuffGeo, kit.collarMat);
    cuff.position.set(dir * 0.032, -0.2, 0);
    cuff.rotation.z = dir * 0.2;
    cuff.visible = !isSando;
    const hand = new three.Mesh(kit.handGeo, skinMat);
    hand.position.set(dir * 0.044, -0.25, 0);
    const handMount = new three.Group();
    handMount.position.set(dir * 0.044, -0.25, 0);
    pivot.add(arm, cuff, hand, handMount);
    return { pivot, handMount, sleeve: arm, cuff };
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  const leftArmPivot = leftArm.pivot;
  const rightArmPivot = rightArm.pivot;
  const leftHandMount = leftArm.handMount;
  const rightHandMount = rightArm.handMount;
  const leftSleeveMesh = opts?.staticStyle ? null : leftArm.sleeve;
  const rightSleeveMesh = opts?.staticStyle ? null : rightArm.sleeve;
  const leftArmCuffMesh = opts?.staticStyle ? null : leftArm.cuff;
  const rightArmCuffMesh = opts?.staticStyle ? null : rightArm.cuff;
  bodyGroup.add(leftArmPivot, rightArmPivot);

  // Built-in Zero-Idle-Cost Emote Coffee Cup (only visible during "coffee" emote!)
  const emoteCoffeeCup = new three.Group();
  emoteCoffeeCup.position.set(0, -0.02, 0.09);
  emoteCoffeeCup.rotation.x = Math.PI * 0.45;
  emoteCoffeeCup.add(new three.Mesh(kit.coffeeCupGeo, kit.coffeeLiquidMat));
  const cupLid = new three.Mesh(kit.coffeeLidGeo, kit.collarMat);
  cupLid.position.y = 0.082;
  emoteCoffeeCup.add(cupLid);
  const cupStraw = new three.Mesh(kit.coffeeStrawGeo, kit.coffeeStrawMat);
  cupStraw.position.set(0.015, 0.14, 0);
  cupStraw.rotation.z = -0.15;
  emoteCoffeeCup.add(cupStraw);
  emoteCoffeeCup.visible = false;
  rightHandMount.add(emoteCoffeeCup);

  // Expressive ACNH Villager Head with Sculpted Chin Geometry, Articulated Brows & Dynamic Mouth
  const headGroup = new three.Group();
  headGroup.position.y = 1.135;
  const head = new three.Mesh(kit.headGeos[resolvedStyle.chinStyle], skinMat);
  head.scale.set(1.04, 0.98, 0.98);
  head.castShadow = !opts?.staticStyle;
  headGroup.add(head);

  for (const ex of [-0.315, 0.315]) {
    const ear = new three.Mesh(kit.earGeo, skinMat);
    ear.scale.set(0.58, 1.0, 0.85);
    ear.position.set(ex, -0.02, 0.02);
    headGroup.add(ear);
  }

  const eyesGroup = new three.Group();
  eyesGroup.position.set(0, 0.01, 0);
  for (const ex of [-0.112, 0.112]) {
    const eye = new three.Mesh(kit.eyeGeo, kit.eyeMat);
    eye.scale.set(0.86, 1.32, 0.6);
    eye.position.set(ex, 0, 0.305);
    eyesGroup.add(eye);
  }
  headGroup.add(eyesGroup);

  const eyeCatchlights = new three.Group();
  for (const [cx, cy, cz, geo] of [
    [-0.096, 0.038, 0.332, kit.catchlightGeo],
    [-0.125, -0.014, 0.33, kit.subCatchGeo],
    [0.128, 0.038, 0.332, kit.catchlightGeo],
    [0.098, -0.014, 0.33, kit.subCatchGeo],
  ] as const) {
    const dot = new three.Mesh(geo, kit.catchlightMat);
    dot.position.set(cx, cy, cz);
    eyeCatchlights.add(dot);
  }
  headGroup.add(eyeCatchlights);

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
    cheek.scale.set(1.17, 0.58, 0.125);
    cheek.rotation.set(0.18, Math.sign(cx) * 0.58, 0, "YXZ");
    cheek.position.set(cx, -0.056, 0.262);
    headGroup.add(cheek);
  }

  const nose = new three.Mesh(kit.noseGeo, skinMat);
  nose.position.set(0, -0.022, 0.322);
  nose.scale.set(0.91, 0.74, 0.77);
  headGroup.add(nose);

  // Orbiting Zen Focus Halo (hidden unless activeEmote === "focus")
  const focusHalo = new three.Mesh(kit.focusHaloGeo, kit.focusHaloMat);
  focusHalo.rotation.x = Math.PI / 2;
  focusHalo.position.y = 0.56;
  focusHalo.visible = false;
  headGroup.add(focusHalo);

  // Kuroko "The Zone" Eye-Lightning Streaks + Floor Aura (0 idle cost when hidden!)
  const zoneFxMat = new three.MeshBasicMaterial({
    color: "#38BDF8",
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const zoneAuraMat = new three.MeshBasicMaterial({
    color: "#38BDF8",
    transparent: true,
    opacity: 0.24,
    side: three.DoubleSide,
    depthWrite: false,
  });
  ownedMats.push(zoneFxMat, zoneAuraMat);

  const zoneEyeGroup = new three.Group();
  const zoneAuraGroup = new three.Group();
  if (!opts?.staticStyle) {
    for (const dir of [-1, 1] as const) {
      const mainBolt = new three.Mesh(kit.zoneStreakGeo, zoneFxMat);
      mainBolt.position.set(dir * 0.24, 0.06, 0.16);
      mainBolt.rotation.set(-0.92, 0, -dir * 0.72);
      zoneEyeGroup.add(mainBolt);

      const subBolt = new three.Mesh(kit.zoneStreakGeo, zoneFxMat);
      subBolt.scale.set(0.68, 0.66, 0.68);
      subBolt.position.set(dir * 0.34, 0.14, 0.02);
      subBolt.rotation.set(-1.12, 0, -dir * 0.95);
      zoneEyeGroup.add(subBolt);
    }
    const auraRing = new three.Mesh(kit.zoneAuraRingGeo, zoneFxMat);
    auraRing.rotation.x = Math.PI / 2;
    auraRing.position.y = 0.04;
    zoneAuraGroup.add(auraRing);
    const auraWall = new three.Mesh(kit.zoneAuraWallGeo, zoneAuraMat);
    auraWall.position.y = 0.38;
    zoneAuraGroup.add(auraWall);
  }
  zoneEyeGroup.visible = false;
  headGroup.add(zoneEyeGroup);
  zoneAuraGroup.visible = false;
  root.add(zoneAuraGroup);

  const bodyFeatureGroup = new three.Group();
  bodyFeatureGroup.add(
    buildAvatarBodyFeatures(three, resolvedStyle, shirtMat, pantsMat),
  );
  bodyGroup.add(bodyFeatureGroup);

  const wheelchair =
    resolvedStyle.mobility === "wheelchair"
      ? buildWheelchairRig(three, resolvedStyle.wheelchairColor)
      : null;
  if (wheelchair) {
    wheelchairMount.add(wheelchair.group);
  }

  const accessoryGroup = new three.Group();
  accessoryGroup.add(buildAvatarHeadFeatures(three, resolvedStyle, skinMat));
  headGroup.add(accessoryGroup);

  let pickleballGlamSkirt: THREE.Group | null = null;
  let pickleballGlamBow: THREE.Group | null = null;
  if (!opts?.staticStyle) {
    const glam = buildPickleballGlamOverlay(three, ownedGeos, ownedMats);
    pickleballGlamSkirt = glam.skirtGroup;
    pickleballGlamBow = glam.bowGroup;
    bodyGroup.add(pickleballGlamSkirt);
    headGroup.add(pickleballGlamBow);
  }
  bodyGroup.add(headGroup);

  // Batch static sub-parts inside each articulated avatar limb (keeps shared kit intact & tracks owned disposables!)
  // For staticStyle NPCs/desk teammates, only torso + head cast shadows (cuts shadow draws by 67% & collapses every limb to 1 draw!).
  if (opts?.staticStyle) {
    for (const grp of [leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot, ...(packGroupRef ? [packGroupRef] : [])]) {
      grp.traverse((o) => {
        if (o instanceof three.Mesh) o.castShadow = false;
      });
    }
  }
  const rigOpt = {
    liveMaterials: opts?.staticStyle
      ? new Set<THREE.Material>()
      : new Set<THREE.Material>([shirtMat, skinMat, pantsMat, shoeMat]),
    keepRootDynamic: true,
    disposeReplaced: false,
    outCreatedGeos: ownedGeos,
    outCreatedMats: ownedMats,
  };
  optimizeStaticSubtree(three, eyesGroup, rigOpt);
  optimizeStaticSubtree(three, eyeCatchlights, rigOpt);
  optimizeStaticSubtree(three, leftLegPivot, rigOpt);
  optimizeStaticSubtree(three, rightLegPivot, rigOpt);
  if (opts?.staticStyle) {
    optimizeStaticSubtree(three, leftArmPivot, {
      ...rigOpt,
      liveRoots: new Set<THREE.Object3D>([leftHandMount]),
    });
    optimizeStaticSubtree(three, rightArmPivot, {
      ...rigOpt,
      liveRoots: new Set<THREE.Object3D>([rightHandMount, emoteCoffeeCup]),
    });
  }
  if (packGroupRef && !opts?.staticStyle) optimizeStaticSubtree(three, packGroupRef, rigOpt);
  if (lanyardCardGroup && !opts?.staticStyle) optimizeStaticSubtree(three, lanyardCardGroup, rigOpt);
  const headLiveRoots = new Set<THREE.Object3D>([
    eyesGroup, eyeCatchlights, leftBrow, rightBrow, smile, openMouth, focusMouth, focusHalo, zoneEyeGroup,
  ]);
  if (!opts?.staticStyle) {
    headLiveRoots.add(head);
    headLiveRoots.add(accessoryGroup);
    if (pickleballGlamBow) headLiveRoots.add(pickleballGlamBow);
  }
  optimizeStaticSubtree(three, headGroup, { ...rigOpt, liveRoots: headLiveRoots });
  let staticTorsoBatched = false;
  if (opts?.staticStyle) {
    const bw = resolvedStyle.bodyBuild === "slim" ? 0.78 : resolvedStyle.bodyBuild === "athletic" ? 1.1 : resolvedStyle.bodyBuild === "buff" ? 1.24 : resolvedStyle.bodyBuild === "chubby" ? 1.36 : 1;
    const bd = resolvedStyle.bodyBuild === "slim" ? 0.82 : resolvedStyle.bodyBuild === "buff" ? 1.14 : resolvedStyle.bodyBuild === "chubby" ? 1.32 : 1;
    const isKuba = resolvedStyle.posture === "hunchback";
    const isSlouch = resolvedStyle.posture === "slouch";
    torso.scale.set(bw, 1, bd);
    bodyFeatureGroup.scale.set(bw, 1, bd);
    hem.scale.set(bw, bd, 1);
    collar.scale.set(0.55 + bw * 0.45, 0.55 + bd * 0.45, 1);
    collar.position.set(0, isKuba ? 0.796 : isSlouch ? 0.808 : 0.815, isKuba ? 0.086 * bd : isSlouch ? 0.036 * bd : 0);
    collar.rotation.x = Math.PI / 2 + (isKuba ? 0.2 : isSlouch ? 0.08 : 0);
    neck.position.set(0, isKuba ? 0.838 : isSlouch ? 0.846 : 0.85, (isKuba ? 0.105 : isSlouch ? 0.044 : 0) * bd);
    neck.rotation.x = isKuba ? 0.3 : isSlouch ? 0.12 : 0;
    if (pocketMesh) {
      pocketMesh.visible = resolvedStyle.outfitStyle === "sweater" || resolvedStyle.outfitStyle === "hoodie";
      pocketMesh.position.z = 0.276 * bd;
    }
    if (lanyardCardGroup) {
      lanyardCardGroup.position.z = 0.274 * bd + (isKuba ? 0.015 : 0);
    }
    if (packGroupRef) {
      packGroupRef.visible = resolvedStyle.backItem === "backpack" && resolvedStyle.mobility !== "wheelchair";
      packGroupRef.position.set(0, isKuba ? 0.625 : 0.59, -0.26 * bd - (isKuba ? 0.075 : isSlouch ? 0.025 : 0));
      packGroupRef.rotation.set(isKuba ? 0.22 : isSlouch ? 0.09 : 0, 0, 0);
    }
    const bodyLive = new Set<THREE.Object3D>([
      showcaseMount, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot, headGroup,
    ]);
    optimizeStaticSubtree(three, bodyGroup, { ...rigOpt, liveRoots: bodyLive });
    packGroupRef = null;
    lanyardCardGroup = null;
    staticTorsoBatched = true;
  }

  return {
    root, bodyGroup, showcaseMount, leftHandMount, rightHandMount,
    contactShadow, contactShadowMat, kit, torso, neck, hem, collar,
    pocketMesh, lanyardStrapMesh, leftLegPivot, rightLegPivot,
    leftArmPivot, rightArmPivot, leftSleeveMesh, rightSleeveMesh,
    leftArmCuffMesh, rightArmCuffMesh, headGroup, head,
    accessoryGroup, bodyFeatureGroup, wheelchairMount, wheelchair,
    resolvedStyle, eyesGroup, eyeCatchlights, leftBrow, rightBrow,
    smile, openMouth, focusMouth, emoteCoffeeCup, focusHalo,
    zoneEyeGroup, zoneAuraGroup, zoneFxMat, zoneAuraMat,
    packGroupRef, lanyardCardGroup, pickleballGlamSkirt, pickleballGlamBow, staticTorsoBatched,
    shirtMat, skinMat, pantsMat, shoeMat, ownedMats, ownedGeos,
  };
}
