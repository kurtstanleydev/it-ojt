import { createInputBuffer, type InputBuffer } from "@/lib/world/game-feel";
import { to3dX, to3dZ } from "@/lib/world/studio/room-types";

export type RacquetSport = "badminton" | "pickleball";
export type RacquetMatchMode = "practice" | "bot" | "pvp";
export type RacquetDifficulty = "casual" | "pro";
export type RacquetShotKind = "drive" | "drop" | "lob" | "smash";
export type RacquetSide = "player" | "opponent";
export type RacquetStatus = "lobby" | "playing" | "finished";
export type RacquetTimingGrade = "none" | "early" | "good" | "perfect";
export type RacquetCueKind =
  | "none" | "serve" | "drive" | "drop" | "lob" | "smash"
  | "kitchen_fault" | "bounce" | "net" | "point_player" | "point_opponent";

export interface RacquetInput {
  moveX: number;
  moveZ: number;
  shot?: RacquetShotKind | null;
}

export interface RacquetLiveFrame {
  active: boolean;
  sport: RacquetSport;
  /** Which side the local player controls ("player" = south host/solo, "opponent" = north PvP guest). */
  perspective: RacquetSide;
  courtCenterX: number;
  courtCenterZ: number;
  playerX: number;
  playerZ: number;
  opponentX: number;
  opponentZ: number;
  ballX: number;
  ballY: number;
  ballZ: number;
  ballVx: number;
  ballVy: number;
  ballVz: number;
  targetX: number;
  targetZ: number;
  playerSwing: number;
  opponentSwing: number;
  playerJumpY: number;
  opponentJumpY: number;
  playerSwingKind: RacquetShotKind;
  opponentSwingKind: RacquetShotKind;
  playerSideHand: -1 | 1;
  inSweetSpot: boolean;
  timingGrade: RacquetTimingGrade;
  impactSeq: number;
  playerScore: number;
  opponentScore: number;
  targetScore: number;
  serving: RacquetSide;
  rallyCount: number;
  callout: string;
  status: RacquetStatus;
  winner: RacquetSide | null;
}

export interface RacquetNetSnapshot extends Omit<RacquetLiveFrame, "active" | "perspective" | "courtCenterX" | "courtCenterZ" | "inSweetSpot"> {
  phase: "serve" | "rally" | "point_pause";
  phaseTimer: number;
  cueSeq: number;
  lastCue: RacquetCueKind;
  seq: number;
}

interface SportSpec {
  readonly cx2d: number; readonly cy2d: number; readonly halfW: number; readonly halfL: number;
  readonly netH: number; readonly dragXZ: number; readonly dragY: number; readonly gravity: number;
  readonly allowBounce: boolean; readonly bounceRestitution: number; readonly kitchenZ: number;
  readonly strikeR: number; readonly lungeR: number; readonly speed: number; readonly targetScore: number;
}

// 1:1 matched to widened NW Badminton Arena (9.2m x 17.6m) & SE Pickleball Club (9.2m x 15.6m)
const SPECS: Record<RacquetSport, SportSpec> = {
  badminton: {
    cx2d: -1350, cy2d: 290, halfW: 4.6, halfL: 8.8, netH: 1.55,
    dragXZ: 1.22, dragY: 0.96, gravity: 7.5, allowBounce: false, bounceRestitution: 0,
    kitchenZ: 0, strikeR: 2.35, lungeR: 3.15, speed: 8.6, targetScore: 7,
  },
  pickleball: {
    cx2d: 4280, cy2d: 3100, halfW: 4.6, halfL: 7.8, netH: 0.92,
    dragXZ: 0.2, dragY: 0.13, gravity: 9.8, allowBounce: true, bounceRestitution: 0.7,
    kitchenZ: 2.75, strikeR: 2.25, lungeR: 2.95, speed: 8.0, targetScore: 7,
  },
};

export interface RacquetMatchState extends RacquetNetSnapshot {
  mode: RacquetMatchMode;
  difficulty: RacquetDifficulty;
  courtCenterX: number;
  courtCenterZ: number;
  lastHitter: RacquetSide | null;
  bouncesOnSide: number;
  rngState: number;
  oppMoveX: number;
  oppMoveZ: number;
  playerJumpT: number;
  opponentJumpT: number;
  playerBuffer: InputBuffer<RacquetShotKind>;
  opponentBuffer: InputBuffer<RacquetShotKind>;
}

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

function nextRand(s: RacquetMatchState): number {
  let x = s.rngState | 0;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  s.rngState = x || 0x2f6e2b1;
  return ((x >>> 0) % 10000) / 10000;
}

function predictLanding(s: RacquetMatchState, spec: SportSpec): void {
  let x = s.ballX, y = s.ballY, z = s.ballZ, vx = s.ballVx, vy = s.ballVy, vz = s.ballVz;
  const dt = 0.04, dXZ = Math.exp(-spec.dragXZ * dt), dY = Math.exp(-spec.dragY * dt);
  for (let i = 0; i < 110; i += 1) {
    vx *= dXZ; vz *= dXZ; vy = vy * dY - spec.gravity * dt;
    x += vx * dt; y += vy * dt; z += vz * dt;
    if (y <= 0.08) break;
  }
  s.targetX = clamp(x, -spec.halfW - 0.8, spec.halfW + 0.8);
  s.targetZ = clamp(z, -spec.halfL - 0.8, spec.halfL + 0.8);
}

function resetForServe(s: RacquetMatchState, spec: SportSpec): void {
  const sz = spec.halfL * 0.62, pS = s.serving === "player";
  s.playerX = 0; s.playerZ = sz; s.opponentX = 0; s.opponentZ = -sz;
  s.bouncesOnSide = 0; s.rallyCount = 0; s.lastHitter = null; s.phase = "serve";
  s.phaseTimer = !pS && s.mode !== "pvp" ? 0.62 : 0;
  s.playerJumpT = 0; s.opponentJumpT = 0; s.playerJumpY = 0; s.opponentJumpY = 0;
  s.timingGrade = "none";
  s.ballVx = 0; s.ballVy = 0; s.ballVz = 0;
  s.ballX = pS ? 0.36 : -0.36; s.ballY = 1.18; s.ballZ = pS ? sz - 0.3 : -sz + 0.3;
  s.targetX = 0; s.targetZ = pS ? -spec.halfL * 0.45 : spec.halfL * 0.45;
}

export function createRacquetMatch(
  sport: RacquetSport, mode: RacquetMatchMode, difficulty: RacquetDifficulty = "casual",
): RacquetMatchState {
  const spec = SPECS[sport];
  const s: RacquetMatchState = {
    sport, mode, difficulty,
    courtCenterX: to3dX(spec.cx2d), courtCenterZ: to3dZ(spec.cy2d),
    status: mode === "pvp" ? "lobby" : "playing", winner: null, phase: "serve", phaseTimer: 0,
    playerX: 0, playerZ: spec.halfL * 0.62, opponentX: 0, opponentZ: -spec.halfL * 0.62,
    ballX: 0.36, ballY: 1.18, ballZ: spec.halfL * 0.62 - 0.3,
    ballVx: 0, ballVy: 0, ballVz: 0, targetX: 0, targetZ: -spec.halfL * 0.45,
    playerSwing: 0, opponentSwing: 0, playerJumpY: 0, opponentJumpY: 0,
    playerSwingKind: "drive", opponentSwingKind: "drive", playerSideHand: 1,
    timingGrade: "none", impactSeq: 0, playerJumpT: 0, opponentJumpT: 0,
    playerScore: 0, opponentScore: 0,
    targetScore: mode === "practice" ? 99 : spec.targetScore,
    serving: "player", lastHitter: null, bouncesOnSide: 0, rallyCount: 0,
    callout: mode === "pvp" ? "Waiting for opponent..." : "Tap any shot to serve",
    cueSeq: 0, lastCue: "none", seq: 1,
    rngState: sport === "badminton" ? 0x51a9c3 : 0x7b42d9, oppMoveX: 0, oppMoveZ: 0,
    playerBuffer: createInputBuffer<RacquetShotKind>(200),
    opponentBuffer: createInputBuffer<RacquetShotKind>(200),
  };
  resetForServe(s, spec);
  return s;
}

function setCue(s: RacquetMatchState, cue: RacquetCueKind, callout: string): void {
  s.lastCue = cue; s.cueSeq += 1; s.callout = callout;
}

/** Analytically solves damped ballistic velocities guaranteeing net clearance at `z = 0`. */
function solveArc(
  s: RacquetMatchState, spec: SportSpec, aimX: number, aimZ: number, baseFlightT: number, minNetClearY: number,
): void {
  const totalDz = Math.abs(aimZ - s.ballZ);
  const netFrac = totalDz > 0.1 ? clamp(Math.abs(s.ballZ) / totalDz, 0.12, 0.9) : 0.5;
  let t = baseFlightT, vx = 0, vy = 0, vz = 0;

  for (let attempt = 0; attempt < 14; attempt += 1) {
    const expXZ = Math.exp(-spec.dragXZ * t);
    const fXZ = spec.dragXZ > 0.01 ? (1 - expXZ) / spec.dragXZ : t;
    const fY = spec.dragY > 0.01 ? (1 - Math.exp(-spec.dragY * t)) / spec.dragY : t;
    const gDrop = spec.dragY > 0.01 ? (spec.gravity / spec.dragY) * (t - fY) : 0.5 * spec.gravity * t * t;
    vx = (aimX - s.ballX) / Math.max(0.18, fXZ);
    vz = (aimZ - s.ballZ) / Math.max(0.18, fXZ);
    vy = (0.08 - s.ballY + gDrop) / Math.max(0.18, fY);

    const tNet = spec.dragXZ > 0.01
      ? -Math.log(Math.max(0.04, 1 - netFrac * (1 - expXZ))) / spec.dragXZ
      : netFrac * t;
    const fYNet = spec.dragY > 0.01 ? (1 - Math.exp(-spec.dragY * tNet)) / spec.dragY : tNet;
    const gDropNet = spec.dragY > 0.01 ? (spec.gravity / spec.dragY) * (tNet - fYNet) : 0.5 * spec.gravity * tNet * tNet;
    if (s.ballY + vy * fYNet - gDropNet >= minNetClearY) break;
    t += 0.12;
  }
  s.ballVx = vx; s.ballVy = vy; s.ballVz = vz;
  predictLanding(s, spec);
}

function executeStrike(
  s: RacquetMatchState, side: RacquetSide, reqShot: RacquetShotKind, aimBiasX: number, isServe: boolean,
): void {
  const spec = SPECS[s.sport], isBadminton = s.sport === "badminton";
  let shot = reqShot, kitchenFault = false;
  const strikerX = side === "player" ? s.playerX : s.opponentX;
  const strikerZ = side === "player" ? s.playerZ : s.opponentZ;
  if (!isServe && !isBadminton && (shot === "smash" || shot === "drive") && Math.abs(strikerZ) <= spec.kitchenZ && s.bouncesOnSide === 0) {
    shot = "drop"; kitchenFault = true;
  }

  // Evaluate sweet-spot timing grade & lunge assist for satisfying, responsive strikes!
  const hitDist = Math.hypot(s.ballX - strikerX, s.ballZ - strikerZ);
  let grade: RacquetTimingGrade = "good";
  if (!isServe && hitDist <= spec.strikeR * 0.62 && s.ballY >= 0.45 && s.ballY <= 2.45) grade = "perfect";
  else if (!isServe && hitDist > spec.strikeR) {
    grade = "early";
    // Auto-lunge step cleanly toward the shuttle/ball on reach hits
    const step = 0.55;
    if (side === "player") {
      s.playerX = clamp(s.playerX + (s.ballX - s.playerX) * step, -spec.halfW - 0.5, spec.halfW + 0.5);
      s.playerZ = clamp(s.playerZ + (s.ballZ - s.playerZ) * step, 0.72, spec.halfL + 0.6);
    } else {
      s.opponentX = clamp(s.opponentX + (s.ballX - s.opponentX) * step, -spec.halfW - 0.5, spec.halfW + 0.5);
      s.opponentZ = clamp(s.opponentZ + (s.ballZ - s.opponentZ) * step, -spec.halfL - 0.6, -0.72);
    }
  }
  s.timingGrade = grade;

  const sign = side === "player" ? -1 : 1;
  const spread = grade === "perfect" ? 0.25 : 0.65;
  const directedX = Math.abs(aimBiasX) > 0.12 ? aimBiasX * spec.halfW * 0.86 : (nextRand(s) - 0.5) * spec.halfW * 1.1;
  const aimX = clamp(directedX + (nextRand(s) - 0.5) * spread, -spec.halfW + 0.38, spec.halfW - 0.38);

  const speedScale = grade === "perfect" ? 0.88 : 1.0;
  let aimZ = sign * spec.halfL * 0.64;
  let flightT = (isBadminton ? 1.04 : 0.86) * speedScale;
  let minNetClearY = spec.netH + 0.28;

  if (isServe) {
    aimZ = sign * spec.halfL * 0.56;
    flightT = isBadminton ? 1.16 : 0.96;
    minNetClearY = spec.netH + 0.36;
  } else if (shot === "drop") {
    aimZ = sign * (isBadminton ? 2.15 : spec.kitchenZ * 0.82);
    flightT = (isBadminton ? 0.92 : 0.8) * speedScale;
    minNetClearY = spec.netH + 0.16;
  } else if (shot === "lob") {
    aimZ = sign * spec.halfL * 0.88;
    flightT = isBadminton ? 1.62 : 1.38;
    minNetClearY = spec.netH + 1.35;
  } else if (shot === "smash") {
    aimZ = sign * spec.halfL * 0.56;
    flightT = (isBadminton ? 0.5 : 0.52) * speedScale;
    minNetClearY = spec.netH + 0.16;
  }

  if (isServe) s.ballY = Math.max(s.ballY, 1.18);
  else if (shot === "smash") {
    s.ballY = Math.max(s.ballY, isBadminton ? 2.25 : 1.62);
    if (side === "player") {
      s.playerJumpT = 0.86;
      s.playerJumpY = Math.sin(s.playerJumpT * Math.PI) * 0.72;
    } else {
      s.opponentJumpT = 0.86;
      s.opponentJumpY = Math.sin(s.opponentJumpT * Math.PI) * 0.72;
    }
  } else s.ballY = Math.max(s.ballY, 0.78);

  solveArc(s, spec, aimX, aimZ, flightT, minNetClearY);
  s.lastHitter = side; s.bouncesOnSide = 0; s.phase = "rally"; s.rallyCount += 1;
  if (side === "player") {
    s.playerSwing = 1; s.playerSwingKind = shot;
    s.playerSideHand = s.ballX >= s.playerX - 0.15 ? 1 : -1;
  } else {
    s.opponentSwing = 1; s.opponentSwingKind = shot;
  }
  if (shot === "smash" || grade === "perfect") s.impactSeq += 1;

  const cue: RacquetCueKind = kitchenFault ? "kitchen_fault" : isServe ? "serve" : shot;
  const callout = kitchenFault ? "Kitchen fault!"
    : isServe ? "Play!"
      : shot === "smash" ? (grade === "perfect" ? "PERFECT SMASH!" : "SMASH!")
        : grade === "perfect" ? "PERFECT!"
          : shot === "drop" ? (isBadminton ? "Tight drop!" : "Soft dink!")
            : shot === "lob" ? "Deep clear!" : "";
  setCue(s, cue, callout);
  s.seq += 1;
}

function awardPoint(s: RacquetMatchState, winner: RacquetSide, reason: string): void {
  if (s.mode === "practice") {
    s.serving = "player"; s.phase = "point_pause"; s.phaseTimer = 0.85;
    setCue(s, "point_player", `${reason} · Rally ${s.rallyCount}`); s.seq += 1;
    return;
  }
  if (winner === "player") s.playerScore += 1; else s.opponentScore += 1;
  s.serving = winner; s.phase = "point_pause";
  const cue: RacquetCueKind = winner === "player" ? "point_player" : "point_opponent";
  if ((winner === "player" ? s.playerScore : s.opponentScore) >= s.targetScore) {
    s.status = "finished"; s.winner = winner; s.phaseTimer = 0;
    setCue(s, cue, winner === "player" ? "Match point won!" : "Opponent wins match!");
  } else {
    s.phaseTimer = 1.05; setCue(s, cue, reason);
  }
  s.seq += 1;
}

function canStrike(s: RacquetMatchState, spec: SportSpec, side: RacquetSide, allowLunge = true): boolean {
  if (s.phase !== "rally" || s.lastHitter === side) return false;
  if (side === "player" ? s.ballZ <= -0.45 : s.ballZ >= 0.45) return false;
  const dx = s.ballX - (side === "player" ? s.playerX : s.opponentX);
  const dz = s.ballZ - (side === "player" ? s.playerZ : s.opponentZ);
  const r = allowLunge ? spec.lungeR : spec.strikeR;
  return dx * dx + dz * dz <= r * r && s.ballY <= 3.3;
}

function isInSweetSpot(s: RacquetMatchState, spec: SportSpec, side: RacquetSide): boolean {
  if (s.phase !== "rally" || s.lastHitter === side) return false;
  if (side === "player" ? s.ballZ <= 0 : s.ballZ >= 0) return false;
  const dx = s.ballX - (side === "player" ? s.playerX : s.opponentX);
  const dz = s.ballZ - (side === "player" ? s.playerZ : s.opponentZ);
  return dx * dx + dz * dz <= spec.strikeR * spec.strikeR && s.ballY <= 2.9;
}

export function triggerRacquetShot(
  state: RacquetMatchState, shotKind: RacquetShotKind, nowMs: number, side: RacquetSide = "player",
): RacquetMatchState {
  if (state.status !== "playing") return state;
  const buf = side === "player" ? state.playerBuffer : state.opponentBuffer;
  buf.queue(shotKind, nowMs);
  if (state.phase === "serve" && state.serving === side) {
    const consumed = buf.consume(nowMs);
    if (consumed) executeStrike(state, side, consumed, 0, true);
  }
  return state;
}

function stepBotAi(s: RacquetMatchState, spec: SportSpec, dt: number): void {
  const isPro = s.difficulty === "pro";
  const botSpeed = s.mode === "practice" ? 7.6 : isPro ? 7.2 : 5.2;
  const incoming = s.phase === "rally" && s.lastHitter === "player";
  const dx = (incoming ? clamp(s.targetX, -spec.halfW, spec.halfW) : 0) - s.opponentX;
  const dz = (incoming ? clamp(s.targetZ, -spec.halfL, -0.95) : -spec.halfL * 0.5) - s.opponentZ;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.08) {
    const step = Math.min(dist, botSpeed * dt);
    s.opponentX += (dx / dist) * step; s.opponentZ += (dz / dist) * step;
  }
  if (s.phase === "serve" && s.serving === "opponent") {
    s.phaseTimer -= dt;
    if (s.phaseTimer <= 0) executeStrike(s, "opponent", "drive", (nextRand(s) - 0.5) * 1.1, true);
    return;
  }
  if (!canStrike(s, spec, "opponent", false)) return;
  const miss = s.mode === "practice" ? 0 : isPro ? 0.04 : 0.13;
  if (s.rallyCount > 2 && nextRand(s) < miss) return;
  let pick: RacquetShotKind = "drive";
  if (s.mode === "practice") pick = nextRand(s) < 0.25 ? "lob" : "drive";
  else if (s.ballY > 1.55 && (s.sport === "badminton" || Math.abs(s.opponentZ) > spec.kitchenZ)) {
    pick = isPro && nextRand(s) < 0.58 ? "smash" : "drive";
  } else if (s.playerZ > spec.halfL * 0.62 && nextRand(s) < 0.42) pick = "drop";
  else if (s.playerZ < spec.halfL * 0.36 && nextRand(s) < 0.45) pick = "lob";
  const bias = s.mode === "practice" ? (nextRand(s) - 0.5) * 0.65 : s.playerX > 0 ? -0.78 : 0.78;
  executeStrike(s, "opponent", pick, bias, false);
}

export function stepRacquetMatch(
  state: RacquetMatchState, input: RacquetInput, dt: number, nowMs: number,
): RacquetMatchState {
  const safeDt = clamp(dt, 0.001, 0.05), spec = SPECS[state.sport];
  state.playerSwing = Math.max(0, state.playerSwing - safeDt * 3.8);
  state.opponentSwing = Math.max(0, state.opponentSwing - safeDt * 3.8);
  state.playerJumpT = Math.max(0, state.playerJumpT - safeDt * 2.5);
  state.opponentJumpT = Math.max(0, state.opponentJumpT - safeDt * 2.5);
  state.playerJumpY = state.playerJumpT > 0 ? Math.sin(state.playerJumpT * Math.PI) * 0.72 : 0;
  state.opponentJumpY = state.opponentJumpT > 0 ? Math.sin(state.opponentJumpT * Math.PI) * 0.72 : 0;
  if (state.status !== "playing") return state;
  if (input.shot) triggerRacquetShot(state, input.shot, nowMs, "player");

  const pLen = Math.hypot(input.moveX, input.moveZ);
  const nx = pLen > 1 ? input.moveX / pLen : input.moveX;
  const nz = pLen > 1 ? input.moveZ / pLen : input.moveZ;
  state.playerX = clamp(state.playerX + nx * spec.speed * safeDt, -spec.halfW - 0.55, spec.halfW + 0.55);
  state.playerZ = clamp(state.playerZ + nz * spec.speed * safeDt, 0.72, spec.halfL + 0.65);

  if (state.mode === "pvp") {
    const oLen = Math.hypot(state.oppMoveX, state.oppMoveZ);
    const ox = oLen > 1 ? state.oppMoveX / oLen : state.oppMoveX;
    const oz = oLen > 1 ? state.oppMoveZ / oLen : state.oppMoveZ;
    state.opponentX = clamp(state.opponentX + ox * spec.speed * safeDt, -spec.halfW - 0.55, spec.halfW + 0.55);
    state.opponentZ = clamp(state.opponentZ + oz * spec.speed * safeDt, -spec.halfL - 0.65, -0.72);
  } else stepBotAi(state, spec, safeDt);

  if (state.phase === "point_pause") {
    state.phaseTimer -= safeDt;
    if (state.phaseTimer <= 0) {
      resetForServe(state, spec);
      state.callout = state.serving === "player" ? "Your serve" : "Opponent serve";
    }
    return state;
  }
  if (state.phase === "serve") {
    const pS = state.serving === "player";
    state.ballX = (pS ? state.playerX : state.opponentX) + (pS ? 0.36 : -0.36);
    state.ballY = 1.18;
    state.ballZ = (pS ? state.playerZ : state.opponentZ) + (pS ? -0.3 : 0.3);
    return state;
  }

  if (canStrike(state, spec, "player")) {
    const q = state.playerBuffer.consume(nowMs);
    if (q) executeStrike(state, "player", q, nx, false);
  }
  if (state.mode === "pvp" && canStrike(state, spec, "opponent")) {
    const q = state.opponentBuffer.consume(nowMs);
    if (q) executeStrike(state, "opponent", q, state.oppMoveX, false);
  }

  const prevZ = state.ballZ;
  const dXZ = Math.exp(-spec.dragXZ * safeDt), dY = Math.exp(-spec.dragY * safeDt);
  state.ballVx *= dXZ; state.ballVz *= dXZ;
  state.ballVy = state.ballVy * dY - spec.gravity * safeDt;
  state.ballX += state.ballVx * safeDt; state.ballY += state.ballVy * safeDt; state.ballZ += state.ballVz * safeDt;

  if (((prevZ > 0 && state.ballZ <= 0) || (prevZ < 0 && state.ballZ >= 0)) && state.ballY < spec.netH - 0.08) {
    state.ballVx *= 0.1; state.ballVz *= -0.15;
    setCue(state, "net", "Net fault!");
    awardPoint(state, state.lastHitter === "player" ? "opponent" : "player", "Net fault!");
    return state;
  }

  if (state.ballY <= 0.08) {
    state.ballY = 0.08;
    const inBounds = Math.abs(state.ballX) <= spec.halfW + 0.15 && Math.abs(state.ballZ) <= spec.halfL + 0.15;
    const onPlayerHalf = state.ballZ >= 0;
    if (!spec.allowBounce) {
      if (!inBounds) awardPoint(state, state.lastHitter === "player" ? "opponent" : "player", "Out!");
      else awardPoint(state, onPlayerHalf ? "opponent" : "player", onPlayerHalf ? "Opponent point!" : "Nice point!");
      return state;
    }
    state.bouncesOnSide += 1;
    if (state.bouncesOnSide === 1) {
      if (!inBounds) { awardPoint(state, state.lastHitter === "player" ? "opponent" : "player", "Out!"); return state; }
      state.ballVy = Math.abs(state.ballVy) * spec.bounceRestitution;
      state.ballVx *= 0.86; state.ballVz *= 0.86;
      predictLanding(state, spec); setCue(state, "bounce", state.callout);
      return state;
    }
    awardPoint(state, onPlayerHalf ? "opponent" : "player", "Double bounce!");
  }
  return state;
}

export function snapshotRacquetFrame(
  state: RacquetMatchState, out?: RacquetLiveFrame, perspective: RacquetSide = "player",
): RacquetLiveFrame {
  const t = out ?? ({} as RacquetLiveFrame);
  const cx = state.courtCenterX, cz = state.courtCenterZ;
  const spec = SPECS[state.sport];
  t.active = true; t.sport = state.sport; t.perspective = perspective;
  t.courtCenterX = cx; t.courtCenterZ = cz;
  t.playerX = cx + state.playerX; t.playerZ = cz + state.playerZ;
  t.opponentX = cx + state.opponentX; t.opponentZ = cz + state.opponentZ;
  t.ballX = cx + state.ballX; t.ballY = state.ballY; t.ballZ = cz + state.ballZ;
  t.ballVx = state.ballVx; t.ballVy = state.ballVy; t.ballVz = state.ballVz;
  t.targetX = cx + state.targetX; t.targetZ = cz + state.targetZ;
  t.playerSwing = state.playerSwing; t.opponentSwing = state.opponentSwing;
  t.playerJumpY = state.playerJumpY; t.opponentJumpY = state.opponentJumpY;
  t.playerSwingKind = state.playerSwingKind; t.opponentSwingKind = state.opponentSwingKind;
  t.playerSideHand = state.playerSideHand;
  t.inSweetSpot = isInSweetSpot(state, spec, perspective);
  t.timingGrade = state.timingGrade; t.impactSeq = state.impactSeq;
  t.playerScore = state.playerScore; t.opponentScore = state.opponentScore;
  t.targetScore = state.targetScore; t.serving = state.serving;
  t.rallyCount = state.rallyCount; t.callout = state.callout;
  t.status = state.status; t.winner = state.winner;
  return t;
}

export function exportRacquetNetSnapshot(s: RacquetMatchState): RacquetNetSnapshot {
  return {
    sport: s.sport, status: s.status, winner: s.winner, phase: s.phase, phaseTimer: s.phaseTimer,
    playerX: s.playerX, playerZ: s.playerZ, opponentX: s.opponentX, opponentZ: s.opponentZ,
    ballX: s.ballX, ballY: s.ballY, ballZ: s.ballZ, ballVx: s.ballVx, ballVy: s.ballVy, ballVz: s.ballVz,
    targetX: s.targetX, targetZ: s.targetZ, playerSwing: s.playerSwing, opponentSwing: s.opponentSwing,
    playerJumpY: s.playerJumpY, opponentJumpY: s.opponentJumpY,
    playerSwingKind: s.playerSwingKind, opponentSwingKind: s.opponentSwingKind,
    playerSideHand: s.playerSideHand, timingGrade: s.timingGrade, impactSeq: s.impactSeq,
    playerScore: s.playerScore, opponentScore: s.opponentScore, targetScore: s.targetScore,
    serving: s.serving, rallyCount: s.rallyCount, callout: s.callout,
    cueSeq: s.cueSeq, lastCue: s.lastCue, seq: s.seq,
  };
}

export function applyRacquetNetSnapshot(s: RacquetMatchState, n: RacquetNetSnapshot): void {
  Object.assign(s, n);
}
