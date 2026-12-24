import type { InputBuffer } from "@/lib/world/game-feel";

export type RacquetSport = "badminton" | "pickleball";
export type RacquetMatchMode = "practice" | "bot" | "pvp";
export type RacquetDifficulty = "casual" | "pro";
export type BadmintonFormat = "1v1" | "2v2";
export type BadmintonDoublesRole = "auto" | "front" | "back";
export type BadmintonHitQuality = "none" | "PERFECT" | "GOOD" | "STRETCHED";
export type RacquetShotKind = "drive" | "drop" | "lob" | "smash" | "set";
export type RacquetSide = "player" | "opponent";
export type RacquetStatus = "lobby" | "playing" | "finished";
export type RacquetTimingGrade = "none" | "early" | "good" | "perfect";
export type BadmintonSpiritId = "curve" | "frost" | "slam";
export type RacquetSpinKind = "flat" | "topspin" | "slice" | "curve";
export type RacquetCameraMode = "dynamic" | "broadcast" | "court-low";
export type RacquetPointOutcome = "none" | "player" | "opponent";

export type RacquetCueKind =
  | "none" | "serve" | "drive" | "drop" | "lob" | "smash" | "set" | "spike" | "jump"
  | "wall_bounce" | "dash" | "spirit" | "awaken" | "bubble" | "emote" | "popup"
  | "kitchen_fault" | "bounce" | "net" | "point_player" | "point_opponent";

export interface RacquetInput {
  moveX: number;
  moveZ: number;
  shot?: RacquetShotKind | null;
  /** 0..1 held power-swing charge level on shot release (Racket Rivals Power Swing). */
  charge?: number;
  /** Live 0..1 charge wind-up progress while holding LMB / F / mobile Swing button. */
  charging?: number;
  /** Optional court-space aim X bias (-1..1) from pointer or directional movement. */
  aimX?: number;
  /** Optional court-space aim depth bias (-1..1: -1 deep clear/lob, 0 mid drive, +1 tight drop / steep spike). */
  aimZ?: number;
}

export interface RacquetLiveFrame {
  active: boolean;
  sport: RacquetSport;
  /** Which side the local player controls ("player" = south host/solo, "opponent" = north PvP guest). */
  perspective: RacquetSide;
  cameraMode: RacquetCameraMode;
  courtCenterX: number;
  courtCenterZ: number;
  playerX: number;
  playerZ: number;
  playerVx: number;
  playerVz: number;
  opponentX: number;
  opponentZ: number;
  opponentVx: number;
  opponentVz: number;
  /** Optional 2v2 Doubles partners (active when format === "2v2"). */
  format?: BadmintonFormat;
  skillsEnabled?: boolean;
  doublesRole?: BadmintonDoublesRole;
  shuttleKph?: number;
  hitQuality?: BadmintonHitQuality;
  allyX?: number;
  allyZ?: number;
  allyVx?: number;
  allyVz?: number;
  allySwing?: number;
  allySwingKind?: RacquetShotKind;
  allyJumpY?: number;
  allySideHand?: -1 | 1;
  rival2X?: number;
  rival2Z?: number;
  rival2Vx?: number;
  rival2Vz?: number;
  rival2Swing?: number;
  rival2SwingKind?: RacquetShotKind;
  rival2JumpY?: number;
  rival2SideHand?: -1 | 1;
  ballX: number;
  ballY: number;
  ballZ: number;
  ballVx: number;
  ballVy: number;
  ballVz: number;
  targetX: number;
  targetZ: number;
  /** World-space 3D aim preview beacon on the opponent's court (Racket Rivals aim arrow). */
  playerAimX: number;
  playerAimZ: number;
  timeToLand: number;
  playerSwing: number;
  opponentSwing: number;
  playerCharge: number;
  playerJumpY: number;
  opponentJumpY: number;
  playerSwingKind: RacquetShotKind;
  opponentSwingKind: RacquetShotKind;
  playerSideHand: -1 | 1;
  opponentSideHand: -1 | 1;
  opponentWindup: number;
  /** True when shuttle is popped high via Self-Set (`E`) for a Racket Rivals Jump-Spike! */
  isSelfSet: boolean;
  setWindowTimer: number;
  /** Horizontal sliding dive-save timer (`0..0.34s`) when dashing for a wide shuttle. */
  diveSlideT: number;
  /** Crisp regenerating Racket Rivals stamina gauge (`0..100`) for jumps, dashes & charges. */
  playerStamina: number;
  /** Latest fired Spirit Ability & world-space 3D impact anchor for signature Spirit VFX. */
  lastSpiritUsed: BadmintonSpiritId | null;
  spiritFxSeq: number;
  spiritFxX: number;
  spiritFxZ: number;
  /** Increments on `[2]` Awakening activation for golden pillar burst & camera zoom-snap. */
  awakenBurstSeq: number;
  awakenBurstT: number;
  /** Court Emote (`V`) flourish timer (decays 0.85 -> 0) & trigger counter. */
  playerEmoteT: number;
  emoteSeq: number;
  /** Racket Rivals Bubble Guard (`B`) active defensive timer (0..0.85s) & cooldown (0..7s). */
  playerBubbleTimer: number;
  bubbleCooldown: number;
  inSweetSpot: boolean;
  timingGrade: RacquetTimingGrade;
  impactSeq: number;
  wallBounceSeq: number;
  bounceSeq: number;
  hitstopTimer: number;
  pointOutcome: RacquetPointOutcome;
  /** Racket Rivals Rally Tension (0..100) scaling shuttle speed & 3D trail heat. */
  tension: number;
  /** Awakening gauge (0..100) & active golden overdrive timer (seconds). */
  awakening: number;
  awakenTimer: number;
  spirit: BadmintonSpiritId;
  spiritCooldown: number;
  spiritArmed: boolean;
  dashCooldown: number;
  playerDashT: number;
  playerDashDirX: number;
  playerDashDirZ: number;
  opponentSlowTimer: number;
  spinKind: RacquetSpinKind;
  /** Pickleball Rivals overhead put-away pop-up opportunity flag. */
  popUpReady: boolean;
  phase: "serve" | "rally" | "point_pause";
  playerScore: number;
  opponentScore: number;
  targetScore: number;
  serving: RacquetSide;
  rallyCount: number;
  callout: string;
  status: RacquetStatus;
  winner: RacquetSide | null;
}

export interface RacquetNetSnapshot
  extends Omit<
    RacquetLiveFrame,
    "active" | "perspective" | "cameraMode" | "courtCenterX" | "courtCenterZ" | "inSweetSpot" | "popUpReady"
  > {
  phaseTimer: number;
  cueSeq: number;
  lastCue: RacquetCueKind;
  seq: number;
}

export interface SportSpec {
  readonly cx2d: number;
  readonly cy2d: number;
  readonly halfW: number;
  readonly wallX: number;
  readonly halfL: number;
  readonly netH: number;
  readonly dragXZ: number;
  readonly dragY: number;
  readonly gravity: number;
  readonly allowBounce: boolean;
  readonly allowWallBounce: boolean;
  readonly bounceRestitution: number;
  readonly kitchenZ: number;
  readonly strikeR: number;
  readonly lungeR: number;
  readonly speed: number;
  readonly targetScore: number;
}

// 1:1 matched to widened NW Badminton Arena (9.2m x 17.6m + glass walls @ +-5.0m) & SE Pickleball Club (9.2m x 15.6m)
export const RACQUET_SPORT_SPECS: Record<RacquetSport, SportSpec> = {
  badminton: {
    cx2d: -1350, cy2d: 290, halfW: 4.6, wallX: 4.95, halfL: 8.8, netH: 1.55,
    dragXZ: 1.38, dragY: 0.96, gravity: 7.6, allowBounce: false, allowWallBounce: true,
    bounceRestitution: 0, kitchenZ: 0, strikeR: 2.05, lungeR: 2.75, speed: 9.0, targetScore: 7,
  },
  pickleball: {
    cx2d: 4280, cy2d: 3100, halfW: 4.6, wallX: 5.5, halfL: 7.8, netH: 0.92,
    dragXZ: 0.2, dragY: 0.13, gravity: 9.8, allowBounce: true, allowWallBounce: false,
    bounceRestitution: 0.72, kitchenZ: 2.75, strikeR: 2.0, lungeR: 2.65, speed: 8.3, targetScore: 7,
  },
};

export interface BadmintonSpiritMeta {
  readonly id: BadmintonSpiritId;
  readonly name: string;
  readonly shortTag: string;
  readonly desc: string;
  readonly colorHex: string;
}

export const BADMINTON_SPIRITS: readonly BadmintonSpiritMeta[] = [
  { id: "curve", name: "Zephyr Curve", shortTag: "CURVE", desc: "Bends shuttle sharply mid-air", colorHex: "#38BDF8" },
  { id: "frost", name: "Frost Freeze", shortTag: "FROST", desc: "Chills rival speed for 2.4s", colorHex: "#818CF8" },
  { id: "slam", name: "Thunder Slam", shortTag: "SLAM", desc: "Blistering meteor smash + tension", colorHex: "#F59E0B" },
] as const;

export const RACQUET_STRIKE_COOLDOWN = 0.42;
export const RACQUET_NET_MIN_Z = 1.25;
export const RACQUET_SPIKE_COOLDOWN: Record<RacquetSport, number> = {
  badminton: 2.2,
  pickleball: 2.6,
};

export interface RacquetMatchState extends RacquetNetSnapshot {
  mode: RacquetMatchMode;
  difficulty: RacquetDifficulty;
  format: BadmintonFormat;
  skillsEnabled: boolean;
  doublesRole: BadmintonDoublesRole;
  shuttleKph: number;
  hitQuality: BadmintonHitQuality;
  allyStrikeCd: number;
  allyJumpT: number;
  rival2StrikeCd: number;
  rival2JumpT: number;
  courtCenterX: number;
  courtCenterZ: number;
  lastHitter: RacquetSide | null;
  bouncesOnSide: number;
  ballCurveX: number;
  ballMagnusY: number;
  rngState: number;
  oppMoveX: number;
  oppMoveZ: number;
  playerJumpT: number;
  opponentJumpT: number;
  playerJumpVy: number;
  playerJumpHangT: number;
  playerDashVx: number;
  playerDashVz: number;
  oppDashCooldown: number;
  playerStrikeCooldown: number;
  opponentStrikeCooldown: number;
  playerSpikeCooldown: number;
  opponentSpikeCooldown: number;
  botReactTimer: number;
  playerBuffer: InputBuffer<{ shot: RacquetShotKind; charge: number }>;
  opponentBuffer: InputBuffer<{ shot: RacquetShotKind; charge: number }>;
}

export const clampVal = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

export function predictRacquetLanding(s: RacquetMatchState, spec: SportSpec): void {
  let x = s.ballX, y = s.ballY, z = s.ballZ, vx = s.ballVx, vy = s.ballVy, vz = s.ballVz;
  const dt = 0.04, dXZ = Math.exp(-spec.dragXZ * dt), dY = Math.exp(-spec.dragY * dt);
  let elapsed = 0;
  for (let i = 0; i < 110; i += 1) {
    vx = (vx + s.ballCurveX * dt) * dXZ;
    vz *= dXZ;
    vy = vy * dY - (spec.gravity + s.ballMagnusY) * dt;
    x += vx * dt; y += vy * dt; z += vz * dt;
    elapsed += dt;
    if (spec.allowWallBounce && Math.abs(x) > spec.wallX) {
      x = Math.sign(x) * spec.wallX;
      vx = -vx * 0.94;
    }
    if (y <= 0.08) break;
  }
  s.targetX = clampVal(x, -spec.halfW - 0.6, spec.halfW + 0.6);
  s.targetZ = clampVal(z, -spec.halfL - 0.6, spec.halfL + 0.6);
  s.timeToLand = elapsed;
}

/** Analytically solves damped ballistic velocities guaranteeing net clearance at `z = 0`. */
export function solveRacquetArc(
  s: RacquetMatchState, spec: SportSpec, aimX: number, aimZ: number, baseFlightT: number, minNetClearY: number,
): void {
  const totalDz = Math.abs(aimZ - s.ballZ);
  const netFrac = totalDz > 0.1 ? clampVal(Math.abs(s.ballZ) / totalDz, 0.12, 0.9) : 0.5;
  const effG = spec.gravity + s.ballMagnusY;
  let t = baseFlightT, vx = 0, vy = 0, vz = 0;

  for (let attempt = 0; attempt < 14; attempt += 1) {
    const expXZ = Math.exp(-spec.dragXZ * t);
    const fXZ = spec.dragXZ > 0.01 ? (1 - expXZ) / spec.dragXZ : t;
    const fY = spec.dragY > 0.01 ? (1 - Math.exp(-spec.dragY * t)) / spec.dragY : t;
    const gDrop = spec.dragY > 0.01 ? (effG / spec.dragY) * (t - fY) : 0.5 * effG * t * t;
    const curveShift = 0.5 * s.ballCurveX * t * t * 0.65;
    vx = (aimX - curveShift - s.ballX) / Math.max(0.18, fXZ);
    vz = (aimZ - s.ballZ) / Math.max(0.18, fXZ);
    vy = (0.08 - s.ballY + gDrop) / Math.max(0.18, fY);

    const tNet = spec.dragXZ > 0.01
      ? -Math.log(Math.max(0.04, 1 - netFrac * (1 - expXZ))) / spec.dragXZ
      : netFrac * t;
    const fYNet = spec.dragY > 0.01 ? (1 - Math.exp(-spec.dragY * tNet)) / spec.dragY : tNet;
    const gDropNet = spec.dragY > 0.01 ? (effG / spec.dragY) * (tNet - fYNet) : 0.5 * effG * tNet * tNet;
    if (s.ballY + vy * fYNet - gDropNet >= minNetClearY) break;
    t += 0.11;
  }
  s.ballVx = vx; s.ballVy = vy; s.ballVz = vz;
  predictRacquetLanding(s, spec);
}

export function isRacquetInSweetSpot(s: RacquetMatchState, spec: SportSpec, side: RacquetSide): boolean {
  if (s.phase !== "rally" || s.lastHitter === side) return false;
  if (side === "player" ? s.ballZ <= 0 : s.ballZ >= 0) return false;
  const dx = s.ballX - (side === "player" ? s.playerX : s.opponentX);
  const dz = s.ballZ - (side === "player" ? s.playerZ : s.opponentZ);
  return dx * dx + dz * dz <= spec.strikeR * spec.strikeR && s.ballY <= 2.95;
}

export function snapshotRacquetFrame(
  state: RacquetMatchState,
  out?: RacquetLiveFrame,
  perspective: RacquetSide = "player",
  cameraMode: RacquetCameraMode = "dynamic",
): RacquetLiveFrame {
  const t = out ?? ({} as RacquetLiveFrame);
  const cx = state.courtCenterX, cz = state.courtCenterZ;
  const spec = RACQUET_SPORT_SPECS[state.sport];
  t.active = true; t.sport = state.sport; t.perspective = perspective; t.cameraMode = cameraMode;
  t.courtCenterX = cx; t.courtCenterZ = cz;
  t.playerX = cx + state.playerX; t.playerZ = cz + state.playerZ;
  t.playerVx = state.playerVx; t.playerVz = state.playerVz;
  t.opponentX = cx + state.opponentX; t.opponentZ = cz + state.opponentZ;
  t.opponentVx = state.opponentVx; t.opponentVz = state.opponentVz;
  t.format = state.format; t.skillsEnabled = state.skillsEnabled; t.doublesRole = state.doublesRole;
  t.shuttleKph = state.shuttleKph; t.hitQuality = state.hitQuality;
  if (state.format === "2v2") {
    t.allyX = cx + (state.allyX ?? -2.1); t.allyZ = cz + (state.allyZ ?? 4.4);
    t.allyVx = state.allyVx ?? 0; t.allyVz = state.allyVz ?? 0;
    t.allySwing = state.allySwing ?? 0; t.allySwingKind = state.allySwingKind ?? "drive";
    t.allyJumpY = state.allyJumpY ?? 0; t.allySideHand = state.allySideHand ?? 1;
    t.rival2X = cx + (state.rival2X ?? 2.1); t.rival2Z = cz + (state.rival2Z ?? -4.4);
    t.rival2Vx = state.rival2Vx ?? 0; t.rival2Vz = state.rival2Vz ?? 0;
    t.rival2Swing = state.rival2Swing ?? 0; t.rival2SwingKind = state.rival2SwingKind ?? "drive";
    t.rival2JumpY = state.rival2JumpY ?? 0; t.rival2SideHand = state.rival2SideHand ?? 1;
  }
  t.ballX = cx + state.ballX; t.ballY = state.ballY; t.ballZ = cz + state.ballZ;
  t.ballVx = state.ballVx; t.ballVy = state.ballVy; t.ballVz = state.ballVz;
  t.targetX = cx + state.targetX; t.targetZ = cz + state.targetZ;
  t.playerAimX = cx + state.playerAimX; t.playerAimZ = cz + state.playerAimZ;
  t.timeToLand = state.timeToLand;
  t.playerSwing = state.playerSwing; t.opponentSwing = state.opponentSwing;
  t.playerCharge = state.playerCharge;
  t.playerJumpY = state.playerJumpY; t.opponentJumpY = state.opponentJumpY;
  t.playerSwingKind = state.playerSwingKind; t.opponentSwingKind = state.opponentSwingKind;
  t.playerSideHand = state.playerSideHand; t.opponentSideHand = state.opponentSideHand;
  t.opponentWindup = state.opponentWindup;
  t.isSelfSet = state.isSelfSet;
  t.setWindowTimer = state.setWindowTimer;
  t.diveSlideT = state.diveSlideT;
  t.playerStamina = state.playerStamina;
  t.lastSpiritUsed = state.lastSpiritUsed;
  t.spiritFxSeq = state.spiritFxSeq;
  t.spiritFxX = cx + state.spiritFxX;
  t.spiritFxZ = cz + state.spiritFxZ;
  t.awakenBurstSeq = state.awakenBurstSeq;
  t.awakenBurstT = state.awakenBurstT;
  t.playerEmoteT = state.playerEmoteT;
  t.emoteSeq = state.emoteSeq;
  t.playerBubbleTimer = state.playerBubbleTimer;
  t.bubbleCooldown = state.bubbleCooldown;
  t.inSweetSpot = isRacquetInSweetSpot(state, spec, perspective);
  t.timingGrade = state.timingGrade; t.impactSeq = state.impactSeq;
  t.wallBounceSeq = state.wallBounceSeq; t.bounceSeq = state.bounceSeq;
  t.hitstopTimer = state.hitstopTimer; t.pointOutcome = state.pointOutcome;
  t.tension = state.tension; t.awakening = state.awakening; t.awakenTimer = state.awakenTimer;
  t.spirit = state.spirit; t.spiritCooldown = state.spiritCooldown; t.spiritArmed = state.spiritArmed;
  t.dashCooldown = state.dashCooldown; t.playerDashT = state.playerDashT;
  t.playerDashDirX = state.playerDashDirX; t.playerDashDirZ = state.playerDashDirZ;
  t.opponentSlowTimer = state.opponentSlowTimer; t.spinKind = state.spinKind;
  t.popUpReady =
    state.sport === "pickleball" &&
    state.phase === "rally" &&
    state.lastHitter !== perspective &&
    state.ballY >= 1.35 &&
    (perspective === "player" ? state.ballZ > spec.kitchenZ : state.ballZ < -spec.kitchenZ);
  t.phase = state.phase;
  t.playerScore = state.playerScore; t.opponentScore = state.opponentScore;
  t.targetScore = state.targetScore; t.serving = state.serving;
  t.rallyCount = state.rallyCount; t.callout = state.callout;
  t.status = state.status; t.winner = state.winner;
  return t;
}

export function exportRacquetNetSnapshot(s: RacquetMatchState): RacquetNetSnapshot {
  return {
    sport: s.sport, status: s.status, winner: s.winner, phase: s.phase, phaseTimer: s.phaseTimer,
    playerX: s.playerX, playerZ: s.playerZ, playerVx: s.playerVx, playerVz: s.playerVz,
    opponentX: s.opponentX, opponentZ: s.opponentZ, opponentVx: s.opponentVx, opponentVz: s.opponentVz,
    ballX: s.ballX, ballY: s.ballY, ballZ: s.ballZ, ballVx: s.ballVx, ballVy: s.ballVy, ballVz: s.ballVz,
    targetX: s.targetX, targetZ: s.targetZ, playerAimX: s.playerAimX, playerAimZ: s.playerAimZ, timeToLand: s.timeToLand,
    playerSwing: s.playerSwing, opponentSwing: s.opponentSwing, playerCharge: s.playerCharge,
    playerJumpY: s.playerJumpY, opponentJumpY: s.opponentJumpY,
    playerSwingKind: s.playerSwingKind, opponentSwingKind: s.opponentSwingKind,
    playerSideHand: s.playerSideHand, opponentSideHand: s.opponentSideHand, opponentWindup: s.opponentWindup,
    isSelfSet: s.isSelfSet, setWindowTimer: s.setWindowTimer, diveSlideT: s.diveSlideT, playerStamina: s.playerStamina,
    lastSpiritUsed: s.lastSpiritUsed, spiritFxSeq: s.spiritFxSeq, spiritFxX: s.spiritFxX, spiritFxZ: s.spiritFxZ,
    awakenBurstSeq: s.awakenBurstSeq, awakenBurstT: s.awakenBurstT,
    playerEmoteT: s.playerEmoteT, emoteSeq: s.emoteSeq,
    playerBubbleTimer: s.playerBubbleTimer, bubbleCooldown: s.bubbleCooldown,
    timingGrade: s.timingGrade, impactSeq: s.impactSeq, wallBounceSeq: s.wallBounceSeq, bounceSeq: s.bounceSeq,
    hitstopTimer: s.hitstopTimer, pointOutcome: s.pointOutcome,
    tension: s.tension, awakening: s.awakening, awakenTimer: s.awakenTimer,
    spirit: s.spirit, spiritCooldown: s.spiritCooldown, spiritArmed: s.spiritArmed,
    dashCooldown: s.dashCooldown, playerDashT: s.playerDashT,
    playerDashDirX: s.playerDashDirX, playerDashDirZ: s.playerDashDirZ,
    opponentSlowTimer: s.opponentSlowTimer, spinKind: s.spinKind,
    playerScore: s.playerScore, opponentScore: s.opponentScore, targetScore: s.targetScore,
    serving: s.serving, rallyCount: s.rallyCount, callout: s.callout,
    cueSeq: s.cueSeq, lastCue: s.lastCue, seq: s.seq,
  };
}

export function applyRacquetNetSnapshot(s: RacquetMatchState, n: RacquetNetSnapshot): void {
  Object.assign(s, n);
}
