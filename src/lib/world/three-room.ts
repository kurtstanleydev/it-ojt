import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import {
  OFFICE_BOTTOM,
  OFFICE_FLOOR_Y,
  OFFICE_LEFT,
  OFFICE_RIGHT,
  OFFICE_TOP,
  STUDIO_OX,
  STUDIO_OY,
} from "@/lib/world/layout/layout-anchors";
import { buildRoomDecor } from "@/lib/world/studio/room-decor";
import { buildRoomShell } from "@/lib/world/studio/room-shell";
import {
  SCALE_3D,
  to3dX,
  to3dZ,
  type RoomGeometryBounds,
  type ThreeRoomHandles,
} from "@/lib/world/studio/room-types";
import { buildStudioZones } from "@/lib/world/studio/studio-zones";
import { createHitProxyKit } from "@/lib/world/three-utils";
import type { WorldMemberSnapshot } from "@/lib/world/types";

export {
  from3dX,
  from3dZ,
  SCALE_3D,
  to3dX,
  to3dZ,
  type SteamPuffSlot,
  type ThreeRoomHandles,
} from "@/lib/world/studio/room-types";

export function buildThreeOfficeRoom(
  three: typeof THREE,
  parent: THREE.Object3D,
  members: readonly WorldMemberSnapshot[],
  isDarkUi: boolean,
  anisotropy: number,
): ThreeRoomHandles {
  const proxyKit = createHitProxyKit(three);
  const makeZoneProxy = (
    zoneId: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => proxyKit.create("interactKind", "zone", "interactId", zoneId, w, h, d, x, y, z);

  const bounds: RoomGeometryBounds = {
    officeW: (OFFICE_RIGHT - OFFICE_LEFT) * SCALE_3D,
    officeD: (OFFICE_BOTTOM - OFFICE_TOP) * SCALE_3D,
    centerX: to3dX((OFFICE_LEFT + OFFICE_RIGHT) * 0.5),
    centerZ: to3dZ((OFFICE_TOP + OFFICE_BOTTOM) * 0.5),
    northZ: to3dZ(OFFICE_TOP),
    southZ: to3dZ(OFFICE_BOTTOM),
    westX: to3dX(OFFICE_LEFT),
    eastX: to3dX(OFFICE_RIGHT),
    wallH: 3.55,
    fY: OFFICE_FLOOR_Y,
    sX: (wx: number) => to3dX(wx + STUDIO_OX),
    sZ: (wy: number) => to3dZ(wy + STUDIO_OY),
  };

  const roomRoot = new three.Group();
  parent.add(roomRoot);
  const balancedDetailGroup = new three.Group();
  const highDetailGroup = new three.Group();
  roomRoot.add(balancedDetailGroup, highDetailGroup);

  const shell = buildRoomShell(
    three,
    roomRoot,
    balancedDetailGroup,
    highDetailGroup,
    bounds,
    isDarkUi,
    anisotropy,
  );

  const decor = buildRoomDecor(
    three,
    roomRoot,
    balancedDetailGroup,
    bounds,
    shell.mats,
    members,
    anisotropy,
    makeZoneProxy,
  );

  const zones = buildStudioZones(
    three,
    roomRoot,
    balancedDetailGroup,
    {
      woodTrimMat: shell.mats.woodTrimMat,
      darkWoodMat: shell.mats.darkWoodMat,
      terracottaMat: shell.mats.terracottaMat,
      creamWallMat: shell.mats.creamWallMat,
      sageTrimMat: shell.mats.sageTrimMat,
      woodBumpTex: shell.mats.woodBumpTex,
      brassMat: shell.mats.brassMat,
      chromeMat: shell.mats.chromeMat,
      pendantBulbMat: decor.pendantBulbMat,
    },
    anisotropy,
  );

  const liveRoots = new Set<THREE.Object3D>([
    balancedDetailGroup,
    highDetailGroup,
    decor.corkNoteGroup,
    decor.ceilingFanPivot,
    decor.clockHourHand,
    decor.clockMinuteHand,
    zones.reviewBeacon,
    decor.studioLight,
    zones.playroomLight,
    decor.pendantPools,
    ...decor.serverLeds.map((l) => l.mesh),
    ...zones.serverLeds.map((l) => l.mesh),
    ...zones.steamPool.map((s) => s.mesh),
    ...decor.interactables,
    ...zones.interactables,
  ]);
  const liveMaterials = new Set<THREE.Material>([
    decor.pendantBulbMat,
    shell.windowSpillMat,
    shell.fairyBulbMat,
  ]);
  const roomOpt = { liveRoots, liveMaterials, disposeReplaced: true, ownerRootForDispose: roomRoot };
  optimizeStaticSubtree(three, roomRoot, roomOpt);
  optimizeStaticSubtree(three, balancedDetailGroup, { ...roomOpt, keepRootDynamic: true });
  optimizeStaticSubtree(three, highDetailGroup, { ...roomOpt, keepRootDynamic: true });

  return {
    serverLeds: [...decor.serverLeds, ...zones.serverLeds],
    reviewBeacon: zones.reviewBeacon,
    ceilingFanPivot: decor.ceilingFanPivot,
    steamPool: zones.steamPool,
    clockHourHand: decor.clockHourHand,
    clockMinuteHand: decor.clockMinuteHand,
    studioLight: decor.studioLight,
    playroomLight: zones.playroomLight,
    pendantPools: decor.pendantPools,
    pendantBulbMat: decor.pendantBulbMat,
    windowSpillMat: shell.windowSpillMat,
    fairyBulbMat: shell.fairyBulbMat,
    balancedDetailGroup,
    highDetailGroup,
    corkNoteGroup: decor.corkNoteGroup,
    interactables: [...decor.interactables, ...zones.interactables],
    spawnSteam: zones.spawnSteam,
    syncCorkCount: decor.syncCorkCount,
  };
}
