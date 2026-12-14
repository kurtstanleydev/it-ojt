import { EXPRESS_LANES, ROAD_LANES } from "@/lib/world/layout";
import { getIntersectionSignalPhase } from "@/lib/world/outdoors/street-traffic-signs";
import { to3dX, to3dZ } from "@/lib/world/three-room";

export interface RoadWaypoint {
  readonly wx: number;
  readonly wy: number;
}

export interface RoadSample {
  x: number;
  z: number;
  yaw: number;
  turnRate: number;
  segmentIndex: number;
}

export interface SignalStopMarker {
  readonly dist: number;
  readonly axis: "ew" | "ns";
}

export interface PrecomputedRoadLoop {
  readonly pointsX: readonly number[];
  readonly pointsZ: readonly number[];
  readonly cumLen: readonly number[];
  readonly segYaw: readonly number[];
  readonly totalLength: number;
}

/**
 * Primary Outer 2-Lane Ring Highway — Counter-Clockwise, 100% Legal Philippine Right-Hand Traffic!
 * Zero U-turns, zero crossovers across all 4 avenues.
 */
export const OUTER_RING_CCW_LOOP: readonly RoadWaypoint[] = [
  { wx: ROAD_LANES.eastNorthboundX, wy: ROAD_LANES.northWestboundY },
  { wx: ROAD_LANES.westSouthboundX, wy: ROAD_LANES.northWestboundY },
  { wx: ROAD_LANES.westSouthboundX, wy: ROAD_LANES.southEastboundY },
  { wx: ROAD_LANES.eastNorthboundX, wy: ROAD_LANES.southEastboundY },
];

/** Opposing Outer Ring Highway — Clockwise, strictly on the opposite right-hand lane. */
export const OUTER_RING_CW_LOOP: readonly RoadWaypoint[] = [
  { wx: ROAD_LANES.westNorthboundX, wy: ROAD_LANES.northEastboundY },
  { wx: ROAD_LANES.eastSouthboundX, wy: ROAD_LANES.northEastboundY },
  { wx: ROAD_LANES.eastSouthboundX, wy: ROAD_LANES.southWestboundY },
  { wx: ROAD_LANES.westNorthboundX, wy: ROAD_LANES.southWestboundY },
];

/** Inner District Loop — Clockwise through West & East Inner Connectors (100% right-hand lane). */
export const INNER_DISTRICT_CW_LOOP: readonly RoadWaypoint[] = [
  { wx: ROAD_LANES.westInnerNorthX, wy: ROAD_LANES.northEastboundY },
  { wx: ROAD_LANES.eastInnerSouthX, wy: ROAD_LANES.northEastboundY },
  { wx: ROAD_LANES.eastInnerSouthX, wy: ROAD_LANES.southWestboundY },
  { wx: ROAD_LANES.westInnerNorthX, wy: ROAD_LANES.southWestboundY },
];

/** Outer Coastal Expressway Loop (CCW right-hand lane — 130m N/S top-speed straights!). */
export const EXPRESS_OUTER_CCW_LOOP: readonly RoadWaypoint[] = [
  { wx: EXPRESS_LANES.eastNorthboundX, wy: EXPRESS_LANES.northWestboundY },
  { wx: EXPRESS_LANES.westSouthboundX, wy: EXPRESS_LANES.northWestboundY },
  { wx: EXPRESS_LANES.westSouthboundX, wy: EXPRESS_LANES.southEastboundY },
  { wx: EXPRESS_LANES.eastNorthboundX, wy: EXPRESS_LANES.southEastboundY },
];

/** Outer Coastal Expressway Opposing Loop (CW right-hand lane). */
export const EXPRESS_OUTER_CW_LOOP: readonly RoadWaypoint[] = [
  { wx: EXPRESS_LANES.westNorthboundX, wy: EXPRESS_LANES.northEastboundY },
  { wx: EXPRESS_LANES.eastSouthboundX, wy: EXPRESS_LANES.northEastboundY },
  { wx: EXPRESS_LANES.eastSouthboundX, wy: EXPRESS_LANES.southWestboundY },
  { wx: EXPRESS_LANES.westNorthboundX, wy: EXPRESS_LANES.southWestboundY },
];

/** Canonical exported town loop (alias of primary Bayan Jeepney Ring Highway). */
export const TOWN_ROAD_LOOP = OUTER_RING_CCW_LOOP;

export function buildRoadLoopPath(
  waypoints: readonly RoadWaypoint[] = TOWN_ROAD_LOOP,
): PrecomputedRoadLoop {
  const n = waypoints.length;
  const pointsX: number[] = new Array(n);
  const pointsZ: number[] = new Array(n);
  for (let i = 0; i < n; i += 1) {
    pointsX[i] = to3dX(waypoints[i]!.wx);
    pointsZ[i] = to3dZ(waypoints[i]!.wy);
  }
  const cumLen: number[] = new Array(n + 1);
  const segYaw: number[] = new Array(n);
  cumLen[0] = 0;
  let total = 0;
  for (let i = 0; i < n; i += 1) {
    const next = (i + 1) % n;
    const dx = pointsX[next]! - pointsX[i]!;
    const dz = pointsZ[next]! - pointsZ[i]!;
    total += Math.hypot(dx, dz);
    cumLen[i + 1] = total;
    segYaw[i] = Math.atan2(dx, dz);
  }
  return { pointsX, pointsZ, cumLen, segYaw, totalLength: total };
}

/** Projects a world `(wx, wy)` road coordinate onto the closest loop arc-length distance. */
export function findLoopDistanceForWorldPoint(
  loop: PrecomputedRoadLoop,
  wx: number,
  wy: number,
): number {
  const px = to3dX(wx);
  const pz = to3dZ(wy);
  let bestDistSq = Number.POSITIVE_INFINITY;
  let bestS = 0;
  const n = loop.pointsX.length;
  for (let i = 0; i < n; i += 1) {
    const next = (i + 1) % n;
    const ax = loop.pointsX[i]!;
    const az = loop.pointsZ[i]!;
    const bx = loop.pointsX[next]!;
    const bz = loop.pointsZ[next]!;
    const vx = bx - ax;
    const vz = bz - az;
    const lenSq = vx * vx + vz * vz;
    if (lenSq < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
    const cx = ax + vx * t;
    const cz = az + vz * t;
    const dSq = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestS = loop.cumLen[i]! + t * Math.sqrt(lenSq);
    }
  }
  return bestS;
}

/** Pure road-law red/amber stop-line checker (unit-testable!). */
export function shouldHoldAtSignalStop(
  vehicleDist: number,
  loopLength: number,
  stops: readonly SignalStopMarker[],
  nowSec: number,
): boolean {
  for (const st of stops) {
    const gap = ((st.dist - vehicleDist) % loopLength + loopLength) % loopLength;
    if (gap <= 2.4 && gap >= 0.02) {
      if (getIntersectionSignalPhase(nowSec, st.axis) !== "green") {
        return true;
      }
    }
  }
  return false;
}

function wrapAngleDiff(a: number, b: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Zero-allocation road loop sampler writing smoothly rounded corner transforms into `out`. */
export function sampleRoadLoop(
  loop: PrecomputedRoadLoop,
  rawDist: number,
  out: RoadSample,
): void {
  const len = loop.totalLength;
  const d = ((rawDist % len) + len) % len;
  const n = loop.pointsX.length;
  let seg = 0;
  for (let i = 0; i < n; i += 1) {
    if (d < loop.cumLen[i + 1]!) {
      seg = i;
      break;
    }
  }
  const s0 = loop.cumLen[seg]!;
  const s1 = loop.cumLen[seg + 1]!;
  const segLen = Math.max(0.001, s1 - s0);
  const local = d - s0;
  const t = local / segLen;
  const next = (seg + 1) % n;

  out.x = loop.pointsX[seg]! + (loop.pointsX[next]! - loop.pointsX[seg]!) * t;
  out.z = loop.pointsZ[seg]! + (loop.pointsZ[next]! - loop.pointsZ[seg]!) * t;
  out.segmentIndex = seg;

  const cornerBlend = Math.min(1.65, segLen * 0.35);
  const baseYaw = loop.segYaw[seg]!;
  let yaw = baseYaw;
  let turnRate = 0;
  if (local < cornerBlend) {
    const prev = (seg - 1 + n) % n;
    const diff = wrapAngleDiff(loop.segYaw[prev]!, baseYaw);
    const blend = 0.5 + 0.5 * (local / cornerBlend);
    yaw = loop.segYaw[prev]! + diff * blend;
    turnRate = diff;
  } else if (segLen - local < cornerBlend) {
    const diff = wrapAngleDiff(baseYaw, loop.segYaw[next]!);
    const blend = 0.5 * (1 - (segLen - local) / cornerBlend);
    yaw = baseYaw + diff * blend;
    turnRate = diff;
  }
  out.yaw = yaw;
  out.turnRate = turnRate;
}

export function buildLoopSignalStopMarkers(
  loopCcw: PrecomputedRoadLoop,
  loopCw: PrecomputedRoadLoop,
  loopInner: PrecomputedRoadLoop,
): readonly (readonly SignalStopMarker[])[] {
  return [
    [
      { dist: findLoopDistanceForWorldPoint(loopCcw, 2386, ROAD_LANES.northWestboundY), axis: "ew" },
      { dist: findLoopDistanceForWorldPoint(loopCcw, 1006, ROAD_LANES.northWestboundY), axis: "ew" },
      { dist: findLoopDistanceForWorldPoint(loopCcw, 814, ROAD_LANES.southEastboundY), axis: "ew" },
      { dist: findLoopDistanceForWorldPoint(loopCcw, 2194, ROAD_LANES.southEastboundY), axis: "ew" },
    ],
    [
      { dist: findLoopDistanceForWorldPoint(loopCw, 814, ROAD_LANES.northEastboundY), axis: "ew" },
      { dist: findLoopDistanceForWorldPoint(loopCw, 2194, ROAD_LANES.northEastboundY), axis: "ew" },
      { dist: findLoopDistanceForWorldPoint(loopCw, 2386, ROAD_LANES.southWestboundY), axis: "ew" },
      { dist: findLoopDistanceForWorldPoint(loopCw, 1006, ROAD_LANES.southWestboundY), axis: "ew" },
    ],
    [
      { dist: findLoopDistanceForWorldPoint(loopInner, 2194, ROAD_LANES.northEastboundY), axis: "ew" },
      { dist: findLoopDistanceForWorldPoint(loopInner, ROAD_LANES.eastInnerSouthX, 1658), axis: "ns" },
      { dist: findLoopDistanceForWorldPoint(loopInner, 1006, ROAD_LANES.southWestboundY), axis: "ew" },
      { dist: findLoopDistanceForWorldPoint(loopInner, ROAD_LANES.westInnerNorthX, 982), axis: "ns" },
    ],
    [],
    [],
  ];
}
