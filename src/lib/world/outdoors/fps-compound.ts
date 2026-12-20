import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import { aabbFromCenter, circleHitbox, type WorldHitbox } from "@/lib/world/hitboxes";
import { softBox } from "@/lib/world/model-geometry";
import { createMiniSignTexture, type DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import type { SkyPalette } from "@/lib/world/sky";
import {
  createFpsConcreteWallTexture,
  createFpsCrateTexture,
  createFpsSandstoneTexture,
} from "@/lib/world/textures/fps-textures";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import type { HitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

// Compact NE Meadow Tactical Compound (mirrors NW Badminton & SW Karting; launches 90m x 90m arena!)
export const FPS_COMPOUND_POS = { x: 4550, y: 280 } as const;
export const FPS_INTERACT_POS = { x: 4160, y: 280 } as const;

export interface FpsCompoundHandles {
  interactables: THREE.Object3D[];
  applySky: (sky: SkyPalette) => void;
  updateDistanceLod: (camX: number, camZ: number, quality: WorldGraphicsQuality) => void;
}

/** 1:1 colliders for the compact NE Meadow Tactical Airsoft/CS Compound. */
export function buildFpsCompoundHitboxes(): WorldHitbox[] {
  const { x: cx, y: cy } = FPS_COMPOUND_POS;
  return [
    // Perimeter walls (north, south, east) + west sandbag flank walls leaving wide center entry
    aabbFromCenter(cx, cy - 260, 440, 24),
    aabbFromCenter(cx, cy + 260, 440, 24),
    aabbFromCenter(cx + 216, cy, 24, 520),
    aabbFromCenter(cx - 216, cy - 165, 24, 180),
    aabbFromCenter(cx - 216, cy + 165, 24, 180),
    // Entry gantry pillars
    circleHitbox(cx - 224, cy - 72, 12),
    circleHitbox(cx - 224, cy + 72, 12),
    // Interior bunker crates
    aabbFromCenter(cx - 30, cy - 70, 56, 56),
    aabbFromCenter(cx + 40, cy + 78, 56, 56),
  ];
}

/**
 * Builds the compact NE Meadow "OJT DEATHMAP ARENA" outdoor entrance compound.
 * Just like Karting, it occupies a tidy outdoor footprint on the island while
 * launching into the massive 90m x 90m isolated CS 1.6 Deathmap 3D arena.
 */
export function buildFpsCompoundLandmark(
  three: typeof THREE,
  parent: THREE.Object3D,
  mats: DistrictMaterials,
  proxyKit: HitProxyKit,
  anisotropy: number,
): FpsCompoundHandles {
  const cx = to3dX(FPS_COMPOUND_POS.x);
  const cz = to3dZ(FPS_COMPOUND_POS.y);
  const group = new three.Group();
  group.position.set(cx, 0, cz);

  const sandMat = new three.MeshStandardMaterial({
    map: createFpsSandstoneTexture(three, anisotropy),
    roughness: 0.88,
    metalness: 0.02,
  });
  const concreteMat = new three.MeshStandardMaterial({
    map: createFpsConcreteWallTexture(three, anisotropy),
    roughness: 0.86,
    metalness: 0.04,
  });
  const crateMat = new three.MeshStandardMaterial({
    map: createFpsCrateTexture(three, anisotropy),
    roughness: 0.84,
    metalness: 0.02,
  });
  const sandbagMat = new three.MeshLambertMaterial({ color: "#C2A878" });
  const targetRedMat = new three.MeshLambertMaterial({ color: "#EF4444" });
  const beaconMat = new three.MeshStandardMaterial({
    color: "#FEF3C7",
    emissive: "#F59E0B",
    emissiveIntensity: 0.55,
    roughness: 0.28,
  });

  // 1. Desert tactical concrete courtyard pad (11.6m x 13.6m) + curb lip
  const pad = new three.Mesh(
    new three.PlaneGeometry(11.6, 13.6),
    new three.MeshStandardMaterial({
      color: "#94A3B8",
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -0.5,
      polygonOffsetUnits: -0.5,
    }),
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.02;
  pad.receiveShadow = true;
  pad.userData.isFloor = true;
  group.add(pad);

  // 2. Low sandstone/concrete bunker perimeter walls (North, South, East, split West gate)
  const wallN = new three.Mesh(softBox(three, 11.0, 2.35, 0.55, 0.03), sandMat);
  wallN.position.set(0, 1.175, -6.5); wallN.castShadow = true; wallN.receiveShadow = true;
  const wallS = wallN.clone(); wallS.position.set(0, 1.175, 6.5);
  const wallE = new three.Mesh(softBox(three, 0.55, 2.65, 13.0, 0.03), concreteMat);
  wallE.position.set(5.4, 1.325, 0); wallE.castShadow = true; wallE.receiveShadow = true;
  const wallWN = new three.Mesh(softBox(three, 0.55, 2.1, 4.4, 0.03), sandMat);
  wallWN.position.set(-5.4, 1.05, -4.1); wallWN.castShadow = true;
  const wallWS = wallWN.clone(); wallWS.position.set(-5.4, 1.05, 4.1);
  group.add(wallN, wallS, wallE, wallWN, wallWS);

  // 3. Sandbag fortifications flanking the West entry
  for (const sz of [-2.4, 2.4]) {
    for (let row = 0; row < 2; row += 1) {
      const bag = new three.Mesh(softBox(three, 0.72, 0.28, 1.15, 0.06), sandbagMat);
      bag.position.set(-5.95, 0.14 + row * 0.25, sz);
      bag.castShadow = true;
      group.add(bag);
    }
  }

  // 4. Illuminated Entrance Gantry Sign ("OJT DEATHMAP ARENA") facing West Link Road
  for (const gz of [-1.85, 1.85]) {
    const post = new three.Mesh(softBox(three, 0.24, 3.6, 0.24, 0.025), mats.darkIronMat);
    post.position.set(-5.6, 1.8, gz); post.castShadow = true;
    const base = new three.Mesh(softBox(three, 0.42, 0.3, 0.42, 0.025), mats.concreteMat);
    base.position.set(-5.6, 0.15, gz);
    group.add(post, base);
  }
  const header = new three.Mesh(softBox(three, 0.28, 0.92, 4.4, 0.03), mats.darkIronMat);
  header.position.set(-5.6, 3.55, 0); header.castShadow = true;
  const signTex = createMiniSignTexture(
    three,
    "OJT DEATHMAP ARENA",
    "FPS · 1v1 · FFA · TDM",
    "#1C1917",
    "#F59E0B",
    anisotropy,
  );
  const signMat = new three.MeshStandardMaterial({
    map: signTex,
    emissive: "#FFFFFF",
    emissiveMap: signTex,
    emissiveIntensity: 0.36,
    roughness: 0.34,
  });
  const signFront = new three.Mesh(new three.PlaneGeometry(4.15, 0.76), signMat);
  signFront.position.set(-5.75, 3.55, 0); signFront.rotation.y = -Math.PI / 2;
  const signBack = new three.Mesh(new three.PlaneGeometry(4.15, 0.76), signMat);
  signBack.position.set(-5.45, 3.55, 0); signBack.rotation.y = Math.PI / 2;
  const beaconL = new three.Mesh(new three.BoxGeometry(0.18, 0.18, 0.18), beaconMat);
  beaconL.position.set(-5.6, 4.1, -1.85);
  const beaconR = beaconL.clone(); beaconR.position.set(-5.6, 4.1, 1.85);
  group.add(header, signFront, signBack, beaconL, beaconR);

  // 5. Iconic CS supply crates + mini target range on the East wall
  const crateA = new three.Mesh(softBox(three, 1.35, 1.35, 1.35, 0.02), crateMat);
  crateA.position.set(-0.75, 0.675, -1.75); crateA.castShadow = true; crateA.receiveShadow = true;
  const crateB = new three.Mesh(softBox(three, 1.35, 1.35, 1.35, 0.02), crateMat);
  crateB.position.set(1.0, 0.675, 1.95); crateB.castShadow = true; crateB.receiveShadow = true;
  const crateTop = new three.Mesh(softBox(three, 0.92, 0.92, 0.92, 0.02), crateMat);
  crateTop.position.set(1.0, 1.81, 1.95); crateTop.rotation.y = 0.28; crateTop.castShadow = true;
  group.add(crateA, crateB, crateTop);

  for (const tz of [-3.2, 0, 3.2]) {
    const board = new three.Mesh(new three.CylinderGeometry(0.55, 0.55, 0.08, 12), mats.whiteMat);
    board.rotation.z = Math.PI / 2;
    board.position.set(5.05, 1.38, tz);
    const bull = new three.Mesh(new three.CylinderGeometry(0.22, 0.22, 0.1, 10), targetRedMat);
    bull.rotation.z = Math.PI / 2;
    bull.position.set(5.04, 1.38, tz);
    group.add(board, bull);
  }

  parent.add(group);
  optimizeStaticSubtree(three, group, {
    liveMaterials: new Set<THREE.Material>([beaconMat, signMat]),
    keepRootDynamic: true,
    disposeReplaced: false,
  });

  const proxy = proxyKit.create(
    "interactKind",
    "zone",
    "interactId",
    "fps-arena",
    12.4,
    2.8,
    14.0,
    cx,
    1.4,
    cz,
  );
  parent.add(proxy);

  const LOD_RADIUS_SQ = 165 * 165;
  return {
    interactables: [proxy],
    applySky(sky: SkyPalette) {
      beaconMat.emissiveIntensity = sky.isNight ? 2.4 : sky.phase === "uwian" ? 1.3 : 0.45;
      signMat.emissiveIntensity = sky.isNight ? 0.68 : 0.34;
    },
    updateDistanceLod(camX: number, camZ: number, quality: WorldGraphicsQuality) {
      const mult = isPotatoQuality(quality) ? 0.72 : quality === "eco" ? 0.85 : 1.08;
      const limitSq = LOD_RADIUS_SQ * mult * mult;
      group.visible = (camX - cx) ** 2 + (camZ - cz) ** 2 <= limitSq;
    },
  };
}
