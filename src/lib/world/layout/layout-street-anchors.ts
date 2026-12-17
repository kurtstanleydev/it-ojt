/**
 * Pure data anchors for outdoor city lighting, traffic signals, LTO/DPWH road signs,
 * and expressway lamps. Shared 1:1 across 3D builders (`street-poste.ts`,
 * `street-details.ts`, `street-traffic-signs.ts`, `outer-expansion.ts`) and
 * `layout-colliders.ts` — zero runtime Three.js or builder imports.
 */

/** 8 Philippine concrete utility poles ("poste") lining North & South Ring Blvd (~24m realistic spacing). */
export const POSTE_COORDS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly armDirZ: -1 | 1;
  readonly hasTransformer?: boolean;
}> = [
  { x: 220, y: 888, armDirZ: 1, hasTransformer: true },
  { x: 1180, y: 888, armDirZ: 1 },
  { x: 2020, y: 888, armDirZ: 1, hasTransformer: true },
  { x: 2980, y: 888, armDirZ: 1 },
  { x: 220, y: 2672, armDirZ: -1 },
  { x: 1180, y: 2672, armDirZ: -1, hasTransformer: true },
  { x: 2020, y: 2672, armDirZ: -1 },
  { x: 2980, y: 2672, armDirZ: -1, hasTransformer: true },
];

/**
 * 6 Ornate Vintage Cast-Iron Park Lanterns strictly in pedestrian park zones:
 * Studio Front Entry, Grand Wishing Plaza, and Campfire Meadow (zero boulevard duplication).
 */
export const VINTAGE_LAMP_COORDS: ReadonlyArray<{ readonly x: number; readonly y: number }> = [
  { x: 1446, y: 768 },
  { x: 1754, y: 768 },
  { x: 1378, y: 1520 },
  { x: 1822, y: 1520 },
  { x: 1486, y: 1848 },
  { x: 1714, y: 1848 },
];

/** 4 synchronized intersection traffic light poles at the major 4-way boulevard junctions. */
export const TRAFFIC_SIGNAL_COORDS: ReadonlyArray<{
  readonly x: number;
  readonly y: number;
  readonly armDirX: -1 | 1;
  readonly armDirZ: -1 | 1;
}> = [
  { x: 924, y: 892, armDirX: -1, armDirZ: 1 },
  { x: 2276, y: 892, armDirX: 1, armDirZ: 1 },
  { x: 924, y: 2668, armDirX: -1, armDirZ: -1 },
  { x: 2276, y: 2668, armDirX: 1, armDirZ: -1 },
];

export type RoadSignKind =
  | "stop"
  | "ped-xing"
  | "speed-30"
  | "keep-right"
  | "puj-loading"
  | "mc-lane"
  | "no-parking";

/** 6 Essential Philippine LTO/DPWH roadside traffic signs at real crosswalks & junctions. */
export const TRAFFIC_SIGN_SPECS: ReadonlyArray<{
  readonly kind: RoadSignKind;
  readonly x: number;
  readonly y: number;
  readonly rotY: number;
}> = [
  { kind: "ped-xing", x: 1476, y: 888, rotY: 0 },
  { kind: "ped-xing", x: 1724, y: 1212, rotY: Math.PI },
  { kind: "speed-30", x: 500, y: 1210, rotY: Math.PI / 2 },
  { kind: "puj-loading", x: 1040, y: 2348, rotY: 0 },
  { kind: "stop", x: -168, y: 1212, rotY: Math.PI },
  { kind: "stop", x: 3368, y: 2348, rotY: 0 },
];

/** 14 Outer Coastal Expressway solar lamp anchors (~35m realistic highway spacing, 1:1 collider matched). */
export const OUTER_LAMP_COORDS: ReadonlyArray<{ readonly x: number; readonly y: number }> = [
  { x: -1580, y: -1100 },
  { x: -180, y: -1100 },
  { x: 1020, y: -1100 },
  { x: 2980, y: -1100 },
  { x: 4580, y: -1100 },
  { x: -1580, y: 3880 },
  { x: -180, y: 3880 },
  { x: 1020, y: 3880 },
  { x: 2980, y: 3880 },
  { x: 4580, y: 3880 },
  { x: -2160, y: 300 },
  { x: -2160, y: 2400 },
  { x: 5360, y: 300 },
  { x: 5360, y: 2400 },
];

export interface SpeedHumpSpec {
  readonly x: number;
  readonly y: number;
  /** Length across the road (meters) when `horiz === true`; hump arch width when `horiz === false`. */
  readonly w: number;
  /** Hump arch width (meters) when `horiz === true`; length across the road when `horiz === false`. */
  readonly d: number;
  readonly horiz: boolean;
}

export const SPEED_HUMP_PEAK_M = 0.095;
const WORLD_PX_PER_M = 40;

/**
 * 6 crowned parabolic speed humps across inner avenues & flanking the North Blvd studio crosswalk.
 * Shared 1:1 between 3D instanced meshes (`ph-urban-road-props.ts`) and ground/suspension physics.
 */
export const SPEED_HUMP_SPECS: readonly SpeedHumpSpec[] = [
  { x: 790, y: 1480, w: 5.3, d: 0.78, horiz: true },
  { x: 790, y: 2080, w: 5.3, d: 0.78, horiz: true },
  { x: 2410, y: 1480, w: 5.3, d: 0.78, horiz: true },
  { x: 2410, y: 2080, w: 5.3, d: 0.78, horiz: true },
  { x: 1340, y: 1050, w: 0.78, d: 6.3, horiz: false },
  { x: 1860, y: 1050, w: 0.78, d: 6.3, horiz: false },
];

export interface SpeedHumpSample {
  heightM: number;
  humpIndex: number;
}

const NO_HUMP_SAMPLE: Readonly<SpeedHumpSample> = { heightM: 0, humpIndex: -1 };

/**
 * Evaluates exact parabolic speed-hump elevation (meters) into `out` with zero allocations.
 * Matches `createParabolicHumpGeometry` 1:1 (`sin(t * PI) * 0.095`).
 */
export function sampleSpeedHumpInto(wx: number, wy: number, out: SpeedHumpSample): SpeedHumpSample {
  for (let i = 0; i < SPEED_HUMP_SPECS.length; i += 1) {
    const h = SPEED_HUMP_SPECS[i]!;
    const halfX = h.w * WORLD_PX_PER_M * 0.5;
    const dx = wx - h.x;
    if (dx < -halfX || dx > halfX) continue;
    const halfY = h.d * WORLD_PX_PER_M * 0.5;
    const dy = wy - h.y;
    if (dy < -halfY || dy > halfY) continue;
    const crossNorm = h.horiz ? (dy / halfY + 1) * 0.5 : (dx / halfX + 1) * 0.5;
    out.heightM = Math.sin(crossNorm * Math.PI) * SPEED_HUMP_PEAK_M;
    out.humpIndex = i;
    return out;
  }
  out.heightM = 0;
  out.humpIndex = -1;
  return out;
}

/** Evaluates exact parabolic speed-hump elevation & index at world `(wx, wy)`. */
export function sampleSpeedHumpAt(wx: number, wy: number): Readonly<SpeedHumpSample> {
  for (let i = 0; i < SPEED_HUMP_SPECS.length; i += 1) {
    const h = SPEED_HUMP_SPECS[i]!;
    const halfX = h.w * WORLD_PX_PER_M * 0.5;
    const dx = wx - h.x;
    if (dx < -halfX || dx > halfX) continue;
    const halfY = h.d * WORLD_PX_PER_M * 0.5;
    const dy = wy - h.y;
    if (dy < -halfY || dy > halfY) continue;
    const crossNorm = h.horiz ? (dy / halfY + 1) * 0.5 : (dx / halfX + 1) * 0.5;
    return {
      heightM: Math.sin(crossNorm * Math.PI) * SPEED_HUMP_PEAK_M,
      humpIndex: i,
    };
  }
  return NO_HUMP_SAMPLE;
}

/** Zero-allocation scalar speed-hump elevation query for per-frame walking & traffic paths. */
export function sampleSpeedHumpElevation(wx: number, wy: number): number {
  for (let i = 0; i < SPEED_HUMP_SPECS.length; i += 1) {
    const h = SPEED_HUMP_SPECS[i]!;
    const halfX = h.w * WORLD_PX_PER_M * 0.5;
    const dx = wx - h.x;
    if (dx < -halfX || dx > halfX) continue;
    const halfY = h.d * WORLD_PX_PER_M * 0.5;
    const dy = wy - h.y;
    if (dy < -halfY || dy > halfY) continue;
    const crossNorm = h.horiz ? (dy / halfY + 1) * 0.5 : (dx / halfX + 1) * 0.5;
    return Math.sin(crossNorm * Math.PI) * SPEED_HUMP_PEAK_M;
  }
  return 0;
}
