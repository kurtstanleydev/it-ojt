import { createInputBuffer, type InputBuffer } from "@/lib/world/game-feel";
import { to3dX, to3dZ } from "@/lib/world/studio/room-types";

export type RacquetSport = "badminton" | "pickleball";
export type RacquetMatchMode = "practice" | "bot" | "pvp";
export type RacquetDifficulty = "casual" | "pro";
export type RacquetShotKind = "drive" | "drop" | "lob" | "smash";
export type RacquetSide = "player" | "opponent";
export type RacquetStatus = "lobby" | "playing" | "finished";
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
  playerScore: number;
  opponentScore: number;
  targetScore: number;
  serving: RacquetSide;
  rallyCount: number;
  callout: string;
  status: RacquetStatus;
  winner: RacquetSide | null;
}

export interface RacquetNetSnapshot extends Omit<RacquetLiveFrame, "active" | "perspective" | "courtCenterX" | "courtCenterZ"> {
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
  readonly strikeR: number; readonly speed: number; readonly targetScore: number;
}

const SPECS: Record<RacquetSport, SportSpec> = {
  badminton: {
    cx2d: -1340, cy2d: 360, halfW: 3.05, halfL: 6.7, netH: 1.55,
    dragXZ: 1.45, dragY: 1.05, gravity: 7.4, allowBounce: false, bounceRestitution: 0,
    kitchenZ: 0, strikeR: 2.05, speed: 6.5, targetScore: 7,
  },
  pickleball: {
    cx2d: 4160, cy2d: 3120, halfW: 3.05, halfL: 6.2, netH: 0.91,
    dragXZ: 0.22, dragY: 0.14, gravity: 9.8, allowBounce: true, bounceRestitution: 0.68,
    kitchenZ: 2.13, strikeR: 1.95, speed: 6.1, targetScore: 7,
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
  for (let i = 0; i < 95; i += 1) {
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
  s.phaseTimer = !pS && s.mode !== "pvp" ? 0.65 : 0;
  s.ballVx = 0; s.ballVy = 0; s.ballVz = 0;
  s.ballX = pS ? 0.32 : -0.32; s.ballY = 1.15; s.ballZ = pS ? sz - 0.28 : -sz + 0.28;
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
    ballX: 0.32, ballY: 1.15, ballZ: spec.halfL * 0.62 - 0.28,
    ballVx: 0, ballVy: 0, ballVz: 0, targetX: 0, targetZ: -spec.halfL * 0.45,
    playerSwing: 0, opponentSwing: 0, playerScore: 0, opponentScore: 0,
    targetScore: mode === "practice" ? 99 : spec.targetScore,
    serving: "player", lastHitter: null, bouncesOnSide: 0, rallyCount: 0,
    callout: mode === "pvp" ? "Waiting for opponent..." : "Tap any shot to serve",
    cueSeq: 0, lastCue: "none", seq: 1,
    rngState: sport === "badminton" ? 0x51a9c3 : 0x7b42d9, oppMoveX: 0, oppMoveZ: 0,
    playerBuffer: createInputBuffer<RacquetShotKind>(180),
    opponentBuffer: createInputBuffer<RacquetShotKind>(180),
  };
  resetForServe(s, spec);
  return s;
}

function setCue(s: RacquetMatchState, cue: RacquetCueKind, callout: string): void {
  s.lastCue = cue; s.cueSeq += 1; s.callout = callout;
}

/**
 * Solves exact damped ballistic velocities so the shuttle/ball BOTH lands at `(aimX, aimZ)`
 * AND clears the net (`y(tNet) >= minNetClearY`), preventing false net faults on drops/serves!
 */
function solveArc(
  s: RacquetMatchState,
  spec: SportSpec,
  aimX: number,
  aimZ: number,
  baseFlightT: number,
  minNetClearY: number,
): void {
  const totalDz = Math.abs(aimZ - s.ballZ);
  const netFrac = totalDz > 0.1 ? clamp(Math.abs(s.ballZ) / totalDz, 0.12, 0.9) : 0.5;
  let t = baseFlightT;
  let vx = 0;
  let vy = 0;
  let vz = 0;

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const expXZ = Math.exp(-spec.dragXZ * t);
    const fXZ = spec.dragXZ > 0.01 ? (1 - expXZ) / spec.dragXZ : t;
    const fY = spec.dragY > 0.01 ? (1 - Math.exp(-spec.dragY * t)) / spec.dragY : t;
    const gDrop = spec.dragY > 0.01 ? (spec.gravity / spec.dragY) * (t - fY) : 0.5 * spec.gravity * t * t;
    vx = (aimX - s.ballX) / Math.max(0.18, fXZ);
    vz = (aimZ - s.ballZ) / Math.max(0.18, fXZ);
    vy = (0.08 - s.ballY + gDrop) / Math.max(0.18, fY);

    // Exact time when z(tNet) crosses 0 (the net plane)
    const tNet =
      spec.dragXZ > 0.01
        ? -Math.log(Math.max(0.04, 1 - netFrac * (1 - expXZ))) / spec.dragXZ
        : netFrac * t;
    const fYNet = spec.dragY > 0.01 ? (1 - Math.exp(-spec.dragY * tNet)) / spec.dragY : tNet;
    const gDropNet =
      spec.dragY > 0.01 ? (spec.gravity / spec.dragY) * (tNet - fYNet) : 0.5 * spec.gravity * tNet * tNet;
    const yAtNet = s.ballY + vy * fYNet - gDropNet;
    if (yAtNet >= minNetClearY) break;
    t += 0.12;
  }

  s.ballVx = vx;
  s.ballVy = vy;
  s.ballVz = vz;
  predictLanding(s, spec);
}

function executeStrike(
  s: RacquetMatchState, side: RacquetSide, reqShot: RacquetShotKind, aimBiasX: number, isServe: boolean,
): void {
  const spec = SPECS[s.sport], isBadminton = s.sport === "badminton";
  let shot = reqShot, kitchenFault = false;
  const strikerZ = side === "player" ? s.playerZ : s.opponentZ;
  if (
    !isServe &&
    !isBadminton &&
    (shot === "smash" || shot === "drive") &&
    Math.abs(strikerZ) <= spec.kitchenZ &&
    s.bouncesOnSide === 0
  ) {
    shot = "drop"; kitchenFault = true;
  }
  const sign = side === "player" ? -1 : 1;
  const aimX = clamp(aimBiasX * spec.halfW * 0.78 + (nextRand(s) - 0.5) * 0.65, -spec.halfW + 0.35, spec.halfW - 0.35);
  let aimZ = sign * spec.halfL * 0.62;
  let flightT = isBadminton ? 0.96 : 0.82;
  let minNetClearY = spec.netH + 0.28;

  if (isServe) {
    aimZ = sign * spec.halfL * 0.58;
    flightT = isBadminton ? 1.1 : 0.92;
    minNetClearY = spec.netH + 0.36;
  } else if (shot === "drop") {
    aimZ = sign * (isBadminton ? 1.95 : spec.kitchenZ * 0.84);
    flightT = isBadminton ? 0.88 : 0.78;
    minNetClearY = spec.netH + 0.18;
  } else if (shot === "lob") {
    aimZ = sign * spec.halfL * 0.84;
    flightT = isBadminton ? 1.54 : 1.32;
    minNetClearY = spec.netH + 1.15;
  } else if (shot === "smash") {
    aimZ = sign * spec.halfL * 0.54;
    flightT = isBadminton ? 0.48 : 0.5;
    minNetClearY = spec.netH + 0.16;
  }

  if (isServe) s.ballY = Math.max(s.ballY, 1.15);
  else if (shot === "smash") s.ballY = Math.max(s.ballY, isBadminton ? 2.05 : 1.48);
  else s.ballY = Math.max(s.ballY, 0.72);

  solveArc(s, spec, aimX, aimZ, flightT, minNetClearY);
  s.lastHitter = side; s.bouncesOnSide = 0; s.phase = "rally"; s.rallyCount += 1;
  if (side === "player") s.playerSwing = 1; else s.opponentSwing = 1;

  const cue: RacquetCueKind = kitchenFault ? "kitchen_fault" : isServe ? "serve" : shot;
  const callout = kitchenFault ? "Kitchen fault!"
    : isServe ? "Play!"
      : shot === "smash" ? "SMASH!"
        : shot === "drop" ? (isBadminton ? "Tight drop!" : "Soft dink!")
          : shot === "lob" ? "High clear!" : "";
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

function canStrike(s: RacquetMatchState, spec: SportSpec, side: RacquetSide): boolean {
  if (s.phase !== "rally" || s.lastHitter === side) return false;
  if (side === "player" ? s.ballZ <= -0.35 : s.ballZ >= 0.35) return false;
  const dx = s.ballX - (side === "player" ? s.playerX : s.opponentX);
  const dz = s.ballZ - (side === "player" ? s.playerZ : s.opponentZ);
  return dx * dx + dz * dz <= spec.strikeR * spec.strikeR && s.ballY <= 3.05;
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
  const botSpeed = s.mode === "practice" ? 5.9 : isPro ? 5.5 : 3.9;
  const incoming = s.phase === "rally" && s.lastHitter === "player";
  const dx = (incoming ? clamp(s.targetX, -spec.halfW, spec.halfW) : 0) - s.opponentX;
  const dz = (incoming ? clamp(s.targetZ, -spec.halfL, -0.85) : -spec.halfL * 0.52) - s.opponentZ;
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
  if (!canStrike(s, spec, "opponent")) return;
  const miss = s.mode === "practice" ? 0 : isPro ? 0.04 : 0.14;
  if (s.rallyCount > 2 && nextRand(s) < miss) return;
  let pick: RacquetShotKind = "drive";
  if (s.mode === "practice") pick = nextRand(s) < 0.25 ? "lob" : "drive";
  else if (s.ballY > 1.5 && (s.sport === "badminton" || Math.abs(s.opponentZ) > spec.kitchenZ)) {
    pick = isPro && nextRand(s) < 0.55 ? "smash" : "drive";
  } else if (s.playerZ > spec.halfL * 0.65 && nextRand(s) < 0.4) pick = "drop";
  else if (s.playerZ < spec.halfL * 0.35 && nextRand(s) < 0.45) pick = "lob";
  const bias = s.mode === "practice" ? (nextRand(s) - 0.5) * 0.7 : s.playerX > 0 ? -0.72 : 0.72;
  executeStrike(s, "opponent", pick, bias, false);
}

export function stepRacquetMatch(
  state: RacquetMatchState, input: RacquetInput, dt: number, nowMs: number,
): RacquetMatchState {
  const safeDt = clamp(dt, 0.001, 0.05), spec = SPECS[state.sport];
  state.playerSwing = Math.max(0, state.playerSwing - safeDt * 4.2);
  state.opponentSwing = Math.max(0, state.opponentSwing - safeDt * 4.2);
  if (state.status !== "playing") return state;
  if (input.shot) triggerRacquetShot(state, input.shot, nowMs, "player");

  const pLen = Math.hypot(input.moveX, input.moveZ);
  const nx = pLen > 1 ? input.moveX / pLen : input.moveX;
  const nz = pLen > 1 ? input.moveZ / pLen : input.moveZ;
  state.playerX = clamp(state.playerX + nx * spec.speed * safeDt, -spec.halfW - 0.4, spec.halfW + 0.4);
  state.playerZ = clamp(state.playerZ + nz * spec.speed * safeDt, 0.65, spec.halfL + 0.5);

  if (state.mode === "pvp") {
    const oLen = Math.hypot(state.oppMoveX, state.oppMoveZ);
    const ox = oLen > 1 ? state.oppMoveX / oLen : state.oppMoveX;
    const oz = oLen > 1 ? state.oppMoveZ / oLen : state.oppMoveZ;
    state.opponentX = clamp(state.opponentX + ox * spec.speed * safeDt, -spec.halfW - 0.4, spec.halfW + 0.4);
    state.opponentZ = clamp(state.opponentZ + oz * spec.speed * safeDt, -spec.halfL - 0.5, -0.65);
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
    state.ballX = (pS ? state.playerX : state.opponentX) + (pS ? 0.32 : -0.32);
    state.ballY = 1.15;
    state.ballZ = (pS ? state.playerZ : state.opponentZ) + (pS ? -0.28 : 0.28);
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
    const inBounds = Math.abs(state.ballX) <= spec.halfW + 0.12 && Math.abs(state.ballZ) <= spec.halfL + 0.12;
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
  state: RacquetMatchState,
  out?: RacquetLiveFrame,
  perspective: RacquetSide = "player",
): RacquetLiveFrame {
  const t = out ?? ({} as RacquetLiveFrame);
  const cx = state.courtCenterX, cz = state.courtCenterZ;
  t.active = true; t.sport = state.sport; t.perspective = perspective;
  t.courtCenterX = cx; t.courtCenterZ = cz;
  t.playerX = cx + state.playerX; t.playerZ = cz + state.playerZ;
  t.opponentX = cx + state.opponentX; t.opponentZ = cz + state.opponentZ;
  t.ballX = cx + state.ballX; t.ballY = state.ballY; t.ballZ = cz + state.ballZ;
  t.ballVx = state.ballVx; t.ballVy = state.ballVy; t.ballVz = state.ballVz;
  t.targetX = cx + state.targetX; t.targetZ = cz + state.targetZ;
  t.playerSwing = state.playerSwing; t.opponentSwing = state.opponentSwing;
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
    playerScore: s.playerScore, opponentScore: s.opponentScore, targetScore: s.targetScore,
    serving: s.serving, rallyCount: s.rallyCount, callout: s.callout,
    cueSeq: s.cueSeq, lastCue: s.lastCue, seq: s.seq,
  };
}

export function applyRacquetNetSnapshot(s: RacquetMatchState, n: RacquetNetSnapshot): void {
  Object.assign(s, n);
}
