import { createInputBuffer } from "@/lib/world/game-feel";
import { to3dX, to3dZ } from "@/lib/world/studio/room-types";
import { evaluateNetTapeContact, stepDoublesPartnerAI } from "@/lib/world/games/racquet-doubles";
import {
  canRacquetStrike,
  executeRacquetStrike,
  nextRacquetRand,
  RACQUET_DASH_COST,
  RACQUET_JUMP_COST,
  RACQUET_JUMP_VY,
  setRacquetCue,
  stepPlayerJumpAndStamina,
  triggerRacquetBubble,
  triggerRacquetEmote,
  tryBubbleAutoSave,
  updatePlayerAimProjection,
} from "@/lib/world/games/racquet-mechanics";
import {
  clampVal,
  predictRacquetLanding,
  RACQUET_NET_MIN_Z,
  RACQUET_SPORT_SPECS,
  type BadmintonDoublesRole,
  type BadmintonFormat,
  type BadmintonSpiritId,
  type RacquetCueKind,
  type RacquetDifficulty,
  type RacquetInput,
  type RacquetMatchMode,
  type RacquetMatchState,
  type RacquetShotKind,
  type RacquetSide,
  type RacquetSport,
  type SportSpec,
} from "@/lib/world/games/racquet-types";

export * from "@/lib/world/games/racquet-types";
export { triggerRacquetBubble, triggerRacquetEmote };

function resetForServe(s: RacquetMatchState, spec: SportSpec): void {
  const sz = spec.halfL * 0.64, pS = s.serving === "player";
  const sideSign = s.sport === "pickleball" ? ((s.playerScore + s.opponentScore) % 2 === 0 ? 1 : -1) : 0;
  s.playerX = s.format === "2v2" ? 1.85 : sideSign * 1.45; s.playerZ = sz;
  s.playerVx = 0; s.playerVz = 0;
  s.opponentX = s.format === "2v2" ? -1.85 : -sideSign * 1.45; s.opponentZ = -sz;
  s.opponentVx = 0; s.opponentVz = 0;
  s.allyX = -2.0; s.allyZ = spec.halfL * 0.48; s.allyVx = 0; s.allyVz = 0; s.allySwing = 0; s.allyJumpY = 0; s.allyJumpT = 0; s.allyStrikeCd = 0;
  s.rival2X = 2.0; s.rival2Z = -spec.halfL * 0.48; s.rival2Vx = 0; s.rival2Vz = 0; s.rival2Swing = 0; s.rival2JumpY = 0; s.rival2JumpT = 0; s.rival2StrikeCd = 0;
  s.shuttleKph = 0; s.hitQuality = "none";
  s.bouncesOnSide = 0; s.rallyCount = 0; s.lastHitter = null; s.phase = "serve";
  s.phaseTimer = !pS && s.mode !== "pvp" ? 0.62 : 0;
  s.playerJumpT = 0; s.opponentJumpT = 0; s.playerJumpY = 0; s.opponentJumpY = 0;
  s.playerJumpVy = 0; s.playerJumpHangT = 0;
  s.playerDashT = 0; s.playerDashVx = 0; s.playerDashVz = 0;
  s.playerDashDirX = 0; s.playerDashDirZ = -1;
  s.diveSlideT = 0; s.isSelfSet = false; s.setWindowTimer = 0; s.playerStamina = 100;
  s.lastSpiritUsed = null; s.spiritFxX = 0; s.spiritFxZ = 0; s.awakenBurstT = 0;
  s.playerEmoteT = 0; s.playerBubbleTimer = 0;
  s.playerStrikeCooldown = 0; s.opponentStrikeCooldown = 0;
  s.playerSpikeCooldown = 0; s.opponentSpikeCooldown = 0; s.botReactTimer = 0;
  s.playerCharge = 0; s.opponentWindup = 0; s.hitstopTimer = 0; s.pointOutcome = "none";
  s.tension = Math.max(0, Math.round(s.tension * 0.25));
  s.ballCurveX = 0; s.ballMagnusY = 0; s.spinKind = "flat"; s.timingGrade = "none";
  s.ballVx = 0; s.ballVy = 0; s.ballVz = 0; s.timeToLand = 0;
  s.ballX = (pS ? s.playerX : s.opponentX) + (pS ? 0.36 : -0.36);
  s.ballY = s.sport === "pickleball" ? 0.92 : 1.18;
  s.ballZ = pS ? sz - 0.32 : -sz + 0.32;
  s.targetX = -sideSign * 1.6; s.targetZ = pS ? -spec.halfL * 0.56 : spec.halfL * 0.56;
  s.playerAimX = -sideSign * 1.6; s.playerAimZ = -spec.halfL * 0.58;
}

export function createRacquetMatch(
  sport: RacquetSport,
  mode: RacquetMatchMode,
  difficulty: RacquetDifficulty = "casual",
  spirit: BadmintonSpiritId = "curve",
  opts?: { format?: BadmintonFormat; skillsEnabled?: boolean; doublesRole?: BadmintonDoublesRole },
): RacquetMatchState {
  const spec = RACQUET_SPORT_SPECS[sport];
  const format: BadmintonFormat = sport === "badminton" && mode !== "pvp" ? (opts?.format ?? "1v1") : "1v1";
  const s: RacquetMatchState = {
    sport, mode, difficulty, spirit, format,
    skillsEnabled: sport === "badminton" ? (opts?.skillsEnabled ?? true) : false,
    doublesRole: opts?.doublesRole ?? "auto",
    shuttleKph: 0, hitQuality: "none", allyStrikeCd: 0, allyJumpT: 0, rival2StrikeCd: 0, rival2JumpT: 0,
    courtCenterX: sport === "badminton" ? 0 : to3dX(spec.cx2d),
    courtCenterZ: sport === "badminton" ? 0 : to3dZ(spec.cy2d),
    status: mode === "pvp" ? "lobby" : "playing", winner: null, phase: "serve", phaseTimer: 0,
    playerX: 0, playerZ: spec.halfL * 0.64, playerVx: 0, playerVz: 0,
    opponentX: 0, opponentZ: -spec.halfL * 0.64, opponentVx: 0, opponentVz: 0,
    ballX: 0.36, ballY: 1.18, ballZ: spec.halfL * 0.64 - 0.32,
    ballVx: 0, ballVy: 0, ballVz: 0, targetX: 0, targetZ: -spec.halfL * 0.52,
    playerAimX: 0, playerAimZ: -spec.halfL * 0.58, timeToLand: 0,
    playerSwing: 0, opponentSwing: 0, playerCharge: 0, playerJumpY: 0, opponentJumpY: 0,
    playerSwingKind: "drive", opponentSwingKind: "drive", playerSideHand: 1, opponentSideHand: 1,
    opponentWindup: 0, isSelfSet: false, setWindowTimer: 0, diveSlideT: 0, playerStamina: 100,
    lastSpiritUsed: null, spiritFxSeq: 0, spiritFxX: 0, spiritFxZ: 0,
    awakenBurstSeq: 0, awakenBurstT: 0,
    playerEmoteT: 0, emoteSeq: 0, playerBubbleTimer: 0, bubbleCooldown: 0,
    timingGrade: "none", impactSeq: 0, wallBounceSeq: 0, bounceSeq: 0,
    hitstopTimer: 0, pointOutcome: "none",
    tension: 0, awakening: 0, awakenTimer: 0, spiritCooldown: 0, spiritArmed: false,
    dashCooldown: 0, playerDashT: 0, playerDashDirX: 0, playerDashDirZ: -1,
    opponentSlowTimer: 0, spinKind: "flat",
    playerJumpT: 0, opponentJumpT: 0, playerJumpVy: 0, playerJumpHangT: 0,
    playerDashVx: 0, playerDashVz: 0, oppDashCooldown: 0,
    playerStrikeCooldown: 0, opponentStrikeCooldown: 0,
    playerSpikeCooldown: 0, opponentSpikeCooldown: 0, botReactTimer: 0,
    ballCurveX: 0, ballMagnusY: 0,
    playerScore: 0, opponentScore: 0,
    targetScore: mode === "practice" ? 99 : spec.targetScore,
    serving: "player", lastHitter: null, bouncesOnSide: 0, rallyCount: 0,
    callout: mode === "pvp" ? "Waiting for opponent..." : "Tap any shot to serve",
    cueSeq: 0, lastCue: "none", seq: 1,
    rngState: sport === "badminton" ? 0x51a9c3 : 0x7b42d9, oppMoveX: 0, oppMoveZ: 0,
    playerBuffer: createInputBuffer<{ shot: RacquetShotKind; charge: number }>(240),
    opponentBuffer: createInputBuffer<{ shot: RacquetShotKind; charge: number }>(240),
  };
  resetForServe(s, spec);
  return s;
}

function awardPoint(s: RacquetMatchState, winner: RacquetSide, reason: string): void {
  s.pointOutcome = winner; s.timeToLand = 0; s.opponentWindup = 0;
  s.isSelfSet = false; s.setWindowTimer = 0;
  if (s.mode === "practice") {
    s.serving = "player"; s.phase = "point_pause"; s.phaseTimer = 0.82;
    setRacquetCue(s, "point_player", `${reason} · Rally ${s.rallyCount}`); s.seq += 1;
    return;
  }
  if (winner === "player") s.playerScore += 1; else s.opponentScore += 1;
  s.serving = winner; s.phase = "point_pause";
  const cue: RacquetCueKind = winner === "player" ? "point_player" : "point_opponent";
  if ((winner === "player" ? s.playerScore : s.opponentScore) >= s.targetScore) {
    s.status = "finished"; s.winner = winner; s.phaseTimer = 0;
    setRacquetCue(s, cue, winner === "player" ? "Match point won!" : "Opponent wins match!");
  } else {
    s.phaseTimer = 1.0; setRacquetCue(s, cue, reason);
  }
  s.seq += 1;
}

export function triggerRacquetShot(
  state: RacquetMatchState, shotKind: RacquetShotKind, nowMs: number, side: RacquetSide = "player", charge = 0,
): RacquetMatchState {
  if (state.status !== "playing") return state;
  const buf = side === "player" ? state.playerBuffer : state.opponentBuffer;
  buf.queue({ shot: shotKind, charge: clampVal(charge, 0, 1) }, nowMs);
  if (state.phase === "serve" && state.serving === side) {
    const consumed = buf.consume(nowMs);
    if (consumed) executeRacquetStrike(state, side, consumed.shot, 0, true, consumed.charge);
  }
  return state;
}

/** Real controllable Racket Rivals vertical jump for mid-air Jump-Spikes & Self-Set combos! */
export function triggerRacquetJump(
  state: RacquetMatchState,
  side: RacquetSide = "player",
): RacquetMatchState {
  if (state.status !== "playing") return state;
  if (side === "opponent") {
    if (state.opponentJumpY <= 0.04) {
      state.opponentJumpT = 0.92;
      state.opponentJumpY = 0.14;
      state.seq += 1;
    }
    return state;
  }
  if (state.playerJumpY > 0.04 || state.playerJumpVy > 0.1 || state.playerStamina < RACQUET_JUMP_COST) {
    return state;
  }
  state.playerStamina = Math.max(0, state.playerStamina - RACQUET_JUMP_COST);
  state.playerJumpVy = RACQUET_JUMP_VY;
  state.playerJumpY = 0.04;
  state.playerJumpHangT = 0;
  state.diveSlideT = 0;
  setRacquetCue(state, "jump", state.isSelfSet ? "JUMP SPIKE!" : "");
  state.seq += 1;
  return state;
}

/** Racket Rivals Ground Dive-Save, Mid-Air Dash (Badminton), or Pickleball Quick Split-Step Lunge (`Q`). */
export function triggerRacquetDash(
  state: RacquetMatchState, dirX: number, dirZ: number, side: RacquetSide = "player",
): RacquetMatchState {
  if (state.status !== "playing" || side !== "player" || state.dashCooldown > 0 || state.playerStamina < RACQUET_DASH_COST) {
    return state;
  }
  const spec = RACQUET_SPORT_SPECS[state.sport];
  let dx = dirX, dz = dirZ;
  if (Math.hypot(dx, dz) < 0.15) {
    const aimX = state.isSelfSet ? state.ballX : state.targetX;
    const aimZ = clampVal(state.isSelfSet ? state.ballZ : state.targetZ, 0.9, spec.halfL);
    dx = aimX - state.playerX;
    dz = aimZ - state.playerZ;
  }
  const len = Math.hypot(dx, dz) || 1;
  const isAir = state.playerJumpY > 0.05;
  const shuttleDist = Math.hypot(state.ballX - state.playerX, state.ballZ - state.playerZ);
  const targetDist = Math.hypot(state.targetX - state.playerX, clampVal(state.targetZ, 0.72, spec.halfL) - state.playerZ);
  const incoming = state.phase === "rally" && (state.lastHitter === "opponent" || state.isSelfSet);
  const isDiveSave =
    !isAir &&
    state.sport === "badminton" &&
    incoming &&
    (shuttleDist > 1.8 || targetDist > 1.8) &&
    (Math.abs(state.ballX - state.playerX) > 1.2 || state.ballY < 1.45 || targetDist > 1.8);

  const burst = isAir
    ? (state.sport === "badminton" ? 15.8 : 11.5)
    : isDiveSave
      ? 14.8
      : state.sport === "badminton" ? 13.5 : 10.5;

  state.playerStamina = Math.max(0, state.playerStamina - RACQUET_DASH_COST);
  state.playerDashDirX = dx / len;
  state.playerDashDirZ = dz / len;
  state.playerDashVx = state.playerDashDirX * burst;
  state.playerDashVz = state.playerDashDirZ * burst;

  if (isAir) {
    state.playerJumpVy = Math.max(state.playerJumpVy, 2.35);
    state.playerJumpHangT = Math.max(state.playerJumpHangT, 0.12);
    state.diveSlideT = 0;
    state.playerDashT = 0.24;
    state.dashCooldown = 1.4;
    setRacquetCue(state, "dash", "AIR DASH!");
  } else if (isDiveSave) {
    state.diveSlideT = 0.32;
    state.playerDashT = 0.28;
    state.dashCooldown = 1.5;
    setRacquetCue(state, "dash", "DIVE SAVE!");
  } else {
    state.diveSlideT = 0;
    state.playerDashT = 0.22;
    state.dashCooldown = 1.5;
    setRacquetCue(state, "dash", state.sport === "badminton" ? "DIVE DASH!" : "QUICK LUNGE!");
  }
  state.seq += 1;
  return state;
}

/** Arms your Racket Rivals Spirit Ability (`1`) for the next strike (Badminton). */
export function triggerRacquetSpirit(state: RacquetMatchState): RacquetMatchState {
  if (state.status !== "playing" || state.sport !== "badminton" || !state.skillsEnabled || state.spiritCooldown > 0 || state.spiritArmed) return state;
  state.spiritArmed = true;
  setRacquetCue(state, "spirit", `${state.spirit.toUpperCase()} READY!`);
  state.seq += 1;
  return state;
}

/** Triggers 6-second Golden Awakening Overdrive (`2`) when Awakening gauge reaches 100%. */
export function triggerRacquetAwaken(state: RacquetMatchState): RacquetMatchState {
  if (state.status !== "playing" || state.sport !== "badminton" || !state.skillsEnabled || state.awakening < 100 || state.awakenTimer > 0) return state;
  state.awakening = 0;
  state.awakenTimer = 6.0;
  state.awakenBurstSeq += 1;
  state.awakenBurstT = 0.65;
  state.playerStamina = 100;
  state.dashCooldown = 0;
  state.impactSeq += 1;
  state.hitstopTimer = 0.055;
  setRacquetCue(state, "awaken", "AWAKENED OVERDRIVE!");
  state.seq += 1;
  return state;
}

function stepBotAi(s: RacquetMatchState, spec: SportSpec, dt: number): void {
  const isPro = s.difficulty === "pro";
  const chillScale = s.opponentSlowTimer > 0 ? 0.56 : 1;
  const botSpeed = (s.mode === "practice" ? 7.6 : isPro ? 7.6 : 4.8) * chillScale;
  const incoming = s.phase === "rally" && s.lastHitter === "player";
  const prevOx = s.opponentX, prevOz = s.opponentZ;
  const braceZ = s.isSelfSet ? -spec.halfL * 0.68 : -spec.halfL * 0.56;
  const canTrack = !incoming || s.botReactTimer <= 0 || s.mode === "practice";
  const dx = (incoming && canTrack ? clampVal(s.targetX, -spec.halfW, spec.halfW) : 0) - s.opponentX;
  const dz = (incoming && canTrack ? clampVal(s.targetZ, -spec.halfL, -RACQUET_NET_MIN_Z) : braceZ) - s.opponentZ;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.08) {
    const step = Math.min(dist, botSpeed * dt);
    s.opponentX += (dx / dist) * step; s.opponentZ += (dz / dist) * step;
  }
  const velBlend = 1 - Math.exp(-14 * dt);
  s.opponentVx += ((s.opponentX - prevOx) / dt - s.opponentVx) * velBlend;
  s.opponentVz += ((s.opponentZ - prevOz) / dt - s.opponentVz) * velBlend;

  const smashReady = s.opponentSpikeCooldown <= 0;
  const smashThreat = incoming && smashReady && s.ballZ < 1.2 && s.ballY > 1.5 && s.timeToLand > 0.06 && s.timeToLand < 0.62 && (s.sport === "badminton" || Math.abs(s.opponentZ) > spec.kitchenZ);
  s.opponentWindup += ((smashThreat ? 1 : 0) - s.opponentWindup) * Math.min(1, dt * 10);

  if (s.phase === "serve" && s.serving === "opponent") {
    s.phaseTimer -= dt;
    if (s.phaseTimer <= 0) executeRacquetStrike(s, "opponent", "drive", (nextRacquetRand(s) - 0.5) * 1.0, true, 0);
    return;
  }
  if (!canRacquetStrike(s, spec, "opponent", false)) return;
  const miss = s.mode === "practice" ? 0 : isPro ? 0.035 : 0.18;
  if (s.rallyCount > 2 && nextRacquetRand(s) < miss) return;
  let pick: RacquetShotKind = "drive";
  const playerCampingNet = s.playerZ < spec.halfL * 0.36;
  if (s.mode === "practice") pick = nextRacquetRand(s) < 0.28 ? "lob" : "drive";
  else if (playerCampingNet && nextRacquetRand(s) < (isPro ? 0.84 : 0.64)) {
    pick = "lob";
  } else if (smashReady && s.ballY > 1.55 && (s.sport === "badminton" || Math.abs(s.opponentZ) > spec.kitchenZ)) {
    pick = nextRacquetRand(s) < (isPro ? 0.62 : 0.22) ? "smash" : "drive";
  } else if (s.playerZ > spec.halfL * 0.62 && nextRacquetRand(s) < (isPro ? 0.48 : 0.26)) pick = "drop";
  else if (s.playerZ < spec.halfL * 0.44 && nextRacquetRand(s) < (isPro ? 0.52 : 0.3)) pick = "lob";
  const cornerBias = isPro ? 0.86 : 0.52;
  const bias = s.mode === "practice" ? (nextRacquetRand(s) - 0.5) * 0.65 : s.playerX > 0 ? -cornerBias : cornerBias;
  executeRacquetStrike(s, "opponent", pick, bias, false, isPro ? 0.38 : 0);
}

export function stepRacquetMatch(
  state: RacquetMatchState, input: RacquetInput, dt: number, nowMs: number,
): RacquetMatchState {
  const safeDt = clampVal(dt, 0.001, 0.05), spec = RACQUET_SPORT_SPECS[state.sport];
  if (state.status !== "playing") return state;
  if (input.shot) triggerRacquetShot(state, input.shot, nowMs, "player", input.charge ?? 0);

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - safeDt);
    return state;
  }

  state.playerSwing = Math.max(0, state.playerSwing - safeDt * 2.65);
  state.opponentSwing = Math.max(0, state.opponentSwing - safeDt * 2.65);
  state.playerStrikeCooldown = Math.max(0, state.playerStrikeCooldown - safeDt);
  state.opponentStrikeCooldown = Math.max(0, state.opponentStrikeCooldown - safeDt);
  state.playerSpikeCooldown = Math.max(0, state.playerSpikeCooldown - safeDt);
  state.opponentSpikeCooldown = Math.max(0, state.opponentSpikeCooldown - safeDt);
  state.botReactTimer = Math.max(0, state.botReactTimer - safeDt);
  state.dashCooldown = Math.max(0, state.dashCooldown - safeDt);
  state.spiritCooldown = Math.max(0, state.spiritCooldown - safeDt);
  state.awakenTimer = Math.max(0, state.awakenTimer - safeDt);
  state.awakenBurstT = Math.max(0, state.awakenBurstT - safeDt);
  state.playerEmoteT = Math.max(0, state.playerEmoteT - safeDt);
  state.playerBubbleTimer = Math.max(0, state.playerBubbleTimer - safeDt);
  state.bubbleCooldown = Math.max(0, state.bubbleCooldown - safeDt);
  state.diveSlideT = Math.max(0, state.diveSlideT - safeDt);
  state.opponentSlowTimer = Math.max(0, state.opponentSlowTimer - safeDt);
  if (state.setWindowTimer > 0) {
    state.setWindowTimer = Math.max(0, state.setWindowTimer - safeDt);
    if (state.setWindowTimer <= 0) state.isSelfSet = false;
  }

  const targetCharge = clampVal(input.charging ?? 0, 0, 1);
  state.playerCharge += (targetCharge - state.playerCharge) * Math.min(1, safeDt * 18);
  stepPlayerJumpAndStamina(state, safeDt, targetCharge > 0.05);

  const prevPx = state.playerX, prevPz = state.playerZ;
  const pLen = Math.hypot(input.moveX, input.moveZ);
  const nx = pLen > 1 ? input.moveX / pLen : input.moveX;
  const nz = pLen > 1 ? input.moveZ / pLen : input.moveZ;
  const moveMult = (state.awakenTimer > 0 ? 1.24 : 1) * (targetCharge > 0.05 ? 0.78 : 1);
  let vxMove = nx * spec.speed * moveMult;
  let vzMove = nz * spec.speed * moveMult;
  if (state.playerDashT > 0) {
    state.playerDashT = Math.max(0, state.playerDashT - safeDt);
    vxMove = state.playerDashVx;
    vzMove = state.playerDashVz;
  } else if (state.diveSlideT > 0) {
    const glide = (state.diveSlideT / 0.32) * 0.45;
    vxMove = state.playerDashVx * glide;
    vzMove = state.playerDashVz * glide;
  }
  state.playerX = clampVal(state.playerX + vxMove * safeDt, -spec.halfW - 0.35, spec.halfW + 0.35);
  state.playerZ = clampVal(state.playerZ + vzMove * safeDt, RACQUET_NET_MIN_Z, spec.halfL + 0.65);
  const velBlend = 1 - Math.exp(-16 * safeDt);
  state.playerVx += ((state.playerX - prevPx) / safeDt - state.playerVx) * velBlend;
  state.playerVz += ((state.playerZ - prevPz) / safeDt - state.playerVz) * velBlend;
  updatePlayerAimProjection(state, spec, input, safeDt);

  if (state.mode === "pvp") {
    const prevOx = state.opponentX, prevOz = state.opponentZ;
    const oLen = Math.hypot(state.oppMoveX, state.oppMoveZ);
    const ox = oLen > 1 ? state.oppMoveX / oLen : state.oppMoveX;
    const oz = oLen > 1 ? state.oppMoveZ / oLen : state.oppMoveZ;
    const chill = state.opponentSlowTimer > 0 ? 0.56 : 1;
    state.opponentX = clampVal(state.opponentX + ox * spec.speed * chill * safeDt, -spec.halfW - 0.35, spec.halfW + 0.35);
    state.opponentZ = clampVal(state.opponentZ + oz * spec.speed * chill * safeDt, -spec.halfL - 0.65, -RACQUET_NET_MIN_Z);
    state.opponentVx += ((state.opponentX - prevOx) / safeDt - state.opponentVx) * velBlend;
    state.opponentVz += ((state.opponentZ - prevOz) / safeDt - state.opponentVz) * velBlend;
    state.opponentWindup = Math.max(0, state.opponentWindup - safeDt * 5);
  } else stepBotAi(state, spec, safeDt);

  // 2v2 BWF Doubles Partner Rotation AI (South Ally + North Rival #2)
  if (state.sport === "badminton" && state.format === "2v2") {
    const allyRt = { x: state.allyX ?? -2, z: state.allyZ ?? 4.2, vx: state.allyVx ?? 0, vz: state.allyVz ?? 0, swing: state.allySwing ?? 0, swingKind: state.allySwingKind ?? "drive", jumpY: state.allyJumpY ?? 0, jumpT: state.allyJumpT, sideHand: state.allySideHand ?? 1, strikeCd: state.allyStrikeCd };
    stepDoublesPartnerAI(allyRt, true, state.playerX, state.playerZ, state, spec, safeDt, state.doublesRole, (shot, bias) => executeRacquetStrike(state, "player", shot, bias, false, 0.35), () => nextRacquetRand(state));
    Object.assign(state, { allyX: allyRt.x, allyZ: allyRt.z, allyVx: allyRt.vx, allyVz: allyRt.vz, allySwing: allyRt.swing, allySwingKind: allyRt.swingKind, allyJumpY: allyRt.jumpY, allyJumpT: allyRt.jumpT, allySideHand: allyRt.sideHand, allyStrikeCd: allyRt.strikeCd });

    const r2Rt = { x: state.rival2X ?? 2, z: state.rival2Z ?? -4.2, vx: state.rival2Vx ?? 0, vz: state.rival2Vz ?? 0, swing: state.rival2Swing ?? 0, swingKind: state.rival2SwingKind ?? "drive", jumpY: state.rival2JumpY ?? 0, jumpT: state.rival2JumpT, sideHand: state.rival2SideHand ?? 1, strikeCd: state.rival2StrikeCd };
    stepDoublesPartnerAI(r2Rt, false, state.opponentX, state.opponentZ, state, spec, safeDt, "auto", (shot, bias) => executeRacquetStrike(state, "opponent", shot, bias, false, state.difficulty === "pro" ? 0.35 : 0.1), () => nextRacquetRand(state));
    Object.assign(state, { rival2X: r2Rt.x, rival2Z: r2Rt.z, rival2Vx: r2Rt.vx, rival2Vz: r2Rt.vz, rival2Swing: r2Rt.swing, rival2SwingKind: r2Rt.swingKind, rival2JumpY: r2Rt.jumpY, rival2JumpT: r2Rt.jumpT, rival2SideHand: r2Rt.sideHand, rival2StrikeCd: r2Rt.strikeCd });
  }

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
    state.ballY = state.sport === "pickleball" ? 0.92 : 1.18;
    state.ballZ = (pS ? state.playerZ : state.opponentZ) + (pS ? -0.32 : 0.32);
    state.timeToLand = 0;
    return state;
  }

  if (canRacquetStrike(state, spec, "player")) {
    const q = state.playerBuffer.consume(nowMs);
    if (q) {
      const strikeAimX = input.aimX !== undefined ? clampVal(input.aimX, -1, 1) : nx;
      const strikeAimZ = input.aimZ !== undefined ? clampVal(input.aimZ, -1, 1) : 0;
      executeRacquetStrike(state, "player", q.shot, strikeAimX, false, q.charge, strikeAimZ);
    }
  }
  if (state.mode === "pvp" && canRacquetStrike(state, spec, "opponent")) {
    const q = state.opponentBuffer.consume(nowMs);
    if (q) executeRacquetStrike(state, "opponent", q.shot, state.oppMoveX, false, q.charge);
  }

  const prevZ = state.ballZ;
  const dXZ = Math.exp(-spec.dragXZ * safeDt), dY = Math.exp(-spec.dragY * safeDt);
  state.ballVx = (state.ballVx + state.ballCurveX * safeDt) * dXZ;
  state.ballVz *= dXZ;
  state.ballVy = state.ballVy * dY - (spec.gravity + state.ballMagnusY) * safeDt;
  state.ballX += state.ballVx * safeDt; state.ballY += state.ballVy * safeDt; state.ballZ += state.ballVz * safeDt;
  state.shuttleKph = Math.min(360, Math.round(Math.hypot(state.ballVx, state.ballVy, state.ballVz) * 14.5));
  state.timeToLand = Math.max(0, state.timeToLand - safeDt);

  if (spec.allowWallBounce && state.skillsEnabled && Math.abs(state.ballX) >= spec.wallX) {
    state.ballX = Math.sign(state.ballX) * (spec.wallX - 0.04);
    state.ballVx = -state.ballVx * 0.94;
    state.ballCurveX = -state.ballCurveX * 0.4;
    state.wallBounceSeq += 1;
    state.tension = clampVal(state.tension + 10, 0, 100);
    predictRacquetLanding(state, spec);
    setRacquetCue(state, "wall_bounce", "WALL BOUNCE!");
  }

  if ((prevZ > 0 && state.ballZ <= 0) || (prevZ < 0 && state.ballZ >= 0)) {
    const netRes = state.sport === "badminton"
      ? evaluateNetTapeContact(state.ballY, spec.netH, nextRacquetRand(state))
      : state.ballY < spec.netH - 0.08 ? "fault" : "clear";
    if (netRes === "tumble") {
      state.ballY = spec.netH + 0.06; state.ballVx *= 0.45; state.ballVz *= 0.32; state.ballVy = 1.65;
      predictRacquetLanding(state, spec); setRacquetCue(state, "net", "NET CORD TUMBLE!");
    } else if (netRes === "fault") {
      state.ballVx *= 0.1; state.ballVz *= -0.15;
      setRacquetCue(state, "net", "Net fault!");
      awardPoint(state, state.lastHitter === "opponent" ? "player" : "opponent", "Net fault!");
      return state;
    }
  }

  if (tryBubbleAutoSave(state, spec)) {
    return state;
  }

  if (state.ballY <= 0.08) {
    state.ballY = 0.08;
    const inBounds = Math.abs(state.ballX) <= spec.halfW + 0.42 && Math.abs(state.ballZ) <= spec.halfL + 0.18;
    const onPlayerHalf = state.ballZ >= 0;
    if (!spec.allowBounce) {
      if (!inBounds) {
        const faultWinner: RacquetSide = state.lastHitter === "opponent" ? "player" : "opponent";
        awardPoint(state, faultWinner, "Out!");
      } else {
        awardPoint(state, onPlayerHalf ? "opponent" : "player", onPlayerHalf ? "Opponent point!" : "Nice point!");
      }
      return state;
    }
    state.bouncesOnSide += 1;
    if (state.bouncesOnSide === 1) {
      if (!inBounds) { awardPoint(state, state.lastHitter === "player" ? "opponent" : "player", "Out!"); return state; }
      const isSlice = state.spinKind === "slice";
      const isTopspin = state.spinKind === "topspin";
      const rest = spec.bounceRestitution * (isSlice ? 0.56 : isTopspin ? 1.08 : 1);
      const xzRetain = isSlice ? 0.64 : isTopspin ? 0.96 : 0.86;
      state.ballVy = Math.abs(state.ballVy) * rest;
      state.ballVx *= xzRetain; state.ballVz *= xzRetain;
      state.ballMagnusY = 0;
      state.bounceSeq += 1;
      predictRacquetLanding(state, spec);
      setRacquetCue(state, "bounce", isSlice ? "Dead Kitchen Bounce!" : state.callout);
      return state;
    }
    awardPoint(state, onPlayerHalf ? "opponent" : "player", "Double bounce!");
  }
  return state;
}
