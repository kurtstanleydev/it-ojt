export type KurokoStyleId =
  | "kuroko"
  | "kagami"
  | "midorima"
  | "aomine"
  | "akashi";

export type KurokoShotKind =
  | "standard"
  | "phantom"
  | "meteor-jam"
  | "high-arc"
  | "formless"
  | "emperor";

export type KurokoPosePhase =
  | "dribble"
  | "crossover"
  | "charge"
  | "release"
  | "dunk"
  | "fadeaway"
  | "celebrate";

export type BasketballFeedbackTone = "neutral" | "good" | "gold" | "zone" | "miss";

export type BasketballZoneLabel = "PAINT" | "MID 2PT" | "3PT";

export interface BasketballMoveInput {
  /** Normalized movement vector in court space (-1..1). +X = right/east, +Z = back/south. */
  readonly moveX: number;
  readonly moveZ: number;
  readonly sprint: boolean;
}

export interface KurokoStyleSpec {
  readonly id: KurokoStyleId;
  readonly shortName: string;
  readonly title: string;
  readonly signatureName: string;
  readonly crossoverName: string;
  readonly accentHex: string;
  readonly trailHex: string;
  readonly shotKind: KurokoShotKind;
  /** Release meter sweep speed (units/sec). Lower = calmer precision (Akashi). */
  readonly meterSpeed: number;
  /** Base sweet-spot half-width when open. */
  readonly sweetHalfWidth: number;
  /** Resistance to defender contest penalty (0..1; Aomine excels). */
  readonly contestResistance: number;
  /** Extra Zone gauge multiplier on makes / crossovers. */
  readonly zoneGainMult: number;
  /** Base 2D dribble speed multiplier. */
  readonly speedMult: number;
  /** Maximum distance from rim (meters) to trigger an airborne Dunk / Meteor Jam. */
  readonly dunkRangeMeters: number;
  /** Crossover ankle-breaker trigger distance in meters (Akashi/Kuroko excel). */
  readonly ankleBreakMeters: number;
  readonly zoneCallout: string;
  readonly signatureCallout: string;
}

export interface BasketballShotLaunch {
  readonly seq: number;
  readonly styleId: KurokoStyleId;
  readonly shotKind: KurokoShotKind;
  readonly fromDx: number;
  readonly fromDz: number;
  readonly made: boolean;
  readonly perfect: boolean;
  readonly inZone: boolean;
  readonly points: number;
  readonly accentHex: string;
  readonly trailHex: string;
}

export interface BasketballLivePose {
  readonly active: boolean;
  readonly styleId: KurokoStyleId;
  readonly accentHex: string;
  readonly trailHex: string;
  readonly phase: KurokoPosePhase;
  /** Smooth 3D offset relative to BASKETBALL_COURT_POS. */
  readonly playerDx: number;
  readonly playerDz: number;
  readonly playerVx: number;
  readonly playerVz: number;
  readonly speedRatio: number;
  readonly isSprinting: boolean;
  readonly dribbleHand: -1 | 1;
  readonly facingYaw: number;
  readonly chargeRatio: number;
  readonly releaseProgress: number;
  readonly crossoverDir: -1 | 0 | 1;
  readonly crossoverProgress: number;
  readonly inZone: boolean;
  readonly zonePulse: number;
  readonly isVanishing: boolean;
  /** Live 3D rival defender state relative to BASKETBALL_COURT_POS. */
  readonly defenderDx: number;
  readonly defenderDz: number;
  readonly defenderStunned: boolean;
  readonly defenderContesting: boolean;
  readonly contestLevel: number;
  readonly greenFlashSec: number;
  readonly ankleBreakSeq: number;
  readonly zoneEnterSeq: number;
  readonly dunkImpactSeq: number;
}

export interface BasketballHudDisplay {
  readonly started: boolean;
  readonly done: boolean;
  readonly styleId: KurokoStyleId;
  readonly zoneLabel: BasketballZoneLabel;
  readonly shotPoints: 2 | 3;
  readonly canDunk: boolean;
  readonly timeLeft: number;
  readonly score: number;
  readonly streak: number;
  readonly bestStreak: number;
  readonly makes: number;
  readonly attempts: number;
  readonly perfects: number;
  readonly ankleBreaks: number;
  readonly zonesEntered: number;
  readonly stamina: number;
  readonly zoneGauge: number;
  readonly inZone: boolean;
  readonly zoneTimeLeft: number;
  readonly charging: boolean;
  readonly meter: number;
  readonly sweetMin: number;
  readonly sweetMax: number;
  readonly perfectMin: number;
  readonly perfectMax: number;
  readonly contestLevel: number;
  readonly defenderStunned: boolean;
  readonly crossoverCooldown: number;
  readonly shotLocked: boolean;
  readonly lastReleaseGrade: "GREEN" | "GOOD" | "EARLY" | "LATE" | null;
  readonly releaseGradeTimer: number;
  readonly feedback: string;
  readonly feedbackTone: BasketballFeedbackTone;
  readonly bannerText: string | null;
}

export interface BasketballMatchResult {
  readonly styleId: KurokoStyleId;
  readonly styleTitle: string;
  readonly score: number;
  readonly makes: number;
  readonly attempts: number;
  readonly accuracyPercent: number;
  readonly bestStreak: number;
  readonly perfects: number;
  readonly ankleBreaks: number;
  readonly zonesEntered: number;
  readonly rank: "S+" | "S" | "A" | "B" | "C";
  readonly rankTitle: string;
  readonly speech: string;
  readonly activityText: string;
}
