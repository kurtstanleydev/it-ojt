import type {
  BasketballZoneLabel,
  KurokoStyleId,
  KurokoStyleSpec,
} from "@/lib/world/basketball/kuroko-types";

export const BASKETBALL_MATCH_DURATION_SEC = 60;
export const BASKETBALL_ZONE_DURATION_SEC = 12;
export const BASKETBALL_SWEET_CENTER = 0.74;

/** Playable half-court bounds in 3D meters relative to BASKETBALL_COURT_POS. */
export const COURT_MIN_DX = -2.42;
export const COURT_MAX_DX = 2.42;
export const COURT_MIN_DZ = -1.72;
export const COURT_MAX_DZ = 2.72;
/** Rim center Z offset in 3D meters relative to BASKETBALL_COURT_POS. */
export const COURT_RIM_DZ = -2.1;
/** 3-point arc geometry matching createCourtTexture in district-basketball.ts. */
const ARC_CENTER_DZ = -1.37;
const ARC_RADIUS = 2.04;
const CORNER_THREE_DX = 2.04;

export interface CourtZoneReading {
  readonly zoneLabel: BasketballZoneLabel;
  readonly basePoints: 2 | 3;
  readonly isPaint: boolean;
  readonly distToRim: number;
}

export function classifyCourtPosition(dx: number, dz: number): CourtZoneReading {
  const distToRim = Math.hypot(dx, dz - COURT_RIM_DZ);
  const distToArc = Math.hypot(dx, dz - ARC_CENTER_DZ);
  const isThree =
    Math.abs(dx) >= CORNER_THREE_DX || (dz > ARC_CENTER_DZ - 0.1 && distToArc >= ARC_RADIUS);
  const isPaint = !isThree && Math.abs(dx) <= 0.98 && dz <= -0.32;
  const zoneLabel: BasketballZoneLabel = isThree
    ? "3PT"
    : isPaint
      ? "PAINT"
      : "MID 2PT";
  return {
    zoneLabel,
    basePoints: isThree ? 3 : 2,
    isPaint,
    distToRim,
  };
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
    meterSpeed: 1.06,
    sweetHalfWidth: 0.12,
    contestResistance: 0.62,
    zoneGainMult: 1.25,
    speedMult: 1.04,
    dunkRangeMeters: 1.45,
    ankleBreakMeters: 2.35,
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
    meterSpeed: 1.14,
    sweetHalfWidth: 0.12,
    contestResistance: 0.68,
    zoneGainMult: 1.18,
    speedMult: 1.08,
    dunkRangeMeters: 2.55,
    ankleBreakMeters: 1.85,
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
    meterSpeed: 1.0,
    sweetHalfWidth: 0.132,
    contestResistance: 0.55,
    zoneGainMult: 1.12,
    speedMult: 0.96,
    dunkRangeMeters: 1.45,
    ankleBreakMeters: 1.75,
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
    meterSpeed: 1.22,
    sweetHalfWidth: 0.125,
    contestResistance: 0.94,
    zoneGainMult: 1.15,
    speedMult: 1.14,
    dunkRangeMeters: 2.15,
    ankleBreakMeters: 2.1,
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
    meterSpeed: 0.86,
    sweetHalfWidth: 0.125,
    contestResistance: 0.72,
    zoneGainMult: 1.15,
    speedMult: 1.05,
    dunkRangeMeters: 1.65,
    ankleBreakMeters: 2.95,
    zoneCallout: "EMPEROR EYE ZONE",
    signatureCallout: "ABSOLUTE SWISH",
  },
};

export function resolveBasketballRank(score: number): {
  rank: "S+" | "S" | "A" | "B" | "C";
  rankTitle: string;
} {
  if (score >= 42) return { rank: "S+", rankTitle: "Generation of Miracles" };
  if (score >= 30) return { rank: "S", rankTitle: "Uncrowned Ace" };
  if (score >= 20) return { rank: "A", rankTitle: "Starting Five" };
  if (score >= 10) return { rank: "B", rankTitle: "Court Regular" };
  return { rank: "C", rankTitle: "Warm-Up Run" };
}
