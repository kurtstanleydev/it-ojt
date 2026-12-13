import {
  BASKETBALL_SWEET_CENTER,
  BASKETBALL_ZONE_DURATION_SEC,
  classifyCourtPosition,
  COURT_MAX_DX,
  COURT_MAX_DZ,
  COURT_MIN_DX,
  COURT_MIN_DZ,
  COURT_RIM_DZ,
  KUROKO_STYLES,
  resolveBasketballRank,
} from "@/lib/world/basketball/kuroko-styles";
import type {
  BasketballFeedbackTone,
  BasketballHudDisplay,
  BasketballLivePose,
  BasketballMatchResult,
  BasketballMoveInput,
  BasketballShotLaunch,
  KurokoPosePhase,
  KurokoStyleId,
} from "@/lib/world/basketball/kuroko-types";
import type { BasketballSfxKind } from "@/lib/world/sfx-basketball";

export interface BasketballSimState {
  styleId: KurokoStyleId;
  started: boolean;
  done: boolean;
  timeLeft: number;
  playerDx: number;
  playerDz: number;
  playerVx: number;
  playerVz: number;
  facingYaw: number;
  dribbleHand: -1 | 1;
  isSprinting: boolean;
  stamina: number;
  dribbleStepAcc: number;
  lastMoveX: number;
  lastMoveZ: number;
  defenderDx: number;
  defenderDz: number;
  defenderVx: number;
  defenderVz: number;
  defenderStunSec: number;
  defenderContestFlash: number;
  crossoverCooldown: number;
  crossoverTimer: number;
  crossoverDir: -1 | 0 | 1;
  crossoverBurstVx: number;
  crossoverBurstVz: number;
  charging: boolean;
  meter: number;
  meterDir: 1 | -1;
  shotLockSec: number;
  shotLockDur: number;
  activeReleaseKind: KurokoPosePhase;
  lastReleaseGrade: "GREEN" | "GOOD" | "EARLY" | "LATE" | null;
  releaseGradeTimer: number;
  greenFlashSec: number;
  score: number;
  streak: number;
  bestStreak: number;
  makes: number;
  attempts: number;
  perfects: number;
  ankleBreaks: number;
  zonesEntered: number;
  zoneGauge: number;
  inZone: boolean;
  zoneTimeLeft: number;
  shotSeq: number;
  ankleBreakSeq: number;
  zoneEnterSeq: number;
  dunkImpactSeq: number;
  feedback: string;
  feedbackTone: BasketballFeedbackTone;
  bannerText: string | null;
  bannerTimer: number;
  rngState: number;
}

export interface BasketballActionOutcome {
  sfx?: BasketballSfxKind;
  shot?: BasketballShotLaunch;
  callout?: string;
  finished?: BasketballMatchResult;
}

const ZERO_INPUT: BasketballMoveInput = { moveX: 0, moveZ: 0, sprint: false };

export function clampBasketballValue(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function canTriggerDunk(state: BasketballSimState): boolean {
  const spec = KUROKO_STYLES[state.styleId];
  const zone = classifyCourtPosition(state.playerDx, state.playerDz);
  const effectiveRange = spec.dunkRangeMeters + (state.inZone ? 0.5 : 0);
  if (zone.distToRim > effectiveRange) return false;
  const speed = Math.hypot(state.playerVx, state.playerVz);
  const towardHoop =
    state.playerVz < -0.55 ||
    state.isSprinting ||
    state.crossoverTimer > 0 ||
    zone.isPaint;
  return towardHoop && (speed > 0.45 || zone.isPaint || state.styleId === "kagami");
}

export function computeContestLevel(state: BasketballSimState): number {
  if (state.defenderStunSec > 0) return 0;
  const dist = Math.hypot(
    state.defenderDx - state.playerDx,
    state.defenderDz - state.playerDz,
  );
  if (dist >= 1.65) return 0;
  // Defender contests hardest when positioned between the shooter and the rim
  const toRimX = -state.playerDx;
  const toRimZ = COURT_RIM_DZ - state.playerDz;
  const rimLen = Math.hypot(toRimX, toRimZ) || 1;
  const toDefX = state.defenderDx - state.playerDx;
  const toDefZ = state.defenderDz - state.playerDz;
  const defLen = dist || 1;
  const alignment = (toRimX * toDefX + toRimZ * toDefZ) / (rimLen * defLen);
  const frontFactor = alignment >= 0 ? 1 : 0.45;
  return clampBasketballValue((1 - dist / 1.65) * frontFactor, 0, 1);
}

export function computeReleaseWindow(state: BasketballSimState): {
  sweetMin: number;
  sweetMax: number;
  perfectMin: number;
  perfectMax: number;
  contestLevel: number;
} {
  const spec = KUROKO_STYLES[state.styleId];
  const zone = classifyCourtPosition(state.playerDx, state.playerDz);
  const contestLevel = computeContestLevel(state);
  const effectiveContest = contestLevel * (1 - spec.contestResistance * 0.72);
  const zoneBoost = state.inZone ? 0.048 : 0;
  const dunkBoost = canTriggerDunk(state) ? 0.04 : 0;
  const rangePenalty = zone.basePoints === 3 && state.styleId !== "midorima" ? 0.015 : 0;
  const half = clampBasketballValue(
    spec.sweetHalfWidth + zoneBoost + dunkBoost - effectiveContest * 0.062 - rangePenalty,
    0.055,
    0.2,
  );
  const perfHalf = clampBasketballValue(half * (state.inZone ? 0.46 : 0.36), 0.026, 0.08);
  return {
    sweetMin: clampBasketballValue(BASKETBALL_SWEET_CENTER - half, 0.2, 0.92),
    sweetMax: clampBasketballValue(BASKETBALL_SWEET_CENTER + half, 0.3, 0.97),
    perfectMin: clampBasketballValue(BASKETBALL_SWEET_CENTER - perfHalf, 0.3, 0.92),
    perfectMax: clampBasketballValue(BASKETBALL_SWEET_CENTER + perfHalf, 0.35, 0.95),
    contestLevel,
  };
}

export function finishBasketballMatch(state: BasketballSimState): BasketballMatchResult {
  const spec = KUROKO_STYLES[state.styleId];
  const { rank, rankTitle } = resolveBasketballRank(state.score);
  const accuracyPercent =
    state.attempts > 0 ? Math.round((state.makes / state.attempts) * 100) : 0;
  return {
    styleId: state.styleId,
    styleTitle: spec.title,
    score: state.score,
    makes: state.makes,
    attempts: state.attempts,
    accuracyPercent,
    bestStreak: state.bestStreak,
    perfects: state.perfects,
    ankleBreaks: state.ankleBreaks,
    zonesEntered: state.zonesEntered,
    rank,
    rankTitle,
    speech: `${state.score} pts (${rank}) as ${spec.title}!`,
    activityText: `scored ${state.score} pts (${rank} · ${rankTitle}) as ${spec.title} at Half-Court`,
  };
}

export function stepBasketballMatch(
  state: BasketballSimState,
  dt: number,
  input: BasketballMoveInput = ZERO_INPUT,
): BasketballActionOutcome {
  if (state.done) return {};

  const spec = KUROKO_STYLES[state.styleId];
  let inX = input.moveX;
  let inZ = input.moveZ;
  const inMag = Math.hypot(inX, inZ);
  if (inMag > 1) {
    inX /= inMag;
    inZ /= inMag;
  }
  state.lastMoveX = inX;
  state.lastMoveZ = inZ;

  const canMove = !state.charging && state.shotLockSec <= 0;
  const wantsSprint = canMove && input.sprint && inMag > 0.15 && state.stamina > 3;
  state.isSprinting = wantsSprint;

  if (wantsSprint) {
    state.stamina = Math.max(0, state.stamina - (state.inZone ? 10 : 28) * dt);
  } else {
    state.stamina = Math.min(100, state.stamina + (state.inZone ? 46 : 24) * dt);
  }

  let sfx: BasketballSfxKind | undefined;

  if (canMove && inMag > 0.08) {
    state.started = true;
    const baseSpeed = 2.75 * spec.speedMult * (state.inZone ? 1.24 : 1);
    const maxSpeed = wantsSprint ? baseSpeed * 1.48 : baseSpeed;
    const targetVx = inX * maxSpeed;
    const targetVz = inZ * maxSpeed;
    const accel = Math.min(1, dt * (state.inZone ? 16 : 12));
    state.playerVx += (targetVx - state.playerVx) * accel;
    state.playerVz += (targetVz - state.playerVz) * accel;
  } else {
    const decel = Math.min(1, dt * (state.charging ? 18 : 11));
    state.playerVx += (0 - state.playerVx) * decel;
    state.playerVz += (0 - state.playerVz) * decel;
  }

  // Add explosive directional crossover burst
  if (state.crossoverTimer > 0) {
    const burstRatio = state.crossoverTimer / 0.36;
    state.playerDx += state.crossoverBurstVx * burstRatio * dt;
    state.playerDz += state.crossoverBurstVz * burstRatio * dt;
  }

  state.playerDx = clampBasketballValue(
    state.playerDx + state.playerVx * dt,
    COURT_MIN_DX,
    COURT_MAX_DX,
  );
  state.playerDz = clampBasketballValue(
    state.playerDz + state.playerVz * dt,
    COURT_MIN_DZ,
    COURT_MAX_DZ,
  );

  // Soft player-vs-defender physical body check (unless stunned or Kuroko Vanishing Drive)
  if (state.defenderStunSec <= 0 && !(state.styleId === "kuroko" && state.crossoverTimer > 0)) {
    const sepX = state.playerDx - state.defenderDx;
    const sepZ = state.playerDz - state.defenderDz;
    const sep = Math.hypot(sepX, sepZ);
    if (sep > 0.001 && sep < 0.56) {
      const push = (0.56 - sep) * 0.55;
      state.playerDx = clampBasketballValue(
        state.playerDx + (sepX / sep) * push,
        COURT_MIN_DX,
        COURT_MAX_DX,
      );
      state.playerDz = clampBasketballValue(
        state.playerDz + (sepZ / sep) * push,
        COURT_MIN_DZ,
        COURT_MAX_DZ,
      );
    }
  }

  // Smooth facing: face hoop while shooting/slow, angle into drive while sprinting
  const hoopYaw = Math.atan2(-state.playerDx, COURT_RIM_DZ - state.playerDz);
  const speed = Math.hypot(state.playerVx, state.playerVz);
  const targetYaw =
    !state.charging && state.shotLockSec <= 0 && speed > 1.85
      ? Math.atan2(state.playerVx, state.playerVz)
      : hoopYaw;
  let yawDiff = targetYaw - state.facingYaw;
  while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
  while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
  state.facingYaw += yawDiff * Math.min(1, dt * 14);

  // Rhythmic dribble SFX cadence while moving
  if (canMove && speed > 0.65) {
    state.dribbleStepAcc += dt * (wantsSprint ? 3.2 : 2.15);
    if (state.dribbleStepAcc >= 1) {
      state.dribbleStepAcc = 0;
      sfx = "dribble";
    }
  }

  // 2D Man-to-Man Rival Defender AI (stays between player & hoop with realistic reaction lag)
  if (state.defenderStunSec > 0) {
    state.defenderStunSec = Math.max(0, state.defenderStunSec - dt);
    state.defenderVx *= Math.max(0, 1 - dt * 8);
    state.defenderVz *= Math.max(0, 1 - dt * 8);
  } else {
    const toRimX = -state.playerDx;
    const toRimZ = COURT_RIM_DZ - state.playerDz;
    const rimDist = Math.hypot(toRimX, toRimZ) || 1;
    const cushion = state.charging ? 0.68 : 0.98;
    const ratio = Math.min(0.65, cushion / rimDist);
    const guardX = clampBasketballValue(state.playerDx + toRimX * ratio, -2.0, 2.0);
    const guardZ = clampBasketballValue(state.playerDz + toRimZ * ratio, -1.62, 1.55);
    const defMaxSpeed = state.inZone ? 1.85 : state.charging ? 3.1 : 2.55;
    const dx = guardX - state.defenderDx;
    const dz = guardZ - state.defenderDz;
    const dist = Math.hypot(dx, dz);
    const desiredVx = dist > 0.05 ? (dx / dist) * Math.min(defMaxSpeed, dist * 4.5) : 0;
    const desiredVz = dist > 0.05 ? (dz / dist) * Math.min(defMaxSpeed, dist * 4.5) : 0;
    const defAccel = Math.min(1, dt * 6.2);
    state.defenderVx += (desiredVx - state.defenderVx) * defAccel;
    state.defenderVz += (desiredVz - state.defenderVz) * defAccel;
    state.defenderDx = clampBasketballValue(state.defenderDx + state.defenderVx * dt, -2.2, 2.2);
    state.defenderDz = clampBasketballValue(state.defenderDz + state.defenderVz * dt, -1.75, 1.9);
  }

  // Cooldowns & timers
  if (state.defenderContestFlash > 0) state.defenderContestFlash = Math.max(0, state.defenderContestFlash - dt);
  if (state.crossoverCooldown > 0) state.crossoverCooldown = Math.max(0, state.crossoverCooldown - dt);
  if (state.greenFlashSec > 0) state.greenFlashSec = Math.max(0, state.greenFlashSec - dt);
  if (state.releaseGradeTimer > 0) {
    state.releaseGradeTimer = Math.max(0, state.releaseGradeTimer - dt);
    if (state.releaseGradeTimer === 0) state.lastReleaseGrade = null;
  }
  if (state.crossoverTimer > 0) {
    state.crossoverTimer = Math.max(0, state.crossoverTimer - dt);
    if (state.crossoverTimer === 0) state.crossoverDir = 0;
  }
  if (state.bannerTimer > 0) {
    state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    if (state.bannerTimer === 0) state.bannerText = null;
  }
  if (state.shotLockSec > 0) {
    state.shotLockSec = Math.max(0, state.shotLockSec - dt);
    if (state.shotLockSec === 0) state.activeReleaseKind = "dribble";
  }

  if (state.charging) {
    const zoneSlow = state.inZone ? 0.78 : 1;
    state.meter += state.meterDir * spec.meterSpeed * zoneSlow * dt;
    if (state.meter >= 1) {
      state.meter = 1;
      state.meterDir = -1;
    } else if (state.meter <= 0) {
      state.meter = 0;
      state.meterDir = 1;
    }
  }

  if (state.inZone) {
    state.zoneTimeLeft = Math.max(0, state.zoneTimeLeft - dt);
    state.zoneGauge = Math.round((state.zoneTimeLeft / BASKETBALL_ZONE_DURATION_SEC) * 100);
    if (state.zoneTimeLeft <= 0) {
      state.inZone = false;
      state.zoneGauge = 0;
      state.feedback = "Zone ended";
      state.feedbackTone = "neutral";
    }
  }

  if (state.started) {
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0) {
      state.done = true;
      state.charging = false;
      return { sfx: "buzzer", finished: finishBasketballMatch(state) };
    }
  }

  return sfx ? { sfx } : {};
}

export function snapshotBasketballPose(state: BasketballSimState): BasketballLivePose {
  const spec = KUROKO_STYLES[state.styleId];
  const releaseProgress =
    state.shotLockSec > 0 && state.shotLockDur > 0
      ? 1 - state.shotLockSec / state.shotLockDur
      : 0;
  let phase: KurokoPosePhase = "dribble";
  if (state.done) phase = "celebrate";
  else if (state.shotLockSec > 0) phase = state.activeReleaseKind;
  else if (state.charging) phase = "charge";
  else if (state.crossoverTimer > 0) phase = "crossover";

  const speed = Math.hypot(state.playerVx, state.playerVz);
  const contestLevel = computeContestLevel(state);

  return {
    active: !state.done,
    styleId: state.styleId,
    accentHex: spec.accentHex,
    trailHex: spec.trailHex,
    phase,
    playerDx: state.playerDx,
    playerDz: state.playerDz,
    playerVx: state.playerVx,
    playerVz: state.playerVz,
    speedRatio: clampBasketballValue(speed / 3.8, 0, 1.35),
    isSprinting: state.isSprinting,
    dribbleHand: state.dribbleHand,
    facingYaw: state.facingYaw,
    chargeRatio: state.charging ? state.meter : 0,
    releaseProgress,
    crossoverDir: state.crossoverDir,
    crossoverProgress: state.crossoverTimer > 0 ? 1 - state.crossoverTimer / 0.36 : 0,
    inZone: state.inZone,
    zonePulse: state.inZone ? state.zoneTimeLeft / BASKETBALL_ZONE_DURATION_SEC : 0,
    isVanishing: state.styleId === "kuroko" && state.crossoverTimer > 0,
    defenderDx: state.defenderDx,
    defenderDz: state.defenderDz,
    defenderStunned: state.defenderStunSec > 0,
    defenderContesting:
      state.defenderContestFlash > 0 || (state.charging && contestLevel > 0.32),
    contestLevel,
    greenFlashSec: state.greenFlashSec,
    ankleBreakSeq: state.ankleBreakSeq,
    zoneEnterSeq: state.zoneEnterSeq,
    dunkImpactSeq: state.dunkImpactSeq,
  };
}

export function snapshotBasketballDisplay(state: BasketballSimState): BasketballHudDisplay {
  const zone = classifyCourtPosition(state.playerDx, state.playerDz);
  const win = computeReleaseWindow(state);
  return {
    started: state.started,
    done: state.done,
    styleId: state.styleId,
    zoneLabel: zone.zoneLabel,
    shotPoints: zone.basePoints,
    canDunk: canTriggerDunk(state),
    timeLeft: state.timeLeft,
    score: state.score,
    streak: state.streak,
    bestStreak: state.bestStreak,
    makes: state.makes,
    attempts: state.attempts,
    perfects: state.perfects,
    ankleBreaks: state.ankleBreaks,
    zonesEntered: state.zonesEntered,
    stamina: Math.round(state.stamina),
    zoneGauge: state.zoneGauge,
    inZone: state.inZone,
    zoneTimeLeft: state.zoneTimeLeft,
    charging: state.charging,
    meter: state.meter,
    sweetMin: win.sweetMin,
    sweetMax: win.sweetMax,
    perfectMin: win.perfectMin,
    perfectMax: win.perfectMax,
    contestLevel: win.contestLevel,
    defenderStunned: state.defenderStunSec > 0,
    crossoverCooldown: state.crossoverCooldown,
    shotLocked: state.shotLockSec > 0,
    lastReleaseGrade: state.lastReleaseGrade,
    releaseGradeTimer: state.releaseGradeTimer,
    feedback: state.feedback,
    feedbackTone: state.feedbackTone,
    bannerText: state.bannerText,
  };
}
