import type {
  BasketballCamView,
  BasketballMoveInput,
  BasketballZoneLabel,
  KurokoStyleId,
  KurokoStyleSpec,
} from "@/lib/world/basketball/kuroko-types";

export const BASKETBALL_TARGET_SCORE = 21;
export const BASKETBALL_SHOT_CLOCK_SEC = 14;
export const BASKETBALL_ZONE_DURATION_SEC = 12;
export const BASKETBALL_SWEET_CENTER = 0.74;

/** Expanded Pro Arena half-court bounds in 3D meters (13.6m × 11.2m North half of Pro Arena). */
export const COURT_MIN_DX = -6.8;
export const COURT_MAX_DX = 6.8;
export const COURT_MIN_DZ = -11.6;
export const COURT_MAX_DZ = -0.4;
/** Regulation North Rim center Z offset in 3D meters inside the dedicated Pro Arena. */
export const COURT_RIM_DZ = -10.85;
/** Top-of-key check-ball coordinates (cleanly behind the 5.8m 3PT arc). */
export const CHECK_BALL_DZ = -4.15;

/** 3-point arc geometry matching the dedicated Pro Arena hardwood markings 1:1. */
export const ARC_CENTER_DZ = -10.85;
export const ARC_RADIUS = 5.8;
export const CORNER_THREE_DX = 6.2;

export interface CourtZoneReading {
  readonly zoneLabel: BasketballZoneLabel;
  readonly basePoints: 2 | 3;
  readonly isPaint: boolean;
  readonly isThree: boolean;
  readonly distToRim: number;
}

export function classifyCourtPosition(dx: number, dz: number): CourtZoneReading {
  const distToRim = Math.hypot(dx, dz - COURT_RIM_DZ);
  const distToArc = Math.hypot(dx, dz - ARC_CENTER_DZ);
  const isThree =
    Math.abs(dx) >= CORNER_THREE_DX || (dz > ARC_CENTER_DZ - 0.2 && distToArc >= ARC_RADIUS);
  const isPaint = !isThree && Math.abs(dx) <= 2.4 && dz <= -7.1;
  const zoneLabel: BasketballZoneLabel = isThree
    ? "3PT"
    : isPaint
      ? "PAINT"
      : "MID 2PT";
  return {
    zoneLabel,
    basePoints: isThree ? 3 : 2,
    isPaint,
    isThree,
    distToRim,
  };
}

/**
 * Projects screen-space WASD / thumbstick axes into court-space (dx, dz) so controls
 * always match the active camera angle:
 * - "broadcast" (NBA Landscape East sideline): D drives right toward the hoop (-Z),
 *   A backs out left (+Z), W cuts up toward far sideline (-X), S cuts down (+X).
 * - "2k" (Classic South behind-the-back): W drives forward (-Z), D goes right (+X).
 */
export function projectMoveToCourt(
  input: Pick<BasketballMoveInput, "moveX" | "moveZ" | "camView">,
): { courtX: number; courtZ: number } {
  let x = input.moveX;
  let z = input.moveZ;
  const mag = Math.hypot(x, z);
  if (mag > 1) {
    x /= mag;
    z /= mag;
  }
  if (input.camView === "broadcast") {
    // Matches broadcast camera basis (fwd=(-0.974, -0.226), right=(+0.226, -0.974))
    const up = -z;
    const courtX = up * -0.974 + x * 0.226;
    const courtZ = up * -0.226 + x * -0.974;
    return { courtX, courtZ };
  }
  return { courtX: x, courtZ: z };
}

export function getCameraBasis(camView: BasketballCamView): {
  rightX: number;
  rightZ: number;
  upX: number;
  upZ: number;
} {
  if (camView === "broadcast") {
    return { rightX: 0.226, rightZ: -0.974, upX: -0.974, upZ: -0.226 };
  }
  return { rightX: 1, rightZ: 0, upX: 0, upZ: -1 };
}

export const KUROKO_STYLE_ORDER: readonly KurokoStyleId[] = [
  "kuroko",
  "kagami",
  "midorima",
  "aomine",
  "akashi",
] as const;

export const KUROKO_STYLES: Record<KurokoStyleId, KurokoStyleSpec> = {
  kuroko: {
    id: "kuroko",
    shortName: "Kuroko",
    title: "Phantom Sixth",
    signatureName: "Phantom Shot",
    crossoverName: "Vanishing Drive",
    accentHex: "#38BDF8",
    trailHex: "#7DD3FC",
    shotKind: "phantom",
    meterSpeed: 1.04,
    sweetHalfWidth: 0.125,
    contestResistance: 0.65,
    zoneGainMult: 1.25,
    speedMult: 1.04,
    dunkRangeMeters: 2.35,
    ankleBreakMeters: 2.85,
    zoneCallout: "DIRECT DRIVE ZONE",
    signatureCallout: "PHANTOM SHOT",
  },
  kagami: {
    id: "kagami",
    shortName: "Kagami",
    title: "Air Ace",
    signatureName: "Meteor Jam",
    crossoverName: "Wild Drive",
    accentHex: "#EF4444",
    trailHex: "#F97316",
    shotKind: "meteor-jam",
    meterSpeed: 1.12,
    sweetHalfWidth: 0.122,
    contestResistance: 0.7,
    zoneGainMult: 1.18,
    speedMult: 1.08,
    dunkRangeMeters: 3.65,
    ankleBreakMeters: 2.45,
    zoneCallout: "DEEP ZONE IGNITED",
    signatureCallout: "METEOR JAM",
  },
  midorima: {
    id: "midorima",
    shortName: "Midorima",
    title: "Sky Archer",
    signatureName: "High-Projectile 3",
    crossoverName: "Step-Back Fake",
    accentHex: "#10B981",
    trailHex: "#34D399",
    shotKind: "high-arc",
    meterSpeed: 0.98,
    sweetHalfWidth: 0.135,
    contestResistance: 0.58,
    zoneGainMult: 1.12,
    speedMult: 0.98,
    dunkRangeMeters: 2.2,
    ankleBreakMeters: 2.35,
    zoneCallout: "LIMITLESS RANGE",
    signatureCallout: "HIGH-PROJECTILE 3",
  },
  aomine: {
    id: "aomine",
    shortName: "Aomine",
    title: "Formless Ace",
    signatureName: "Formless Fade",
    crossoverName: "Change of Pace",
    accentHex: "#3B82F6",
    trailHex: "#60A5FA",
    shotKind: "formless",
    meterSpeed: 1.2,
    sweetHalfWidth: 0.126,
    contestResistance: 0.94,
    zoneGainMult: 1.15,
    speedMult: 1.15,
    dunkRangeMeters: 3.25,
    ankleBreakMeters: 2.75,
    zoneCallout: "ONLY I CAN BEAT ME",
    signatureCallout: "FORMLESS SHOT",
  },
  akashi: {
    id: "akashi",
    shortName: "Akashi",
    title: "Emperor",
    signatureName: "Emperor Pull-Up",
    crossoverName: "Ankle Breaker",
    accentHex: "#E11D48",
    trailHex: "#F59E0B",
    shotKind: "emperor",
    meterSpeed: 0.85,
    sweetHalfWidth: 0.128,
    contestResistance: 0.74,
    zoneGainMult: 1.15,
    speedMult: 1.06,
    dunkRangeMeters: 2.55,
    ankleBreakMeters: 3.45,
    zoneCallout: "EMPEROR EYE ZONE",
    signatureCallout: "ABSOLUTE SWISH",
  },
};

export function resolveBasketballRank(
  playerScore: number,
  botScore: number,
  stops: number,
): {
  rank: "S+" | "S" | "A" | "B" | "C";
  rankTitle: string;
} {
  const margin = playerScore - botScore;
  if (playerScore >= BASKETBALL_TARGET_SCORE && (margin >= 10 || stops >= 4)) {
    return { rank: "S+", rankTitle: "Generation of Miracles" };
  }
  if (playerScore >= BASKETBALL_TARGET_SCORE && margin >= 4) {
    return { rank: "S", rankTitle: "Uncrowned Ace" };
  }
  if (playerScore >= BASKETBALL_TARGET_SCORE) {
    return { rank: "A", rankTitle: "Clutch Finisher" };
  }
  if (playerScore >= 14) return { rank: "B", rankTitle: "Starting Five" };
  return { rank: "C", rankTitle: "Court Challenger" };
}
