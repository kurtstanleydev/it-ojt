/**
 * Zero-GC 3D visuals for expanded Karting GP mechanics:
 * - Spinning 3D Golden Track Coins (1 InstancedMesh draw)
 * - Overhead Thwomp Crusher Drop-Blocks + Warning Floor Pads (2 InstancedMesh draws)
 * - Dynamic Oil Bomb Puddles (1 InstancedMesh draw, hidden when empty)
 * - Winged Spiny Blue Leader Shell (1 vertex-colored mesh, hidden when inactive)
 * - Coin Magnet Aura Ring (1 ring mesh, hidden when inactive)
 */
import type * as THREE from "three";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import { makeGpCrusherHazardTex, makeGpOilSlickTex } from "@/lib/world/outdoors/karting-gp-textures";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import {
  evalCrusherInto,
  type GpCrusherEvalOut,
} from "@/lib/world/vehicles/kart-gp-hazards";
import type { KartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import { MAX_KART_OIL_BOMBS } from "@/lib/world/vehicles/kart-items";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";

export interface GpExtraPropsHandles {
  readonly sync: (frame: KartRaceLiveFrame, tSec: number) => void;
  readonly setQuality: (quality: WorldGraphicsQuality) => void;
}

const _crusherOut: GpCrusherEvalOut = { phase: "up", heightY: 4.6, crushing: false, warnIntensity: 0 };

function createGoldenCoinGeometry(three: typeof THREE): THREE.BufferGeometry {
  const geo = new three.CylinderGeometry(0.46, 0.46, 0.14, 14);
  geo.rotateZ(Math.PI / 2);
  const pos = geo.attributes.position!;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const r = Math.hypot(pos.getY(i), pos.getZ(i));
    const rim = r > 0.36;
    col[i * 3] = rim ? 0.99 : 0.96;
    col[i * 3 + 1] = rim ? 0.86 : 0.72;
    col[i * 3 + 2] = rim ? 0.24 : 0.08;
  }
  geo.setAttribute("color", new three.BufferAttribute(col, 3));
  return geo;
}

function createBlueShellMesh(three: typeof THREE): THREE.Mesh {
  const geo = new three.LatheGeometry([
    new three.Vector2(0.01, 0.0), new three.Vector2(0.68, 0.04), new three.Vector2(0.76, 0.16),
    new three.Vector2(0.7, 0.34), new three.Vector2(0.48, 0.56), new three.Vector2(0.22, 0.68), new three.Vector2(0.01, 0.72),
  ], 14);
  const pos = geo.attributes.position!;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    const rim = y < 0.2;
    const spike = y > 0.52;
    col[i * 3] = rim || spike ? 0.98 : 0.08;
    col[i * 3 + 1] = rim || spike ? 0.99 : 0.52;
    col[i * 3 + 2] = rim || spike ? 1.0 : 0.98;
  }
  geo.setAttribute("color", new three.BufferAttribute(col, 3));
  const mesh = new three.Mesh(
    geo,
    new three.MeshStandardMaterial({
      vertexColors: true,
      emissive: "#0284C7",
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.25,
    }),
  );
  mesh.visible = false;
  mesh.frustumCulled = false;
  return mesh;
}

export function createGpExtraPropsController(
  three: typeof THREE,
  root: THREE.Group,
  track: KartTrackSpec,
  anisotropy: number,
  initialQuality: WorldGraphicsQuality,
): GpExtraPropsHandles {
  const dummy = new three.Object3D();
  const colorScratch = new three.Color();
  let quality = initialQuality;

  // 1. Spinning 3D Golden Coins (1 draw)
  const coinCount = Math.max(1, track.coinSlots.length);
  const coinInst = new three.InstancedMesh(
    createGoldenCoinGeometry(three),
    new three.MeshStandardMaterial({
      vertexColors: true,
      emissive: "#F59E0B",
      emissiveIntensity: 0.34,
      roughness: 0.22,
      metalness: 0.72,
    }),
    coinCount,
  );
  coinInst.frustumCulled = false;

  // 2. Overhead Thwomp Crusher Drop-Blocks + Warning Floor Pads (2 draws)
  const crusherCount = Math.max(1, track.crushers.length);
  const crusherInst = new three.InstancedMesh(
    new three.BoxGeometry(1, 1.55, 2.5),
    new three.MeshStandardMaterial({
      map: makeGpCrusherHazardTex(three, anisotropy),
      roughness: 0.45,
      metalness: 0.35,
    }),
    crusherCount,
  );
  crusherInst.frustumCulled = false;
  crusherInst.visible = track.crushers.length > 0;

  const crusherPadInst = new three.InstancedMesh(
    new three.PlaneGeometry(1, 2.9),
    new three.MeshBasicMaterial({
      color: "#FFFFFF",
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
    crusherCount,
  );
  crusherPadInst.frustumCulled = false;
  crusherPadInst.visible = track.crushers.length > 0;
  track.crushers.forEach((cr, i) => {
    dummy.rotation.order = "YXZ";
    dummy.position.set(cr.x, 0.048, cr.z);
    dummy.rotation.set(-Math.PI / 2, cr.yaw, 0);
    dummy.scale.set(cr.halfWidth * 2, 1, 1);
    dummy.updateMatrix();
    crusherPadInst.setMatrixAt(i, dummy.matrix);
    crusherPadInst.setColorAt(i, colorScratch.setHex(0x1e293b));
  });
  crusherPadInst.instanceMatrix.needsUpdate = true;
  if (crusherPadInst.instanceColor) crusherPadInst.instanceColor.needsUpdate = true;

  // 3. Dynamic Oil Bomb Puddles (1 draw, hidden when empty)
  const oilBombInst = new three.InstancedMesh(
    new three.CircleGeometry(1, 18),
    new three.MeshStandardMaterial({
      map: makeGpOilSlickTex(three, anisotropy),
      transparent: true,
      roughness: 0.12,
      metalness: 0.38,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
    MAX_KART_OIL_BOMBS,
  );
  oilBombInst.frustumCulled = false;
  oilBombInst.visible = false;

  // 4. Winged Spiny Blue Shell + Coin Magnet Aura Ring (0 draws when inactive!)
  const blueShellMesh = createBlueShellMesh(three);
  const magnetRingMesh = new three.Mesh(
    new three.RingGeometry(1.5, 2.05, 24),
    new three.MeshBasicMaterial({
      color: "#E879F9",
      transparent: true,
      opacity: 0.58,
      side: three.DoubleSide,
      depthWrite: false,
      blending: three.AdditiveBlending,
      toneMapped: false,
    }),
  );
  magnetRingMesh.rotation.x = -Math.PI / 2;
  magnetRingMesh.visible = false;
  magnetRingMesh.frustumCulled = false;

  root.add(coinInst, crusherInst, crusherPadInst, oilBombInst, blueShellMesh, magnetRingMesh);

  return {
    setQuality(nextQuality) {
      quality = nextQuality;
      if (isPotatoQuality(quality)) magnetRingMesh.visible = false;
    },
    sync(frame, tSec) {
      // 1. Coins
      dummy.rotation.order = "YXZ";
      for (let i = 0; i < track.coinSlots.length; i += 1) {
        const slot = track.coinSlots[i]!;
        const active = frame.items.coinsActive[i] !== false;
        if (active) {
          dummy.position.set(slot.x, 0.72 + Math.sin(tSec * 3.4 + i * 0.7) * 0.14, slot.z);
          dummy.rotation.set(0, tSec * 3.1 + i * 0.5, 0);
          dummy.scale.setScalar(1);
        } else {
          dummy.position.set(slot.x, -8, slot.z);
          dummy.scale.setScalar(0.001);
        }
        dummy.updateMatrix();
        coinInst.setMatrixAt(i, dummy.matrix);
      }
      coinInst.instanceMatrix.needsUpdate = true;

      // 2. Crushers
      const raceSec = frame.totalRaceSec;
      for (let i = 0; i < track.crushers.length; i += 1) {
        const cr = track.crushers[i]!;
        evalCrusherInto(cr, raceSec, _crusherOut);
        dummy.rotation.order = "YXZ";
        dummy.position.set(cr.x, _crusherOut.heightY + 0.78, cr.z);
        dummy.rotation.set(0, cr.yaw, 0);
        dummy.scale.set(cr.halfWidth * 2, 1, 1);
        dummy.updateMatrix();
        crusherInst.setMatrixAt(i, dummy.matrix);

        const padHex = _crusherOut.phase === "down"
          ? 0xef4444
          : _crusherOut.phase === "warn"
            ? 0xfacc15
            : 0x1e293b;
        crusherPadInst.setColorAt(i, colorScratch.setHex(padHex));
      }
      if (track.crushers.length > 0) {
        crusherInst.instanceMatrix.needsUpdate = true;
        if (crusherPadInst.instanceColor) crusherPadInst.instanceColor.needsUpdate = true;
      }

      // 3. Oil Bombs
      const bombs = frame.items.oilBombs;
      oilBombInst.visible = bombs.length > 0;
      if (oilBombInst.visible) {
        dummy.rotation.order = "XYZ";
        for (let i = 0; i < MAX_KART_OIL_BOMBS; i += 1) {
          const ob = bombs[i];
          if (ob) {
            dummy.position.set(ob.x, 0.052, ob.z);
            dummy.rotation.set(-Math.PI / 2, 0, i * 0.9);
            dummy.scale.setScalar(ob.radius);
          } else {
            dummy.position.set(0, -10, 0);
            dummy.scale.setScalar(0.001);
          }
          dummy.updateMatrix();
          oilBombInst.setMatrixAt(i, dummy.matrix);
        }
        oilBombInst.instanceMatrix.needsUpdate = true;
      }

      // 4. Spiny Blue Shell
      const bs = frame.items.blueShell;
      blueShellMesh.visible = bs.active;
      if (bs.active) {
        blueShellMesh.position.set(bs.x, bs.y, bs.z);
        blueShellMesh.rotation.set(bs.diving ? 0.45 : 0, tSec * 12, 0);
        const s = bs.diving ? 1.25 : 1.05;
        blueShellMesh.scale.setScalar(s);
      }

      // 5. Coin Magnet Ring
      const showMag = !isPotatoQuality(quality) && frame.player.magnetActive;
      magnetRingMesh.visible = showMag;
      if (showMag) {
        magnetRingMesh.position.set(frame.player.x, 0.14 + frame.player.hopY, frame.player.z);
        magnetRingMesh.rotation.z = tSec * 3.8;
        const pulse = 1.0 + Math.sin(tSec * 8) * 0.16;
        magnetRingMesh.scale.setScalar(pulse);
      }
    },
  };
}
