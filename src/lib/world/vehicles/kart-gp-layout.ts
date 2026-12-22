/**
 * Pure 3D-meter spline, O(1) hinted projection, and runoff math shared 1:1 by all 6 Grand Prix
 * Karting circuits (`kart-gp-tracks.ts`), physics, 3D GP arenas, HUD radar SVG, and Vitest.
 */
import {
  buildAirRingAfterRamp,
  buildSweeperSpec,
  type GpAirRingSpec,
  type GpCoinSlot,
  type GpCrusherSpec,
  type GpPulseHazardSpec,
  type GpSpringPadSpec,
  type GpSweeperSpec,
} from "@/lib/world/vehicles/kart-gp-hazards";

export interface GpPoint2D {
  readonly x: number;
  readonly z: number;
}

export type GpElevationWave = readonly [number, number, number]; // [centerIdx, halfSpanIdx, peakHeightM]
export type GpNarrowZone = readonly [number, number, number]; // [centerIdx, halfSpanIdx, targetHalfWidthM]

export interface GpOrientedSpot {
  readonly x: number;
  readonly z: number;
  readonly y?: number;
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
  readonly pointsY: Float32Array;
  readonly pointsZ: Float32Array;
  readonly halfWidths: Float32Array;
  readonly cumLen: Float32Array;
  readonly segLen: Float32Array;
  readonly segYaw: Float32Array;
  readonly segTurnRate: Float32Array;
  readonly totalLength: number;
}

export interface GpLoopSample {
  x: number;
  y?: number;
  z: number;
  yaw: number;
  slope?: number;
  halfWidth?: number;
  turnRate: number;
  segmentIndex: number;
}

export interface GpProjectionOut {
  dist: number;
  lateral: number;
  segYaw: number;
  cx: number;
  cy?: number;
  cz: number;
  slope?: number;
  halfWidth?: number;
  segIndex?: number;
}

export const GP_TRACK_HALF_WIDTH_M = 10.6;
export const GP_CURB_OUTER_M = 11.4;
export const GP_WALL_HALF_WIDTH_M = 13.6;
export const GP_ITEM_BOX_SPACING_M = 6.2;
export const GP_START_FINISH_POS: GpPoint2D = { x: 104, z: 24 };

const SUBDIVS = 8;
const HINT_WINDOW_HALF = 10;
const HINT_FALLBACK_SQ = 18 * 18;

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

export function buildPrecomputedGpLoopFromSpline(
  pts: readonly GpPoint2D[],
  elevationWaves: readonly GpElevationWave[] = [],
  narrowZones: readonly GpNarrowZone[] = [],
): PrecomputedGpLoop {
  const n = pts.length;
  const pointsX = new Float32Array(n);
  const pointsY = new Float32Array(n);
  const pointsZ = new Float32Array(n);
  const halfWidths = new Float32Array(n);
  const segLen = new Float32Array(n);
  const segYaw = new Float32Array(n);
  const segTurnRate = new Float32Array(n);
  const cumLen = new Float32Array(n + 1);
  for (let i = 0; i < n; i += 1) {
    pointsX[i] = pts[i]!.x;
    pointsZ[i] = pts[i]!.z;
    // Keep Start/Finish Pit Straight (idx < 16 or idx > n - 16) flat at y=0 and full width
    let y = 0;
    let hw = GP_TRACK_HALF_WIDTH_M;
    if (i >= 16 && i <= n - 16) {
      for (let w = 0; w < elevationWaves.length; w += 1) {
        const [cIdx, span, peak] = elevationWaves[w]!;
        const d = Math.abs(i - cIdx);
        if (d < span) {
          const u = 0.5 * (1 + Math.cos((d / span) * Math.PI));
          y += peak * u * u;
        }
      }
      for (let z = 0; z < narrowZones.length; z += 1) {
        const [cIdx, span, targetHw] = narrowZones[z]!;
        const d = Math.abs(i - cIdx);
        if (d < span) {
          const u = 0.5 * (1 + Math.cos((d / span) * Math.PI));
          hw = Math.min(hw, GP_TRACK_HALF_WIDTH_M + (targetHw - GP_TRACK_HALF_WIDTH_M) * u);
        }
      }
    }
    pointsY[i] = y;
    halfWidths[i] = hw;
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
  return { pointsX, pointsY, pointsZ, halfWidths, cumLen, segLen, segYaw, segTurnRate, totalLength: acc };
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

export function placeSweeperOnSpline(
  pts: readonly GpPoint2D[],
  idx: number,
  amplitude: number,
  speedRad: number,
  phase: number,
  radius = 1.05,
): GpSweeperSpec {
  const n = pts.length;
  const prev = pts[(idx - 1 + n) % n]!;
  const cur = pts[((idx % n) + n) % n]!;
  const nxt = pts[(idx + 1) % n]!;
  return buildSweeperSpec(cur.x, cur.z, nxt.x - prev.x, nxt.z - prev.z, amplitude, speedRad, phase, radius);
}

export function computeRadarViewBox(pts: readonly GpPoint2D[], pad = 32): string {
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
  out.y = loop.pointsY[idx]! + (loop.pointsY[nxt]! - loop.pointsY[idx]!) * t;
  out.z = loop.pointsZ[idx]! + (loop.pointsZ[nxt]! - loop.pointsZ[idx]!) * t;
  out.slope = (loop.pointsY[nxt]! - loop.pointsY[idx]!) / loop.segLen[idx]!;
  out.halfWidth = loop.halfWidths[idx]! + (loop.halfWidths[nxt]! - loop.halfWidths[idx]!) * t;
  const y0 = loop.segYaw[idx]!;
  const y1 = loop.segYaw[nxt]!;
  out.yaw = y0 + wrapAngle(y1 - y0) * t;
  out.turnRate = loop.segTurnRate[idx]! + (loop.segTurnRate[nxt]! - loop.segTurnRate[idx]!) * t;
  out.segmentIndex = idx;
  return out;
}

function testSegmentProjection(
  loop: PrecomputedGpLoop,
  i: number,
  n: number,
  px: number,
  pz: number,
  bestSq: number,
  bestIdx: number,
  out: GpProjectionOut,
): number {
  const nxt = (i + 1) % n;
  const ax = loop.pointsX[i]!;
  const az = loop.pointsZ[i]!;
  const vx = loop.pointsX[nxt]! - ax;
  const vz = loop.pointsZ[nxt]! - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-6) return bestSq;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  const cx = ax + vx * t;
  const cz = az + vz * t;
  const dx = px - cx;
  const dz = pz - cz;
  const dSq = dx * dx + dz * dz;
  const strictlyCloser = dSq < bestSq - 1e-10;
  const tiedLowerIndex = Math.abs(dSq - bestSq) <= 1e-10 && (bestIdx < 0 || i < bestIdx);
  if (strictlyCloser || tiedLowerIndex) {
    const segLen = Math.sqrt(lenSq);
    const signedCross = dx * -vz + dz * vx;
    const distFromCenter = Math.sqrt(dSq);
    const rawDist = loop.cumLen[i]! + t * segLen;
    out.dist = rawDist >= loop.totalLength - 1e-4 ? 0 : rawDist;
    out.segYaw = loop.segYaw[i]!;
    out.cx = cx;
    out.cy = loop.pointsY[i]! + (loop.pointsY[nxt]! - loop.pointsY[i]!) * t;
    out.cz = cz;
    out.slope = (loop.pointsY[nxt]! - loop.pointsY[i]!) / segLen;
    out.halfWidth = loop.halfWidths[i]! + (loop.halfWidths[nxt]! - loop.halfWidths[i]!) * t;
    out.lateral = distFromCenter === 0 ? 0 : signedCross >= 0 ? distFromCenter : -distFromCenter;
    out.segIndex = i;
    return dSq;
  }
  return bestSq;
}

/**
 * Projects any 3D point `(px, pz)` onto a GP centerline loop with zero allocations.
 * When `hintSeg` is supplied, scans the 21-segment local window `[hintSeg-10..hintSeg+10]`
 * first (~8.5x faster than full scan) and falls back cleanly on teleports or window boundary hits.
 */
export function projectOntoGpLoopInto(
  loop: PrecomputedGpLoop,
  px: number,
  pz: number,
  out: GpProjectionOut,
  hintSeg?: number,
): GpProjectionOut {
  const n = loop.pointsX.length;
  let bestSq = Number.POSITIVE_INFINITY;
  let bestIdx = -1;

  if (hintSeg !== undefined && hintSeg >= 0 && hintSeg < n) {
    let bestOffset = 0;
    for (let off = -HINT_WINDOW_HALF; off <= HINT_WINDOW_HALF; off += 1) {
      const idx = (hintSeg + off + n) % n;
      const prevIdx = out.segIndex;
      const nextBest = testSegmentProjection(loop, idx, n, px, pz, bestSq, bestIdx, out);
      if (nextBest < bestSq || (out.segIndex === idx && prevIdx !== idx)) {
        bestSq = nextBest;
        bestIdx = idx;
        bestOffset = off;
      }
    }
    if (bestSq <= HINT_FALLBACK_SQ && Math.abs(bestOffset) < HINT_WINDOW_HALF) {
      return out;
    }
    bestSq = Number.POSITIVE_INFINITY;
    bestIdx = -1;
  }

  for (let i = 0; i < n; i += 1) {
    const nextBest = testSegmentProjection(loop, i, n, px, pz, bestSq, bestIdx, out);
    if (out.segIndex === i) bestIdx = i;
    bestSq = nextBest;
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

// Default OJT International Circuit (1.64 km, 16.8m wide asphalt, straight East Pit Straight x = 104)
export const GP_CONTROL_WAYPOINTS: readonly GpPoint2D[] = [
  { x: 104, z: 24 },    { x: 104, z: -44 },   { x: 104, z: -110 },  { x: 80, z: -176 },
  { x: 16, z: -214 },   { x: -50, z: -182 },  { x: -120, z: -214 }, { x: -198, z: -222 },
  { x: -272, z: -188 }, { x: -310, z: -120 }, { x: -292, z: -42 },  { x: -226, z: 12 },
  { x: -186, z: 68 },   { x: -236, z: 126 },  { x: -268, z: 186 },  { x: -206, z: 226 },
  { x: -122, z: 222 },  { x: -38, z: 214 },   { x: 42, z: 218 },    { x: 96, z: 184 },
  { x: 104, z: 132 },   { x: 104, z: 80 },
] as const;

export const GP_ELEVATION_WAVES: readonly GpElevationWave[] = [
  [54, 24, 6.8],
  [112, 26, 8.2],
];
export const GP_NARROW_ZONES: readonly GpNarrowZone[] = [
  [54, 14, 6.8],
  [112, 16, 6.6],
];
export const GP_SPLINE_POINTS: readonly GpPoint2D[] = buildGpSplineFromWaypoints(GP_CONTROL_WAYPOINTS);
export const GP_PRECOMPUTED_LOOP: PrecomputedGpLoop = buildPrecomputedGpLoopFromSpline(GP_SPLINE_POINTS, GP_ELEVATION_WAVES, GP_NARROW_ZONES);
export const GP_SPRING_PADS: readonly GpSpringPadSpec[] = ([[40, -2.8, 1], [100, 2.8, -1], [138, -2.6, 1]] as const).map(([idx, lat, dir]) => {
  const p = placeSpotOnSpline(GP_SPLINE_POINTS, idx, lat);
  return { x: p.x, z: p.z, y: GP_PRECOMPUTED_LOOP.pointsY[idx] ?? 0, yaw: p.yaw, radius: 1.45, bounceDir: dir };
});
export const GP_BOOST_PADS: readonly GpOrientedSpot[] = ([
  [10, 0.0], [34, -2.5], [54, 2.4], [82, 0.0], [108, 2.6], [128, -2.4], [140, 2.5], [156, 0.0],
] as const).map(([idx, lat]) => ({ ...placeSpotOnSpline(GP_SPLINE_POINTS, idx, lat), y: GP_PRECOMPUTED_LOOP.pointsY[idx] ?? 0 }));
export const GP_JUMP_RAMPS: readonly GpOrientedSpot[] = ([[48, 2.2], [92, -2.1], [136, 2.2]] as const).map(([idx, lat]) => ({
  ...placeSpotOnSpline(GP_SPLINE_POINTS, idx, lat), y: GP_PRECOMPUTED_LOOP.pointsY[idx] ?? 0,
}));
export const GP_AIR_RINGS: readonly GpAirRingSpec[] = GP_JUMP_RAMPS.map((r) => {
  const proj: GpProjectionOut = { dist: 0, lateral: 0, segYaw: 0, cx: 0, cy: 0, cz: 0 };
  projectOntoGpLoopInto(GP_PRECOMPUTED_LOOP, r.x + Math.sin(r.yaw) * 10.6, r.z + Math.cos(r.yaw) * 10.6, proj);
  return buildAirRingAfterRamp(r.x, r.z, r.yaw, 10.6, proj.cy ?? r.y ?? 0);
});
export const GP_OIL_SLICKS: readonly GpOilSlickSpec[] = ([
  [28, 2.4, 2.0], [64, -2.3, 2.05], [86, 2.3, 1.95], [104, -2.4, 2.0], [122, 2.2, 2.05], [148, -2.2, 2.0],
] as const).map(([idx, lat, radius]) => ({ ...placeSpotOnSpline(GP_SPLINE_POINTS, idx, lat), radius }));
export const GP_CHICANE_CONES: readonly GpConeObstacleSpec[] = ([
  [38, -7.8], [39, -7.8], [43, 7.8], [44, 7.8], [96, 7.8], [97, 7.8], [101, -7.8], [102, -7.8], [144, -7.8], [145, -7.8],
] as const).map(([idx, lat]) => ({ ...placeSpotOnSpline(GP_SPLINE_POINTS, idx, lat), radius: 0.72 }));
export const GP_SWEEPERS: readonly GpSweeperSpec[] = ([
  [58, 7.4, 1.55, 0.2], [114, 7.4, 1.75, 2.1], [146, 7.6, 1.65, 4.0],
] as const).map(([idx, amp, spd, phase]) => placeSweeperOnSpline(GP_SPLINE_POINTS, idx, amp, spd, phase));
export const GP_PULSE_HAZARDS: readonly GpPulseHazardSpec[] = ([
  [74, 0.0, 2.55, 5.2, 1.65, 1.15, 0.6],
  [126, 0.0, 2.55, 5.0, 1.6, 1.1, 2.8],
] as const).map(([idx, lat, radius, periodSec, activeDurSec, warnDurSec, phaseOffsetSec]) => {
  const p = placeSpotOnSpline(GP_SPLINE_POINTS, idx, lat);
  return { x: p.x, z: p.z, yaw: p.yaw, radius, periodSec, activeDurSec, warnDurSec, phaseOffsetSec };
});
export const GP_CRUSHERS: readonly GpCrusherSpec[] = ([
  [68, 0, 3.1, 4.8, 1.35, 1.1, 0.4],
  [132, 0, 3.1, 4.6, 1.35, 1.05, 2.3],
] as const).map(([idx, lat, halfWidth, periodSec, downDurSec, warnDurSec, phaseOffsetSec]) => {
  const p = placeSpotOnSpline(GP_SPLINE_POINTS, idx, lat);
  return { x: p.x, z: p.z, yaw: p.yaw, halfWidth, periodSec, downDurSec, warnDurSec, phaseOffsetSec };
});

/** Places 18 golden Mario-Kart-style coins in 6 racing-line arcs of 3 along any closed spline. */
export function buildTrackCoinSlots(pts: readonly GpPoint2D[]): readonly GpCoinSlot[] {
  const groups: ReadonlyArray<readonly [number, number]> = [
    [22, -2.4], [52, 2.6], [78, -2.5], [106, 2.4], [134, -2.3], [160, 0.0],
  ];
  const slots: GpCoinSlot[] = [];
  let id = 0;
  for (const [baseIdx, lat] of groups) {
    for (let k = 0; k < 3; k += 1) {
      const p = placeSpotOnSpline(pts, baseIdx + k * 2, lat);
      slots.push({ id, x: p.x, z: p.z });
      id += 1;
    }
  }
  return slots;
}

export const GP_COIN_SLOTS: readonly GpCoinSlot[] = buildTrackCoinSlots(GP_SPLINE_POINTS);
export const GP_ITEM_BOX_SLOTS: readonly GpItemBoxSlot[] = ([14, 44, 80, 116, 150] as const).flatMap(
  (rowIdx, r) =>
    ([-GP_ITEM_BOX_SPACING_M, 0, GP_ITEM_BOX_SPACING_M] as const).map((lat, c) => {
      const p = placeSpotOnSpline(GP_SPLINE_POINTS, rowIdx, lat);
      return { id: r * 3 + c, x: p.x, z: p.z, yaw: p.yaw };
    }),
);
export const GP_GRAVEL_TRAPS: readonly GpRunoffTrapSpec[] = [
  { x: 94, z: -188, w: 30, d: 13, rotY: 0.52 },
  { x: -324, z: -124, w: 14, d: 40, rotY: 0.14 },
  { x: -282, z: 184, w: 14, d: 34, rotY: -0.36 },
  { x: -214, z: 240, w: 30, d: 13, rotY: -0.18 },
  { x: 112, z: 192, w: 28, d: 13, rotY: -0.62 },
  { x: -50, z: -156, w: 24, d: 11, rotY: 0.04 },
];

export function isInsideGpGravelTrap(x: number, z: number): boolean {
  return isInsideRunoffTraps(GP_GRAVEL_TRAPS, x, z);
}

export const GP_RADAR_VIEWBOX = computeRadarViewBox(GP_SPLINE_POINTS);
