import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { SpatialHitboxGrid } from "@/lib/world/hitboxes";
import {
  animateShopKeeper,
  createFlagshipShopShell,
  FLAGSHIP_ROOM_D,
  FLAGSHIP_ROOM_W,
} from "@/lib/world/interiors/shop-shell";
import {
  buildStarsbakLayoutData,
  STARSBAK_CAMERA_CONFIG,
  STARSBAK_META,
} from "@/lib/world/interiors/starsbak/starsbak-layout";
import { buildStarsbakSeatingAndMerch } from "@/lib/world/interiors/starsbak/starsbak-seating-merch";
import {
  buildStarsbakBarSpine,
  buildStarsbakCeilingAndLights,
  createStarsbakMaterials,
  type StarsbakBuildContext,
} from "@/lib/world/interiors/starsbak/starsbak-shell-bar";
import {
  STARSBAK_INTERIOR_BOUNDS,
  toInteriorWorldBounds,
} from "@/lib/world/layout";
import type { AvatarSharedKit } from "@/lib/world/three-avatar";
import type { BuiltShopInterior } from "@/lib/world/three-shop-interiors";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import { isLowQuality } from "@/lib/world/graphics-profile";
import type {
  StoreLiveVisualState,
  WorldGraphicsQuality,
} from "@/lib/world/types";

export {
  buildStarsbakLayoutData,
  STARSBAK_CAMERA_CONFIG,
  STARSBAK_META,
};

/**
 * Builds the expanded 18.4m x 13.6m Starsbak Flagship Roastery & Third-Place Café.
 * Respects Eco / Balanced / High graphics tiers and disposes cleanly on shop exit.
 */
export function buildStarsbakInterior(
  three: typeof THREE,
  avatarKit: AvatarSharedKit,
  anisotropy: number,
): BuiltShopInterior {
  const { hitboxes, stations } = buildStarsbakLayoutData();

  const roomW = FLAGSHIP_ROOM_W;
  const roomD = FLAGSHIP_ROOM_D;
  const wallH = 4.45;
  const halfW = roomW * 0.5;
  const halfD = roomD * 0.5;

  const mats = createStarsbakMaterials(three, anisotropy);

  // 1. Shared Flagship Floor, Cutaway Walls, Portal & EXIT Mat
  const { root, balancedGroup, highGroup, floorMesh, interactables, makeProxy } =
    createFlagshipShopShell(three, {
      floorVariant: "starsbak",
      floorRepeat: [6, 4.5],
      floorEdgeMat: mats.walnutMat,
      wallH,
      wallMat: mats.brickMat,
      wainscotMat: mats.cedarMat,
      wainscotH: 1.05,
      trimMat: mats.sbGreenMat,
      trimY: 1.08,
      sillMat: mats.cedarMat,
      portalColMat: mats.sbForestMat,
      portalHeaderMat: mats.sbGreenMat,
      portalH: 2.95,
      portalHalfGap: 1.85,
      exitAccentHex: "#00704A",
      anisotropy,
    });

  const ctx: StarsbakBuildContext = {
    three,
    anisotropy,
    roomW,
    roomD,
    wallH,
    halfW,
    halfD,
    root,
    balancedGroup,
    highGroup,
    interactables,
    makeProxy,
    mats,
    tmpDummy: new three.Object3D(),
  };

  const {
    keeperPos,
    keeperRig,
    espressoStream,
    espressoSteam,
    readyPickupTray,
    readyHalo,
  } = buildStarsbakBarSpine(ctx, avatarKit);
  buildStarsbakSeatingAndMerch(ctx);
  buildStarsbakCeilingAndLights(ctx);

  const sbLive = new Set<THREE.Object3D>([
    balancedGroup,
    highGroup,
    keeperRig.root,
    espressoStream,
    espressoSteam,
    readyPickupTray,
    ...interactables,
  ]);
  const sbOpt = { liveRoots: sbLive, disposeReplaced: true, ownerRootForDispose: root };
  optimizeStaticSubtree(three, root, sbOpt);
  optimizeStaticSubtree(three, balancedGroup, { ...sbOpt, chunkSize: 6, keepRootDynamic: true });
  optimizeStaticSubtree(three, highGroup, { ...sbOpt, chunkSize: 6, keepRootDynamic: true });

  let brewingActive = false;
  let readyOrderActive = false;
  let brewSec = 0;

  function applyStoreVisual(visual: StoreLiveVisualState | null, dt: number) {
    brewingActive = Boolean(visual?.isEspressoBrewing);
    readyOrderActive = Boolean(visual?.hasReadyClaimOrder);
    readyPickupTray.visible = readyOrderActive;
    espressoStream.visible = brewingActive;
    espressoSteam.visible = brewingActive;
    if (readyOrderActive) {
      readyHalo.rotation.z += dt * 2.2;
    }
    if (brewingActive) {
      brewSec = (brewSec + dt * 4) % 1;
      espressoSteam.position.y = 1.92 + brewSec * 0.45;
      espressoSteam.scale.setScalar(0.8 + brewSec * 0.65);
    } else {
      brewSec = 0;
    }
  }

  function setQuality(quality: WorldGraphicsQuality) {
    balancedGroup.visible = !isLowQuality(quality);
    highGroup.visible = quality === "high";
  }

  function animate(
    nowSec: number,
    dt: number,
    playerX: number,
    playerZ: number,
    reducedMotion: boolean,
  ) {
    animateShopKeeper(
      keeperRig,
      keeperPos,
      playerX,
      playerZ,
      nowSec,
      dt,
      reducedMotion,
      brewingActive ? "coffee" : null,
    );
  }

  function dispose() {
    keeperRig.dispose();
    disposeObject3DTree(three, root);
  }

  const hitboxGrid = new SpatialHitboxGrid(
    hitboxes,
    toInteriorWorldBounds(STARSBAK_INTERIOR_BOUNDS),
    2.0,
  );

  return {
    shopId: "starsbak",
    meta: STARSBAK_META,
    bounds: STARSBAK_INTERIOR_BOUNDS,
    cameraConfig: STARSBAK_CAMERA_CONFIG,
    root,
    floorMesh,
    interactables,
    hitboxes,
    hitboxGrid,
    stations,
    keeperRig,
    keeperPos,
    keeperName: STARSBAK_META.keeperName,
    sceneBg: "#1B1512",
    fogColor: "#1B1512",
    ambientHex: "#FFEAD2",
    ambientIntensity: 0.62,
    hemiSkyHex: "#FFE9CC",
    hemiGroundHex: "#6D4C37",
    hemiIntensity: 0.88,
    sunIntensity: 0.9,
    setQuality,
    applyStoreVisual,
    animate,
    dispose,
  };
}
