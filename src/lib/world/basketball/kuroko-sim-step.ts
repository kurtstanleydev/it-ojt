import {
  BASKETBALL_COURT_SPOTS,
  BASKETBALL_SWEET_CENTER,
  BASKETBALL_ZONE_DURATION_SEC,
  KUROKO_STYLES,
  resolveBasketballRank,
} from "@/lib/world/basketball/kuroko-styles";
import type {
  BasketballFeedbackTone,
  BasketballHudDisplay,
  BasketballLivePose,
  BasketballMatchResult,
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
  spotIndex: number;
  playerDx: number;
  playerDz: number;
  defenderSpot: number;
  defenderDx: number;
  defenderDz: number;
  defenderStunSec: number;
  defenderContestFlash: number;
  crossoverCooldown: number;
  crossoverTimer: number;
  crossoverDir: -1 | 0 | 1;
  charging: boolean;
  meter: number;
  meterDir: 1 | -1;
  shotLockSec: number;
  shotLockDur: number;
  activeReleaseKind: KurokoPosePhase;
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

export function clampBasketballValue(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function computeContestLevel(state: BasketballSimState): number {
  if (state.defenderStunSec > 0) return 0;
  const dist = Math.abs(state.defenderSpot - state.spotIndex);
  if (dist >= 0.85) return 0;
  return clampBasketballValue(1 - dist / 0.85, 0, 1);
}

export function computeReleaseWindow(state: BasketballSimState): {
  sweetMin: number;
  sweetMax: number;
  perfectMin: number;
  perfectMax: number;
  contestLevel: number;
} {
  const spec = KUROKO_STYLES[state.styleId];
  const spot = BASKETBALL_COURT_SPOTS[state.spotIndex]!;
  const contestLevel = computeContestLevel(state);
  const effectiveContest = contestLevel * (1 - spec.contestResistance * 0.68);
  const zoneBoost = state.inZone ? 0.048 : 0;
  const rangePenalty = spot.basePoints === 3 && state.styleId !== "midorima" ? 0.014 : 0;
  const half = clampBasketballValue(
    spec.sweetHalfWidth + zoneBoost - effectiveContest * 0.055 - rangePenalty,
    0.05,
    0.19,
  );
  const perfHalf = clampBasketballValue(half * (state.inZone ? 0.44 : 0.34), 0.024, 0.075);
  return {
    sweetMin: clampBasketballValue(BASKETBALL_SWEET_CENTER - half, 0.2, 0.92),
    sweetMax: clampBasketballValue(BASKETBALL_SWEET_CENTER + half, 0.3, 0.97),
    perfectMin: clampBasketballValue(BASKETBALL_SWEET_CENTER - perfHalf, 0.3, 0.92),
    perfectMax: clampBasketballValue(BASKETBALL_SWEET_CENTER + perfHalf, 0.35, 0.95),
    contestLevel,
  };
}

export function finishBasketballMatch(
  state: BasketballSimState,
): BasketballMatchResult {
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
): BasketballActionOutcome {
  if (state.done) return {};

  const targetSpot = BASKETBALL_COURT_SPOTS[state.spotIndex]!;
  const moveSpeed = state.inZone ? 14 : 9.5;
  const moveAlpha = Math.min(1, dt * moveSpeed);
  state.playerDx += (targetSpot.dx - state.playerDx) * moveAlpha;
  state.playerDz += (targetSpot.dz - state.playerDz) * moveAlpha;

  // Defender slides toward player's spot unless ankle-broken
  if (state.defenderStunSec > 0) {
    state.defenderStunSec = Math.max(0, state.defenderStunSec - dt);
  } else {
    const defSpeed = state.inZone ? 1.1 : 1.75;
    const diff = state.spotIndex - state.defenderSpot;
    const step = Math.sign(diff) * Math.min(Math.abs(diff), defSpeed * dt);
    state.defenderSpot += step;
  }
  const defIdxLo = Math.floor(
    clampBasketballValue(state.defenderSpot, 0, BASKETBALL_COURT_SPOTS.length - 1),
  );
  const defIdxHi = Math.min(BASKETBALL_COURT_SPOTS.length - 1, defIdxLo + 1);
  const frac = state.defenderSpot - defIdxLo;
  const sLo = BASKETBALL_COURT_SPOTS[defIdxLo]!;
  const sHi = BASKETBALL_COURT_SPOTS[defIdxHi]!;
  const targetDefDx = (sLo.dx + (sHi.dx - sLo.dx) * frac) * 0.62;
  const targetDefDz = -1.25 + (sLo.dz + (sHi.dz - sLo.dz) * frac) * 0.35;
  state.defenderDx += (targetDefDx - state.defenderDx) * Math.min(1, dt * 8);
  state.defenderDz += (targetDefDz - state.defenderDz) * Math.min(1, dt * 8);

  if (state.defenderContestFlash > 0) {
    state.defenderContestFlash = Math.max(0, state.defenderContestFlash - dt);
  }
  if (state.crossoverCooldown > 0) {
    state.crossoverCooldown = Math.max(0, state.crossoverCooldown - dt);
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
    const spec = KUROKO_STYLES[state.styleId];
    const zoneSlow = state.inZone ? 0.8 : 1;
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
      state.feedback = "Zone faded — build your streak to re-enter!";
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

  return {};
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

  return {
    active: !state.done,
    styleId: state.styleId,
    accentHex: spec.accentHex,
    trailHex: spec.trailHex,
    phase,
    playerDx: state.playerDx,
    playerDz: state.playerDz,
    spotIndex: state.spotIndex,
    chargeRatio: state.charging ? state.meter : 0,
    releaseProgress,
    crossoverDir: state.crossoverDir,
    crossoverProgress: state.crossoverTimer > 0 ? 1 - state.crossoverTimer / 0.44 : 0,
    inZone: state.inZone,
    zonePulse: state.inZone ? state.zoneTimeLeft / BASKETBALL_ZONE_DURATION_SEC : 0,
    isVanishing: state.styleId === "kuroko" && state.crossoverTimer > 0,
    defenderDx: state.defenderDx,
    defenderDz: state.defenderDz,
    defenderStunned: state.defenderStunSec > 0,
    defenderContesting:
      state.defenderContestFlash > 0 || (state.charging && computeContestLevel(state) > 0.35),
    ankleBreakSeq: state.ankleBreakSeq,
    zoneEnterSeq: state.zoneEnterSeq,
  };
}

export function snapshotBasketballDisplay(state: BasketballSimState): BasketballHudDisplay {
  const spot = BASKETBALL_COURT_SPOTS[state.spotIndex]!;
  const win = computeReleaseWindow(state);
  return {
    started: state.started,
    done: state.done,
    styleId: state.styleId,
    spotIndex: state.spotIndex,
    spotLabel: spot.label,
    spotPoints: spot.basePoints,
    timeLeft: state.timeLeft,
    score: state.score,
    streak: state.streak,
    bestStreak: state.bestStreak,
    makes: state.makes,
    attempts: state.attempts,
    perfects: state.perfects,
    ankleBreaks: state.ankleBreaks,
    zonesEntered: state.zonesEntered,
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
    feedback: state.feedback,
    feedbackTone: state.feedbackTone,
    bannerText: state.bannerText,
  };
}
