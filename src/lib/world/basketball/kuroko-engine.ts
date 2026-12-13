import {
  canTriggerDunk,
  computeContestLevel,
  computeReleaseWindow,
  finishBasketballMatch,
  snapshotBasketballDisplay,
  snapshotBasketballPose,
  stepBasketballMatch,
  type BasketballActionOutcome,
  type BasketballSimState,
} from "@/lib/world/basketball/kuroko-sim-step";
import {
  BASKETBALL_MATCH_DURATION_SEC,
  BASKETBALL_ZONE_DURATION_SEC,
  classifyCourtPosition,
  COURT_RIM_DZ,
  KUROKO_STYLES,
} from "@/lib/world/basketball/kuroko-styles";
import type {
  BasketballMoveInput,
  BasketballShotLaunch,
  KurokoShotKind,
  KurokoStyleId,
} from "@/lib/world/basketball/kuroko-types";
import type { BasketballSfxKind } from "@/lib/world/sfx-basketball";

export {
  canTriggerDunk,
  computeContestLevel,
  computeReleaseWindow,
  finishBasketballMatch,
  snapshotBasketballDisplay,
  snapshotBasketballPose,
  stepBasketballMatch,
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
): BasketballSimState {
  return {
    styleId,
    started: false,
    done: false,
    timeLeft: BASKETBALL_MATCH_DURATION_SEC,
    playerDx: 0,
    playerDz: 1.15,
    playerVx: 0,
    playerVz: 0,
    facingYaw: Math.PI,
    dribbleHand: 1,
    isSprinting: false,
    stamina: 100,
    dribbleStepAcc: 0,
    lastMoveX: 0,
    lastMoveZ: 0,
    defenderDx: 0,
    defenderDz: -0.05,
    defenderVx: 0,
    defenderVz: 0,
    defenderStunSec: 0,
    defenderContestFlash: 0,
    crossoverCooldown: 0,
    crossoverTimer: 0,
    crossoverDir: 0,
    crossoverBurstVx: 0,
    crossoverBurstVz: 0,
    charging: false,
    meter: 0,
    meterDir: 1,
    shotLockSec: 0,
    shotLockDur: 0.85,
    activeReleaseKind: "dribble",
    lastReleaseGrade: null,
    releaseGradeTimer: 0,
    greenFlashSec: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    makes: 0,
    attempts: 0,
    perfects: 0,
    ankleBreaks: 0,
    zonesEntered: 0,
    zoneGauge: 0,
    inZone: false,
    zoneTimeLeft: 0,
    shotSeq: 0,
    ankleBreakSeq: 0,
    zoneEnterSeq: 0,
    dunkImpactSeq: 0,
    feedback: "",
    feedbackTone: "neutral",
    bannerText: null,
    bannerTimer: 0,
    rngState: seed >>> 0,
  };
}

export function selectBasketballStyle(
  state: BasketballSimState,
  styleId: KurokoStyleId,
): void {
  if (state.done) return;
  state.styleId = styleId;
  const spec = KUROKO_STYLES[styleId];
  state.feedback = `${spec.title} · ${spec.signatureName}`;
  state.feedbackTone = "neutral";
}

export function triggerBasketballCrossover(
  state: BasketballSimState,
  input?: BasketballMoveInput,
): BasketballActionOutcome {
  if (state.done || state.charging || state.shotLockSec > 0 || state.crossoverCooldown > 0) {
    return {};
  }
  state.started = true;
  const spec = KUROKO_STYLES[state.styleId];

  let dirX = input?.moveX ?? state.lastMoveX;
  let dirZ = input?.moveZ ?? state.lastMoveZ;
  const mag = Math.hypot(dirX, dirZ);

  if (mag < 0.2) {
    // Default juke bursts laterally away from defender + slightly downhill
    dirX = state.defenderDx >= state.playerDx ? -1 : 1;
    dirZ = state.styleId === "midorima" ? 0.35 : -0.45;
  } else {
    dirX /= mag;
    dirZ /= mag;
  }

  const burstSpeed = (state.inZone ? 6.8 : 5.5) * spec.speedMult;
  state.crossoverBurstVx = dirX * burstSpeed;
  state.crossoverBurstVz = dirZ * burstSpeed;
  state.crossoverDir = dirX < -0.15 ? -1 : dirX > 0.15 ? 1 : (state.dribbleHand === 1 ? -1 : 1);
  state.dribbleHand = state.dribbleHand === 1 ? -1 : 1;
  state.crossoverTimer = 0.36;
  state.crossoverCooldown = state.inZone ? 0.55 : 0.95;
  state.stamina = Math.max(0, state.stamina - (state.inZone ? 6 : 16));

  const distToDef = Math.hypot(
    state.defenderDx - state.playerDx,
    state.defenderDz - state.playerDz,
  );
  const didBreakAnkles =
    state.defenderStunSec <= 0 &&
    (distToDef <= spec.ankleBreakMeters || state.styleId === "akashi" || state.inZone);

  if (didBreakAnkles) {
    state.defenderStunSec = state.styleId === "akashi" ? 3.1 : 2.4;
    state.ankleBreaks += 1;
    state.ankleBreakSeq += 1;
    if (!state.inZone) {
      state.zoneGauge = Math.min(100, state.zoneGauge + Math.round(18 * spec.zoneGainMult));
    }
    const label =
      state.styleId === "kuroko"
        ? "VANISHING DRIVE"
        : state.styleId === "akashi"
          ? "ANKLE BREAKER"
          : `${spec.crossoverName.toUpperCase()} · ANKLE BREAKER`;
    state.feedback = `${spec.crossoverName} · Wide open`;
    state.feedbackTone = "gold";
    state.bannerText = label;
    state.bannerTimer = 1.25;
    return { sfx: "ankle-break", callout: label };
  }

  state.feedback = spec.crossoverName;
  state.feedbackTone = "good";
  return { sfx: "crossover" };
}

export function startBasketballCharge(
  state: BasketballSimState,
): BasketballActionOutcome {
  if (state.done || state.charging || state.shotLockSec > 0) return {};
  state.started = true;
  state.charging = true;
  state.meter = 0.08;
  state.meterDir = 1;
  state.facingYaw = Math.atan2(-state.playerDx, COURT_RIM_DZ - state.playerDz);
  return { sfx: "charge" };
}

export function activateBasketballZone(
  state: BasketballSimState,
): BasketballActionOutcome {
  if (state.done || state.inZone || state.zoneGauge < 100) return {};
  const spec = KUROKO_STYLES[state.styleId];
  state.started = true;
  state.inZone = true;
  state.zoneGauge = 100;
  state.stamina = 100;
  state.zoneTimeLeft = BASKETBALL_ZONE_DURATION_SEC;
  state.zonesEntered += 1;
  state.zoneEnterSeq += 1;
  state.defenderStunSec = Math.max(state.defenderStunSec, 2.2);
  state.feedback = `THE ZONE · ${spec.signatureName}`;
  state.feedbackTone = "zone";
  state.bannerText = spec.zoneCallout;
  state.bannerTimer = 1.75;
  return { sfx: "zone-enter", callout: spec.zoneCallout };
}

function resolveShotKind(
  state: BasketballSimState,
  isDunk: boolean,
  isPullingBack: boolean,
  isThree: boolean,
  perfect: boolean,
): KurokoShotKind {
  if (isDunk) return "meteor-jam";
  if (state.styleId === "aomine" || isPullingBack) return "formless";
  if (state.styleId === "midorima" && (isThree || state.inZone)) return "high-arc";
  if (state.inZone || perfect) {
    const spec = KUROKO_STYLES[state.styleId];
    return spec.shotKind === "meteor-jam" ? "standard" : spec.shotKind;
  }
  return "standard";
}

export function releaseBasketballShot(
  state: BasketballSimState,
): BasketballActionOutcome {
  if (state.done || !state.charging) return {};
  state.charging = false;

  const spec = KUROKO_STYLES[state.styleId];
  const zone = classifyCourtPosition(state.playerDx, state.playerDz);
  const isDunk = canTriggerDunk(state);
  const isPullingBack = state.lastMoveZ > 0.35 && !isDunk;
  const win = computeReleaseWindow(state);
  const inPerfect = state.meter >= win.perfectMin && state.meter <= win.perfectMax;
  const inSweet = state.meter >= win.sweetMin && state.meter <= win.sweetMax;

  let made: boolean;
  if (inPerfect) {
    made = true;
    state.lastReleaseGrade = "GREEN";
  } else if (inSweet) {
    const baseMake = state.inZone || state.styleId === "aomine" || isDunk
      ? 1
      : 0.95 - win.contestLevel * 0.26;
    made = nextRand(state) <= baseMake;
    state.lastReleaseGrade = "GOOD";
  } else {
    const missDist = Math.min(
      Math.abs(state.meter - win.sweetMin),
      Math.abs(state.meter - win.sweetMax),
    );
    const luckyChance = Math.max(0.05, 0.25 - missDist * 0.65 - win.contestLevel * 0.14);
    made = nextRand(state) <= luckyChance;
    state.lastReleaseGrade = state.meter < win.sweetMin ? "EARLY" : "LATE";
  }
  state.releaseGradeTimer = 0.95;

  const shotKind = resolveShotKind(state, isDunk, isPullingBack, zone.basePoints === 3, inPerfect);
  const zoneBonus = state.inZone && made ? 1 : 0;
  const points = made ? zone.basePoints + zoneBonus : 0;

  state.attempts += 1;
  state.shotSeq += 1;
  state.defenderContestFlash = win.contestLevel > 0.32 ? 0.52 : 0;

  const flightLock =
    shotKind === "high-arc"
      ? 1.15
      : shotKind === "meteor-jam"
        ? 0.78
        : 0.68;
  state.shotLockSec = flightLock;
  state.shotLockDur = flightLock;
  state.activeReleaseKind =
    shotKind === "meteor-jam"
      ? "dunk"
      : shotKind === "formless"
        ? "fadeaway"
        : "release";

  let callout: string | undefined;
  let sfx: BasketballSfxKind;

  if (made) {
    state.score += points;
    state.makes += 1;
    state.streak += 1;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    if (inPerfect) {
      state.perfects += 1;
      state.greenFlashSec = 0.85;
    }
    if (shotKind === "meteor-jam") {
      state.dunkImpactSeq += 1;
    }

    if (state.inZone) {
      if (inPerfect) {
        state.zoneTimeLeft = Math.min(BASKETBALL_ZONE_DURATION_SEC, state.zoneTimeLeft + 0.8);
      }
    } else {
      const gain = (inPerfect ? 26 : 16) + Math.min(12, state.streak * 2);
      state.zoneGauge = Math.min(100, state.zoneGauge + Math.round(gain * spec.zoneGainMult));
    }

    const isMiracle = state.inZone || inPerfect || shotKind === "meteor-jam";
    const headline =
      shotKind === "meteor-jam"
        ? state.styleId === "kagami"
          ? "METEOR JAM"
          : "POSTER DUNK"
        : isMiracle
          ? spec.signatureCallout
          : "SWISH";
    state.feedback = `${headline} +${points}${state.streak > 1 ? ` · ${state.streak}x` : ""}`;
    state.feedbackTone = state.inZone ? "zone" : inPerfect ? "gold" : "good";
    if (isMiracle) {
      state.bannerText = `${headline} +${points}`;
      state.bannerTimer = 1.15;
      callout = `${headline} +${points}`;
    }
    sfx =
      shotKind === "meteor-jam"
        ? "dunk"
        : shotKind === "phantom"
          ? "phantom"
          : "swish";
  } else {
    state.streak = 0;
    const timingLabel = state.meter < win.sweetMin ? "Early" : "Late";
    state.feedback =
      win.contestLevel > 0.45 ? `${timingLabel} · Contested` : `${timingLabel} · Off rim`;
    state.feedbackTone = "miss";
    sfx = "clank";
  }

  const shot: BasketballShotLaunch = {
    seq: state.shotSeq,
    styleId: state.styleId,
    shotKind,
    fromDx: state.playerDx,
    fromDz: state.playerDz,
    made,
    perfect: inPerfect,
    inZone: state.inZone,
    points,
    accentHex: spec.accentHex,
    trailHex: spec.trailHex,
  };

  return { sfx, shot, callout };
}
