import type * as THREE from "three";
import {
  OFFICE_BOTTOM,
  OFFICE_LEFT,
  OFFICE_RIGHT,
  OFFICE_TOP,
  STUDIO_OX,
} from "@/lib/world/layout/layout-anchors";
import {
  PLAYROOM_ARCH_NORTH_Y,
  PLAYROOM_ARCH_SOUTH_Y,
} from "@/lib/world/studio/playroom-layout";
import {
  SCALE_3D,
  to3dX,
  to3dZ,
  type RoomGeometryBounds,
  type RoomShellMaterials,
} from "@/lib/world/studio/room-types";
import { addStudioExteriorGraffiti } from "@/lib/world/studio/studio-graffiti";
import {
  createBeadboardWainscotTexture,
  createHoneyOakTexture,
  createPlasterWallTexture,
  createRoofShingleTexture,
  createSoftRectShadowTexture,
  createWoodPlankBumpTexture,
  makeCanvasTexture,
} from "@/lib/world/three-textures";

export interface RoomShellResult {
  mats: RoomShellMaterials;
  windowSpillMat: THREE.MeshBasicMaterial;
  fairyBulbMat: THREE.MeshStandardMaterial;
}

export function buildRoomShell(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedDetailGroup: THREE.Group,
  highDetailGroup: THREE.Group,
  bounds: RoomGeometryBounds,
  isDarkUi: boolean,
  anisotropy: number,
): RoomShellResult {
  const { officeW, officeD, centerX, centerZ, northZ, southZ, westX, eastX, wallH, fY, sX } =
    bounds;

  // 1. Honey-Oak Studio Deck (PBR oak planks + tactile plank-groove & grain bumpMap!)
  const floorTex = createHoneyOakTexture(three, isDarkUi, anisotropy);
  const woodBumpTex = createWoodPlankBumpTexture(three, 7, 4, anisotropy);
  const deckSideMat = new three.MeshLambertMaterial({ color: "#B88656" });
  const floorDeck = new three.Mesh(
    new three.BoxGeometry(officeW + 0.3, fY, officeD + 0.3),
    [
      deckSideMat,
      deckSideMat,
      new three.MeshStandardMaterial({
        map: floorTex,
        bumpMap: woodBumpTex,
        bumpScale: 0.016,
        roughness: 0.64,
        metalness: 0.04,
      }),
      deckSideMat,
      deckSideMat,
      deckSideMat,
    ],
  );
  floorDeck.position.set(centerX, fY * 0.5, centerZ);
  floorDeck.receiveShadow = true;
  floorDeck.userData.isFloor = true;
  parent.add(floorDeck);

  // Baked Ground AO shadow skirt under cottage deck
  const deckAo = new three.Mesh(
    new three.PlaneGeometry(officeW + 2.4, officeD + 2.4),
    new three.MeshBasicMaterial({
      map: createSoftRectShadowTexture(three),
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
  );
  deckAo.rotation.x = -Math.PI / 2;
  deckAo.position.set(centerX, 0.014, centerZ);
  parent.add(deckAo);

  // 2. Tactile Plaster Cottage Walls, Painted Beadboard Wainscoting, Baseboards & Terracotta Roof Eaves
  const plasterTex = createPlasterWallTexture(three, "#F8F2E7", anisotropy);
  const beadboardTex = createBeadboardWainscotTexture(three, "#84AC8D", anisotropy);
  const shingleTex = createRoofShingleTexture(three, "#D97757", "#B85537", anisotropy);
  const creamWallMat = new three.MeshLambertMaterial({ map: plasterTex });
  const sageTrimMat = new three.MeshLambertMaterial({ map: beadboardTex });
  const deepSageMat = new three.MeshLambertMaterial({ color: "#5E8B7E" });
  const woodTrimMat = new three.MeshLambertMaterial({ color: "#A97449" });
  const darkWoodMat = new three.MeshLambertMaterial({ color: "#7C4F2B" });
  const stonePlinthMat = new three.MeshLambertMaterial({ color: "#D6CFC4" });
  const terracottaMat = new three.MeshLambertMaterial({ map: shingleTex });
  const brassMat = new three.MeshStandardMaterial({
    color: "#EAB308",
    metalness: 0.65,
    roughness: 0.3,
  });
  const chromeMat = new three.MeshStandardMaterial({
    color: "#E2E8F0",
    metalness: 0.68,
    roughness: 0.25,
  });

  const northW = officeW + 0.64;
  const northMidX = centerX;
  const northSill = new three.Mesh(new three.BoxGeometry(northW, 0.96, 0.36), sageTrimMat);
  northSill.position.set(northMidX, fY + 0.48, northZ - 0.18);
  northSill.castShadow = true;
  northSill.receiveShadow = true;
  parent.add(northSill);

  const chairRailN = new three.Mesh(new three.BoxGeometry(officeW, 0.08, 0.06), woodTrimMat);
  chairRailN.position.set(centerX, fY + 0.98, northZ + 0.03);
  parent.add(chairRailN);
  const baseBoardN = new three.Mesh(new three.BoxGeometry(officeW, 0.12, 0.05), darkWoodMat);
  baseBoardN.position.set(centerX, fY + 0.06, northZ + 0.025);
  parent.add(baseBoardN);
  const chairRailW = new three.Mesh(new three.BoxGeometry(0.06, 0.08, officeD - 0.08), woodTrimMat);
  chairRailW.position.set(westX + 0.03, fY + 0.98, centerZ + 0.04);
  parent.add(chairRailW);
  const baseBoardW = new three.Mesh(new three.BoxGeometry(0.05, 0.12, officeD - 0.08), darkWoodMat);
  baseBoardW.position.set(westX + 0.025, fY + 0.06, centerZ + 0.04);
  parent.add(baseBoardW);
  for (const [y1, y2] of [
    [OFFICE_TOP, PLAYROOM_ARCH_NORTH_Y],
    [PLAYROOM_ARCH_SOUTH_Y, OFFICE_BOTTOM],
  ] as const) {
    const segD = (y2 - y1) * SCALE_3D;
    const segZ = to3dZ((y1 + y2) * 0.5);
    const chairRailE = new three.Mesh(new three.BoxGeometry(0.06, 0.08, segD), woodTrimMat);
    chairRailE.position.set(eastX - 0.03, fY + 0.98, segZ);
    parent.add(chairRailE);
    const baseBoardE = new three.Mesh(new three.BoxGeometry(0.05, 0.12, segD), darkWoodMat);
    baseBoardE.position.set(eastX - 0.025, fY + 0.06, segZ);
    parent.add(baseBoardE);
  }

  const northTop = new three.Mesh(new three.BoxGeometry(northW, 0.62, 0.36), creamWallMat);
  northTop.position.set(northMidX, fY + wallH - 0.31, northZ - 0.18);
  northTop.castShadow = true;
  parent.add(northTop);

  // Symmetric terracotta cottage eaves (North, West & East — strictly non-overlapping at NW/NE corners!)
  const roofTrimN = new three.Mesh(new three.BoxGeometry(officeW + 1.44, 0.28, 1.12), terracottaMat);
  roofTrimN.position.set(northMidX, fY + wallH + 0.14, northZ - 0.18);
  roofTrimN.castShadow = true;
  parent.add(roofTrimN);
  const roofFasciaN = new three.Mesh(new three.BoxGeometry(officeW + 1.48, 0.1, 0.1), darkWoodMat);
  roofFasciaN.position.set(northMidX, fY + wallH + 0.02, northZ + 0.42);
  parent.add(roofFasciaN);

  const sideEaveStartZ = northZ + 0.4;
  const sideEaveLen = southZ - sideEaveStartZ + 0.36;
  const sideEaveMidZ = sideEaveStartZ + sideEaveLen * 0.5;
  const roofTrimW = new three.Mesh(new three.BoxGeometry(1.06, 0.28, sideEaveLen), terracottaMat);
  roofTrimW.position.set(westX - 0.18, fY + wallH + 0.14, sideEaveMidZ);
  roofTrimW.castShadow = true;
  parent.add(roofTrimW);
  const roofTrimE = new three.Mesh(new three.BoxGeometry(1.06, 0.28, sideEaveLen), terracottaMat);
  roofTrimE.position.set(eastX + 0.18, fY + wallH + 0.14, sideEaveMidZ);
  roofTrimE.castShadow = true;
  parent.add(roofTrimE);

  // North wall structural pillars: solid panels behind Corkboard (604..800), Expedition Map (956..1156), and Server Room (1216..1420)
  const pillars: Array<[number, number]> = [
    [OFFICE_LEFT, OFFICE_LEFT + 56],
    [OFFICE_LEFT + 224, OFFICE_LEFT + 420],
    [OFFICE_LEFT + 576, OFFICE_LEFT + 776],
    [OFFICE_LEFT + 836, OFFICE_RIGHT],
  ];
  for (const [x1, x2] of pillars) {
    const pw = (x2 - x1) * SCALE_3D;
    const pillar = new three.Mesh(new three.BoxGeometry(pw, wallH - 1.58, 0.36), creamWallMat);
    pillar.position.set(to3dX((x1 + x2) * 0.5), fY + 0.96 + (wallH - 1.58) * 0.5, northZ - 0.18);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    parent.add(pillar);
  }

  // Panoramic cottage windows (Standup Vista, Center Vista aligned with Studio Axis, Ops Corridor Window)
  const glassMat = new three.MeshBasicMaterial({
    color: "#E0F2FE",
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: three.DoubleSide,
  });
  const flowerBoxLeafMat = new three.MeshLambertMaterial({ color: "#4CAF50" });
  const bloomMats = [
    new three.MeshLambertMaterial({ color: "#FB7185" }),
    new three.MeshLambertMaterial({ color: "#FDE047" }),
    new three.MeshLambertMaterial({ color: "#C084FC" }),
  ];
  const bloomGeo = new three.SphereGeometry(0.11, 7, 6);

  const windowSpans: Array<[number, number]> = [
    [OFFICE_LEFT + 56, OFFICE_LEFT + 224],
    [OFFICE_LEFT + 420, OFFICE_LEFT + 576],
    [OFFICE_LEFT + 776, OFFICE_LEFT + 836],
  ];
  windowSpans.forEach(([x1, x2], wIdx) => {
    const ww = (x2 - x1) * SCALE_3D;
    const cx = to3dX((x1 + x2) * 0.5);
    const isNarrow = ww < 2.2;
    const glass = new three.Mesh(new three.PlaneGeometry(ww, 1.94), glassMat);
    glass.position.set(cx, fY + 1.94, northZ - 0.24);
    parent.add(glass);

    if (!isNarrow) {
      const vBar = new three.Mesh(new three.BoxGeometry(0.09, 1.96, 0.115), woodTrimMat);
      vBar.position.set(cx, fY + 1.94, northZ - 0.14);
      parent.add(vBar);
    }
    const hBar = new three.Mesh(new three.BoxGeometry(ww, 0.08, 0.09), woodTrimMat);
    hBar.position.set(cx, fY + 1.94, northZ - 0.14);
    parent.add(hBar);
    const sill = new three.Mesh(new three.BoxGeometry(ww + 0.22, 0.1, 0.5), woodTrimMat);
    sill.position.set(cx, fY + 0.98, northZ - 0.12);
    parent.add(sill);

    if (!isNarrow) {
      for (const side of [-1, 1]) {
        const shutter = new three.Mesh(new three.BoxGeometry(0.4, 1.88, 0.08), deepSageMat);
        shutter.position.set(cx + side * (ww * 0.5 + 0.24), fY + 1.94, northZ - 0.41);
        shutter.castShadow = true;
        balancedDetailGroup.add(shutter);
      }
      const rod = new three.Mesh(new three.CylinderGeometry(0.024, 0.024, ww + 0.5, 8), brassMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(cx, fY + 2.98, northZ + 0.1);
      highDetailGroup.add(rod);
      const valance = new three.Mesh(new three.BoxGeometry(ww + 0.24, 0.22, 0.12), sageTrimMat);
      valance.position.set(cx, fY + 2.86, northZ + 0.07);
      highDetailGroup.add(valance);
      for (const side of [-1, 1]) {
        const drape = new three.Mesh(new three.BoxGeometry(0.26, 1.84, 0.11), sageTrimMat);
        drape.position.set(cx + side * (ww * 0.5 - 0.08), fY + 1.92, northZ + 0.06);
        highDetailGroup.add(drape);
        const finial = new three.Mesh(new three.SphereGeometry(0.048, 7, 6), brassMat);
        finial.position.set(cx + side * (ww * 0.5 + 0.26), fY + 2.98, northZ + 0.1);
        highDetailGroup.add(finial);
      }
    }

    // Exterior flower box visible outside each window
    const planter = new three.Mesh(new three.BoxGeometry(ww * 0.8, 0.26, 0.36), darkWoodMat);
    planter.position.set(cx, fY + 0.84, northZ - 0.55);
    parent.add(planter);
    const hedge = new three.Mesh(new three.BoxGeometry(ww * 0.74, 0.22, 0.28), flowerBoxLeafMat);
    hedge.position.set(cx, fY + 1.06, northZ - 0.55);
    parent.add(hedge);
    const bloomOffsets = isNarrow ? [0] : [-1, 0, 1];
    for (const b of bloomOffsets) {
      const bloom = new three.Mesh(bloomGeo, bloomMats[(wIdx + b + 3) % bloomMats.length]!);
      bloom.position.set(cx + b * 0.82, fY + 1.2, northZ - 0.53);
      parent.add(bloom);
    }
  });

  // Warm sunlit / moonlit window light-spill quads across the north promenade
  const windowSpillMat = new three.MeshBasicMaterial({
    map: makeCanvasTexture(three, 128, 128, (ctx) => {
      const falloff = ctx.createLinearGradient(0, 0, 0, 128);
      falloff.addColorStop(0, "rgba(255,255,255,0)");
      falloff.addColorStop(0.16, "#fff");
      falloff.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = falloff;
      ctx.filter = "blur(3px)";
      ctx.transform(1, 0, -0.15, 1, 20, 0);
      for (const x of [4, 56]) {
        ctx.fillRect(x, 4, 46, 42);
        ctx.fillRect(x, 52, 46, 74);
      }
    }, { mipmaps: false }),
    color: "#FFF4CC",
    transparent: true,
    opacity: 0.15,
    blending: three.AdditiveBlending,
    depthWrite: false,
  });
  for (const [x1, x2] of windowSpans) {
    const ww = (x2 - x1) * SCALE_3D;
    const cx = to3dX((x1 + x2) * 0.5);
    const spill = new three.Mesh(new three.PlaneGeometry(ww * 1.15, 3.25), windowSpillMat);
    spill.rotation.x = -Math.PI / 2;
    spill.position.set(cx, fY + 0.028, northZ + 1.68);
    parent.add(spill);
  }

  // Authentic PH Office Split-Type Aircon Unit centered directly above Window 2 (x = 878)
  const acWhiteMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const acSlateMat = new three.MeshLambertMaterial({ color: "#334155" });
  const acBody = new three.Mesh(new three.BoxGeometry(2.15, 0.52, 0.44), acWhiteMat);
  acBody.position.set(sX(878), fY + 3.06, northZ + 0.23);
  acBody.castShadow = true;
  const acIntakeLine = new three.Mesh(new three.BoxGeometry(1.94, 0.032, 0.04), acSlateMat);
  acIntakeLine.position.set(sX(878), fY + 3.24, northZ + 0.44);
  const acVent = new three.Mesh(new three.BoxGeometry(1.86, 0.1, 0.05), acSlateMat);
  acVent.position.set(sX(878), fY + 2.87, northZ + 0.45);
  const acVane = new three.Mesh(new three.BoxGeometry(1.82, 0.028, 0.08), acWhiteMat);
  acVane.position.set(sX(878), fY + 2.83, northZ + 0.48);
  acVane.rotation.x = 0.35;
  const acDisplay = new three.Mesh(new three.BoxGeometry(0.22, 0.075, 0.042), new three.MeshBasicMaterial({ color: "#0F172A" }));
  acDisplay.position.set(sX(878) + 0.72, fY + 3.06, northZ + 0.445);
  const acLed = new three.Mesh(new three.BoxGeometry(0.12, 0.035, 0.046), new three.MeshBasicMaterial({ color: "#4ADE80" }));
  acLed.position.set(sX(878) + 0.72, fY + 3.06, northZ + 0.45);
  parent.add(acBody, acIntakeLine, acVent, acVane, acDisplay, acLed);

  // West cottage wall + authentic Pinoy exterior street graffiti murals
  const westLower = new three.Mesh(new three.BoxGeometry(0.32, 0.96, officeD), sageTrimMat);
  westLower.position.set(westX - 0.16, fY + 0.48, centerZ);
  westLower.castShadow = true;
  westLower.receiveShadow = true;
  parent.add(westLower);
  const westUpper = new three.Mesh(new three.BoxGeometry(0.32, wallH - 0.96, officeD), creamWallMat);
  westUpper.position.set(westX - 0.16, fY + 0.96 + (wallH - 0.96) * 0.5, centerZ);
  westUpper.castShadow = true;
  parent.add(westUpper);
  addStudioExteriorGraffiti(three, parent, bounds, anisotropy);

  // Full Windowed East Cottage Wall split cleanly around the open Playroom Archway (y: 340..465)
  const archNorthY = PLAYROOM_ARCH_NORTH_Y;
  const archSouthY = PLAYROOM_ARCH_SOUTH_Y;
  for (const [y1, y2] of [
    [OFFICE_TOP, archNorthY],
    [archSouthY, OFFICE_BOTTOM],
  ] as const) {
    const segD = (y2 - y1) * SCALE_3D;
    const segZ = to3dZ((y1 + y2) * 0.5);
    const eastLowerSeg = new three.Mesh(new three.BoxGeometry(0.32, 0.96, segD), sageTrimMat);
    eastLowerSeg.position.set(eastX + 0.16, fY + 0.48, segZ);
    eastLowerSeg.castShadow = true;
    eastLowerSeg.receiveShadow = true;
    parent.add(eastLowerSeg);
  }
  const eastTop = new three.Mesh(new three.BoxGeometry(0.32, 0.62, officeD), creamWallMat);
  eastTop.position.set(eastX + 0.16, fY + wallH - 0.31, centerZ);
  eastTop.castShadow = true;
  parent.add(eastTop);

  const eastPillars: Array<[number, number]> = [
    [OFFICE_TOP, OFFICE_TOP + 36],
    [archNorthY - 24, archNorthY],
    [archSouthY, archSouthY + 24],
    [OFFICE_BOTTOM - 36, OFFICE_BOTTOM],
  ];
  for (const [y1, y2] of eastPillars) {
    const pd = (y2 - y1) * SCALE_3D;
    const pillar = new three.Mesh(new three.BoxGeometry(0.32, wallH - 1.58, pd), creamWallMat);
    pillar.position.set(eastX + 0.16, fY + 0.96 + (wallH - 1.58) * 0.5, to3dZ((y1 + y2) * 0.5));
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    parent.add(pillar);
  }

  const eastWindowSpans: Array<[number, number]> = [
    [OFFICE_TOP + 36, archNorthY - 24],
    [archSouthY + 24, OFFICE_BOTTOM - 36],
  ];
  eastWindowSpans.forEach(([y1, y2]) => {
    const wd = (y2 - y1) * SCALE_3D;
    const cz = to3dZ((y1 + y2) * 0.5);
    const glass = new three.Mesh(new three.PlaneGeometry(wd, 1.94), glassMat);
    glass.rotation.y = Math.PI / 2;
    glass.position.set(eastX + 0.16, fY + 1.94, cz);
    parent.add(glass);

    const vBar = new three.Mesh(new three.BoxGeometry(0.115, 1.96, 0.09), woodTrimMat);
    vBar.position.set(eastX + 0.16, fY + 1.94, cz);
    parent.add(vBar);
    const hBar = new three.Mesh(new three.BoxGeometry(0.09, 0.08, wd), woodTrimMat);
    hBar.position.set(eastX + 0.16, fY + 1.94, cz);
    parent.add(hBar);
    const sill = new three.Mesh(new three.BoxGeometry(0.5, 0.1, wd + 0.22), woodTrimMat);
    sill.position.set(eastX + 0.16, fY + 0.98, cz);
    parent.add(sill);
  });

  // Cutaway South porch rails + South Doorway Archway with Stone Plinths, Gable Trim & Fairy Lights
  const doorLeftX = 790 + STUDIO_OX;
  const doorRightX = 1010 + STUDIO_OX;
  const southLeftW = (doorLeftX - OFFICE_LEFT) * SCALE_3D;
  const southLeft = new three.Mesh(new three.BoxGeometry(southLeftW, 0.54, 0.22), woodTrimMat);
  southLeft.position.set(to3dX((OFFICE_LEFT + doorLeftX) * 0.5), fY + 0.27, southZ + 0.11);
  southLeft.castShadow = true;
  parent.add(southLeft);

  const southRightW = (OFFICE_RIGHT - doorRightX) * SCALE_3D;
  const southRight = new three.Mesh(new three.BoxGeometry(southRightW, 0.54, 0.22), woodTrimMat);
  southRight.position.set(to3dX((doorRightX + OFFICE_RIGHT) * 0.5), fY + 0.27, southZ + 0.11);
  southRight.castShadow = true;
  parent.add(southRight);

  const doorPostGeo = new three.CylinderGeometry(0.12, 0.14, 2.55, 12);
  const plinthGeo = new three.BoxGeometry(0.42, 0.36, 0.42);
  for (const dx of [794, 1006] as const) {
    const px = sX(dx);
    const plinth = new three.Mesh(plinthGeo, stonePlinthMat);
    plinth.position.set(px, fY + 0.18, southZ + 0.14);
    plinth.castShadow = true;
    parent.add(plinth);
    const col = new three.Mesh(doorPostGeo, darkWoodMat);
    col.position.set(px, fY + 1.56, southZ + 0.14);
    col.castShadow = true;
    parent.add(col);
  }
  const entryBeam = new three.Mesh(new three.BoxGeometry(6.0, 0.26, 1.05), terracottaMat);
  entryBeam.position.set(sX(900), fY + 2.86, southZ + 0.28);
  entryBeam.castShadow = true;
  parent.add(entryBeam);
  const entryCrest = new three.Mesh(new three.CylinderGeometry(0.42, 0.42, 5.7, 3), terracottaMat);
  entryCrest.rotation.z = Math.PI / 2;
  entryCrest.position.set(sX(900), fY + 3.16, southZ + 0.28);
  entryCrest.scale.set(0.65, 1, 1.25);
  balancedDetailGroup.add(entryCrest);

  const fairyBulbMat = new three.MeshStandardMaterial({
    color: "#FFF7D6",
    emissive: "#FFD06B",
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const fairyGeo = new three.SphereGeometry(0.08, 8, 6);
  for (let i = 0; i < 7; i += 1) {
    const t = i / 6;
    const fx = sX(798 + t * 204);
    const sag = Math.sin(t * Math.PI) * 0.14;
    const bulb = new three.Mesh(fairyGeo, fairyBulbMat);
    bulb.position.set(fx, fY + 2.66 - sag, southZ + 0.76);
    parent.add(bulb);
  }

  const vineLeafGeo = new three.SphereGeometry(0.11, 7, 6);
  for (let v = 0; v < 9; v += 1) {
    const vt = v / 8;
    const vx = sX(802 + vt * 196);
    const leaf = new three.Mesh(vineLeafGeo, flowerBoxLeafMat);
    leaf.scale.set(1.2, 0.7, 0.8);
    leaf.position.set(vx, fY + 2.75 - Math.sin(vt * Math.PI) * 0.08, southZ + 0.78);
    highDetailGroup.add(leaf);
  }

  return {
    mats: {
      woodTrimMat,
      darkWoodMat,
      terracottaMat,
      creamWallMat,
      sageTrimMat,
      woodBumpTex,
      brassMat,
      chromeMat,
    },
    windowSpillMat,
    fairyBulbMat,
  };
}
