import type * as THREE from "three";
import type { LabelAnchorData } from "@/lib/world/label-projector";
import { JEEPNEY_ROUTE_STOPS, OUTDOOR_WORLD_BOUNDS, sampleSpeedHumpElevation, type JeepneyRouteStop } from "@/lib/world/layout";
import { buildRideableBikes, type RideableBikeEntry } from "@/lib/world/outdoors/rideable-bikes";
import {
  buildLoopSignalStopMarkers, buildRoadLoopPath, EXPRESS_OUTER_CCW_LOOP, EXPRESS_OUTER_CW_LOOP,
  findLoopDistanceForWorldPoint, INNER_DISTRICT_CW_LOOP, OUTER_RING_CCW_LOOP, OUTER_RING_CW_LOOP,
  sampleRoadLoop, shouldHoldAtSignalStop, TOWN_ROAD_LOOP,
  type PrecomputedRoadLoop, type RoadSample, type RoadWaypoint, type SignalStopMarker,
} from "@/lib/world/outdoors/road-loops";
import {
  AMBIENT_JEEP_CALLS, AMBIENT_LAWFUL_RIDER_LINES, appendActiveTrafficLabels, KAMOTE_RED_LIGHT_TAUNTS,
  triggerStreetConflict, triggerTrafficHornReaction, type TrafficDramaEvent,
} from "@/lib/world/outdoors/traffic-conflicts";
import type { DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import { JEEPNEY_LIVERIES, type VehicleSharedTextureCache } from "@/lib/world/outdoors/jeepney-builder";
import {
  evaluateSmartTrafficGuidance,
  fillTrafficAgentsSnapshot,
  type TrafficAgentSnapshot,
  type TrafficGuidanceOut,
} from "@/lib/world/outdoors/traffic-ai";
import {
  applyExtraJeepneysSky, buildExtraRoamingJeepneys, buildRoamingMotoFleet, createDeferredRoamingSpawner,
  initRoamingTrafficLod, stepExtraRoamingJeepneys, syncExtraJeepneysVisibility, syncRoamingMotoPose,
  syncRoamingMotoVisibility, type ExtraRoamingJeepAgent, type JeepneyLiveState, type RoamingJeepRig,
  type RoamingMotoAgent, type RoamingMotoColliderSnapshot,
} from "@/lib/world/outdoors/traffic-fleet";
import { playEnforcerWhistleSfx, playVehicleHornSfx } from "@/lib/world/sfx";
import type { SkyPalette } from "@/lib/world/sky";
import { from3dX, from3dZ, to3dX, to3dZ } from "@/lib/world/three-room";
import type { HitProxyKit } from "@/lib/world/three-utils";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import type { JeepObstaclePose } from "@/lib/world/vehicles/vehicle-hitboxes";
import type { WorldGraphicsQuality, WorldZoneId } from "@/lib/world/types";

export {
  buildRoadLoopPath, EXPRESS_OUTER_CCW_LOOP, EXPRESS_OUTER_CW_LOOP, findLoopDistanceForWorldPoint,
  INNER_DISTRICT_CW_LOOP, OUTER_RING_CCW_LOOP, OUTER_RING_CW_LOOP, sampleRoadLoop, shouldHoldAtSignalStop,
  TOWN_ROAD_LOOP, type JeepneyLiveState, type PrecomputedRoadLoop, type RideableBikeEntry, type RoadSample,
  type RoadWaypoint, type RoamingJeepRig, type RoamingMotoColliderSnapshot, type SignalStopMarker, type TrafficDramaEvent,
};

export interface TrafficHandles {
  interactables: THREE.Object3D[];
  setQuality: (quality: WorldGraphicsQuality) => void;
  updateInitialLod: (playerX3d: number, playerZ3d: number, quality: WorldGraphicsQuality) => void;
  applySky: (sky: SkyPalette) => void;
  animate: (
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
    ignorePlayerYield?: boolean,
  ) => { arrivedStop: JeepneyRouteStop | null; drama: TrafficDramaEvent | null };
  appendTrafficLabels: (out: LabelAnchorData[], nowMs: number) => void;
  reactToPlayerHorn: (playerX3d: number, playerZ3d: number) => void;
  getRideableBikes: () => readonly RideableBikeEntry[];
  getRoamingMotoObstacles: () => readonly RoamingMotoColliderSnapshot[];
  getExtraJeepObstacles: () => readonly JeepObstaclePose[];
  claimMotorcycle: (bikeId: string) => RideableBikeEntry | null;
  parkMotorcycle: (bikeId: string, wx: number, wy: number, yaw: number) => void;
  getJeepneyState: () => JeepneyLiveState;
  boardJeepney: (dest: WorldZoneId | "cruise", summonToStopId?: WorldZoneId) => JeepneyLiveState;
  setJeepneyDestination: (dest: WorldZoneId | "cruise") => JeepneyLiveState;
  cycleJeepneyLivery: () => JeepneyLiveState;
  alightJeepney: () => { wx: number; wy: number };
}

export function buildTownTraffic(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  jeepRig: RoamingJeepRig,
  mats: DistrictMaterials,
  proxyKit: HitProxyKit,
  anisotropy: number,
  texCache?: VehicleSharedTextureCache,
  deferRoamingTraffic = false,
): TrafficHandles {
  const loopCcw = buildRoadLoopPath(OUTER_RING_CCW_LOOP);
  const loopCw = buildRoadLoopPath(OUTER_RING_CW_LOOP);
  const loopInner = buildRoadLoopPath(INNER_DISTRICT_CW_LOOP);
  const loopExpressCcw = buildRoadLoopPath(EXPRESS_OUTER_CCW_LOOP);
  const loopExpressCw = buildRoadLoopPath(EXPRESS_OUTER_CW_LOOP);
  const loops = [loopCcw, loopCw, loopInner, loopExpressCcw, loopExpressCw] as const;
  const stopMarkersByLoop = buildLoopSignalStopMarkers(loopCcw, loopCw, loopInner);
  const nwEnforcerX3d = to3dX(960);
  const nwEnforcerZ3d = to3dZ(1244);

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

  const roamingMotos: RoamingMotoAgent[] = deferRoamingTraffic ? [] : buildRoamingMotoFleet(three, parent, balancedGroup, loops, anisotropy, texCache);
  const extraJeeps: ExtraRoamingJeepAgent[] = deferRoamingTraffic ? [] : buildExtraRoamingJeepneys(three, parent, balancedGroup, mats, loops, anisotropy, texCache);
  const deferredSpawner = deferRoamingTraffic ? createDeferredRoamingSpawner(three, parent, balancedGroup, mats, loops, anisotropy, texCache) : null;
  let deferredSpawnCooldown = 0;
  const roamingObstacleBuf = roamingMotos.map((m) => ({
    id: m.id, wx: 0, wy: 0, yaw: 0, isKamote: m.isKamote, isTricycle: m.rig.spec.model === "tricycle",
  }));
  const roamingActiveObstacleBuf: RoamingMotoColliderSnapshot[] = [];
  const extraJeepObstacleBuf = extraJeeps.map(() => ({ wx: 0, wy: 0, yaw: 0 }));
  const extraJeepActiveBuf: JeepObstaclePose[] = [];
  const trafficAgentsBuf: TrafficAgentSnapshot[] = [];
  const guidanceScratch: TrafficGuidanceOut = { targetSpeed: 0, braking: false, blockedAhead: false, desiredLaneShift: 0, leadId: null };

  // 2. 7 Rideable Parked Motorcycles (5 Signature Models in Bayan Moto Bay + 2 Curbside)
  const bikes = buildRideableBikes(three, parent, proxyKit, anisotropy, texCache);

  let jeepDist = terminalLoopDist, jeepSpeed = 0, jeepStopTimer = 1.6, jeepPassedTerminal = true;
  let jeepCarryingPlayer = false, jeepDestDist = 0, jeepX3 = 0, jeepZ3 = 0, jeepY3 = 0, jeepYaw = 0, jeepMoving = false;
  let jeepDestId: WorldZoneId | "cruise" | null = null, jeepDestStop: JeepneyRouteStop | null = null;
  let jeepSpeech: string | null = null, jeepSpeechUntilMs = 0;
  let conflictCooldownSec = 6, ambientChatterSec = 5, dramaCounter = 1;
  let lastQuality: WorldGraphicsQuality = "balanced";
  const EMPTY_OBSTACLES: readonly RoamingMotoColliderSnapshot[] = [];
  const EMPTY_JEEP_OBSTACLES: readonly JeepObstaclePose[] = [];

  const setJeepSpeech = (line: string, untilMs: number) => {
    jeepSpeech = line;
    jeepSpeechUntilMs = untilMs;
  };

  const syncJeep = (nowSec: number, dt: number, speed: number, braking: boolean) => {
    sampleRoadLoop(loopCcw, jeepDist, sample);
    jeepX3 = sample.x;
    jeepZ3 = sample.z;
    jeepYaw = sample.yaw;
    jeepMoving = speed > 0.25;
    const jWx = from3dX(sample.x);
    const jWy = from3dZ(sample.z);
    const fH = sampleSpeedHumpElevation(jWx + Math.sin(sample.yaw) * 54, jWy + Math.cos(sample.yaw) * 54);
    const rH = sampleSpeedHumpElevation(jWx - Math.sin(sample.yaw) * 54, jWy - Math.cos(sample.yaw) * 54);
    jeepY3 = (fH + rH) * 0.5;
    jeepRig.group.position.set(sample.x, jeepY3, sample.z);
    jeepRig.group.rotation.y = sample.yaw;
    jeepRig.bodyPivot.rotation.z = -Math.atan2(fH - rH, 2.7);
    jeepRig.taillightMat.emissiveIntensity = braking ? 2.6 : baseTailIntensity;
    if (jeepMoving) {
      jeepRig.bodyPivot.position.y = Math.abs(Math.sin(nowSec * 14)) * 0.018;
      for (const w of jeepRig.wheels) w.rotation.z += dt * speed * 2.9;
    } else {
      jeepRig.bodyPivot.position.y = Math.sin(nowSec * 9) * 0.006;
    }
  };

  syncJeep(0, 0, 0, false);
  stepExtraRoamingJeepneys(extraJeeps, loops, sample, 0, 0, false);
  for (const m of roamingMotos) syncRoamingMotoPose(m, loops, sample, 0, 0, 0, false, baseTailIntensity);

  const jeepStateScratch: { -readonly [K in keyof JeepneyLiveState]: JeepneyLiveState[K] } = {
    x3d: 0, z3d: 0, wx: 0, wy: 0, yaw: 0, moving: false,
    carryingPlayer: false, destinationId: null, destinationLabel: null, distanceRemainingM: 0, liveryLabel: "Bayan Blue", elevationY: 0,
  };

  function buildJeepState(): JeepneyLiveState {
    const rem = jeepCarryingPlayer && jeepDestStop
      ? ((jeepDestDist - jeepDist) % loopCcw.totalLength + loopCcw.totalLength) % loopCcw.totalLength
      : 0;
    jeepStateScratch.x3d = jeepX3; jeepStateScratch.z3d = jeepZ3;
    jeepStateScratch.wx = from3dX(jeepX3); jeepStateScratch.wy = from3dZ(jeepZ3);
    jeepStateScratch.yaw = jeepYaw; jeepStateScratch.moving = jeepMoving;
    jeepStateScratch.carryingPlayer = jeepCarryingPlayer;
    jeepStateScratch.destinationId = jeepDestId;
    jeepStateScratch.destinationLabel = jeepDestId === "cruise" ? "Island Ring Cruise" : (jeepDestStop?.label ?? null);
    jeepStateScratch.distanceRemainingM = Math.round(rem);
    jeepStateScratch.liveryLabel = jeepRig.getLiveryLabel?.() ?? "Bayan Blue";
    jeepStateScratch.elevationY = jeepY3;
    return jeepStateScratch;
  }

  function applySky(sky: SkyPalette) {
    baseHeadIntensity = sky.isNight ? 2.2 : sky.phase === "uwian" ? 1.25 : 0.35;
    baseTailIntensity = sky.isNight ? 1.65 : sky.phase === "uwian" ? 0.95 : 0.4;
    jeepRig.headlightMat.emissiveIntensity = baseHeadIntensity;
    jeepRig.taillightMat.emissiveIntensity = baseTailIntensity;
    applyExtraJeepneysSky(extraJeeps, baseHeadIntensity, baseTailIntensity);
    for (const m of roamingMotos) {
      m.rig.headlightMat.emissiveIntensity = baseHeadIntensity;
      m.rig.taillightMat.emissiveIntensity = baseTailIntensity;
    }
    bikes.applySky(baseHeadIntensity, baseTailIntensity);
  }

  function animate(
    nowSec: number,
    dt: number,
    quality: WorldGraphicsQuality,
    reducedMotion: boolean,
    playerX3d: number,
    playerZ3d: number,
    ignorePlayerYield = false,
  ): { arrivedStop: JeepneyRouteStop | null; drama: TrafficDramaEvent | null } {
    const low = isLowQuality(quality);
    const potato = isPotatoQuality(quality);
    if (quality !== lastQuality) {
      lastQuality = quality;
      syncRoamingMotoVisibility(roamingMotos, quality);
      syncExtraJeepneysVisibility(extraJeeps, quality);
    }
    if (reducedMotion && !jeepCarryingPlayer) return { arrivedStop: null, drama: null };
    const safeDt = Math.min(dt, 0.08);
    const nowMs = Date.now();
    let arrivedStop: JeepneyRouteStop | null = null;
    let drama: TrafficDramaEvent | null = null;

    conflictCooldownSec = Math.max(0, conflictCooldownSec - safeDt);
    ambientChatterSec -= safeDt;
    if (ambientChatterSec <= 0) {
      ambientChatterSec = 10 + (dramaCounter % 5) * 2;
      if (dramaCounter % 2 === 0 && nowMs > jeepSpeechUntilMs) {
        setJeepSpeech(AMBIENT_JEEP_CALLS[dramaCounter % AMBIENT_JEEP_CALLS.length]!, nowMs + 3400);
      } else {
        const pick = roamingMotos.find((m, idx) => !m.isKamote && idx % 3 === dramaCounter % 3);
        if (pick && nowMs > pick.speechUntilMs) {
          pick.speechText = AMBIENT_LAWFUL_RIDER_LINES[dramaCounter % AMBIENT_LAWFUL_RIDER_LINES.length]!;
          pick.speechUntilMs = nowMs + 3200;
        }
      }
      dramaCounter += 1;
    }

    // Build unified live snapshot of ALL active road vehicles (0 overlap across loops & classes)
    sampleRoadLoop(loopCcw, jeepDist, sample);
    fillTrafficAgentsSnapshot(
      trafficAgentsBuf,
      { x3d: sample.x, z3d: sample.z, yaw: sample.yaw, speed: jeepSpeed },
      extraJeeps, roamingMotos, potato, low,
    );

    // 1. BAYAN Jeepney (yields to motos, tricycles & cross-traffic too!)
    sampleRoadLoop(loopCcw, jeepDist, sample);
    const yieldForPlayer =
      !jeepCarryingPlayer && !ignorePlayerYield && Math.hypot(sample.x - playerX3d, sample.z - playerZ3d) < 4.8;
    const holdRed = shouldHoldAtSignalStop(jeepDist, loopCcw.totalLength, stopMarkersByLoop[0]!, nowSec);

    const targetCruise = jeepCarryingPlayer ? 8.8 : 5.4;
    evaluateSmartTrafficGuidance(
      trafficAgentsBuf[0]!, 0, trafficAgentsBuf, targetCruise, sample.turnRate, false, false, guidanceScratch,
    );
    let mustStop = yieldForPlayer || holdRed || guidanceScratch.blockedAhead;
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

    const desiredJeepSpeed = mustStop ? 0 : guidanceScratch.targetSpeed;
    jeepSpeed += (desiredJeepSpeed - jeepSpeed) * Math.min(1, safeDt * (mustStop || guidanceScratch.braking ? 9.0 : 3.5));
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

    // 2. Parked Bike Distance Cull + Extra Multi-Skin Jeepneys, Lawful/Kamote Riders & TODA Tricycles!
    const bikeCullR = quality === "high" ? 105 : quality === "balanced" ? 90 : quality === "eco" ? 75 : 48;
    bikes.updateDistanceLod(playerX3d, playerZ3d, bikeCullR * bikeCullR);
    if (potato) return { arrivedStop, drama };
    const trafficCullR = quality === "high" ? 110 : low ? 72 : 92;
    const trafficCullSq = trafficCullR * trafficCullR;
    if (deferredSpawner && nowSec > 1.8 && safeDt < 0.038 && deferredSpawner.hasPendingForQuality(quality)) {
      deferredSpawnCooldown -= safeDt;
      if (deferredSpawnCooldown <= 0) {
        deferredSpawnCooldown = 0.16;
        const spawned = deferredSpawner.spawnNext(
          quality, roamingMotos, extraJeeps, sample, nowSec,
          baseHeadIntensity, baseTailIntensity, playerX3d, playerZ3d, trafficCullSq,
        );
        if (spawned?.kind === "moto") {
          roamingObstacleBuf.push({
            id: spawned.agent.id, wx: 0, wy: 0, yaw: 0,
            isKamote: spawned.agent.isKamote, isTricycle: spawned.agent.rig.spec.model === "tricycle",
          });
        } else if (spawned?.kind === "jeep") {
          extraJeepObstacleBuf.push({ wx: 0, wy: 0, yaw: 0 });
        }
      }
    }
    stepExtraRoamingJeepneys(
      extraJeeps, loops, sample, nowSec, safeDt, low, playerX3d, playerZ3d,
      ignorePlayerYield, baseTailIntensity, stopMarkersByLoop, trafficCullSq, trafficAgentsBuf,
    );
    for (let i = 0; i < roamingMotos.length; i += 1) {
      const m = roamingMotos[i]!;
      if (m.highOnly && low) continue;
      if (m.pendingReplyText && nowMs >= m.pendingReplyAtMs) {
        m.speechText = m.pendingReplyText;
        m.speechUntilMs = nowMs + 3600;
        m.pendingReplyText = null;
      }
      if (m.conflictHoldSec > 0) m.conflictHoldSec = Math.max(0, m.conflictHoldSec - safeDt);

      const lp = loops[m.loopIdx]!;
      sampleRoadLoop(lp, m.distance, sample);
      const yieldPlayer = !ignorePlayerYield && Math.hypot(sample.x - playerX3d, sample.z - playerZ3d) < 2.6;
      const atRed = shouldHoldAtSignalStop(m.distance, lp.totalLength, stopMarkersByLoop[m.loopIdx]!, nowSec);

      let redHold = atRed;
      if (m.isKamote && atRed) {
        redHold = false;
        if (nowMs > m.speechUntilMs) {
          m.speechText = KAMOTE_RED_LIGHT_TAUNTS[dramaCounter % KAMOTE_RED_LIGHT_TAUNTS.length]!;
          m.speechUntilMs = nowMs + 2800;
        }
        const nearEnforcer = Math.hypot(sample.x - nwEnforcerX3d, sample.z - nwEnforcerZ3d) < 9.5;
        if (nearEnforcer && conflictCooldownSec <= 0 && !drama) {
          conflictCooldownSec = 17;
          drama = triggerStreetConflict(
            "enforcer-bust", dramaCounter++, nowMs, sample.x, sample.z, m, null,
            setJeepSpeech, playEnforcerWhistleSfx, Math.hypot(playerX3d - sample.x, playerZ3d - sample.z) < 26,
          );
        }
      }

      const egoIdx = trafficAgentsBuf.findIndex((a) => a.id === m.id);
      const isTrike = m.rig.spec.model === "tricycle";
      if (egoIdx >= 0) {
        evaluateSmartTrafficGuidance(
          trafficAgentsBuf[egoIdx]!, egoIdx, trafficAgentsBuf, m.cruiseSpeed, sample.turnRate, !isTrike, m.isKamote, guidanceScratch,
        );
      } else {
        guidanceScratch.targetSpeed = m.cruiseSpeed;
        guidanceScratch.braking = false;
        guidanceScratch.blockedAhead = false;
        guidanceScratch.desiredLaneShift = 0;
        guidanceScratch.leadId = null;
      }
      if (guidanceScratch.blockedAhead && m.isKamote && conflictCooldownSec <= 0 && !drama) {
        if (guidanceScratch.leadId === "bayan-jeep" && !jeepCarryingPlayer) {
          conflictCooldownSec = 18;
          jeepStopTimer = Math.max(jeepStopTimer, 3.6);
          drama = triggerStreetConflict("jeep-clash", dramaCounter++, nowMs, sample.x, sample.z, m, null, setJeepSpeech, () => playVehicleHornSfx("jeep"), Math.hypot(playerX3d - sample.x, playerZ3d - sample.z) < 24);
        } else if (guidanceScratch.leadId?.startsWith("traffic-moto-")) {
          const leadMoto = roamingMotos.find((o) => o.id === guidanceScratch.leadId && !o.isKamote);
          if (leadMoto) {
            conflictCooldownSec = 16;
            drama = triggerStreetConflict("rider-clash", dramaCounter++, nowMs, sample.x, sample.z, m, leadMoto, setJeepSpeech, () => playVehicleHornSfx("moto"), Math.hypot(playerX3d - sample.x, playerZ3d - sample.z) < 22);
          }
        }
      }
      m.dynamicLaneOffset += (guidanceScratch.desiredLaneShift - m.dynamicLaneOffset) * Math.min(1, safeDt * 4.5);
      const stopNow = yieldPlayer || redHold || guidanceScratch.blockedAhead || m.conflictHoldSec > 0;
      const targetSpd = stopNow ? 0 : guidanceScratch.targetSpeed;
      m.currentSpeed += (targetSpd - m.currentSpeed) * Math.min(1, safeDt * (stopNow || guidanceScratch.braking ? 10.0 : 4.2));
      if (m.currentSpeed > 0.05) m.distance = (m.distance + safeDt * m.currentSpeed) % lp.totalLength;
      syncRoamingMotoPose(m, loops, sample, nowSec, safeDt, m.currentSpeed, stopNow || guidanceScratch.braking, baseTailIntensity, trafficCullSq, playerX3d, playerZ3d);
      if (egoIdx >= 0) {
        const snap = trafficAgentsBuf[egoIdx]!;
        snap.x3d = m.lastX3d; snap.z3d = m.lastZ3d; snap.yaw = m.lastYaw; snap.speed = m.currentSpeed;
      }
    }

    return { arrivedStop, drama };
  }

  return {
    interactables: bikes.interactables,
    setQuality(quality) {
      if (quality === lastQuality) return;
      lastQuality = quality;
      syncRoamingMotoVisibility(roamingMotos, quality);
      syncExtraJeepneysVisibility(extraJeeps, quality);
    },
    updateInitialLod(playerX3d, playerZ3d, quality) {
      lastQuality = quality;
      const bikeCullR = quality === "high" ? 105 : quality === "balanced" ? 90 : quality === "eco" ? 75 : 48;
      bikes.updateDistanceLod(playerX3d, playerZ3d, bikeCullR * bikeCullR);
      initRoamingTrafficLod(roamingMotos, extraJeeps, loops, sample, baseTailIntensity, playerX3d, playerZ3d, quality);
    },
    applySky,
    animate,
    appendTrafficLabels(out, nowMs) {
      appendActiveTrafficLabels(out, nowMs, { speech: jeepSpeech, untilMs: jeepSpeechUntilMs, x3d: jeepX3, z3d: jeepZ3 }, roamingMotos);
    },
    reactToPlayerHorn(playerX3d, playerZ3d) {
      triggerTrafficHornReaction(playerX3d, playerZ3d, roamingMotos, { x3d: jeepX3, z3d: jeepZ3 }, dramaCounter++, setJeepSpeech);
    },
    getRideableBikes: bikes.getRideableBikes,
    getRoamingMotoObstacles() {
      if (isPotatoQuality(lastQuality)) return EMPTY_OBSTACLES;
      const low = isLowQuality(lastQuality);
      roamingActiveObstacleBuf.length = 0;
      for (let i = 0; i < roamingMotos.length; i += 1) {
        const m = roamingMotos[i]!;
        if (m.highOnly && low) continue;
        const slot = roamingObstacleBuf[i]!;
        slot.wx = from3dX(m.lastX3d);
        slot.wy = from3dZ(m.lastZ3d);
        slot.yaw = m.lastYaw;
        roamingActiveObstacleBuf.push(slot);
      }
      return roamingActiveObstacleBuf;
    },
    getExtraJeepObstacles() {
      if (isPotatoQuality(lastQuality)) return EMPTY_JEEP_OBSTACLES;
      const low = isLowQuality(lastQuality);
      extraJeepActiveBuf.length = 0;
      for (let i = 0; i < extraJeeps.length; i += 1) {
        const j = extraJeeps[i]!;
        if (j.balancedOnly && low) continue;
        const slot = extraJeepObstacleBuf[i]!;
        slot.wx = from3dX(j.lastX3d); slot.wy = from3dZ(j.lastZ3d); slot.yaw = j.lastYaw;
        extraJeepActiveBuf.push(slot);
      }
      return extraJeepActiveBuf;
    },
    claimMotorcycle: (bikeId) => bikes.claimMotorcycle(bikeId, baseHeadIntensity, baseTailIntensity),
    parkMotorcycle: bikes.parkMotorcycle,
    getJeepneyState: buildJeepState,
    boardJeepney(dest, summonToStopId) {
      if (summonToStopId) {
        const summon = jeepStopDistances.get(summonToStopId);
        if (summon) {
          jeepDist = summon.dist;
          syncJeep(0, 0, 0, false);
        }
      }
      jeepCarryingPlayer = true; jeepStopTimer = 0; jeepDestId = dest;
      if (dest === "cruise") {
        jeepDestStop = null; jeepDestDist = 0;
      } else {
        const entry = jeepStopDistances.get(dest);
        jeepDestStop = entry?.stop ?? null; jeepDestDist = entry?.dist ?? 0;
        const rem = ((jeepDestDist - jeepDist) % loopCcw.totalLength + loopCcw.totalLength) % loopCcw.totalLength;
        if (rem < 2.2) jeepDist = (jeepDestDist - 2.6 + loopCcw.totalLength) % loopCcw.totalLength;
      }
      setJeepSpeech("Sakay na boss! Kapit lang!", Date.now() + 3000);
      return buildJeepState();
    },
    setJeepneyDestination(dest) {
      jeepDestId = dest;
      if (dest === "cruise") { jeepDestStop = null; jeepDestDist = 0; }
      else {
        const entry = jeepStopDistances.get(dest);
        jeepDestStop = entry?.stop ?? null; jeepDestDist = entry?.dist ?? 0;
      }
      return buildJeepState();
    },
    cycleJeepneyLivery() {
      const curId = jeepRig.getLiveryId?.() ?? "bayan-blue";
      const idx = JEEPNEY_LIVERIES.findIndex((l) => l.id === curId);
      const next = JEEPNEY_LIVERIES[(idx + 1) % JEEPNEY_LIVERIES.length]!;
      jeepRig.applyLivery?.(next.id);
      setJeepSpeech(`Bagong pintura: ${next.label}!`, Date.now() + 2800);
      return buildJeepState();
    },
    alightJeepney() {
      jeepCarryingPlayer = false;
      jeepDestId = null;
      jeepDestStop = null;
      jeepStopTimer = 2.4;
      setJeepSpeech("Salamat boss! Ingat sa pagbaba!", Date.now() + 3000);
      const curbX3 = jeepX3 - Math.cos(jeepYaw) * 2.15;
      const curbZ3 = jeepZ3 + Math.sin(jeepYaw) * 2.15;
      return {
        wx: Math.max(OUTDOOR_WORLD_BOUNDS.minX + 12, Math.min(OUTDOOR_WORLD_BOUNDS.maxX - 12, from3dX(curbX3))),
        wy: Math.max(OUTDOOR_WORLD_BOUNDS.minY + 12, Math.min(OUTDOOR_WORLD_BOUNDS.maxY - 12, from3dZ(curbZ3))),
      };
    },
  };
}
