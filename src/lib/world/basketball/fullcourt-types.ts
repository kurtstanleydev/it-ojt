import type { DunkPackage, ShotQualityLabel } from "@/lib/world/basketball/shot-mechanics";

export type FullCourtFormat = "1v1" | "2v2" | "3v3" | "5v5";
export type FullCourtPosition = "PG" | "SG" | "SF" | "PF" | "C";
export type FullCourtTeam = "blue" | "red";
export type FullCourtMode = "solo" | "online";
export type FullCourtCamView = "broadcast" | "2k";
export type FullCourtShotKind = "jumper" | "three" | "fadeaway" | "layup" | "dunk";
export type FullCourtShotGrade = "GREEN" | "GOOD" | "EARLY" | "LATE" | "BLOCKED";
export type FullCourtHoopId = "north" | "south";
export type FullCourtPlayerAction =
  | "idle"
  | "dribble"
  | "drive"
  | "crossover"
  | "eurostep"
  | "spin"
  | "stepback"
  | "pump-fake"
  | "pass"
  | "shoot"
  | "fadeaway"
  | "layup"
  | "dunk"
  | "defend"
  | "block"
  | "steal"
  | "stunned"
  | "celebrate";

/**
 * Full-scale Pro Arena playable hardwood geometry in 3D meters (14.4m × 23.6m playable,
 * centered at (0, 0, 0) inside the dedicated Basketball Arena, matching painted court lines 1:1).
 */
export const FC_MIN_DX = -7.2;
export const FC_MAX_DX = 7.2;
export const FC_MIN_DZ = -11.8;
export const FC_MAX_DZ = 11.8;
export const FC_CENTER_DZ = 0;

/** Blue attacks North Hoop (-Z); Red attacks South Hoop (+Z). Regulation 3.05m rim height. */
export const FC_NORTH_RIM = { dx: 0, y: 3.05, dz: -10.85 } as const;
export const FC_SOUTH_RIM = { dx: 0, y: 3.05, dz: 10.85 } as const;

export const FC_PAINT_DIST = 4.1;
export const FC_THREE_RADIUS = 5.8;
export const FC_CORNER_THREE_DX = 6.2;
export const FC_SHOT_CLOCK_SEC = 24;
export const FC_QUARTER_SEC = 120;
export const FC_SWEET_MIN = 0.58;
export const FC_SWEET_MAX = 0.76;
export const FC_SKILL_CD = 1.6;
export const FC_FAKE_CD = 1.4;
export const FC_STEAL_CD = 1.8;
export const FC_BLOCK_CD = 1.35;

export interface FullCourtRosterSpec {
  readonly id: string;
  readonly name: string;
  readonly team: FullCourtTeam;
  readonly isBot: boolean;
  readonly jersey?: number;
  readonly pos?: FullCourtPosition;
}

export interface FullCourtPlayerState {
  id: string;
  name: string;
  jersey: number;
  pos?: FullCourtPosition;
  iconSlot?: number;
  team: FullCourtTeam;
  isBot: boolean;
  isUserControlled: boolean;
  isPassTarget: boolean;
  dx: number;
  dz: number;
  vx: number;
  vz: number;
  yaw: number;
  jumpY: number;
  action: FullCourtPlayerAction;
  actionProgress: number;
  dunkStyle?: DunkPackage;
  dribbleHand: -1 | 1;
  stamina: number;
  isFatigued: boolean;
  streak: number;
  skinHex: string;
  hairHex: string;
  points: number;
  assists: number;
  steals: number;
  blocks: number;
  rebounds: number;
}

export interface FullCourtBallState {
  kind: "held" | "pass" | "shot" | "loose";
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  holderId: string | null;
  passTargetId: string | null;
  shooterId: string | null;
  targetHoop: FullCourtHoopId;
  shotMade: boolean;
  shotBlocked: boolean;
  shotPoints: 2 | 3;
  shotPerfect: boolean;
  shotKind: FullCourtShotKind;
  dunkStyle?: DunkPackage;
  bankShot?: boolean;
  rimRattle?: boolean;
  flightT: number;
  flightDur: number;
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
}

export interface FullCourtCallout {
  readonly text: string;
  readonly tone: "blue" | "red" | "gold" | "green";
  readonly seq: number;
}

export interface FullCourtLiveFrame {
  readonly active: boolean;
  readonly format: FullCourtFormat;
  readonly mode: FullCourtMode;
  readonly camView: FullCourtCamView;
  readonly paused: boolean;
  readonly finished: boolean;
  readonly blueScore: number;
  readonly redScore: number;
  readonly targetScore: number;
  readonly quarter: number;
  readonly clockSec: number;
  readonly shotClockSec: number;
  readonly possessionTeam: FullCourtTeam | null;
  readonly controlledPlayerId: string;
  readonly localTeam: FullCourtTeam;
  readonly charging: boolean;
  readonly shotMeter: number;
  readonly sweetMin: number;
  readonly sweetMax: number;
  readonly greenMin: number;
  readonly greenMax: number;
  readonly meterOff: boolean;
  readonly canDunk: boolean;
  readonly shotPoints: 2 | 3;
  readonly contestLevel: number;
  readonly shotQuality: ShotQualityLabel;
  readonly lastShotQuality: ShotQualityLabel | null;
  readonly skillCd: number;
  readonly fakeCd: number;
  readonly stealCd: number;
  readonly blockCd: number;
  readonly isFatigued: boolean;
  readonly streak: number;
  readonly takeover: number;
  readonly inTakeover: boolean;
  readonly screenActive: boolean;
  readonly lastGrade: FullCourtShotGrade | null;
  readonly gradeTimer: number;
  readonly players: readonly FullCourtPlayerState[];
  readonly ball: FullCourtBallState;
  readonly callout: FullCourtCallout | null;
  readonly northRimSeq: number;
  readonly northRimPower: number;
  readonly southRimSeq: number;
  readonly southRimPower: number;
  readonly cameraShakeSeq: number;
  readonly cameraShakePower: number;
  readonly cameraFocusDx: number;
  readonly cameraFocusDz: number;
  readonly seq: number;
}

export interface FullCourtInput {
  readonly moveX: number;
  readonly moveZ: number;
  readonly drive: boolean;
  readonly shootHeld: boolean;
  readonly passPressed: boolean;
  readonly stealPressed: boolean;
  readonly blockPressed: boolean;
  readonly switchPressed: boolean;
  readonly skillPressed?: boolean;
  readonly pumpFakePressed?: boolean;
  readonly callScreenPressed?: boolean;
  readonly iconPassSlot?: number | null;
  readonly meterOff?: boolean;
  readonly camView?: FullCourtCamView;
}

export interface FullCourtMatchResult {
  readonly winner: FullCourtTeam;
  readonly blueScore: number;
  readonly redScore: number;
  readonly format: FullCourtFormat;
  readonly mode: FullCourtMode;
  readonly mvpName: string;
  readonly mvpPoints: number;
  readonly userPoints: number;
  readonly userAssists: number;
  readonly userSteals: number;
  readonly userBlocks: number;
  readonly userRebounds: number;
}

export type FullCourtBallPack = readonly [
  FullCourtBallState["kind"], number, number, number, string | null,
  FullCourtHoopId, number, 2 | 3, FullCourtShotKind, boolean, boolean,
];
export type FullCourtPlayerPack = readonly [
  string, number, number, number, number, FullCourtPlayerAction, number, -1 | 1, number, number,
];

export interface FullCourtPackedSync {
  readonly seq: number;
  readonly fmt: FullCourtFormat;
  readonly bs: number;
  readonly rs: number;
  readonly q: number;
  readonly clk: number;
  readonly sc: number;
  readonly fin: boolean;
  readonly pt: FullCourtTeam | null;
  readonly nSeq: number;
  readonly nPow: number;
  readonly sSeq: number;
  readonly sPow: number;
  readonly shSeq: number;
  readonly shPow: number;
  readonly cSeq: number;
  readonly cTxt: string | null;
  readonly cTone: "blue" | "red" | "gold" | "green";
  readonly b: FullCourtBallPack;
  readonly p: readonly FullCourtPlayerPack[];
}
