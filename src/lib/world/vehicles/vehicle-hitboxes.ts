import type { SpatialHitboxGrid } from "@/lib/world/hitboxes";
import { OUTDOOR_WORLD_BOUNDS } from "@/lib/world/layout";

// Calibrated 1:1 with 3D models at SCALE_3D = 0.025 (1m = 40px):
// Motorcycles (~1.90m long x 0.65m wide), PH TODA Tricycles (left bike + right sidecar at lx = -0.82m),
// BAYAN / roaming Jeepneys (~4.35m long x 1.65m wide), and moving Town NPCs.
export const MOTO_CAPSULE_HALF_LEN = 25;
export const MOTO_CAPSULE_RADIUS = 13;
export const TRICYCLE_SIDECAR_OFFSET_X = -33; // -0.82m on driver's right side (-X in local rig)
export const TRICYCLE_SIDECAR_HALF_LEN = 26;
export const TRICYCLE_SIDECAR_RADIUS = 18;
export const JEEP_CAPSULE_HALF_LEN = 54;
export const JEEP_CAPSULE_RADIUS = 33;
export const JEEP_OBB_HALF_WIDTH = 35; // 0.875m half-width (body 0.79m + mirrors/arches)
export const JEEP_OBB_BACK_LEN = 86; // 2.15m rear bumper + rear step plate
export const JEEP_OBB_FRONT_LEN = 94; // 2.35m front hood + bullbar
export const NPC_COLLISION_RADIUS = 13;

interface LocalProbe {
  readonly lx: number;
  readonly lz: number;
  readonly radius: number;
}
const MOTO_STATIC_PROBES: readonly LocalProbe[] = [
  { lx: 0, lz: -23, radius: MOTO_CAPSULE_RADIUS },
  { lx: 0, lz: 23, radius: MOTO_CAPSULE_RADIUS },
];
const TRICYCLE_STATIC_PROBES: readonly LocalProbe[] = [
  { lx: 0, lz: -23, radius: MOTO_CAPSULE_RADIUS },
  { lx: 0, lz: 23, radius: MOTO_CAPSULE_RADIUS },
  { lx: TRICYCLE_SIDECAR_OFFSET_X, lz: -22, radius: 17 },
  { lx: TRICYCLE_SIDECAR_OFFSET_X, lz: 24, radius: 17 },
];

export interface VehicleObstaclePose {
  readonly id: string;
  readonly wx: number;
  readonly wy: number;
  readonly yaw: number;
  readonly claimed?: boolean;
  readonly isKamote?: boolean;
  readonly model?: string;
  readonly isTricycle?: boolean;
  /** Optional custom right-hand sidecar offset in world px (defaults to `TRICYCLE_SIDECAR_OFFSET_X`). */
  readonly sidecarOffsetX?: number;
}

export interface JeepObstaclePose {
  readonly wx: number;
  readonly wy: number;
  readonly yaw: number;
  readonly carryingPlayer?: boolean;
}

export interface NpcObstaclePose {
  readonly wx: number;
  readonly wy: number;
}

const EMPTY_JEEPS: readonly JeepObstaclePose[] = [];
const EMPTY_NPCS: readonly NpcObstaclePose[] = [];

function pushCircleOutOfPoint(
  pos: { x: number; y: number },
  r: number,
  ox: number,
  oy: number,
  oRadius: number,
): boolean {
  const dx = pos.x - ox;
  const dy = pos.y - oy;
  const minDist = r + oRadius;
  const dSq = dx * dx + dy * dy;
  if (dSq >= minDist * minDist) return false;
  if (dSq < 1e-6) {
    pos.x = ox + minDist;
    return true;
  }
  const d = Math.sqrt(dSq);
  const push = minDist - d;
  pos.x += (dx / d) * push;
  pos.y += (dy / d) * push;
  return true;
}

function pushCircleOutOfBikeOrTrike(
  pos: { x: number; y: number },
  r: number,
  v: VehicleObstaclePose,
): boolean {
  let hit = pushCircleOutOfVehicleCapsule(
    pos, r, v.wx, v.wy, v.yaw, MOTO_CAPSULE_HALF_LEN, MOTO_CAPSULE_RADIUS,
  );
  if (v.isTricycle || v.model === "tricycle") {
    // Local +X = driver left, -X = driver right -> world right-sidecar offset: (lx*cos, -lx*sin)
    const scOff = v.sidecarOffsetX ?? TRICYCLE_SIDECAR_OFFSET_X;
    const scWx = v.wx + scOff * Math.cos(v.yaw);
    const scWy = v.wy - scOff * Math.sin(v.yaw);
    if (
      pushCircleOutOfVehicleCapsule(
        pos, r, scWx, scWy, v.yaw, TRICYCLE_SIDECAR_HALF_LEN, TRICYCLE_SIDECAR_RADIUS,
      )
    ) {
      hit = true;
    }
  }
  return hit;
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
 * Exact Oriented Bounding Box (OBB) collision solver for boxy Philippine Jeepneys:
 * transforms circle center into local frame (forward = `(sinY, cosY)`, left = `(cosY, -sinY)`),
 * clamps against `[-halfW, +halfW] x [-backLen, +frontLen]`, and ejects cleanly along the shortest axis.
 */
export function pushCircleOutOfOrientedBox(
  pos: { x: number; y: number },
  r: number,
  vx: number,
  vy: number,
  vYaw: number,
  halfW: number,
  backLen: number,
  frontLen: number,
): boolean {
  const relX = pos.x - vx;
  const relY = pos.y - vy;
  const maxReach = Math.hypot(halfW, Math.max(backLen, frontLen)) + r;
  if (relX * relX + relY * relY >= maxReach * maxReach) return false;
  const sinY = Math.sin(vYaw);
  const cosY = Math.cos(vYaw);
  const localZ = relX * sinY + relY * cosY;
  const localX = relX * cosY - relY * sinY;
  const clampedX = Math.max(-halfW, Math.min(halfW, localX));
  const clampedZ = Math.max(-backLen, Math.min(frontLen, localZ));
  const dx = localX - clampedX;
  const dz = localZ - clampedZ;
  const dSq = dx * dx + dz * dz;
  if (dSq >= r * r) return false;

  let pushLx = 0;
  let pushLz = 0;
  if (dSq < 1e-6) {
    // Center is inside the Jeepney body -> eject out the nearest side/end face
    const toPosX = halfW - localX;
    const toNegX = localX + halfW;
    const toFront = frontLen - localZ;
    const toBack = localZ + backLen;
    const minPen = Math.min(toPosX, toNegX, toFront, toBack);
    if (minPen === toPosX) pushLx = toPosX + r;
    else if (minPen === toNegX) pushLx = -(toNegX + r);
    else if (minPen === toFront) pushLz = toFront + r;
    else pushLz = -(toBack + r);
  } else {
    const d = Math.sqrt(dSq);
    const push = r - d;
    pushLx = (dx / d) * push;
    pushLz = (dz / d) * push;
  }
  pos.x += pushLx * cosY + pushLz * sinY;
  pos.y += -pushLx * sinY + pushLz * cosY;
  return true;
}

/**
 * Resolves solid collisions between a walking/standing avatar and ALL live vehicles
 * (unclaimed parked bikes/tricycles, roaming AI bikes/tricycles, BAYAN + extra roaming Jeepneys)
 * plus moving Town NPCs.
 */
export function resolveWalkingVehicleCollisions(
  x: number,
  y: number,
  avatarRadius: number,
  parkedBikes: readonly VehicleObstaclePose[],
  roamingMotos: readonly VehicleObstaclePose[],
  jeep: JeepObstaclePose,
  extraJeeps: readonly JeepObstaclePose[] = EMPTY_JEEPS,
  npcs: readonly NpcObstaclePose[] = EMPTY_NPCS,
): { x: number; y: number; bumped: boolean } {
  const pos = { x, y };
  let bumped = false;

  for (let i = 0; i < parkedBikes.length; i += 1) {
    const b = parkedBikes[i]!;
    if (b.claimed) continue;
    if (pushCircleOutOfBikeOrTrike(pos, avatarRadius, b)) bumped = true;
  }

  for (let i = 0; i < roamingMotos.length; i += 1) {
    if (pushCircleOutOfBikeOrTrike(pos, avatarRadius, roamingMotos[i]!)) bumped = true;
  }

  if (
    !jeep.carryingPlayer &&
    pushCircleOutOfOrientedBox(
      pos, avatarRadius, jeep.wx, jeep.wy, jeep.yaw, JEEP_OBB_HALF_WIDTH, JEEP_OBB_BACK_LEN, JEEP_OBB_FRONT_LEN,
    )
  ) {
    bumped = true;
  }

  for (let i = 0; i < extraJeeps.length; i += 1) {
    const ej = extraJeeps[i]!;
    if (
      pushCircleOutOfOrientedBox(
        pos, avatarRadius, ej.wx, ej.wy, ej.yaw, JEEP_OBB_HALF_WIDTH, JEEP_OBB_BACK_LEN, JEEP_OBB_FRONT_LEN,
      )
    ) {
      bumped = true;
    }
  }

  for (let i = 0; i < npcs.length; i += 1) {
    const n = npcs[i]!;
    if (pushCircleOutOfPoint(pos, avatarRadius, n.wx, n.wy, NPC_COLLISION_RADIUS)) {
      bumped = true;
    }
  }

  pos.x = Math.max(OUTDOOR_WORLD_BOUNDS.minX, Math.min(OUTDOOR_WORLD_BOUNDS.maxX, pos.x));
  pos.y = Math.max(OUTDOOR_WORLD_BOUNDS.minY, Math.min(OUTDOOR_WORLD_BOUNDS.maxY, pos.y));
  return { x: pos.x, y: pos.y, bumped };
}

/**
 * Resolves full oriented motorcycle/tricycle hitbox movement against static world geometry,
 * unclaimed parked bikes/tricycles, roaming AI bikes/tricycles, BAYAN + extra Jeepneys & NPCs.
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
  extraJeeps: readonly JeepObstaclePose[] = EMPTY_JEEPS,
  npcs: readonly NpcObstaclePose[] = EMPTY_NPCS,
  isActiveTricycle = false,
): { x: number; y: number; hitWorld: boolean; hitVehicle: boolean; hitKamote: boolean } {
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const probes = isActiveTricycle ? TRICYCLE_STATIC_PROBES : MOTO_STATIC_PROBES;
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

    // 1. Resolve Front/Rear (plus Tricycle Sidecar) probes against static world hitboxes (zero GC)!
    for (let p = 0; p < probes.length; p += 1) {
      const pr = probes[p]!;
      const ox = pr.lx * cosY + pr.lz * sinY;
      const oy = -pr.lx * sinY + pr.lz * cosY;
      hitboxGrid.resolveCircleMoveInto(
        staticOut, cx + ox, cy + oy, 0, 0, pr.radius, OUTDOOR_WORLD_BOUNDS, 2,
      );
      const corrX = staticOut.x - (cx + ox);
      const corrY = staticOut.y - (cy + oy);
      if (Math.abs(corrX) > 0.02 || Math.abs(corrY) > 0.02) {
        cx += corrX;
        cy += corrY;
        hitWorld = true;
      }
    }

    // 2. Resolve probes against parked bikes/trikes, roaming AI traffic, all Jeepneys & NPCs!
    for (let p = 0; p < probes.length; p += 1) {
      const pr = probes[p]!;
      const ox = pr.lx * cosY + pr.lz * sinY;
      const oy = -pr.lx * sinY + pr.lz * cosY;
      probe.x = cx + ox;
      probe.y = cy + oy;

      for (let i = 0; i < parkedBikes.length; i += 1) {
        const b = parkedBikes[i]!;
        if (b.claimed || b.id === activeBikeId) continue;
        if (pushCircleOutOfBikeOrTrike(probe, pr.radius, b)) hitVehicle = true;
      }

      for (let i = 0; i < roamingMotos.length; i += 1) {
        const m = roamingMotos[i]!;
        if (pushCircleOutOfBikeOrTrike(probe, pr.radius, m)) {
          hitVehicle = true;
          if (m.isKamote) hitKamote = true;
        }
      }

      if (
        !jeep.carryingPlayer &&
        pushCircleOutOfOrientedBox(
          probe, pr.radius, jeep.wx, jeep.wy, jeep.yaw, JEEP_OBB_HALF_WIDTH, JEEP_OBB_BACK_LEN, JEEP_OBB_FRONT_LEN,
        )
      ) {
        hitVehicle = true;
      }

      for (let i = 0; i < extraJeeps.length; i += 1) {
        const ej = extraJeeps[i]!;
        if (
          pushCircleOutOfOrientedBox(
            probe, pr.radius, ej.wx, ej.wy, ej.yaw, JEEP_OBB_HALF_WIDTH, JEEP_OBB_BACK_LEN, JEEP_OBB_FRONT_LEN,
          )
        ) {
          hitVehicle = true;
        }
      }

      for (let i = 0; i < npcs.length; i += 1) {
        const n = npcs[i]!;
        if (pushCircleOutOfPoint(probe, pr.radius, n.wx, n.wy, NPC_COLLISION_RADIUS)) {
          hitVehicle = true;
        }
      }

      cx = probe.x - ox;
      cy = probe.y - oy;
    }

    cx = Math.max(OUTDOOR_WORLD_BOUNDS.minX + 18, Math.min(OUTDOOR_WORLD_BOUNDS.maxX - 18, cx));
    cy = Math.max(OUTDOOR_WORLD_BOUNDS.minY + 18, Math.min(OUTDOOR_WORLD_BOUNDS.maxY - 18, cy));
  }

  return { x: cx, y: cy, hitWorld, hitVehicle, hitKamote };
}
