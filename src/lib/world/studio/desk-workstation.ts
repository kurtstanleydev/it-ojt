import type * as THREE from "three";
import { getMemberAccentColor, OFFICE_FLOOR_Y } from "@/lib/world/layout";
import {
  getDeskScreenMaterial,
  getDeskStatusMaterial,
  type DeskSharedKit,
} from "@/lib/world/studio/desk-kit";
import { to3dX, to3dZ } from "@/lib/world/studio/room-types";
import { createDeskNameplateTexture } from "@/lib/world/three-textures";
import { makeFaceBox } from "@/lib/world/three-utils";
import type { WorldDeskSlot, WorldMemberSnapshot } from "@/lib/world/types";

export interface DeskWorkstationBuildResult {
  deskScreens: THREE.Mesh[];
  statusBar: THREE.Mesh;
  highlightRing: THREE.Mesh | null;
  hitProxy: THREE.Mesh | null;
  trophyStar: THREE.Object3D | null;
}

function buildErgonomicChair(
  three: typeof THREE,
  kit: DeskSharedKit,
  tier: number,
): THREE.Group {
  const chair = new three.Group();
  chair.position.set(0, 0, 0.94);
  for (let s = 0; s < 3; s += 1) {
    const star = new three.Mesh(kit.starArmGeo, kit.steelMat);
    star.position.y = 0.08;
    star.rotation.y = (Math.PI * s) / 3;
    chair.add(star);
  }
  for (let w = 0; w < 5; w += 1) {
    const wa = (Math.PI * 2 * w) / 5;
    const wheel = new three.Mesh(kit.wheelGeo, kit.bezelMat);
    wheel.position.set(Math.cos(wa) * 0.26, 0.036, Math.sin(wa) * 0.26);
    wheel.rotation.z = Math.PI / 2;
    chair.add(wheel);
  }
  const baseStem = new three.Mesh(kit.stemGeo, kit.steelMat);
  baseStem.position.y = 0.24;
  chair.add(baseStem);
  const seat = new three.Mesh(kit.seatGeo, kit.chairMat);
  seat.position.y = 0.45;
  seat.castShadow = true;
  chair.add(seat);
  const back = new three.Mesh(kit.backGeo, kit.chairMat);
  back.position.set(0, 0.77, 0.28);
  back.rotation.x = 0.08;
  back.castShadow = true;
  chair.add(back);
  const lumbar = new three.Mesh(kit.lumbarGeo, kit.chairTrimMat);
  lumbar.position.set(0, 0.68, 0.24);
  chair.add(lumbar);
  for (const ax of [-0.34, 0.34]) {
    const post = new three.Mesh(kit.chairArmPostGeo, kit.steelMat);
    post.position.set(ax, 0.54, 0.06);
    chair.add(post);
    const arm = new three.Mesh(kit.chairArmPadGeo, kit.bezelMat);
    arm.position.set(ax, 0.64, 0.04);
    chair.add(arm);
  }
  if (tier >= 3) {
    const headrest = new three.Mesh(kit.headrestGeo, kit.chairTrimMat);
    headrest.position.set(0, 1.15, 0.3);
    chair.add(headrest);
  }
  return chair;
}

function buildDeskTierGear(
  three: typeof THREE,
  kit: DeskSharedKit,
  group: THREE.Group,
  balancedDetailGroup: THREE.Group,
  highDetailGroup: THREE.Group,
  cx: number,
  cz: number,
  tier: number,
  screenMat: THREE.Material,
): { deskScreens: THREE.Mesh[]; trophyStar: THREE.Object3D | null } {
  const deskScreens: THREE.Mesh[] = [];
  let trophyStar: THREE.Object3D | null = null;

  if (tier === 0) {
    const lapBase = new three.Mesh(kit.lapBaseGeo, kit.silverMat);
    lapBase.position.set(0, 0.828, 0.08);
    group.add(lapBase);
    const lapLid = new three.Mesh(kit.lapLidGeo, kit.bezelMat);
    lapLid.position.set(0, 1.05, -0.17);
    lapLid.rotation.x = -0.16;
    lapLid.castShadow = true;
    group.add(lapLid);
    const lapScreen = new three.Mesh(kit.lapScrGeo, screenMat);
    lapScreen.position.set(0, 1.05, -0.145);
    lapScreen.rotation.x = -0.16;
    group.add(lapScreen);
    deskScreens.push(lapScreen);
    return { deskScreens, trophyStar };
  }

  if (tier === 1) {
    const sBase = new three.Mesh(kit.standBaseGeo, kit.steelMat);
    sBase.position.set(0, 0.822, -0.28);
    group.add(sBase);
    const sNeck = new three.Mesh(kit.standNeckGeo, kit.steelMat);
    sNeck.position.set(0, 0.99, -0.32);
    sNeck.rotation.x = 0.12;
    group.add(sNeck);
    const mon = new three.Mesh(kit.mon1Geo, kit.bezelMat);
    mon.position.set(0, 1.26, -0.26);
    mon.castShadow = true;
    group.add(mon);
    const scr = new three.Mesh(kit.scr1Geo, screenMat);
    scr.position.set(0, 1.26, -0.228);
    group.add(scr);
    deskScreens.push(scr);
    const kb = new three.Mesh(kit.kbBaseGeo, kit.bezelMat);
    kb.position.set(-0.04, 0.828, 0.17);
    group.add(kb);
    const keys = new three.Mesh(kit.kbKeysGeo, kit.keycapMat);
    keys.position.set(-0.04, 0.85, 0.17);
    group.add(keys);
    const mug = new three.Mesh(kit.mugGeo, kit.mugMat);
    mug.position.set(0.95, 0.895, 0.08);
    group.add(mug);
    const mugH = new three.Mesh(kit.mugHandleGeo, kit.mugMat);
    mugH.rotation.z = -Math.PI / 2;
    mugH.position.set(1.03, 0.895, 0.08);
    group.add(mugH);
    return { deskScreens, trophyStar };
  }

  if (tier >= 3) {
    // Tier 3-4: Curved 3-Segment Ultrawide + Vertical Portrait Coding Monitor!
    const uwCenter = new three.Group();
    uwCenter.position.set(-0.22, 1.26, -0.28);
    const uwMid = new three.Mesh(kit.uwCenterGeo, kit.bezelMat);
    uwMid.castShadow = true;
    uwCenter.add(uwMid);
    const uwMidScr = new three.Mesh(kit.uwCenterScrGeo, screenMat);
    uwMidScr.position.z = 0.032;
    uwCenter.add(uwMidScr);
    deskScreens.push(uwMidScr);
    for (const side of [-1, 1] as const) {
      const wing = new three.Group();
      wing.position.set(side * 0.68, 0, 0.08);
      wing.rotation.y = -side * 0.28;
      const wm = new three.Mesh(kit.uwWingGeo, kit.bezelMat);
      wm.castShadow = true;
      wing.add(wm);
      const ws = new three.Mesh(kit.uwWingScrGeo, screenMat);
      ws.position.z = 0.032;
      wing.add(ws);
      deskScreens.push(ws);
      uwCenter.add(wing);
    }
    group.add(uwCenter);

    const vertGrp = new three.Group();
    vertGrp.position.set(0.88, 1.3, -0.2);
    vertGrp.rotation.y = -0.34;
    const vm = new three.Mesh(kit.vertMonGeo, kit.bezelMat);
    vm.castShadow = true;
    vertGrp.add(vm);
    const vs = new three.Mesh(kit.vertScrGeo, screenMat);
    vs.position.z = 0.031;
    vertGrp.add(vs);
    deskScreens.push(vs);
    group.add(vertGrp);

    const underGlow = new three.Mesh(kit.underGlowGeo, kit.rgbMat);
    underGlow.position.set(cx, OFFICE_FLOOR_Y + 0.68, cz - 0.56);
    highDetailGroup.add(underGlow);
  } else {
    for (const [mx, rotY] of [
      [-0.58, 0.2],
      [0.58, -0.2],
    ] as const) {
      const monGrp = new three.Group();
      monGrp.position.set(mx, 1.26, -0.24);
      monGrp.rotation.y = rotY;
      const m = new three.Mesh(kit.mon2Geo, kit.bezelMat);
      m.castShadow = true;
      monGrp.add(m);
      const s = new three.Mesh(kit.scr2Geo, screenMat);
      s.position.z = 0.032;
      monGrp.add(s);
      deskScreens.push(s);
      group.add(monGrp);
    }
  }

  const sBase = new three.Mesh(kit.standBaseGeo, kit.steelMat);
  sBase.position.set(0, 0.822, -0.32);
  group.add(sBase);
  const sNeck = new three.Mesh(kit.standNeckGeo, kit.steelMat);
  sNeck.position.set(0, 1.0, -0.34);
  group.add(sNeck);

  const kb = new three.Mesh(kit.kbBaseGeo, kit.bezelMat);
  kb.position.set(-0.08, 0.828, 0.18);
  group.add(kb);
  const keys = new three.Mesh(kit.kbKeysGeo, kit.keycapMat);
  keys.position.set(-0.08, 0.85, 0.18);
  group.add(keys);

  // Articulated banker's desk lamp
  const lBase = new three.Mesh(kit.lampBaseGeo, kit.legMat);
  lBase.position.set(-1.14, 0.825, -0.32);
  group.add(lBase);
  const lStem = new three.Mesh(kit.lampStemGeo, kit.steelMat);
  lStem.position.set(-1.16, 0.98, -0.35);
  lStem.rotation.z = -0.18;
  group.add(lStem);
  const lArm = new three.Mesh(kit.lampArmGeo, kit.steelMat);
  lArm.position.set(-1.08, 1.18, -0.28);
  lArm.rotation.z = -0.65;
  group.add(lArm);
  const lampShade = new three.Mesh(kit.lampShadeGeo, kit.lampShadeMat);
  lampShade.position.set(-1.0, 1.22, -0.24);
  lampShade.rotation.z = 0.25;
  group.add(lampShade);

  // Balanced/High detail: under-desk RGB PC tower + cable management tray!
  const tower = new three.Mesh(kit.pcTowerGeo, kit.bezelMat);
  tower.position.set(cx + 0.94, OFFICE_FLOOR_Y + 0.32, cz - 0.12);
  tower.castShadow = true;
  balancedDetailGroup.add(tower);
  const rgb = new three.Mesh(kit.pcRgbGeo, kit.rgbMat);
  rgb.position.set(cx + 0.94, OFFICE_FLOOR_Y + 0.32, cz + 0.2);
  balancedDetailGroup.add(rgb);
  const cableTray = new three.Mesh(kit.cableTrayGeo, kit.steelMat);
  cableTray.position.set(cx, OFFICE_FLOOR_Y + 0.62, cz - 0.45);
  highDetailGroup.add(cableTray);

  if (tier >= 3) {
    const pot = new three.Mesh(kit.potGeo, kit.potMat);
    pot.position.set(-1.08, 0.89, 0.24);
    group.add(pot);
    // Sculpted multi-leaf potted succulent
    for (const [lx, ly, lz, sc] of [
      [-1.08, 1.04, 0.24, 1.0],
      [-1.16, 1.0, 0.2, 0.82],
      [-1.0, 1.0, 0.28, 0.82],
      [-1.08, 1.0, 0.16, 0.78],
    ] as const) {
      const lf = new three.Mesh(kit.leafGeo, lx === -1.08 ? kit.plantMat : kit.plantDarkMat);
      lf.scale.setScalar(sc);
      lf.position.set(lx, ly, lz);
      group.add(lf);
    }
  }

  if (tier === 4) {
    // Sculpted 486h Golden Championship Cup + orbiting top star!
    const tGrp = new three.Group();
    tGrp.position.set(1.08, 0.85, 0.14);
    const tBase = new three.Mesh(kit.trophyBaseGeo, kit.bezelMat);
    tBase.position.y = 0.04;
    tGrp.add(tBase);
    const tCup = new three.Mesh(kit.trophyCupGeo, kit.goldMat);
    tCup.position.y = 0.18;
    tCup.castShadow = true;
    tGrp.add(tCup);
    const tStar = new three.Mesh(kit.trophyStarGeo, kit.goldMat);
    tStar.position.y = 0.38;
    tGrp.add(tStar);
    group.add(tGrp);
    trophyStar = tStar;
  }

  return { deskScreens, trophyStar };
}

export function buildDeskWorkstation(
  three: typeof THREE,
  kit: DeskSharedKit,
  parent: THREE.Object3D,
  balancedDetailGroup: THREE.Group,
  highDetailGroup: THREE.Group,
  desk: WorldDeskSlot,
  member: WorldMemberSnapshot | null,
): DeskWorkstationBuildResult {
  const tier = member?.deskTier ?? 0;
  const cx = to3dX(desk.x + desk.w * 0.5);
  const cz = to3dZ(desk.y + desk.h * 0.5);

  const group = new three.Group();
  group.position.set(cx, OFFICE_FLOOR_Y, cz);

  // Chamfered oak desktop + warm underside apron & rear cable tray
  const top = new three.Mesh(kit.topGeo, kit.oakMat);
  top.position.y = 0.765;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  const apron = new three.Mesh(kit.apronGeo, kit.oakTrimMat);
  apron.position.y = 0.7;
  group.add(apron);

  // Sleek rear acoustic felt privacy/cable divider + brass desk clips
  const privacyPanel = new three.Mesh(kit.privacyPanelGeo, kit.acousticFeltMat);
  privacyPanel.position.set(0, 0.96, -0.605);
  privacyPanel.castShadow = true;
  group.add(privacyPanel);
  for (const clipX of [-0.9, 0.9]) {
    const clip = new three.Mesh(kit.privacyClipGeo, kit.clipBrassMat);
    clip.position.set(clipX, 0.79, -0.605);
    group.add(clip);
  }

  // Live shift-status accent strip on front-left desk apron + numbered station nameplate
  const statusBar = new three.Mesh(
    kit.statusBarGeo,
    getDeskStatusMaterial(kit, member?.shiftStatus),
  );
  statusBar.position.set(-0.82, 0.765, 0.635);
  group.add(statusBar);

  const stationNum = String(desk.index + 1).padStart(2, "0");
  const plateTex = createDeskNameplateTexture(
    three,
    stationNum,
    member ? member.firstName : "OPEN",
    member ? getMemberAccentColor(member.id) : "#64748B",
  );
  const nameplate = makeFaceBox(
    three,
    0.52,
    0.16,
    0.05,
    new three.MeshLambertMaterial({ map: plateTex }),
    kit.oakTrimMat,
    4,
  );
  nameplate.position.set(0.88, 0.875, 0.49);
  nameplate.rotation.x = -0.22;
  group.add(nameplate);

  for (const [lx, lz, tilt] of kit.legOffsets) {
    const leg = new three.Mesh(kit.legGeo, kit.legMat);
    leg.position.set(lx, 0.365, lz);
    leg.rotation.z = tilt;
    leg.castShadow = true;
    group.add(leg);
  }
  for (const sx of [-1.2, 1.2]) {
    const brace = new three.Mesh(kit.legCrossGeo, kit.legMat);
    brace.position.set(sx, 0.2, 0);
    group.add(brace);
  }

  // Desk mat & sculpted wireless mouse
  const pad = new three.Mesh(kit.padGeo, kit.padMat);
  pad.position.set(0.06, 0.816, 0.18);
  group.add(pad);
  const mouse = new three.Mesh(kit.mouseGeo, kit.mouseMat);
  mouse.scale.set(0.84, 0.52, 1.3);
  mouse.position.set(0.54, 0.834, 0.19);
  group.add(mouse);

  // Upgraded 5-Star Ergonomic Office Chair + Tiered Workstation Hardware
  group.add(buildErgonomicChair(three, kit, tier));
  const { deskScreens, trophyStar } = buildDeskTierGear(
    three,
    kit,
    group,
    balancedDetailGroup,
    highDetailGroup,
    cx,
    cz,
    tier,
    getDeskScreenMaterial(kit, member?.shiftStatus),
  );

  let highlightRing: THREE.Mesh | null = null;
  let hitProxy: THREE.Mesh | null = null;
  if (member) {
    const ring = new three.Mesh(
      kit.ringGeo,
      new three.MeshBasicMaterial({
        color: "#FACC15",
        transparent: true,
        opacity: 0,
        side: three.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.025, 0.25);
    group.add(ring);
    highlightRing = ring;

    hitProxy = kit.proxyKit.create(
      "interactKind",
      "desk",
      "interactId",
      member.id,
      3.0,
      1.7,
      2.2,
      cx,
      OFFICE_FLOOR_Y + 0.85,
      cz + 0.25,
    );
    parent.add(hitProxy);
  }

  parent.add(group);
  return { deskScreens, statusBar, highlightRing, hitProxy, trophyStar };
}
