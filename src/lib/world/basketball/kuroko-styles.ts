import type {
  BasketballCourtSpot,
  KurokoStyleId,
  KurokoStyleSpec,
} from "@/lib/world/basketball/kuroko-types";

export const BASKETBALL_MATCH_DURATION_SEC = 60;
export const BASKETBALL_ZONE_DURATION_SEC = 12;
export const BASKETBALL_SWEET_CENTER = 0.72;

export const BASKETBALL_COURT_SPOTS: readonly BasketballCourtSpot[] = [
  {
    index: 0,
    label: "Left Corner 3",
    shortLabel: "L3",
    dx: -2.08,
    dz: -0.78,
    basePoints: 3,
    isPaint: false,
  },
  {
    index: 1,
    label: "Left Wing 3",
    shortLabel: "LW",
    dx: -1.52,
    dz: 0.76,
    basePoints: 3,
    isPaint: false,
  },
  {
    index: 2,
    label: "Paint Drive",
    shortLabel: "KEY",
    dx: 0,
    dz: -0.18,
    basePoints: 2,
    isPaint: true,
  },
  {
    index: 3,
    label: "Right Wing 3",
    shortLabel: "RW",
    dx: 1.52,
    dz: 0.76,
    basePoints: 3,
    isPaint: false,
  },
  {
    index: 4,
    label: "Right Corner 3",
    shortLabel: "R3",
    dx: 2.08,
    dz: -0.78,
    basePoints: 3,
    isPaint: false,
  },
] as const;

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
    title: "Phantom Sixth",
    moniker: "Shadow",
    signatureName: "Phantom Shot",
    crossoverName: "Vanishing Drive",
    accentHex: "#38BDF8",
    trailHex: "#7DD3FC",
    shotKind: "phantom",
    meterSpeed: 1.08,
    sweetHalfWidth: 0.115,
    contestResistance: 0.55,
    zoneGainMult: 1.25,
    ankleBreakReach: 1.15,
    zoneCallout: "DIRECT DRIVE ZONE!",
    signatureCallout: "PHANTOM SHOT!",
  },
  kagami: {
    id: "kagami",
    title: "Air Ace",
    moniker: "Light",
    signatureName: "Meteor Jam",
    crossoverName: "Wild Step",
    accentHex: "#EF4444",
    trailHex: "#F97316",
    shotKind: "meteor-jam",
    meterSpeed: 1.16,
    sweetHalfWidth: 0.115,
    contestResistance: 0.65,
    zoneGainMult: 1.15,
    ankleBreakReach: 0.85,
    zoneCallout: "DEEP ZONE IGNITED!",
    signatureCallout: "METEOR JAM!",
  },
  midorima: {
    id: "midorima",
    title: "Sky Archer",
    moniker: "3PT",
    signatureName: "High-Projectile 3",
    crossoverName: "Pump Fake",
    accentHex: "#10B981",
    trailHex: "#34D399",
    shotKind: "high-arc",
    meterSpeed: 1.02,
    sweetHalfWidth: 0.125,
    contestResistance: 0.5,
    zoneGainMult: 1.1,
    ankleBreakReach: 0.78,
    zoneCallout: "LIMITLESS RANGE!",
    signatureCallout: "HIGH-PROJECTILE THREE!",
  },
  aomine: {
    id: "aomine",
    title: "Formless Ace",
    moniker: "Unstoppable",
    signatureName: "Formless Shot",
    crossoverName: "Change of Pace",
    accentHex: "#3B82F6",
    trailHex: "#60A5FA",
    shotKind: "formless",
    meterSpeed: 1.24,
    sweetHalfWidth: 0.12,
    contestResistance: 0.92,
    zoneGainMult: 1.15,
    ankleBreakReach: 0.98,
    zoneCallout: "THE ONLY ONE WHO CAN BEAT ME IS ME!",
    signatureCallout: "FORMLESS SHOT!",
  },
  akashi: {
    id: "akashi",
    title: "Emperor",
    moniker: "Eye",
    signatureName: "Emperor Pull-Up",
    crossoverName: "Ankle Breaker",
    accentHex: "#E11D48",
    trailHex: "#F59E0B",
    shotKind: "emperor",
    meterSpeed: 0.86,
    sweetHalfWidth: 0.12,
    contestResistance: 0.7,
    zoneGainMult: 1.12,
    ankleBreakReach: 1.48,
    zoneCallout: "EMPEROR EYE · FULL ZONE!",
    signatureCallout: "ABSOLUTE SWISH!",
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
