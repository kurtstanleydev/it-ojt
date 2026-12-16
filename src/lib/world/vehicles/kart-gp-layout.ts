/**
 * Pure 3D-meter layout data for the dedicated full-scale OJT Grand Prix Karting Circuit
 * (~510m per lap, 8.6m wide asphalt ribbon, technical esses, hairpin, S-chicane & parabolica).
 * Zero Three.js runtime imports so physics, 3D arena builder, HUD radar SVG, and Vitest share 1:1 truth.
 */

export interface GpPoint2D {
  readonly x: number;
  readonly z: number;
}

export interface GpBoostPadSpec {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
}

export interface GpTurnSignSpec {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly kind: "chevron" | "brake-100" | "brake-50";
}

export const GP_TRACK_HALF_WIDTH_M = 4.3;
export const GP_CURB_OUTER_M = 4.78;
export const GP_WALL_HALF_WIDTH_M = 7.4;

/**
 * 16-waypoint CCW full-scale Grand Prix technical circuit (~190m x 150m footprint):
 * - W0..W1: East Pit Straight (heading North -Z)
 * - W2..W5: Sweeping High-Speed North Esses
 * - W6..W7: Tight NW Hairpin ("La Horquilla")
 * - W8..W10: Technical West-Infield S-Chicane ("Mabini Chicane")
 * - W11..W13: Flat-Out South Turbo Chute
 * - W14..W15: Double-Apex Sweeper ("Manila Parabolica")
 */
export const GP_CONTROL_WAYPOINTS: readonly GpPoint2D[] = [
  { x: 58, z: 10 },   // W0: Start/Finish Line (Pit Straight heading straight North -Z)
  { x: 58, z: -28 },  // W1: Turn 1 Braking Zone
  { x: 46, z: -56 },  // W2: Turn 1 Apex
  { x: 18, z: -64 },  // W3: North Crest
  { x: -12, z: -46 }, // W4: North Esse Left
  { x: -42, z: -60 }, // W5: North Esse Right
  { x: -72, z: -48 }, // W6: Hairpin Entry ("La Horquilla")
  { x: -76, z: -18 }, // W7: Hairpin Exit
  { x: -50, z: -2 },  // W8: Mabini Chicane Entry
  { x: -40, z: 18 },  // W9: Mabini Chicane Apex
  { x: -58, z: 36 },  // W10: Chicane Exit
  { x: -60, z: 58 },  // W11: South Sweeper Entry
  { x: -26, z: 68 },  // W12: South Turbo Chute
  { x: 20, z: 66 },   // W13: South Chute End
  { x: 52, z: 54 },   // W14: Manila Parabolica
  { x: 58, z: 34 },   // W15: Final Exit onto Pit Straight
] as const;

const SUBDIVS = 8;

function buildGpSpline(): readonly GpPoint2D[] {
  const wp = GP_CONTROL_WAYPOINTS;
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

/** 128-point smooth Catmull-Rom GP centerline (shared 1:1 by physics, 3D ribbon, curbs & HUD radar). */
export const GP_SPLINE_POINTS: readonly GpPoint2D[] = buildGpSpline();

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

function wrapAngle(a: number): number {
  let d = a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function buildPrecomputedGpLoop(): PrecomputedGpLoop {
  const pts = GP_SPLINE_POINTS;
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

export const GP_PRECOMPUTED_LOOP: PrecomputedGpLoop = buildPrecomputedGpLoop();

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

function buildGpBoostPads(): readonly GpBoostPadSpec[] {
  const pts = GP_SPLINE_POINTS;
  const n = pts.length;
  // 4 strategic risk-reward boost pads: North Crest, Hairpin Exit, South Chute, Parabolica Entry
  const specs: ReadonlyArray<readonly [number, number]> = [
    [24, -1.2],
    [60, 0.0],
    [96, 1.3],
    [108, -1.3],
  ];
  return specs.map(([idx, lateral]) => {
    const prev = pts[(idx - 1 + n) % n]!;
    const cur = pts[idx % n]!;
    const nxt = pts[(idx + 1) % n]!;
    const dx = nxt.x - prev.x;
    const dz = nxt.z - prev.z;
    const tLen = Math.hypot(dx, dz) || 1;
    const rx = -dz / tLen;
    const rz = dx / tLen;
    return { x: cur.x + rx * lateral, z: cur.z + rz * lateral, yaw: Math.atan2(dx, dz) };
  });
}

export const GP_BOOST_PADS: readonly GpBoostPadSpec[] = buildGpBoostPads();

/** Gravel runoff zones flanking major braking/hairpin/chicane corners (visual + heavy grip drag). */
export const GP_GRAVEL_TRAPS: ReadonlyArray<{
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly rotY: number;
}> = [
  { x: 52, z: -66, w: 18, d: 8.5, rotY: 0.52 },
  { x: -83, z: -42, w: 11, d: 24, rotY: 0.14 },
  { x: -69, z: 46, w: 11, d: 18, rotY: -0.22 },
  { x: 60, z: 60, w: 16, d: 9.5, rotY: -0.58 },
];

/** Exact oriented-rectangle gravel runoff check for zero-GC kart physics. */
export function isInsideGpGravelTrap(x: number, z: number): boolean {
  for (let i = 0; i < GP_GRAVEL_TRAPS.length; i += 1) {
    const g = GP_GRAVEL_TRAPS[i]!;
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

export const GP_RADAR_VIEWBOX = "-94 -80 176 168";
