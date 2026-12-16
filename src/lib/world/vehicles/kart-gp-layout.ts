/**
 * Pure 3D-meter spline, projection, and runoff math shared 1:1 by all 6 Grand Prix Karting
 * circuits (`kart-gp-tracks.ts`), physics, 3D GP arenas, HUD radar SVG, and Vitest.
 */

export interface GpPoint2D {
  readonly x: number;
  readonly z: number;
}

export interface GpOrientedSpot {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
}

export interface GpOilSlickSpec {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

export interface GpConeObstacleSpec {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

export interface GpItemBoxSlot {
  readonly id: number;
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
}

export interface GpRunoffTrapSpec {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly rotY: number;
}

export interface PrecomputedGpLoop {
  readonly pointsX: Float32Array;
  readonly pointsZ: Float32Array;
  readonly cumLen: Float32Array;
  readonly segLen: Float32Array;
  readonly segYaw: Float32Array;
  readonly segTurnRate: Float32Array;
  readonly totalLength: number;
}

export interface GpLoopSample {
  x: number;
  z: number;
  yaw: number;
  turnRate: number;
  segmentIndex: number;
}

export interface GpProjectionOut {
  dist: number;
  lateral: number;
  segYaw: number;
  cx: number;
  cz: number;
}

export const GP_TRACK_HALF_WIDTH_M = 4.7;
export const GP_CURB_OUTER_M = 5.22;
export const GP_WALL_HALF_WIDTH_M = 8.4;
export const GP_START_FINISH_POS: GpPoint2D = { x: 104, z: 24 };

const SUBDIVS = 8;

function wrapAngle(a: number): number {
  let d = a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Subdivides a closed loop of control waypoints via Catmull-Rom spline (`waypoints.length * 8` pts). */
export function buildGpSplineFromWaypoints(wp: readonly GpPoint2D[]): readonly GpPoint2D[] {
  const n = wp.length;
  const out: GpPoint2D[] = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = wp[(i - 1 + n) % n]!;
    const p1 = wp[i]!;
    const p2 = wp[(i + 1) % n]!;
    const p3 = wp[(i + 2) % n]!;
    for (let s = 0; s < SUBDIVS; s += 1) {
      const t = s / SUBDIVS;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const z =
        0.5 *
        (2 * p1.z +
          (-p0.z + p2.z) * t +
          (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 +
          (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);
      out.push({ x, z });
    }
  }
  return out;
}

export function buildPrecomputedGpLoopFromSpline(pts: readonly GpPoint2D[]): PrecomputedGpLoop {
  const n = pts.length;
  const pointsX = new Float32Array(n);
  const pointsZ = new Float32Array(n);
  const segLen = new Float32Array(n);
  const segYaw = new Float32Array(n);
  const segTurnRate = new Float32Array(n);
  const cumLen = new Float32Array(n + 1);
  for (let i = 0; i < n; i += 1) {
    pointsX[i] = pts[i]!.x;
    pointsZ[i] = pts[i]!.z;
  }
  let acc = 0;
  for (let i = 0; i < n; i += 1) {
    const nxt = (i + 1) % n;
    const dx = pointsX[nxt]! - pointsX[i]!;
    const dz = pointsZ[nxt]! - pointsZ[i]!;
    const len = Math.max(0.001, Math.hypot(dx, dz));
    segLen[i] = len;
    segYaw[i] = Math.atan2(dx, dz);
    cumLen[i] = acc;
    acc += len;
  }
  cumLen[n] = acc;
  for (let i = 0; i < n; i += 1) {
    const prev = (i - 1 + n) % n;
    const nxt = (i + 1) % n;
    segTurnRate[i] = wrapAngle(segYaw[nxt]! - segYaw[prev]!) / (segLen[i]! + segLen[prev]!);
  }
  return { pointsX, pointsZ, cumLen, segLen, segYaw, segTurnRate, totalLength: acc };
}

export function placeSpotOnSpline(
  pts: readonly GpPoint2D[],
  idx: number,
  lateral: number,
): GpOrientedSpot {
  const n = pts.length;
  const prev = pts[(idx - 1 + n) % n]!;
  const cur = pts[((idx % n) + n) % n]!;
  const nxt = pts[(idx + 1) % n]!;
  const dx = nxt.x - prev.x;
  const dz = nxt.z - prev.z;
  const tLen = Math.hypot(dx, dz) || 1;
  const rx = -dz / tLen;
  const rz = dx / tLen;
  return { x: cur.x + rx * lateral, z: cur.z + rz * lateral, yaw: Math.atan2(dx, dz) };
}

export function computeRadarViewBox(pts: readonly GpPoint2D[], pad = 22): string {
  let minX = Infinity; let maxX = -Infinity;
  let minZ = Infinity; let maxZ = -Infinity;
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i]!;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  const w = maxX - minX + pad * 2;
  const h = maxZ - minZ + pad * 2;
  return `${Math.floor(minX - pad)} ${Math.floor(minZ - pad)} ${Math.ceil(w)} ${Math.ceil(h)}`;
}

export function sampleGpLoop(loop: PrecomputedGpLoop, rawDist: number, out: GpLoopSample): GpLoopSample {
  const len = loop.totalLength;
  const d = ((rawDist % len) + len) % len;
  const n = loop.segLen.length;
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (loop.cumLen[mid]! <= d) lo = mid;
    else hi = mid - 1;
  }
  const idx = lo;
  const nxt = (idx + 1) % n;
  const t = Math.max(0, Math.min(1, (d - loop.cumLen[idx]!) / loop.segLen[idx]!));
  out.x = loop.pointsX[idx]! + (loop.pointsX[nxt]! - loop.pointsX[idx]!) * t;
  out.z = loop.pointsZ[idx]! + (loop.pointsZ[nxt]! - loop.pointsZ[idx]!) * t;
  const y0 = loop.segYaw[idx]!;
  const y1 = loop.segYaw[nxt]!;
  out.yaw = y0 + wrapAngle(y1 - y0) * t;
  out.turnRate = loop.segTurnRate[idx]! + (loop.segTurnRate[nxt]! - loop.segTurnRate[idx]!) * t;
  out.segmentIndex = idx;
  return out;
}

/** Projects any 3D point `(px, pz)` onto a GP centerline loop with zero allocations. */
export function projectOntoGpLoopInto(
  loop: PrecomputedGpLoop,
  px: number,
  pz: number,
  out: GpProjectionOut,
): GpProjectionOut {
  const n = loop.pointsX.length;
  let bestSq = Number.POSITIVE_INFINITY;
  for (let i = 0; i < n; i += 1) {
    const nxt = (i + 1) % n;
    const ax = loop.pointsX[i]!;
    const az = loop.pointsZ[i]!;
    const vx = loop.pointsX[nxt]! - ax;
    const vz = loop.pointsZ[nxt]! - az;
    const lenSq = vx * vx + vz * vz;
    if (lenSq < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
    const cx = ax + vx * t;
    const cz = az + vz * t;
    const dx = px - cx;
    const dz = pz - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestSq) {
      bestSq = dSq;
      const segLen = Math.sqrt(lenSq);
      const signedCross = dx * -vz + dz * vx;
      const distFromCenter = Math.sqrt(dSq);
      out.dist = loop.cumLen[i]! + t * segLen;
      out.segYaw = loop.segYaw[i]!;
      out.cx = cx;
      out.cz = cz;
      out.lateral = distFromCenter === 0 ? 0 : signedCross >= 0 ? distFromCenter : -distFromCenter;
    }
  }
  return out;
}

/** Exact oriented-rectangle runoff check for zero-GC kart physics across any track's runoff traps. */
export function isInsideRunoffTraps(
  traps: readonly GpRunoffTrapSpec[],
  x: number,
  z: number,
): boolean {
  for (let i = 0; i < traps.length; i += 1) {
    const g = traps[i]!;
    const dx = x - g.x;
    const dz = z - g.z;
    const c = Math.cos(g.rotY);
    const s = Math.sin(g.rotY);
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    if (Math.abs(lx) <= g.w * 0.5 && Math.abs(lz) <= g.d * 0.5) return true;
  }
  return false;
}

// Default OJT International Circuit re-exports (backward compatible with existing tests & callers)
export const GP_CONTROL_WAYPOINTS: readonly GpPoint2D[] = [
  { x: 104, z: 24 },   { x: 104, z: -26 },  { x: 104, z: -72 },  { x: 84, z: -116 },
  { x: 40, z: -130 },  { x: 0, z: -92 },    { x: -44, z: -126 }, { x: -98, z: -130 },
  { x: -144, z: -106 },{ x: -162, z: -58 }, { x: -136, z: -18 }, { x: -84, z: -4 },
  { x: -72, z: 32 },   { x: -116, z: 54 },  { x: -146, z: 86 },  { x: -114, z: 122 },
  { x: -58, z: 120 },  { x: -4, z: 114 },   { x: 48, z: 120 },   { x: 92, z: 104 },
  { x: 112, z: 76 },   { x: 104, z: 52 },
] as const;

export const GP_SPLINE_POINTS: readonly GpPoint2D[] = buildGpSplineFromWaypoints(GP_CONTROL_WAYPOINTS);
export const GP_PRECOMPUTED_LOOP: PrecomputedGpLoop = buildPrecomputedGpLoopFromSpline(GP_SPLINE_POINTS);
export const GP_BOOST_PADS: readonly GpOrientedSpot[] = ([
  [10, 0.0], [34, -1.6], [82, 0.0], [110, 1.8], [136, -1.6], [154, 1.5],
] as const).map(([idx, lat]) => placeSpotOnSpline(GP_SPLINE_POINTS, idx, lat));
export const GP_JUMP_RAMPS: readonly GpOrientedSpot[] = ([
  [54, 1.4], [142, 1.5],
] as const).map(([idx, lat]) => placeSpotOnSpline(GP_SPLINE_POINTS, idx, lat));
export const GP_OIL_SLICKS: readonly GpOilSlickSpec[] = ([
  [28, 1.9, 1.85], [66, -1.7, 1.9], [98, 1.8, 1.85], [126, -1.8, 1.95], [160, -1.5, 1.85],
] as const).map(([idx, lat, radius]) => {
  const p = placeSpotOnSpline(GP_SPLINE_POINTS, idx, lat);
  return { x: p.x, z: p.z, radius };
});
export const GP_CHICANE_CONES: readonly GpConeObstacleSpec[] = ([
  [40, -3.55], [41, -3.55], [94, 3.6], [95, 3.6], [105, -3.55], [106, -3.55],
] as const).map(([idx, lat]) => {
  const p = placeSpotOnSpline(GP_SPLINE_POINTS, idx, lat);
  return { x: p.x, z: p.z, radius: 0.72 };
});
export const GP_ITEM_BOX_SLOTS: readonly GpItemBoxSlot[] = ([14, 58, 102, 146] as const).flatMap(
  (rowIdx, r) =>
    ([-3.05, 0, 3.05] as const).map((lat, c) => {
      const p = placeSpotOnSpline(GP_SPLINE_POINTS, rowIdx, lat);
      return { id: r * 3 + c, x: p.x, z: p.z, yaw: p.yaw };
    }),
);
export const GP_GRAVEL_TRAPS: readonly GpRunoffTrapSpec[] = [
  { x: 95, z: -124, w: 26, d: 10.5, rotY: 0.56 },
  { x: -170, z: -76, w: 13, d: 34, rotY: 0.22 },
  { x: -156, z: 74, w: 13, d: 28, rotY: -0.34 },
  { x: -122, z: 132, w: 26, d: 10, rotY: -0.25 },
  { x: 108, z: 108, w: 24, d: 10.5, rotY: -0.62 },
  { x: 0, z: -80, w: 20, d: 8.5, rotY: 0.04 },
];

export function isInsideGpGravelTrap(x: number, z: number): boolean {
  return isInsideRunoffTraps(GP_GRAVEL_TRAPS, x, z);
}

export const GP_RADAR_VIEWBOX = computeRadarViewBox(GP_SPLINE_POINTS);
