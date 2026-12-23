/**
 * Zero-GC, Zero-Idle-Draw 3D Item & Combat VFX Controller for Karting Grand Prix:
 * - Frozen Ice-Crystal Encasement (6-slot InstancedMesh, hidden when nobody is frozen)
 * - Spinning 3D Turbo Boomerang projectile arc (0 idle draws)
 * - Expanding 3D Pulse Ring for EMP Shockwave, Frost Nova, Warp Portal, Storm Zap & Perfect Parry (0 idle draws)
 * - 10-piece 3D Wood Splinter Burst on Crate Smash (0 idle draws)
 */
import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import type { KartVfxEventKind } from "@/lib/world/vehicles/kart-items";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";

export interface GpItemVfxHandles {
  readonly sync: (frame: KartRaceLiveFrame, tSec: number) => void;
  readonly setQuality: (quality: WorldGraphicsQuality) => void;
}

const SPLINTER_COUNT = 10;

const VFX_RING_COLORS: Record<Exclude<KartVfxEventKind, null>, number> = {
  boomerang: 0x38bdf8,
  shockwave: 0xf59e0b,
  frost: 0x67e8f9,
  warp: 0xe879f9,
  parry: 0x34d399,
  zap: 0xfacc15,
};

export function createGpItemVfxController(
  three: typeof THREE,
  root: THREE.Group,
  initialQuality: WorldGraphicsQuality,
): GpItemVfxHandles {
  let quality = initialQuality;
  const dummy = new three.Object3D();

  // 1. Frozen Ice-Crystal Shell (6-slot InstancedMesh -> 0 draws when nobody is frozen!)
  const iceInst = new three.InstancedMesh(
    new three.IcosahedronGeometry(1.42, 0),
    new three.MeshStandardMaterial({
      color: "#67E8F9",
      emissive: "#06B6D4",
      emissiveIntensity: 0.42,
      roughness: 0.15,
      metalness: 0.25,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
    6,
  );
  iceInst.frustumCulled = false;
  iceInst.visible = false;

  // 2. Spinning 3D Boomerang (2-wing V-blade merged into 1 draw, hidden when idle!)
  const boomGroup = new three.Group();
  const boomBladeMat = new three.MeshBasicMaterial({ color: "#38BDF8", toneMapped: false });
  const boomTipMat = new three.MeshBasicMaterial({ color: "#FACC15", toneMapped: false });
  for (const s of [-1, 1] as const) {
    const wing = new three.Mesh(new three.BoxGeometry(0.92, 0.12, 0.26), boomBladeMat);
    wing.position.set(s * 0.36, 0, -0.14);
    wing.rotation.y = s * -0.46;
    const tip = new three.Mesh(new three.BoxGeometry(0.24, 0.13, 0.27), boomTipMat);
    tip.position.set(s * 0.72, 0, -0.32);
    tip.rotation.y = s * -0.46;
    boomGroup.add(wing, tip);
  }
  optimizeStaticSubtree(three, boomGroup, { mergeVertexColors: true, keepRootDynamic: true, freezeMatrices: false, disposeReplaced: true });
  boomGroup.visible = false;

  // 3. Expanding 3D Item Pulse Ring (Shockwave / Frost Nova / Warp Portal / Parry / Zap -> 0 idle draws!)
  const ringMat = new three.MeshBasicMaterial({
    color: "#F59E0B",
    transparent: true,
    opacity: 0.85,
    side: three.DoubleSide,
    depthWrite: false,
    blending: three.AdditiveBlending,
    toneMapped: false,
  });
  const ringMesh = new three.Mesh(new three.TorusGeometry(1.15, 0.18, 8, 20), ringMat);
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.visible = false;

  // 4. Crate Smash 3D Wood Splinter Burst (10-piece InstancedMesh -> 0 idle draws!)
  const splinterInst = new three.InstancedMesh(
    new three.BoxGeometry(0.36, 0.12, 0.14),
    new three.MeshLambertMaterial({ color: "#D97706" }),
    SPLINTER_COUNT,
  );
  splinterInst.frustumCulled = false;
  splinterInst.visible = false;

  root.add(iceInst, boomGroup, ringMesh, splinterInst);

  let lastVfxSeq = -1;
  let vfxStartSec = -10;
  let vfxKind: KartVfxEventKind = null;
  let boomStartSec = -10;
  let boomOriginX = 0;
  let boomOriginY = 0;
  let boomOriginZ = 0;
  let boomYaw = 0;

  let lastCrateSeq = -1;
  let crateStartSec = -10;
  let crateX = 0;
  let crateY = 0;
  let crateZ = 0;

  return {
    setQuality(nextQuality) {
      quality = nextQuality;
      if (isPotatoQuality(quality)) {
        ringMesh.visible = false;
        splinterInst.visible = false;
      }
    },
    sync(frame, tSec) {
      // Reset tracking on countdown
      if (frame.status === "countdown") {
        lastVfxSeq = frame.items.vfxEventSeq;
        lastCrateSeq = frame.items.crateSmashSeq;
        vfxStartSec = -10;
        boomStartSec = -10;
        crateStartSec = -10;
      }

      // 1. Frozen Ice-Crystal Encasement for player & rivals
      let anyIce = false;
      for (let i = 0; i < 6; i += 1) {
        const pose = i === 0 ? frame.player : frame.rivals[i - 1];
        if (pose && pose.frozenActive) {
          anyIce = true;
          dummy.position.set(pose.x, pose.elevationY + 0.68 + pose.hopY, pose.z);
          dummy.rotation.set(0.25, tSec * 0.9 + i, 0.15);
          dummy.scale.set(1.05, 0.85, 1.35);
        } else {
          dummy.position.set(0, -10, 0);
          dummy.scale.setScalar(0.001);
        }
        dummy.updateMatrix();
        iceInst.setMatrixAt(i, dummy.matrix);
      }
      iceInst.visible = anyIce;
      if (anyIce) iceInst.instanceMatrix.needsUpdate = true;

      // 2. Trigger Item VFX Events (Boomerang / Shockwave / Frost / Warp / Parry / Zap)
      if (lastVfxSeq === -1) {
        lastVfxSeq = frame.items.vfxEventSeq;
      } else if (frame.items.vfxEventSeq > lastVfxSeq) {
        lastVfxSeq = frame.items.vfxEventSeq;
        vfxKind = frame.items.vfxEventKind;
        vfxStartSec = tSec;
        if (vfxKind === "boomerang") {
          boomStartSec = tSec;
          boomOriginX = frame.player.x;
          boomOriginY = frame.player.elevationY + 0.95;
          boomOriginZ = frame.player.z;
          boomYaw = frame.player.yaw;
        }
      }

      // 2a. Spinning 3D Boomerang Arc (0.85s out-and-back!)
      const boomAge = tSec - boomStartSec;
      const showBoom = boomAge >= 0 && boomAge < 0.85;
      boomGroup.visible = showBoom;
      if (showBoom) {
        const u = boomAge / 0.85;
        const dist = Math.sin(u * Math.PI) * 28.0;
        const curveSide = Math.sin(u * Math.PI * 2) * 2.4;
        const sx = Math.sin(boomYaw);
        const cz = Math.cos(boomYaw);
        boomGroup.position.set(
          boomOriginX + sx * dist + cz * curveSide,
          boomOriginY + Math.sin(u * Math.PI) * 0.55,
          boomOriginZ + cz * dist - sx * curveSide,
        );
        boomGroup.rotation.set(0, tSec * 24, 0);
      }

      // 2b. Expanding 3D Pulse Ring
      const ringAge = tSec - vfxStartSec;
      const showRing = !isPotatoQuality(quality) && vfxKind !== null && ringAge >= 0 && ringAge < 0.65;
      ringMesh.visible = showRing;
      if (showRing && vfxKind) {
        const u = ringAge / 0.65;
        ringMat.color.setHex(VFX_RING_COLORS[vfxKind]);
        ringMat.opacity = Math.max(0.05, (1 - u) * 0.88);
        ringMesh.position.set(frame.player.x, frame.player.elevationY + (vfxKind === "warp" ? 0.95 : 0.32), frame.player.z);
        if (vfxKind === "warp") {
          ringMesh.rotation.set(0, frame.player.yaw, tSec * 8);
          ringMesh.scale.setScalar(1.1 + u * 2.2);
        } else {
          ringMesh.rotation.set(Math.PI / 2, 0, tSec * 4);
          ringMesh.scale.setScalar(1.0 + u * (vfxKind === "frost" || vfxKind === "shockwave" ? 8.5 : 4.2));
        }
      }

      // 3. Crate Smash 3D Wood Splinter Burst
      if (lastCrateSeq === -1) {
        lastCrateSeq = frame.items.crateSmashSeq;
      } else if (frame.items.crateSmashSeq > lastCrateSeq) {
        lastCrateSeq = frame.items.crateSmashSeq;
        crateStartSec = tSec;
        crateX = frame.items.crateSmashX;
        crateY = frame.items.crateSmashY;
        crateZ = frame.items.crateSmashZ;
      }
      const crateAge = tSec - crateStartSec;
      const showSplinters = !isPotatoQuality(quality) && crateAge >= 0 && crateAge < 0.62;
      splinterInst.visible = showSplinters;
      if (showSplinters) {
        const u = crateAge / 0.62;
        for (let i = 0; i < SPLINTER_COUNT; i += 1) {
          const ang = (i / SPLINTER_COUNT) * Math.PI * 2 + 0.35;
          const spd = 3.2 + (i % 3) * 1.4;
          const vy = 4.2 + (i % 4) * 0.9;
          const yOff = Math.max(0.08, 0.55 + vy * crateAge - 9.8 * crateAge * crateAge);
          dummy.position.set(
            crateX + Math.cos(ang) * spd * crateAge,
            crateY + yOff,
            crateZ + Math.sin(ang) * spd * crateAge,
          );
          dummy.rotation.set(crateAge * 9 + i, ang + crateAge * 6, crateAge * 11 - i);
          dummy.scale.setScalar(Math.max(0.08, 1 - u * 0.85));
          dummy.updateMatrix();
          splinterInst.setMatrixAt(i, dummy.matrix);
        }
        splinterInst.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
