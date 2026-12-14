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
import {
  PLAYROOM_ARCADE_POS,
  PLAYROOM_ARCADE_SIZE,
  PLAYROOM_ARCH_NORTH_Y,
  PLAYROOM_ARCH_SOUTH_Y,
  PLAYROOM_BEANBAG_POS,
  PLAYROOM_BEANBAG_RADIUS,
  PLAYROOM_EAST_WALL_THICKNESS,
  PLAYROOM_NORTH_WALL_DEPTH,
  PLAYROOM_SOUTH_RAIL_DEPTH,
  PLAYROOM_TTT_CHAIR_OFFSET_Y,
  PLAYROOM_TTT_CHAIR_SIZE,
  PLAYROOM_TTT_TABLE_SIZE,
  PLAYROOM_UNO_STOOL_ANGLES,
  PLAYROOM_UNO_STOOL_OFFSET,
  PLAYROOM_UNO_STOOL_RADIUS,
  PLAYROOM_UNO_TABLE_RADIUS,
} from "@/lib/world/studio/playroom-layout";
import type { StudioZoneSharedMaterials } from "@/lib/world/studio/studio-zones";
import { SCALE_3D, to3dX, to3dZ } from "@/lib/world/studio/room-types";
import {
  createHoneyOakTexture,
  createShopBoardTexture,
  createStudioCarpetTexture,
  makeCanvasTexture,
} from "@/lib/world/three-textures";
import { createHitProxyKit, makeFrontSignBox } from "@/lib/world/three-utils";

export interface PlayroomZoneHandles {
  interactables: THREE.Object3D[];
}

function createUnoTableFeltTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    512,
    (ctx) => {
      const c = 256;
      const grad = ctx.createRadialGradient(c, c, 28, c, c, 256);
      grad.addColorStop(0, "#16804A");
      grad.addColorStop(0.62, "#106039");
      grad.addColorStop(1, "#0A3F26");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle outer stitched table rings
      ctx.strokeStyle = "rgba(253, 224, 71, 0.34)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(c, c, 230, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(c, c, 214, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4-color UNO tabletop directional ring
      const segColors = ["#E52521", "#F5B700", "#2EA043", "#0072CE"] as const;
      segColors.forEach((col, i) => {
        const a0 = i * (Math.PI / 2) + 0.14;
        const a1 = (i + 1) * (Math.PI / 2) - 0.14;
        ctx.strokeStyle = col;
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(c, c, 152, a0, a1);
        ctx.stroke();
      });

      // Center tilted UNO oval emblem
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(-0.42);
      ctx.fillStyle = "#C81E1E";
      ctx.strokeStyle = "#F8FAFC";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 92, 60, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = "900 54px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 9;
      ctx.strokeStyle = "#18181B";
      ctx.strokeText("UNO", 0, 3);
      ctx.fillStyle = "#FACC15";
      ctx.fillText("UNO", 0, 3);
      ctx.restore();
    },
    { anisotropy },
  );
}

/**
 * Builds the attached East Playroom Wing of the overhauled OJT Studio:
 * - Matching elevated Honey-Oak deck & sunlit glass perimeter walls + terracotta eaves
 * - Direct open archway from OJT Studio with glowing "PLAYROOM" marquee
 * - Interactive 3D UNO Card Table (4 stools, canvas-painted UNO felt, deck + fanned UNO cards)
 * - Interactive 3D Tic-Tac-Toe Lounge Table (inlaid 3x3 board + 3D X/O pieces + N/S chairs)
 * - Retro arcade cabinet & cozy gaming beanbag aligned 1:1 with `buildPlayroomHitboxes()`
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

  // 2. Architectural Walls, Glass Panes & Terracotta Roof Trim (1:1 with playroom-layout.ts)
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

  const northDepth3d = PLAYROOM_NORTH_WALL_DEPTH * SCALE_3D;
  const eastThick3d = PLAYROOM_EAST_WALL_THICKNESS * SCALE_3D;
  const southDepth3d = PLAYROOM_SOUTH_RAIL_DEPTH * SCALE_3D;
  const northSpanW = w + eastThick3d;
  const northSpanCx = to3dX((PLAYROOM_LEFT + PLAYROOM_RIGHT + PLAYROOM_EAST_WALL_THICKNESS) * 0.5);
  const northWallZ = to3dZ(PLAYROOM_TOP - PLAYROOM_NORTH_WALL_DEPTH * 0.5);
  const eastWallX = to3dX(PLAYROOM_RIGHT + PLAYROOM_EAST_WALL_THICKNESS * 0.5);

  // North solid-accent wall
  const northLower = new three.Mesh(
    new three.BoxGeometry(northSpanW, 1.05, northDepth3d),
    sageMat,
  );
  northLower.position.set(northSpanCx, fY + 0.525, northWallZ);
  northLower.castShadow = true;
  parent.add(northLower);
  const northUpper = new three.Mesh(
    new three.BoxGeometry(northSpanW, wallH - 1.05, northDepth3d),
    creamMat,
  );
  northUpper.position.set(northSpanCx, fY + 1.05 + (wallH - 1.05) * 0.5, northWallZ);
  northUpper.castShadow = true;
  parent.add(northUpper);

  // East panoramic glass wall + wainscot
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

  // South low architectural balustrade
  const southRail = new three.Mesh(
    new three.BoxGeometry(northSpanW, 0.56, southDepth3d),
    mats.woodTrimMat,
  );
  southRail.position.set(northSpanCx, fY + 0.28, to3dZ(PLAYROOM_BOTTOM + 4));
  southRail.castShadow = true;
  parent.add(southRail);

  // Terracotta Eave Beams framing the Playroom Wing
  const eaveN = new three.Mesh(new three.BoxGeometry(w + 0.9, 0.24, 0.85), roofMat);
  eaveN.position.set(cx, fY + wallH + 0.12, northZ - 0.12);
  parent.add(eaveN);
  const eaveE = new three.Mesh(new three.BoxGeometry(0.85, 0.24, d + 0.6), roofMat);
  eaveE.position.set(eastWallX, fY + wallH + 0.12, cz);
  parent.add(eaveE);

  // Playroom Archway Overhead Signboard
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

  // Warm Studio Archway Accent Posts framing the East Studio doorway
  for (const ay of [PLAYROOM_ARCH_NORTH_Y, PLAYROOM_ARCH_SOUTH_Y]) {
    const post = new three.Mesh(new three.BoxGeometry(0.22, 2.7, 0.22), mats.woodTrimMat);
    post.position.set(westX + 0.14, fY + 1.35, to3dZ(ay));
    post.castShadow = true;
    parent.add(post);
  }
  const archSpanD = (PLAYROOM_ARCH_SOUTH_Y - PLAYROOM_ARCH_NORTH_Y) * SCALE_3D + 0.22;
  const archLintel = new three.Mesh(
    new three.BoxGeometry(0.28, 0.26, archSpanD),
    mats.woodTrimMat,
  );
  archLintel.position.set(
    westX + 0.14,
    fY + 2.68,
    to3dZ((PLAYROOM_ARCH_NORTH_Y + PLAYROOM_ARCH_SOUTH_Y) * 0.5),
  );
  parent.add(archLintel);

  // 3. UNO CARD TABLE (North Playroom: 4 stools, canvas-painted UNO felt, stacked deck + fanned cards)
  const ux = to3dX(UNO_TABLE_POS.x);
  const uz = to3dZ(UNO_TABLE_POS.y);
  const unoRimR = Math.min(0.98, PLAYROOM_UNO_TABLE_RADIUS * SCALE_3D);
  const unoBase = new three.Mesh(
    new three.CylinderGeometry(0.22, 0.42, 0.72, 12),
    mats.darkWoodMat,
  );
  unoBase.position.set(ux, fY + 0.36, uz);
  parent.add(unoBase);
  const unoRim = new three.Mesh(
    new three.CylinderGeometry(unoRimR, unoRimR, 0.08, 26),
    mats.woodTrimMat,
  );
  unoRim.position.set(ux, fY + 0.74, uz);
  unoRim.castShadow = true;
  parent.add(unoRim);

  const unoFeltTex = createUnoTableFeltTexture(three, anisotropy);
  const feltSideMat = new three.MeshLambertMaterial({ color: "#0F5132" });
  const unoFelt = new three.Mesh(
    new three.CylinderGeometry(unoRimR - 0.09, unoRimR - 0.09, 0.025, 26),
    [feltSideMat, new three.MeshLambertMaterial({ map: unoFeltTex }), feltSideMat],
  );
  unoFelt.position.set(ux, fY + 0.785, uz);
  parent.add(unoFelt);

  // UNO Card Draw Stack + Fanned Color Discard Cards
  const deckBox = new three.Mesh(
    new three.BoxGeometry(0.18, 0.09, 0.26),
    new three.MeshLambertMaterial({ color: "#18181B" }),
  );
  deckBox.position.set(ux - 0.24, fY + 0.84, uz - 0.12);
  deckBox.rotation.y = 0.22;
  parent.add(deckBox);
  const cardColors = ["#E52521", "#F5B700", "#2EA043", "#0072CE"] as const;
  const cardGeo = new three.BoxGeometry(0.14, 0.015, 0.21);
  cardColors.forEach((col, i) => {
    const c = new three.Mesh(cardGeo, new three.MeshLambertMaterial({ color: col }));
    const ang = (i * Math.PI) / 2 + 0.35;
    c.position.set(
      ux + 0.14 + Math.cos(ang) * 0.14,
      fY + 0.805 + i * 0.004,
      uz + 0.04 + Math.sin(ang) * 0.14,
    );
    c.rotation.y = ang;
    parent.add(c);
  });

  // 4 Colorful Stools around UNO Table (1:1 with PLAYROOM_UNO_STOOL_OFFSET & PLAYROOM_UNO_STOOL_RADIUS)
  const stoolSeatR = Math.min(0.23, PLAYROOM_UNO_STOOL_RADIUS * SCALE_3D);
  const stoolLegGeo = new three.CylinderGeometry(0.05, 0.09, 0.44, 8);
  const stoolSeatGeo = new three.CylinderGeometry(stoolSeatR, stoolSeatR - 0.02, 0.08, 14);
  PLAYROOM_UNO_STOOL_ANGLES.forEach((ang, i) => {
    const sx = to3dX(UNO_TABLE_POS.x + Math.cos(ang) * PLAYROOM_UNO_STOOL_OFFSET);
    const sz = to3dZ(UNO_TABLE_POS.y + Math.sin(ang) * PLAYROOM_UNO_STOOL_OFFSET);
    const leg = new three.Mesh(stoolLegGeo, mats.darkWoodMat);
    leg.position.set(sx, fY + 0.22, sz);
    parent.add(leg);
    const seat = new three.Mesh(
      stoolSeatGeo,
      new three.MeshLambertMaterial({ color: cardColors[i % cardColors.length]! }),
    );
    seat.position.set(sx, fY + 0.46, sz);
    parent.add(seat);
  });

  const unoProxy = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "playroom-uno",
    2.5,
    1.5,
    2.5,
    ux,
    fY + 0.75,
    uz,
  );
  parent.add(unoProxy);
  interactables.push(unoProxy);

  // 4. TIC-TAC-TOE TABLE (South Playroom: walnut board + 3x3 inlaid grid + 3D X & O tokens + N/S chairs)
  const tx = to3dX(TTT_TABLE_POS.x);
  const tz = to3dZ(TTT_TABLE_POS.y);
  const tttSize3d = Math.min(1.44, PLAYROOM_TTT_TABLE_SIZE * SCALE_3D);
  const tttPed = new three.Mesh(new three.BoxGeometry(0.32, 0.7, 0.32), mats.darkWoodMat);
  tttPed.position.set(tx, fY + 0.35, tz);
  parent.add(tttPed);
  const tttTop = new three.Mesh(new three.BoxGeometry(tttSize3d, 0.08, tttSize3d), mats.woodTrimMat);
  tttTop.position.set(tx, fY + 0.73, tz);
  tttTop.castShadow = true;
  parent.add(tttTop);

  // 3x3 Inlaid Grid Lines
  const gridMat = new three.MeshLambertMaterial({ color: "#1E293B" });
  for (const offset of [-0.21, 0.21]) {
    const barX = new three.Mesh(new three.BoxGeometry(1.12, 0.02, 0.035), gridMat);
    barX.position.set(tx, fY + 0.78, tz + offset);
    parent.add(barX);
    const barZ = new three.Mesh(new three.BoxGeometry(0.035, 0.02, 1.12), gridMat);
    barZ.position.set(tx + offset, fY + 0.78, tz);
    parent.add(barZ);
  }
  // Decorative 3D X & O Pieces on tabletop
  const xMat = new three.MeshStandardMaterial({ color: "#EF4444", roughness: 0.4 });
  const oMat = new three.MeshStandardMaterial({ color: "#3B82F6", roughness: 0.4 });
  for (const [ox, oz] of [
    [-0.38, -0.38],
    [0, 0],
  ] as const) {
    for (const rot of [Math.PI / 4, -Math.PI / 4]) {
      const bar = new three.Mesh(new three.BoxGeometry(0.24, 0.045, 0.06), xMat);
      bar.position.set(tx + ox, fY + 0.8, tz + oz);
      bar.rotation.y = rot;
      parent.add(bar);
    }
  }
  for (const [ox, oz] of [
    [0.38, -0.38],
    [-0.38, 0.38],
  ] as const) {
    const ring = new three.Mesh(new three.TorusGeometry(0.1, 0.03, 7, 14), oMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(tx + ox, fY + 0.8, tz + oz);
    parent.add(ring);
  }

  // Two opposing North & South lounge chairs (keeps West archway approach wide open)
  const chairW = PLAYROOM_TTT_CHAIR_SIZE.w * SCALE_3D;
  const chairD = PLAYROOM_TTT_CHAIR_SIZE.h * SCALE_3D;
  const chairSeatGeo = new three.BoxGeometry(chairW, 0.44, chairD);
  const chairBackGeo = new three.BoxGeometry(chairW, 0.38, 0.08);
  for (const dir of [-1, 1] as const) {
    const czChair = to3dZ(TTT_TABLE_POS.y + dir * PLAYROOM_TTT_CHAIR_OFFSET_Y);
    const cSeat = new three.Mesh(chairSeatGeo, mats.darkWoodMat);
    cSeat.position.set(tx, fY + 0.22, czChair);
    cSeat.castShadow = true;
    parent.add(cSeat);
    const cBack = new three.Mesh(chairBackGeo, mats.woodTrimMat);
    cBack.position.set(tx, fY + 0.62, czChair + dir * (chairD * 0.5 - 0.04));
    parent.add(cBack);
  }

  const tttProxy = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "playroom-ttt",
    2.2,
    1.4,
    2.2,
    tx,
    fY + 0.75,
    tz,
  );
  parent.add(tttProxy);
  interactables.push(tttProxy);

  // 5. Retro Arcade Cabinet & Beanbag Accent along East Playroom Wall (1:1 with playroom-layout.ts)
  const arcX = to3dX(PLAYROOM_ARCADE_POS.x);
  const arcZ = to3dZ(PLAYROOM_ARCADE_POS.y);
  const arcW = PLAYROOM_ARCADE_SIZE.w * SCALE_3D;
  const arcD = PLAYROOM_ARCADE_SIZE.h * SCALE_3D;
  const arcBody = new three.Mesh(
    new three.BoxGeometry(arcW, 1.85, arcD),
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
  arcScreen.position.set(arcX - arcW * 0.5 - 0.01, fY + 1.26, arcZ);
  balancedDetailGroup.add(arcScreen);

  const beanR = PLAYROOM_BEANBAG_RADIUS * SCALE_3D;
  const bean = new three.Mesh(
    new three.SphereGeometry(beanR, 12, 9),
    new three.MeshLambertMaterial({ color: "#F59E0B" }),
  );
  bean.scale.set(1, 0.62, 1);
  bean.position.set(to3dX(PLAYROOM_BEANBAG_POS.x), fY + 0.28, to3dZ(PLAYROOM_BEANBAG_POS.y));
  balancedDetailGroup.add(bean);

  return { interactables };
}
