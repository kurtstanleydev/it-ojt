import { EXPRESS_LANES, ROAD_LANES, TOWN_CENTER_X } from "@/lib/world/layout/layout-anchors";

export interface SpeedTrapSpec {
  readonly id: "north-expressway" | "bayan-boulevard";
  readonly name: string;
  readonly roadLabel: string;
  /** Centerline trigger coordinate on the road */
  readonly triggerWx: number;
  readonly triggerWy: number;
  /** Safe curbside shoulder coordinate for the physical 3D radar pole */
  readonly poleWx: number;
  readonly poleWy: number;
  /** Facing angle of the radar lens toward oncoming traffic */
  readonly poleYaw: number;
  readonly laneHalfWidthWx: number;
  readonly minTriggerKph: number;
}

export const SPEED_TRAP_COOLDOWN_MS = 18_000;

export const WORLD_SPEED_TRAPS: readonly SpeedTrapSpec[] = [
  {
    id: "north-expressway",
    name: "North Expressway Radar",
    roadLabel: "North Expressway",
    triggerWx: TOWN_CENTER_X,
    triggerWy: EXPRESS_LANES.northCenter,
    poleWx: TOWN_CENTER_X,
    poleWy: EXPRESS_LANES.northTop - 34,
    poleYaw: 0,
    laneHalfWidthWx: 165,
    minTriggerKph: 85,
  },
  {
    id: "bayan-boulevard",
    name: "Bayan Blvd Speed Trap",
    roadLabel: "Bayan Boulevard",
    triggerWx: TOWN_CENTER_X,
    triggerWy: ROAD_LANES.southRingCenter,
    poleWx: TOWN_CENTER_X,
    poleWy: ROAD_LANES.southRingBottom + 34,
    poleYaw: Math.PI,
    laneHalfWidthWx: 145,
    minTriggerKph: 80,
  },
];

export interface SpeedTrapTriggerResult {
  readonly trap: SpeedTrapSpec;
  readonly speedKph: number;
  readonly performanceBonus: number;
}

/**
 * Detects when a speeding rider crosses a radar gate perpendicular to the east-west road.
 */
export function checkSpeedTrapCrossing(
  prevWx: number,
  prevWy: number,
  nextWx: number,
  nextWy: number,
  speedKph: number,
  lastTriggeredMsByTrap: ReadonlyMap<string, number>,
  nowMs: number,
): SpeedTrapTriggerResult | null {
  const absKph = Math.round(Math.abs(speedKph));
  for (const trap of WORLD_SPEED_TRAPS) {
    if (absKph < trap.minTriggerKph) continue;
    const lastMs = lastTriggeredMsByTrap.get(trap.id) ?? 0;
    if (nowMs - lastMs < SPEED_TRAP_COOLDOWN_MS) continue;
    const avgWy = (prevWy + nextWy) * 0.5;
    if (Math.abs(avgWy - trap.triggerWy) > trap.laneHalfWidthWx) continue;
    const crossedEast = prevWx < trap.triggerWx && nextWx >= trap.triggerWx;
    const crossedWest = prevWx > trap.triggerWx && nextWx <= trap.triggerWx;
    if (!crossedEast && !crossedWest) continue;
    const overKph = Math.max(0, absKph - trap.minTriggerKph);
    const performanceBonus = Math.min(75, Math.round(overKph * 0.85));
    return { trap, speedKph: absKph, performanceBonus };
  }
  return null;
}
