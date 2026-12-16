import type * as THREE from "three";
import type { SavedWorldDeskStyle } from "@/lib/preferences/constants";
import { getMemberAccentColor, OFFICE_FLOOR_Y } from "@/lib/world/layout";
import {
  triggerDeskRigAnimation,
  triggerDeskStyleDeltaAnimation,
  type DeskAnimRig,
  type DeskAnimTriggerResult,
} from "@/lib/world/studio/desk-animations";
import {
  darkenHexColor,
  resolveWorldDeskStyle,
  type WorldDeskStyle,
} from "@/lib/world/studio/desk-catalog";
import {
  buildDeskCompanionProp,
  buildDeskLampProp,
} from "@/lib/world/studio/desk-custom-props";
import {
  getDeskScreenMaterial,
  getDeskStatusMaterial,
  type DeskSharedKit,
} from "@/lib/world/studio/desk-kit";
import { to3dX, to3dZ } from "@/lib/world/studio/room-types";
import { createDeskNameplateTexture } from "@/lib/world/three-textures";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type { WorldDeskSlot, WorldMemberSnapshot, WorldShiftStatus } from "@/lib/world/types";

export interface DeskCustomController {
  cx: number;
  cz: number;
  animRig: DeskAnimRig;
  applyStyle: (
    rawStyle: SavedWorldDeskStyle | null | undefined,
    shiftStatus: WorldShiftStatus,
  ) => DeskAnimTriggerResult | null;
  applyStatus: (shiftStatus: WorldShiftStatus) => void;
  boop: () => DeskAnimTriggerResult;
}

export interface DeskWorkstationBuildResult {
  deskScreens: THREE.Mesh[];
  statusBar: THREE.Mesh;
  highlightRing: THREE.Mesh | null;
  hitProxy: THREE.Mesh | null;
  trophyStar: THREE.Object3D | null;
  liveObjects: THREE.Object3D[];
  customController: DeskCustomController | null;
}

function buildErgonomicChair(
  three: typeof THREE,
  kit: DeskSharedKit,
  tier: number,
  chairMat: THREE.Material,
  chairTrimMat: THREE.Material,
  liveObjects: THREE.Object3D[],
  isCustomizable: boolean,
): { chair: THREE.Group; chairSwivel: THREE.Group } {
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
  const chairSwivel = new three.Group();
  const cushion = new three.Mesh(kit.chairCushionGeo, chairMat);
  cushion.castShadow = true;
  const trim = new three.Mesh(tier >= 3 ? kit.chairTrimTallGeo : kit.chairTrimGeo, chairTrimMat);
  chairSwivel.add(cushion, trim);
  chair.add(chairSwivel);
  if (isCustomizable) liveObjects.push(chairSwivel);
  return { chair, chairSwivel };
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
  rgbMat: THREE.MeshBasicMaterial,
  isCustomizable: boolean,
  liveObjects: THREE.Object3D[],
): { deskScreens: THREE.Mesh[]; trophyStar: THREE.Object3D | null } {
  const deskScreens: THREE.Mesh[] = [];
  let trophyStar: THREE.Object3D | null = null;

  if (tier === 0) {
    const lapBase = new three.Mesh(kit.lapBaseGeo, kit.silverMat);
    lapBase.position.set(0, 0.828, 0.08);
    const lapLid = new three.Mesh(kit.lapLidGeo, kit.bezelMat);
    lapLid.position.set(0, 1.05, -0.17); lapLid.rotation.x = -0.16; lapLid.castShadow = true;
    const lapScreen = new three.Mesh(kit.lapScrGeo, screenMat);
    lapScreen.position.set(0, 1.05, -0.145); lapScreen.rotation.x = -0.16;
    group.add(lapBase, lapLid, lapScreen);
    deskScreens.push(lapScreen);
    if (isCustomizable) {
      const underGlow = new three.Mesh(kit.underGlowGeo, rgbMat);
      underGlow.position.set(cx, OFFICE_FLOOR_Y + 0.68, cz - 0.56);
      highDetailGroup.add(underGlow); liveObjects.push(underGlow);
    }
    return { deskScreens, trophyStar };
  }

  if (tier === 1) {
    const sBase = new three.Mesh(kit.standBaseGeo, kit.steelMat); sBase.position.set(0, 0.822, -0.28);
    const sNeck = new three.Mesh(kit.standNeckGeo, kit.steelMat); sNeck.position.set(0, 0.99, -0.32); sNeck.rotation.x = 0.12;
    const mon = new three.Mesh(kit.mon1Geo, kit.bezelMat); mon.position.set(0, 1.26, -0.26); mon.castShadow = true;
    const scr = new three.Mesh(kit.scr1Geo, screenMat); scr.position.set(0, 1.26, -0.228);
    const kb = new three.Mesh(kit.kbBaseGeo, kit.bezelMat); kb.position.set(-0.04, 0.828, 0.17);
    const keys = new three.Mesh(kit.kbKeysGeo, kit.keycapMat); keys.position.set(-0.04, 0.85, 0.17);
    group.add(sBase, sNeck, mon, scr, kb, keys);
    deskScreens.push(scr);
    if (isCustomizable) {
      const underGlow = new three.Mesh(kit.underGlowGeo, rgbMat);
      underGlow.position.set(cx, OFFICE_FLOOR_Y + 0.68, cz - 0.56);
      highDetailGroup.add(underGlow); liveObjects.push(underGlow);
    }
    return { deskScreens, trophyStar };
  }

  if (tier >= 3) {
    const uwCenter = new three.Group(); uwCenter.position.set(-0.22, 1.26, -0.28);
    const uwMid = new three.Mesh(kit.uwCenterGeo, kit.bezelMat); uwMid.castShadow = true;
    const uwMidScr = new three.Mesh(kit.uwCenterScrGeo, screenMat); uwMidScr.position.z = 0.032;
    uwCenter.add(uwMid, uwMidScr); deskScreens.push(uwMidScr);
    for (const side of [-1, 1] as const) {
      const wing = new three.Group(); wing.position.set(side * 0.68, 0, 0.08); wing.rotation.y = -side * 0.28;
      const wm = new three.Mesh(kit.uwWingGeo, kit.bezelMat); wm.castShadow = true;
      const ws = new three.Mesh(kit.uwWingScrGeo, screenMat); ws.position.z = 0.032;
      wing.add(wm, ws); deskScreens.push(ws); uwCenter.add(wing);
    }
    const vertGrp = new three.Group(); vertGrp.position.set(0.88, 1.3, -0.2); vertGrp.rotation.y = -0.34;
    const vm = new three.Mesh(kit.vertMonGeo, kit.bezelMat); vm.castShadow = true;
    const vs = new three.Mesh(kit.vertScrGeo, screenMat); vs.position.z = 0.031;
    vertGrp.add(vm, vs); deskScreens.push(vs);
    group.add(uwCenter, vertGrp);
  } else {
    for (const [mx, rotY] of [[-0.58, 0.2], [0.58, -0.2]] as const) {
      const monGrp = new three.Group(); monGrp.position.set(mx, 1.26, -0.24); monGrp.rotation.y = rotY;
      const m = new three.Mesh(kit.mon2Geo, kit.bezelMat); m.castShadow = true;
      const s = new three.Mesh(kit.scr2Geo, screenMat); s.position.z = 0.032;
      monGrp.add(m, s); deskScreens.push(s); group.add(monGrp);
    }
  }

  const underGlow = new three.Mesh(kit.underGlowGeo, rgbMat);
  underGlow.position.set(cx, OFFICE_FLOOR_Y + 0.68, cz - 0.56);
  highDetailGroup.add(underGlow);
  if (isCustomizable) liveObjects.push(underGlow);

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

  const tower = new three.Mesh(kit.pcTowerGeo, kit.bezelMat);
  tower.position.set(cx + 0.94, OFFICE_FLOOR_Y + 0.32, cz - 0.12);
  tower.castShadow = true;
  balancedDetailGroup.add(tower);
  const rgb = new three.Mesh(kit.pcRgbGeo, rgbMat);
  rgb.position.set(cx + 0.94, OFFICE_FLOOR_Y + 0.32, cz + 0.2);
  balancedDetailGroup.add(rgb);
  if (isCustomizable) liveObjects.push(rgb);

  const cableTray = new three.Mesh(kit.cableTrayGeo, kit.steelMat);
  cableTray.position.set(cx, OFFICE_FLOOR_Y + 0.62, cz - 0.45);
  highDetailGroup.add(cableTray);

  if (tier === 4) {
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
  const isCustomizable = Boolean(member);
  const resolved: WorldDeskStyle = resolveWorldDeskStyle(member?.deskStyle, tier);
  const woodSet = kit.woodMatsByFinish[resolved.woodFinish];
  const liveObjects: THREE.Object3D[] = [];

  const chairMat = isCustomizable
    ? new three.MeshStandardMaterial({ color: resolved.chairColor, roughness: 0.8 })
    : kit.chairMat;
  const chairTrimMat = isCustomizable
    ? new three.MeshStandardMaterial({ color: darkenHexColor(resolved.chairColor, 0.8), roughness: 0.75 })
    : kit.chairTrimMat;
  const padMat = isCustomizable
    ? new three.MeshLambertMaterial({ color: resolved.matColor })
    : kit.padMat;
  const feltMat = isCustomizable
    ? new three.MeshLambertMaterial({ color: darkenHexColor(resolved.matColor, 0.88) })
    : kit.acousticFeltMat;
  const rgbMat = isCustomizable
    ? new three.MeshBasicMaterial({ color: resolved.rgbColor })
    : kit.rgbMat;

  const cx = to3dX(desk.x + desk.w * 0.5);
  const cz = to3dZ(desk.y + desk.h * 0.5);

  const group = new three.Group();
  group.position.set(cx, OFFICE_FLOOR_Y, cz);

  const top = new three.Mesh(kit.topGeo, woodSet.top);
  top.position.y = 0.765;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  const apron = new three.Mesh(kit.apronGeo, woodSet.trim);
  apron.position.y = 0.7;
  group.add(apron);

  const privacyPanel = new three.Mesh(kit.privacyPanelGeo, feltMat);
  privacyPanel.position.set(0, 0.96, -0.605);
  privacyPanel.castShadow = true;
  group.add(privacyPanel);
  for (const clipX of [-0.9, 0.9]) {
    const clip = new three.Mesh(kit.privacyClipGeo, kit.clipBrassMat);
    clip.position.set(clipX, 0.79, -0.605);
    group.add(clip);
  }

  const statusBar = new three.Mesh(
    kit.statusBarGeo,
    getDeskStatusMaterial(kit, member?.shiftStatus),
  );
  statusBar.position.set(-0.82, 0.765, 0.635);
  group.add(statusBar);

  const stationNum = String(desk.index + 1).padStart(2, "0");
  const accentHex = member ? getMemberAccentColor(member.id) : "#64748B";
  const initialPlateLabel = resolved.nameplateTag || (member ? member.firstName : "OPEN");
  let plateTex = createDeskNameplateTexture(three, stationNum, initialPlateLabel, accentHex);
  const plateFaceMat = new three.MeshLambertMaterial({ map: plateTex });
  const nameplateBody = new three.Mesh(kit.nameplateBoxGeo, woodSet.trim);
  nameplateBody.position.set(0.88, 0.875, 0.49);
  nameplateBody.rotation.x = -0.22;
  const nameplateFace = new three.Mesh(kit.nameplateFaceGeo, plateFaceMat);
  nameplateFace.position.set(0, 0, 0.027);
  nameplateBody.add(nameplateFace);
  group.add(nameplateBody);

  const legsMesh = new three.Mesh(kit.mergedLegsGeo, woodSet.leg);
  legsMesh.castShadow = true;
  group.add(legsMesh);

  const pad = new three.Mesh(kit.padGeo, padMat);
  pad.position.set(0.06, 0.816, 0.18);
  group.add(pad);
  const mouse = new three.Mesh(kit.mouseGeo, kit.mouseMat);
  mouse.scale.set(0.84, 0.52, 1.3);
  mouse.position.set(0.54, 0.834, 0.19);
  group.add(mouse);

  if (isCustomizable) {
    liveObjects.push(top, apron, privacyPanel, nameplateBody, pad, legsMesh);
  }

  const builtChair = buildErgonomicChair(three, kit, tier, chairMat, chairTrimMat, liveObjects, isCustomizable);
  group.add(builtChair.chair);
  const initialScreenMat = getDeskScreenMaterial(
    kit,
    member?.shiftStatus,
    resolved.wallpaper,
    Boolean(member?.deskStyle),
  );
  const { deskScreens, trophyStar } = buildDeskTierGear(
    three,
    kit,
    group,
    balancedDetailGroup,
    highDetailGroup,
    cx,
    cz,
    tier,
    initialScreenMat,
    rgbMat,
    isCustomizable,
    liveObjects,
  );

  // Per-user customizable desk companion & lamp slots (single merged draw each, live-swappable!)
  const petSlot = new three.Group();
  let activePetGroup = buildDeskCompanionProp(three, kit, resolved.deskPet);
  petSlot.add(activePetGroup);
  group.add(petSlot);

  const lampSlot = new three.Group();
  let activeLampGroup = buildDeskLampProp(three, kit, resolved.lampStyle, rgbMat, tier);
  lampSlot.add(activeLampGroup);
  group.add(lampSlot);

  if (isCustomizable) {
    liveObjects.push(petSlot, lampSlot);
  }

  let highlightRing: THREE.Mesh | null = null;
  let hitProxy: THREE.Mesh | null = null;
  let customController: DeskCustomController | null = null;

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

    let currentStyle = resolved;
    let currentHasCustom = Boolean(member.deskStyle);
    let currentPlateLabel = initialPlateLabel;
    const memberFirstName = member.firstName;

        const animRig: DeskAnimRig = {
      memberId: member.id, cx, cz, topMesh: top, padMesh: pad, privacyMesh: privacyPanel,
      chairSwivel: builtChair.chairSwivel, petSlot, lampSlot, nameplateBody,
      deskPet: resolved.deskPet, lampStyle: resolved.lampStyle,
      petPopAge: 9, lampPopAge: 9, chairSpinAge: 9, deskHopAge: 9, plateNodAge: 9, seed: desk.index * 1.73,
    };

    const applyStatus = (shiftStatus: WorldShiftStatus) => {
      const mat = getDeskScreenMaterial(kit, shiftStatus, currentStyle.wallpaper, currentHasCustom);
      for (const scr of deskScreens) scr.material = mat;
      statusBar.material = getDeskStatusMaterial(kit, shiftStatus);
    };

    customController = {
      cx,
      cz,
      animRig,
      applyStatus,
      boop() {
        return triggerDeskRigAnimation(animRig, "boop", currentStyle.rgbColor);
      },
      applyStyle(rawStyle, shiftStatus) {
        const next = resolveWorldDeskStyle(rawStyle, tier);
        currentHasCustom = Boolean(rawStyle);
        const nextWood = kit.woodMatsByFinish[next.woodFinish];
        top.material = nextWood.top;
        apron.material = nextWood.trim;
        legsMesh.material = nextWood.leg;
        nameplateBody.material = nextWood.trim;
        chairMat.color.set(next.chairColor);
        chairTrimMat.color.set(darkenHexColor(next.chairColor, 0.8));
        padMat.color.set(next.matColor);
        feltMat.color.set(darkenHexColor(next.matColor, 0.88));
        rgbMat.color.set(next.rgbColor);

        const petChanged = next.deskPet !== currentStyle.deskPet;
        const lampChanged = next.lampStyle !== currentStyle.lampStyle;
        const chairChanged = next.chairColor.toLowerCase() !== currentStyle.chairColor.toLowerCase();
        const woodChanged = next.woodFinish !== currentStyle.woodFinish;
        const matChanged = next.matColor.toLowerCase() !== currentStyle.matColor.toLowerCase();
        const rgbChanged = next.rgbColor.toLowerCase() !== currentStyle.rgbColor.toLowerCase();
        const wallChanged = next.wallpaper !== currentStyle.wallpaper;

        if (petChanged) {
          petSlot.remove(activePetGroup);
          disposeObject3DTree(three, activePetGroup, false);
          activePetGroup = buildDeskCompanionProp(three, kit, next.deskPet);
          petSlot.add(activePetGroup);
          animRig.deskPet = next.deskPet;
        }
        if (lampChanged) {
          lampSlot.remove(activeLampGroup);
          disposeObject3DTree(three, activeLampGroup, false);
          activeLampGroup = buildDeskLampProp(three, kit, next.lampStyle, rgbMat, tier);
          lampSlot.add(activeLampGroup);
          animRig.lampStyle = next.lampStyle;
        }
        const nextLabel = next.nameplateTag || memberFirstName;
        const plateChanged = nextLabel !== currentPlateLabel;
        if (plateChanged) {
          const oldTex = plateTex;
          plateTex = createDeskNameplateTexture(three, stationNum, nextLabel, accentHex);
          plateFaceMat.map = plateTex;
          plateFaceMat.needsUpdate = true;
          oldTex.dispose();
          currentPlateLabel = nextLabel;
        }
        currentStyle = next;
        applyStatus(shiftStatus);
        return triggerDeskStyleDeltaAnimation(
          animRig,
          { petChanged, lampChanged, chairChanged, woodChanged, matChanged, rgbChanged, wallChanged, plateChanged },
          next.chairColor,
          next.rgbColor,
        );
      },
    };
  }

  parent.add(group);
  return { deskScreens, statusBar, highlightRing, hitProxy, trophyStar, liveObjects, customController };
}
