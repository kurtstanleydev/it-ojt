import {
  BASKETBALL_SWEET_CENTER,
  BASKETBALL_TARGET_SCORE,
  BASKETBALL_ZONE_DURATION_SEC,
  classifyCourtPosition,
  COURT_RIM_DZ,
  KUROKO_STYLES,
  resolveBasketballRank,
} from "@/lib/world/basketball/kuroko-styles";
import type {
  BasketballCamView,
  BasketballFeedbackTone,
  BasketballHudDisplay,
  BasketballLivePose,
  BasketballMatchResult,
  BasketballPossession,
  BasketballShotLaunch,
  BotPosePhase,
  KurokoPosePhase,
  KurokoShotKind,
  KurokoStyleId,
} from "@/lib/world/basketball/kuroko-types";
import type { BasketballSfxKind } from "@/lib/world/sfx-basketball";

export interface PendingShotState {
  shooter: "player" | "bot";
  shotKind: KurokoShotKind;
  made: boolean;
  blocked: boolean;
  perfect: boolean;
  points: number;
  timer: number;
  reboundDx: number;
  reboundDz: number;
}

export interface BasketballSimState {
  styleId: KurokoStyleId;
  camView: BasketballCamView;
  started: boolean;
  done: boolean;
  practiceMode?: boolean;
  winner: "player" | "bot" | null;
  possession: BasketballPossession;
  lastShooter: "player" | "bot";
  mustClearArc: boolean;
  checkTimer: number;
  shotClock: number;
  lastBeepSec: number;
  playerScore: number;
  botScore: number;
  playerDx: number;
  playerDz: number;
  playerVx: number;
  playerVz: number;
  facingYaw: number;
  dribbleHand: -1 | 1;
  isSprinting: boolean;
  isClamping: boolean;
  stamina: number;
  dribbleStepAcc: number;
  lastCourtMoveX: number;
  lastCourtMoveZ: number;
  crossoverCooldown: number;
  crossoverTimer: number;
  crossoverDir: -1 | 0 | 1;
  crossoverBurstVx: number;
  crossoverBurstVz: number;
  pumpFakeTimer: number;
  playerStealTimer: number;
  playerBlockTimer: number;
  actionCooldown: number;
  bufferedAction?: "crossover" | "pump-fake" | null;
  bufferedActionTimer?: number;
  charging: boolean;
  meter: number;
  meterDir: 1 | -1;
  shotLockSec: number;
  shotLockDur: number;
  activeReleaseKind: KurokoPosePhase;
  lastReleaseGrade: "GREEN" | "GOOD" | "EARLY" | "LATE" | "BLOCKED" | null;
  releaseGradeTimer: number;
  greenFlashSec: number;
  streak: number;
  bestStreak: number;
  makes: number;
  attempts: number;
  perfects: number;
  ankleBreaks: number;
  steals: number;
  blocks: number;
  rebounds: number;
  zonesEntered: number;
  zoneGauge: number;
  inZone: boolean;
  zoneTimeLeft: number;
  botDx: number;
  botDz: number;
  botVx: number;
  botVz: number;
  botYaw: number;
  botDribbleHand: -1 | 1;
  botStunSec: number;
  botFakeBiteSec: number;
  botContestFlash: number;
  botCrossoverTimer: number;
  botCrossoverCooldown: number;
  botCrossoverVx: number;
  botCrossoverVz: number;
  botChargeTimer: number;
  botChargeDur: number;
  botShotLockSec: number;
  botShotLockDur: number;
  botShotKind: "standard" | "meteor-jam" | "formless";
  botPlan: "probe" | "drive" | "pullup" | "stepback";
  botPlanTimer: number;
  botZoneGauge: number;
  botInZone: boolean;
  botZoneTimeLeft: number;
  botStealCooldown: number;
  botStealAnimTimer: number;
  botDribbleAcc: number;
  looseBallDx: number;
  looseBallDz: number;
  looseBallVx: number;
  looseBallVz: number;
  looseBallY: number;
  looseBallVy: number;
  pendingShot: PendingShotState | null;
  shotSeq: number;
  ankleBreakSeq: number;
  zoneEnterSeq: number;
  dunkImpactSeq: number;
  blockSeq: number;
  stealSeq: number;
  bannerText: string | null;
  bannerTimer: number;
  bannerTone: BasketballFeedbackTone;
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

export function canTriggerDunk(state: BasketballSimState): boolean {
  if (state.possession !== "player" || state.mustClearArc) return false;
  const spec = KUROKO_STYLES[state.styleId];
  const zone = classifyCourtPosition(state.playerDx, state.playerDz);
  const effectiveRange = spec.dunkRangeMeters + (state.inZone ? 0.5 : 0);
  if (zone.distToRim > effectiveRange) return false;
  const toRimX = -state.playerDx;
  const toRimZ = COURT_RIM_DZ - state.playerDz;
  const rimLen = Math.hypot(toRimX, toRimZ) || 1;
  const speedTowardRim = (state.playerVx * toRimX + state.playerVz * toRimZ) / rimLen;
  return (
    speedTowardRim > 0.65 ||
    state.isSprinting ||
    state.crossoverTimer > 0 ||
    zone.isPaint ||
    state.styleId === "kagami"
  );
}

export function computeContestLevel(state: BasketballSimState): number {
  if (state.botStunSec > 0 || state.botFakeBiteSec > 0) return 0;
  const dist = Math.hypot(state.botDx - state.playerDx, state.botDz - state.playerDz);
  if (dist >= 1.68) return 0;
  const toRimX = -state.playerDx;
  const toRimZ = COURT_RIM_DZ - state.playerDz;
  const rimLen = Math.hypot(toRimX, toRimZ) || 1;
  const toDefX = state.botDx - state.playerDx;
  const toDefZ = state.botDz - state.playerDz;
  const align = (toRimX * toDefX + toRimZ * toDefZ) / (rimLen * Math.max(0.01, dist));
  return clampBasketballValue((1 - dist / 1.68) * (align >= 0 ? 1 : 0.42), 0, 1);
}

export function computeReleaseWindow(state: BasketballSimState) {
  const spec = KUROKO_STYLES[state.styleId];
  const zone = classifyCourtPosition(state.playerDx, state.playerDz);
  const contestLevel = computeContestLevel(state);
  const effectiveContest = contestLevel * (1 - spec.contestResistance * 0.72);
  const zoneBoost = state.inZone ? 0.048 : 0;
  const dunkBoost = canTriggerDunk(state) ? 0.04 : 0;
  const rangePenalty = zone.isThree && state.styleId !== "midorima" ? 0.014 : 0;
  const half = clampBasketballValue(
    spec.sweetHalfWidth + zoneBoost + dunkBoost - effectiveContest * 0.062 - rangePenalty,
    0.055,
    0.2,
  );
  const perfHalf = clampBasketballValue(half * (state.inZone ? 0.46 : 0.36), 0.026, 0.082);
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
  const winner: "player" | "bot" = state.playerScore >= state.botScore ? "player" : "bot";
  const { rank, rankTitle } = resolveBasketballRank(
    state.playerScore,
    state.botScore,
    state.steals + state.blocks,
  );
  const accuracyPercent =
    state.attempts > 0 ? Math.round((state.makes / state.attempts) * 100) : 0;
  const scoreLine = `${state.playerScore}–${state.botScore}`;
  return {
    winner,
    styleId: state.styleId,
    styleTitle: spec.title,
    score: state.playerScore,
    botScore: state.botScore,
    makes: state.makes,
    attempts: state.attempts,
    accuracyPercent,
    bestStreak: state.bestStreak,
    perfects: state.perfects,
    ankleBreaks: state.ankleBreaks,
    steals: state.steals,
    blocks: state.blocks,
    rebounds: state.rebounds,
    zonesEntered: state.zonesEntered,
    rank,
    rankTitle,
    speech:
      winner === "player"
        ? `Won 1v1 (${scoreLine}) as ${spec.title}!`
        : `Battled Rival #7 (${scoreLine}) as ${spec.title}!`,
    activityText:
      winner === "player"
        ? `won 1v1 Half-Court ${scoreLine} (${rank} · ${rankTitle}) as ${spec.title}`
        : `played 1v1 Half-Court (${scoreLine}) as ${spec.title}`,
  };
}

export function snapshotBasketballPose(state: BasketballSimState): BasketballLivePose {
  const spec = KUROKO_STYLES[state.styleId];
  const releaseProgress =
    state.shotLockSec > 0 && state.shotLockDur > 0 ? 1 - state.shotLockSec / state.shotLockDur : 0;

  let phase: KurokoPosePhase = state.possession === "bot" ? "defend" : "dribble";
  let actionProgress = 0;
  if (state.done) phase = "celebrate";
  else if (state.shotLockSec > 0) phase = state.activeReleaseKind;
  else if (state.charging) phase = "charge";
  else if (state.playerBlockTimer > 0) {
    phase = "block";
    actionProgress = 1 - state.playerBlockTimer / 0.52;
  } else if (state.playerStealTimer > 0) {
    phase = "steal";
    actionProgress = 1 - state.playerStealTimer / 0.34;
  } else if (state.pumpFakeTimer > 0) {
    phase = "pump-fake";
    actionProgress = 1 - state.pumpFakeTimer / 0.32;
  } else if (state.crossoverTimer > 0) {
    phase = "crossover";
  }

  let botPhase: BotPosePhase = state.possession === "bot" ? "dribble" : "defend";
  let botActionProgress = 0;
  if (state.done) botPhase = "celebrate";
  else if (state.botStunSec > 0) botPhase = "stunned";
  else if (state.botFakeBiteSec > 0 || state.botContestFlash > 0) {
    botPhase = "block";
    botActionProgress = state.botFakeBiteSec > 0 ? 1 - state.botFakeBiteSec / 0.62 : 0.45;
  } else if (state.botShotLockSec > 0) {
    botPhase = state.botShotKind === "meteor-jam" ? "dunk" : "release";
    botActionProgress = 1 - state.botShotLockSec / Math.max(0.1, state.botShotLockDur);
  } else if (state.botChargeTimer > 0) {
    botPhase = "charge";
    botActionProgress = 1 - state.botChargeTimer / Math.max(0.1, state.botChargeDur);
  } else if (state.botCrossoverTimer > 0) {
    botPhase = "crossover";
    botActionProgress = 1 - state.botCrossoverTimer / 0.36;
  } else if (state.botStealAnimTimer > 0) {
    botPhase = "steal";
    botActionProgress = 1 - state.botStealAnimTimer / 0.32;
  }

  return {
    active: !state.done,
    camView: state.camView,
    possession: state.possession,
    mustClearArc: state.mustClearArc,
    styleId: state.styleId,
    accentHex: spec.accentHex,
    trailHex: spec.trailHex,
    phase,
    playerDx: state.playerDx,
    playerDz: state.playerDz,
    playerVx: state.playerVx,
    playerVz: state.playerVz,
    speedRatio: clampBasketballValue(Math.hypot(state.playerVx, state.playerVz) / 3.8, 0, 1.35),
    isSprinting: state.isSprinting,
    isClamping: state.isClamping,
    dribbleHand: state.dribbleHand,
    facingYaw: state.facingYaw,
    chargeRatio: state.charging ? state.meter : 0,
    releaseProgress,
    actionProgress,
    crossoverDir: state.crossoverDir,
    crossoverProgress: state.crossoverTimer > 0 ? 1 - state.crossoverTimer / 0.36 : 0,
    inZone: state.inZone,
    zonePulse: state.inZone ? state.zoneTimeLeft / BASKETBALL_ZONE_DURATION_SEC : 0,
    isVanishing: state.styleId === "kuroko" && state.crossoverTimer > 0,
    botDx: state.botDx,
    botDz: state.botDz,
    botVx: state.botVx,
    botVz: state.botVz,
    botYaw: state.botYaw,
    botPhase,
    botDribbleHand: state.botDribbleHand,
    botActionProgress,
    botInZone: state.botInZone,
    botStunned: state.botStunSec > 0,
    contestLevel: computeContestLevel(state),
    looseBallActive: state.possession === "loose",
    looseBallDx: state.looseBallDx,
    looseBallDz: state.looseBallDz,
    looseBallY: state.looseBallY,
    greenFlashSec: state.greenFlashSec,
    ankleBreakSeq: state.ankleBreakSeq,
    zoneEnterSeq: state.zoneEnterSeq,
    dunkImpactSeq: state.dunkImpactSeq,
    blockSeq: state.blockSeq,
    stealSeq: state.stealSeq,
  };
}

export function snapshotBasketballDisplay(state: BasketballSimState): BasketballHudDisplay {
  const zone = classifyCourtPosition(state.playerDx, state.playerDz);
  const win = computeReleaseWindow(state);
  return {
    started: state.started,
    done: state.done,
    winner: state.winner,
    camView: state.camView,
    possession: state.possession,
    mustClearArc: state.mustClearArc,
    styleId: state.styleId,
    zoneLabel: zone.zoneLabel,
    shotPoints: zone.basePoints,
    canDunk: canTriggerDunk(state),
    playerScore: state.playerScore,
    botScore: state.botScore,
    targetScore: BASKETBALL_TARGET_SCORE,
    shotClock: state.shotClock,
    streak: state.streak,
    bestStreak: state.bestStreak,
    makes: state.makes,
    attempts: state.attempts,
    perfects: state.perfects,
    ankleBreaks: state.ankleBreaks,
    steals: state.steals,
    blocks: state.blocks,
    rebounds: state.rebounds,
    zonesEntered: state.zonesEntered,
    stamina: Math.round(state.stamina),
    zoneGauge: state.zoneGauge,
    inZone: state.inZone,
    zoneTimeLeft: state.zoneTimeLeft,
    botZoneGauge: state.botZoneGauge,
    botInZone: state.botInZone,
    charging: state.charging,
    meter: state.meter,
    sweetMin: win.sweetMin,
    sweetMax: win.sweetMax,
    perfectMin: win.perfectMin,
    perfectMax: win.perfectMax,
    contestLevel: win.contestLevel,
    botStunned: state.botStunSec > 0,
    crossoverCooldown: state.crossoverCooldown,
    actionCooldown: state.actionCooldown,
    shotLocked: state.shotLockSec > 0,
    lastReleaseGrade: state.lastReleaseGrade,
    releaseGradeTimer: state.releaseGradeTimer,
    bannerText: state.bannerText,
    bannerTone: state.bannerTone,
  };
}
