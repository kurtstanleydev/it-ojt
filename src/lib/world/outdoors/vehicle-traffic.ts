import type * as THREE from "three";
import {
  JEEPNEY_ROUTE_STOPS,
  MOTO_BAY_STALLS,
  type JeepneyRouteStop,
} from "@/lib/world/layout";
import {
  buildLoopSignalStopMarkers,
  buildRoadLoopPath,
  findLoopDistanceForWorldPoint,
  INNER_DISTRICT_CW_LOOP,
  OUTER_RING_CCW_LOOP,
  OUTER_RING_CW_LOOP,
  sampleRoadLoop,
  shouldHoldAtSignalStop,
  TOWN_ROAD_LOOP,
  type PrecomputedRoadLoop,
  type RoadSample,
  type RoadWaypoint,
  type SignalStopMarker,
} from "@/lib/world/outdoors/road-loops";
import {
  buildMotorcycleMesh,
  createShowcaseMotorcycleSpec,
  generateRandomMotorcycleFleet,
  MOTORCYCLE_MODEL_SPECS,
  type BuiltMotorcycle,
  type MotorcycleModelId,
} from "@/lib/world/outdoors/street-motorcycles";
import type { SkyPalette } from "@/lib/world/sky";
import { from3dX, from3dZ, to3dX, to3dZ } from "@/lib/world/three-room";
import type { HitProxyKit } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality, WorldZoneId } from "@/lib/world/types";

export {
  buildRoadLoopPath,
  findLoopDistanceForWorldPoint,
  INNER_DISTRICT_CW_LOOP,
  OUTER_RING_CCW_LOOP,
  OUTER_RING_CW_LOOP,
  sampleRoadLoop,
  shouldHoldAtSignalStop,
  TOWN_ROAD_LOOP,
  type PrecomputedRoadLoop,
  type RoadSample,
  type RoadWaypoint,
  type SignalStopMarker,
};

export interface RoamingJeepRig {
  readonly group: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly wheels: readonly THREE.Group[];
  readonly headlightMat: THREE.MeshStandardMaterial;
  readonly taillightMat: THREE.MeshStandardMaterial;
}

export interface RideableBikeEntry {
  readonly id: string;
  readonly model: MotorcycleModelId;
  readonly displayName: string;
  readonly rig: BuiltMotorcycle;
  readonly proxy: THREE.Object3D;
  wx: number;
  wy: number;
  yaw: number;
  claimed: boolean;
}

export interface JeepneyLiveState {
  readonly x3d: number;
  readonly z3d: number;
  readonly wx: number;
  readonly wy: number;
  readonly yaw: number;
  readonly moving: boolean;
  readonly carryingPlayer: boolean;
  readonly destinationId: WorldZoneId | "cruise" | null;
  readonly destinationLabel: string | null;
  readonly distanceRemainingM: number;
}

export interface TrafficHandles {
  interactables: THREE.Object3D[];
  applySky: (sky: SkyPalette) => void;
  animate: (
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
    ignorePlayerYield?: boolean,
  ) => JeepneyRouteStop | null;
  getRideableBikes: () => readonly RideableBikeEntry[];
  claimMotorcycle: (bikeId: string) => RideableBikeEntry | null;
  parkMotorcycle: (bikeId: string, wx: number, wy: number, yaw: number) => void;
  getJeepneyState: () => JeepneyLiveState;
  boardJeepney: (dest: WorldZoneId | "cruise", summonToStopId?: WorldZoneId) => JeepneyLiveState;
  setJeepneyDestination: (dest: WorldZoneId | "cruise") => JeepneyLiveState;
  alightJeepney: () => { wx: number; wy: number };
}

interface RoamingMotoAgent {
  readonly rig: BuiltMotorcycle;
  readonly loopIdx: 0 | 1 | 2;
  distance: number;
  currentSpeed: number;
  readonly cruiseSpeed: number;
  readonly laneOffset: number;
  readonly highOnly: boolean;
}

/**
 * Road-law-compliant Philippine town traffic + 7 rideable sculpted motorcycles
 * + live boardable "BAYAN" Sarao Jeepney transit system!
 */
export function buildTownTraffic(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  jeepRig: RoamingJeepRig,
  proxyKit: HitProxyKit,
  anisotropy: number,
): TrafficHandles {
  const loopCcw = buildRoadLoopPath(OUTER_RING_CCW_LOOP);
  const loopCw = buildRoadLoopPath(OUTER_RING_CW_LOOP);
  const loopInner = buildRoadLoopPath(INNER_DISTRICT_CW_LOOP);
  const loops = [loopCcw, loopCw, loopInner] as const;
  const stopMarkersByLoop = buildLoopSignalStopMarkers(loopCcw, loopCw, loopInner);

  const jeepStopDistances = new Map<WorldZoneId, { stop: JeepneyRouteStop; dist: number }>();
  for (const st of JEEPNEY_ROUTE_STOPS) {
    jeepStopDistances.set(st.id, {
      stop: st,
      dist: findLoopDistanceForWorldPoint(loopCcw, st.roadX, st.roadY),
    });
  }
  const terminalLoopDist = jeepStopDistances.get("jeepney-stop")?.dist ?? 0;

  const sample: RoadSample = { x: 0, z: 0, yaw: 0, turnRate: 0, segmentIndex: 0 };
  let baseTailIntensity = 0.45;
  let baseHeadIntensity = 0.45;

  // 1. 7 Roaming Sculpted PH Motorcycles split legally across all 3 Right-Hand Loops
  const roamingSpecs = generateRandomMotorcycleFleet(7);
  const roamingLoopAssign: readonly (0 | 1 | 2)[] = [0, 0, 1, 1, 1, 2, 2];
  const roamingMotos: RoamingMotoAgent[] = roamingSpecs.map((spec, idx) => {
    const rig = buildMotorcycleMesh(three, spec, true, anisotropy);
    const highOnly = idx >= 4;
    (highOnly ? balancedGroup : parent).add(rig.group);
    const loopIdx = roamingLoopAssign[idx]!;
    const lp = loops[loopIdx]!;
    const speed = spec.model === "sportsbike" ? 7.4 : 5.6 + (idx % 3) * 0.45;
    return {
      rig,
      loopIdx,
      distance: ((idx * 0.37 + 0.18) % 1) * lp.totalLength,
      currentSpeed: speed,
      cruiseSpeed: speed,
      laneOffset: loopIdx === 0 ? 0.32 : -0.28,
      highOnly,
    };
  });

  // 2. 7 Rideable Parked Motorcycles (5 Signature Models in Bayan Moto Bay + 2 Curbside)
  const interactables: THREE.Object3D[] = [];
  const rideableBikes: RideableBikeEntry[] = MOTO_BAY_STALLS.map((stall, idx) => {
    const spec = createShowcaseMotorcycleSpec(stall.model, idx >= 5 ? 1 : 0);
    const rig = buildMotorcycleMesh(three, spec, false, anisotropy);
    const x3 = to3dX(stall.wx);
    const z3 = to3dZ(stall.wy);
    rig.group.position.set(x3, 0, z3);
    rig.group.rotation.y = stall.rotY;
    rig.headlightMat.emissiveIntensity = 0.14;
    rig.taillightMat.emissiveIntensity = 0.16;
    parent.add(rig.group);

    const proxy = proxyKit.create("interactKind", "bike", "interactId", stall.id, 1.35, 1.35, 2.15, x3, 0.68, z3);
    parent.add(proxy);
    interactables.push(proxy);

    return {
      id: stall.id,
      model: stall.model,
      displayName: MOTORCYCLE_MODEL_SPECS[stall.model].displayName,
      rig,
      proxy,
      wx: stall.wx,
      wy: stall.wy,
      yaw: stall.rotY,
      claimed: false,
    };
  });

  // 3. Live Bayan Jeepney state
  let jeepDist = terminalLoopDist;
  let jeepSpeed = 0;
  let jeepStopTimer = 1.6;
  let jeepPassedTerminal = true;
  let jeepCarryingPlayer = false;
  let jeepDestId: WorldZoneId | "cruise" | null = null;
  let jeepDestStop: JeepneyRouteStop | null = null;
  let jeepDestDist = 0;
  let jeepX3 = 0;
  let jeepZ3 = 0;
  let jeepYaw = 0;
  let jeepMoving = false;

  const syncJeep = (nowSec: number, dt: number, speed: number, braking: boolean) => {
    sampleRoadLoop(loopCcw, jeepDist, sample);
    jeepX3 = sample.x;
    jeepZ3 = sample.z;
    jeepYaw = sample.yaw;
    jeepMoving = speed > 0.25;
    jeepRig.group.position.set(sample.x, 0, sample.z);
    jeepRig.group.rotation.y = sample.yaw;
    jeepRig.taillightMat.emissiveIntensity = braking ? 2.6 : baseTailIntensity;
    if (jeepMoving) {
      jeepRig.bodyPivot.position.y = Math.abs(Math.sin(nowSec * 14)) * 0.018;
      const wheelSpin = dt * speed * 2.9;
      for (const w of jeepRig.wheels) w.rotation.z += wheelSpin;
    } else {
      jeepRig.bodyPivot.position.y = Math.sin(nowSec * 9) * 0.006;
    }
  };

  const syncMoto = (m: RoamingMotoAgent, nowSec: number, dt: number, speed: number, braking: boolean) => {
    const lp = loops[m.loopIdx]!;
    sampleRoadLoop(lp, m.distance, sample);
    const nx = Math.cos(sample.yaw) * m.laneOffset;
    const nz = -Math.sin(sample.yaw) * m.laneOffset;
    m.rig.group.position.set(sample.x + nx, 0, sample.z + nz);
    m.rig.group.rotation.y = sample.yaw;
    m.rig.taillightMat.emissiveIntensity = braking ? 2.5 : baseTailIntensity;
    const moving = speed > 0.25;
    const targetLean = moving ? Math.max(-0.26, Math.min(0.26, -sample.turnRate * 0.18)) : 0;
    m.rig.bodyPivot.rotation.z += (targetLean - m.rig.bodyPivot.rotation.z) * Math.min(1, dt * 8);
    if (moving) {
      m.rig.bodyPivot.position.y = Math.abs(Math.sin(nowSec * 16 + m.laneOffset * 5)) * 0.012;
      const spin = dt * speed * 3.8;
      m.rig.frontWheel.rotation.x += spin;
      m.rig.rearWheel.rotation.x += spin;
    }
  };

  syncJeep(0, 0, 0, false);
  for (const m of roamingMotos) syncMoto(m, 0, 0, 0, false);

  function buildJeepState(): JeepneyLiveState {
    const rem =
      jeepCarryingPlayer && jeepDestStop
        ? ((jeepDestDist - jeepDist) % loopCcw.totalLength + loopCcw.totalLength) % loopCcw.totalLength
        : 0;
    return {
      x3d: jeepX3,
      z3d: jeepZ3,
      wx: from3dX(jeepX3),
      wy: from3dZ(jeepZ3),
      yaw: jeepYaw,
      moving: jeepMoving,
      carryingPlayer: jeepCarryingPlayer,
      destinationId: jeepDestId,
      destinationLabel: jeepDestId === "cruise" ? "Island Ring Cruise" : (jeepDestStop?.label ?? null),
      distanceRemainingM: Math.round(rem),
    };
  }

  function applySky(sky: SkyPalette) {
    baseHeadIntensity = sky.isNight ? 2.2 : sky.phase === "uwian" ? 1.25 : 0.35;
    baseTailIntensity = sky.isNight ? 1.65 : sky.phase === "uwian" ? 0.95 : 0.4;
    jeepRig.headlightMat.emissiveIntensity = baseHeadIntensity;
    jeepRig.taillightMat.emissiveIntensity = baseTailIntensity;
    for (const m of roamingMotos) {
      m.rig.headlightMat.emissiveIntensity = baseHeadIntensity;
      m.rig.taillightMat.emissiveIntensity = baseTailIntensity;
    }
    for (const b of rideableBikes) {
      b.rig.headlightMat.emissiveIntensity = b.claimed ? baseHeadIntensity : 0.14;
      b.rig.taillightMat.emissiveIntensity = b.claimed ? baseTailIntensity : 0.16;
    }
  }

  function animate(
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
    ignorePlayerYield = false,
  ): JeepneyRouteStop | null {
    if (reducedMotion && !jeepCarryingPlayer) return null;
    const safeDt = Math.min(dt, 0.08);
    let arrivedStop: JeepneyRouteStop | null = null;

    sampleRoadLoop(loopCcw, jeepDist, sample);
    const yieldForPlayer =
      !jeepCarryingPlayer && !ignorePlayerYield && Math.hypot(sample.x - playerX3d, sample.z - playerZ3d) < 3.5;
    const holdRed = shouldHoldAtSignalStop(jeepDist, loopCcw.totalLength, stopMarkersByLoop[0]!, nowSec);

    const targetCruise = jeepCarryingPlayer ? 7.6 : 4.4;
    let mustStop = yieldForPlayer || holdRed;
    if (!jeepCarryingPlayer && jeepStopTimer > 0) {
      jeepStopTimer = Math.max(0, jeepStopTimer - safeDt);
      mustStop = true;
    }
    if (jeepCarryingPlayer && jeepDestStop) {
      const rem = ((jeepDestDist - jeepDist) % loopCcw.totalLength + loopCcw.totalLength) % loopCcw.totalLength;
      if (rem < 1.35) {
        arrivedStop = jeepDestStop;
        jeepDist = jeepDestDist;
        jeepCarryingPlayer = false;
        jeepDestId = null;
        jeepDestStop = null;
        jeepStopTimer = 2.6;
        jeepSpeed = 0;
        mustStop = true;
      }
    }

    const desiredJeepSpeed = mustStop ? 0 : targetCruise;
    jeepSpeed += (desiredJeepSpeed - jeepSpeed) * Math.min(1, safeDt * (mustStop ? 7.5 : 3.5));
    if (jeepSpeed > 0.05) {
      jeepDist = (jeepDist + safeDt * jeepSpeed) % loopCcw.totalLength;
      if (!jeepCarryingPlayer) {
        const distFromTerm =
          ((jeepDist - terminalLoopDist) % loopCcw.totalLength + loopCcw.totalLength) % loopCcw.totalLength;
        if (distFromTerm < 1.3 && !jeepPassedTerminal) {
          jeepPassedTerminal = true;
          jeepStopTimer = 2.8;
        } else if (distFromTerm > 6.5) {
          jeepPassedTerminal = false;
        }
      }
    }
    syncJeep(nowSec, safeDt, jeepSpeed, mustStop || jeepSpeed < desiredJeepSpeed - 0.5);

    for (let i = 0; i < roamingMotos.length; i += 1) {
      const m = roamingMotos[i]!;
      if (m.highOnly && quality === "eco") continue;
      const lp = loops[m.loopIdx]!;
      sampleRoadLoop(lp, m.distance, sample);

      const yieldPlayer = !ignorePlayerYield && Math.hypot(sample.x - playerX3d, sample.z - playerZ3d) < 2.6;
      const redHold = shouldHoldAtSignalStop(m.distance, lp.totalLength, stopMarkersByLoop[m.loopIdx]!, nowSec);

      let blockedAhead = false;
      if (m.loopIdx === 0) {
        const gapJeep = ((jeepDist - m.distance) % lp.totalLength + lp.totalLength) % lp.totalLength;
        if (gapJeep > 0.1 && gapJeep < 5.6) blockedAhead = true;
      }
      if (!blockedAhead) {
        for (let j = 0; j < roamingMotos.length; j += 1) {
          if (i === j) continue;
          const other = roamingMotos[j]!;
          if (other.loopIdx !== m.loopIdx || (other.highOnly && quality === "eco")) continue;
          const gap = ((other.distance - m.distance) % lp.totalLength + lp.totalLength) % lp.totalLength;
          if (gap > 0.1 && gap < 3.6) {
            blockedAhead = true;
            break;
          }
        }
      }

      const stopNow = yieldPlayer || redHold || blockedAhead;
      const targetSpd = stopNow ? 0 : m.cruiseSpeed;
      m.currentSpeed += (targetSpd - m.currentSpeed) * Math.min(1, safeDt * (stopNow ? 8.5 : 4.2));
      if (m.currentSpeed > 0.05) {
        m.distance = (m.distance + safeDt * m.currentSpeed) % lp.totalLength;
      }
      syncMoto(m, nowSec, safeDt, m.currentSpeed, stopNow);
    }
    return arrivedStop;
  }

  return {
    interactables,
    applySky,
    animate,
    getRideableBikes: () => rideableBikes,
    claimMotorcycle(bikeId: string) {
      const bike = rideableBikes.find((b) => b.id === bikeId);
      if (!bike || bike.claimed) return null;
      bike.claimed = true;
      bike.proxy.visible = false;
      bike.rig.headlightMat.emissiveIntensity = baseHeadIntensity;
      bike.rig.taillightMat.emissiveIntensity = baseTailIntensity;
      return bike;
    },
    parkMotorcycle(bikeId: string, wx: number, wy: number, yaw: number) {
      const bike = rideableBikes.find((b) => b.id === bikeId);
      if (!bike) return;
      bike.claimed = false;
      bike.wx = wx;
      bike.wy = wy;
      bike.yaw = yaw;
      const x3 = to3dX(wx);
      const z3 = to3dZ(wy);
      bike.rig.group.position.set(x3, 0, z3);
      bike.rig.group.rotation.y = yaw;
      bike.rig.bodyPivot.rotation.set(0, 0, 0);
      bike.rig.bodyPivot.position.y = 0;
      bike.rig.headlightMat.emissiveIntensity = 0.14;
      bike.rig.taillightMat.emissiveIntensity = 0.16;
      bike.proxy.position.set(x3, 0.68, z3);
      bike.proxy.visible = true;
    },
    getJeepneyState: buildJeepState,
    boardJeepney(dest: WorldZoneId | "cruise", summonToStopId?: WorldZoneId) {
      if (summonToStopId) {
        const summon = jeepStopDistances.get(summonToStopId);
        if (summon) {
          jeepDist = summon.dist;
          syncJeep(0, 0, 0, false);
        }
      }
      jeepCarryingPlayer = true;
      jeepStopTimer = 0;
      jeepDestId = dest;
      if (dest === "cruise") {
        jeepDestStop = null;
        jeepDestDist = 0;
      } else {
        const entry = jeepStopDistances.get(dest);
        jeepDestStop = entry?.stop ?? null;
        jeepDestDist = entry?.dist ?? 0;
        const rem = ((jeepDestDist - jeepDist) % loopCcw.totalLength + loopCcw.totalLength) % loopCcw.totalLength;
        if (rem < 2.2) {
          jeepDist = (jeepDestDist - 2.6 + loopCcw.totalLength) % loopCcw.totalLength;
        }
      }
      return buildJeepState();
    },
    setJeepneyDestination(dest: WorldZoneId | "cruise") {
      jeepDestId = dest;
      if (dest === "cruise") {
        jeepDestStop = null;
        jeepDestDist = 0;
      } else {
        const entry = jeepStopDistances.get(dest);
        jeepDestStop = entry?.stop ?? null;
        jeepDestDist = entry?.dist ?? 0;
      }
      return buildJeepState();
    },
    alightJeepney() {
      jeepCarryingPlayer = false;
      jeepDestId = null;
      jeepDestStop = null;
      jeepStopTimer = 2.4;
      const curbX3 = jeepX3 - Math.cos(jeepYaw) * 2.15;
      const curbZ3 = jeepZ3 + Math.sin(jeepYaw) * 2.15;
      return {
        wx: Math.max(90, Math.min(3110, from3dX(curbX3))),
        wy: Math.max(100, Math.min(2110, from3dZ(curbZ3))),
      };
    },
  };
}
