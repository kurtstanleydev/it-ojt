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

export interface BasketballCourtSpot {
  readonly index: number;
  readonly label: string;
  readonly shortLabel: string;
  /** Offset from BASKETBALL_COURT_POS in 3D meters (X = East/West, Z = North/South). */
  readonly dx: number;
  readonly dz: number;
  readonly basePoints: 2 | 3;
  readonly isPaint: boolean;
}

export interface KurokoStyleSpec {
  readonly id: KurokoStyleId;
  readonly title: string;
  readonly moniker: string;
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
  /** Crossover ankle-breaker reach in spot units (Akashi/Kuroko excel). */
  readonly ankleBreakReach: number;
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
  readonly spotIndex: number;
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
  readonly ankleBreakSeq: number;
  readonly zoneEnterSeq: number;
}

export interface BasketballHudDisplay {
  readonly started: boolean;
  readonly done: boolean;
  readonly styleId: KurokoStyleId;
  readonly spotIndex: number;
  readonly spotLabel: string;
  readonly spotPoints: 2 | 3;
  readonly timeLeft: number;
  readonly score: number;
  readonly streak: number;
  readonly bestStreak: number;
  readonly makes: number;
  readonly attempts: number;
  readonly perfects: number;
  readonly ankleBreaks: number;
  readonly zonesEntered: number;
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
