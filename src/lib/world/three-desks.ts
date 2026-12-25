import type * as THREE from "three";
import type { SavedWorldDeskStyle } from "@/lib/preferences/constants";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { OFFICE_FLOOR_Y } from "@/lib/world/layout";
import {
  stepDeskAnimRigs,
  type DeskAnimRig,
  type DeskAnimTriggerResult,
} from "@/lib/world/studio/desk-animations";
import { batchDeskFurniture, deskContactShadows } from "@/lib/world/studio/desk-batches";
import { createDeskSharedKit } from "@/lib/world/studio/desk-kit";
import { buildDeskGrindUpgrades } from "@/lib/world/studio/desk-grind-upgrades";
import {
  buildDeskWorkstation,
  type DeskCustomController,
} from "@/lib/world/studio/desk-workstation";
import { to3dX, to3dZ } from "@/lib/world/studio/room-types";
import type {
  WorldDeskSlot,
  WorldMemberSnapshot,
  WorldShiftStatus,
} from "@/lib/world/types";

export interface ThreeDesksHandles {
  interactables: THREE.Object3D[];
  trophies: THREE.Object3D[];
  lampShadeMat: THREE.MeshStandardMaterial;
  highlightRings: Map<string, THREE.Mesh>;
  balancedDetailGroup: THREE.Group;
  highDetailGroup: THREE.Group;
  updateDeskStatus: (memberId: string, shiftStatus: WorldShiftStatus) => void;
  updateDeskStyle: (
    memberId: string,
    deskStyle: SavedWorldDeskStyle | null | undefined,
    shiftStatus: WorldShiftStatus,
  ) => DeskAnimTriggerResult | null;
  boopDesk: (memberId: string) => DeskAnimTriggerResult | null;
  getDeskCenter3d: (memberId: string) => { cx: number; cz: number } | null;
  animate: (
    nowSec: number,
    dt: number,
    reducedMotion: boolean,
    potato: boolean,
    activeShowcaseMemberId: string | null,
  ) => void;
}

export function buildThreeDesks(
  three: typeof THREE,
  parent: THREE.Object3D,
  desks: readonly WorldDeskSlot[],
  memberById: ReadonlyMap<string, WorldMemberSnapshot>,
): ThreeDesksHandles {
  const interactables: THREE.Object3D[] = [];
  const trophies: THREE.Object3D[] = [];
  const highlightRings = new Map<string, THREE.Mesh>();
  const controllerByMember = new Map<string, DeskCustomController>();
  const animRigs: DeskAnimRig[] = [];
  const balancedDetailGroup = new three.Group();
  const highDetailGroup = new three.Group();
  parent.add(balancedDetailGroup, highDetailGroup);
  const grindUpgrades = buildDeskGrindUpgrades(three, parent, desks);

  const kit = createDeskSharedKit(three);
  const furniture = new three.Group();
  const live = new Set<THREE.Object3D>();
  if (desks.length) balancedDetailGroup.add(deskContactShadows(three, desks));

  for (const desk of desks) {
    const member = desk.memberId ? (memberById.get(desk.memberId) ?? null) : null;
    const built = buildDeskWorkstation(
      three,
      kit,
      furniture,
      balancedDetailGroup,
      highDetailGroup,
      desk,
      member,
    );
    live.add(built.statusBar);
    for (const screen of built.deskScreens) live.add(screen);
    for (const obj of built.liveObjects) live.add(obj);
    if (built.trophyStar) {
      live.add(built.trophyStar);
      trophies.push(built.trophyStar);
    }
    if (member) {
      if (built.customController) {
        controllerByMember.set(member.id, built.customController);
        animRigs.push(built.customController.animRig);
      }
      if (built.highlightRing) highlightRings.set(member.id, built.highlightRing);
      if (built.hitProxy) interactables.push(built.hitProxy);
    }
  }

  // Twin-Pod Shared Oak Cable-Spine & Planter Bridges joining Front West (#04/#05) & East (#06/#07) Pods
  const bridgePairs: ReadonlyArray<[number, number]> = [
    [3, 4],
    [5, 6],
  ];
  const bridgeBodyGeo = new three.BoxGeometry(0.34, 0.74, 1.18);
  const bridgeTopGeo = new three.BoxGeometry(0.38, 0.06, 1.24);
  const planterBoxGeo = new three.BoxGeometry(0.28, 0.16, 0.84);
  const bladeGeo = new three.ConeGeometry(0.045, 0.28, 5);
  for (const [iA, iB] of bridgePairs) {
    const dA = desks[iA];
    const dB = desks[iB];
    if (!dA || !dB) continue;
    const midX = to3dX((dA.x + dA.w + dB.x) * 0.5);
    const midZ = to3dZ(dA.y + dA.h * 0.5);
    const bridge = new three.Group();
    bridge.position.set(midX, OFFICE_FLOOR_Y, midZ);
    const body = new three.Mesh(bridgeBodyGeo, kit.oakTrimMat);
    body.position.y = 0.37;
    body.castShadow = true;
    bridge.add(body);
    const cap = new three.Mesh(bridgeTopGeo, kit.oakMat);
    cap.position.y = 0.77;
    bridge.add(cap);
    const box = new three.Mesh(planterBoxGeo, kit.bezelMat);
    box.position.y = 0.88;
    bridge.add(box);
    for (let b = -2; b <= 2; b += 1) {
      const blade = new three.Mesh(bladeGeo, b % 2 === 0 ? kit.plantMat : kit.plantDarkMat);
      blade.position.set((b % 2) * 0.04, 1.07, b * 0.15);
      blade.rotation.z = b * 0.06;
      bridge.add(blade);
    }
    furniture.add(bridge);
  }
  for (const ring of highlightRings.values()) live.add(ring);
  batchDeskFurniture(three, furniture, live);
  parent.add(furniture);
  const deskOpt = {
    liveRoots: live,
    liveMaterials: new Set<THREE.Material>([kit.lampShadeMat]),
    keepRootDynamic: true,
    disposeReplaced: false,
  };
  optimizeStaticSubtree(three, furniture, { ...deskOpt, mergeVertexColors: false });
  optimizeStaticSubtree(three, balancedDetailGroup, deskOpt);
  optimizeStaticSubtree(three, highDetailGroup, deskOpt);

  function updateDeskStatus(memberId: string, shiftStatus: WorldShiftStatus) {
    controllerByMember.get(memberId)?.applyStatus(shiftStatus);
  }

  function updateDeskStyle(
    memberId: string,
    deskStyle: SavedWorldDeskStyle | null | undefined,
    shiftStatus: WorldShiftStatus,
  ): DeskAnimTriggerResult | null {
    return controllerByMember.get(memberId)?.applyStyle(deskStyle, shiftStatus) ?? null;
  }

  function boopDesk(memberId: string): DeskAnimTriggerResult | null {
    return controllerByMember.get(memberId)?.boop() ?? null;
  }

  function getDeskCenter3d(memberId: string): { cx: number; cz: number } | null {
    const ctrl = controllerByMember.get(memberId);
    return ctrl ? { cx: ctrl.cx, cz: ctrl.cz } : null;
  }

  function animate(
    nowSec: number,
    dt: number,
    reducedMotion: boolean,
    potato: boolean,
    activeShowcaseMemberId: string | null,
  ) {
    stepDeskAnimRigs(animRigs, nowSec, dt, reducedMotion, potato, activeShowcaseMemberId);
    grindUpgrades.syncAndAnimate(nowSec, reducedMotion);
  }

  return {
    interactables,
    trophies,
    lampShadeMat: kit.lampShadeMat,
    highlightRings,
    balancedDetailGroup,
    highDetailGroup,
    updateDeskStatus,
    updateDeskStyle,
    boopDesk,
    getDeskCenter3d,
    animate,
  };
}
