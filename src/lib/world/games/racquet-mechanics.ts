import { evaluateBwfHitQuality } from "@/lib/world/games/racquet-doubles";
import {
  clampVal, predictRacquetLanding, RACQUET_NET_MIN_Z, RACQUET_SPIKE_COOLDOWN, RACQUET_SPORT_SPECS,
  RACQUET_STRIKE_COOLDOWN, solveRacquetArc, type BadmintonSpiritId, type RacquetCueKind,
  type RacquetInput, type RacquetMatchState, type RacquetShotKind, type RacquetSide,
  type RacquetSpinKind, type RacquetTimingGrade, type SportSpec,
} from "@/lib/world/games/racquet-types";

export const RACQUET_JUMP_VY = 6.9;
export const RACQUET_JUMP_GRAVITY = 18.5;
export const RACQUET_JUMP_COST = 14;
export const RACQUET_DASH_COST = 24;
export const RACQUET_CHARGE_DRAIN_PER_SEC = 18;
export const RACQUET_STAMINA_REGEN = 34;
export const RACQUET_AWAKEN_STAMINA_REGEN = 58;
export const RACQUET_EMOTE_DURATION = 0.85;
export const RACQUET_BUBBLE_DURATION = 0.85;
export const RACQUET_BUBBLE_COOLDOWN = 7.0;

export function nextRacquetRand(s: RacquetMatchState): number {
  let x = s.rngState | 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  s.rngState = x || 0x2f6e2b1;
  return ((x >>> 0) % 10000) / 10000;
}

export function setRacquetCue(s: RacquetMatchState, cue: RacquetCueKind, callout: string): void {
  s.lastCue = cue;
  s.cueSeq += 1;
  s.callout = callout;
}

/** Checks strike reach including lunge, dash/dive-save bonus, airborne jump height, and Self-Set window. */
export function canRacquetStrike(
  s: RacquetMatchState,
  spec: SportSpec,
  side: RacquetSide,
  allowLunge = true,
): boolean {
  const canHitSelfSet = s.isSelfSet && side === "player";
  if (s.phase !== "rally" || (s.lastHitter === side && !canHitSelfSet)) return false;
  if (!canHitSelfSet && (side === "player" ? s.playerStrikeCooldown : s.opponentStrikeCooldown) > 0) return false;
  if (side === "player" ? s.ballZ < 0.25 : s.ballZ > -0.25) return false;
  const dx = s.ballX - (side === "player" ? s.playerX : s.opponentX);
  const dz = s.ballZ - (side === "player" ? s.playerZ : s.opponentZ);
  const dashBonus = side === "player" && s.playerDashT > 0 ? 0.55 : 0;
  const diveBonus = side === "player" && s.diveSlideT > 0 ? 0.65 : 0;
  const bubbleBonus = side === "player" && s.playerBubbleTimer > 0 ? 1.15 : 0;
  const setBonus = canHitSelfSet ? 0.45 : 0;
  const r = (allowLunge ? spec.lungeR : spec.strikeR) + Math.max(dashBonus, diveBonus) + setBonus + bubbleBonus;
  const jumpReach = (side === "player" ? s.playerJumpY : s.opponentJumpY) * 1.35;
  const maxY = 2.35 + jumpReach + (canHitSelfSet ? 1.15 : 0) + (bubbleBonus > 0 ? 0.65 : 0);
  return dx * dx + dz * dz <= r * r && s.ballY <= maxY;
}

/** Steps athletic jump physics with apex hang-time + regenerating Racket Rivals stamina. */
export function stepPlayerJumpAndStamina(
  s: RacquetMatchState,
  safeDt: number,
  isCharging: boolean,
): void {
  if (s.playerJumpHangT > 0) {
    s.playerJumpHangT = Math.max(0, s.playerJumpHangT - safeDt);
    s.playerJumpVy *= Math.exp(-14 * safeDt);
    s.playerJumpY = Math.max(0, s.playerJumpY + s.playerJumpVy * safeDt * 0.35);
  } else if (s.playerJumpY > 0 || s.playerJumpVy > 0) {
    s.playerJumpVy -= RACQUET_JUMP_GRAVITY * safeDt;
    s.playerJumpY += s.playerJumpVy * safeDt;
    if (s.playerJumpY <= 0) {
      s.playerJumpY = 0;
      s.playerJumpVy = 0;
    }
  }

  s.opponentJumpT = Math.max(0, s.opponentJumpT - safeDt * 2.35);
  s.opponentJumpY = s.opponentJumpT > 0 ? Math.sin(s.opponentJumpT * Math.PI) * 0.84 : 0;

  if (isCharging && s.phase === "rally") {
    s.playerStamina = Math.max(0, s.playerStamina - RACQUET_CHARGE_DRAIN_PER_SEC * safeDt);
  } else {
    const regen = s.awakenTimer > 0 ? RACQUET_AWAKEN_STAMINA_REGEN : RACQUET_STAMINA_REGEN;
    s.playerStamina = Math.min(100, s.playerStamina + regen * safeDt);
  }
}

/** Smoothly projects where the player's next strike lands on the opponent's court for 2D 3D aim arrows. */
export function updatePlayerAimProjection(
  s: RacquetMatchState,
  spec: SportSpec,
  input: RacquetInput,
  safeDt: number,
): void {
  const hasAimX = input.aimX !== undefined;
  const hasAimZ = input.aimZ !== undefined;
  const aimBiasX = clampVal(hasAimX ? input.aimX! : input.moveX, -1, 1);
  const aimBiasZ = clampVal(hasAimZ ? input.aimZ! : 0, -1, 1);
  const desiredX =
    hasAimX || Math.abs(aimBiasX) > 0.06
      ? clampVal(aimBiasX * spec.halfW * 0.88, -spec.halfW + 0.4, spec.halfW - 0.4)
      : clampVal(-s.playerX * 0.52, -spec.halfW * 0.65, spec.halfW * 0.65);

  let desiredZ: number;
  if (s.playerJumpY > 0.22 || s.isSelfSet) {
    desiredZ = -spec.halfL * (hasAimZ ? clampVal(0.48 - aimBiasZ * 0.22, 0.26, 0.82) : 0.48);
  } else if (hasAimZ) {
    if (aimBiasZ <= 0) {
      desiredZ = -spec.halfL * (0.58 - aimBiasZ * 0.32);
    } else {
      const midZ = spec.halfL * 0.58;
      const nearZ = s.sport === "badminton" ? 1.85 : spec.kitchenZ * 0.78;
      desiredZ = -(midZ + (nearZ - midZ) * aimBiasZ);
    }
  } else {
    const depthFactor =
      0.56 + clampVal((s.playerZ / spec.halfL) * 0.16 + s.playerCharge * 0.12 - input.moveZ * 0.08, -0.14, 0.22);
    desiredZ = -spec.halfL * depthFactor;
  }
  desiredZ = clampVal(desiredZ, -spec.halfL + 0.55, -1.65);

  const blend = 1 - Math.exp(-16 * safeDt);
  s.playerAimX += (desiredX - s.playerAimX) * blend;
  s.playerAimZ += (desiredZ - s.playerAimZ) * blend;
}

/** Pops an incoming Badminton shuttle straight up on the player's own side for a Self-Set -> Jump-Spike! */
function executeBadmintonSelfSet(
  s: RacquetMatchState,
  spec: SportSpec,
  aimBiasX: number,
): void {
  const setTargetX = clampVal(s.playerX + aimBiasX * 0.72, -spec.halfW + 0.65, spec.halfW - 0.65);
  const setTargetZ = clampVal(s.playerZ - 1.25, 1.35, spec.halfL - 0.75);

  s.ballY = Math.max(s.ballY, 1.15);
  s.ballVx = (setTargetX - s.ballX) / 0.68;
  s.ballVz = (setTargetZ - s.ballZ) / 0.68;
  s.ballVy = 7.4;
  s.ballCurveX = 0;
  s.ballMagnusY = 0;
  s.spinKind = "flat";

  s.isSelfSet = true;
  s.setWindowTimer = 1.25;
  s.lastHitter = null;
  s.bouncesOnSide = 0;
  s.phase = "rally";
  s.rallyCount += 1;

  s.playerSwing = 1;
  s.playerSwingKind = "set";
  s.playerCharge = 0;
  s.playerSideHand = s.ballX >= s.playerX - 0.15 ? 1 : -1;
  s.tension = clampVal(s.tension + 8, 0, 100);
  if (s.awakenTimer <= 0) s.awakening = clampVal(s.awakening + 6, 0, 100);

  predictRacquetLanding(s, spec);
  setRacquetCue(s, "set", "SET UP! JUMP & SPIKE!");
  s.seq += 1;
}

function recordSpiritFxAnchor(
  s: RacquetMatchState,
  spec: SportSpec,
  usedSpirit: BadmintonSpiritId,
  aimX: number,
  aimZ: number,
): void {
  s.lastSpiritUsed = usedSpirit;
  s.spiritFxSeq += 1;
  if (usedSpirit === "frost") {
    s.spiritFxX = s.opponentX;
    s.spiritFxZ = s.opponentZ;
  } else if (usedSpirit === "slam") {
    s.spiritFxX = clampVal(aimX, -spec.halfW, spec.halfW);
    s.spiritFxZ = clampVal(aimZ, -spec.halfL, spec.halfL);
  } else {
    s.spiritFxX = s.ballX;
    s.spiritFxZ = s.ballZ;
  }
}

function resolveStrikeCue(params: {
  isBadminton: boolean;
  isServe: boolean;
  kitchenFault: boolean;
  usedSpirit: BadmintonSpiritId | null;
  isJumpSpike: boolean;
  wasSelfSetSpike: boolean;
  awakenBoost: boolean;
  shot: RacquetShotKind;
  spin: RacquetSpinKind;
  grade: RacquetTimingGrade;
  charge: number;
}): { cue: RacquetCueKind; callout: string } {
  const {
    isBadminton, isServe, kitchenFault, usedSpirit, isJumpSpike,
    wasSelfSetSpike, awakenBoost, shot, spin, grade, charge,
  } = params;

  if (kitchenFault) return { cue: "kitchen_fault", callout: "Kitchen fault!" };
  if (usedSpirit) {
    const label = usedSpirit === "curve" ? "ZEPHYR CURVE!" : usedSpirit === "frost" ? "FROST FREEZE!" : "THUNDER SLAM!";
    return { cue: "spirit", callout: label };
  }
  if (isServe) return { cue: "serve", callout: isBadminton ? "Play!" : "Diagonal Serve!" };
  if (isJumpSpike) return { cue: "spike", callout: wasSelfSetSpike || awakenBoost ? "METEOR SPIKE!" : "JUMP SPIKE!" };
  if (wasSelfSetSpike) return { cue: "spike", callout: "SET SPIKE!" };
  if (shot === "smash") {
    return { cue: "smash", callout: !isBadminton ? "PUT-AWAY SMASH!" : grade === "perfect" ? "PERFECT SMASH!" : "SMASH!" };
  }
  if (!isBadminton && spin === "topspin" && grade === "perfect") return { cue: shot, callout: "TOPSPIN DRIVE!" };
  if (!isBadminton && spin === "slice") return { cue: shot, callout: "SLICE DINK!" };
  if (grade === "perfect") return { cue: shot, callout: charge > 0.55 ? "POWER SWING!" : "PERFECT!" };
  if (shot === "drop") return { cue: "drop", callout: isBadminton ? "Tight drop!" : "Soft dink!" };
  if (shot === "lob") return { cue: "lob", callout: isBadminton ? "Pace Reset Clear!" : "Deep Lob!" };
  return { cue: shot, callout: "" };
}

/** Triggers brief celebratory court emote flourish (`V`) without blocking movement or strikes. */
export function triggerRacquetEmote(state: RacquetMatchState): RacquetMatchState {
  if (state.status !== "playing") return state;
  state.playerEmoteT = RACQUET_EMOTE_DURATION;
  state.emoteSeq += 1;
  setRacquetCue(state, "emote", "COURT FLEX!");
  state.seq += 1;
  return state;
}

/** Activates Badminton Bubble Guard (`B`): 0.85s protective aura expanding reach & auto-lifting diving saves (7s CD). */
export function triggerRacquetBubble(state: RacquetMatchState): RacquetMatchState {
  if (state.status !== "playing" || state.sport !== "badminton" || !state.skillsEnabled || state.bubbleCooldown > 0 || state.playerBubbleTimer > 0) return state;
  state.playerBubbleTimer = RACQUET_BUBBLE_DURATION; state.bubbleCooldown = RACQUET_BUBBLE_COOLDOWN;
  setRacquetCue(state, "bubble", "BUBBLE GUARD!"); state.seq += 1; return state;
}

/** Auto-pops low wide incoming badminton shots safely high back into play while Bubble Guard (`B`) is active. */
export function tryBubbleAutoSave(s: RacquetMatchState, spec: SportSpec): boolean {
  if (
    s.sport !== "badminton" ||
    s.phase !== "rally" ||
    s.playerBubbleTimer <= 0 ||
    s.lastHitter !== "opponent" ||
    s.isSelfSet ||
    s.ballZ <= 0 ||
    s.ballVy >= 0 ||
    s.ballY > 0.68
  ) {
    return false;
  }
  const dx = s.ballX - s.playerX;
  const dz = s.ballZ - s.playerZ;
  const maxR = spec.lungeR + 1.35;
  if (dx * dx + dz * dz > maxR * maxR) return false;

  s.ballY = Math.max(s.ballY, 0.85);
  s.ballCurveX = 0;
  s.ballMagnusY = 0;
  s.spinKind = "flat";
  const aimX = clampVal(-s.opponentX * 0.45, -spec.halfW * 0.65, spec.halfW * 0.65);
  const aimZ = -spec.halfL * 0.8;
  solveRacquetArc(s, spec, aimX, aimZ, 1.48, spec.netH + 1.38);

  s.playerBubbleTimer = 0;
  s.playerEmoteT = 0;
  s.lastHitter = "player";
  s.bouncesOnSide = 0;
  s.rallyCount += 1;
  s.tension = clampVal(s.tension - 18, 0, 100);
  s.playerSwing = 0.88;
  s.playerSwingKind = "lob";
  s.playerCharge = 0;
  s.playerSideHand = s.ballX >= s.playerX - 0.15 ? 1 : -1;
  s.timingGrade = "good";
  s.impactSeq += 1;
  setRacquetCue(s, "bubble", "BUBBLE SAVE!");
  s.seq += 1;
  return true;
}

/** Executes a Badminton or Pickleball strike including Self-Set, Jump-Spike, 2D Aim, Spirits, and Kitchen NVZ faults. */
export function executeRacquetStrike(
  s: RacquetMatchState,
  side: RacquetSide,
  reqShot: RacquetShotKind,
  aimBiasX: number,
  isServe: boolean,
  charge = 0,
  aimBiasZ = 0,
): void {
  const spec = RACQUET_SPORT_SPECS[s.sport], isBadminton = s.sport === "badminton";
  const isPlayer = side === "player";
  const aimZIn = clampVal(aimBiasZ, -1, 1);
  if (isPlayer) s.playerEmoteT = 0;

  if (!isServe && reqShot === "set") {
    if (isBadminton && isPlayer && !s.isSelfSet) {
      executeBadmintonSelfSet(s, spec, aimBiasX);
      return;
    }
    reqShot = "drop";
  }

  const wasSelfSet = isPlayer && s.isSelfSet;
  s.isSelfSet = false;
  s.setWindowTimer = 0;

  let shot: RacquetShotKind = reqShot;
  let kitchenFault = false;
  const strikerX = isPlayer ? s.playerX : s.opponentX;
  const strikerZ = isPlayer ? s.playerZ : s.opponentZ;
  const dashIntoKitchen = isPlayer && s.playerDashT > 0 && Math.abs(strikerZ + s.playerDashVz * 0.14) <= spec.kitchenZ;
  if (!isServe && !isBadminton && (shot === "smash" || shot === "drive") && (Math.abs(strikerZ) <= spec.kitchenZ || dashIntoKitchen) && s.bouncesOnSide === 0) {
    shot = "drop"; kitchenFault = true;
  }

  const isAirborne = isPlayer && !isServe && s.playerJumpY > 0.22;
  let isJumpSpike = isBadminton && isAirborne && (shot === "drive" || shot === "smash");
  let wasSelfSetSpike = isBadminton && wasSelfSet && (shot === "drive" || shot === "smash");
  if (isJumpSpike || wasSelfSetSpike) shot = "smash";
  else if (isBadminton && isPlayer && !isServe && shot === "drive") {
    if (aimZIn <= -0.58 && charge < 0.52) shot = "lob";
    else if (aimZIn >= 0.58 && charge < 0.38) shot = "drop";
  }
  const spikeCd = isPlayer ? s.playerSpikeCooldown : s.opponentSpikeCooldown;
  if (!isServe && shot === "smash") {
    if (spikeCd > 0) { shot = "drive"; isJumpSpike = false; wasSelfSetSpike = false; }
    else if (isPlayer) s.playerSpikeCooldown = s.awakenTimer > 0 ? RACQUET_SPIKE_COOLDOWN[s.sport] * 0.5 : RACQUET_SPIKE_COOLDOWN[s.sport];
    else s.opponentSpikeCooldown = RACQUET_SPIKE_COOLDOWN[s.sport];
  }
  if (isPlayer) { s.playerStrikeCooldown = RACQUET_STRIKE_COOLDOWN; s.botReactTimer = s.difficulty === "pro" ? 0.06 : 0.22; }
  else s.opponentStrikeCooldown = RACQUET_STRIKE_COOLDOWN;

  const hitDist = Math.hypot(s.ballX - strikerX, s.ballZ - strikerZ);
  let grade: RacquetTimingGrade = "good";
  const awakenBoost = isPlayer && s.awakenTimer > 0;
  const bubbleGuardOn = isPlayer && s.playerBubbleTimer > 0;
  if (!isServe && ((hitDist <= spec.strikeR * 0.7 && s.ballY >= 0.38 && s.ballY <= 2.65) || awakenBoost || isJumpSpike || wasSelfSetSpike)) {
    grade = "perfect";
  } else if (!isServe && hitDist > spec.strikeR) {
    grade = bubbleGuardOn ? "good" : "early";
    const step = 0.42;
    if (isPlayer) {
      const nextX = clampVal(s.playerX + (s.ballX - s.playerX) * step, -spec.halfW - 0.45, spec.halfW + 0.45);
      const nextZ = clampVal(s.playerZ + (s.ballZ - s.playerZ) * step, RACQUET_NET_MIN_Z, spec.halfL + 0.6);
      s.playerVx = (nextX - s.playerX) * 8; s.playerVz = (nextZ - s.playerZ) * 8;
      s.playerX = nextX; s.playerZ = nextZ;
    } else {
      const nextX = clampVal(s.opponentX + (s.ballX - s.opponentX) * step, -spec.halfW - 0.45, spec.halfW + 0.45);
      const nextZ = clampVal(s.opponentZ + (s.ballZ - s.opponentZ) * step, -spec.halfL - 0.6, -RACQUET_NET_MIN_Z);
      s.opponentVx = (nextX - s.opponentX) * 8; s.opponentVz = (nextZ - s.opponentZ) * 8;
      s.opponentX = nextX; s.opponentZ = nextZ;
    }
  }
  s.timingGrade = grade;
  if (isBadminton) {
    s.hitQuality = isServe ? "GOOD" : evaluateBwfHitQuality(hitDist, spec.strikeR, isPlayer && s.diveSlideT > 0, isAirborne);
  }

  let usedSpirit: BadmintonSpiritId | null = null;
  if (isBadminton && s.skillsEnabled && isPlayer && !isServe && s.spiritArmed) {
    usedSpirit = s.spirit;
    s.spiritArmed = false;
    s.spiritCooldown = 6.5;
    if (usedSpirit === "slam") shot = "smash";
    if (usedSpirit === "frost") s.opponentSlowTimer = 2.4;
  }

  s.ballCurveX = 0; s.ballMagnusY = 0;
  let spin: RacquetSpinKind = "flat";

  if (isBadminton) {
    const tDelta = isServe ? 6 : wasSelfSetSpike ? 26
      : shot === "smash" ? (usedSpirit === "slam" ? 30 : isJumpSpike ? 24 : 20)
        : shot === "drop" ? -24 : shot === "lob" ? -16 : 11 + Math.round(charge * 10);
    s.tension = clampVal(s.tension + tDelta + (grade === "perfect" ? 6 : 0), 0, 100);
    if (isPlayer && !isServe && s.awakenTimer <= 0) {
      const awkGain = wasSelfSetSpike ? 22 : (grade === "perfect" ? 18 : 11) + (shot === "smash" ? 8 : 0);
      s.awakening = clampVal(s.awakening + awkGain, 0, 100);
    }
    if (usedSpirit === "curve" || awakenBoost || charge > 0.55) {
      const curveDir = Math.abs(aimBiasX) > 0.15 ? Math.sign(aimBiasX) : (s.opponentX >= 0 ? -1 : 1);
      s.ballCurveX = curveDir * (usedSpirit === "curve" ? 9.5 : awakenBoost ? 6.8 : 4.2);
      spin = "curve";
    }
  } else {
    if (!isServe && shot === "drive") { spin = "topspin"; s.ballMagnusY = 3.8; }
    else if (!isServe && shot === "drop") { spin = "slice"; s.ballMagnusY = -1.6; }
  }
  s.spinKind = spin;

  const sign = isPlayer ? -1 : 1;
  const spread = grade === "perfect" ? 0.2 : 0.58;
  const wallBankAim = isBadminton && Math.abs(aimBiasX) > 0.72 && (shot === "drive" || shot === "smash");
  const targetSpan = wallBankAim ? spec.wallX + 1.55 : spec.halfW * 0.88;
  const directedX = isServe && !isBadminton
    ? (strikerX >= 0 ? -spec.halfW * 0.54 : spec.halfW * 0.54)
    : Math.abs(aimBiasX) > 0.12
      ? aimBiasX * targetSpan
      : (nextRacquetRand(s) - 0.5) * spec.halfW * 1.1;
  const aimX = wallBankAim
    ? directedX
    : clampVal(directedX + (nextRacquetRand(s) - 0.5) * spread, -spec.halfW + 0.36, spec.halfW - 0.36);

  const tensionSpeed = isBadminton ? 1 - (s.tension / 100) * 0.28 : 1;
  const chargeSpeed = 1 - clampVal(charge, 0, 1) * 0.16;
  const speedScale = (grade === "perfect" ? 0.89 : 1.0) * tensionSpeed * chargeSpeed * (awakenBoost ? 0.9 : 1);

  let aimZ = sign * spec.halfL * clampVal(0.66 - aimZIn * 0.24, 0.34, 0.9);
  let flightT = (isBadminton ? 0.98 : 0.84) * speedScale * (1 + Math.max(0, -aimZIn) * 0.14);
  let minNetClearY = spec.netH + 0.24;

  if (isServe) {
    aimZ = sign * spec.halfL * (isBadminton ? 0.58 : 0.72);
    flightT = isBadminton ? 1.1 : 0.94;
    minNetClearY = spec.netH + 0.34;
  } else if (shot === "drop") {
    const baseDrop = isBadminton ? 2.05 : spec.kitchenZ * 0.78;
    aimZ = sign * clampVal(baseDrop - aimZIn * 0.28, isBadminton ? 1.68 : 1.55, isBadminton ? 3.1 : spec.kitchenZ * 0.95);
    flightT = (isBadminton ? 0.9 : 0.86) * (grade === "perfect" ? 0.92 : 1);
    minNetClearY = spec.netH + 0.14;
  } else if (shot === "lob") {
    aimZ = sign * spec.halfL * clampVal(0.89 - aimZIn * 0.05, 0.78, 0.94);
    flightT = isBadminton ? 1.52 : 1.34;
    minNetClearY = spec.netH + 1.38;
  } else if (shot === "smash") {
    const baseSmash = isBadminton ? (wasSelfSetSpike ? 0.44 : isJumpSpike ? 0.48 : 0.54) : 0.62;
    aimZ = sign * spec.halfL * clampVal(baseSmash - aimZIn * 0.19, 0.26, 0.82);
    flightT = wasSelfSetSpike
      ? 0.34
      : (isBadminton ? (usedSpirit === "slam" ? 0.38 : isJumpSpike ? 0.39 : 0.46) : 0.48) * speedScale;
    minNetClearY = spec.netH + (isJumpSpike || wasSelfSetSpike ? 0.12 : 0.15);
  }

  if (usedSpirit) recordSpiritFxAnchor(s, spec, usedSpirit, aimX, aimZ);

  if (isServe) {
    s.ballY = Math.max(s.ballY, isBadminton ? 1.18 : 0.95);
  } else if (shot === "smash") {
    const spikeHeight = isBadminton ? (isJumpSpike || wasSelfSetSpike ? 2.65 + Math.min(0.75, s.playerJumpY * 0.55) : 2.38) : 1.72;
    s.ballY = Math.max(s.ballY, spikeHeight);
    if (isPlayer) {
      if (isJumpSpike || s.playerJumpY > 0.22) {
        s.playerJumpHangT = 0.14;
        s.playerJumpVy = Math.max(0, s.playerJumpVy * 0.25);
      } else {
        s.playerJumpY = Math.max(s.playerJumpY, wasSelfSetSpike ? 0.72 : isBadminton ? 0.58 : 0.42);
        s.playerJumpVy = wasSelfSetSpike ? 4.6 : isBadminton ? (usedSpirit === "slam" ? 4.8 : 3.9) : 3.2;
        s.playerJumpHangT = wasSelfSetSpike ? 0.14 : isBadminton ? 0.09 : 0.05;
      }
    } else {
      s.opponentJumpT = 0.86;
      s.opponentJumpY = Math.sin(s.opponentJumpT * Math.PI) * (isBadminton ? 0.82 : 0.68);
    }
  } else {
    s.ballY = Math.max(s.ballY, 0.78);
  }

  if (isBadminton && !isServe && s.hitQuality === "STRETCHED" && shot !== "smash") {
    minNetClearY = Math.max(minNetClearY, spec.netH + 0.85);
    flightT = Math.max(flightT, 1.18);
  }

  solveRacquetArc(s, spec, aimX, aimZ, Math.max(0.32, flightT), minNetClearY);
  s.shuttleKph = Math.min(360, Math.round(Math.hypot(s.ballVx, s.ballVy, s.ballVz) * 14.5));
  s.lastHitter = side; s.bouncesOnSide = 0; s.phase = "rally"; s.rallyCount += 1;
  if (isPlayer) {
    s.playerSwing = 1; s.playerSwingKind = shot; s.playerCharge = 0;
    s.playerSideHand = s.ballX >= s.playerX - 0.15 ? 1 : -1;
  } else {
    s.opponentSwing = 1; s.opponentSwingKind = shot; s.opponentWindup = 0;
    s.opponentSideHand = s.ballX <= s.opponentX + 0.15 ? 1 : -1;
  }

  const heavyImpact = shot === "smash" || usedSpirit !== null;
  const crispPerfect = !isServe && grade === "perfect" && (charge > 0.4 || s.tension >= 55 || awakenBoost);
  if (heavyImpact || grade === "perfect") s.impactSeq += 1;
  if (isJumpSpike || wasSelfSetSpike || usedSpirit === "slam") s.hitstopTimer = 0.068;
  else if (heavyImpact) s.hitstopTimer = 0.052;
  else if (crispPerfect) s.hitstopTimer = 0.032;

  const { cue, callout } = resolveStrikeCue({
    isBadminton, isServe, kitchenFault, usedSpirit, isJumpSpike,
    wasSelfSetSpike, awakenBoost, shot, spin, grade, charge,
  });
  setRacquetCue(s, cue, callout);
  s.seq += 1;
}
