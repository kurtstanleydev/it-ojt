import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { SpatialHitboxGrid } from "@/lib/world/hitboxes";
import {
  JABILI_INTERIOR_BOUNDS,
  toInteriorWorldBounds,
} from "@/lib/world/layout";
import { animateShopKeeper } from "@/lib/world/interiors/shop-shell";
import { buildJabiliCounterAndKitchen } from "@/lib/world/interiors/jabili/jabili-counter";
import { buildJabiliKioskAndDining } from "@/lib/world/interiors/jabili/jabili-dining";
import {
  buildJabiliLayoutData,
  JABILI_CAMERA_CONFIG,
  JABILI_META,
} from "@/lib/world/interiors/jabili/jabili-layout";
import { buildJabiliMascotAndParty } from "@/lib/world/interiors/jabili/jabili-mascot";
import {
  buildJabiliOverhead,
  createJabiliShellContext,
} from "@/lib/world/interiors/jabili/jabili-shell";
import type { AvatarSharedKit } from "@/lib/world/three-avatar";
import { disposeObject3DTree } from "@/lib/world/three-utils";
import type { BuiltShopInterior } from "@/lib/world/three-shop-interiors";
import { isLowQuality } from "@/lib/world/graphics-profile";
import type {
  StoreLiveVisualState,
  WorldGraphicsQuality,
} from "@/lib/world/types";

export { buildJabiliLayoutData, JABILI_CAMERA_CONFIG, JABILI_META };

/**
 * Expanded Modern-Tropical Jabili Flagship Restaurant Interior (18.4m x 13.6m):
 * Inspired by BGC flagship design — warm timber slats, crimson accents, panoramic menu boards,
 * open Chickenjoy deep-fryer & Yumburger grill pass, Peach Mango Pie oven, Self-Order Kiosks,
 * Unlimited Gravy island, double-sided Family Booths, interactive Jabili Bee Mascot Photo Stage,
 * and Kids' Birthday Party Zone — lazy-built & disposed cleanly with full Eco/Balanced/High tiers.
 */
export function buildJabiliInterior(
  three: typeof THREE,
  avatarKit: AvatarSharedKit,
  anisotropy: number,
): BuiltShopInterior {
  const { hitboxes, stations } = buildJabiliLayoutData();
  const ctx = createJabiliShellContext(three, anisotropy);
  const { root, balancedGroup, highGroup, floorMesh, interactables } = ctx;

  const {
    keeperPos,
    keeperRig,
    readyClaimTray,
    rHalo,
    fryBasketGroup,
    pattyLeft,
    pattyRight,
  } = buildJabiliCounterAndKitchen(ctx, avatarKit);

  const {
    kioskPulseMat,
    kioskReceipt,
    gravyPumpPlunger,
    gravyStream,
    gravyFill,
  } = buildJabiliKioskAndDining(ctx);

  const { mascotGroup, mascotLeftArm, mascotRightArm, balloonCluster } =
    buildJabiliMascotAndParty(ctx);

  buildJabiliOverhead(ctx);

  const jabLive = new Set<THREE.Object3D>([
    balancedGroup,
    highGroup,
    keeperRig.root,
    readyClaimTray,
    fryBasketGroup,
    pattyLeft,
    pattyRight,
    kioskReceipt,
    gravyPumpPlunger,
    gravyStream,
    gravyFill,
    mascotGroup,
    balloonCluster,
    ...interactables,
  ]);
  const jabOpt = {
    liveRoots: jabLive,
    liveMaterials: new Set<THREE.Material>([kioskPulseMat]),
    disposeReplaced: true,
    ownerRootForDispose: root,
  };
  optimizeStaticSubtree(three, root, jabOpt);
  optimizeStaticSubtree(three, balancedGroup, { ...jabOpt, chunkSize: 6, keepRootDynamic: true });
  optimizeStaticSubtree(three, highGroup, { ...jabOpt, chunkSize: 6, keepRootDynamic: true });

  const hitboxGrid = new SpatialHitboxGrid(
    hitboxes,
    toInteriorWorldBounds(JABILI_INTERIOR_BOUNDS),
    2.0,
  );

  let activeQuality: WorldGraphicsQuality = "balanced";
  let lastActionSeq = 0;
  let kioskFlash = 0;
  let gravyPumpTimer = 0;
  let photoHopTimer = 0;

  function setQuality(quality: WorldGraphicsQuality) {
    activeQuality = quality;
    balancedGroup.visible = !isLowQuality(quality);
    highGroup.visible = quality === "high";
  }

  function applyStoreVisual(visual: StoreLiveVisualState | null, dt: number) {
    readyClaimTray.visible = Boolean(visual?.hasReadyClaimOrder);
    if (readyClaimTray.visible) {
      rHalo.rotation.z += dt * 1.6;
    }

    if (visual && visual.actionSeq !== lastActionSeq) {
      lastActionSeq = visual.actionSeq;
      if (visual.activeAction === "pump-gravy") gravyPumpTimer = 1.0;
      if (visual.activeAction === "photo-jump" || visual.activeAction === "photo-cheer") {
        photoHopTimer = 1.0;
      }
      if (visual.hasReadyClaimOrder) kioskFlash = 0.85;
    }

    // Live 3D Brass Unli-Gravy Pump & Pouring Stream!
    if (gravyPumpTimer > 0) {
      gravyPumpTimer = Math.max(0, gravyPumpTimer - dt * 1.3);
      const fill = Math.sin(gravyPumpTimer * Math.PI);
      gravyPumpPlunger.position.y = 1.44 - fill * 0.14;
      gravyStream.visible = fill > 0.15;
      const r = 0.2 + (1 - gravyPumpTimer) * 0.8;
      gravyFill.scale.set(r, 1, r);
      gravyFill.position.y = 1.04 + (1 - gravyPumpTimer) * 0.02;
    } else {
      gravyPumpPlunger.position.y += (1.44 - gravyPumpPlunger.position.y) * Math.min(1, dt * 10);
      gravyStream.visible = false;
    }

    // Kiosk pulse feedback when an order receipt prints
    kioskFlash = Math.max(0, kioskFlash - dt * 2.5);
    kioskPulseMat.opacity = kioskFlash * 0.42;
    kioskReceipt.visible = Boolean(visual?.hasReadyClaimOrder);

    // Live Jabili Bee Mascot joy animations during Photo-Op!
    if (photoHopTimer > 0) {
      photoHopTimer = Math.max(0, photoHopTimer - dt * 1.6);
      const hop = Math.sin(photoHopTimer * Math.PI);
      mascotGroup.position.y = 0.18 + hop * 0.28;
      mascotLeftArm.rotation.z = -1.15 * hop;
      mascotRightArm.rotation.z = 1.1 + 0.55 * hop;
    } else if (visual?.isPhotoOpMode) {
      mascotGroup.position.y += (0.18 - mascotGroup.position.y) * Math.min(1, dt * 10);
      mascotLeftArm.rotation.z += (-0.85 - mascotLeftArm.rotation.z) * Math.min(1, dt * 8);
      mascotRightArm.rotation.z += (1.35 - mascotRightArm.rotation.z) * Math.min(1, dt * 8);
    } else {
      mascotGroup.position.y += (0.18 - mascotGroup.position.y) * Math.min(1, dt * 10);
      mascotLeftArm.rotation.z += (0 - mascotLeftArm.rotation.z) * Math.min(1, dt * 8);
    }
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
      // Gentle living open-kitchen ambiance (warm fry basket simmer + swaying balloons!)
      fryBasketGroup.position.y = 1.16 + Math.sin(nowSec * 2.2) * 0.015;
      pattyLeft.position.y = 1.13 + Math.abs(Math.sin(nowSec * 1.9)) * 0.012;
      pattyRight.position.y = 1.13 + Math.abs(Math.cos(nowSec * 1.7)) * 0.012;
      balloonCluster.rotation.z = Math.sin(nowSec * 1.4) * 0.06;
      balloonCluster.position.y = 1.75 + Math.sin(nowSec * 1.9) * 0.04;
      if (activeQuality === "high") {
        mascotRightArm.rotation.z +=
          (1.1 + Math.sin(nowSec * 2.8) * 0.2 - mascotRightArm.rotation.z) * Math.min(1, dt * 4);
      }
    }
  }

  function dispose() {
    keeperRig.dispose();
    disposeObject3DTree(three, root);
  }

  return {
    shopId: "jabili",
    meta: JABILI_META,
    bounds: JABILI_INTERIOR_BOUNDS,
    cameraConfig: JABILI_CAMERA_CONFIG,
    root,
    floorMesh,
    interactables,
    hitboxes,
    hitboxGrid,
    stations,
    keeperRig,
    keeperPos,
    keeperName: JABILI_META.keeperName,
    sceneBg: "#2E1918",
    fogColor: "#2E1918",
    ambientHex: "#FFF4E4",
    ambientIntensity: 0.28,
    hemiSkyHex: "#FFF5E6",
    hemiGroundHex: "#C78B6A",
    hemiIntensity: 0.4,
    sunIntensity: 0.56,
    setQuality,
    applyStoreVisual,
    animate,
    dispose,
  };
}
