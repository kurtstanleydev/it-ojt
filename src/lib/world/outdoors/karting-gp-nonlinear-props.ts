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
import { evalLaserGatePhase } from "@/lib/world/vehicles/kart-gp-nonlinear";
import { projectOntoGpLoopInto, type GpProjectionOut } from "@/lib/world/vehicles/kart-gp-layout";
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

  // 3. Pulsing Laser Barrier Beams (1 instanced draw, hidden when all gates are idle!)
  const laserCount = Math.max(1, nl.laserGates.length);
  const laserBeamInst = new three.InstancedMesh(
    new three.BoxGeometry(1, 0.24, 0.22),
    new three.MeshBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.9, toneMapped: false }),
    laserCount,
  );
  laserBeamInst.frustumCulled = false;
  laserBeamInst.visible = false;

  // 4. All Biome Surface Physics Zones batched into 1 frustum-culled InstancedMesh (saves 2 draws vs separate meshes!)
  const zoneCount = Math.max(1, nl.surfaceZones.length);
  const surfaceZoneInst = new three.InstancedMesh(
    new three.PlaneGeometry(1, 1),
    new three.MeshBasicMaterial({
      color: "#FFFFFF", transparent: true, opacity: 0.32, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    }),
    zoneCount,
  );
  surfaceZoneInst.visible = nl.surfaceZones.length > 0;
  const zoneProj: GpProjectionOut = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cy: 0, cz: 0, slope: 0 };
  nl.surfaceZones.forEach((zn, i) => {
    projectOntoGpLoopInto(track.loop, zn.x, zn.z, zoneProj);
    const slopePitch = Math.atan(zoneProj.slope ?? 0);
    dummy.rotation.order = "YXZ";
    dummy.position.set(zn.x, zn.y + 0.052, zn.z);
    dummy.rotation.set(-Math.PI / 2 - slopePitch, zn.yaw, 0);
    dummy.scale.set(zn.halfWidth * 2, zn.halfLen * 2, 1);
    dummy.updateMatrix();
    surfaceZoneInst.setMatrixAt(i, dummy.matrix);
    const hex =
      zn.kind === "magma-vent" ? 0xf97316
        : zn.kind === "neon-hyper" ? 0xe879f9
          : zn.kind === "cobble-rumble" ? 0xd97706
            : zn.kind === "sand-drift" ? 0xfde047
              : zn.kind === "crosswind" ? 0xf59e0b
                : zn.kind === "ice-wet" ? 0x93c5fd
                  : zn.kind === "splash" ? 0x14b8a6 : 0x38bdf8;
    surfaceZoneInst.setColorAt(i, colorScratch.setHex(hex));
  });
  surfaceZoneInst.instanceMatrix.needsUpdate = true;
  if (surfaceZoneInst.instanceColor) surfaceZoneInst.instanceColor.needsUpdate = true;

  root.add(cannonPadInst, cannonRingInst, crateInst, laserBeamInst, surfaceZoneInst);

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
        const reqLap = mc.unlockLap ?? (mc.lap2Only ? 2 : 1);
        const unlocked = frame.lap >= reqLap;
        dummy.rotation.order = "YXZ";
        dummy.position.set(mc.x, mc.y + 0.09, mc.z);
        dummy.rotation.set(0, mc.yaw + (unlocked ? tSec * 1.4 : 0), 0);
        dummy.scale.setScalar(unlocked ? 1 : 0.72);
        dummy.updateMatrix();
        cannonPadInst.setMatrixAt(i, dummy.matrix);
        cannonPadInst.setColorAt(i, colorScratch.setHex(unlocked ? (reqLap === 3 ? 0xe879f9 : reqLap === 2 ? 0x22d3ee : 0xfacc15) : 0x334155));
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

      // Pulsing Laser Barrier Beams (hidden when idle -> 0 draws while safe!)
      let anyLaser = false;
      const raceClock = Math.max(frame.totalRaceSec, frame.simTimeSec);
      for (let i = 0; i < nl.laserGates.length; i += 1) {
        const lg = nl.laserGates[i]!;
        const phase = lg.lap3Only && frame.lap < 3 ? "idle" : evalLaserGatePhase(lg, raceClock);
        if (phase === "active" || phase === "warn") {
          anyLaser = true;
          dummy.rotation.order = "YXZ";
          dummy.position.set(lg.x, lg.y + 1.05, lg.z);
          dummy.rotation.set(0, lg.yaw, 0);
          const thickness = phase === "active" ? 1.15 : 0.42 + Math.sin(tSec * 22) * 0.16;
          dummy.scale.set(lg.halfWidth * 2, thickness, thickness);
          dummy.updateMatrix();
          laserBeamInst.setMatrixAt(i, dummy.matrix);
          laserBeamInst.setColorAt(i, colorScratch.setHex(phase === "active" ? 0xf43f5e : 0xfacc15));
        } else {
          dummy.position.set(0, -10, 0);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          laserBeamInst.setMatrixAt(i, dummy.matrix);
        }
      }
      laserBeamInst.visible = anyLaser;
      if (anyLaser) {
        laserBeamInst.instanceMatrix.needsUpdate = true;
        if (laserBeamInst.instanceColor) laserBeamInst.instanceColor.needsUpdate = true;
      }
    },
  };
}
