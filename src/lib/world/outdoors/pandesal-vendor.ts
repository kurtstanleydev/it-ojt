import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { isLowQuality } from "@/lib/world/graphics-profile";
import type { LabelAnchorData } from "@/lib/world/label-projector";
import { sampleSpeedHumpElevation } from "@/lib/world/layout";
import { softBox } from "@/lib/world/model-geometry";
import { createMiniSignTexture } from "@/lib/world/outdoors/district-shared";
import {
  buildRoadLoopPath,
  findLoopDistanceForWorldPoint,
  OUTER_RING_CW_LOOP,
  sampleRoadLoop,
  shouldHoldAtSignalStop,
  type RoadSample,
  type SignalStopMarker,
} from "@/lib/world/outdoors/road-loops";
import { ROAD_LANES } from "@/lib/world/layout";
import type { SkyPalette } from "@/lib/world/sky";
import { from3dX, from3dZ } from "@/lib/world/three-room";
import { createSoftRadialTexture } from "@/lib/world/three-textures";
import type { HitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export interface PandesalVendorHandle {
  interactables: THREE.Object3D[];
  applySky(sky: SkyPalette): void;
  animate(
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
    ignorePlayerYield?: boolean,
  ): void;
  appendLabel(out: LabelAnchorData[], nowMs: number): void;
  getPose(): { x3d: number; z3d: number; wx: number; wy: number; yaw: number; moving: boolean };
  setQuality(quality: WorldGraphicsQuality): void;
}

const PANDESAL_CALLS: readonly string[] = [
  "Mainit na Malunggay Pandesal!",
  "Init! Init! ₱2 lang!",
  "Malunggay Pandesal, bagong hango!",
];
const WHEEL_RADIUS = 0.235;
const CRUISE_SPEED = 3.4;
const YIELD_DIST_SQ = 4.4 * 4.4;

function buildWheelPivot(
  three: typeof THREE,
  x: number,
  tireMat: THREE.Material,
  steelMat: THREE.Material,
): THREE.Group {
  const wg = new three.Group();
  const tire = new three.Mesh(new three.TorusGeometry(0.18, 0.055, 7, 14), tireMat);
  tire.rotation.y = Math.PI / 2;
  tire.position.x = x;
  const hub = new three.Mesh(new three.CylinderGeometry(0.055, 0.055, 0.09, 8), steelMat);
  hub.rotation.z = Math.PI / 2;
  hub.position.x = x;
  wg.add(tire, hub);
  const spokeGeo = new three.BoxGeometry(0.014, 0.32, 0.014);
  for (let s = 0; s < 3; s += 1) {
    const sp = new three.Mesh(spokeGeo, steelMat);
    sp.rotation.x = (Math.PI * s) / 3;
    sp.position.x = x;
    wg.add(sp);
  }
  return wg;
}

/**
 * Builds the roaming Filipino **Malunggay Pandesal** street-vendor e-bike/sidecar
 * cruising `OUTER_RING_CW_LOOP`, yielding smoothly for players, & optimized to <= 16 draws.
 */
export function buildPandesalVendor(
  three: typeof THREE,
  parent: THREE.Object3D,
  proxyKit: HitProxyKit,
  anisotropy: number,
): PandesalVendorHandle {
  const root = new three.Group();
  const bodyPivot = new three.Group();
  root.add(bodyPivot);
  parent.add(root);

  const bikeX = 0.34;
  const boxX = -0.34;
  const addM = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
    castShadow = false,
  ): THREE.Mesh => {
    const m = new three.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    m.castShadow = castShadow;
    bodyPivot.add(m);
    return m;
  };

  // Quantized shared materials so optimizeStaticSubtree merges static geometry into <= 16 draws
  const redMat = new three.MeshLambertMaterial({ color: "#DC2626" });
  const greenMat = new three.MeshLambertMaterial({ color: "#15803D" });
  const creamMat = new three.MeshLambertMaterial({ color: "#FEF3C7" });
  const woodMat = new three.MeshLambertMaterial({ color: "#A97449" });
  const pandesalMat = new three.MeshLambertMaterial({ color: "#D97706" });
  const crustScoreMat = new three.MeshLambertMaterial({ color: "#92400E" });
  const malunggayMat = new three.MeshLambertMaterial({ color: "#4ADE80" });
  const paperBagMat = new three.MeshLambertMaterial({ color: "#C89B6E" });
  const tireMat = new three.MeshLambertMaterial({ color: "#18181B" });
  const darkMat = new three.MeshLambertMaterial({ color: "#334155" });
  const skinMat = new three.MeshLambertMaterial({ color: "#D29B74" });
  const buriMat = new three.MeshLambertMaterial({ color: "#EAB308" });
  const rattanMat = new three.MeshLambertMaterial({ color: "#C68B46" });
  const steelMat = new three.MeshStandardMaterial({ color: "#E2E8F0", roughness: 0.2, metalness: 0.75 });
  const brassMat = new three.MeshStandardMaterial({ color: "#EAB308", roughness: 0.2, metalness: 0.75 });
  const glassMat = new three.MeshStandardMaterial({
    color: "#E0F2FE", roughness: 0.14, metalness: 0.15, transparent: true, opacity: 0.44,
  });
  const bulbMat = new three.MeshStandardMaterial({
    color: "#FFFBEB", emissive: "#FDE047", emissiveIntensity: 0.45, roughness: 0.22,
  });

  // Ground contact shadow decal
  const shadowMat = new three.MeshBasicMaterial({
    map: createSoftRadialTexture(three, "rgba(12, 18, 24, 0.48)", "rgba(12, 18, 24, 0)"),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const shadowMesh = new three.Mesh(new three.PlaneGeometry(1.75, 2.05), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(-0.04, 0.022, 0);
  root.add(shadowMesh);

  // 1. Live spinning wheel pivots (front + coaxial rear/sidecar axle)
  const frontWheelPivot = buildWheelPivot(three, 0, tireMat, steelMat);
  frontWheelPivot.position.set(bikeX, WHEEL_RADIUS, 0.62);
  const rearAxlePivot = buildWheelPivot(three, bikeX, tireMat, steelMat);
  rearAxlePivot.position.set(0, WHEEL_RADIUS, -0.56);
  const sideWheel = buildWheelPivot(three, -0.78, tireMat, steelMat);
  for (let i = sideWheel.children.length - 1; i >= 0; i -= 1) rearAxlePivot.add(sideWheel.children[i]!);
  bodyPivot.add(frontWheelPivot, rearAxlePivot);

  // 2. Compact red/green PH vendor e-bike chassis, fairing, fender, crank pedals, woven rattan basket & horns
  addM(softBox(three, 0.28, 0.16, 1.12, 0.025), redMat, bikeX, 0.36, 0.02, 0, 0, 0, true);
  // Sloped front e-bike leg-shield fairing + curved front wheel fender + crank pedals
  addM(softBox(three, 0.36, 0.54, 0.17, 0.028), greenMat, bikeX, 0.64, 0.44, -0.16);
  addM(softBox(three, 0.32, 0.24, 0.1, 0.02), redMat, bikeX, 0.78, 0.51, -0.2);
  addM(
    new three.CylinderGeometry(WHEEL_RADIUS + 0.032, WHEEL_RADIUS + 0.032, 0.12, 10, 1, true, 0.35, 1.55),
    redMat, bikeX, WHEEL_RADIUS, 0.62, 0, 0, Math.PI / 2,
  );
  addM(new three.CylinderGeometry(0.028, 0.032, 0.66, 7), steelMat, bikeX, 0.72, 0.54, -0.18);
  addM(new three.CylinderGeometry(0.018, 0.018, 0.54, 7), steelMat, bikeX, 1.02, 0.48, 0, 0, Math.PI / 2);
  for (const dir of [-1, 1] as const) {
    addM(new three.CylinderGeometry(0.022, 0.022, 0.1, 6), tireMat, bikeX + dir * 0.24, 1.02, 0.48, 0, 0, Math.PI / 2);
    // Bottom-bracket crank arm & rubber pedal
    addM(new three.BoxGeometry(0.02, 0.14, 0.025), steelMat, bikeX + dir * 0.17, 0.32, -0.02, dir * 0.35);
    addM(new three.BoxGeometry(0.09, 0.026, 0.065), tireMat, bikeX + dir * 0.22, 0.26 + dir * 0.04, -0.02 - dir * 0.04);
  }
  // Chrome headlight bezel + glowing bulb
  addM(new three.TorusGeometry(0.078, 0.016, 6, 12), steelMat, bikeX, 0.88, 0.605);
  addM(new three.SphereGeometry(0.068, 8, 7), bulbMat, bikeX, 0.88, 0.59);
  // Woven rattan front basket with horizontal & vertical slats + top rim hoop
  addM(new three.BoxGeometry(0.32, 0.03, 0.22), rattanMat, bikeX, 0.72, 0.67);
  for (const ry of [0.76, 0.83, 0.9]) {
    addM(new three.BoxGeometry(0.33, 0.024, 0.02), rattanMat, bikeX, ry, 0.78);
    addM(new three.BoxGeometry(0.33, 0.024, 0.02), rattanMat, bikeX, ry, 0.56);
    for (const rx of [-0.16, 0.16]) {
      addM(new three.BoxGeometry(0.02, 0.024, 0.22), rattanMat, bikeX + rx, ry, 0.67);
    }
  }
  for (const rx of [-0.14, -0.05, 0.05, 0.14]) {
    addM(new three.BoxGeometry(0.02, 0.19, 0.018), woodMat, bikeX + rx, 0.82, 0.78);
  }
  // Front megaphone horn pointed FORWARD (+Z) + yellow rubber squeeze horn ("pot-pot!")
  addM(new three.ConeGeometry(0.085, 0.22, 9), steelMat, bikeX - 0.16, 0.99, 0.66, -Math.PI / 2);
  addM(new three.SphereGeometry(0.044, 7, 6), buriMat, bikeX - 0.2, 1.05, 0.48);
  addM(softBox(three, 0.26, 0.1, 0.36, 0.03), darkMat, bikeX, 0.72, -0.26);
  for (const sz of [-0.42, 0.28]) {
    addM(new three.CylinderGeometry(0.022, 0.022, 0.76, 6), steelMat, 0, 0.32, sz, 0, 0, Math.PI / 2);
  }

  // 3. Insulated bread box w/ corner brass trim, propped glass warming cover, metal tongs & scored pandesal!
  addM(softBox(three, 0.84, 0.34, 1.04, 0.024), greenMat, boxX, 0.48, -0.04, 0, 0, 0, true);
  addM(softBox(three, 0.84, 0.38, 1.04, 0.024), creamMat, boxX, 0.82, -0.04, 0, 0, 0, true);
  addM(softBox(three, 0.88, 0.055, 1.08, 0.015), steelMat, boxX, 1.02, -0.04);
  // Corner brass protective L-trim strips + front brass latch clasp (merges into 1 steel/brass VC draw!)
  for (const cx of [-0.425, 0.425]) {
    for (const cz of [-0.56, 0.48]) {
      addM(new three.BoxGeometry(0.045, 0.74, 0.045), brassMat, boxX + cx, 0.68, cz);
      addM(new three.BoxGeometry(0.06, 0.06, 0.06), brassMat, boxX + cx, 1.03, cz);
    }
  }
  addM(new three.BoxGeometry(0.09, 0.07, 0.024), brassMat, boxX, 0.99, 0.49);
  addM(new three.BoxGeometry(0.74, 0.05, 0.9), woodMat, boxX, 1.04, -0.04);
  const bunGeo = new three.SphereGeometry(0.11, 8, 6);
  const scoreGeo = new three.BoxGeometry(0.13, 0.016, 0.02);
  const fleckGeo = new three.BoxGeometry(0.036, 0.02, 0.036);
  for (let b = 0; b < 8; b += 1) {
    const bx = boxX - 0.17 + (b % 2) * 0.34;
    const bz = -0.36 + Math.floor(b / 2) * 0.21;
    const bun = addM(bunGeo, pandesalMat, bx, 1.11, bz);
    bun.scale.set(1.12, 0.72, 0.95);
    addM(scoreGeo, crustScoreMat, bx, 1.178, bz, 0, 0.25);
    addM(fleckGeo, malunggayMat, bx + (b % 2 === 0 ? 0.035 : -0.035), 1.176, bz + 0.026);
    addM(fleckGeo, malunggayMat, bx - (b % 2 === 0 ? 0.036 : -0.036), 1.172, bz - 0.03);
  }
  // Curved stainless bread tongs resting on tray edge
  for (const tz of [-0.024, 0.024]) {
    addM(new three.BoxGeometry(0.24, 0.012, 0.014), steelMat, boxX + 0.14, 1.08, 0.36 + tz, 0, tz * 3.5);
  }
  addM(new three.TorusGeometry(0.026, 0.008, 5, 8, Math.PI), steelMat, boxX + 0.26, 1.08, 0.36, Math.PI / 2, 0, -Math.PI / 2);

  // Propped-open angled glass warming cover + corner frame rails + twin brass prop stay rods
  addM(new three.BoxGeometry(0.78, 0.2, 0.94), glassMat, boxX, 1.16, -0.04, 0, 0, 0.16);
  addM(new three.BoxGeometry(0.8, 0.03, 0.04), steelMat, boxX - 0.01, 1.28, 0.42, 0, 0, 0.16);
  addM(new three.BoxGeometry(0.8, 0.03, 0.04), steelMat, boxX - 0.01, 1.28, -0.5, 0, 0, 0.16);
  for (const pz of [-0.46, 0.38]) {
    addM(new three.CylinderGeometry(0.012, 0.012, 0.24, 5), brassMat, boxX - 0.36, 1.13, pz, 0, 0, 0.18);
  }
  addM(new three.CylinderGeometry(0.014, 0.014, 0.28, 6), steelMat, boxX + 0.34, 1.17, 0.42);
  addM(new three.SphereGeometry(0.068, 8, 7), bulbMat, boxX + 0.34, 1.32, 0.42);
  for (let p = 0; p < 3; p += 1) {
    const pz = -0.3 + p * 0.26;
    addM(new three.BoxGeometry(0.06, 0.02, 0.02), steelMat, boxX - 0.44, 0.96, pz);
    addM(new three.BoxGeometry(0.035, 0.24, 0.16), paperBagMat, boxX - 0.455, 0.83, pz, 0, 0, 0.05);
  }
  const signTex = createMiniSignTexture(
    three, "INIT! MALUNGGAY PANDESAL", "BAGONG HANGO · ₱2 LANG!", "#15803D", "#FEF08A", anisotropy,
  );
  const signMat = new three.MeshStandardMaterial({
    map: signTex, emissive: "#FFFFFF", emissiveMap: signTex, emissiveIntensity: 0.22, roughness: 0.4,
  });
  addM(new three.PlaneGeometry(0.76, 0.3), signMat, boxX, 0.78, 0.488);
  addM(new three.PlaneGeometry(0.92, 0.3), signMat, boxX - 0.428, 0.56, -0.04, 0, -Math.PI / 2);

  // 4. Friendly vendor rider w/ green apron + front coin pocket, expressive face & buri hat w/ woven band
  addM(softBox(three, 0.34, 0.42, 0.24, 0.045), malunggayMat, bikeX, 1.02, -0.22, 0.16);
  addM(softBox(three, 0.22, 0.14, 0.04, 0.01), greenMat, bikeX, 0.94, -0.09, 0.16);
  addM(new three.BoxGeometry(0.2, 0.022, 0.046), creamMat, bikeX, 1.0, -0.085, 0.16);
  addM(new three.SphereGeometry(0.145, 9, 8), skinMat, bikeX, 1.35, -0.17);
  for (const ex of [-0.048, 0.048]) {
    addM(new three.SphereGeometry(0.019, 6, 5), tireMat, bikeX + ex, 1.36, -0.032);
  }
  addM(new three.BoxGeometry(0.056, 0.014, 0.016), redMat, bikeX, 1.305, -0.034);
  addM(new three.CylinderGeometry(0.15, 0.165, 0.08, 10), buriMat, bikeX, 1.44, -0.17);
  addM(new three.CylinderGeometry(0.166, 0.168, 0.024, 10), redMat, bikeX, 1.42, -0.17);
  addM(new three.CylinderGeometry(0.24, 0.25, 0.022, 12), buriMat, bikeX, 1.405, -0.15);
  for (const dir of [-1, 1]) {
    addM(new three.CylinderGeometry(0.042, 0.036, 0.46, 6), skinMat, bikeX + dir * 0.21, 1.04, 0.14, Math.PI / 2 - 0.15);
  }

  // Collapse wheels & bodyPivot strictly within <= 14 draw calls (warmBulb shares live bulbMat!)
  const optCfg = {
    liveMaterials: new Set<THREE.Material>([bulbMat, shadowMat]),
    keepRootDynamic: true,
    disposeReplaced: true,
    ownerRootForDispose: root,
  };
  optimizeStaticSubtree(three, frontWheelPivot, optCfg);
  optimizeStaticSubtree(three, rearAxlePivot, optCfg);
  optimizeStaticSubtree(three, bodyPivot, {
    ...optCfg,
    liveRoots: new Set<THREE.Object3D>([frontWheelPivot, rearAxlePivot]),
  });

  const clickProxy = proxyKit.create(
    "interactKind", "zone", "interactId", "pandesal-cart", 1.75, 1.85, 1.95, 0, 0.92, 0,
  );
  root.add(clickProxy);

  const loop = buildRoadLoopPath(OUTER_RING_CW_LOOP);
  const signalStops: readonly SignalStopMarker[] = [
    { dist: findLoopDistanceForWorldPoint(loop, 645, ROAD_LANES.northEastboundY), axis: "ew" },
    { dist: findLoopDistanceForWorldPoint(loop, 2265, ROAD_LANES.northEastboundY), axis: "ew" },
    { dist: findLoopDistanceForWorldPoint(loop, 2555, ROAD_LANES.southWestboundY), axis: "ew" },
    { dist: findLoopDistanceForWorldPoint(loop, 935, ROAD_LANES.southWestboundY), axis: "ew" },
  ];
  const sample: RoadSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };
  let loopDist = loop.totalLength * 0.18;
  let currentSpeed = CRUISE_SPEED;
  let poseX3d = 0;
  let poseZ3d = 0;
  let poseWx = 0;
  let poseWy = 0;
  let poseYaw = 0;
  let poseMoving = true;
  let yieldingToPlayer = false;

  const poseOut = { x3d: 0, z3d: 0, wx: 0, wy: 0, yaw: 0, moving: true };
  const labelScratch: LabelAnchorData = {
    id: "pandesal-vendor-roaming",
    worldX: 0,
    worldY: 2.02,
    worldZ: 0,
    firstName: "Manong Pandesal",
    avatarUrl: null,
    isSelf: false,
    isOnline: false,
    isClockedIn: false,
    isNpc: true,
    chatText: null,
    emote: null,
  };

  sampleRoadLoop(loop, loopDist, sample);
  poseX3d = sample.x;
  poseZ3d = sample.z;
  poseYaw = sample.yaw;
  poseWx = from3dX(sample.x);
  poseWy = from3dZ(sample.z);
  root.position.set(poseX3d, 0, poseZ3d);
  root.rotation.y = poseYaw;

  return {
    interactables: [clickProxy],
    applySky(sky: SkyPalette) {
      bulbMat.emissiveIntensity = sky.isNight
        ? 2.15
        : sky.phase === "uwian" || sky.phase === "dawn"
          ? 1.25
          : 0.45;
    },
    animate(nowSec, dt, quality, reducedMotion, playerX3d, playerZ3d, ignorePlayerYield = false) {
      const dx = playerX3d - poseX3d;
      const dz = playerZ3d - poseZ3d;
      const distSq = dx * dx + dz * dz;
      const cullDist = quality === "potato" ? 74 : quality === "eco" ? 88 : 112;
      root.visible = distSq <= cullDist * cullDist;

      yieldingToPlayer = !ignorePlayerYield && distSq < YIELD_DIST_SQ;
      const redLightHold = shouldHoldAtSignalStop(loopDist, loop.totalLength, signalStops, nowSec);

      const targetSpeed =
        yieldingToPlayer || redLightHold
          ? 0
          : reducedMotion
            ? CRUISE_SPEED * 0.6
            : CRUISE_SPEED;
      currentSpeed += (targetSpeed - currentSpeed) * Math.min(1, dt * 4.5);
      if (currentSpeed < 0.04 && (yieldingToPlayer || redLightHold)) currentSpeed = 0;

      loopDist = (loopDist + currentSpeed * dt) % loop.totalLength;
      sampleRoadLoop(loop, loopDist, sample);
      poseX3d = sample.x;
      poseZ3d = sample.z;
      poseYaw = sample.yaw;
      poseWx = from3dX(sample.x);
      poseWy = from3dZ(sample.z);
      poseMoving = currentSpeed > 0.2;

      if (!root.visible) return;

      const sinY = Math.sin(poseYaw);
      const cosY = Math.cos(poseYaw);
      const fH = sampleSpeedHumpElevation(poseWx + sinY * 26, poseWy + cosY * 26);
      const rH = sampleSpeedHumpElevation(poseWx - sinY * 26, poseWy - cosY * 26);
      root.position.set(poseX3d, (fH + rH) * 0.5, poseZ3d);
      root.rotation.y = poseYaw;
      bodyPivot.rotation.x = -Math.atan2(fH - rH, 1.3);
      bodyPivot.position.y = reducedMotion
        ? 0
        : poseMoving
          ? Math.abs(Math.sin(nowSec * 12)) * 0.015
          : Math.sin(nowSec * 6) * 0.004;

      if (poseMoving) {
        const wheelSpin = (dt * currentSpeed) / WHEEL_RADIUS;
        frontWheelPivot.rotation.x += wheelSpin;
        rearAxlePivot.rotation.x += wheelSpin;
      }
    },
    appendLabel(out: LabelAnchorData[], nowMs: number) {
      const cycleMs = 7400;
      if (!yieldingToPlayer && nowMs % cycleMs > 4200) return;
      labelScratch.worldX = poseX3d;
      labelScratch.worldY = root.position.y + 2.02;
      labelScratch.worldZ = poseZ3d;
      labelScratch.chatText = yieldingToPlayer
        ? "Init! Init! ₱2 lang — bili na boss!"
        : PANDESAL_CALLS[Math.floor(nowMs / cycleMs) % PANDESAL_CALLS.length]!;
      out.push(labelScratch);
    },
    getPose() {
      poseOut.x3d = poseX3d;
      poseOut.z3d = poseZ3d;
      poseOut.wx = poseWx;
      poseOut.wy = poseWy;
      poseOut.yaw = poseYaw;
      poseOut.moving = poseMoving;
      return poseOut;
    },
    setQuality(quality: WorldGraphicsQuality) {
      shadowMat.opacity = isLowQuality(quality) ? 0.72 : 0.48;
    },
  };
}
