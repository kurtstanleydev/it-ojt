import type { FpsBoxObstacle } from "@/lib/world/fps/fps-deathmap-layout";
import { getActiveFpsMap } from "@/lib/world/fps/fps-maps";
import type { FpsCombatantState } from "@/lib/world/fps/fps-types";

export const FPS_PLAYER_RADIUS = 0.44;
export const FPS_STAND_HEIGHT = 1.72;
export const FPS_CROUCH_HEIGHT = 1.18;
export const FPS_STAND_EYE = 1.54;
export const FPS_CROUCH_EYE = 1.04;
export const FPS_STEP_UP_MAX = 0.44;
export const FPS_BASE_RUN_SPEED = 7.4;
export const FPS_SPRINT_SPEED_MULT = 1.28;
export const FPS_CROUCH_SPEED_MULT = 0.56;
export const FPS_GROUND_ACCEL = 11.8;
export const FPS_GROUND_FRICTION = 7.6;
export const FPS_AIR_ACCEL = 3.4;
export const FPS_GRAVITY = 22.5;
export const FPS_JUMP_SPEED = 8.15;
export const FPS_COYOTE_TIME = 0.11;
export const FPS_JUMP_BUFFER = 0.12;
export const FPS_MAX_PITCH = 1.44; // ~82.5 deg

export {
  hasFpsLineOfSight,
  raycastFpsShotInto,
  raycastFpsWorld,
  type FpsRayHit,
} from "@/lib/world/fps/fps-raycast";

/** Evaluates ramp elevation at (x, z), or -Infinity if outside all ramps. */
export function sampleRampHeight(x: number, z: number): number {
  const ramps = getActiveFpsMap().ramps;
  let best = -Infinity;
  for (let i = 0; i < ramps.length; i += 1) {
    const r = ramps[i]!;
    if (x < r.minX || x > r.maxX || z < r.minZ || z > r.maxZ) continue;
    let t = 0;
    if (r.riseDir === "+z") t = (z - r.minZ) / Math.max(0.001, r.maxZ - r.minZ);
    else if (r.riseDir === "-z") t = (r.maxZ - z) / Math.max(0.001, r.maxZ - r.minZ);
    else if (r.riseDir === "+x") t = (x - r.minX) / Math.max(0.001, r.maxX - r.minX);
    else t = (r.maxX - x) / Math.max(0.001, r.maxX - r.minX);
    const y = r.yLow + Math.max(0, Math.min(1, t)) * (r.yHigh - r.yLow);
    if (y > best) best = y;
  }
  return best;
}

/** Computes highest walkable floor surface under a cylinder at (x, y, z). */
export function resolveFpsFloorHeight(x: number, y: number, z: number): number {
  let floorY = 0;
  const r = FPS_PLAYER_RADIUS * 0.85;
  const rampY = sampleRampHeight(x, z);
  if (rampY > floorY && rampY <= y + FPS_STEP_UP_MAX + 0.32) {
    floorY = rampY;
  }
  const boxes = getActiveFpsMap().boxes;
  for (let i = 0; i < boxes.length; i += 1) {
    const b = boxes[i]!;
    if (x + r <= b.minX || x - r >= b.maxX || z + r <= b.minZ || z - r >= b.maxZ) continue;
    if (b.maxY <= y + FPS_STEP_UP_MAX && b.maxY > floorY) {
      floorY = b.maxY;
    }
  }
  return floorY;
}

/** Checks if standing up from crouch is blocked by a ceiling/tunnel roof. */
export function hasHeadroomToStand(x: number, y: number, z: number): boolean {
  const r = FPS_PLAYER_RADIUS * 0.85;
  const topY = y + FPS_STAND_HEIGHT;
  const boxes = getActiveFpsMap().boxes;
  for (let i = 0; i < boxes.length; i += 1) {
    const b = boxes[i]!;
    if (x + r <= b.minX || x - r >= b.maxX || z + r <= b.minZ || z - r >= b.maxZ) continue;
    if (b.minY > y + 0.4 && b.minY < topY) return false;
  }
  return true;
}

/** Pushes combatant out of any horizontally overlapping solid AABBs (multi-pass slide). */
function resolveHorizontalCollisions(c: FpsCombatantState, height: number): void {
  const map = getActiveFpsMap();
  const r = FPS_PLAYER_RADIUS;
  const limitX = map.halfX - r - 0.1;
  const limitZ = map.halfZ - r - 0.1;
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < map.boxes.length; i += 1) {
      const b = map.boxes[i]!;
      if (c.y + height <= b.minY + 0.04 || c.y >= b.maxY - FPS_STEP_UP_MAX) continue;
      const closestX = Math.max(b.minX, Math.min(c.x, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(c.z, b.maxZ));
      const dx = c.x - closestX;
      const dz = c.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq >= r * r) continue;
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const pen = r - dist;
        const nx = dx / dist;
        const nz = dz / dist;
        c.x += nx * pen;
        c.z += nz * pen;
        const vn = c.vx * nx + c.vz * nz;
        if (vn < 0) {
          c.vx -= vn * nx;
          c.vz -= vn * nz;
        }
      } else {
        const penL = Math.abs(c.x - b.minX);
        const penR = Math.abs(b.maxX - c.x);
        const penN = Math.abs(c.z - b.minZ);
        const penS = Math.abs(b.maxZ - c.z);
        const m = Math.min(penL, penR, penN, penS);
        if (m === penL) { c.x = b.minX - r; if (c.vx > 0) c.vx = 0; }
        else if (m === penR) { c.x = b.maxX + r; if (c.vx < 0) c.vx = 0; }
        else if (m === penN) { c.z = b.minZ - r; if (c.vz > 0) c.vz = 0; }
        else { c.z = b.maxZ + r; if (c.vz < 0) c.vz = 0; }
      }
    }

    // Solid ramp side-wall collision (prevents walking sideways through solid ramp wedges!)
    for (let i = 0; i < map.ramps.length; i += 1) {
      const rp = map.ramps[i]!;
      const closestX = Math.max(rp.minX, Math.min(c.x, rp.maxX));
      const closestZ = Math.max(rp.minZ, Math.min(c.z, rp.maxZ));
      const dx = c.x - closestX;
      const dz = c.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq >= r * r) continue;
      const rampY = sampleRampHeight(closestX, closestZ);
      if (rampY <= c.y + FPS_STEP_UP_MAX + 0.32) continue;
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const pen = r - dist;
        const nx = dx / dist;
        const nz = dz / dist;
        c.x += nx * pen;
        c.z += nz * pen;
        const vn = c.vx * nx + c.vz * nz;
        if (vn < 0) {
          c.vx -= vn * nx;
          c.vz -= vn * nz;
        }
      } else {
        const penL = Math.abs(c.x - rp.minX);
        const penR = Math.abs(rp.maxX - c.x);
        if (penL < penR) { c.x = rp.minX - r; if (c.vx > 0) c.vx = 0; }
        else { c.x = rp.maxX + r; if (c.vx < 0) c.vx = 0; }
      }
    }

    if (c.x < -limitX) { c.x = -limitX; if (c.vx < 0) c.vx = 0; }
    else if (c.x > limitX) { c.x = limitX; if (c.vx > 0) c.vx = 0; }
    if (c.z < -limitZ) { c.z = -limitZ; if (c.vz < 0) c.vz = 0; }
    else if (c.z > limitZ) { c.z = limitZ; if (c.vz > 0) c.vz = 0; }
  }
}

export function stepCombatantPhysics(
  c: FpsCombatantState,
  moveX: number,
  moveZ: number,
  jumpPressed: boolean,
  crouchHeld: boolean,
  speedMult: number,
  dt: number,
  sprintHeld = false,
): void {
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));

  // Crouch state with ceiling clearance check
  if (crouchHeld) {
    c.crouching = true;
  } else if (c.crouching && hasHeadroomToStand(c.x, c.y, c.z)) {
    c.crouching = false;
  }
  const targetEye = c.crouching ? FPS_CROUCH_EYE : FPS_STAND_EYE;
  c.eyeHeight += (targetEye - c.eyeHeight) * Math.min(1, clampedDt * 16);
  const bodyHeight = c.crouching ? FPS_CROUCH_HEIGHT : FPS_STAND_HEIGHT;

  // Coyote time & jump buffer
  if (c.grounded) c.coyoteTimer = FPS_COYOTE_TIME;
  else c.coyoteTimer = Math.max(0, c.coyoteTimer - clampedDt);

  if (jumpPressed) c.jumpBufferTimer = FPS_JUMP_BUFFER;
  else c.jumpBufferTimer = Math.max(0, c.jumpBufferTimer - clampedDt);

  // Convert local wish input (moveX right, moveZ forward) into world wish direction.
  // Convention: yaw=0 faces +Z, yaw=PI faces -Z; forward = (sin(yaw), cos(yaw)), right = (-cos(yaw), sin(yaw))
  const sinY = Math.sin(c.yaw);
  const cosY = Math.cos(c.yaw);
  let wishX = sinY * moveZ - cosY * moveX;
  let wishZ = cosY * moveZ + sinY * moveX;
  const wishMag = Math.hypot(wishX, wishZ);
  if (wishMag > 1e-4) {
    const inv = Math.min(1, wishMag) / wishMag;
    wishX *= inv;
    wishZ *= inv;
  }

  c.sprinting = sprintHeld && !c.crouching && !c.scoped && moveZ > 0.15;
  const maxSpeed =
    FPS_BASE_RUN_SPEED *
    speedMult *
    (c.crouching ? FPS_CROUCH_SPEED_MULT : c.sprinting ? FPS_SPRINT_SPEED_MULT : 1.0) *
    (c.scoped ? 0.62 : 1.0);

  if (c.grounded) {
    // Ground friction
    const speed = Math.hypot(c.vx, c.vz);
    if (speed > 0.001) {
      const drop = Math.max(speed, 2.2) * FPS_GROUND_FRICTION * clampedDt;
      const nextSpeed = Math.max(0, speed - drop) / speed;
      c.vx *= nextSpeed;
      c.vz *= nextSpeed;
    }
    // Ground acceleration (Source-style projection for responsive counter-strafing)
    const wishSpeed = Math.min(1, wishMag) * maxSpeed;
    if (wishSpeed > 0.001) {
      const dirX = wishX / Math.min(1, wishMag);
      const dirZ = wishZ / Math.min(1, wishMag);
      const currentProj = c.vx * dirX + c.vz * dirZ;
      const addSpeed = wishSpeed - currentProj;
      if (addSpeed > 0) {
        const accelSpeed = Math.min(addSpeed, FPS_GROUND_ACCEL * maxSpeed * clampedDt);
        c.vx += accelSpeed * dirX;
        c.vz += accelSpeed * dirZ;
      }
    }
  } else {
    // Air acceleration (enables smooth air-strafing without infinite bunnyhop exploits)
    const wishSpeed = Math.min(1, wishMag) * Math.min(maxSpeed, 4.4);
    if (wishSpeed > 0.001) {
      const dirX = wishX / Math.min(1, wishMag);
      const dirZ = wishZ / Math.min(1, wishMag);
      const currentProj = c.vx * dirX + c.vz * dirZ;
      const addSpeed = wishSpeed - currentProj;
      if (addSpeed > 0) {
        const accelSpeed = Math.min(addSpeed, FPS_AIR_ACCEL * maxSpeed * clampedDt);
        c.vx += accelSpeed * dirX;
        c.vz += accelSpeed * dirZ;
      }
    }
  }

  // Execute buffered jump if within coyote window
  if (c.jumpBufferTimer > 0 && c.coyoteTimer > 0) {
    c.vy = FPS_JUMP_SPEED;
    c.grounded = false;
    c.coyoteTimer = 0;
    c.jumpBufferTimer = 0;
  }

  // Integrate horizontal + collide
  c.x += c.vx * clampedDt;
  c.z += c.vz * clampedDt;
  resolveHorizontalCollisions(c, bodyHeight);

  // Gravity & vertical floor/ceiling resolution
  c.vy -= FPS_GRAVITY * clampedDt;
  const nextY = c.y + c.vy * clampedDt;
  const floorY = resolveFpsFloorHeight(c.x, c.y, c.z);

  // Ceiling hit check when rising
  if (c.vy > 0) {
    const r = FPS_PLAYER_RADIUS * 0.85;
    const boxes = getActiveFpsMap().boxes;
    for (let i = 0; i < boxes.length; i += 1) {
      const b = boxes[i]!;
      if (c.x + r <= b.minX || c.x - r >= b.maxX || c.z + r <= b.minZ || c.z - r >= b.maxZ) continue;
      if (b.minY >= c.y + bodyHeight - 0.1 && b.minY < nextY + bodyHeight) {
        c.y = b.minY - bodyHeight;
        c.vy = 0;
        break;
      }
    }
  }

  if (nextY <= floorY + (c.grounded && c.vy <= 0 ? 0.18 : 0.001)) {
    c.y = floorY;
    if (c.vy < 0) c.vy = 0;
    c.grounded = true;
  } else {
    c.y = nextY;
    c.grounded = false;
  }

  // Walk bob phase
  const horizSpeed = Math.hypot(c.vx, c.vz);
  if (c.grounded && horizSpeed > 0.35) {
    c.walkPhase += clampedDt * horizSpeed * 1.45;
  }
}
