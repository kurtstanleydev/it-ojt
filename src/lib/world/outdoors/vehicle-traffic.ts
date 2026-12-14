import type * as THREE from "three";
import {
  buildMotorcycleMesh,
  generateRandomMotorcycleFleet,
  type BuiltMotorcycle,
} from "@/lib/world/outdoors/street-motorcycles";
import type { SkyPalette } from "@/lib/world/sky";
import { to3dX, to3dZ } from "@/lib/world/three-room";
import type { WorldGraphicsQuality } from "@/lib/world/types";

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

/**
 * Closed scenic road loop staying 100% inside paved North Grand Blvd,
 * West/East Connector Avenues, and West/East South Boulevards (zero overlap
 * with Wishing Pond, Campfire Meadow, buildings, or utility poles).
 */
export const TOWN_ROAD_LOOP: readonly RoadWaypoint[] = [
  // Starts at West Connector curb right beside OJT Bayan Jeepney Terminal
  { wx: 605, wy: 1110 },
  { wx: 605, wy: 810 },
  // Eastbound along North Grand Blvd past Studio & Plaza toward Seven Evelyn
  { wx: 1995, wy: 810 },
  { wx: 2295, wy: 810 },
  { wx: 2338, wy: 790 },
  { wx: 2295, wy: 770 },
  { wx: 1995, wy: 770 },
  // South down East Connector past Half-Court Basketball to Starsbak Blvd
  { wx: 1995, wy: 1450 },
  { wx: 2295, wy: 1450 },
  { wx: 2338, wy: 1430 },
  { wx: 2295, wy: 1410 },
  { wx: 1995, wy: 1410 },
  // North up East Connector & Westbound along North Grand Blvd past Studio & Gym
  { wx: 1995, wy: 770 },
  { wx: 305, wy: 770 },
  { wx: 262, wy: 790 },
  { wx: 305, wy: 810 },
  { wx: 605, wy: 810 },
  // South down West Connector to Jabili South Blvd & smooth west turnaround
  { wx: 605, wy: 1450 },
  { wx: 305, wy: 1450 },
  { wx: 262, wy: 1430 },
  { wx: 305, wy: 1410 },
  { wx: 605, wy: 1410 },
];

export interface PrecomputedRoadLoop {
  readonly pointsX: readonly number[];
  readonly pointsZ: readonly number[];
  readonly cumLen: readonly number[];
  readonly segYaw: readonly number[];
  readonly totalLength: number;
}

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

  // Smooth heading blend near corners so vehicles steer gracefully instead of snapping
  const cornerBlend = Math.min(1.35, segLen * 0.4);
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

export interface RoamingJeepRig {
  readonly group: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly wheels: readonly THREE.Group[];
  readonly headlightMat: THREE.MeshStandardMaterial;
  readonly taillightMat: THREE.MeshStandardMaterial;
}

export interface TrafficHandles {
  applySky: (sky: SkyPalette) => void;
  animate: (
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
  ) => void;
}

interface RoamingMotoAgent {
  readonly rig: BuiltMotorcycle;
  distance: number;
  readonly speed: number;
  readonly laneOffset: number;
  readonly highOnly: boolean;
}

/**
 * Orchestrates live roaming island traffic:
 * - The handcrafted "BAYAN" Sarao Jeepney cruising the town loop (with terminal boarding pauses)
 * - 5 randomized PH motorcycles (PCX, Aerox, Click 160, NMAX, Sportsbike) with Move It,
 *   JoyRide, Angkas & civilian riders
 * - 4 randomized parked motorcycles at the terminal rack & staff parking edges
 * Zero per-frame Three.js allocations; automatically yields smoothly for the player.
 */
export function buildTownTraffic(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  jeepRig: RoamingJeepRig,
  anisotropy: number,
): TrafficHandles {
  const loop = buildRoadLoopPath(TOWN_ROAD_LOOP);
  const sample: RoadSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };

  // Build 5 randomized roaming motorcycles + 4 randomized parked motorcycles
  const roamingSpecs = generateRandomMotorcycleFleet(5);
  const roamingMotos: RoamingMotoAgent[] = roamingSpecs.map((spec, idx) => {
    const rig = buildMotorcycleMesh(three, spec, true, anisotropy);
    const highOnly = idx >= 2;
    (highOnly ? balancedGroup : parent).add(rig.group);
    const baseSpeed = spec.model === "sportsbike" ? 6.4 : 5.1 + (idx % 3) * 0.42;
    return {
      rig,
      distance: ((idx + 1) * loop.totalLength) / 6 + 6.5,
      speed: baseSpeed,
      laneOffset: idx % 2 === 0 ? 0.34 : -0.34,
      highOnly,
    };
  });

  // 4 Randomized Parked Motorcycles (strictly inside existing bike rack & staff parking bays!)
  const parkedSpecs = generateRandomMotorcycleFleet(4);
  const parkedSpots: ReadonlyArray<{ wx: number; wy: number; rotY: number }> = [
    { wx: 822, wy: 1226, rotY: 0.15 }, // Terminal bike rack west slot
    { wx: 868, wy: 1226, rotY: -0.12 }, // Terminal bike rack east slot
    { wx: 656, wy: 564, rotY: Math.PI + 0.1 }, // NW Staff parking bay open stall
    { wx: 526, wy: 564, rotY: Math.PI - 0.12 }, // NW Staff parking bay west stall
  ];
  const parkedRigs: BuiltMotorcycle[] = [];
  parkedSpots.forEach((spot, idx) => {
    const spec = parkedSpecs[idx]!;
    const rig = buildMotorcycleMesh(three, spec, false, anisotropy);
    rig.group.position.set(to3dX(spot.wx), 0, to3dZ(spot.wy));
    rig.group.rotation.y = spot.rotY;
    balancedGroup.add(rig.group);
    parkedRigs.push(rig);
  });

  // Initial placement so static snapshot / reducedMotion renders vehicles cleanly on the road
  let jeepDist = 0;
  let jeepStopTimer = 0;
  let jeepPassedStop = false;

  const syncJeepTransform = (nowSec: number, moving: boolean, dt: number) => {
    sampleRoadLoop(loop, jeepDist, sample);
    jeepRig.group.position.set(sample.x, 0, sample.z);
    jeepRig.group.rotation.y = sample.yaw;
    if (moving) {
      jeepRig.bodyPivot.position.y = Math.abs(Math.sin(nowSec * 14)) * 0.018;
      const wheelSpin = dt * 11.5;
      for (const w of jeepRig.wheels) w.rotation.z += wheelSpin;
    } else {
      jeepRig.bodyPivot.position.y = Math.sin(nowSec * 9) * 0.006;
    }
  };

  const syncMotoTransform = (m: RoamingMotoAgent, nowSec: number, moving: boolean, dt: number) => {
    sampleRoadLoop(loop, m.distance, sample);
    const nx = Math.cos(sample.yaw) * m.laneOffset;
    const nz = -Math.sin(sample.yaw) * m.laneOffset;
    m.rig.group.position.set(sample.x + nx, 0, sample.z + nz);
    m.rig.group.rotation.y = sample.yaw;
    const targetLean = moving
      ? Math.max(-0.24, Math.min(0.24, -sample.turnRate * 0.16))
      : 0;
    m.rig.bodyPivot.rotation.z += (targetLean - m.rig.bodyPivot.rotation.z) * Math.min(1, dt * 8);
    if (moving) {
      m.rig.bodyPivot.position.y = Math.abs(Math.sin(nowSec * 16 + m.laneOffset * 5)) * 0.012;
      const spin = dt * m.speed * 3.8;
      m.rig.frontWheel.rotation.x += spin;
      m.rig.rearWheel.rotation.x += spin;
    }
  };

  syncJeepTransform(0, false, 0);
  for (const m of roamingMotos) syncMotoTransform(m, 0, false, 0);

  function applySky(sky: SkyPalette) {
    const headIntensity = sky.isNight ? 2.0 : sky.phase === "uwian" ? 1.15 : 0.28;
    const tailIntensity = sky.isNight ? 1.65 : sky.phase === "uwian" ? 0.9 : 0.35;
    jeepRig.headlightMat.emissiveIntensity = headIntensity;
    jeepRig.taillightMat.emissiveIntensity = tailIntensity;
    for (const m of roamingMotos) {
      m.rig.headlightMat.emissiveIntensity = headIntensity;
      m.rig.taillightMat.emissiveIntensity = tailIntensity;
    }
    for (const p of parkedRigs) {
      p.headlightMat.emissiveIntensity = 0.08;
      p.taillightMat.emissiveIntensity = 0.1;
    }
  }

  function animate(
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
  ) {
    if (reducedMotion) return;
    const safeDt = Math.min(dt, 0.08);

    // 1. Bayan Jeepney roaming loop with 3-second boarding pause at OJT Terminal curb & player yield
    sampleRoadLoop(loop, jeepDist, sample);
    const distToPlayer = Math.hypot(sample.x - playerX3d, sample.z - playerZ3d);
    const yieldForPlayer = distToPlayer < 3.4;

    if (jeepStopTimer > 0) {
      jeepStopTimer = Math.max(0, jeepStopTimer - safeDt);
      syncJeepTransform(nowSec, false, safeDt);
    } else if (yieldForPlayer) {
      syncJeepTransform(nowSec, false, safeDt);
    } else {
      jeepDist = (jeepDist + safeDt * 3.9) % loop.totalLength;
      if (jeepDist < 1.2 && !jeepPassedStop) {
        jeepPassedStop = true;
        jeepStopTimer = 2.8;
      } else if (jeepDist > 6.0) {
        jeepPassedStop = false;
      }
      syncJeepTransform(nowSec, true, safeDt);
    }

    // 2. Roaming Philippine Motorcycles (PCX, Aerox, Click 160, NMAX, Sportsbike)
    for (const m of roamingMotos) {
      if (m.highOnly && quality === "eco") continue;
      sampleRoadLoop(loop, m.distance, sample);
      const nearPlayer = Math.hypot(sample.x - playerX3d, sample.z - playerZ3d) < 2.6;
      if (!nearPlayer) {
        m.distance = (m.distance + safeDt * m.speed) % loop.totalLength;
      }
      syncMotoTransform(m, nowSec, !nearPlayer, safeDt);
    }
  }

  return { applySky, animate };
}
