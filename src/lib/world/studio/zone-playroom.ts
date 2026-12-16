import type * as THREE from "three";
import {
  OFFICE_FLOOR_Y,
  OFFICE_RIGHT,
  PLAYROOM_BOTTOM,
  PLAYROOM_LEFT,
  PLAYROOM_RIGHT,
  PLAYROOM_TOP,
  TTT_TABLE_POS,
  UNO_TABLE_POS,
} from "@/lib/world/layout";
import { softBox, turnedProfile } from "@/lib/world/model-geometry";
import {
  PLAYROOM_ARCH_NORTH_Y,
  PLAYROOM_ARCH_SOUTH_Y,
  PLAYROOM_EAST_WALL_THICKNESS,
  PLAYROOM_NORTH_WALL_DEPTH,
  PLAYROOM_SOUTH_RAIL_DEPTH,
  PLAYROOM_UNO_STOOL_ANGLES,
  PLAYROOM_UNO_STOOL_OFFSET,
  PLAYROOM_UNO_STOOL_RADIUS,
  PLAYROOM_UNO_TABLE_RADIUS,
} from "@/lib/world/studio/playroom-layout";
import type { StudioZoneSharedMaterials } from "@/lib/world/studio/studio-zones";
import { SCALE_3D, to3dX, to3dZ } from "@/lib/world/studio/room-types";
import { buildPlayroomTttAndArcade } from "@/lib/world/studio/zone-playroom-props";
import { createUnoTableFeltTexture } from "@/lib/world/studio/zone-playroom-textures";
import {
  createHoneyOakTexture,
  createShopBoardTexture,
  createStudioCarpetTexture,
} from "@/lib/world/three-textures";
import { createHitProxyKit, makeBatchableSignBox } from "@/lib/world/three-utils";

export interface PlayroomZoneHandles {
  interactables: THREE.Object3D[];
  playroomLight: THREE.PointLight;
}

/**
 * Builds the attached East Playroom Wing of the overhauled OJT Studio:
 * - Matching elevated Honey-Oak deck, sunlit glass perimeter walls & terracotta eaves
 * - Warm studio-matched domed pendant lamps & night-reactive interior point light
 * - Sculpted 3D UNO Card Table (turned pedestal, beveled rim, cushioned barstools w/ footrests)
 * - Sculpted 3D Tic-Tac-Toe Lounge Table (beveled walnut top, inlaid maple board, cushioned chairs)
 * - Angled retro arcade cabinet with pixel-art CRT screen & cozy stitched beanbag
 */
export function buildPlayroomWing(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedDetailGroup: THREE.Group,
  mats: StudioZoneSharedMaterials,
  anisotropy: number,
): PlayroomZoneHandles {
  const interactables: THREE.Object3D[] = [];
  const proxyKit = createHitProxyKit(three);
  const fY = OFFICE_FLOOR_Y;

  const w = (PLAYROOM_RIGHT - PLAYROOM_LEFT) * SCALE_3D;
  const d = (PLAYROOM_BOTTOM - PLAYROOM_TOP) * SCALE_3D;
  const cx = to3dX((PLAYROOM_LEFT + PLAYROOM_RIGHT) * 0.5);
  const cz = to3dZ((PLAYROOM_TOP + PLAYROOM_BOTTOM) * 0.5);
  const northZ = to3dZ(PLAYROOM_TOP);
  const westX = to3dX(OFFICE_RIGHT);
  const wallH = 3.2;

  // 1. Elevated Honey-Oak Playroom Deck flush with OJT Studio floor (batchable side box + 1-draw floor top!)
  const floorTex = createHoneyOakTexture(three, false, anisotropy);
  const deckSideMat = new three.MeshLambertMaterial({ color: "#B88656" });
  const deckBase = new three.Mesh(new three.BoxGeometry(w + 0.24, fY, d + 0.24), deckSideMat);
  deckBase.position.set(cx, fY * 0.5, cz);
  deckBase.receiveShadow = true;
  const deckTop = new three.Mesh(
    new three.PlaneGeometry(w + 0.24, d + 0.24),
    new three.MeshStandardMaterial({
      map: floorTex,
      bumpMap: mats.woodBumpTex,
      bumpScale: 0.016,
      roughness: 0.64,
      metalness: 0.04,
    }),
  );
  deckTop.rotation.x = -Math.PI / 2;
  deckTop.position.set(cx, fY + 0.002, cz);
  deckTop.receiveShadow = true;
  deckTop.userData.isFloor = true;
  parent.add(deckBase, deckTop);

  // Warm woven lounge rug harmonized with studio timber & sage tones
  const rugTex = createStudioCarpetTexture(
    three, "#ECE7DE", "#6B739E", "rgba(107, 115, 158, 0.1)", anisotropy,
  );
  const rugBase = new three.Mesh(
    new three.BoxGeometry(w - 1.15, 0.02, d - 1.35),
    new three.MeshLambertMaterial({ color: "#6B739E" }),
  );
  rugBase.position.set(cx, fY + 0.012, cz);
  rugBase.receiveShadow = true;
  const rugTop = new three.Mesh(
    new three.PlaneGeometry(w - 1.15, d - 1.35),
    new three.MeshLambertMaterial({ map: rugTex }),
  );
  rugTop.rotation.x = -Math.PI / 2;
  rugTop.position.set(cx, fY + 0.023, cz);
  rugTop.receiveShadow = true;
  parent.add(rugBase, rugTop);

  // 2. Architectural Walls, Glass Panes & Terracotta Shingle Roof Trim (reuses Studio textures -> saves draws!)
  const sageMat = mats.sageTrimMat;
  const creamMat = mats.creamWallMat;
  const roofMat = mats.terracottaMat;
  const glassMat = new three.MeshStandardMaterial({
    color: "#E0F2FE",
    transparent: true,
    opacity: 0.2,
    roughness: 0.14,
    metalness: 0.12,
    depthWrite: false,
    side: three.DoubleSide,
  });

  const northDepth3d = PLAYROOM_NORTH_WALL_DEPTH * SCALE_3D;
  const eastThick3d = PLAYROOM_EAST_WALL_THICKNESS * SCALE_3D;
  const southDepth3d = PLAYROOM_SOUTH_RAIL_DEPTH * SCALE_3D;
  const northSpanW = w + eastThick3d;
  const northSpanCx = to3dX((PLAYROOM_LEFT + PLAYROOM_RIGHT + PLAYROOM_EAST_WALL_THICKNESS) * 0.5);
  const northWallZ = to3dZ(PLAYROOM_TOP - PLAYROOM_NORTH_WALL_DEPTH * 0.5);
  const eastWallX = to3dX(PLAYROOM_RIGHT + PLAYROOM_EAST_WALL_THICKNESS * 0.5);

  const northLower = new three.Mesh(
    new three.BoxGeometry(northSpanW, 1.05, northDepth3d),
    sageMat,
  );
  northLower.position.set(northSpanCx, fY + 0.525, northWallZ);
  northLower.castShadow = true;
  northLower.receiveShadow = true;
  parent.add(northLower);
  const northTrim = new three.Mesh(
    new three.BoxGeometry(northSpanW, 0.07, northDepth3d + 0.05),
    mats.woodTrimMat,
  );
  northTrim.position.set(northSpanCx, fY + 1.06, northWallZ);
  parent.add(northTrim);
  const northUpper = new three.Mesh(
    new three.BoxGeometry(northSpanW, wallH - 1.05, northDepth3d),
    creamMat,
  );
  northUpper.position.set(northSpanCx, fY + 1.05 + (wallH - 1.05) * 0.5, northWallZ);
  northUpper.castShadow = true;
  northUpper.receiveShadow = true;
  parent.add(northUpper);

  // East panoramic glass wall + wainscot + timber mullions
  const eastLower = new three.Mesh(new three.BoxGeometry(eastThick3d, 0.92, d), sageMat);
  eastLower.position.set(eastWallX, fY + 0.46, cz);
  eastLower.castShadow = true;
  parent.add(eastLower);
  const eastGlass = new three.Mesh(new three.PlaneGeometry(d - 0.6, 1.78), glassMat);
  eastGlass.rotation.y = Math.PI * 0.5;
  eastGlass.position.set(eastWallX, fY + 1.84, cz);
  parent.add(eastGlass);
  const eastTop = new three.Mesh(new three.BoxGeometry(eastThick3d, 0.52, d), creamMat);
  eastTop.position.set(eastWallX, fY + wallH - 0.26, cz);
  parent.add(eastTop);
  const mullionGeo = new three.BoxGeometry(eastThick3d + 0.03, 1.84, 0.09);
  for (const mz of [-d * 0.26, d * 0.26]) {
    const mullion = new three.Mesh(mullionGeo, mats.woodTrimMat);
    mullion.position.set(eastWallX, fY + 1.84, cz + mz);
    balancedDetailGroup.add(mullion);
  }

  // South low architectural balustrade
  const southRail = new three.Mesh(
    softBox(three, northSpanW, 0.56, southDepth3d, 0.04),
    mats.woodTrimMat,
  );
  southRail.position.set(northSpanCx, fY + 0.28, to3dZ(PLAYROOM_BOTTOM + 4));
  southRail.castShadow = true;
  parent.add(southRail);

  // Terracotta Eave Beams framing the Playroom Wing (castShadow merges cleanly into Studio terracotta batch!)
  const eaveN = new three.Mesh(new three.BoxGeometry(w + 0.9, 0.24, 0.85), roofMat);
  eaveN.position.set(cx, fY + wallH + 0.12, northZ - 0.12);
  eaveN.castShadow = true;
  parent.add(eaveN);
  const eaveE = new three.Mesh(new three.BoxGeometry(0.85, 0.24, d + 0.6), roofMat);
  eaveE.position.set(eastWallX, fY + wallH + 0.12, cz);
  eaveE.castShadow = true;
  parent.add(eaveE);

  // Playroom Overhead Signboard + Warm Wall Wash Accent
  const signTex = createShopBoardTexture(three, {
    header: "OJT PLAYROOM",
    rows: [
      ["UNO TABLE", "2-4P LIVE"],
      ["TIC-TAC-TOE", "PVP / BOT"],
    ],
    bg: "#1E1B4B",
    headerBg: "#4C1D95",
    accent: "#A78BFA",
    textColor: "#F8FAFC",
    anisotropy,
  });
  const wallBoard = makeBatchableSignBox(three, 2.35, 1.15, 0.08, signTex, mats.darkWoodMat, 0.34);
  wallBoard.position.set(cx, fY + 2.08, northZ + 0.08);
  parent.add(wallBoard);

  const wallSconceGeo = new three.BoxGeometry(0.14, 0.42, 0.1);
  for (const sx of [-1.58, 1.58]) {
    const sconce = new three.Mesh(wallSconceGeo, mats.brassMat);
    sconce.position.set(cx + sx, fY + 2.1, northZ + 0.08);
    const lens = new three.Mesh(new three.BoxGeometry(0.08, 0.28, 0.05), mats.pendantBulbMat);
    lens.position.set(cx + sx, fY + 2.1, northZ + 0.12);
    balancedDetailGroup.add(sconce, lens);
  }

  // Warm Studio Archway Accent Posts framing the East Studio doorway
  for (const ay of [PLAYROOM_ARCH_NORTH_Y, PLAYROOM_ARCH_SOUTH_Y]) {
    const post = new three.Mesh(softBox(three, 0.22, 2.7, 0.22, 0.03), mats.woodTrimMat);
    post.position.set(westX + 0.14, fY + 1.35, to3dZ(ay));
    post.castShadow = true;
    parent.add(post);
  }
  const archSpanD = (PLAYROOM_ARCH_SOUTH_Y - PLAYROOM_ARCH_NORTH_Y) * SCALE_3D + 0.22;
  const archLintel = new three.Mesh(
    softBox(three, 0.28, 0.26, archSpanD, 0.03),
    mats.woodTrimMat,
  );
  archLintel.position.set(
    westX + 0.14,
    fY + 2.68,
    to3dZ((PLAYROOM_ARCH_NORTH_Y + PLAYROOM_ARCH_SOUTH_Y) * 0.5),
  );
  parent.add(archLintel);

  // Warm Studio Wall Sconces framing North Wall & East Archway + Night-Reactive PointLight
  // (keeps diorama camera sightlines to the marquee, UNO table, and Tic-Tac-Toe 100% clear)
  const ux = to3dX(UNO_TABLE_POS.x);
  const uz = to3dZ(UNO_TABLE_POS.y);
  const tz = to3dZ(TTT_TABLE_POS.y);

  const shadeGeo = turnedProfile(three, [
    [0.17, -0.09], [0.18, -0.05], [0.14, 0.02], [0.08, 0.07], [0, 0.08],
  ], 14);
  const shadeMat = new three.MeshStandardMaterial({
    color: "#A54A32", roughness: 0.38, metalness: 0.2, side: three.DoubleSide,
  });
  const bulbGeo = new three.SphereGeometry(0.075, 9, 7);
  for (const [sx, sz, rotY] of [
    [cx - 1.58, northZ + 0.16, 0],
    [cx + 1.58, northZ + 0.16, 0],
    [westX + 0.26, uz, Math.PI * 0.5],
    [westX + 0.26, tz, Math.PI * 0.5],
  ] as const) {
    const bracket = new three.Mesh(new three.BoxGeometry(0.08, 0.08, 0.14), mats.brassMat);
    bracket.position.set(sx, fY + 2.42, sz);
    bracket.rotation.y = rotY;
    const shade = new three.Mesh(shadeGeo, shadeMat);
    shade.position.set(sx, fY + 2.34, sz + (rotY === 0 ? 0.05 : 0));
    const bulb = new three.Mesh(bulbGeo, mats.pendantBulbMat);
    bulb.position.set(sx, fY + 2.24, sz + (rotY === 0 ? 0.05 : 0));
    balancedDetailGroup.add(bracket, shade, bulb);
  }
  const playroomLight = new three.PointLight("#FFE1A8", 1.25, 22, 1.15);
  playroomLight.position.set(cx, 3.2, cz);
  parent.add(playroomLight);

  // 3. SCULPTED UNO CARD TABLE (turned fluted base, beveled oak rim, inlaid felt, cushioned barstools)
  const unoRimR = Math.min(0.98, PLAYROOM_UNO_TABLE_RADIUS * SCALE_3D);
  const unoPedGeo = turnedProfile(three, [
    [0.42, 0], [0.41, 0.06], [0.28, 0.12], [0.16, 0.28], [0.14, 0.52], [0.26, 0.68], [0.28, 0.72],
  ], 18);
  const unoBase = new three.Mesh(unoPedGeo, mats.darkWoodMat);
  unoBase.position.set(ux, fY, uz);
  unoBase.castShadow = true;
  parent.add(unoBase);
  const unoRim = new three.Mesh(
    new three.CylinderGeometry(unoRimR, unoRimR - 0.02, 0.09, 28),
    mats.woodTrimMat,
  );
  unoRim.position.set(ux, fY + 0.745, uz);
  unoRim.castShadow = true;
  unoRim.receiveShadow = true;
  parent.add(unoRim);
  const unoRimBevel = new three.Mesh(
    new three.TorusGeometry(unoRimR - 0.03, 0.038, 8, 28),
    mats.woodTrimMat,
  );
  unoRimBevel.rotation.x = Math.PI / 2;
  unoRimBevel.position.set(ux, fY + 0.775, uz);
  parent.add(unoRimBevel);

  const unoFeltTex = createUnoTableFeltTexture(three, anisotropy);
  const feltSideMat = new three.MeshLambertMaterial({ color: "#0F5132" });
  const unoFelt = new three.Mesh(
    new three.CylinderGeometry(unoRimR - 0.08, unoRimR - 0.08, 0.024, 28),
    [feltSideMat, new three.MeshLambertMaterial({ map: unoFeltTex }), feltSideMat],
  );
  unoFelt.position.set(ux, fY + 0.79, uz);
  unoFelt.receiveShadow = true;
  parent.add(unoFelt);

  // UNO Draw Stack + Fanned Color Discard Cards
  const deckBox = new three.Mesh(
    softBox(three, 0.18, 0.095, 0.26, 0.015),
    new three.MeshStandardMaterial({ color: "#18181B", roughness: 0.45 }),
  );
  deckBox.position.set(ux - 0.25, fY + 0.845, uz - 0.12);
  deckBox.rotation.y = 0.22;
  const deckTopStripe = new three.Mesh(
    new three.BoxGeometry(0.14, 0.01, 0.18),
    new three.MeshLambertMaterial({ color: "#E52521" }),
  );
  deckTopStripe.position.set(ux - 0.25, fY + 0.895, uz - 0.12);
  deckTopStripe.rotation.y = 0.22;
  parent.add(deckBox, deckTopStripe);
  const cardColors = ["#E52521", "#F5B700", "#2EA043", "#0072CE"] as const;
  const cardGeo = new three.BoxGeometry(0.14, 0.014, 0.21);
  cardColors.forEach((col, i) => {
    const c = new three.Mesh(cardGeo, new three.MeshLambertMaterial({ color: col }));
    const ang = (i * Math.PI) / 2 + 0.35;
    c.position.set(
      ux + 0.14 + Math.cos(ang) * 0.14,
      fY + 0.81 + i * 0.004,
      uz + 0.04 + Math.sin(ang) * 0.14,
    );
    c.rotation.y = ang;
    parent.add(c);
  });

  // 4 Sculpted Cushioned Barstools around UNO Table w/ Chrome Footrest Rings
  const stoolSeatR = Math.min(0.23, PLAYROOM_UNO_STOOL_RADIUS * SCALE_3D);
  const stoolStemGeo = turnedProfile(three, [
    [0.14, 0], [0.135, 0.03], [0.055, 0.07], [0.042, 0.42], [0.08, 0.44],
  ], 12);
  const stoolFootGeo = new three.TorusGeometry(0.13, 0.014, 6, 16);
  const stoolCushionGeo = turnedProfile(three, [
    [stoolSeatR - 0.02, 0], [stoolSeatR, 0.03], [stoolSeatR, 0.075], [stoolSeatR - 0.035, 0.105], [0, 0.11],
  ], 16);
  PLAYROOM_UNO_STOOL_ANGLES.forEach((ang, i) => {
    const sx = to3dX(UNO_TABLE_POS.x + Math.cos(ang) * PLAYROOM_UNO_STOOL_OFFSET);
    const sz = to3dZ(UNO_TABLE_POS.y + Math.sin(ang) * PLAYROOM_UNO_STOOL_OFFSET);
    const leg = new three.Mesh(stoolStemGeo, mats.darkWoodMat);
    leg.position.set(sx, fY, sz);
    leg.castShadow = true;
    const footRing = new three.Mesh(stoolFootGeo, mats.chromeMat);
    footRing.rotation.x = Math.PI / 2;
    footRing.position.set(sx, fY + 0.16, sz);
    const seat = new three.Mesh(
      stoolCushionGeo,
      new three.MeshStandardMaterial({ color: cardColors[i % cardColors.length]!, roughness: 0.52 }),
    );
    seat.position.set(sx, fY + 0.42, sz);
    seat.castShadow = true;
    parent.add(leg, footRing, seat);
  });

  const unoProxy = proxyKit.create(
    "interactKind", "zone", "interactId", "playroom-uno",
    2.5, 1.5, 2.5, ux, fY + 0.75, uz,
  );
  parent.add(unoProxy);
  interactables.push(unoProxy);

  // 4 & 5. Sculpted Tic-Tac-Toe Lounge Table, Chairs, Retro Arcade Cabinet & Beanbag
  const tttProxy = buildPlayroomTttAndArcade(
    three,
    parent,
    balancedDetailGroup,
    mats,
    unoPedGeo,
    proxyKit,
    anisotropy,
  );
  interactables.push(tttProxy);

  return { interactables, playroomLight };
}
