import type { SpatialHitboxGrid } from "@/lib/world/hitboxes";
import { OUTDOOR_WORLD_BOUNDS } from "@/lib/world/layout";

// Calibrated 1:1 with 3D models at SCALE_3D = 0.025 (1m = 40px):
// Motorcycles (~1.90m long x 0.65m wide) & BAYAN Jeepney (~4.35m long x 1.65m wide).
export const MOTO_CAPSULE_HALF_LEN = 25;
export const MOTO_CAPSULE_RADIUS = 13;
export const JEEP_CAPSULE_HALF_LEN = 54;
export const JEEP_CAPSULE_RADIUS = 33;

const MOTO_STATIC_PROBES: readonly number[] = [-23, 23];

export interface VehicleObstaclePose {
  readonly id: string;
  readonly wx: number;
  readonly wy: number;
  readonly yaw: number;
  readonly claimed?: boolean;
  readonly isKamote?: boolean;
}

export interface JeepObstaclePose {
  readonly wx: number;
  readonly wy: number;
  readonly yaw: number;
  readonly carryingPlayer?: boolean;
}

/**
 * Exact Oriented Stadium / Capsule collision solver:
 * projects `pos` onto the vehicle's longitudinal spine segment `[-halfLen, +halfLen]`
 * and ejects smoothly along the true surface normal (or perpendicularly sideways if centered).
 */
export function pushCircleOutOfVehicleCapsule(
  pos: { x: number; y: number },
  r: number,
  vx: number,
  vy: number,
  vYaw: number,
  halfLen: number,
  vRadius: number,
): boolean {
  const relX = pos.x - vx;
  const relY = pos.y - vy;
  // Fast squared-distance broadphase early-out skips trig calls for distant vehicles.
  const maxReach = halfLen + vRadius + r;
  if (relX * relX + relY * relY >= maxReach * maxReach) return false;
  const sinY = Math.sin(vYaw);
  const cosY = Math.cos(vYaw);
  // Project onto forward axis (sinY, cosY) and clamp to [-halfLen, +halfLen]
  const proj = Math.max(-halfLen, Math.min(halfLen, relX * sinY + relY * cosY));
  const closestX = vx + sinY * proj;
  const closestY = vy + cosY * proj;
  const dx = pos.x - closestX;
  const dy = pos.y - closestY;
  const minDist = r + vRadius;
  const dSq = dx * dx + dy * dy;

  if (dSq >= minDist * minDist) return false;
  if (dSq < 1e-6) {
    // Center lies directly on the vehicle's spine — eject cleanly sideways!
    pos.x = closestX + cosY * minDist;
    pos.y = closestY - sinY * minDist;
    return true;
  }
  const d = Math.sqrt(dSq);
  const push = minDist - d;
  pos.x += (dx / d) * push;
  pos.y += (dy / d) * push;
  return true;
}

/**
 * Resolves solid collisions between a walking avatar and ALL live motorcycles
 * (unclaimed parked bikes + roaming AI bikes) plus the roaming BAYAN Jeepney.
 */
export function resolveWalkingVehicleCollisions(
  x: number,
  y: number,
  avatarRadius: number,
  parkedBikes: readonly VehicleObstaclePose[],
  roamingMotos: readonly VehicleObstaclePose[],
  jeep: JeepObstaclePose,
): { x: number; y: number; bumped: boolean } {
  const pos = { x, y };
  let bumped = false;

  for (let i = 0; i < parkedBikes.length; i += 1) {
    const b = parkedBikes[i]!;
    if (b.claimed) continue;
    if (
      pushCircleOutOfVehicleCapsule(
        pos,
        avatarRadius,
        b.wx,
        b.wy,
        b.yaw,
        MOTO_CAPSULE_HALF_LEN,
        MOTO_CAPSULE_RADIUS,
      )
    ) {
      bumped = true;
    }
  }

  for (let i = 0; i < roamingMotos.length; i += 1) {
    const m = roamingMotos[i]!;
    if (
      pushCircleOutOfVehicleCapsule(
        pos,
        avatarRadius,
        m.wx,
        m.wy,
        m.yaw,
        MOTO_CAPSULE_HALF_LEN,
        MOTO_CAPSULE_RADIUS,
      )
    ) {
      bumped = true;
    }
  }

  if (
    !jeep.carryingPlayer &&
    pushCircleOutOfVehicleCapsule(
      pos,
      avatarRadius,
      jeep.wx,
      jeep.wy,
      jeep.yaw,
      JEEP_CAPSULE_HALF_LEN,
      JEEP_CAPSULE_RADIUS,
    )
  ) {
    bumped = true;
  }

  pos.x = Math.max(OUTDOOR_WORLD_BOUNDS.minX, Math.min(OUTDOOR_WORLD_BOUNDS.maxX, pos.x));
  pos.y = Math.max(OUTDOOR_WORLD_BOUNDS.minY, Math.min(OUTDOOR_WORLD_BOUNDS.maxY, pos.y));
  return { x: pos.x, y: pos.y, bumped };
}

/**
 * Resolves full oriented motorcycle hitbox movement against static world geometry,
 * unclaimed parked bikes, roaming AI bikes, and the Bayan Jeepney (front tire & tail never clip walls!).
 */
export function resolveRidingMotorcycleCollisions(
  x: number,
  y: number,
  dx: number,
  dy: number,
  yaw: number,
  activeBikeId: string,
  hitboxGrid: SpatialHitboxGrid,
  parkedBikes: readonly VehicleObstaclePose[],
  roamingMotos: readonly VehicleObstaclePose[],
  jeep: JeepObstaclePose,
): { x: number; y: number; hitWorld: boolean; hitVehicle: boolean; hitKamote: boolean } {
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const moveDist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.min(10, Math.ceil(moveDist / 12)));
  const stepDx = dx / steps;
  const stepDy = dy / steps;

  let cx = x;
  let cy = y;
  let hitWorld = false;
  let hitVehicle = false;
  let hitKamote = false;
  const probe = { x: 0, y: 0 };
  const staticOut = { x: 0, y: 0 };

  for (let s = 0; s < steps; s += 1) {
    cx += stepDx;
    cy += stepDy;

    // 1. Resolve both Front & Rear wheel/body probes against static world hitboxes (zero GC)!
    for (let p = 0; p < MOTO_STATIC_PROBES.length; p += 1) {
      const off = MOTO_STATIC_PROBES[p]!;
      const ox = sinY * off;
      const oy = cosY * off;
      hitboxGrid.resolveCircleMoveInto(
        staticOut,
        cx + ox,
        cy + oy,
        0,
        0,
        MOTO_CAPSULE_RADIUS,
        OUTDOOR_WORLD_BOUNDS,
        2,
      );
      const corrX = staticOut.x - (cx + ox);
      const corrY = staticOut.y - (cy + oy);
      if (Math.abs(corrX) > 0.02 || Math.abs(corrY) > 0.02) {
        cx += corrX;
        cy += corrY;
        hitWorld = true;
      }
    }

    // 2. Resolve both ends against unclaimed parked motorcycles, roaming AI bikes & Bayan Jeepney!
    for (let p = 0; p < MOTO_STATIC_PROBES.length; p += 1) {
      const off = MOTO_STATIC_PROBES[p]!;
      const ox = sinY * off;
      const oy = cosY * off;
      probe.x = cx + ox;
      probe.y = cy + oy;

      for (let i = 0; i < parkedBikes.length; i += 1) {
        const b = parkedBikes[i]!;
        if (b.claimed || b.id === activeBikeId) continue;
        if (
          pushCircleOutOfVehicleCapsule(
            probe,
            MOTO_CAPSULE_RADIUS,
            b.wx,
            b.wy,
            b.yaw,
            MOTO_CAPSULE_HALF_LEN,
            MOTO_CAPSULE_RADIUS,
          )
        ) {
          hitVehicle = true;
        }
      }

      for (let i = 0; i < roamingMotos.length; i += 1) {
        const m = roamingMotos[i]!;
        if (
          pushCircleOutOfVehicleCapsule(
            probe,
            MOTO_CAPSULE_RADIUS,
            m.wx,
            m.wy,
            m.yaw,
            MOTO_CAPSULE_HALF_LEN,
            MOTO_CAPSULE_RADIUS,
          )
        ) {
          hitVehicle = true;
          if (m.isKamote) hitKamote = true;
        }
      }

      if (
        !jeep.carryingPlayer &&
        pushCircleOutOfVehicleCapsule(
          probe,
          MOTO_CAPSULE_RADIUS,
          jeep.wx,
          jeep.wy,
          jeep.yaw,
          JEEP_CAPSULE_HALF_LEN,
          JEEP_CAPSULE_RADIUS,
        )
      ) {
        hitVehicle = true;
      }

      cx = probe.x - ox;
      cy = probe.y - oy;
    }

    cx = Math.max(OUTDOOR_WORLD_BOUNDS.minX + 18, Math.min(OUTDOOR_WORLD_BOUNDS.maxX - 18, cx));
    cy = Math.max(OUTDOOR_WORLD_BOUNDS.minY + 18, Math.min(OUTDOOR_WORLD_BOUNDS.maxY - 18, cy));
  }

  return { x: cx, y: cy, hitWorld, hitVehicle, hitKamote };
}
