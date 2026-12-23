import { stepBasketballMatch as stepBasketballMatchRaw } from "@/lib/world/basketball/kuroko-sim-step";
import {
  canTriggerDunk,
  clampBasketballValue,
  computeContestLevel,
  computeReleaseWindow,
  finishBasketballMatch,
  snapshotBasketballDisplay,
  snapshotBasketballPose,
  type BasketballActionOutcome,
  type BasketballSimState,
} from "@/lib/world/basketball/kuroko-snapshot";
import {
  BASKETBALL_SHOT_CLOCK_SEC,
  BASKETBALL_ZONE_DURATION_SEC,
  CHECK_BALL_DZ,
  classifyCourtPosition,
  COURT_RIM_DZ,
  KUROKO_STYLES,
  projectMoveToCourt,
} from "@/lib/world/basketball/kuroko-styles";
import {
  evaluateRealisticShot,
  rollDynamicShotWindow,
  selectDunkPackage,
} from "@/lib/world/basketball/shot-mechanics";
import type {
  BasketballCamView,
  BasketballMoveInput,
  BasketballShotLaunch,
  KurokoShotKind,
  KurokoStyleId,
} from "@/lib/world/basketball/kuroko-types";

export {
  canTriggerDunk,
  computeContestLevel,
  computeReleaseWindow,
  finishBasketballMatch,
  snapshotBasketballDisplay,
  snapshotBasketballPose,
  type BasketballActionOutcome,
  type BasketballSimState,
};

function nextRand(state: BasketballSimState): number {
  state.rngState = (state.rngState * 1664525 + 1013904223) >>> 0;
  return state.rngState / 4294967296;
}

export function createBasketballMatchState(
  styleId: KurokoStyleId = "kuroko",
  seed = 4862026,
  camView: BasketballCamView = "broadcast",
): BasketballSimState {
  return {
    styleId, camView, started: false, done: false, winner: null,
    possession: "player", lastShooter: "player", mustClearArc: false,
    checkTimer: 0, shotClock: BASKETBALL_SHOT_CLOCK_SEC, lastBeepSec: 4,
    playerScore: 0, botScore: 0, playerDx: 0, playerDz: CHECK_BALL_DZ,
    playerVx: 0, playerVz: 0, facingYaw: Math.PI, dribbleHand: 1,
    isSprinting: false, isClamping: false, stamina: 100, dribbleStepAcc: 0,
    lastCourtMoveX: 0, lastCourtMoveZ: 0, crossoverCooldown: 0, crossoverTimer: 0,
    crossoverDir: 0, crossoverBurstVx: 0, crossoverBurstVz: 0, pumpFakeTimer: 0,
    playerStealTimer: 0, playerBlockTimer: 0, actionCooldown: 0,
    bufferedAction: null, bufferedActionTimer: 0, charging: false,
    meter: 0, meterDir: 1, meterOff: false,
    activeShotWindow: { greenCenter: 0.72, greenMin: 0.69, greenMax: 0.75, goodMin: 0.58, goodMax: 0.86 },
    shotLockSec: 0, shotLockDur: 0.8,
    activeReleaseKind: "dribble", lastReleaseGrade: null, lastShotQuality: null, releaseGradeTimer: 0,
    greenFlashSec: 0, streak: 0, bestStreak: 0, makes: 0, attempts: 0,
    perfects: 0, ankleBreaks: 0, steals: 0, blocks: 0, rebounds: 0,
    zonesEntered: 0, zoneGauge: 0, inZone: false, zoneTimeLeft: 0,
    botDx: 0, botDz: CHECK_BALL_DZ - 2.35, botVx: 0, botVz: 0, botYaw: 0, botDribbleHand: 1,
    botStunSec: 0, botFakeBiteSec: 0, botContestFlash: 0, botCrossoverTimer: 0,
    botCrossoverCooldown: 0, botCrossoverVx: 0, botCrossoverVz: 0,
    botChargeTimer: 0, botChargeDur: 0.5, botShotLockSec: 0, botShotLockDur: 0.8,
    botShotKind: "standard", botPlan: "probe", botPlanTimer: 0.6,
    botZoneGauge: 0, botInZone: false, botZoneTimeLeft: 0, botStealCooldown: 0,
    botStealAnimTimer: 0, botDribbleAcc: 0, looseBallDx: 0, looseBallDz: 0,
    looseBallVx: 0, looseBallVz: 0, looseBallY: 0.15, looseBallVy: 0,
    pendingShot: null, shotSeq: 0, ankleBreakSeq: 0, zoneEnterSeq: 0,
    dunkImpactSeq: 0, blockSeq: 0, stealSeq: 0,
    bannerText: "1V1 FIRST TO 21 · YOUR BALL", bannerTimer: 1.8, bannerTone: "good",
    rngState: seed >>> 0,
  };
}

export function selectBasketballStyle(state: BasketballSimState, styleId: KurokoStyleId): void {
  if (state.done) return;
  state.styleId = styleId;
  const spec = KUROKO_STYLES[styleId];
  state.bannerText = `${spec.title.toUpperCase()} · ${spec.signatureName.toUpperCase()}`;
  state.bannerTimer = 1.1;
  state.bannerTone = "neutral";
}

export function setBasketballMeterOff(state: BasketballSimState, off: boolean): void {
  state.meterOff = off;
}

export function triggerBasketballCrossover(
  state: BasketballSimState,
  input?: BasketballMoveInput,
): BasketballActionOutcome {
  if (state.done) return {};
  if (state.possession === "bot") return triggerBasketballSteal(state);
  if (
    state.possession !== "player" ||
    state.charging ||
    state.shotLockSec > 0 ||
    state.pendingShot ||
    state.crossoverCooldown > 0
  ) {
    if (
      state.possession === "player" &&
      !state.charging &&
      !state.pendingShot &&
      state.crossoverCooldown > 0 &&
      state.crossoverCooldown <= 0.18
    ) {
      state.bufferedAction = "crossover";
      state.bufferedActionTimer = 0.15;
    }
    return {};
  }
  state.bufferedAction = null;
  state.bufferedActionTimer = 0;
  state.started = true;
  const spec = KUROKO_STYLES[state.styleId];

  const projected = input ? projectMoveToCourt(input) : null;
  let dirX = projected ? projected.courtX : state.lastCourtMoveX;
  let dirZ = projected ? projected.courtZ : state.lastCourtMoveZ;
  const mag = Math.hypot(dirX, dirZ);

  if (mag < 0.2) {
    dirX = state.botDx >= state.playerDx ? -1 : 1;
    dirZ = state.styleId === "midorima" ? 0.35 : -0.45;
  } else {
    dirX /= mag;
    dirZ /= mag;
  }

  const burstSpeed = (state.inZone ? 8.6 : 7.2) * spec.speedMult;
  state.crossoverBurstVx = dirX * burstSpeed;
  state.crossoverBurstVz = dirZ * burstSpeed;
  state.crossoverDir = dirX < -0.15 ? -1 : dirX > 0.15 ? 1 : (state.dribbleHand === 1 ? -1 : 1);
  state.dribbleHand = state.dribbleHand === 1 ? -1 : 1;
  state.crossoverTimer = 0.36;
  state.crossoverCooldown = state.inZone ? 0.55 : 0.95;
  state.stamina = Math.max(0, state.stamina - (state.inZone ? 6 : 15));

  const distToDef = Math.hypot(state.botDx - state.playerDx, state.botDz - state.playerDz);
  const didBreakAnkles =
    state.botStunSec <= 0 &&
    (distToDef <= spec.ankleBreakMeters || state.styleId === "akashi" || state.inZone);

  if (didBreakAnkles) {
    state.botStunSec = state.styleId === "akashi" ? 3.1 : 2.35;
    state.ankleBreaks += 1;
    state.ankleBreakSeq += 1;
    if (!state.inZone) {
      state.zoneGauge = Math.min(100, state.zoneGauge + Math.round(18 * spec.zoneGainMult));
    }
    const label =
      state.styleId === "kuroko"
        ? "VANISHING DRIVE!"
        : state.styleId === "akashi"
          ? "ANKLE BREAKER!"
          : `${spec.crossoverName.toUpperCase()} · ANKLE BREAKER`;
    state.bannerText = label;
    state.bannerTimer = 1.25;
    state.bannerTone = "gold";
    return { sfx: "ankle-break", callout: label };
  }

  return { sfx: "crossover" };
}

export function triggerBasketballPumpFake(state: BasketballSimState): BasketballActionOutcome {
  if (
    state.done ||
    state.possession !== "player" ||
    state.charging ||
    state.shotLockSec > 0 ||
    state.pendingShot ||
    state.actionCooldown > 0
  ) {
    if (
      !state.done &&
      state.possession === "player" &&
      !state.charging &&
      !state.pendingShot &&
      state.actionCooldown > 0 &&
      state.actionCooldown <= 0.18
    ) {
      state.bufferedAction = "pump-fake";
      state.bufferedActionTimer = 0.15;
    }
    return {};
  }
  state.bufferedAction = null;
  state.bufferedActionTimer = 0;
  state.started = true;
  state.pumpFakeTimer = 0.32;
  state.actionCooldown = 0.72;
  state.facingYaw = Math.atan2(-state.playerDx, COURT_RIM_DZ - state.playerDz);

  const distToBot = Math.hypot(state.botDx - state.playerDx, state.botDz - state.playerDz);
  if (state.botStunSec <= 0 && state.botFakeBiteSec <= 0 && distToBot < 1.85) {
    const biteChance = state.styleId === "midorima" || state.inZone ? 0.85 : 0.68;
    if (nextRand(state) <= biteChance) {
      state.botFakeBiteSec = 0.64;
      state.bannerText = "PUMP FAKE · GOT HIM JUMPING!";
      state.bannerTimer = 1.05;
      state.bannerTone = "gold";
      if (!state.inZone) state.zoneGauge = Math.min(100, state.zoneGauge + 10);
    }
  }
  return { sfx: "pump-fake" };
}

export function triggerBasketballSteal(state: BasketballSimState): BasketballActionOutcome {
  if (state.done || state.possession !== "bot" || state.pendingShot || state.actionCooldown > 0) {
    if (!state.done && state.possession === "bot" && !state.pendingShot && state.actionCooldown > 0 && state.actionCooldown <= 0.18) {
      state.bufferedAction = "crossover";
      state.bufferedActionTimer = 0.15;
    }
    return {};
  }
  state.bufferedAction = null;
  state.bufferedActionTimer = 0;
  state.started = true;
  state.playerStealTimer = 0.34;
  state.actionCooldown = state.inZone ? 0.52 : 0.82;
  state.stamina = Math.max(0, state.stamina - 10);

  const dist = Math.hypot(state.botDx - state.playerDx, state.botDz - state.playerDz);
  const reach = state.inZone ? 1.48 : 1.15;
  if (dist <= reach && state.botChargeTimer <= 0) {
    const bonus = state.botCrossoverTimer > 0 ? 0.25 : 0;
    const styleBonus = state.styleId === "kuroko" || state.styleId === "akashi" ? 0.2 : 0;
    const chance = clampBasketballValue(
      0.52 + bonus + styleBonus + (state.inZone ? 0.25 : 0),
      0.35,
      0.95,
    );
    if (nextRand(state) <= chance) {
      state.possession = "player";
      state.shotClock = BASKETBALL_SHOT_CLOCK_SEC;
      state.lastBeepSec = 4;
      state.steals += 1;
      state.stealSeq += 1;
      state.mustClearArc = !classifyCourtPosition(state.playerDx, state.playerDz).isThree;
      if (!state.inZone) state.zoneGauge = Math.min(100, state.zoneGauge + 24);
      state.bannerText = state.mustClearArc ? "STEAL! CLEAR 3PT ARC" : "CLEAN STEAL!";
      state.bannerTimer = 1.3;
      state.bannerTone = "gold";
      return { sfx: "steal", callout: "STEAL!" };
    }
  }
  return { sfx: "crossover" };
}

export function triggerBasketballBlock(state: BasketballSimState): BasketballActionOutcome {
  if (
    state.done ||
    (state.possession !== "bot" && state.possession !== "loose") ||
    state.playerBlockTimer > 0
  ) {
    return {};
  }
  state.started = true;
  state.playerBlockTimer = 0.52;
  state.stamina = Math.max(0, state.stamina - 12);
  return { sfx: "pump-fake" };
}

export function startBasketballCharge(state: BasketballSimState): BasketballActionOutcome {
  if (state.done) return {};
  if (state.possession === "bot" || state.possession === "loose") {
    return triggerBasketballBlock(state);
  }
  if (state.possession !== "player" || state.charging || state.shotLockSec > 0 || state.pendingShot) {
    return {};
  }
  if (state.mustClearArc) {
    state.bannerText = "CLEAR THE 3PT ARC FIRST!";
    state.bannerTimer = 1.05;
    state.bannerTone = "miss";
    return { sfx: "whistle" };
  }
  state.started = true;
  state.charging = true;
  state.meter = 0.08;
  state.meterDir = 1;
  state.facingYaw = Math.atan2(-state.playerDx, COURT_RIM_DZ - state.playerDz);
  const spec = KUROKO_STYLES[state.styleId];
  const zone = classifyCourtPosition(state.playerDx, state.playerDz);
  const contest = computeContestLevel(state) * (1 - spec.contestResistance * 0.6);
  state.activeShotWindow = rollDynamicShotWindow({
    rng: () => nextRand(state),
    category: canTriggerDunk(state) ? "dunk" : zone.isPaint ? "layup" : zone.isThree ? "three" : "jumper",
    contest,
    stamina: state.stamina,
    isHotOrZone: state.inZone || state.streak >= 2,
    styleWindowBonus: spec.sweetHalfWidth - 0.11,
    meterOff: state.meterOff,
    practiceMode: state.practiceMode,
  });
  return { sfx: "charge" };
}

export function activateBasketballZone(state: BasketballSimState): BasketballActionOutcome {
  if (state.done || state.inZone || state.zoneGauge < 100) return {};
  const spec = KUROKO_STYLES[state.styleId];
  state.started = true;
  state.inZone = true;
  state.zoneGauge = 100;
  state.stamina = 100;
  state.zoneTimeLeft = BASKETBALL_ZONE_DURATION_SEC;
  state.zonesEntered += 1;
  state.zoneEnterSeq += 1;
  state.botStunSec = Math.max(state.botStunSec, 2.0);
  state.bannerText = spec.zoneCallout;
  state.bannerTimer = 1.75;
  state.bannerTone = "zone";
  return { sfx: "zone-enter", callout: spec.zoneCallout };
}

function resolveShotKind(state: BasketballSimState, isDunk: boolean, isFadeaway: boolean, isThree: boolean, perfect: boolean): KurokoShotKind {
  if (isDunk) return "meteor-jam";
  if (state.styleId === "aomine" || isFadeaway) return "formless";
  if (state.styleId === "midorima" && (isThree || state.inZone)) return "high-arc";
  if (state.inZone || perfect) {
    const sk = KUROKO_STYLES[state.styleId].shotKind;
    return sk === "meteor-jam" ? "standard" : sk;
  }
  return "standard";
}

export function releaseBasketballShot(state: BasketballSimState): BasketballActionOutcome {
  if (state.done || !state.charging) return {};
  state.charging = false;

  const spec = KUROKO_STYLES[state.styleId];
  const zone = classifyCourtPosition(state.playerDx, state.playerDz);
  const win = computeReleaseWindow(state);
  const rawCanDunk = canTriggerDunk(state);
  const isDunk = rawCanDunk && (win.contestLevel < 0.65 || state.inZone || state.styleId === "kagami");
  const toRimX = -state.playerDx;
  const toRimZ = COURT_RIM_DZ - state.playerDz;
  const rimLen = Math.hypot(toRimX, toRimZ) || 1;
  const pullDot = (state.lastCourtMoveX * toRimX + state.lastCourtMoveZ * toRimZ) / rimLen;
  const isFadeaway = pullDot < -0.35 && !isDunk;

  const dunkStyle = isDunk
    ? selectDunkPackage(state.inZone || state.streak >= 2, win.contestLevel, Math.hypot(state.playerVx, state.playerVz) / 5.5, () => nextRand(state))
    : undefined;
  state.activeDunkStyle = dunkStyle;

  const category = isDunk ? "dunk" : zone.isPaint ? "layup" : isFadeaway ? "fadeaway" : zone.isThree ? "three" : "jumper";
  const evalRes = evaluateRealisticShot({
    rng: () => nextRand(state),
    category,
    contest: win.contestLevel * (1 - spec.contestResistance * 0.55),
    stamina: state.stamina,
    isHotOrZone: state.inZone || state.streak >= 2,
    meterOff: state.meterOff,
    practiceMode: state.practiceMode,
    meterVal: state.meter,
    window: state.activeShotWindow,
    fromDx: state.playerDx,
    distToRim: zone.distToRim,
  });
  const inPerfect = evalRes.perfect;
  const botBlocked =
    !state.practiceMode &&
    !inPerfect &&
    !state.inZone &&
    !isFadeaway &&
    win.contestLevel > 0.78 &&
    nextRand(state) < 0.24;

  let made: boolean;
  if (botBlocked) {
    made = false;
    state.lastReleaseGrade = "BLOCKED";
    state.lastShotQuality = evalRes.qualityLabel;
    state.bannerText = "BLOCKED BY RIVAL #7!";
    state.bannerTimer = 1.2;
    state.bannerTone = "miss";
  } else {
    made = evalRes.made;
    state.lastReleaseGrade = evalRes.grade;
    state.lastShotQuality = evalRes.qualityLabel;
  }
  state.releaseGradeTimer = 1.15;

  const shotKind = resolveShotKind(state, isDunk, isFadeaway, zone.isThree, inPerfect);
  const points = made ? zone.basePoints : 0;

  state.attempts += 1;
  state.shotSeq += 1;
  state.botContestFlash = win.contestLevel > 0.3 || botBlocked ? 0.56 : 0;

  const flightDur = botBlocked ? 0.22 : shotKind === "high-arc" ? 1.15 : shotKind === "meteor-jam" ? 0.64 : shotKind === "emperor" ? 0.64 : 0.76;
  state.shotLockSec = flightDur + 0.14;
  state.shotLockDur = flightDur + 0.14;
  state.activeReleaseKind = shotKind === "meteor-jam" ? "dunk" : shotKind === "formless" ? "fadeaway" : "release";

  const reboundDx = botBlocked
    ? clampBasketballValue(state.playerDx + (state.playerDx - state.botDx) * 1.4, -4.5, 4.5)
    : clampBasketballValue((nextRand(state) - 0.5) * 5.2, -4.2, 4.2);
  const reboundDz = botBlocked
    ? clampBasketballValue(state.playerDz + 1.4, COURT_RIM_DZ + 1.0, CHECK_BALL_DZ + 1.5)
    : clampBasketballValue(COURT_RIM_DZ + 2.2 + nextRand(state) * 3.4, COURT_RIM_DZ + 1.0, CHECK_BALL_DZ + 1.5);

  state.pendingShot = { shooter: "player", shotKind, made, blocked: botBlocked, perfect: inPerfect, points, timer: flightDur, reboundDx, reboundDz };
  const shot: BasketballShotLaunch = {
    seq: state.shotSeq, shooter: "player", styleId: state.styleId, shotKind, dunkStyle,
    bankShot: evalRes.bankShot, rimRattle: evalRes.rimRattle, fromDx: state.playerDx, fromDz: state.playerDz,
    made, blocked: botBlocked, perfect: inPerfect, inZone: state.inZone, points,
    accentHex: spec.accentHex, trailHex: spec.trailHex, reboundDx, reboundDz,
  };
  return { shot };
}

/**
 * Steps the 1v1 simulation and automatically flushes any 150ms buffered crossover,
 * pump-fake, or steal input on the exact frame cooldown clears.
 */
export function stepBasketballMatch(
  state: BasketballSimState,
  dt: number,
  input?: BasketballMoveInput,
): BasketballActionOutcome {
  if (state.bufferedActionTimer && state.bufferedActionTimer > 0) {
    state.bufferedActionTimer = Math.max(0, state.bufferedActionTimer - dt);
    if (state.bufferedActionTimer <= 0) state.bufferedAction = null;
  }
  const outcome = stepBasketballMatchRaw(state, dt, input);
  if (!state.done && state.bufferedAction && (state.bufferedActionTimer ?? 0) > 0) {
    const queued = state.bufferedAction;
    if (queued === "crossover") {
      const canCross = state.possession === "player" ? state.crossoverCooldown <= 0 : state.actionCooldown <= 0;
      if (canCross && !state.charging && !state.pendingShot && state.shotLockSec <= 0) {
        state.bufferedAction = null;
        state.bufferedActionTimer = 0;
        const bufferedRes = triggerBasketballCrossover(state, input);
        if (bufferedRes.sfx || bufferedRes.callout) {
          return { ...outcome, sfx: outcome.sfx ?? bufferedRes.sfx, callout: outcome.callout ?? bufferedRes.callout };
        }
      }
    } else if (queued === "pump-fake" && state.possession === "player" && state.actionCooldown <= 0 && !state.charging && !state.pendingShot && state.shotLockSec <= 0) {
      state.bufferedAction = null;
      state.bufferedActionTimer = 0;
      const bufferedRes = triggerBasketballPumpFake(state);
      if (bufferedRes.sfx) return { ...outcome, sfx: outcome.sfx ?? bufferedRes.sfx };
    }
  }
  return outcome;
}
