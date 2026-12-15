import { createInputBuffer } from "@/lib/world/game-feel";
import { to3dX, to3dZ } from "@/lib/world/studio/room-types";
import {
  clampVal,
  predictRacquetLanding,
  RACQUET_SPORT_SPECS,
  solveRacquetArc,
  type BadmintonSpiritId,
  type RacquetCueKind,
  type RacquetDifficulty,
  type RacquetInput,
  type RacquetMatchMode,
  type RacquetMatchState,
  type RacquetShotKind,
  type RacquetSide,
  type RacquetSpinKind,
  type RacquetSport,
  type RacquetTimingGrade,
  type SportSpec,
} from "@/lib/world/games/racquet-types";

export * from "@/lib/world/games/racquet-types";

function nextRand(s: RacquetMatchState): number {
  let x = s.rngState | 0;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  s.rngState = x || 0x2f6e2b1;
  return ((x >>> 0) % 10000) / 10000;
}

function resetForServe(s: RacquetMatchState, spec: SportSpec): void {
  const sz = spec.halfL * 0.64, pS = s.serving === "player";
  const sideSign = s.sport === "pickleball" ? ((s.playerScore + s.opponentScore) % 2 === 0 ? 1 : -1) : 0;
  s.playerX = sideSign * 1.45; s.playerZ = sz;
  s.opponentX = -sideSign * 1.45; s.opponentZ = -sz;
  s.bouncesOnSide = 0; s.rallyCount = 0; s.lastHitter = null; s.phase = "serve";
  s.phaseTimer = !pS && s.mode !== "pvp" ? 0.62 : 0;
  s.playerJumpT = 0; s.opponentJumpT = 0; s.playerJumpY = 0; s.opponentJumpY = 0;
  s.playerDashT = 0; s.playerDashVx = 0; s.playerDashVz = 0;
  s.tension = Math.max(0, Math.round(s.tension * 0.25));
  s.ballCurveX = 0; s.ballMagnusY = 0; s.spinKind = "flat"; s.timingGrade = "none";
  s.ballVx = 0; s.ballVy = 0; s.ballVz = 0;
  s.ballX = (pS ? s.playerX : s.opponentX) + (pS ? 0.36 : -0.36);
  s.ballY = s.sport === "pickleball" ? 0.92 : 1.18;
  s.ballZ = (pS ? sz - 0.32 : -sz + 0.32);
  s.targetX = -sideSign * 1.6; s.targetZ = pS ? -spec.halfL * 0.56 : spec.halfL * 0.56;
}

export function createRacquetMatch(
  sport: RacquetSport,
  mode: RacquetMatchMode,
  difficulty: RacquetDifficulty = "casual",
  spirit: BadmintonSpiritId = "curve",
): RacquetMatchState {
  const spec = RACQUET_SPORT_SPECS[sport];
  const s: RacquetMatchState = {
    sport, mode, difficulty, spirit,
    courtCenterX: to3dX(spec.cx2d), courtCenterZ: to3dZ(spec.cy2d),
    status: mode === "pvp" ? "lobby" : "playing", winner: null, phase: "serve", phaseTimer: 0,
    playerX: 0, playerZ: spec.halfL * 0.64, opponentX: 0, opponentZ: -spec.halfL * 0.64,
    ballX: 0.36, ballY: 1.18, ballZ: spec.halfL * 0.64 - 0.32,
    ballVx: 0, ballVy: 0, ballVz: 0, targetX: 0, targetZ: -spec.halfL * 0.52,
    playerSwing: 0, opponentSwing: 0, playerJumpY: 0, opponentJumpY: 0,
    playerSwingKind: "drive", opponentSwingKind: "drive", playerSideHand: 1,
    timingGrade: "none", impactSeq: 0, wallBounceSeq: 0,
    tension: 0, awakening: 0, awakenTimer: 0, spiritCooldown: 0, spiritArmed: false,
    dashCooldown: 0, playerDashT: 0, opponentSlowTimer: 0, spinKind: "flat",
    playerJumpT: 0, opponentJumpT: 0, playerDashVx: 0, playerDashVz: 0, oppDashCooldown: 0,
    ballCurveX: 0, ballMagnusY: 0,
    playerScore: 0, opponentScore: 0,
    targetScore: mode === "practice" ? 99 : spec.targetScore,
    serving: "player", lastHitter: null, bouncesOnSide: 0, rallyCount: 0,
    callout: mode === "pvp" ? "Waiting for opponent..." : "Tap any shot to serve",
    cueSeq: 0, lastCue: "none", seq: 1,
    rngState: sport === "badminton" ? 0x51a9c3 : 0x7b42d9, oppMoveX: 0, oppMoveZ: 0,
    playerBuffer: createInputBuffer<{ shot: RacquetShotKind; charge: number }>(220),
    opponentBuffer: createInputBuffer<{ shot: RacquetShotKind; charge: number }>(220),
  };
  resetForServe(s, spec);
  return s;
}

function setCue(s: RacquetMatchState, cue: RacquetCueKind, callout: string): void {
  s.lastCue = cue; s.cueSeq += 1; s.callout = callout;
}

function executeStrike(
  s: RacquetMatchState, side: RacquetSide, reqShot: RacquetShotKind, aimBiasX: number, isServe: boolean, charge = 0,
): void {
  const spec = RACQUET_SPORT_SPECS[s.sport], isBadminton = s.sport === "badminton";
  const isPlayer = side === "player";
  let shot = reqShot, kitchenFault = false;
  const strikerX = isPlayer ? s.playerX : s.opponentX;
  const strikerZ = isPlayer ? s.playerZ : s.opponentZ;
  const dashIntoKitchen = isPlayer && s.playerDashT > 0 && Math.abs(strikerZ + s.playerDashVz * 0.14) <= spec.kitchenZ;
  if (!isServe && !isBadminton && (shot === "smash" || shot === "drive") && (Math.abs(strikerZ) <= spec.kitchenZ || dashIntoKitchen) && s.bouncesOnSide === 0) {
    shot = "drop"; kitchenFault = true;
  }

  const hitDist = Math.hypot(s.ballX - strikerX, s.ballZ - strikerZ);
  let grade: RacquetTimingGrade = "good";
  const awakenBoost = isPlayer && s.awakenTimer > 0;
  if (!isServe && ((hitDist <= spec.strikeR * 0.66 && s.ballY >= 0.4 && s.ballY <= 2.6) || awakenBoost)) grade = "perfect";
  else if (!isServe && hitDist > spec.strikeR) {
    grade = "early";
    const step = 0.58;
    if (isPlayer) {
      s.playerX = clampVal(s.playerX + (s.ballX - s.playerX) * step, -spec.halfW - 0.45, spec.halfW + 0.45);
      s.playerZ = clampVal(s.playerZ + (s.ballZ - s.playerZ) * step, 0.72, spec.halfL + 0.6);
    } else {
      s.opponentX = clampVal(s.opponentX + (s.ballX - s.opponentX) * step, -spec.halfW - 0.45, spec.halfW + 0.45);
      s.opponentZ = clampVal(s.opponentZ + (s.ballZ - s.opponentZ) * step, -spec.halfL - 0.6, -0.72);
    }
  }
  s.timingGrade = grade;

  // Racket Rivals Spirit Ability & Tension Mechanics (Badminton) vs Pickleball Rivals Spin & Pop-Up
  let usedSpirit: BadmintonSpiritId | null = null;
  if (isBadminton && isPlayer && !isServe && s.spiritArmed) {
    usedSpirit = s.spirit;
    s.spiritArmed = false;
    s.spiritCooldown = 6.5;
    if (usedSpirit === "slam") shot = "smash";
    if (usedSpirit === "frost") s.opponentSlowTimer = 2.4;
  }

  s.ballCurveX = 0;
  s.ballMagnusY = 0;
  let spin: RacquetSpinKind = "flat";

  if (isBadminton) {
    const tDelta = isServe ? 6 : shot === "smash" ? (usedSpirit === "slam" ? 30 : 20)
      : shot === "drop" ? -24 : shot === "lob" ? -16 : 11 + Math.round(charge * 10);
    s.tension = clampVal(s.tension + tDelta + (grade === "perfect" ? 6 : 0), 0, 100);
    if (isPlayer && !isServe && s.awakenTimer <= 0) {
      s.awakening = clampVal(s.awakening + (grade === "perfect" ? 18 : 11) + (shot === "smash" ? 8 : 0), 0, 100);
    }
    if (usedSpirit === "curve" || awakenBoost || charge > 0.55) {
      const curveDir = Math.abs(aimBiasX) > 0.15 ? Math.sign(aimBiasX) : (s.opponentX >= 0 ? -1 : 1);
      s.ballCurveX = curveDir * (usedSpirit === "curve" ? 9.5 : awakenBoost ? 6.8 : 4.2);
      spin = "curve";
    }
  } else {
    // Pickleball Rivals spin physics: Topspin Drive dips fast, Backspin Slice Dink dies inside Kitchen!
    if (!isServe && shot === "drive") { spin = "topspin"; s.ballMagnusY = 3.8; }
    else if (!isServe && shot === "drop") { spin = "slice"; s.ballMagnusY = -1.6; }
  }
  s.spinKind = spin;

  const sign = isPlayer ? -1 : 1;
  const spread = grade === "perfect" ? 0.22 : 0.62;
  // Racket Rivals lets wide directional drives/smashes bank off the glass side walls!
  const wallBankAim = isBadminton && Math.abs(aimBiasX) > 0.72 && (shot === "drive" || shot === "smash");
  const targetSpan = wallBankAim ? spec.wallX + 1.55 : spec.halfW * 0.88;
  const directedX = isServe && !isBadminton
    ? (strikerX >= 0 ? -spec.halfW * 0.54 : spec.halfW * 0.54)
    : Math.abs(aimBiasX) > 0.12
      ? aimBiasX * targetSpan
      : (nextRand(s) - 0.5) * spec.halfW * 1.1;
  const aimX = wallBankAim
    ? directedX
    : clampVal(directedX + (nextRand(s) - 0.5) * spread, -spec.halfW + 0.36, spec.halfW - 0.36);

  const tensionSpeed = isBadminton ? 1 - (s.tension / 100) * 0.28 : 1;
  const chargeSpeed = 1 - clampVal(charge, 0, 1) * 0.16;
  const speedScale = (grade === "perfect" ? 0.89 : 1.0) * tensionSpeed * chargeSpeed * (awakenBoost ? 0.9 : 1);

  let aimZ = sign * spec.halfL * 0.66;
  let flightT = (isBadminton ? 0.98 : 0.84) * speedScale;
  let minNetClearY = spec.netH + 0.24;

  if (isServe) {
    aimZ = sign * spec.halfL * (isBadminton ? 0.58 : 0.72);
    flightT = isBadminton ? 1.1 : 0.94;
    minNetClearY = spec.netH + 0.34;
  } else if (shot === "drop") {
    aimZ = sign * (isBadminton ? 2.05 : spec.kitchenZ * 0.78);
    flightT = (isBadminton ? 0.9 : 0.86) * (grade === "perfect" ? 0.92 : 1);
    minNetClearY = spec.netH + 0.14;
  } else if (shot === "lob") {
    aimZ = sign * spec.halfL * 0.89;
    flightT = isBadminton ? 1.52 : 1.34;
    minNetClearY = spec.netH + 1.38;
  } else if (shot === "smash") {
    aimZ = sign * spec.halfL * (isBadminton ? 0.54 : 0.62);
    flightT = (isBadminton ? (usedSpirit === "slam" ? 0.38 : 0.46) : 0.48) * speedScale;
    minNetClearY = spec.netH + 0.15;
  }

  if (isServe) s.ballY = Math.max(s.ballY, isBadminton ? 1.18 : 0.95);
  else if (shot === "smash") {
    s.ballY = Math.max(s.ballY, isBadminton ? 2.38 : 1.72);
    const jumpH = isBadminton ? (usedSpirit === "slam" ? 0.96 : 0.82) : 0.68;
    if (isPlayer) { s.playerJumpT = 0.86; s.playerJumpY = Math.sin(s.playerJumpT * Math.PI) * jumpH; }
    else { s.opponentJumpT = 0.86; s.opponentJumpY = Math.sin(s.opponentJumpT * Math.PI) * jumpH; }
  } else s.ballY = Math.max(s.ballY, 0.78);

  solveRacquetArc(s, spec, aimX, aimZ, Math.max(0.32, flightT), minNetClearY);
  s.lastHitter = side; s.bouncesOnSide = 0; s.phase = "rally"; s.rallyCount += 1;
  if (isPlayer) {
    s.playerSwing = 1; s.playerSwingKind = shot;
    s.playerSideHand = s.ballX >= s.playerX - 0.15 ? 1 : -1;
  } else {
    s.opponentSwing = 1; s.opponentSwingKind = shot;
  }
  if (shot === "smash" || grade === "perfect" || usedSpirit !== null) s.impactSeq += 1;

  const cue: RacquetCueKind = kitchenFault ? "kitchen_fault" : usedSpirit ? "spirit" : isServe ? "serve" : shot;
  const callout = kitchenFault ? "Kitchen fault!"
    : usedSpirit === "curve" ? "ZEPHYR CURVE!"
      : usedSpirit === "frost" ? "FROST FREEZE!"
        : usedSpirit === "slam" ? "THUNDER SLAM!"
          : isServe ? (isBadminton ? "Play!" : "Diagonal Serve!")
            : shot === "smash" ? (!isBadminton ? "PUT-AWAY SMASH!" : grade === "perfect" ? "PERFECT SMASH!" : "SMASH!")
              : !isBadminton && spin === "topspin" && grade === "perfect" ? "TOPSPIN DRIVE!"
                : !isBadminton && spin === "slice" ? "SLICE DINK!"
                  : grade === "perfect" ? (charge > 0.55 ? "POWER SWING!" : "PERFECT!")
                    : shot === "drop" ? (isBadminton ? "Tight drop!" : "Soft dink!")
                      : shot === "lob" ? (isBadminton ? "Pace Reset Clear!" : "Deep Lob!") : "";
  setCue(s, cue, callout);
  s.seq += 1;
}

function awardPoint(s: RacquetMatchState, winner: RacquetSide, reason: string): void {
  if (s.mode === "practice") {
    s.serving = "player"; s.phase = "point_pause"; s.phaseTimer = 0.82;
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
    s.phaseTimer = 1.0; setCue(s, cue, reason);
  }
  s.seq += 1;
}

function canStrike(s: RacquetMatchState, spec: SportSpec, side: RacquetSide, allowLunge = true): boolean {
  if (s.phase !== "rally" || s.lastHitter === side) return false;
  if (side === "player" ? s.ballZ <= -0.45 : s.ballZ >= 0.45) return false;
  const dx = s.ballX - (side === "player" ? s.playerX : s.opponentX);
  const dz = s.ballZ - (side === "player" ? s.playerZ : s.opponentZ);
  const dashBonus = side === "player" && s.playerDashT > 0 ? 0.55 : 0;
  const r = (allowLunge ? spec.lungeR : spec.strikeR) + dashBonus;
  return dx * dx + dz * dz <= r * r && s.ballY <= 3.4;
}

export function triggerRacquetShot(
  state: RacquetMatchState, shotKind: RacquetShotKind, nowMs: number, side: RacquetSide = "player", charge = 0,
): RacquetMatchState {
  if (state.status !== "playing") return state;
  const buf = side === "player" ? state.playerBuffer : state.opponentBuffer;
  buf.queue({ shot: shotKind, charge: clampVal(charge, 0, 1) }, nowMs);
  if (state.phase === "serve" && state.serving === side) {
    const consumed = buf.consume(nowMs);
    if (consumed) executeStrike(state, side, consumed.shot, 0, true, consumed.charge);
  }
  return state;
}

/** Racket Rivals Dive/Dash (Badminton) or Pickleball Quick Split-Step Lunge (`Q` / `DASH`). */
export function triggerRacquetDash(
  state: RacquetMatchState, dirX: number, dirZ: number, side: RacquetSide = "player",
): RacquetMatchState {
  if (state.status !== "playing" || side !== "player" || state.dashCooldown > 0) return state;
  const spec = RACQUET_SPORT_SPECS[state.sport];
  let dx = dirX, dz = dirZ;
  if (Math.hypot(dx, dz) < 0.15) {
    dx = state.targetX - state.playerX;
    dz = clampVal(state.targetZ, 0.9, spec.halfL) - state.playerZ;
  }
  const len = Math.hypot(dx, dz) || 1;
  const burst = state.sport === "badminton" ? 13.5 : 10.5;
  state.playerDashVx = (dx / len) * burst;
  state.playerDashVz = (dz / len) * burst;
  state.playerDashT = 0.22;
  state.dashCooldown = 1.5;
  setCue(state, "dash", state.sport === "badminton" ? "DIVE DASH!" : "QUICK LUNGE!");
  state.seq += 1;
  return state;
}

/** Arms your Racket Rivals Spirit Ability (`1`) for the next strike (Badminton). */
export function triggerRacquetSpirit(state: RacquetMatchState): RacquetMatchState {
  if (state.status !== "playing" || state.sport !== "badminton" || state.spiritCooldown > 0 || state.spiritArmed) return state;
  state.spiritArmed = true;
  setCue(state, "spirit", `${state.spirit.toUpperCase()} READY!`);
  state.seq += 1;
  return state;
}

/** Triggers 6-second Golden Awakening Overdrive (`2`) when Awakening gauge reaches 100%. */
export function triggerRacquetAwaken(state: RacquetMatchState): RacquetMatchState {
  if (state.status !== "playing" || state.sport !== "badminton" || state.awakening < 100 || state.awakenTimer > 0) return state;
  state.awakening = 0;
  state.awakenTimer = 6.0;
  state.impactSeq += 1;
  setCue(state, "awaken", "AWAKENED OVERDRIVE!");
  state.seq += 1;
  return state;
}

function stepBotAi(s: RacquetMatchState, spec: SportSpec, dt: number): void {
  const isPro = s.difficulty === "pro";
  const chillScale = s.opponentSlowTimer > 0 ? 0.56 : 1;
  const botSpeed = (s.mode === "practice" ? 7.8 : isPro ? 7.4 : 5.4) * chillScale;
  const incoming = s.phase === "rally" && s.lastHitter === "player";
  const dx = (incoming ? clampVal(s.targetX, -spec.halfW, spec.halfW) : 0) - s.opponentX;
  const dz = (incoming ? clampVal(s.targetZ, -spec.halfL, -0.95) : -spec.halfL * 0.5) - s.opponentZ;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.08) {
    const step = Math.min(dist, botSpeed * dt);
    s.opponentX += (dx / dist) * step; s.opponentZ += (dz / dist) * step;
  }
  if (s.phase === "serve" && s.serving === "opponent") {
    s.phaseTimer -= dt;
    if (s.phaseTimer <= 0) executeStrike(s, "opponent", "drive", (nextRand(s) - 0.5) * 1.0, true, 0);
    return;
  }
  if (!canStrike(s, spec, "opponent", false)) return;
  const miss = s.mode === "practice" ? 0 : isPro ? 0.045 : 0.13;
  if (s.rallyCount > 2 && nextRand(s) < miss) return;
  let pick: RacquetShotKind = "drive";
  if (s.mode === "practice") pick = nextRand(s) < 0.28 ? "lob" : "drive";
  else if (s.ballY > 1.55 && (s.sport === "badminton" || Math.abs(s.opponentZ) > spec.kitchenZ)) {
    pick = isPro && nextRand(s) < 0.56 ? "smash" : "drive";
  } else if (s.playerZ > spec.halfL * 0.62 && nextRand(s) < 0.44) pick = "drop";
  else if (s.playerZ < spec.halfL * 0.36 && nextRand(s) < 0.46) pick = "lob";
  const bias = s.mode === "practice" ? (nextRand(s) - 0.5) * 0.65 : s.playerX > 0 ? -0.82 : 0.82;
  executeStrike(s, "opponent", pick, bias, false, isPro ? 0.35 : 0);
}

export function stepRacquetMatch(
  state: RacquetMatchState, input: RacquetInput, dt: number, nowMs: number,
): RacquetMatchState {
  const safeDt = clampVal(dt, 0.001, 0.05), spec = RACQUET_SPORT_SPECS[state.sport];
  state.playerSwing = Math.max(0, state.playerSwing - safeDt * 3.8);
  state.opponentSwing = Math.max(0, state.opponentSwing - safeDt * 3.8);
  state.playerJumpT = Math.max(0, state.playerJumpT - safeDt * 2.5);
  state.opponentJumpT = Math.max(0, state.opponentJumpT - safeDt * 2.5);
  state.playerJumpY = state.playerJumpT > 0 ? Math.sin(state.playerJumpT * Math.PI) * 0.82 : 0;
  state.opponentJumpY = state.opponentJumpT > 0 ? Math.sin(state.opponentJumpT * Math.PI) * 0.82 : 0;
  state.dashCooldown = Math.max(0, state.dashCooldown - safeDt);
  state.spiritCooldown = Math.max(0, state.spiritCooldown - safeDt);
  state.awakenTimer = Math.max(0, state.awakenTimer - safeDt);
  state.opponentSlowTimer = Math.max(0, state.opponentSlowTimer - safeDt);
  if (state.status !== "playing") return state;
  if (input.shot) triggerRacquetShot(state, input.shot, nowMs, "player", input.charge ?? 0);

  const pLen = Math.hypot(input.moveX, input.moveZ);
  const nx = pLen > 1 ? input.moveX / pLen : input.moveX;
  const nz = pLen > 1 ? input.moveZ / pLen : input.moveZ;
  const moveMult = state.awakenTimer > 0 ? 1.24 : 1;
  let vxMove = nx * spec.speed * moveMult;
  let vzMove = nz * spec.speed * moveMult;
  if (state.playerDashT > 0) {
    state.playerDashT = Math.max(0, state.playerDashT - safeDt);
    vxMove = state.playerDashVx;
    vzMove = state.playerDashVz;
  }
  state.playerX = clampVal(state.playerX + vxMove * safeDt, -spec.halfW - 0.35, spec.halfW + 0.35);
  state.playerZ = clampVal(state.playerZ + vzMove * safeDt, 0.72, spec.halfL + 0.65);

  if (state.mode === "pvp") {
    const oLen = Math.hypot(state.oppMoveX, state.oppMoveZ);
    const ox = oLen > 1 ? state.oppMoveX / oLen : state.oppMoveX;
    const oz = oLen > 1 ? state.oppMoveZ / oLen : state.oppMoveZ;
    const chill = state.opponentSlowTimer > 0 ? 0.56 : 1;
    state.opponentX = clampVal(state.opponentX + ox * spec.speed * chill * safeDt, -spec.halfW - 0.35, spec.halfW + 0.35);
    state.opponentZ = clampVal(state.opponentZ + oz * spec.speed * chill * safeDt, -spec.halfL - 0.65, -0.72);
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
    state.ballY = state.sport === "pickleball" ? 0.92 : 1.18;
    state.ballZ = (pS ? state.playerZ : state.opponentZ) + (pS ? -0.32 : 0.32);
    return state;
  }

  if (canStrike(state, spec, "player")) {
    const q = state.playerBuffer.consume(nowMs);
    if (q) executeStrike(state, "player", q.shot, nx, false, q.charge);
  }
  if (state.mode === "pvp" && canStrike(state, spec, "opponent")) {
    const q = state.opponentBuffer.consume(nowMs);
    if (q) executeStrike(state, "opponent", q.shot, state.oppMoveX, false, q.charge);
  }

  const prevZ = state.ballZ;
  const dXZ = Math.exp(-spec.dragXZ * safeDt), dY = Math.exp(-spec.dragY * safeDt);
  state.ballVx = (state.ballVx + state.ballCurveX * safeDt) * dXZ;
  state.ballVz *= dXZ;
  state.ballVy = state.ballVy * dY - (spec.gravity + state.ballMagnusY) * safeDt;
  state.ballX += state.ballVx * safeDt; state.ballY += state.ballVy * safeDt; state.ballZ += state.ballVz * safeDt;

  // Racket Rivals Glass Side-Wall Ricochet!
  if (spec.allowWallBounce && Math.abs(state.ballX) >= spec.wallX) {
    state.ballX = Math.sign(state.ballX) * (spec.wallX - 0.04);
    state.ballVx = -state.ballVx * 0.94;
    state.ballCurveX = -state.ballCurveX * 0.4;
    state.wallBounceSeq += 1;
    state.tension = clampVal(state.tension + 10, 0, 100);
    predictRacquetLanding(state, spec);
    setCue(state, "wall_bounce", "WALL BOUNCE!");
  }

  if (((prevZ > 0 && state.ballZ <= 0) || (prevZ < 0 && state.ballZ >= 0)) && state.ballY < spec.netH - 0.08) {
    state.ballVx *= 0.1; state.ballVz *= -0.15;
    setCue(state, "net", "Net fault!");
    awardPoint(state, state.lastHitter === "player" ? "opponent" : "player", "Net fault!");
    return state;
  }

  if (state.ballY <= 0.08) {
    state.ballY = 0.08;
    const inBounds = Math.abs(state.ballX) <= spec.halfW + 0.42 && Math.abs(state.ballZ) <= spec.halfL + 0.18;
    const onPlayerHalf = state.ballZ >= 0;
    if (!spec.allowBounce) {
      if (!inBounds) awardPoint(state, state.lastHitter === "player" ? "opponent" : "player", "Out!");
      else awardPoint(state, onPlayerHalf ? "opponent" : "player", onPlayerHalf ? "Opponent point!" : "Nice point!");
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
      predictRacquetLanding(state, spec);
      setCue(state, "bounce", isSlice ? "Dead Kitchen Bounce!" : state.callout);
      return state;
    }
    awardPoint(state, onPlayerHalf ? "opponent" : "player", "Double bounce!");
  }
  return state;
}
