import { createMatchId } from "@/lib/world/games/multiplayer-sync";
import { GYM_BOXING_RING_CENTER } from "@/lib/world/interiors/moby-gym/gym-boxing-ring";

export type BoxingSimCorner = "blue" | "red";
export type BoxingSimMove = "jab" | "cross" | "hook" | "special" | "block" | "dodge";
export type BoxingFighterPhase =
  | "idle" | "windup" | "strike" | "recover" | "block" | "slip" | "hurt" | "ko" | "victory";
export type BoxingImpactKind = "hit" | "block" | "counter" | "special" | "ko";

export interface BoxingSimFighter {
  id: string; name: string; corner: BoxingSimCorner; isBot: boolean;
  hp: number; maxHp: number; stamina: number; special: number;
  ringX: number; facing: 1 | -1; moveDir: -1 | 0 | 1;
  phase: BoxingFighterPhase; phaseTimer: number; phaseDur: number;
  activeMove: BoxingSimMove | null; hitApplied: boolean; guarding: boolean;
  combo: number; roundsWon: number; hurtDir: number;
  skinHex: string; hairHex: string; counterReady: boolean; comboTimer: number;
  powerCooldown?: number; bufferedMove?: BoxingSimMove | null; bufferedMoveTimer?: number;
}

export interface BoxingLivePose {
  active: boolean; ringCenterX: number; ringCenterZ: number; deckY: number;
  blue: BoxingSimFighter; red: BoxingSimFighter;
  cameraShake: number; hitstopSec: number; impactSeq: number;
  impactX: number; impactY: number; impactZ: number; impactKind: BoxingImpactKind;
}

export type BoxingBotDifficulty = "sparring" | "pro" | "champ";

export interface BoxingSimState {
  matchId: string; hostId: string; mode: "bot" | "pvp";
  difficulty: BoxingBotDifficulty; roundsToWin: 1 | 2;
  practiceMode?: boolean;
  status: "lobby" | "fighting" | "round_over" | "match_over";
  round: number; roundTimeLeftSec: number;
  blue: BoxingSimFighter; red: BoxingSimFighter;
  callout: string; calloutSeq: number; winnerCorner: BoxingSimCorner | null; seq: number;
  cameraShake: number; hitstopSec: number; impactSeq: number;
  impactX: number; impactY: number; impactZ: number; impactKind: BoxingImpactKind;
  aiTimer: number; aiMoveDir: -1 | 0 | 1; aiStepCount: number;
}

type AttackMove = "jab" | "cross" | "hook" | "special";
interface AttackSpec {
  windup: number; strike: number; recover: number; reach: number; dmg: number;
  stamina: number; specialGain: number; knockback: number; hurtDur: number;
  shake: number; hitstop: number; guardBreak: boolean;
}

const ATTACK_SPECS: Record<AttackMove, AttackSpec> = {
  jab: { windup: 0.08, strike: 0.09, recover: 0.13, reach: 1.1, dmg: 7, stamina: 7, specialGain: 12, knockback: 0.06, hurtDur: 0.16, shake: 0.08, hitstop: 0.025, guardBreak: false },
  cross: { windup: 0.13, strike: 0.11, recover: 0.18, reach: 1.22, dmg: 13, stamina: 13, specialGain: 16, knockback: 0.15, hurtDur: 0.24, shake: 0.15, hitstop: 0.04, guardBreak: false },
  hook: { windup: 0.18, strike: 0.12, recover: 0.24, reach: 1.16, dmg: 20, stamina: 20, specialGain: 20, knockback: 0.25, hurtDur: 0.3, shake: 0.22, hitstop: 0.055, guardBreak: true },
  special: { windup: 0.16, strike: 0.15, recover: 0.26, reach: 1.34, dmg: 32, stamina: 0, specialGain: 0, knockback: 0.48, hurtDur: 0.45, shake: 0.35, hitstop: 0.09, guardBreak: true },
};

const RING_MIN_X = -1.28;
const RING_MAX_X = 1.28;
const MIN_SEPARATION = 0.78;
const FOOTWORK_SPEED = 1.68;
const GUARD_SPEED = 0.84;
const SLIP_DUR = 0.34;
const ROUND_SEC = 60;

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const isAttack = (m: BoxingSimMove | null): m is AttackMove =>
  m === "jab" || m === "cross" || m === "hook" || m === "special";
const cloneState = (s: BoxingSimState): BoxingSimState => ({ ...s, blue: { ...s.blue }, red: { ...s.red } });

function makeFighter(
  id: string, name: string, corner: BoxingSimCorner, isBot: boolean,
  roundsWon = 0, skinHex?: string, hairHex?: string,
): BoxingSimFighter {
  return {
    id, name, corner, isBot, hp: 100, maxHp: 100, stamina: 100, special: 0,
    ringX: corner === "blue" ? -0.62 : 0.62, facing: corner === "blue" ? 1 : -1,
    moveDir: 0, phase: "idle", phaseTimer: 0, phaseDur: 0, activeMove: null,
    hitApplied: false, guarding: false, combo: 0, roundsWon, hurtDir: 0,
    skinHex: skinHex ?? (corner === "blue" ? "#E5B68F" : "#D59C74"),
    hairHex: hairHex ?? (corner === "blue" ? "#2563EB" : "#DC2626"),
    counterReady: false, comboTimer: 0, powerCooldown: 0, bufferedMove: null, bufferedMoveTimer: 0,
  };
}

export function createBoxingSim(options: {
  hostId: string; hostName: string; mode: "bot" | "pvp";
  difficulty?: BoxingBotDifficulty; roundsToWin?: 1 | 2;
  practiceMode?: boolean;
  hostSkinHex?: string; hostHairHex?: string;
}): BoxingSimState {
  const isBot = options.mode === "bot";
  const difficulty: BoxingBotDifficulty = options.difficulty ?? "pro";
  const roundsToWin: 1 | 2 = options.roundsToWin === 1 ? 1 : 2;
  const practiceMode = Boolean(options.practiceMode);
  const botLabel = practiceMode ? "Training Dummy" : difficulty === "sparring" ? "Rookie Bot" : difficulty === "champ" ? "Champ Tyson" : "Coach Tyson";
  return {
    matchId: createMatchId("box"), hostId: options.hostId, mode: options.mode,
    difficulty, roundsToWin, practiceMode,
    status: isBot ? "fighting" : "lobby", round: 1, roundTimeLeftSec: ROUND_SEC,
    blue: makeFighter(options.hostId, options.hostName, "blue", false, 0, options.hostSkinHex, options.hostHairHex),
    red: makeFighter(isBot ? "bot-tyson" : "", isBot ? botLabel : "Waiting...", "red", isBot),
    callout: practiceMode ? "PRACTICE RING · TAKE YOUR TIME" : isBot ? "ROUND 1 · FIGHT!" : "WAITING FOR RED CORNER", calloutSeq: 1,
    winnerCorner: null, seq: 0, cameraShake: 0, hitstopSec: 0, impactSeq: 0,
    impactX: GYM_BOXING_RING_CENTER.x, impactY: GYM_BOXING_RING_CENTER.deckY + 1.15,
    impactZ: GYM_BOXING_RING_CENTER.z, impactKind: "hit",
    aiTimer: practiceMode ? 3.2 : difficulty === "sparring" ? 0.65 : difficulty === "champ" ? 0.3 : 0.45, aiMoveDir: practiceMode ? 0 : -1, aiStepCount: 0,
  };
}

export function joinBoxingSimRed(
  state: BoxingSimState, userId: string, name: string, skinHex?: string, hairHex?: string,
): BoxingSimState {
  if (state.mode !== "pvp" || state.status !== "lobby" || userId === state.blue.id) return state;
  const next = cloneState(state);
  next.status = "fighting";
  next.red = makeFighter(userId, name, "red", false, 0, skinHex, hairHex);
  next.callout = "ROUND 1 · FIGHT!";
  next.calloutSeq += 1;
  next.seq += 1;
  return next;
}

export function startNextBoxingSimRound(state: BoxingSimState): BoxingSimState {
  const fresh = state.status === "match_over";
  const round = fresh ? 1 : state.round + 1;
  return {
    ...state, status: "fighting", round, roundTimeLeftSec: ROUND_SEC,
    blue: makeFighter(state.blue.id, state.blue.name, "blue", state.blue.isBot, fresh ? 0 : state.blue.roundsWon, state.blue.skinHex, state.blue.hairHex),
    red: makeFighter(state.red.id, state.red.name, "red", state.red.isBot, fresh ? 0 : state.red.roundsWon, state.red.skinHex, state.red.hairHex),
    callout: `ROUND ${round} · FIGHT!`, calloutSeq: state.calloutSeq + 1,
    winnerCorner: null, seq: state.seq + 1, cameraShake: 0, hitstopSec: 0, aiTimer: 0.45, aiMoveDir: -1,
  };
}

export function setBoxingSimMoveDir(
  state: BoxingSimState, corner: BoxingSimCorner, dir: -1 | 0 | 1,
): BoxingSimState {
  const f = corner === "blue" ? state.blue : state.red;
  if (f.moveDir === dir) return state;
  const next = cloneState(state);
  (corner === "blue" ? next.blue : next.red).moveDir = dir;
  return next;
}

export function setBoxingSimGuard(
  state: BoxingSimState, corner: BoxingSimCorner, guarding: boolean,
): BoxingSimState {
  if (state.status !== "fighting") return state;
  const f = corner === "blue" ? state.blue : state.red;
  if (f.guarding === guarding) return state;
  const next = cloneState(state);
  const target = corner === "blue" ? next.blue : next.red;
  target.guarding = guarding;
  if (guarding && target.phase === "idle") {
    target.phase = "block";
    target.activeMove = "block";
  } else if (!guarding && target.phase === "block") {
    target.phase = "idle";
    target.activeMove = null;
  }
  next.seq += 1;
  return next;
}

function startMoveInPlace(state: BoxingSimState, f: BoxingSimFighter, move: BoxingSimMove): boolean {
  if (state.status !== "fighting") return false;
  if (move === "block") {
    f.guarding = true;
    if (f.phase === "idle") { f.phase = "block"; f.activeMove = "block"; }
    return true;
  }
  if (f.phase !== "idle" && f.phase !== "block") return false;
  if (move === "dodge") {
    if (f.stamina < 10) return false;
    f.stamina = Math.max(0, f.stamina - 10); f.guarding = false;
    f.phase = "slip"; f.activeMove = "dodge"; f.phaseTimer = SLIP_DUR; f.phaseDur = SLIP_DUR; f.hitApplied = false;
    return true;
  }
  if (move === "special" && f.special < 100) return false;
  if ((move === "hook" || move === "special") && (f.powerCooldown ?? 0) > 0) return false;
  const spec = ATTACK_SPECS[move];
  if (f.stamina < spec.stamina) return false;
  f.stamina = Math.max(0, f.stamina - spec.stamina);
  if (move === "special") { f.special = 0; f.powerCooldown = 2.4; }
  else if (move === "hook") f.powerCooldown = 1.6;
  f.guarding = false; f.phase = "windup"; f.activeMove = move;
  f.phaseTimer = spec.windup; f.phaseDur = spec.windup; f.hitApplied = false;
  return true;
}

export function triggerBoxingSimMove(
  state: BoxingSimState, corner: BoxingSimCorner, move: BoxingSimMove,
): BoxingSimState {
  if (state.status !== "fighting") return state;
  const next = cloneState(state);
  const f = corner === "blue" ? next.blue : next.red;
  if (!startMoveInPlace(next, f, move)) {
    // 150ms input buffer so presses near the end of recovery/hurt fire cleanly on frame 1
    if (move !== "block" && f.phase !== "ko" && f.phase !== "victory") {
      f.bufferedMove = move;
      f.bufferedMoveTimer = 0.15;
      return next;
    }
    return state;
  }
  f.bufferedMove = null;
  f.bufferedMoveTimer = 0;
  next.seq += 1;
  return next;
}

function recordImpact(
  state: BoxingSimState, x: number, y: number, z: number,
  kind: BoxingImpactKind, shake: number, hitstop: number, callout?: string,
): void {
  state.impactSeq += 1; state.impactX = x; state.impactY = y; state.impactZ = z; state.impactKind = kind;
  state.cameraShake = Math.max(state.cameraShake, shake);
  state.hitstopSec = Math.max(state.hitstopSec, hitstop);
  if (callout) { state.callout = callout; state.calloutSeq += 1; }
  state.seq += 1;
}

function finishRound(state: BoxingSimState, winnerCorner: BoxingSimCorner, label: string): void {
  const winner = winnerCorner === "blue" ? state.blue : state.red;
  const loser = winnerCorner === "blue" ? state.red : state.blue;
  winner.roundsWon += 1;
  winner.phase = "victory";
  winner.phaseTimer = 0;
  winner.phaseDur = 0;
  winner.moveDir = 0;
  winner.guarding = false;
  loser.moveDir = 0;
  loser.guarding = false;
  if (loser.hp <= 0) {
    loser.phase = "ko";
    loser.phaseTimer = 0.65;
    loser.phaseDur = 0.65;
  } else {
    loser.phase = "idle";
  }
  const matchOver = winner.roundsWon >= (state.roundsToWin ?? 2);
  state.status = matchOver ? "match_over" : "round_over";
  state.winnerCorner = matchOver ? winnerCorner : null;
  state.callout = matchOver ? `${label} · ${winner.name.toUpperCase()} WINS!` : `${label} · ${winner.name.toUpperCase()}`;
  state.calloutSeq += 1;
  state.seq += 1;
}

function resolveStrike(state: BoxingSimState, atk: BoxingSimFighter, def: BoxingSimFighter): void {
  if (atk.hitApplied || !isAttack(atk.activeMove)) return;
  const spec = ATTACK_SPECS[atk.activeMove];
  if (Math.abs(def.ringX - atk.ringX) > spec.reach) return;

  atk.hitApplied = true;
  const hx = GYM_BOXING_RING_CENTER.x + atk.ringX * 0.4 + def.ringX * 0.6;
  const hy = GYM_BOXING_RING_CENTER.deckY + (atk.activeMove === "special" ? 1.24 : atk.activeMove === "hook" ? 1.18 : 1.14);
  const hz = GYM_BOXING_RING_CENTER.z + (atk.activeMove === "hook" ? 0.14 : 0.04);

  if (def.phase === "slip") {
    atk.phase = "hurt";
    atk.phaseTimer = 0.45;
    atk.phaseDur = 0.45;
    atk.activeMove = null;
    atk.combo = 0;
    atk.hurtDir = -atk.facing;
    def.counterReady = true;
    def.special = clamp(def.special + 14, 0, 100);
    recordImpact(state, hx, hy, hz, "counter", 0.22, 0.045, "COUNTER!");
    return;
  }

  const isCounter = atk.counterReady;
  atk.counterReady = false;
  const mult = isCounter ? 1.45 : 1;

  if (def.guarding && def.phase === "block" && !spec.guardBreak) {
    def.hp = Math.max(1, def.hp - Math.max(1, Math.round(spec.dmg * 0.2 * mult)));
    def.special = clamp(def.special + 6, 0, 100);
    def.ringX += atk.facing * spec.knockback * 0.45;
    atk.special = clamp(atk.special + Math.round(spec.specialGain * 0.45), 0, 100);
    recordImpact(state, hx, hy, hz, "block", 0.07, 0);
    return;
  }

  const brokeGuard = def.guarding && def.phase === "block";
  const scale = brokeGuard ? (atk.activeMove === "special" ? 0.72 : 0.55) : 1;
  const isSoftPracticeTap = Boolean(state.practiceMode && atk.isBot);
  const dmg = isSoftPracticeTap ? 1 : Math.round(spec.dmg * scale * mult);
  def.hp = Math.max(0, def.hp - dmg);
  if (!isSoftPracticeTap) {
    def.guarding = false;
    def.phase = "hurt";
    def.phaseTimer = brokeGuard ? 0.38 : spec.hurtDur;
    def.phaseDur = def.phaseTimer;
    def.activeMove = null;
    def.hurtDir = atk.facing;
    def.combo = 0;
  }
  def.ringX += atk.facing * (isSoftPracticeTap ? 0.03 : spec.knockback * (brokeGuard ? 0.85 : 1));
  def.special = clamp(def.special + Math.round(dmg * 0.35), 0, 100);

  atk.combo += 1;
  atk.comboTimer = 2.1;
  atk.special = clamp(atk.special + spec.specialGain + (isCounter ? 8 : 0), 0, 100);

  const ko = def.hp <= 0;
  const kind: BoxingImpactKind = ko ? "ko" : atk.activeMove === "special" ? "special" : isCounter || brokeGuard ? "counter" : "hit";
  const callout = ko ? undefined : brokeGuard ? "GUARD BREAK!" : atk.activeMove === "special" ? "SUPER UPPERCUT!" : isCounter ? "COUNTER HIT!" : undefined;
  recordImpact(state, hx, hy, hz, kind, ko ? 0.42 : spec.shake + (isCounter ? 0.08 : 0), ko ? 0.11 : spec.hitstop + (isCounter ? 0.025 : 0), callout);
  if (ko) finishRound(state, atk.corner, "KNOCKOUT!");
}

function advanceFighter(state: BoxingSimState, f: BoxingSimFighter, opp: BoxingSimFighter, dt: number): void {
  if (f.powerCooldown && f.powerCooldown > 0) f.powerCooldown = Math.max(0, f.powerCooldown - dt);
  if (f.bufferedMoveTimer && f.bufferedMoveTimer > 0) {
    f.bufferedMoveTimer = Math.max(0, f.bufferedMoveTimer - dt);
    if (f.bufferedMoveTimer <= 0) f.bufferedMove = null;
  }
  if (f.combo > 0) {
    f.comboTimer -= dt;
    if (f.comboTimer <= 0) { f.combo = 0; f.comboTimer = 0; }
  }
  const regen = f.phase === "idle" ? 26 : f.phase === "block" ? 10 : f.phase === "recover" ? 8 : 0;
  if (regen > 0) f.stamina = clamp(f.stamina + regen * dt, 0, 100);

  if (f.phase === "idle" && f.moveDir !== 0) f.ringX += f.moveDir * FOOTWORK_SPEED * dt;
  else if (f.phase === "block" && f.moveDir !== 0) f.ringX += f.moveDir * GUARD_SPEED * dt;
  else if (f.phase === "strike") f.ringX += f.facing * 0.35 * dt;

  if (f.phaseTimer <= 0) return;
  f.phaseTimer -= dt;
  if (f.phase === "strike" && !f.hitApplied) resolveStrike(state, f, opp);
  if (f.phaseTimer > 0) return;

  if (f.phase === "windup" && isAttack(f.activeMove)) {
    const spec = ATTACK_SPECS[f.activeMove];
    f.phase = "strike";
    f.phaseTimer = spec.strike;
    f.phaseDur = spec.strike;
    resolveStrike(state, f, opp);
  } else if (f.phase === "strike" && isAttack(f.activeMove)) {
    const spec = ATTACK_SPECS[f.activeMove];
    f.phase = "recover";
    f.phaseTimer = spec.recover;
    f.phaseDur = spec.recover;
  } else if (f.phase !== "ko" && f.phase !== "victory") {
    f.phase = f.guarding ? "block" : "idle";
    f.activeMove = f.guarding ? "block" : null;
    f.phaseTimer = 0;
    f.phaseDur = 0;
    if (f.bufferedMove && (f.bufferedMoveTimer ?? 0) > 0) {
      const queued = f.bufferedMove;
      f.bufferedMove = null;
      f.bufferedMoveTimer = 0;
      if (startMoveInPlace(state, f, queued)) state.seq += 1;
    }
  }
}

function stepBotAi(state: BoxingSimState, dt: number): void {
  const bot = state.red;
  const player = state.blue;
  if (!bot.isBot || state.status !== "fighting") return;

  state.aiTimer -= dt;
  const dist = Math.abs(bot.ringX - player.ringX);
  const canAct = bot.phase === "idle" || bot.phase === "block";

  if (state.practiceMode) {
    // Ultra-easy teaching dummy: never guards/dodges, stays in comfy range, only throws one slow light jab every ~3.8s
    bot.guarding = false;
    bot.moveDir = dist > 1.24 ? -1 : dist < 0.9 ? 1 : 0;
    if (state.aiTimer <= 0 && canAct && dist <= 1.22) { startMoveInPlace(state, bot, "jab"); state.aiTimer = 3.8; }
    return;
  }

  const isSpar = state.difficulty === "sparring", isChamp = state.difficulty === "champ";
  const paceMult = isSpar ? 1.55 : isChamp ? 0.72 : 1, guardChance = isSpar ? 18 : isChamp ? 66 : 46;
  const dodgeChance = isSpar ? 4 : isChamp ? 34 : 18, specialChance = isSpar ? 25 : isChamp ? 80 : 55, hookThreshold = isSpar ? 72 : isChamp ? 88 : 82;

  if (canAct && player.phase === "windup" && dist <= 1.28 && state.aiTimer < 0.14) {
    const roll = (state.aiStepCount * 37 + Math.round(state.roundTimeLeftSec * 10)) % 100;
    state.aiStepCount += 1;
    if (player.activeMove === "hook" && roll < dodgeChance && bot.stamina >= 18) {
      startMoveInPlace(state, bot, "dodge");
      state.aiTimer = 0.32 * paceMult;
      return;
    }
    if (roll < guardChance) {
      bot.guarding = true; bot.phase = "block"; bot.activeMove = "block";
      state.aiTimer = 0.24 * paceMult;
      return;
    }
  }
  if (state.aiTimer > 0) { bot.moveDir = state.aiMoveDir; return; }

  state.aiStepCount += 1;
  const seed = (state.aiStepCount * 53 + state.seq * 17 + Math.round(bot.hp)) % 100;
  if (bot.guarding && bot.phase === "block") { bot.guarding = false; bot.phase = "idle"; bot.activeMove = null; }

  if (bot.stamina < 24) {
    state.aiMoveDir = dist < 1.35 ? 1 : 0; bot.moveDir = state.aiMoveDir; state.aiTimer = 0.34 * paceMult; return;
  }
  if (dist > 1.12) {
    state.aiMoveDir = -1; bot.moveDir = -1; state.aiTimer = 0.2 * paceMult; return;
  }

  state.aiMoveDir = seed < 26 ? 1 : seed < 48 ? -1 : 0;
  bot.moveDir = state.aiMoveDir;
  if (!canAct) { state.aiTimer = 0.2 * paceMult; return; }

  const powerReady = (bot.powerCooldown ?? 0) <= 0;
  if (powerReady && bot.special >= 100 && dist <= 1.3 && seed < specialChance) { startMoveInPlace(state, bot, "special"); state.aiTimer = 0.48 * paceMult; }
  else if (seed < 36) { startMoveInPlace(state, bot, "jab"); state.aiTimer = 0.26 * paceMult; }
  else if (seed < 64) { startMoveInPlace(state, bot, "cross"); state.aiTimer = 0.34 * paceMult; }
  else if (powerReady && seed < hookThreshold && bot.stamina >= 25) { startMoveInPlace(state, bot, "hook"); state.aiTimer = 0.42 * paceMult; }
  else if (seed < 92) { bot.guarding = true; bot.phase = "block"; bot.activeMove = "block"; state.aiTimer = 0.28 * paceMult; }
  else state.aiTimer = 0.26 * paceMult;
}

export function stepBoxingSim(state: BoxingSimState, rawDt: number): BoxingSimState {
  const dt = Math.min(0.05, Math.max(0, rawDt));
  if (dt <= 0) return state;

  const next = cloneState(state);
  next.cameraShake = Math.max(0, next.cameraShake - dt * 1.45);
  if (next.status !== "fighting") {
    if (next.blue.phase === "ko" && next.blue.phaseTimer > 0) next.blue.phaseTimer = Math.max(0, next.blue.phaseTimer - dt);
    if (next.red.phase === "ko" && next.red.phaseTimer > 0) next.red.phaseTimer = Math.max(0, next.red.phaseTimer - dt);
    return next;
  }
  if (next.hitstopSec > 0) { next.hitstopSec = Math.max(0, next.hitstopSec - dt); return next; }

  next.roundTimeLeftSec = Math.max(0, next.roundTimeLeftSec - dt);
  if (next.roundTimeLeftSec <= 0) {
    finishRound(next, next.blue.hp >= next.red.hp ? "blue" : "red", "TIME UP");
    return next;
  }

  stepBotAi(next, dt);
  advanceFighter(next, next.blue, next.red, dt);
  if (next.status === "fighting") advanceFighter(next, next.red, next.blue, dt);

  next.blue.ringX = clamp(next.blue.ringX, RING_MIN_X, RING_MAX_X - MIN_SEPARATION);
  next.red.ringX = clamp(next.red.ringX, RING_MIN_X + MIN_SEPARATION, RING_MAX_X);
  if (next.red.ringX - next.blue.ringX < MIN_SEPARATION) {
    const mid = (next.blue.ringX + next.red.ringX) * 0.5;
    next.blue.ringX = clamp(mid - MIN_SEPARATION * 0.5, RING_MIN_X, RING_MAX_X - MIN_SEPARATION);
    next.red.ringX = clamp(next.blue.ringX + MIN_SEPARATION, RING_MIN_X + MIN_SEPARATION, RING_MAX_X);
    if (next.red.ringX - next.blue.ringX < MIN_SEPARATION) next.blue.ringX = next.red.ringX - MIN_SEPARATION;
  }
  return next;
}

/**
 * Smooth 60fps visual extrapolation for non-host PvP clients between 12.5Hz host snapshots.
 * Advances ring footwork & phase timers locally without altering authoritative HP/rounds/seq.
 */
export function stepBoxingClientVisuals(state: BoxingSimState, rawDt: number): BoxingSimState {
  const dt = Math.min(0.05, Math.max(0, rawDt));
  if (dt <= 0) return state;
  const next = cloneState(state);
  next.cameraShake = Math.max(0, next.cameraShake - dt * 1.45);
  if (next.status !== "fighting") {
    if (next.blue.phase === "ko" && next.blue.phaseTimer > 0) next.blue.phaseTimer = Math.max(0, next.blue.phaseTimer - dt);
    if (next.red.phase === "ko" && next.red.phaseTimer > 0) next.red.phaseTimer = Math.max(0, next.red.phaseTimer - dt);
    return next;
  }
  if (next.hitstopSec > 0) {
    next.hitstopSec = Math.max(0, next.hitstopSec - dt);
    return next;
  }
  next.roundTimeLeftSec = Math.max(0.1, next.roundTimeLeftSec - dt);
  for (const f of [next.blue, next.red]) {
    if (f.phase === "idle" && f.moveDir !== 0) f.ringX += f.moveDir * FOOTWORK_SPEED * dt;
    else if (f.phase === "block" && f.moveDir !== 0) f.ringX += f.moveDir * GUARD_SPEED * dt;
    else if (f.phase === "strike") f.ringX += f.facing * 0.35 * dt;
    if (f.phaseTimer > 0) f.phaseTimer = Math.max(0, f.phaseTimer - dt);
  }
  next.blue.ringX = clamp(next.blue.ringX, RING_MIN_X, RING_MAX_X - MIN_SEPARATION);
  next.red.ringX = clamp(next.red.ringX, RING_MIN_X + MIN_SEPARATION, RING_MAX_X);
  if (next.red.ringX - next.blue.ringX < MIN_SEPARATION) {
    const mid = (next.blue.ringX + next.red.ringX) * 0.5;
    next.blue.ringX = clamp(mid - MIN_SEPARATION * 0.5, RING_MIN_X, RING_MAX_X - MIN_SEPARATION);
    next.red.ringX = clamp(next.blue.ringX + MIN_SEPARATION, RING_MIN_X + MIN_SEPARATION, RING_MAX_X);
  }
  return next;
}

export function snapshotBoxingPose(state: BoxingSimState, active = true): BoxingLivePose {
  return {
    active, ringCenterX: GYM_BOXING_RING_CENTER.x, ringCenterZ: GYM_BOXING_RING_CENTER.z,
    deckY: GYM_BOXING_RING_CENTER.deckY, blue: state.blue, red: state.red,
    cameraShake: state.cameraShake, hitstopSec: state.hitstopSec, impactSeq: state.impactSeq,
    impactX: state.impactX, impactY: state.impactY, impactZ: state.impactZ, impactKind: state.impactKind,
  };
}
