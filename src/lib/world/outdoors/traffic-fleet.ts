import type * as THREE from "three";
import {
  sampleRoadLoop,
  type PrecomputedRoadLoop,
  type RoadSample,
} from "@/lib/world/outdoors/road-loops";
import {
  buildMotorcycleMesh,
  createKamoteMotorcycleSpec,
  generateRandomMotorcycleFleet,
  type BuiltMotorcycle,
} from "@/lib/world/outdoors/street-motorcycles";

export interface RoamingMotoAgent {
  readonly id: string;
  readonly riderName: string;
  readonly isKamote: boolean;
  readonly rig: BuiltMotorcycle;
  readonly loopIdx: 0 | 1 | 2;
  distance: number;
  currentSpeed: number;
  readonly cruiseSpeed: number;
  readonly baseLaneOffset: number;
  readonly highOnly: boolean;
  lastX3d: number;
  lastZ3d: number;
  conflictHoldSec: number;
  speechText: string | null;
  speechUntilMs: number;
  pendingReplyText: string | null;
  pendingReplyAtMs: number;
}

/** Spawns 7 sculpted PH roaming motorcycles: 5 lawful TNVS/civilian + 2 erratic Kamote riders. */
export function buildRoamingMotoFleet(
  three: typeof THREE,
  parent: THREE.Object3D,
  balancedGroup: THREE.Group,
  loops: readonly [PrecomputedRoadLoop, PrecomputedRoadLoop, PrecomputedRoadLoop],
  anisotropy: number,
): RoamingMotoAgent[] {
  const lawfulSpecs = generateRandomMotorcycleFleet(5);
  const allSpecs = [
    lawfulSpecs[0]!,
    createKamoteMotorcycleSpec(0),
    lawfulSpecs[1]!,
    lawfulSpecs[2]!,
    createKamoteMotorcycleSpec(1),
    lawfulSpecs[3]!,
    lawfulSpecs[4]!,
  ];
  const roamingLoopAssign: readonly (0 | 1 | 2)[] = [0, 0, 1, 1, 1, 2, 2];

  return allSpecs.map((spec, idx) => {
    const isKamote = spec.rider === "kamote";
    const rig = buildMotorcycleMesh(three, spec, true, anisotropy);
    const highOnly = !isKamote && idx >= 5;
    (highOnly ? balancedGroup : parent).add(rig.group);
    const loopIdx = roamingLoopAssign[idx]!;
    const lp = loops[loopIdx]!;
    const speed = isKamote ? 8.4 : spec.model === "sportsbike" ? 7.3 : 5.6 + (idx % 3) * 0.42;
    const riderName = isKamote
      ? idx === 1
        ? "Kamote Boy"
        : "Kamote Jun"
      : spec.rider === "move-it"
        ? "Move It Rider"
        : spec.rider === "joyride"
          ? "JoyRide Rider"
          : spec.rider === "angkas"
            ? "Angkas Rider"
            : "Biker";
    return {
      id: `traffic-moto-${idx}`,
      riderName,
      isKamote,
      rig,
      loopIdx,
      distance: ((idx * 0.34 + 0.14) % 1) * lp.totalLength,
      currentSpeed: speed,
      cruiseSpeed: speed,
      baseLaneOffset: loopIdx === 0 ? 0.3 : -0.28,
      highOnly,
      lastX3d: 0,
      lastZ3d: 0,
      conflictHoldSec: 0,
      speechText: null,
      speechUntilMs: 0,
      pendingReplyText: null,
      pendingReplyAtMs: 0,
    };
  });
}

/** Updates a roaming motorcycle mesh position, erratic Kamote lane weaving, banking lean & tire spin. */
export function syncRoamingMotoPose(
  m: RoamingMotoAgent,
  loops: readonly [PrecomputedRoadLoop, PrecomputedRoadLoop, PrecomputedRoadLoop],
  sample: RoadSample,
  nowSec: number,
  dt: number,
  speed: number,
  braking: boolean,
  baseTailIntensity: number,
): void {
  const lp = loops[m.loopIdx]!;
  sampleRoadLoop(lp, m.distance, sample);
  const weave = m.isKamote && speed > 1.2 ? Math.sin(nowSec * 3.1 + m.distance * 0.22) * 0.85 : 0;
  const laneOff = m.baseLaneOffset + weave;
  m.lastX3d = sample.x + Math.cos(sample.yaw) * laneOff;
  m.lastZ3d = sample.z - Math.sin(sample.yaw) * laneOff;
  m.rig.group.position.set(m.lastX3d, 0, m.lastZ3d);
  m.rig.group.rotation.y = sample.yaw;
  m.rig.taillightMat.emissiveIntensity = braking ? 2.5 : baseTailIntensity;
  const moving = speed > 0.25;
  const weaveLean = m.isKamote && moving ? Math.cos(nowSec * 3.1 + m.distance * 0.22) * 0.18 : 0;
  const targetLean = moving
    ? Math.max(-0.34, Math.min(0.34, -sample.turnRate * 0.18 + weaveLean))
    : 0;
  m.rig.bodyPivot.rotation.z += (targetLean - m.rig.bodyPivot.rotation.z) * Math.min(1, dt * 8);
  if (moving) {
    m.rig.bodyPivot.position.y = Math.abs(Math.sin(nowSec * 16 + m.baseLaneOffset * 5)) * 0.012;
    const spin = dt * speed * 3.8;
    m.rig.frontWheel.rotation.x += spin;
    m.rig.rearWheel.rotation.x += spin;
  }
}
