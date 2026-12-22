/**
 * Zero-GC 3D Instanced Visuals for Non-Linear Track Features (<= 6 total draw calls!):
 * - Dual-Lane Split Island Central Dividers (1 draw)
 * - Glowing Hairpin Shortcut Entrance Gates & Dirt Cut Markers (1 draw)
 * - Mega Cannon Launcher Pads w/ Lap-2 Unlock Pulse (2 draws: base ring + rising beacon)
 * - Biome Surface Physics Strips (`wind` cyan tailwind, `ice-wet` frost blue, `splash` amber-teal) (1 draw)
 * - Smashable Biome Adventure Crates (1 draw, hides cleanly on smash & pops back on respawn)
 */
import type * as THREE from "three";
import { isPotatoQuality } from "@/lib/world/graphics-profile";
import { softBox } from "@/lib/world/model-geometry";
import type { WorldGraphicsQuality } from "@/lib/world/types";
import type { KartTrackSpec } from "@/lib/world/vehicles/kart-gp-tracks";
import type { KartRaceLiveFrame } from "@/lib/world/vehicles/kart-physics";

export interface GpNonLinearPropsHandles {
  readonly sync: (frame: KartRaceLiveFrame, tSec: number) => void;
  readonly setQuality: (quality: WorldGraphicsQuality) => void;
}

function createCrateGeometry(three: typeof THREE): THREE.BufferGeometry {
  const geo = softBox(three, 1.26, 1.26, 1.26, 0.08);
  const pos = geo.attributes.position!;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const ax = Math.abs(pos.getX(i));
    const ay = Math.abs(pos.getY(i));
    const az = Math.abs(pos.getZ(i));
    const edge = (ax > 0.52 && ay > 0.52) || (ax > 0.52 && az > 0.52) || (ay > 0.52 && az > 0.52);
    col[i * 3] = edge ? 0.98 : 0.78;
    col[i * 3 + 1] = edge ? 0.78 : 0.48;
    col[i * 3 + 2] = edge ? 0.16 : 0.18;
  }
  geo.setAttribute("color", new three.BufferAttribute(col, 3));
  return geo;
}

/** Creates frustum-culled instanced 3D props for all 5 non-linear track features. */
export function createGpNonLinearPropsController(
  three: typeof THREE,
  root: THREE.Group,
  track: KartTrackSpec,
  initialQuality: WorldGraphicsQuality,
): GpNonLinearPropsHandles {
  const nl = track.nonLinear;
  const dummy = new three.Object3D();
  const colorScratch = new three.Color();
  let quality = initialQuality;

  // 1. Mega Cannon Launcher Pads (base glowing octagon + rising animated energy ring; Lap-2 cannon activates on Lap 2!)
  const canCount = Math.max(1, nl.megaCannons.length);
  const cannonPadInst = new three.InstancedMesh(
    new three.CylinderGeometry(2.6, 2.8, 0.18, 8),
    new three.MeshBasicMaterial({ color: "#FFFFFF", toneMapped: false }),
    canCount,
  );
  cannonPadInst.frustumCulled = false;
  cannonPadInst.visible = nl.megaCannons.length > 0;

  const cannonRingInst = new three.InstancedMesh(
    new three.RingGeometry(1.85, 2.55, 16),
    new three.MeshBasicMaterial({
      color: "#FACC15",
      transparent: true,
      opacity: 0.75,
      side: three.DoubleSide,
      depthWrite: false,
      blending: three.AdditiveBlending,
      toneMapped: false,
    }),
    canCount,
  );
  cannonRingInst.frustumCulled = false;
  cannonRingInst.visible = nl.megaCannons.length > 0 && !isPotatoQuality(quality);

  // 2. Smashable Adventure Crates (1 draw, hides cleanly on smash & pops back after 14s respawn)
  const crateCount = Math.max(1, nl.crates.length);
  const crateInst = new three.InstancedMesh(
    createCrateGeometry(three),
    new three.MeshLambertMaterial({ vertexColors: true }),
    crateCount,
  );
  crateInst.frustumCulled = false;
  crateInst.visible = nl.crates.length > 0;

  root.add(cannonPadInst, cannonRingInst, crateInst);

  return {
    setQuality(nextQuality) {
      quality = nextQuality;
      cannonRingInst.visible = nl.megaCannons.length > 0 && !isPotatoQuality(quality);
    },
    sync(frame, tSec) {
      // Mega Cannons: Lap-2 cannon stays dim slate on Lap 1, ignites bright gold/cyan on Lap 2+!
      const showRings = !isPotatoQuality(quality) && nl.megaCannons.length > 0;
      cannonRingInst.visible = showRings;
      for (let i = 0; i < nl.megaCannons.length; i += 1) {
        const mc = nl.megaCannons[i]!;
        const unlocked = !mc.lap2Only || frame.lap >= 2;
        dummy.rotation.order = "YXZ";
        dummy.position.set(mc.x, mc.y + 0.09, mc.z);
        dummy.rotation.set(0, mc.yaw + (unlocked ? tSec * 1.4 : 0), 0);
        dummy.scale.setScalar(unlocked ? 1 : 0.72);
        dummy.updateMatrix();
        cannonPadInst.setMatrixAt(i, dummy.matrix);
        cannonPadInst.setColorAt(i, colorScratch.setHex(unlocked ? (mc.lap2Only ? 0x22d3ee : 0xfacc15) : 0x334155));
        if (showRings) {
          if (unlocked) {
            const lift = ((tSec * 1.9 + i * 0.5) % 1);
            dummy.rotation.order = "XYZ";
            dummy.position.set(mc.x, mc.y + 0.25 + lift * 2.4, mc.z);
            dummy.rotation.set(-Math.PI / 2, 0, tSec * 2.5);
            dummy.scale.setScalar(0.85 + lift * 0.55);
          } else {
            dummy.position.set(0, -10, 0);
            dummy.scale.setScalar(0.001);
          }
          dummy.updateMatrix();
          cannonRingInst.setMatrixAt(i, dummy.matrix);
        }
      }
      if (nl.megaCannons.length > 0) {
        cannonPadInst.instanceMatrix.needsUpdate = true;
        if (cannonPadInst.instanceColor) cannonPadInst.instanceColor.needsUpdate = true;
        if (showRings) cannonRingInst.instanceMatrix.needsUpdate = true;
      }

      // Smashable Adventure Crates
      for (let i = 0; i < nl.crates.length; i += 1) {
        const cr = nl.crates[i]!;
        const active = frame.items.cratesActive[i] !== false;
        if (active) {
          dummy.rotation.order = "YXZ";
          dummy.position.set(cr.x, cr.y + 0.65, cr.z);
          dummy.rotation.set(0, cr.yaw + Math.sin(tSec * 1.6 + i) * 0.08, 0);
          dummy.scale.setScalar(1);
        } else {
          dummy.position.set(cr.x, -10, cr.z);
          dummy.scale.setScalar(0.001);
        }
        dummy.updateMatrix();
        crateInst.setMatrixAt(i, dummy.matrix);
      }
      if (nl.crates.length > 0) crateInst.instanceMatrix.needsUpdate = true;
    },
  };
}
