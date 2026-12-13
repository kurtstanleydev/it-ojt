import type * as THREE from "three";
import { FLAGSHIP_INTERIOR_BOUNDS } from "@/lib/world/layout";
import type { ThreeAvatarRig } from "@/lib/world/three-avatar";
import {
  createExitMatTexture,
  createShopFloorTileTexture,
} from "@/lib/world/three-interior-textures";
import { createHitProxyKit, type HitProxyKit } from "@/lib/world/three-utils";
import type { WorldEmoteId } from "@/lib/world/types";

export const FLAGSHIP_ROOM_W = 18.4;
export const FLAGSHIP_ROOM_D = 13.6;

export const FLAGSHIP_CAMERA_CONFIG = {
  defaultDist: 14.5,
  compactDist: 13.2,
  minDist: 4.5,
  maxDist: 24.0,
  shadowSpan: 11.5,
  shadowFar: 42,
  orbitLookZ: -0.25,
} as const;

export interface FlagshipShellOptions {
  floorVariant: "jabili" | "starsbak" | "seven-evelyn" | "gym";
  floorRepeat?: [number, number];
  floorEdgeMat: THREE.Material;
  wallH: number;
  wallMat: THREE.Material;
  wainscotMat: THREE.Material;
  wainscotH?: number;
  trimMat?: THREE.Material;
  trimY?: number;
  sillMat: THREE.Material;
  portalColMat: THREE.Material;
  portalHeaderMat: THREE.Material;
  portalH?: number;
  portalHalfGap?: number;
  exitAccentHex: string;
  anisotropy: number;
}

export interface FlagshipShellResult {
  root: THREE.Group;
  balancedGroup: THREE.Group;
  highGroup: THREE.Group;
  floorMesh: THREE.Mesh;
  interactables: THREE.Object3D[];
  proxyKit: HitProxyKit;
  makeProxy: (
    kind: "counter" | "seat" | "exit" | "workout" | "experience",
    id: string,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => THREE.Mesh;
}

/**
 * Shared 18.4m x 13.6m flagship shop diorama shell:
 * floor deck, 3 cutaway walls, wainscoting/trim, south entrance portal & EXIT mat.
 * Shares BoxGeometries across symmetric left/right walls & portal posts to minimize GPU buffers.
 */
export function createFlagshipShopShell(
  three: typeof THREE,
  opts: FlagshipShellOptions,
): FlagshipShellResult {
  const root = new three.Group();
  const balancedGroup = new three.Group();
  const highGroup = new three.Group();
  root.add(balancedGroup, highGroup);

  const proxyKit = createHitProxyKit(three);
  const makeProxy: FlagshipShellResult["makeProxy"] = (kind, id, w, h, d, x, y, z) =>
    proxyKit.create("interiorKind", kind, "interiorId", id, w, h, d, x, y, z);
  const interactables: THREE.Object3D[] = [];

  const roomW = FLAGSHIP_ROOM_W;
  const roomD = FLAGSHIP_ROOM_D;
  const halfW = roomW * 0.5;
  const halfD = roomD * 0.5;
  const wallH = opts.wallH;
  const wainH = opts.wainscotH ?? 0.96;
  const portalH = opts.portalH ?? 2.7;
  const portalHalfGap = opts.portalHalfGap ?? 1.78;

  // 1. Walkable Floor Deck
  const [rx, ry] = opts.floorRepeat ?? [9, 6.5];
  const floorTex = createShopFloorTileTexture(
    three,
    opts.floorVariant,
    opts.anisotropy,
    rx,
    ry,
  );
  const floorMesh = new three.Mesh(new three.BoxGeometry(roomW, 0.2, roomD), [
    opts.floorEdgeMat,
    opts.floorEdgeMat,
    new three.MeshLambertMaterial({ map: floorTex }),
    opts.floorEdgeMat,
    opts.floorEdgeMat,
    opts.floorEdgeMat,
  ]);
  floorMesh.position.set(0, -0.1, 0);
  floorMesh.receiveShadow = true;
  floorMesh.userData.isFloor = true;
  root.add(floorMesh);

  // 2. North, West & East Cutaway Walls + Shared Symmetric Side Geometries
  const northWall = new three.Mesh(
    new three.BoxGeometry(roomW + 0.56, wallH, 0.28),
    opts.wallMat,
  );
  northWall.position.set(0, wallH * 0.5, -halfD - 0.14);
  northWall.receiveShadow = true;
  root.add(northWall);

  const northWain = new three.Mesh(
    new three.BoxGeometry(roomW, wainH, 0.08),
    opts.wainscotMat,
  );
  northWain.position.set(0, wainH * 0.5, -halfD + 0.04);
  root.add(northWain);

  const sideWallGeo = new three.BoxGeometry(0.28, wallH, roomD);
  const sideWainGeo = new three.BoxGeometry(0.08, wainH, roomD - 0.06);
  const sideTrimGeo = opts.trimMat
    ? new three.BoxGeometry(0.12, 0.1, roomD - 0.06)
    : null;

  if (opts.trimMat) {
    const ty = opts.trimY ?? wainH + 0.04;
    const northTrim = new three.Mesh(
      new three.BoxGeometry(roomW, 0.1, 0.12),
      opts.trimMat,
    );
    northTrim.position.set(0, ty, -halfD + 0.06);
    root.add(northTrim);
  }

  for (const side of [-1, 1] as const) {
    const sWall = new three.Mesh(sideWallGeo, opts.wallMat);
    sWall.position.set(side * (halfW + 0.14), wallH * 0.5, 0);
    sWall.receiveShadow = true;
    root.add(sWall);

    const sWain = new three.Mesh(sideWainGeo, opts.wainscotMat);
    sWain.position.set(side * (halfW - 0.04), wainH * 0.5, 0);
    root.add(sWain);

    if (opts.trimMat && sideTrimGeo) {
      const sTrim = new three.Mesh(sideTrimGeo, opts.trimMat);
      sTrim.position.set(side * (halfW - 0.06), opts.trimY ?? wainH + 0.04, 0);
      root.add(sTrim);
    }
  }

  // 3. Low South Cutaway Sill + Shared Portal Columns + Header + EXIT Mat
  const sillGeo = new three.BoxGeometry(7.3, 0.26, 0.24);
  const colGeo = new three.BoxGeometry(0.32, portalH, 0.32);
  for (const side of [-1, 1] as const) {
    const sill = new three.Mesh(sillGeo, opts.sillMat);
    sill.position.set(side * 5.55, 0.13, halfD + 0.06);
    root.add(sill);

    const pCol = new three.Mesh(colGeo, opts.portalColMat);
    pCol.position.set(side * portalHalfGap, portalH * 0.5, halfD + 0.06);
    root.add(pCol);
  }
  const exitHeader = new three.Mesh(
    new three.BoxGeometry(portalHalfGap * 2 + 0.32, 0.28, 0.34),
    opts.portalHeaderMat,
  );
  exitHeader.position.set(0, portalH + 0.05, halfD + 0.06);
  root.add(exitHeader);

  const exitMatTex = createExitMatTexture(three, opts.exitAccentHex, opts.anisotropy);
  const exitMat = new three.Mesh(new three.BoxGeometry(2.75, 0.03, 1.1), [
    opts.floorEdgeMat,
    opts.floorEdgeMat,
    new three.MeshLambertMaterial({ map: exitMatTex }),
    opts.floorEdgeMat,
    opts.floorEdgeMat,
    opts.floorEdgeMat,
  ]);
  exitMat.position.set(0, 0.015, FLAGSHIP_INTERIOR_BOUNDS.exitThresholdZ);
  root.add(exitMat);

  const exitProxy = makeProxy("exit", "exit-door", 3.0, 1.5, 1.3, 0, 0.75, 6.08);
  root.add(exitProxy);
  interactables.push(exitProxy);

  return {
    root,
    balancedGroup,
    highGroup,
    floorMesh,
    interactables,
    proxyKit,
    makeProxy,
  };
}

/** Shared shopkeeper smooth turn-toward-player & proximity wave helper. */
export function animateShopKeeper(
  keeperRig: ThreeAvatarRig,
  keeperPos: { x: number; z: number },
  playerX: number,
  playerZ: number,
  nowSec: number,
  dt: number,
  reducedMotion: boolean,
  overrideEmote: WorldEmoteId | null = null,
  waveRadius = 4.2,
): void {
  const desiredYaw = Math.atan2(playerX - keeperPos.x, playerZ - keeperPos.z);
  let diff = desiredYaw - keeperRig.root.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  keeperRig.root.rotation.y += diff * Math.min(1, dt * 6);

  const dist = Math.hypot(playerX - keeperPos.x, playerZ - keeperPos.z);
  keeperRig.updatePose({
    isMoving: false,
    isSprinting: false,
    walkPhase: 0,
    jumpY: 0,
    isSittingDesk: false,
    isSittingSpot: null,
    activeEmote: overrideEmote ?? (dist < waveRadius ? "wave" : null),
    nowSec,
    reducedMotion,
  });
}
