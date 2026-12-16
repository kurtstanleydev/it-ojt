/**
 * Pure 3D-meter layout data for the dedicated full-scale OJT Grand Prix Karting Circuit
 * (~1,080m+ per lap, 9.4m wide asphalt ribbon, jump ramps, oil slicks, chicane cones,
 * rotating ? Item Boxes, 6 turbo boost pads & 6 gravel runoff traps).
 * Zero Three.js runtime imports so physics, 3D arena builder, HUD radar SVG & Vitest share 1:1 truth.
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

export const GP_TRACK_HALF_WIDTH_M = 4.7;
export const GP_CURB_OUTER_M = 5.22;
export const GP_WALL_HALF_WIDTH_M = 8.4;
export const GP_START_FINISH_POS: GpPoint2D = { x: 104, z: 24 };

/**
 * 22-waypoint CCW full-scale Grand Prix Championship circuit (~260m x 240m footprint, ~1,100m lap):
 * - W0..W2: 120m East Pit Straight (dead-straight North -Z along x = 104)
 * - W3..W7: Fast Turn 1 Sweeper & High-Speed North Esses
 * - W8..W10: Wide NW Hairpin ("La Horquilla") w/ deep gravel trap
 * - W11..W14: West Infield Stadium Curve & Mabini Technical S-Chicane
 * - W15..W18: 165m Flat-Out South Turbo Chute w/ Jump Ramps & Skybridge
 * - W19..W21: Double-Apex Manila Parabolica -> Pit Straight Sprint
 */
export const GP_CONTROL_WAYPOINTS: readonly GpPoint2D[] = [
  { x: 104, z: 24 },   // W0: Start/Finish Line (Pit Straight heading straight North -Z)
  { x: 104, z: -26 },  // W1: Mid Pit Straight
  { x: 104, z: -72 },  // W2: Turn 1 Heavy Braking Zone
  { x: 84, z: -116 },  // W3: Turn 1 Fast Sweeper Apex
  { x: 40, z: -130 },  // W4: North Crest
  { x: 0, z: -92 },    // W5: North Esse Left Apex
  { x: -44, z: -126 }, // W6: North Esse Right Crest
  { x: -98, z: -130 }, // W7: Back-North High-Speed Entry
  { x: -144, z: -106 },// W8: NW Hairpin Entry ("La Horquilla")
  { x: -162, z: -58 }, // W9: NW Hairpin Wide Apex
  { x: -136, z: -18 }, // W10: Hairpin Exit Acceleration
  { x: -84, z: -4 },   // W11: Infield Stadium Entry
  { x: -72, z: 32 },   // W12: Stadium Apex
  { x: -116, z: 54 },  // W13: Mabini Chicane Swing
  { x: -146, z: 86 },  // W14: West-South Sweeper Entry
  { x: -114, z: 122 }, // W15: South Hairpin Sweeper
  { x: -58, z: 120 },  // W16: South Turbo Chute Entry (Jump Ramp #1)
  { x: -4, z: 114 },   // W17: Sector 2 Skybridge Straight
  { x: 48, z: 120 },   // W18: South Turbo Chute Exit (Jump Ramp #2)
  { x: 92, z: 104 },   // W19: Manila Parabolica Entry
  { x: 112, z: 76 },   // W20: Manila Parabolica Sweep
  { x: 104, z: 52 },   // W21: Final Exit straight onto Pit Grid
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

/** 176-point smooth Catmull-Rom GP centerline (shared 1:1 by physics, 3D ribbon, curbs & HUD radar). */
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

function placeOnSpline(idx: number, lateral: number): GpOrientedSpot {
  const pts = GP_SPLINE_POINTS;
  const n = pts.length;
  const prev = pts[(idx - 1 + n) % n]!;
  const cur = pts[idx % n]!;
  const nxt = pts[(idx + 1) % n]!;
  const dx = nxt.x - prev.x;
  const dz = nxt.z - prev.z;
  const tLen = Math.hypot(dx, dz) || 1;
  const rx = -dz / tLen;
  const rz = dx / tLen;
  return { x: cur.x + rx * lateral, z: cur.z + rz * lateral, yaw: Math.atan2(dx, dz) };
}

/** 6 Strategic Glowing Turbo Boost Pads across the 1.1 km GP circuit. */
export const GP_BOOST_PADS: readonly GpOrientedSpot[] = (
  [
    [10, 0.0],   // Pit Straight launch pad
    [34, -1.6],  // North Crest exit
    [82, 0.0],   // NW Hairpin exit burst
    [110, 1.8],  // Mabini Chicane exit
    [136, -1.6], // South Turbo Chute mid-lane
    [154, 1.5],  // Manila Parabolica entry
  ] as const
).map(([idx, lat]) => placeOnSpline(idx, lat));

/** 2 Striped Aerial Jump Ramps (launches karts airborne -> AIR BOOST! on landing). */
export const GP_JUMP_RAMPS: readonly GpOrientedSpot[] = (
  [
    [54, 1.4],   // North-West backstretch ramp
    [142, 1.5],  // South Turbo Chute skybridge launcher
  ] as const
).map(([idx, lat]) => placeOnSpline(idx, lat));

/** 5 Track-Side Glossy Oil Slick Hazards (risky racing lines -> brief fishtail unless shielded/boosting). */
export const GP_OIL_SLICKS: readonly GpOilSlickSpec[] = (
  [
    [28, 1.9, 1.85],   // Turn 1 outside trap
    [66, -1.7, 1.9],   // Hairpin entry inner oil patch
    [98, 1.8, 1.85],   // Stadium apex hazard
    [126, -1.8, 1.95], // South chute inner line
    [160, -1.5, 1.85], // Parabolica exit hazard
  ] as const
).map(([idx, lat, radius]) => {
  const p = placeOnSpline(idx, lat);
  return { x: p.x, z: p.z, radius };
});

/** 6 Apex Chicane Pylon / Traffic Cone Clusters forcing crisp corner entry lines. */
export const GP_CHICANE_CONES: readonly GpConeObstacleSpec[] = (
  [
    [40, -3.55], [41, -3.55], // North Esse inner apex cones
    [94, 3.6], [95, 3.6],     // Stadium outer curb pylons
    [105, -3.55], [106, -3.55], // Mabini Chicane apex bollards
  ] as const
).map(([idx, lat]) => {
  const p = placeOnSpline(idx, lat);
  return { x: p.x, z: p.z, radius: 0.72 };
});

/** 12 Rotating Holographic `?` Item Boxes arranged in 4 rows of 3 across all sectors! */
export const GP_ITEM_BOX_SLOTS: readonly GpItemBoxSlot[] = (
  [14, 58, 102, 146] as const
).flatMap((rowIdx, r) =>
  ([-2.6, 0, 2.6] as const).map((lat, c) => {
    const p = placeOnSpline(rowIdx, lat);
    return { id: r * 3 + c, x: p.x, z: p.z, yaw: p.yaw };
  }),
);

/** 6 Gravel Runoff Traps flanking heavy braking & hairpin corners. */
export const GP_GRAVEL_TRAPS: ReadonlyArray<{
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly rotY: number;
}> = [
  { x: 95, z: -124, w: 26, d: 10.5, rotY: 0.56 },
  { x: -170, z: -76, w: 13, d: 34, rotY: 0.22 },
  { x: -156, z: 74, w: 13, d: 28, rotY: -0.34 },
  { x: -122, z: 132, w: 26, d: 10, rotY: -0.25 },
  { x: 108, z: 108, w: 24, d: 10.5, rotY: -0.62 },
  { x: 0, z: -80, w: 20, d: 8.5, rotY: 0.04 },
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

export interface GpProjectionOut {
  dist: number;
  lateral: number;
  segYaw: number;
  cx: number;
  cz: number;
}

/** Projects any 3D point `(px, pz)` onto the GP centerline loop with zero allocations. */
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
      out.dist = loop.cumLen[i]! + t * segLen;
      out.segYaw = loop.segYaw[i]!;
      out.cx = cx;
      out.cz = cz;
      out.lateral = (dx * -vz + dz * vx) / segLen;
    }
  }
  return out;
}

export const GP_RADAR_VIEWBOX = "-180 -148 312 288";
