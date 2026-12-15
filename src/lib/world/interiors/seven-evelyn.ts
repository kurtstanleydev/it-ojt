import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { SpatialHitboxGrid } from "@/lib/world/hitboxes";
import { buildSevenEvelynAisles } from "@/lib/world/interiors/seven-evelyn/seven-aisles";
import { buildSevenEvelynCounterBar } from "@/lib/world/interiors/seven-evelyn/seven-counter-bar";
import {
  buildSevenEvelynLayoutData,
  SEVEN_EVELYN_CAMERA_CONFIG,
  SEVEN_EVELYN_META,
} from "@/lib/world/interiors/seven-evelyn/seven-layout";
import {
  buildSevenEvelynCeiling,
  buildSevenEvelynShellDecor,
  createSevenEvelynMaterials,
  type SevenEvelynBuildContext,
} from "@/lib/world/interiors/seven-evelyn/seven-shell";
import {
  animateShopKeeper,
  createFlagshipShopShell,
  FLAGSHIP_ROOM_D,
  FLAGSHIP_ROOM_W,
} from "@/lib/world/interiors/shop-shell";
import {
  SEVEN_EVELYN_INTERIOR_BOUNDS,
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
  buildSevenEvelynLayoutData,
  SEVEN_EVELYN_CAMERA_CONFIG,
  SEVEN_EVELYN_META,
};

/**
 * Expanded Modern Flagship Seven Evelyn 24/7 Lifestyle Store Interior (18.4m x 13.6m):
 * Grounded in PH flagship 7-Eleven stores — bright white/oak finishes, signature O-G-R crown bands,
 * Hot Food Theater (Siopao Steamer, Big Bite Roller, Barcode Belt), Slurpee & Big Gulp Bar,
 * City Café Espresso & Busog Meal Microwaves, 48 Instanced Snack Gondola Packs, CLiQQ Kiosk + ATM,
 * 6-Bay Illuminated Cold Beverage Chiller Wall, Grab-and-Go Fresh Island & CLAYGO Dining Lounge!
 */
export function buildSevenEvelynInterior(
  three: typeof THREE,
  avatarKit: AvatarSharedKit,
  anisotropy: number,
): BuiltShopInterior {
  const { hitboxes, stations } = buildSevenEvelynLayoutData();
  const dummy = new three.Object3D();

  const roomW = FLAGSHIP_ROOM_W;
  const roomD = FLAGSHIP_ROOM_D;
  const wallH = 4.1;
  const halfW = roomW * 0.5;
  const halfD = roomD * 0.5;

  const mats = createSevenEvelynMaterials(three, anisotropy);

  // 1 & 2. Shared Flagship Floor, Cutaway Walls, O-G-R Portal & EXIT Mat
  const { root, balancedGroup, highGroup, floorMesh, interactables, makeProxy } =
    createFlagshipShopShell(three, {
      floorVariant: "seven-evelyn",
      floorEdgeMat: mats.slateMat,
      wallH,
      wallMat: mats.wallMat,
      wainscotMat: mats.wainscotMat,
      wainscotH: 0.9,
      sillMat: mats.wainscotMat,
      portalColMat: mats.sevGreen,
      portalHeaderMat: mats.sevGreen,
      exitAccentHex: "#008163",
      anisotropy,
    });

  const ctx: SevenEvelynBuildContext = {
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
    dummy,
  };

  buildSevenEvelynShellDecor(ctx);
  const {
    keeperPos,
    keeperRig,
    augerSpins,
    hotdogRollers,
    steamerLid,
    activeSiopao,
    scanLaserMat,
    scanItem,
    slurpeeLever,
    slurpeeStream,
    slurpeeStreamMat,
    slurpeeSwirl,
    slurpeeSwirlMat,
    cafeFoam,
    cafePressureBar,
    microWinMat,
  } = buildSevenEvelynCounterBar(ctx, avatarKit);
  const { cliqqPulseMat, cliqqSlip } = buildSevenEvelynAisles(ctx);
  buildSevenEvelynCeiling(ctx);

  const sevLive = new Set<THREE.Object3D>([
    balancedGroup,
    highGroup,
    keeperRig.root,
    ...augerSpins,
    ...hotdogRollers,
    steamerLid,
    activeSiopao,
    scanItem,
    slurpeeLever,
    slurpeeStream,
    slurpeeSwirl,
    cafeFoam,
    cafePressureBar,
    cliqqSlip,
    ...interactables,
  ]);
  const sevOpt = {
    liveRoots: sevLive,
    liveMaterials: new Set<THREE.Material>([
      scanLaserMat,
      slurpeeStreamMat,
      slurpeeSwirlMat,
      microWinMat,
      cliqqPulseMat,
    ]),
    disposeReplaced: true,
    ownerRootForDispose: root,
  };
  optimizeStaticSubtree(three, root, sevOpt);
  optimizeStaticSubtree(three, balancedGroup, { ...sevOpt, chunkSize: 6, keepRootDynamic: true });
  optimizeStaticSubtree(three, highGroup, { ...sevOpt, chunkSize: 6, keepRootDynamic: true });

  const hitboxGrid = new SpatialHitboxGrid(
    hitboxes,
    toInteriorWorldBounds(SEVEN_EVELYN_INTERIOR_BOUNDS),
    2.0,
  );

  let activeQuality: WorldGraphicsQuality = "balanced";
  let lastActionSeq = 0;
  let slurpeeTimer = 0;
  let cafeTimer = 0;
  let scanFlash = 0;
  let cliqqFlash = 0;

  function setQuality(quality: WorldGraphicsQuality) {
    activeQuality = quality;
    balancedGroup.visible = !isLowQuality(quality);
    highGroup.visible = quality === "high";
  }

  function applyStoreVisual(visual: StoreLiveVisualState | null, dt: number) {
    if (visual && visual.actionSeq !== lastActionSeq) {
      lastActionSeq = visual.actionSeq;
      if (visual.activeAction === "dispense-slurpee") slurpeeTimer = 1.0;
      if (visual.activeAction === "brew-cafe") cafeTimer = 1.0;
      if (visual.activeAction === "checkout-scan") scanFlash = 1.0;
      if (visual.activeAction === "microwave") cliqqFlash = 0.6;
    }

    // Live 3D Slurpee Dispenser Lever, Colored Stream & Growing Swirl!
    if (slurpeeTimer > 0) {
      slurpeeTimer = Math.max(0, slurpeeTimer - dt * 1.15);
      const fill = Math.sin(slurpeeTimer * Math.PI);
      const hex = visual?.slurpeeColorHex || "#38BDF8";
      slurpeeStreamMat.color.set(hex);
      slurpeeSwirlMat.color.set(hex);
      slurpeeLever.rotation.x = fill * 0.62;
      slurpeeStream.visible = fill > 0.14;
      const s = 0.25 + (1 - slurpeeTimer) * 0.95;
      slurpeeSwirl.scale.set(s, s, s);
      slurpeeSwirl.position.y = 1.28 + (1 - slurpeeTimer) * 0.12;
      for (const p of augerSpins) p.rotation.y += dt * 10;
    } else {
      slurpeeLever.rotation.x += (0 - slurpeeLever.rotation.x) * Math.min(1, dt * 10);
      slurpeeStream.visible = false;
      slurpeeSwirl.scale.set(0.1, 0.1, 0.1);
    }

    // Live 3D City Café Espresso Steam & Foam!
    if (cafeTimer > 0) {
      cafeTimer = Math.max(0, cafeTimer - dt * 0.95);
      const foamP = 1 - cafeTimer;
      cafeFoam.scale.set(0.7 + foamP * 0.65, 0.4 + foamP * 0.55, 0.7 + foamP * 0.65);
      cafePressureBar.scale.x = 0.4 + Math.sin(foamP * Math.PI) * 0.85;
    } else {
      cafeFoam.scale.set(0.6, 0.35, 0.6);
      cafePressureBar.scale.x = 1;
    }

    // Live 3D Busog Meal Commercial Microwave Glowing Amber Window!
    if (visual?.isMicrowaving) {
      microWinMat.color.set("#FDBA74");
    } else {
      microWinMat.color.set("#475569");
    }

    // Checkout Red Barcode Scanner Flash & CLiQQ Kiosk Pulse!
    scanFlash = Math.max(0, scanFlash - dt * 3.2);
    scanLaserMat.opacity = scanFlash * 0.82;
    if (scanFlash > 0.05) scanItem.rotation.y += dt * 8;

    cliqqFlash = Math.max(0, cliqqFlash - dt * 3.0);
    cliqqPulseMat.opacity = cliqqFlash * 0.42;
    cliqqSlip.visible = cliqqFlash > 0.05;
  }

  function animate(
    nowSec: number,
    dt: number,
    playerX: number,
    playerZ: number,
    reducedMotion: boolean,
  ) {
    animateShopKeeper(keeperRig, keeperPos, playerX, playerZ, nowSec, dt, reducedMotion);

    if (!reducedMotion && !isLowQuality(activeQuality)) {
      for (const p of augerSpins) p.rotation.y += dt * 1.4;
      for (const dog of hotdogRollers) dog.rotation.x += dt * 0.9;
      steamerLid.position.y = 1.84 + Math.sin(nowSec * 1.8) * 0.008;
      activeSiopao.position.y = 1.34;
    }
  }

  function dispose() {
    keeperRig.dispose();
    disposeObject3DTree(three, root);
  }

  return {
    shopId: "seven-evelyn",
    meta: SEVEN_EVELYN_META,
    bounds: SEVEN_EVELYN_INTERIOR_BOUNDS,
    cameraConfig: SEVEN_EVELYN_CAMERA_CONFIG,
    root,
    floorMesh,
    interactables,
    hitboxes,
    hitboxGrid,
    stations,
    keeperRig,
    keeperPos,
    keeperName: SEVEN_EVELYN_META.keeperName,
    sceneBg: "#152329",
    fogColor: "#152329",
    ambientHex: "#ECF8FC",
    ambientIntensity: 0.28,
    hemiSkyHex: "#E8FAFF",
    hemiGroundHex: "#94A3B8",
    hemiIntensity: 0.4,
    sunIntensity: 0.56,
    setQuality,
    applyStoreVisual,
    animate,
    dispose,
  };
}
