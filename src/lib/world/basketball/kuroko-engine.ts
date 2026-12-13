import {
  clampBasketballValue,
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
  BASKETBALL_COURT_SPOTS,
  BASKETBALL_MATCH_DURATION_SEC,
  BASKETBALL_ZONE_DURATION_SEC,
  KUROKO_STYLES,
} from "@/lib/world/basketball/kuroko-styles";
import type {
  BasketballShotLaunch,
  KurokoShotKind,
  KurokoStyleId,
} from "@/lib/world/basketball/kuroko-types";
import type { BasketballSfxKind } from "@/lib/world/sfx-basketball";

export {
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
  const startSpot = BASKETBALL_COURT_SPOTS[2]!;
  return {
    styleId,
    started: false,
    done: false,
    timeLeft: BASKETBALL_MATCH_DURATION_SEC,
    spotIndex: 2,
    playerDx: startSpot.dx,
    playerDz: startSpot.dz,
    defenderSpot: 2,
    defenderDx: 0,
    defenderDz: -1.15,
    defenderStunSec: 0,
    defenderContestFlash: 0,
    crossoverCooldown: 0,
    crossoverTimer: 0,
    crossoverDir: 0,
    charging: false,
    meter: 0,
    meterDir: 1,
    shotLockSec: 0,
    shotLockDur: 0.9,
    activeReleaseKind: "dribble",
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
    feedback: "Hold SPACE to shoot · A/D move · Q crossover",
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

export function moveBasketballSpot(
  state: BasketballSimState,
  delta: -1 | 1,
): BasketballActionOutcome {
  if (state.done || state.charging || state.shotLockSec > 0) return {};
  const next = clampBasketballValue(
    state.spotIndex + delta,
    0,
    BASKETBALL_COURT_SPOTS.length - 1,
  );
  if (next === state.spotIndex) return {};
  state.started = true;
  state.spotIndex = next;
  return { sfx: "dribble" };
}

export function jumpToBasketballSpot(
  state: BasketballSimState,
  spotIndex: number,
): BasketballActionOutcome {
  if (state.done || state.charging || state.shotLockSec > 0) return {};
  const clamped = clampBasketballValue(
    Math.round(spotIndex),
    0,
    BASKETBALL_COURT_SPOTS.length - 1,
  );
  if (clamped === state.spotIndex) return {};
  state.started = true;
  state.spotIndex = clamped;
  return { sfx: "dribble" };
}

export function triggerBasketballCrossover(
  state: BasketballSimState,
): BasketballActionOutcome {
  if (state.done || state.charging || state.shotLockSec > 0 || state.crossoverCooldown > 0) {
    return {};
  }
  state.started = true;
  const spec = KUROKO_STYLES[state.styleId];
  const preferDir: -1 | 1 =
    state.spotIndex === 0
      ? 1
      : state.spotIndex === BASKETBALL_COURT_SPOTS.length - 1
        ? -1
        : state.defenderSpot >= state.spotIndex
          ? -1
          : 1;
  const prevDist = Math.abs(state.defenderSpot - state.spotIndex);
  state.spotIndex = clampBasketballValue(
    state.spotIndex + preferDir,
    0,
    BASKETBALL_COURT_SPOTS.length - 1,
  );
  state.crossoverDir = preferDir;
  state.crossoverTimer = 0.44;
  state.crossoverCooldown = state.inZone ? 0.65 : 1.15;

  const didBreakAnkles =
    state.defenderStunSec <= 0 &&
    (prevDist <= spec.ankleBreakReach || state.styleId === "akashi" || state.inZone);

  if (didBreakAnkles) {
    state.defenderStunSec = state.styleId === "akashi" ? 3.1 : 2.5;
    state.ankleBreaks += 1;
    state.ankleBreakSeq += 1;
    if (!state.inZone) {
      state.zoneGauge = Math.min(100, state.zoneGauge + Math.round(18 * spec.zoneGainMult));
    }
    const label =
      state.styleId === "kuroko"
        ? "VANISHING DRIVE!"
        : state.styleId === "akashi"
          ? "ANKLE BREAKER! BOW DOWN!"
          : `${spec.crossoverName.toUpperCase()}! ANKLE BREAKER!`;
    state.feedback = `${spec.crossoverName} · Wide open!`;
    state.feedbackTone = "gold";
    state.bannerText = label;
    state.bannerTimer = 1.4;
    return { sfx: "ankle-break", callout: label };
  }

  state.feedback = `${spec.crossoverName}!`;
  state.feedbackTone = "good";
  return { sfx: "crossover" };
}

export function startBasketballCharge(
  state: BasketballSimState,
): BasketballActionOutcome {
  if (state.done || state.charging || state.shotLockSec > 0) return {};
  state.started = true;
  state.charging = true;
  state.meter = 0.06;
  state.meterDir = 1;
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
  state.zoneTimeLeft = BASKETBALL_ZONE_DURATION_SEC;
  state.zonesEntered += 1;
  state.zoneEnterSeq += 1;
  state.defenderStunSec = Math.max(state.defenderStunSec, 2.2);
  state.feedback = `THE ZONE ACTIVE · ${spec.signatureName} unlocked!`;
  state.feedbackTone = "zone";
  state.bannerText = spec.zoneCallout;
  state.bannerTimer = 2.0;
  return { sfx: "zone-enter", callout: spec.zoneCallout };
}

function resolveShotKind(
  state: BasketballSimState,
  spotIsPaint: boolean,
  perfect: boolean,
): KurokoShotKind {
  const spec = KUROKO_STYLES[state.styleId];
  if (state.inZone || perfect) {
    if (state.styleId === "kagami") return "meteor-jam";
    if (state.styleId === "midorima") return spotIsPaint && !state.inZone ? "standard" : "high-arc";
    return spec.shotKind;
  }
  if (state.styleId === "kagami" && spotIsPaint) return "meteor-jam";
  if (state.styleId === "midorima" && !spotIsPaint) return "high-arc";
  if (state.styleId === "aomine") return "formless";
  return "standard";
}

export function releaseBasketballShot(
  state: BasketballSimState,
): BasketballActionOutcome {
  if (state.done || !state.charging) return {};
  state.charging = false;

  const spec = KUROKO_STYLES[state.styleId];
  const spot = BASKETBALL_COURT_SPOTS[state.spotIndex]!;
  const win = computeReleaseWindow(state);
  const inPerfect = state.meter >= win.perfectMin && state.meter <= win.perfectMax;
  const inSweet = state.meter >= win.sweetMin && state.meter <= win.sweetMax;

  let made: boolean;
  if (inPerfect) {
    made = true;
  } else if (inSweet) {
    const baseMake = state.inZone || state.styleId === "aomine" ? 1 : 0.94 - win.contestLevel * 0.24;
    made = nextRand(state) <= baseMake;
  } else {
    const missDist = Math.min(
      Math.abs(state.meter - win.sweetMin),
      Math.abs(state.meter - win.sweetMax),
    );
    const luckyChance = Math.max(0.05, 0.26 - missDist * 0.65 - win.contestLevel * 0.14);
    made = nextRand(state) <= luckyChance;
  }

  const shotKind = resolveShotKind(state, spot.isPaint, inPerfect);
  const zoneBonus = state.inZone && made ? 1 : 0;
  const points = made ? spot.basePoints + zoneBonus : 0;

  state.attempts += 1;
  state.shotSeq += 1;
  state.defenderContestFlash = win.contestLevel > 0.35 ? 0.55 : 0;

  const flightLock =
    shotKind === "high-arc"
      ? 1.25
      : shotKind === "meteor-jam"
        ? 0.95
        : 0.85;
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
    if (inPerfect) state.perfects += 1;

    if (state.inZone) {
      if (inPerfect) {
        state.zoneTimeLeft = Math.min(
          BASKETBALL_ZONE_DURATION_SEC,
          state.zoneTimeLeft + 0.8,
        );
      }
    } else {
      const gain = (inPerfect ? 26 : 16) + Math.min(12, state.streak * 2);
      state.zoneGauge = Math.min(100, state.zoneGauge + Math.round(gain * spec.zoneGainMult));
    }

    const isMiracle = state.inZone || inPerfect;
    state.feedback = isMiracle
      ? `${spec.signatureCallout} +${points} pts${state.streak > 1 ? ` · ${state.streak}x` : ""}`
      : `SWISH! +${points} pts${state.streak > 1 ? ` · ${state.streak}x` : ""}`;
    state.feedbackTone = state.inZone ? "zone" : inPerfect ? "gold" : "good";
    if (isMiracle) {
      state.bannerText = `${spec.signatureCallout} +${points}`;
      state.bannerTimer = 1.35;
      callout = `${spec.signatureCallout} +${points}`;
    }
    sfx =
      shotKind === "meteor-jam"
        ? "dunk"
        : shotKind === "phantom"
          ? "phantom"
          : "swish";
  } else {
    state.streak = 0;
    const timingLabel = state.meter < win.sweetMin ? "Early release" : "Late release";
    state.feedback =
      win.contestLevel > 0.45
        ? `${timingLabel} · Heavily contested!`
        : `${timingLabel} · Off the rim!`;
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
