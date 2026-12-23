import type { DunkPackage, ShotQualityLabel } from "@/lib/world/basketball/shot-mechanics";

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
  | "pump-fake"
  | "charge"
  | "release"
  | "dunk"
  | "fadeaway"
  | "defend"
  | "steal"
  | "block"
  | "celebrate";

export type BotPosePhase =
  | "defend"
  | "dribble"
  | "crossover"
  | "charge"
  | "release"
  | "dunk"
  | "block"
  | "steal"
  | "stunned"
  | "celebrate";

export type BasketballCamView = "broadcast" | "2k";
export type BasketballPossession = "player" | "bot" | "loose" | "check-player" | "check-bot";
export type BasketballFeedbackTone = "neutral" | "good" | "gold" | "zone" | "miss";
export type BasketballZoneLabel = "PAINT" | "MID 2PT" | "3PT";

export interface BasketballMoveInput {
  /** Screen-space input (-1..1). +X = screen right, +Z = screen down. */
  readonly moveX: number;
  readonly moveZ: number;
  readonly sprint: boolean;
  readonly camView: BasketballCamView;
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
  readonly meterSpeed: number;
  readonly sweetHalfWidth: number;
  readonly contestResistance: number;
  readonly zoneGainMult: number;
  readonly speedMult: number;
  readonly dunkRangeMeters: number;
  readonly ankleBreakMeters: number;
  readonly zoneCallout: string;
  readonly signatureCallout: string;
}

export interface BasketballShotLaunch {
  readonly seq: number;
  readonly shooter: "player" | "bot";
  readonly styleId: KurokoStyleId;
  readonly shotKind: KurokoShotKind;
  readonly dunkStyle?: DunkPackage;
  readonly bankShot?: boolean;
  readonly rimRattle?: boolean;
  readonly fromDx: number;
  readonly fromDz: number;
  readonly made: boolean;
  readonly blocked: boolean;
  readonly perfect: boolean;
  readonly inZone: boolean;
  readonly points: number;
  readonly accentHex: string;
  readonly trailHex: string;
  /** Target landing spot (meters relative to court center) when shot misses or is blocked. */
  readonly reboundDx: number;
  readonly reboundDz: number;
}

export interface BasketballLivePose {
  readonly active: boolean;
  readonly camView: BasketballCamView;
  readonly possession: BasketballPossession;
  readonly mustClearArc: boolean;
  readonly styleId: KurokoStyleId;
  readonly accentHex: string;
  readonly trailHex: string;
  readonly phase: KurokoPosePhase;
  readonly dunkStyle?: DunkPackage;
  readonly playerDx: number;
  readonly playerDz: number;
  readonly playerVx: number;
  readonly playerVz: number;
  readonly speedRatio: number;
  readonly isSprinting: boolean;
  readonly isClamping: boolean;
  readonly dribbleHand: -1 | 1;
  readonly facingYaw: number;
  readonly chargeRatio: number;
  readonly releaseProgress: number;
  readonly actionProgress: number;
  readonly crossoverDir: -1 | 0 | 1;
  readonly crossoverProgress: number;
  readonly inZone: boolean;
  readonly zonePulse: number;
  readonly isVanishing: boolean;
  readonly botDx: number;
  readonly botDz: number;
  readonly botVx: number;
  readonly botVz: number;
  readonly botYaw: number;
  readonly botPhase: BotPosePhase;
  readonly botDribbleHand: -1 | 1;
  readonly botActionProgress: number;
  readonly botInZone: boolean;
  readonly botStunned: boolean;
  readonly contestLevel: number;
  readonly looseBallActive: boolean;
  readonly looseBallDx: number;
  readonly looseBallDz: number;
  readonly looseBallY: number;
  readonly greenFlashSec: number;
  readonly ankleBreakSeq: number;
  readonly zoneEnterSeq: number;
  readonly dunkImpactSeq: number;
  readonly blockSeq: number;
  readonly stealSeq: number;
}

export interface BasketballHudDisplay {
  readonly started: boolean;
  readonly done: boolean;
  readonly winner: "player" | "bot" | null;
  readonly camView: BasketballCamView;
  readonly possession: BasketballPossession;
  readonly mustClearArc: boolean;
  readonly styleId: KurokoStyleId;
  readonly zoneLabel: BasketballZoneLabel;
  readonly shotPoints: 2 | 3;
  readonly canDunk: boolean;
  readonly playerScore: number;
  readonly botScore: number;
  readonly targetScore: number;
  readonly shotClock: number;
  readonly streak: number;
  readonly bestStreak: number;
  readonly makes: number;
  readonly attempts: number;
  readonly perfects: number;
  readonly ankleBreaks: number;
  readonly steals: number;
  readonly blocks: number;
  readonly rebounds: number;
  readonly zonesEntered: number;
  readonly stamina: number;
  readonly zoneGauge: number;
  readonly inZone: boolean;
  readonly zoneTimeLeft: number;
  readonly botZoneGauge: number;
  readonly botInZone: boolean;
  readonly charging: boolean;
  readonly meter: number;
  readonly sweetMin: number;
  readonly sweetMax: number;
  readonly perfectMin: number;
  readonly perfectMax: number;
  readonly meterOff: boolean;
  readonly contestLevel: number;
  readonly shotQuality: ShotQualityLabel;
  readonly lastShotQuality: ShotQualityLabel | null;
  readonly botStunned: boolean;
  readonly crossoverCooldown: number;
  readonly actionCooldown: number;
  readonly shotLocked: boolean;
  readonly lastReleaseGrade: "GREEN" | "GOOD" | "EARLY" | "LATE" | "BLOCKED" | null;
  readonly releaseGradeTimer: number;
  readonly bannerText: string | null;
  readonly bannerTone: BasketballFeedbackTone;
}

export interface BasketballMatchResult {
  readonly winner: "player" | "bot";
  readonly styleId: KurokoStyleId;
  readonly styleTitle: string;
  readonly score: number;
  readonly botScore: number;
  readonly makes: number;
  readonly attempts: number;
  readonly accuracyPercent: number;
  readonly bestStreak: number;
  readonly perfects: number;
  readonly ankleBreaks: number;
  readonly steals: number;
  readonly blocks: number;
  readonly rebounds: number;
  readonly zonesEntered: number;
  readonly rank: "S+" | "S" | "A" | "B" | "C";
  readonly rankTitle: string;
  readonly speech: string;
  readonly activityText: string;
}
