export type TrafficVehicleKind = "jeep" | "tricycle" | "moto";

export interface TrafficAgentSnapshot {
  id: string;
  kind: TrafficVehicleKind;
  x3d: number;
  z3d: number;
  yaw: number;
  speed: number;
  halfLen: number;
  halfWidth: number;
  loopIdx: number;
}

export interface TrafficGuidanceOut {
  targetSpeed: number;
  braking: boolean;
  blockedAhead: boolean;
  desiredLaneShift: number;
  leadId: string | null;
}

export function getTrafficDimensions(kind: TrafficVehicleKind): {
  halfLen: number;
  halfWidth: number;
} {
  if (kind === "jeep") return { halfLen: 2.38, halfWidth: 0.92 };
  if (kind === "tricycle") return { halfLen: 1.25, halfWidth: 0.95 };
  return { halfLen: 1.05, halfWidth: 0.44 };
}

/**
 * Checks whether a candidate lateral shift (`shiftM` in ego's local X axis) is free
 * of other vehicles along the overtaking corridor `[-1.5m .. +8.5m]`.
 */
function isPassingCorridorClear(
  ego: TrafficAgentSnapshot,
  shiftM: number,
  all: readonly TrafficAgentSnapshot[],
  egoIdx: number,
): boolean {
  const sinY = Math.sin(ego.yaw);
  const cosY = Math.cos(ego.yaw);
  const testX = ego.x3d + cosY * shiftM;
  const testZ = ego.z3d - sinY * shiftM;

  for (let j = 0; j < all.length; j += 1) {
    if (j === egoIdx) continue;
    const other = all[j]!;
    const dx = other.x3d - testX;
    const dz = other.z3d - testZ;
    if (dx * dx + dz * dz > 144) continue;
    const fwd = dx * sinY + dz * cosY;
    const lat = Math.abs(dx * cosY - dz * sinY);
    const minLat = ego.halfWidth + other.halfWidth + 0.45;
    if (fwd > -(ego.halfLen + other.halfLen + 1.2) && fwd < ego.halfLen + other.halfLen + 6.5 && lat < minLat) {
      return false;
    }
  }
  return true;
}

/**
 * Evaluates smart, collision-free target speed & optional overtaking lane shift for any
 * road vehicle (BAYAN Jeepney, Extra Jeepneys, Roaming Motos, TODA Tricycles) against ALL
 * other active road agents — handling same-lane speed matching, hard non-overlap braking,
 * smart moto overtaking around slow tricycles/jeepneys, cross-intersection yielding, and
 * natural cornering slowdown.
 */
export function evaluateSmartTrafficGuidance(
  ego: TrafficAgentSnapshot,
  egoIdx: number,
  all: readonly TrafficAgentSnapshot[],
  cruiseSpeed: number,
  turnRate: number,
  canOvertake: boolean,
  isKamote: boolean,
  out: TrafficGuidanceOut,
): void {
  // Natural cornering speed modulation so vehicles lean & glide smoothly through 90° turns
  const cornerFactor = Math.max(0.58, 1 - Math.abs(turnRate) * 0.42);
  let targetSpeed = cruiseSpeed * cornerFactor;
  let blockedAhead = false;
  let braking = false;
  let desiredLaneShift = 0;
  let leadId: string | null = null;
  let closestBumperGap = Number.POSITIVE_INFINITY;

  const sinY = Math.sin(ego.yaw);
  const cosY = Math.cos(ego.yaw);
  const egoPriority = ego.kind === "jeep" ? 2 : ego.kind === "tricycle" ? 1 : 0;

  for (let j = 0; j < all.length; j += 1) {
    if (j === egoIdx) continue;
    const other = all[j]!;
    const dx = other.x3d - ego.x3d;
    const dz = other.z3d - ego.z3d;
    const dSq = dx * dx + dz * dz;
    if (dSq > 16 * 16) continue;

    const fwd = dx * sinY + dz * cosY;
    if (fwd <= -0.35) continue;

    const latSigned = dx * cosY - dz * sinY;
    const lat = Math.abs(latSigned);
    const dirDot = sinY * Math.sin(other.yaw) + cosY * Math.cos(other.yaw);

    // 1. Same-direction traffic ahead (IDM-style smooth following + overtaking + hard non-overlap)
    if (dirDot > 0.35) {
      const safeLat = ego.halfWidth + other.halfWidth + 0.42;
      if (lat >= safeLat) continue;

      const bumperGap = fwd - ego.halfLen - other.halfLen;
      const minStopGap = ego.kind === "jeep" ? 1.55 : isKamote ? 1.05 : 1.3;
      const followWindow = ego.kind === "jeep" ? 9.5 : 8.0;

      if (bumperGap < followWindow) {
        if (bumperGap < closestBumperGap) {
          closestBumperGap = bumperGap;
          leadId = other.id;
        }

        // Fast motorcycles can smoothly shift sideways to overtake slower jeepneys/tricycles if clear
        if (
          canOvertake &&
          other.kind !== "moto" &&
          cruiseSpeed > other.speed + 1.1 &&
          bumperGap > 0.9 &&
          Math.abs(turnRate) < 0.28
        ) {
          const passClearance = Math.min(2.1, ego.halfWidth + other.halfWidth + 0.55);
          const preferSide = latSigned >= 0 ? -passClearance : passClearance;
          if (isPassingCorridorClear(ego, preferSide, all, egoIdx)) {
            desiredLaneShift = preferSide;
            continue;
          }
          if (isPassingCorridorClear(ego, -preferSide, all, egoIdx)) {
            desiredLaneShift = -preferSide;
            continue;
          }
        }

        const effectiveStopGap = other.speed < 0.25 ? minStopGap + 0.45 : minStopGap;
        if (bumperGap <= effectiveStopGap) {
          targetSpeed = 0;
          blockedAhead = true;
          braking = true;
        } else {
          // Smooth proportional speed matching (prevents slamming into lead hitbox)
          const t = (bumperGap - effectiveStopGap) / Math.max(0.5, followWindow - effectiveStopGap);
          const matchSpeed = other.speed + (cruiseSpeed - other.speed) * t;
          if (matchSpeed < targetSpeed) {
            targetSpeed = Math.max(0, matchSpeed);
            braking = targetSpeed < ego.speed - 0.35;
          }
        }
      }
      continue;
    }

    // 2. Cross-traffic at intersections (yield cleanly before conflict box, deterministic priority)
    if (dirDot > -0.45) {
      const otherForwardReach = other.halfLen + 1.25;
      const conflictAhead = ego.halfLen + other.halfWidth + 3.4;
      if (fwd > 0.2 && fwd < conflictAhead && lat < otherForwardReach) {
        const otherPriority = other.kind === "jeep" ? 2 : other.kind === "tricycle" ? 1 : 0;
        const otherInBox = lat < other.halfLen + 0.55;
        const shouldYield =
          otherInBox ||
          otherPriority > egoPriority ||
          (otherPriority === egoPriority && other.id < ego.id);
        if (shouldYield) {
          const stopGap = ego.halfLen + other.halfWidth + 1.15;
          if (fwd <= stopGap) {
            targetSpeed = 0;
            blockedAhead = true;
            braking = true;
          } else {
            const t = (fwd - stopGap) / Math.max(0.5, conflictAhead - stopGap);
            targetSpeed = Math.min(targetSpeed, cruiseSpeed * t * 0.65);
            braking = true;
          }
        }
      }
    }
  }

  out.targetSpeed = Math.max(0, targetSpeed);
  out.braking = braking;
  out.blockedAhead = blockedAhead;
  out.desiredLaneShift = desiredLaneShift;
  out.leadId = leadId;
}

export function fillTrafficAgentsSnapshot(
  out: TrafficAgentSnapshot[],
  bayanJeep: { x3d: number; z3d: number; yaw: number; speed: number },
  extraJeeps: ReadonlyArray<{
    readonly balancedOnly: boolean;
    readonly loopIdx: number;
    readonly lastX3d: number;
    readonly lastZ3d: number;
    readonly lastYaw: number;
    readonly currentSpeed: number;
  }>,
  roamingMotos: ReadonlyArray<{
    readonly id: string;
    readonly highOnly: boolean;
    readonly loopIdx: number;
    readonly lastX3d: number;
    readonly lastZ3d: number;
    readonly lastYaw: number;
    readonly currentSpeed: number;
    readonly rig: { readonly spec: { readonly model: string } };
  }>,
  potato: boolean,
  low: boolean,
): void {
  const jeepDim = getTrafficDimensions("jeep");
  const trikeDim = getTrafficDimensions("tricycle");
  const motoDim = getTrafficDimensions("moto");
  out.length = 0;
  out.push({
    id: "bayan-jeep",
    kind: "jeep",
    x3d: bayanJeep.x3d,
    z3d: bayanJeep.z3d,
    yaw: bayanJeep.yaw,
    speed: bayanJeep.speed,
    halfLen: jeepDim.halfLen,
    halfWidth: jeepDim.halfWidth,
    loopIdx: 0,
  });
  if (potato) return;
  for (let i = 0; i < extraJeeps.length; i += 1) {
    const ej = extraJeeps[i]!;
    if (ej.balancedOnly && low) continue;
    out.push({
      id: `extra-jeep-${i}`,
      kind: "jeep",
      x3d: ej.lastX3d,
      z3d: ej.lastZ3d,
      yaw: ej.lastYaw,
      speed: ej.currentSpeed,
      halfLen: jeepDim.halfLen,
      halfWidth: jeepDim.halfWidth,
      loopIdx: ej.loopIdx,
    });
  }
  for (let i = 0; i < roamingMotos.length; i += 1) {
    const rm = roamingMotos[i]!;
    if (rm.highOnly && low) continue;
    const isTrike = rm.rig.spec.model === "tricycle";
    const dim = isTrike ? trikeDim : motoDim;
    out.push({
      id: rm.id,
      kind: isTrike ? "tricycle" : "moto",
      x3d: rm.lastX3d,
      z3d: rm.lastZ3d,
      yaw: rm.lastYaw,
      speed: rm.currentSpeed,
      halfLen: dim.halfLen,
      halfWidth: dim.halfWidth,
      loopIdx: rm.loopIdx,
    });
  }
}

/**
 * Checks if two road vehicles' oriented bounding footprints overlap (used by tests & diagnostics).
 */
export function doTrafficFootprintsOverlap(
  a: TrafficAgentSnapshot,
  b: TrafficAgentSnapshot,
  marginM = 0,
): boolean {
  const dx = b.x3d - a.x3d;
  const dz = b.z3d - a.z3d;
  const maxR = Math.hypot(a.halfLen, a.halfWidth) + Math.hypot(b.halfLen, b.halfWidth) + marginM;
  if (dx * dx + dz * dz >= maxR * maxR) return false;

  const sinA = Math.sin(a.yaw);
  const cosA = Math.cos(a.yaw);
  const fwd = Math.abs(dx * sinA + dz * cosA);
  const lat = Math.abs(dx * cosA - dz * sinA);

  const sinB = Math.sin(b.yaw);
  const cosB = Math.cos(b.yaw);
  const align = Math.abs(sinA * sinB + cosA * cosB);
  const cross = Math.abs(sinA * cosB - cosA * sinB);
  const projLenB = b.halfLen * align + b.halfWidth * cross;
  const projWidB = b.halfWidth * align + b.halfLen * cross;

  return fwd < a.halfLen + projLenB + marginM && lat < a.halfWidth + projWidB + marginM;
}
