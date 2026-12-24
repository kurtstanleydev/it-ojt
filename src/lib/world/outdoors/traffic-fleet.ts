import type * as THREE from "three";
import { isLowQuality, isPotatoQuality } from "@/lib/world/graphics-profile";
import { sampleSpeedHumpElevation } from "@/lib/world/layout";
import type { DistrictMaterials } from "@/lib/world/outdoors/district-shared";
import {
  buildPhilippineJeepneyRig,
  type JeepneyLiveryId,
  type VehicleSharedTextureCache,
} from "@/lib/world/outdoors/jeepney-builder";
import {
  sampleRoadLoop,
  shouldHoldAtSignalStop,
  type PrecomputedRoadLoop,
  type RoadSample,
  type SignalStopMarker,
} from "@/lib/world/outdoors/road-loops";
import {
  buildMotorcycleMesh,
  createKamoteMotorcycleSpec,
  createShowcaseMotorcycleSpec,
  generateRandomMotorcycleFleet,
  type BuiltMotorcycle,
} from "@/lib/world/outdoors/street-motorcycles";
import {
  evaluateSmartTrafficGuidance,
  getTrafficDimensions,
  type TrafficAgentSnapshot,
  type TrafficGuidanceOut,
} from "@/lib/world/outdoors/traffic-ai";
import { from3dX, from3dZ } from "@/lib/world/three-room";
import type { WorldGraphicsQuality, WorldZoneId } from "@/lib/world/types";

export interface RoamingMotoColliderSnapshot {
  readonly id: string;
  readonly wx: number;
  readonly wy: number;
  readonly yaw: number;
  readonly isKamote: boolean;
  readonly isTricycle?: boolean;
}

export interface RoamingJeepRig {
  readonly group: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly wheels: readonly THREE.Group[];
  readonly headlightMat: THREE.MeshStandardMaterial;
  readonly taillightMat: THREE.MeshStandardMaterial;
  readonly getLiveryId?: () => JeepneyLiveryId;
  readonly getLiveryLabel?: () => string;
  readonly applyLivery?: (id: JeepneyLiveryId) => void;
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
  readonly liveryLabel: string;
  readonly elevationY?: number;
}

export interface ExtraRoamingJeepAgent {
  readonly rig: RoamingJeepRig;
  readonly loopIdx: 1 | 3 | 4;
  distance: number;
  currentSpeed: number;
  readonly cruiseSpeed: number;
  readonly balancedOnly: boolean;
  lastX3d: number;
  lastZ3d: number;
  lastYaw: number;
}

export interface RoamingMotoAgent {
  readonly id: string;
  readonly riderName: string;
  readonly isKamote: boolean;
  readonly rig: BuiltMotorcycle;
  readonly loopIdx: 0 | 1 | 2 | 3 | 4;
  distance: number;
  currentSpeed: number;
  readonly cruiseSpeed: number;
  readonly baseLaneOffset: number;
  dynamicLaneOffset: number;
  readonly highOnly: boolean;
  lastX3d: number;
  lastZ3d: number;
  lastYaw: number;
  conflictHoldSec: number;
  speechText: string | null;
  speechUntilMs: number;
  pendingReplyText: string | null;
  pendingReplyAtMs: number;
}

const EXTRA_JEEP_CONFIGS: ReadonlyArray<{
  livery: JeepneyLiveryId; loopIdx: 1 | 3 | 4; frac: number; speed: number; balancedOnly: boolean;
}> = [
  { livery: "patok-chrome", loopIdx: 1, frac: 0.54, speed: 6.4, balancedOnly: false },
  { livery: "sarao-classic", loopIdx: 3, frac: 0.18, speed: 8.6, balancedOnly: true },
  { livery: "fiesta-gold", loopIdx: 4, frac: 0.64, speed: 8.2, balancedOnly: true },
];
const ROAMING_LOOP_ASSIGN: readonly (0 | 1 | 2 | 3 | 4)[] = [0, 0, 1, 1, 1, 2, 2, 3, 4, 3, 2, 1];

function createAllRoamingMotoSpecs() {
  const lawfulSpecs = generateRandomMotorcycleFleet(7);
  return [
    lawfulSpecs[0]!, createKamoteMotorcycleSpec(0), lawfulSpecs[1]!, lawfulSpecs[2]!,
    createKamoteMotorcycleSpec(1), lawfulSpecs[3]!, lawfulSpecs[4]!, lawfulSpecs[5]!,
    lawfulSpecs[6]!, createKamoteMotorcycleSpec(2),
    { ...createShowcaseMotorcycleSpec("tricycle", 0), plateCode: "TODA 12" },
    { ...createShowcaseMotorcycleSpec("tricycle", 2), plateCode: "TODA 24" },
  ];
}

function isRoamingMotoHighOnly(spec: ReturnType<typeof createAllRoamingMotoSpecs>[number], idx: number): boolean {
  return spec.model === "tricycle" || (spec.rider !== "kamote" && (idx === 5 || idx === 6));
}

function buildOneRoamingMotoAgent(
  three: typeof THREE,
  spec: ReturnType<typeof createAllRoamingMotoSpecs>[number],
  idx: number,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  loops: readonly PrecomputedRoadLoop[],
  anisotropy: number,
  texCache?: VehicleSharedTextureCache,
): RoamingMotoAgent {
  const isKamote = spec.rider === "kamote";
  const isTrike = spec.model === "tricycle";
  const rig = buildMotorcycleMesh(three, spec, true, anisotropy, texCache);
  const highOnly = isRoamingMotoHighOnly(spec, idx);
  (highOnly ? balancedGroup : parent).add(rig.group);
  const loopIdx = ROAMING_LOOP_ASSIGN[idx]!;
  const lp = loops[loopIdx]!;
  const isExpress = loopIdx >= 3;
  const speed = isTrike ? 4.6 : isExpress ? (isKamote ? 13.5 : spec.model === "sportsbike" ? 12.2 : 9.8) : (isKamote ? 8.4 : spec.model === "sportsbike" ? 7.3 : 5.6 + (idx % 3) * 0.42);
  const riderName = isTrike ? (idx === 10 ? "TODA #12" : "TODA #24") : isKamote ? (idx === 1 ? "Kamote Boy" : idx === 4 ? "Kamote Jun" : "Kamote Express") : spec.rider === "move-it" ? "Move It Rider" : spec.rider === "joyride" ? "JoyRide Rider" : spec.rider === "angkas" ? "Angkas Rider" : "Biker";
  return {
    id: `traffic-moto-${idx}`, riderName, isKamote, rig, loopIdx,
    distance: ((idx * 0.31 + 0.14) % 1) * lp.totalLength,
    currentSpeed: speed, cruiseSpeed: speed,
    baseLaneOffset: loopIdx === 0 || loopIdx === 3 ? 0.3 : -0.28,
    dynamicLaneOffset: 0,
    highOnly, lastX3d: 0, lastZ3d: 0, lastYaw: 0, conflictHoldSec: 0,
    speechText: null, speechUntilMs: 0, pendingReplyText: null, pendingReplyAtMs: 0,
  };
}

/** Spawns 12 sculpted PH roaming motorcycles & TODA tricycles across downtown & the Outer Expressway! */
export function buildRoamingMotoFleet(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  loops: readonly PrecomputedRoadLoop[],
  anisotropy: number,
  texCache?: VehicleSharedTextureCache,
): RoamingMotoAgent[] {
  return createAllRoamingMotoSpecs().map((spec, idx) =>
    buildOneRoamingMotoAgent(three, spec, idx, parent, balancedGroup, loops, anisotropy, texCache),
  );
}

/** Updates a roaming motorcycle mesh position, erratic Kamote lane weaving, banking lean & tire spin. */
export function syncRoamingMotoPose(
  m: RoamingMotoAgent,
  loops: readonly PrecomputedRoadLoop[],
  sample: RoadSample,
  nowSec: number,
  dt: number,
  speed: number,
  braking: boolean,
  baseTailIntensity: number,
  cullDistSq = Number.POSITIVE_INFINITY,
  playerX3d = 0,
  playerZ3d = 0,
): void {
  const lp = loops[m.loopIdx]!;
  sampleRoadLoop(lp, m.distance, sample);
  const weave = m.isKamote && speed > 1.2 && Math.abs(m.dynamicLaneOffset) < 0.15
    ? Math.sin(nowSec * 3.1 + m.distance * 0.22) * 0.52
    : 0;
  const laneOff = m.baseLaneOffset + m.dynamicLaneOffset + weave;
  m.lastX3d = sample.x + Math.cos(sample.yaw) * laneOff;
  m.lastZ3d = sample.z - Math.sin(sample.yaw) * laneOff;
  m.lastYaw = sample.yaw;
  const dx = m.lastX3d - playerX3d;
  const dz = m.lastZ3d - playerZ3d;
  const inRange = dx * dx + dz * dz <= cullDistSq;
  m.rig.group.visible = inRange;
  if (!inRange) return;
  const humpY = sampleSpeedHumpElevation(from3dX(m.lastX3d), from3dZ(m.lastZ3d));
  m.rig.group.position.set(m.lastX3d, humpY, m.lastZ3d);
  m.rig.group.rotation.y = sample.yaw;
  m.rig.taillightMat.emissiveIntensity = braking ? 2.5 : baseTailIntensity;
  const moving = speed > 0.25;
  const isTrike = m.rig.spec.model === "tricycle";
  const weaveLean = m.isKamote && moving ? Math.cos(nowSec * 3.1 + m.distance * 0.22) * 0.18 : 0;
  const targetLean = moving
    ? isTrike
      ? Math.max(-0.04, Math.min(0.04, -sample.turnRate * 0.03))
      : Math.max(-0.34, Math.min(0.34, -sample.turnRate * 0.18 + weaveLean))
    : 0;
  m.rig.bodyPivot.rotation.z += (targetLean - m.rig.bodyPivot.rotation.z) * Math.min(1, dt * 8);
  if (moving) {
    m.rig.bodyPivot.position.y = Math.abs(Math.sin(nowSec * 16 + m.baseLaneOffset * 5)) * 0.012;
    const spin = dt * speed * 3.8;
    m.rig.frontWheel.rotation.x += spin;
    m.rig.rearWheel.rotation.x += spin;
  }
}

/** Shows/hides roaming AI traffic bikes cleanly across Potato, Eco, Balanced, and High tiers. */
export function syncRoamingMotoVisibility(
  motos: readonly RoamingMotoAgent[],
  quality: WorldGraphicsQuality,
): void {
  const potato = isPotatoQuality(quality);
  const low = isLowQuality(quality);
  for (let i = 0; i < motos.length; i += 1) {
    const m = motos[i]!;
    m.rig.group.visible = !potato && !(m.highOnly && low);
  }
}

/** Spawns 3 extra iconic PH multi-skin Jeepneys cruising CW Boulevard & Outer Expressways! */
export function buildExtraRoamingJeepneys(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  mats: DistrictMaterials,
  loops: readonly PrecomputedRoadLoop[],
  anisotropy: number,
  texCache?: VehicleSharedTextureCache,
): ExtraRoamingJeepAgent[] {
  return EXTRA_JEEP_CONFIGS.map((cfg) => {
    const rig = buildPhilippineJeepneyRig(three, mats, cfg.livery, anisotropy, false, texCache);
    (cfg.balancedOnly ? balancedGroup : parent).add(rig.group);
    const lp = loops[cfg.loopIdx]!;
    return {
      rig, loopIdx: cfg.loopIdx, distance: cfg.frac * lp.totalLength,
      currentSpeed: cfg.speed, cruiseSpeed: cfg.speed, balancedOnly: cfg.balancedOnly,
      lastX3d: 0, lastZ3d: 0, lastYaw: 0,
    };
  });
}

export interface DeferredRoamingSpawner {
  spawnNext: (
    quality: WorldGraphicsQuality, motosOut: RoamingMotoAgent[], jeepsOut: ExtraRoamingJeepAgent[],
    sample: RoadSample, nowSec: number, headIntensity: number, tailIntensity: number,
    playerX3d: number, playerZ3d: number, cullSq: number,
  ) => { kind: "moto"; agent: RoamingMotoAgent } | { kind: "jeep"; agent: ExtraRoamingJeepAgent } | null;
  hasPendingForQuality: (quality: WorldGraphicsQuality) => boolean;
}

/** Progressive idle-frame spawner for ambient AI traffic (skips 15 AI builds at boot; 0 builds on Potato). */
export function createDeferredRoamingSpawner(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  mats: DistrictMaterials,
  loops: readonly PrecomputedRoadLoop[],
  anisotropy: number,
  texCache?: VehicleSharedTextureCache,
): DeferredRoamingSpawner {
  const motoSpecs = createAllRoamingMotoSpecs();
  const motoSpawned = new Array<boolean>(motoSpecs.length).fill(false);
  const jeepSpawned = new Array<boolean>(EXTRA_JEEP_CONFIGS.length).fill(false);

  function hasPendingForQuality(quality: WorldGraphicsQuality): boolean {
    if (isPotatoQuality(quality)) return false;
    const low = isLowQuality(quality);
    for (let i = 0; i < motoSpecs.length; i += 1) {
      if (!motoSpawned[i] && !(low && isRoamingMotoHighOnly(motoSpecs[i]!, i))) return true;
    }
    for (let i = 0; i < EXTRA_JEEP_CONFIGS.length; i += 1) {
      if (!jeepSpawned[i] && !(low && EXTRA_JEEP_CONFIGS[i]!.balancedOnly)) return true;
    }
    return false;
  }

  function spawnNext(
    quality: WorldGraphicsQuality, motosOut: RoamingMotoAgent[], jeepsOut: ExtraRoamingJeepAgent[],
    sample: RoadSample, nowSec: number, headIntensity: number, tailIntensity: number,
    playerX3d: number, playerZ3d: number, cullSq: number,
  ): { kind: "moto"; agent: RoamingMotoAgent } | { kind: "jeep"; agent: ExtraRoamingJeepAgent } | null {
    if (isPotatoQuality(quality)) return null;
    const low = isLowQuality(quality);
    for (let i = 0; i < EXTRA_JEEP_CONFIGS.length; i += 1) {
      const cfg = EXTRA_JEEP_CONFIGS[i]!;
      if (jeepSpawned[i] || (low && cfg.balancedOnly)) continue;
      jeepSpawned[i] = true;
      const rig = buildPhilippineJeepneyRig(three, mats, cfg.livery, anisotropy, false, texCache);
      rig.headlightMat.emissiveIntensity = headIntensity;
      rig.taillightMat.emissiveIntensity = tailIntensity;
      (cfg.balancedOnly ? balancedGroup : parent).add(rig.group);
      const lp = loops[cfg.loopIdx]!;
      const agent: ExtraRoamingJeepAgent = {
        rig, loopIdx: cfg.loopIdx, distance: cfg.frac * lp.totalLength,
        currentSpeed: cfg.speed, cruiseSpeed: cfg.speed, balancedOnly: cfg.balancedOnly,
        lastX3d: 0, lastZ3d: 0, lastYaw: 0,
      };
      stepExtraRoamingJeepneys([agent], loops, sample, nowSec, 0, low, playerX3d, playerZ3d, true, tailIntensity, undefined, cullSq);
      jeepsOut.push(agent);
      return { kind: "jeep", agent };
    }
    for (let idx = 0; idx < motoSpecs.length; idx += 1) {
      const spec = motoSpecs[idx]!;
      if (motoSpawned[idx] || (low && isRoamingMotoHighOnly(spec, idx))) continue;
      motoSpawned[idx] = true;
      const agent = buildOneRoamingMotoAgent(three, spec, idx, parent, balancedGroup, loops, anisotropy, texCache);
      agent.rig.headlightMat.emissiveIntensity = headIntensity;
      agent.rig.taillightMat.emissiveIntensity = tailIntensity;
      syncRoamingMotoPose(agent, loops, sample, nowSec, 0, agent.cruiseSpeed, false, tailIntensity, cullSq, playerX3d, playerZ3d);
      motosOut.push(agent);
      return { kind: "moto", agent };
    }
    return null;
  }

  return { spawnNext, hasPendingForQuality };
}

export function initRoamingTrafficLod(
  motos: readonly RoamingMotoAgent[],
  jeeps: readonly ExtraRoamingJeepAgent[],
  loops: readonly PrecomputedRoadLoop[],
  sample: RoadSample,
  baseTailIntensity: number,
  playerX3d: number,
  playerZ3d: number,
  quality: WorldGraphicsQuality,
): void {
  syncRoamingMotoVisibility(motos, quality);
  syncExtraJeepneysVisibility(jeeps, quality);
  if (isPotatoQuality(quality)) return;
  const low = isLowQuality(quality);
  const tR = quality === "high" ? 96 : low ? 62 : 78;
  const tSq = tR * tR;
  for (const m of motos) {
    if (!m.highOnly || !low) syncRoamingMotoPose(m, loops, sample, 0, 0, 0, false, baseTailIntensity, tSq, playerX3d, playerZ3d);
  }
  stepExtraRoamingJeepneys(jeeps, loops, sample, 0, 0, low, playerX3d, playerZ3d, true, baseTailIntensity, undefined, tSq);
}

export function syncExtraJeepneysVisibility(
  jeeps: readonly ExtraRoamingJeepAgent[],
  quality: WorldGraphicsQuality,
): void {
  const potato = isPotatoQuality(quality);
  const low = isLowQuality(quality);
  for (let i = 0; i < jeeps.length; i += 1) {
    const j = jeeps[i]!;
    j.rig.group.visible = !potato && !(j.balancedOnly && low);
  }
}

export function applyExtraJeepneysSky(
  jeeps: readonly ExtraRoamingJeepAgent[],
  headIntensity: number,
  tailIntensity: number,
): void {
  for (let i = 0; i < jeeps.length; i += 1) {
    const j = jeeps[i]!;
    j.rig.headlightMat.emissiveIntensity = headIntensity;
    j.rig.taillightMat.emissiveIntensity = tailIntensity;
  }
}

const extraJeepGuidanceScratch: TrafficGuidanceOut = {
  targetSpeed: 0,
  braking: false,
  blockedAhead: false,
  desiredLaneShift: 0,
  leadId: null,
};

export function stepExtraRoamingJeepneys(
  jeeps: readonly ExtraRoamingJeepAgent[],
  loops: readonly PrecomputedRoadLoop[],
  sample: RoadSample,
  nowSec: number,
  dt: number,
  low: boolean,
  playerX3d = 9999,
  playerZ3d = 9999,
  ignorePlayerYield = true,
  baseTailIntensity = 0.45,
  stopMarkersByLoop?: readonly (readonly SignalStopMarker[])[],
  cullDistSq = Number.POSITIVE_INFINITY,
  allAgents?: readonly TrafficAgentSnapshot[],
): void {
  const jeepDim = getTrafficDimensions("jeep");
  for (let i = 0; i < jeeps.length; i += 1) {
    const j = jeeps[i]!;
    if (j.balancedOnly && low) continue;
    const lp = loops[j.loopIdx]!;
    sampleRoadLoop(lp, j.distance, sample);
    const yieldPlayer =
      !ignorePlayerYield && Math.hypot(sample.x - playerX3d, sample.z - playerZ3d) < 4.8;
    const stops = stopMarkersByLoop?.[j.loopIdx];
    const holdRed = stops ? shouldHoldAtSignalStop(j.distance, lp.totalLength, stops, nowSec) : false;

    let targetSpeed = j.cruiseSpeed;
    let smartBraking = false;
    if (allAgents && allAgents.length > 1) {
      const egoId = `extra-jeep-${i}`;
      const egoIdx = allAgents.findIndex((a) => a.id === egoId);
      const egoSnap: TrafficAgentSnapshot =
        egoIdx >= 0
          ? allAgents[egoIdx]!
          : {
              id: egoId,
              kind: "jeep",
              x3d: sample.x,
              z3d: sample.z,
              yaw: sample.yaw,
              speed: j.currentSpeed,
              halfLen: jeepDim.halfLen,
              halfWidth: jeepDim.halfWidth,
              loopIdx: j.loopIdx,
            };
      evaluateSmartTrafficGuidance(
        egoSnap, egoIdx, allAgents, j.cruiseSpeed, sample.turnRate, false, false, extraJeepGuidanceScratch,
      );
      targetSpeed = extraJeepGuidanceScratch.targetSpeed;
      smartBraking = extraJeepGuidanceScratch.braking;
    }

    const mustStop = yieldPlayer || holdRed || targetSpeed < 0.05;
    const desired = mustStop ? 0 : targetSpeed;
    j.currentSpeed += (desired - j.currentSpeed) * Math.min(1, dt * (mustStop || smartBraking ? 9.5 : 3.5));
    if (j.currentSpeed > 0.05) {
      j.distance = (j.distance + dt * j.currentSpeed) % lp.totalLength;
      sampleRoadLoop(lp, j.distance, sample);
    }
    j.lastX3d = sample.x;
    j.lastZ3d = sample.z;
    j.lastYaw = sample.yaw;
    const dx = sample.x - playerX3d;
    const dz = sample.z - playerZ3d;
    const inRange = dx * dx + dz * dz <= cullDistSq;
    j.rig.group.visible = inRange;
    if (!inRange) continue;
    const jWx = from3dX(sample.x);
    const jWy = from3dZ(sample.z);
    const fH = sampleSpeedHumpElevation(jWx + Math.sin(sample.yaw) * 54, jWy + Math.cos(sample.yaw) * 54);
    const rH = sampleSpeedHumpElevation(jWx - Math.sin(sample.yaw) * 54, jWy - Math.cos(sample.yaw) * 54);
    j.rig.group.position.set(sample.x, (fH + rH) * 0.5, sample.z);
    j.rig.group.rotation.y = sample.yaw;
    j.rig.bodyPivot.rotation.z = -Math.atan2(fH - rH, 2.7);
    j.rig.taillightMat.emissiveIntensity = mustStop || smartBraking ? 2.5 : baseTailIntensity;
    j.rig.bodyPivot.position.y =
      j.currentSpeed > 0.25 ? Math.abs(Math.sin(nowSec * 13 + i * 2.1)) * 0.016 : Math.sin(nowSec * 9) * 0.005;
    const spin = dt * j.currentSpeed * 2.8;
    for (let w = 0; w < j.rig.wheels.length; w += 1) j.rig.wheels[w]!.rotation.z += spin;
  }
}
