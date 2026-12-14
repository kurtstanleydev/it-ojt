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
import type { StudioZoneSharedMaterials } from "@/lib/world/studio/studio-zones";
import { SCALE_3D, to3dX, to3dZ } from "@/lib/world/studio/room-types";
import {
  createHoneyOakTexture,
  createShopBoardTexture,
  createStudioCarpetTexture,
} from "@/lib/world/three-textures";
import { createHitProxyKit, makeFrontSignBox } from "@/lib/world/three-utils";

export interface PlayroomZoneHandles {
  interactables: THREE.Object3D[];
}

/**
 * Builds the attached East Playroom Wing of the overhauled OJT Studio:
 * - Matching elevated Honey-Oak deck & sunlit glass perimeter walls + terracotta eaves
 * - Direct open archway from OJT Studio with glowing "PLAYROOM" marquee
 * - Interactive 3D UNO Card Table (4 stools, green felt, deck + fanned UNO cards)
 * - Interactive 3D Tic-Tac-Toe Lounge Table (inlaid 3x3 board + 3D X/O pieces + chairs)
 * - Retro arcade cabinet & cozy gaming beanbags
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
  const southZ = to3dZ(PLAYROOM_BOTTOM);
  const eastX = to3dX(PLAYROOM_RIGHT);
  const westX = to3dX(OFFICE_RIGHT);
  const wallH = 3.2;

  // 1. Elevated Honey-Oak Playroom Deck flush with OJT Studio floor
  const floorTex = createHoneyOakTexture(three, false, anisotropy);
  const deckSideMat = new three.MeshLambertMaterial({ color: "#B88656" });
  const deck = new three.Mesh(new three.BoxGeometry(w + 0.24, fY, d + 0.24), [
    deckSideMat,
    deckSideMat,
    new three.MeshStandardMaterial({ map: floorTex, roughness: 0.68, metalness: 0.04 }),
    deckSideMat,
    deckSideMat,
    deckSideMat,
  ]);
  deck.position.set(cx, fY * 0.5, cz);
  deck.receiveShadow = true;
  deck.userData.isFloor = true;
  parent.add(deck);

  // Soft pastel Playroom Zone Rug
  const rugTex = createStudioCarpetTexture(
    three,
    "#EDE9FE",
    "#8B5CF6",
    "rgba(139, 92, 246, 0.12)",
    anisotropy,
  );
  const rugEdge = new three.MeshLambertMaterial({ color: "#8B5CF6" });
  const rug = new three.Mesh(new three.BoxGeometry(w - 1.2, 0.02, d - 1.4), [
    rugEdge,
    rugEdge,
    new three.MeshLambertMaterial({ map: rugTex }),
    rugEdge,
    rugEdge,
    rugEdge,
  ]);
  rug.position.set(cx, fY + 0.012, cz);
  rug.receiveShadow = true;
  parent.add(rug);

  // 2. Architectural Walls, Glass Panes & Terracotta Roof Trim
  const sageMat = new three.MeshLambertMaterial({ color: "#84AC8D" });
  const creamMat = new three.MeshLambertMaterial({ color: "#F8F2E7" });
  const roofMat = new three.MeshLambertMaterial({ color: "#D97757" });
  const glassMat = new three.MeshBasicMaterial({
    color: "#E0F2FE",
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: three.DoubleSide,
  });

  // North solid-accent wall + glass upper strip
  const northLower = new three.Mesh(new three.BoxGeometry(w + 0.3, 1.05, 0.3), sageMat);
  northLower.position.set(cx, fY + 0.525, northZ - 0.14);
  northLower.castShadow = true;
  parent.add(northLower);
  const northUpper = new three.Mesh(new three.BoxGeometry(w + 0.3, wallH - 1.05, 0.3), creamMat);
  northUpper.position.set(cx, fY + 1.05 + (wallH - 1.05) * 0.5, northZ - 0.14);
  northUpper.castShadow = true;
  parent.add(northUpper);

  // East panoramic glass wall + wainscot + corner pillars
  const eastLower = new three.Mesh(new three.BoxGeometry(0.28, 0.92, d), sageMat);
  eastLower.position.set(eastX + 0.14, fY + 0.46, cz);
  eastLower.castShadow = true;
  parent.add(eastLower);
  const eastGlass = new three.Mesh(new three.PlaneGeometry(d - 0.6, 1.78), glassMat);
  eastGlass.rotation.y = Math.PI * 0.5;
  eastGlass.position.set(eastX + 0.14, fY + 1.84, cz);
  parent.add(eastGlass);
  const eastTop = new three.Mesh(new three.BoxGeometry(0.28, 0.52, d), creamMat);
  eastTop.position.set(eastX + 0.14, fY + wallH - 0.26, cz);
  parent.add(eastTop);

  // South low architectural balustrade
  const southRail = new three.Mesh(new three.BoxGeometry(w + 0.2, 0.56, 0.24), mats.woodTrimMat);
  southRail.position.set(cx, fY + 0.28, southZ + 0.1);
  southRail.castShadow = true;
  parent.add(southRail);

  // Terracotta Eave Beams framing the Playroom Wing
  const eaveN = new three.Mesh(new three.BoxGeometry(w + 0.9, 0.24, 0.85), roofMat);
  eaveN.position.set(cx, fY + wallH + 0.12, northZ - 0.12);
  parent.add(eaveN);
  const eaveE = new three.Mesh(new three.BoxGeometry(0.85, 0.24, d + 0.6), roofMat);
  eaveE.position.set(eastX + 0.14, fY + wallH + 0.12, cz);
  parent.add(eaveE);

  // Playroom Archway Overhead Signboard bridging the Studio East Entrance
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
  const wallBoard = makeFrontSignBox(three, 2.35, 1.15, 0.08, signTex, mats.darkWoodMat, 0.18);
  wallBoard.position.set(cx, fY + 2.08, northZ + 0.08);
  parent.add(wallBoard);

  // Warm Studio Archway Accent Posts at East Studio doorway (y: 340..465)
  for (const ay of [340, 465]) {
    const post = new three.Mesh(new three.BoxGeometry(0.22, 2.7, 0.22), mats.woodTrimMat);
    post.position.set(westX + 0.14, fY + 1.35, to3dZ(ay));
    post.castShadow = true;
    parent.add(post);
  }
  const archLintel = new three.Mesh(new three.BoxGeometry(0.28, 0.26, 3.35), mats.woodTrimMat);
  archLintel.position.set(westX + 0.14, fY + 2.68, to3dZ(402.5));
  parent.add(archLintel);

  // 3. UNO CARD TABLE (North Playroom: 4 stools, green felt, stacked deck + fanned UNO cards)
  const ux = to3dX(UNO_TABLE_POS.x);
  const uz = to3dZ(UNO_TABLE_POS.y);
  const unoBase = new three.Mesh(
    new three.CylinderGeometry(0.22, 0.42, 0.72, 12),
    mats.darkWoodMat,
  );
  unoBase.position.set(ux, fY + 0.36, uz);
  parent.add(unoBase);
  const unoRim = new three.Mesh(
    new three.CylinderGeometry(1.06, 1.06, 0.08, 22),
    mats.woodTrimMat,
  );
  unoRim.position.set(ux, fY + 0.74, uz);
  unoRim.castShadow = true;
  parent.add(unoRim);
  const unoFelt = new three.Mesh(
    new three.CylinderGeometry(0.94, 0.94, 0.025, 22),
    new three.MeshLambertMaterial({ color: "#15803D" }),
  );
  unoFelt.position.set(ux, fY + 0.785, uz);
  parent.add(unoFelt);

  // UNO Card Deck + Vibrant Color Cards on table
  const deckBox = new three.Mesh(
    new three.BoxGeometry(0.18, 0.09, 0.26),
    new three.MeshLambertMaterial({ color: "#18181B" }),
  );
  deckBox.position.set(ux - 0.16, fY + 0.84, uz);
  parent.add(deckBox);
  const cardColors = ["#EF4444", "#FACC15", "#22C55E", "#3B82F6"] as const;
  const cardGeo = new three.BoxGeometry(0.14, 0.015, 0.21);
  cardColors.forEach((col, i) => {
    const c = new three.Mesh(cardGeo, new three.MeshLambertMaterial({ color: col }));
    const ang = (i * Math.PI) / 2 + 0.3;
    c.position.set(ux + 0.14 + Math.cos(ang) * 0.16, fY + 0.805 + i * 0.004, uz + Math.sin(ang) * 0.16);
    c.rotation.y = ang;
    parent.add(c);
  });

  // 4 Colorful Stools around UNO Table
  const stoolLegGeo = new three.CylinderGeometry(0.05, 0.09, 0.44, 8);
  const stoolSeatGeo = new three.CylinderGeometry(0.24, 0.22, 0.08, 12);
  cardColors.forEach((col, i) => {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const sx = ux + Math.cos(ang) * 1.28;
    const sz = uz + Math.sin(ang) * 1.28;
    const leg = new three.Mesh(stoolLegGeo, mats.darkWoodMat);
    leg.position.set(sx, fY + 0.22, sz);
    parent.add(leg);
    const seat = new three.Mesh(stoolSeatGeo, new three.MeshLambertMaterial({ color: col }));
    seat.position.set(sx, fY + 0.46, sz);
    parent.add(seat);
  });

  const unoProxy = proxyKit.create("interactKind", "zone", "interactId", "playroom-uno", 2.5, 1.5, 2.5, ux, fY + 0.75, uz);
  parent.add(unoProxy);
  interactables.push(unoProxy);

  // 4. TIC-TAC-TOE TABLE (South Playroom: walnut board + 3x3 inlaid grid + 3D X & O tokens)
  const tx = to3dX(TTT_TABLE_POS.x);
  const tz = to3dZ(TTT_TABLE_POS.y);
  const tttPed = new three.Mesh(new three.BoxGeometry(0.32, 0.7, 0.32), mats.darkWoodMat);
  tttPed.position.set(tx, fY + 0.35, tz);
  parent.add(tttPed);
  const tttTop = new three.Mesh(new three.BoxGeometry(1.52, 0.08, 1.52), mats.woodTrimMat);
  tttTop.position.set(tx, fY + 0.73, tz);
  tttTop.castShadow = true;
  parent.add(tttTop);

  // 3x3 Inlaid Grid Lines
  const gridMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  for (const offset of [-0.22, 0.22]) {
    const barX = new three.Mesh(new three.BoxGeometry(1.18, 0.02, 0.035), gridMat);
    barX.position.set(tx, fY + 0.78, tz + offset);
    parent.add(barX);
    const barZ = new three.Mesh(new three.BoxGeometry(0.035, 0.02, 1.18), gridMat);
    barZ.position.set(tx + offset, fY + 0.78, tz);
    parent.add(barZ);
  }
  // Decorative 3D X & O Pieces on tabletop
  const xMat = new three.MeshStandardMaterial({ color: "#EF4444", roughness: 0.4 });
  const oMat = new three.MeshStandardMaterial({ color: "#3B82F6", roughness: 0.4 });
  for (const [ox, oz] of [[-0.4, -0.4], [0, 0]] as const) {
    for (const rot of [Math.PI / 4, -Math.PI / 4]) {
      const bar = new three.Mesh(new three.BoxGeometry(0.24, 0.045, 0.06), xMat);
      bar.position.set(tx + ox, fY + 0.8, tz + oz);
      bar.rotation.y = rot;
      parent.add(bar);
    }
  }
  for (const [ox, oz] of [[0.4, -0.4], [-0.4, 0.4]] as const) {
    const ring = new three.Mesh(new three.TorusGeometry(0.1, 0.03, 7, 14), oMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(tx + ox, fY + 0.8, tz + oz);
    parent.add(ring);
  }
  // Two opposing chairs
  for (const sx of [-1.05, 1.05]) {
    const cSeat = new three.Mesh(new three.BoxGeometry(0.5, 0.44, 0.52), mats.darkWoodMat);
    cSeat.position.set(tx + sx, fY + 0.22, tz);
    parent.add(cSeat);
  }

  const tttProxy = proxyKit.create("interactKind", "zone", "interactId", "playroom-ttt", 2.2, 1.4, 2.2, tx, fY + 0.75, tz);
  parent.add(tttProxy);
  interactables.push(tttProxy);

  // 5. Retro Arcade Cabinet & Beanbag Accent along East Playroom Wall
  const arcX = eastX - 0.58;
  const arcZ = northZ + 1.25;
  const arcBody = new three.Mesh(
    new three.BoxGeometry(0.75, 1.85, 0.82),
    new three.MeshLambertMaterial({ color: "#312E81" }),
  );
  arcBody.position.set(arcX, fY + 0.925, arcZ);
  arcBody.castShadow = true;
  balancedDetailGroup.add(arcBody);
  const arcScreen = new three.Mesh(
    new three.PlaneGeometry(0.54, 0.42),
    new three.MeshBasicMaterial({ color: "#38BDF8" }),
  );
  arcScreen.rotation.y = -Math.PI * 0.5;
  arcScreen.position.set(arcX - 0.385, fY + 1.26, arcZ);
  balancedDetailGroup.add(arcScreen);

  const bean = new three.Mesh(
    new three.SphereGeometry(0.48, 12, 9),
    new three.MeshLambertMaterial({ color: "#F59E0B" }),
  );
  bean.scale.set(1.1, 0.62, 1.1);
  bean.position.set(eastX - 0.72, fY + 0.28, southZ - 0.88);
  balancedDetailGroup.add(bean);

  return { interactables };
}
