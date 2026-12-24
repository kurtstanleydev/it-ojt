import {
  GYM_OUTDOOR_TURF_POS,
  GYM_PARKED_SEDANS,
  GYM_PARKING_BAYS,
  GYM_PLANTERS,
  GYM_PYLON,
} from "@/lib/world/exteriors/shop-compound-anchors";
import {
  addCompoundBollards,
  addCompoundParkedSedans,
  addCompoundParkingBays,
  addCompoundPlanters,
  addCompoundPylonTotem,
} from "@/lib/world/exteriors/shop-compound-props";
import {
  addBush,
  addCommercialDoubleDoor,
  addStorefrontBay,
  type ShopBuildContext,
} from "@/lib/world/exteriors/shop-exterior-kit";
import { SHOP_CENTERS, SHOP_EXTERIOR_SCALES } from "@/lib/world/layout";
import { softBox } from "@/lib/world/model-geometry";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import {
  createCircularEmblemTexture,
  createShopSignTexture,
} from "@/lib/world/three-textures";
import { makeBatchableSignBox } from "@/lib/world/three-utils";

/**
 * Builds the modern 24/7 urban industrial athletic club ("Moby Gym").
 * All base pad & outdoor turf equipment positions align 1:1 with `buildWorldHitboxes`.
 */
export function buildMobyGymExterior(ctx: ShopBuildContext): void {
  const {
    three,
    parent,
    anisotropy,
    kit,
    proxyKit,
    highDetailGroup,
    interactables,
    gymFanBlades,
    makeGlowWindow,
    addShopGroundAo,
    addPorchGlowPool,
  } = ctx;

  const gymX = to3dX(SHOP_CENTERS.gym.x);
  const gymZ = to3dZ(SHOP_CENTERS.gym.y);
  const sc = SHOP_EXTERIOR_SCALES.gym;
  const gym = new three.Group();
  gym.position.set(gymX, 0, gymZ);
  gym.scale.set(sc.x, sc.y, sc.z);
  const gymHigh = new three.Group();
  gymHigh.position.set(gymX, 0, gymZ);
  gymHigh.scale.set(sc.x, sc.y, sc.z);
  highDetailGroup.add(gymHigh);

  const gymRoofMat = new three.MeshLambertMaterial({ color: "#1A2230" });
  const gymConcreteMat = new three.MeshLambertMaterial({ color: "#CBD5E1" });
  const gymOrangeMat = new three.MeshLambertMaterial({ color: "#F97316" });
  const gymSlateMat = new three.MeshLambertMaterial({ color: "#2D3748" });
  const plateMat = new three.MeshLambertMaterial({ color: "#0F172A" });

  addShopGroundAo(gym, 7.8, 6.5);

  // Architectural Concrete Base Pad (6.1m x 4.9m -> 244 x 196 exact hitbox)
  const gymBase = new three.Mesh(new three.BoxGeometry(6.1, 0.16, 4.9), gymConcreteMat);
  gymBase.position.y = 0.08;
  gymBase.receiveShadow = true;
  gym.add(gymBase);

  const gymMat = new three.Mesh(kit.matGeo, gymRoofMat);
  gymMat.position.set(0, 0.176, 2.34);
  gym.add(gymMat);

  // Dark Corrugated Steel Upper Body + Raw Concrete Lower Industrial Wainscot
  const gymBody = new three.Mesh(
    new three.BoxGeometry(5.44, 2.86, 4.12),
    kit.corrugatedSteelMat,
  );
  gymBody.position.y = 1.59;
  gymBody.castShadow = true;
  gymBody.receiveShadow = true;
  gym.add(gymBody);

  const gymWainscot = new three.Mesh(new three.BoxGeometry(5.54, 0.64, 4.22), gymConcreteMat);
  gymWainscot.position.y = 0.48;
  gym.add(gymWainscot);

  // Slanted Industrial Shed Roof + Glowing Clerestory Skylight Band Along Front Roofline!
  const gymRoofSlab = new three.Mesh(new three.BoxGeometry(6.24, 0.28, 5.14), kit.slateShingleMat);
  gymRoofSlab.position.set(0, 3.52, 0.12);
  gymRoofSlab.rotation.x = -0.11;
  gymRoofSlab.castShadow = true;
  gym.add(gymRoofSlab);

  const clerestoryGlass = new three.Mesh(
    new three.BoxGeometry(5.1, 0.24, 0.12),
    new three.MeshBasicMaterial({ color: "#BAE6FD" }),
  );
  clerestoryGlass.position.set(0, 3.12, 2.1);
  gym.add(clerestoryGlass);

  // Bold Industrial Steel Orange Perimeter Beam + Vertical I-Beam Corner Columns
  const gymOrangeBand = new three.Mesh(new three.BoxGeometry(6.28, 0.16, 0.18), gymOrangeMat);
  gymOrangeBand.position.set(0, 3.24, 2.66);
  gym.add(gymOrangeBand);

  for (const cx of [-2.76, 2.76]) {
    const col = new three.Mesh(new three.BoxGeometry(0.2, 2.94, 0.22), gymOrangeMat);
    col.position.set(cx, 1.64, 2.1);
    col.castShadow = true;
    gym.add(col);
  }

  // Sleek Industrial Charcoal Entry Canopy Over Double Glass Doors
  const gymEntryCanopy = new three.Mesh(new three.BoxGeometry(2.15, 0.14, 0.88), gymRoofMat);
  gymEntryCanopy.position.set(0, 2.34, 2.52);
  gymEntryCanopy.castShadow = true;
  gym.add(gymEntryCanopy);
  const gymEntryTrim = new three.Mesh(new three.BoxGeometry(2.2, 0.06, 0.08), gymOrangeMat);
  gymEntryTrim.position.set(0, 2.3, 2.96);
  gym.add(gymEntryTrim);

  // Expansive Athletic Studio Windows with Interior Rack/Treadmill Depth Texture
  const gymWinMat = makeGlowWindow("moby-gym", "#38BDF8");
  addStorefrontBay(three, gym, -1.52, 1.34, 2.08, 1.66, 1.56, gymWinMat, gymRoofMat, {
    mullions: 1,
    transomRatio: 0.26,
  });
  addStorefrontBay(three, gym, 1.52, 1.34, 2.08, 1.66, 1.56, gymWinMat, gymRoofMat, {
    mullions: 1,
    transomRatio: 0.26,
  });
  const gymSideWin = new three.Group();
  gymSideWin.position.set(2.74, 1.38, 0);
  gymSideWin.rotation.y = Math.PI / 2;
  addStorefrontBay(three, gymSideWin, 0, 0, 0, 2.2, 1.44, gymWinMat, gymRoofMat, { mullions: 2 });
  gym.add(gymSideWin);

  // Double Glass Athletic Entry Doors Framed in Fiery Orange
  addCommercialDoubleDoor(three, gym, 2.1, 1.18, 2.0, gymOrangeMat, gymWinMat, kit.chromeMat, true);

  // Sculptural 3D Chrome Olympic Barbell Monument on Twin Orange Steel Stanchions
  const barbell = new three.Group();
  barbell.position.set(0, 4.46, 1.75);
  for (const sx of [-0.68, 0.68]) {
    const stanchion = new three.Mesh(new three.BoxGeometry(0.16, 1.02, 0.16), gymOrangeMat);
    stanchion.position.set(sx, -0.5, 0);
    barbell.add(stanchion);
  }
  const barRod = new three.Mesh(new three.CylinderGeometry(0.072, 0.072, 3.3, 10), kit.chromeMat);
  barRod.rotation.z = Math.PI / 2;
  barbell.add(barRod);
  const bigPlateGeo = new three.CylinderGeometry(0.46, 0.46, 0.12, 16);
  const medPlateGeo = new three.CylinderGeometry(0.35, 0.35, 0.1, 16);
  for (const dir of [-1, 1]) {
    const collar = new three.Mesh(new three.CylinderGeometry(0.12, 0.12, 0.1, 10), kit.chromeMat);
    collar.rotation.z = Math.PI / 2;
    collar.position.x = dir * 0.92;
    barbell.add(collar);
    const p1 = new three.Mesh(bigPlateGeo, plateMat);
    p1.rotation.z = Math.PI / 2;
    p1.position.x = dir * 1.1;
    barbell.add(p1);
    const p2 = new three.Mesh(medPlateGeo, gymOrangeMat);
    p2.rotation.z = Math.PI / 2;
    p2.position.x = dir * 1.28;
    barbell.add(p2);
  }
  gym.add(barbell);

  // High-Contrast Architectural Facade Signage + Backlit Circular Barbell Crest
  const gymSignTex = createShopSignTexture(three, {
    title: "MOBY GYM",
    subtitle: "24/7 STRENGTH · TURF · CARDIO",
    bg: "#111827",
    border: "#F97316",
    textColor: "#FFFFFF",
    anisotropy,
  });
  const gymSign = makeBatchableSignBox(three, 3.68, 1.02, 0.2, gymSignTex, gymRoofMat, 0.38);
  gymSign.position.set(0, 3.58, 2.78);
  gym.add(gymSign);

  const mobyExtEmblemTex = createCircularEmblemTexture(three, "moby-gym", anisotropy);
  const mobyExtBacking = new three.Mesh(
    new three.CylinderGeometry(0.52, 0.52, 0.14, 24),
    gymRoofMat,
  );
  mobyExtBacking.rotation.x = Math.PI / 2;
  mobyExtBacking.position.set(2.46, 3.58, 2.74);
  gym.add(mobyExtBacking);
  const mobyExtDisc = new three.Mesh(
    new three.CircleGeometry(0.5, 24),
    new three.MeshStandardMaterial({
      map: mobyExtEmblemTex,
      emissive: "#FFFFFF",
      emissiveMap: mobyExtEmblemTex,
      emissiveIntensity: 0.32,
      roughness: 0.32,
    }),
  );
  mobyExtDisc.position.set(2.46, 3.58, 2.82);
  gym.add(mobyExtDisc);

  // Outdoor Functional Turf Zone: Rubber Mat + 2-Tier Dumbbell Rack (local (-1.82, 2.75))
  const rubberMat = new three.Mesh(new three.BoxGeometry(1.5, 0.04, 0.78), gymRoofMat);
  rubberMat.position.set(-1.82, 0.04, 2.75);
  gym.add(rubberMat);
  const rackStand = new three.Mesh(new three.BoxGeometry(1.18, 0.56, 0.42), gymSlateMat);
  rackStand.position.set(-1.82, 0.34, 2.75);
  rackStand.castShadow = true;
  gym.add(rackStand);
  for (const dx of [-2.14, -1.82, -1.5]) {
    const dbBar = new three.Mesh(new three.CylinderGeometry(0.025, 0.025, 0.24, 6), kit.chromeMat);
    dbBar.rotation.x = Math.PI / 2;
    dbBar.position.set(dx, 0.68, 2.75);
    gym.add(dbBar);
    for (const dz of [-0.1, 0.1]) {
      const hex = new three.Mesh(new three.CylinderGeometry(0.085, 0.085, 0.06, 6), gymOrangeMat);
      hex.rotation.x = Math.PI / 2;
      hex.position.set(dx, 0.68, 2.75 + dz);
      gym.add(hex);
    }
  }

  // Outdoor Steel Calisthenics Pull-Up Rig + Hanging Heavy Punching Bag (local (1.95, 2.74))
  for (const px of [1.45, 2.45]) {
    const post = new three.Mesh(new three.CylinderGeometry(0.055, 0.06, 1.98, 9), gymRoofMat);
    post.position.set(px, 1.0, 2.74);
    post.castShadow = true;
    gym.add(post);
  }
  const pullBar = new three.Mesh(new three.CylinderGeometry(0.04, 0.04, 1.12, 8), kit.chromeMat);
  pullBar.rotation.z = Math.PI / 2;
  pullBar.position.set(1.95, 1.92, 2.74);
  gym.add(pullBar);
  // Diagonal steel gusset braces & rooftop duct louver fins (merge into vertex-color batch: 0 extra draws!)
  for (const bx of [1.58, 2.32]) {
    const brace = new three.Mesh(new three.BoxGeometry(0.04, 0.32, 0.04), gymOrangeMat);
    brace.position.set(bx, 1.78, 2.74);
    brace.rotation.z = bx < 1.95 ? -0.78 : 0.78;
    gym.add(brace);
  }
  const roofDuct = new three.Mesh(new three.BoxGeometry(1.45, 0.32, 0.38), gymSlateMat);
  roofDuct.position.set(-0.6, 3.84, -0.7);
  gym.add(roofDuct);

  const bagChain = new three.Mesh(new three.CylinderGeometry(0.015, 0.015, 0.36, 6), kit.chromeMat);
  bagChain.position.set(1.95, 1.72, 2.74);
  gymHigh.add(bagChain);
  const punchBag = new three.Mesh(
    new three.CapsuleGeometry(0.16, 0.62, 6, 10),
    new three.MeshLambertMaterial({ color: "#DC2626" }),
  );
  punchBag.position.set(1.95, 1.18, 2.74);
  punchBag.castShadow = true;
  gymHigh.add(punchBag);

  const gymNeon = new three.Mesh(
    new three.BoxGeometry(5.68, 0.075, 0.075),
    new three.MeshBasicMaterial({ color: "#FB923C" }),
  );
  gymNeon.position.set(0, 3.04, 2.66);
  gymHigh.add(gymNeon);

  // Rooftop Industrial AC Condenser Unit with Spinning 4-Blade Fan!
  const hvacBox = new three.Mesh(new three.BoxGeometry(1.18, 0.56, 1.18), gymConcreteMat);
  hvacBox.position.set(-1.9, 3.96, -0.7);
  hvacBox.castShadow = true;
  gym.add(hvacBox);
  const fanRing = new three.Mesh(new three.TorusGeometry(0.42, 0.04, 7, 16), gymRoofMat);
  fanRing.rotation.x = Math.PI / 2;
  fanRing.position.set(-1.9, 4.26, -0.7);
  gym.add(fanRing);
  const fanHub = new three.Group();
  fanHub.position.set(-1.9, 4.27, -0.7);
  const bladeGeo = new three.BoxGeometry(0.76, 0.03, 0.14);
  const blade1 = new three.Mesh(bladeGeo, gymRoofMat);
  const blade2 = new three.Mesh(bladeGeo, gymRoofMat);
  blade2.rotation.y = Math.PI / 2;
  fanHub.add(blade1, blade2);
  gym.add(fanHub);
  gymFanBlades.push(fanHub);

  const skyBerry = new three.MeshLambertMaterial({ color: "#38BDF8" });
  addBush(three, gym, kit, -3.05, 1.9, skyBerry);
  addBush(three, gym, kit, 3.05, 1.9, gymOrangeMat);
  addPorchGlowPool(gym, 2.95, true);
  parent.add(gym);

  const gymProxy = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "gym",
    6.4 * sc.x,
    5.0 * sc.y,
    5.4 * sc.z,
    gymX,
    2.5 * sc.y,
    gymZ + 0.3 * sc.z,
  );
  parent.add(gymProxy);
  interactables.push(gymProxy);

  // Full-Tile Moby Gym Compound (West Member Parking, Pylon & East Outdoor Functional Turf Park)
  addCompoundParkingBays(three, parent, GYM_PARKING_BAYS);
  addCompoundParkedSedans(three, parent, GYM_PARKED_SEDANS);
  addCompoundPlanters(three, parent, kit, GYM_PLANTERS);
  addCompoundPylonTotem(ctx, GYM_PYLON);

  // East Outdoor Functional Turf Sled Lane + Plyo Box Stack + Heavy Tractor Tire-Flip + Hydration Station
  const turfGroup = new three.Group();
  turfGroup.position.set(to3dX(GYM_OUTDOOR_TURF_POS.wx), 0, to3dZ(GYM_OUTDOOR_TURF_POS.wy));
  const turfMat = new three.MeshLambertMaterial({ color: "#15803D" });
  const turfLane = new three.Mesh(new three.BoxGeometry(2.6, 0.04, 6.8), turfMat);
  turfLane.position.y = 0.036;
  turfLane.receiveShadow = true;
  turfGroup.add(turfLane);
  for (let i = -2; i <= 2; i += 1) {
    const yardLine = new three.Mesh(new three.BoxGeometry(2.4, 0.012, 0.07), kit.whiteMat);
    yardLine.position.set(0, 0.06, i * 1.25);
    turfGroup.add(yardLine);
  }
  // Stepped Plyo Jump Boxes (north end of turf -> matches hitbox at wy - 95)
  const plyo1 = new three.Mesh(softBox(three, 0.72, 0.56, 0.62, 0.03), gymRoofMat);
  plyo1.position.set(-0.22, 0.3, -2.38);
  plyo1.castShadow = true;
  const plyo2 = new three.Mesh(softBox(three, 0.58, 0.42, 0.54, 0.03), gymOrangeMat);
  plyo2.position.set(0.36, 0.23, -2.38);
  plyo2.castShadow = true;
  // Heavy Tractor Tire-Flip Prop (south end of turf -> matches hitbox at wx + 24, wy + 95)
  const tireFlip = new three.Mesh(new three.TorusGeometry(0.42, 0.18, 8, 16), plateMat);
  tireFlip.rotation.x = Math.PI / 2;
  tireFlip.position.set(0.6, 0.2, 2.38);
  tireFlip.castShadow = true;
  // Push Sled resting at mid-lane edge
  const sledBase = new three.Mesh(new three.BoxGeometry(0.68, 0.06, 0.84), gymSlateMat);
  sledBase.position.set(-0.72, 0.08, 0.4);
  for (const px of [-0.94, -0.5]) {
    const pole = new three.Mesh(new three.CylinderGeometry(0.03, 0.03, 0.82, 8), gymOrangeMat);
    pole.position.set(px, 0.48, 0.12);
    turfGroup.add(pole);
  }
  turfGroup.add(plyo1, plyo2, tireFlip, sledBase);
  parent.add(turfGroup);

  addCompoundBollards(
    ctx,
    [
      [-145, 795],
      [185, 795],
      [310, 620],
    ],
    "#FB923C",
  );
}
