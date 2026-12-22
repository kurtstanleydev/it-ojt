import type { FpsBoxObstacle } from "@/lib/world/fps/fps-deathmap-layout";
import { getActiveFpsMap } from "@/lib/world/fps/fps-maps";
import type { FpsCombatantState } from "@/lib/world/fps/fps-types";

export interface FpsRayHit {
  hit: boolean;
  dist: number;
  x: number;
  y: number;
  z: number;
  targetId: string | null;
  headshot: boolean;
}

const WALL_RAY_SCRATCH = { hit: false, dist: 0 };

/** Analytical ray vs AABB slab intersection. Returns distance >= 0 or -1 on miss. */
function intersectRayBox(
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number,
  b: FpsBoxObstacle,
  maxDist: number,
): number {
  let tMin = 0;
  let tMax = maxDist;

  if (Math.abs(dx) < 1e-7) {
    if (ox < b.minX || ox > b.maxX) return -1;
  } else {
    const inv = 1 / dx;
    let t1 = (b.minX - ox) * inv;
    let t2 = (b.maxX - ox) * inv;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return -1;
  }

  if (Math.abs(dy) < 1e-7) {
    if (oy < b.minY || oy > b.maxY) return -1;
  } else {
    const inv = 1 / dy;
    let t1 = (b.minY - oy) * inv;
    let t2 = (b.maxY - oy) * inv;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return -1;
  }

  if (Math.abs(dz) < 1e-7) {
    if (oz < b.minZ || oz > b.maxZ) return -1;
  } else {
    const inv = 1 / dz;
    let t1 = (b.minZ - oz) * inv;
    let t2 = (b.maxZ - oz) * inv;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return -1;
  }

  return tMin >= 0 ? tMin : -1;
}

/** Analytical ray vs solid ramp wedge intersection (exact 1D slope check across [tMin, tMax]). */
function intersectRayRamp(
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number,
  rp: { minX: number; maxX: number; minZ: number; maxZ: number; yLow: number; yHigh: number; riseDir: "+z" | "-z" | "+x" | "-x" },
  maxDist: number,
): number {
  let tMin = 0;
  let tMax = maxDist;
  const checkSlab = (o: number, d: number, lo: number, hi: number): boolean => {
    if (Math.abs(d) < 1e-7) return o >= lo && o <= hi;
    const inv = 1 / d;
    let t1 = (lo - o) * inv;
    let t2 = (hi - o) * inv;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    return tMin <= tMax;
  };
  if (!checkSlab(ox, dx, rp.minX, rp.maxX)) return -1;
  if (!checkSlab(oy, dy, 0, rp.yHigh)) return -1;
  if (!checkSlab(oz, dz, rp.minZ, rp.maxZ)) return -1;

  const span = rp.yHigh - rp.yLow;
  let s0 = rp.yLow;
  let ds = 0;
  if (rp.riseDir === "+z") {
    const inv = 1 / Math.max(0.001, rp.maxZ - rp.minZ);
    s0 = rp.yLow + (oz - rp.minZ) * inv * span;
    ds = dz * inv * span;
  } else if (rp.riseDir === "-z") {
    const inv = 1 / Math.max(0.001, rp.maxZ - rp.minZ);
    s0 = rp.yLow + (rp.maxZ - oz) * inv * span;
    ds = -dz * inv * span;
  } else if (rp.riseDir === "+x") {
    const inv = 1 / Math.max(0.001, rp.maxX - rp.minX);
    s0 = rp.yLow + (ox - rp.minX) * inv * span;
    ds = dx * inv * span;
  } else {
    const inv = 1 / Math.max(0.001, rp.maxX - rp.minX);
    s0 = rp.yLow + (rp.maxX - ox) * inv * span;
    ds = -dx * inv * span;
  }
  const a = dy - ds;
  const b = oy - s0 - 0.04;
  if (b + a * tMin <= 0) return tMin;
  if (a < -1e-7) {
    const tCross = -b / a;
    if (tCross >= tMin && tCross <= tMax) return tCross;
  }
  return -1;
}

/** Raycasts against all arena walls/crates + solid ramp wedges + floor plane y=0. */
export function raycastFpsWorld(
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number,
  maxDist: number,
): { hit: boolean; dist: number } {
  let best = maxDist;
  let hit = false;
  if (dy < -1e-5 && oy > 0) {
    const tFloor = -oy / dy;
    if (tFloor > 0 && tFloor < best) {
      best = tFloor;
      hit = true;
    }
  }
  const map = getActiveFpsMap();
  for (let i = 0; i < map.boxes.length; i += 1) {
    const t = intersectRayBox(ox, oy, oz, dx, dy, dz, map.boxes[i]!, best);
    if (t >= 0 && t < best) {
      best = t;
      hit = true;
    }
  }
  for (let i = 0; i < map.ramps.length; i += 1) {
    const t = intersectRayRamp(ox, oy, oz, dx, dy, dz, map.ramps[i]!, best);
    if (t >= 0 && t < best) {
      best = t;
      hit = true;
    }
  }
  WALL_RAY_SCRATCH.hit = hit;
  WALL_RAY_SCRATCH.dist = best;
  return WALL_RAY_SCRATCH;
}

/** Exact ray-vs-sphere intersection for crisp headshots. */
function intersectRaySphere(
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number,
  cx: number, cy: number, cz: number,
  radius: number,
  maxDist: number,
): number {
  const lx = ox - cx;
  const ly = oy - cy;
  const lz = oz - cz;
  const b = lx * dx + ly * dy + lz * dz;
  const c = lx * lx + ly * ly + lz * lz - radius * radius;
  const disc = b * b - c;
  if (disc < 0) return -1;
  const t = -b - Math.sqrt(disc);
  return t >= 0 && t <= maxDist ? t : -1;
}

/** Raycasts a shot against world geometry AND enemy combatant head/body hitboxes. */
export function raycastFpsShotInto(
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number,
  maxDist: number,
  shooterId: string,
  shooterTeam: string,
  combatants: readonly FpsCombatantState[],
  out: FpsRayHit,
): FpsRayHit {
  const wall = raycastFpsWorld(ox, oy, oz, dx, dy, dz, maxDist);
  let bestDist = wall.dist;
  let hitAny = wall.hit;
  let hitTargetId: string | null = null;
  let hitHead = false;

  for (let i = 0; i < combatants.length; i += 1) {
    const t = combatants[i]!;
    if (!t.alive || t.id === shooterId) continue;
    if (shooterTeam !== "ffa" && t.team === shooterTeam) continue;

    const headY = t.y + (t.crouching ? 1.04 : 1.48);
    const tHead = intersectRaySphere(ox, oy, oz, dx, dy, dz, t.x, headY, t.z, 0.34, bestDist);
    if (tHead >= 0 && tHead < bestDist) {
      bestDist = tHead;
      hitAny = true;
      hitTargetId = t.id;
      hitHead = true;
    }

    const bodyTop = t.y + (t.crouching ? 0.96 : 1.32);
    const bodyBox: FpsBoxObstacle = {
      id: t.id,
      kind: "crate",
      minX: t.x - 0.36,
      maxX: t.x + 0.36,
      minY: t.y,
      maxY: bodyTop,
      minZ: t.z - 0.36,
      maxZ: t.z + 0.36,
    };
    const tBody = intersectRayBox(ox, oy, oz, dx, dy, dz, bodyBox, bestDist);
    if (tBody >= 0 && tBody < bestDist) {
      bestDist = tBody;
      hitAny = true;
      hitTargetId = t.id;
      hitHead = false;
    }
  }

  out.hit = hitAny;
  out.dist = bestDist;
  out.x = ox + dx * bestDist;
  out.y = oy + dy * bestDist;
  out.z = oz + dz * bestDist;
  out.targetId = hitTargetId;
  out.headshot = hitHead;
  return out;
}

/** True if point A has unobstructed line-of-sight to point B. */
export function hasFpsLineOfSight(
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.05) return true;
  const res = raycastFpsWorld(ax, ay, az, dx / dist, dy / dist, dz / dist, Math.max(0.01, dist - 0.02));
  return !res.hit;
}
