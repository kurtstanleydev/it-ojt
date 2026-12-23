import {
  stepBotDefense,
  stepBotLooseBall,
  stepBotOffense,
} from "@/lib/world/basketball/kuroko-bot-ai";
import {
  clampBasketballValue,
  finishBasketballMatch,
  type BasketballActionOutcome,
  type BasketballSimState,
} from "@/lib/world/basketball/kuroko-snapshot";
import {
  BASKETBALL_SHOT_CLOCK_SEC,
  BASKETBALL_TARGET_SCORE,
  BASKETBALL_ZONE_DURATION_SEC,
  CHECK_BALL_DZ,
  classifyCourtPosition,
  COURT_MAX_DX,
  COURT_MAX_DZ,
  COURT_MIN_DX,
  COURT_MIN_DZ,
  COURT_RIM_DZ,
  KUROKO_STYLES,
  projectMoveToCourt,
} from "@/lib/world/basketball/kuroko-styles";
import type { BasketballMoveInput } from "@/lib/world/basketball/kuroko-types";
import type { BasketballSfxKind } from "@/lib/world/sfx-basketball";

const DEFAULT_INPUT: BasketballMoveInput = {
  moveX: 0,
  moveZ: 0,
  sprint: false,
  camView: "broadcast",
};

function beginCheckBall(state: BasketballSimState, nextOwner: "player" | "bot") {
  state.possession = nextOwner === "player" ? "check-player" : "check-bot";
  state.checkTimer = 0.72;
  state.shotClock = BASKETBALL_SHOT_CLOCK_SEC;
  state.lastBeepSec = 4;
  state.mustClearArc = false;
  state.charging = false;
  state.pendingShot = null;
  state.botChargeTimer = 0;
  state.botStunSec = 0;
  state.botFakeBiteSec = 0;
}

function resolvePendingShot(state: BasketballSimState): BasketballActionOutcome {
  const shot = state.pendingShot!;
  state.pendingShot = null;
  state.lastShooter = shot.shooter;

  if (shot.blocked) {
    state.possession = "loose";
    state.looseBallDx = shot.shooter === "bot" ? state.botDx : state.playerDx;
    state.looseBallDz = shot.shooter === "bot" ? state.botDz : state.playerDz;
    state.looseBallVx = (shot.reboundDx - state.looseBallDx) * 1.4;
    state.looseBallVz = (shot.reboundDz - state.looseBallDz) * 1.4;
    state.looseBallY = 1.85;
    state.looseBallVy = 2.6;
    return { sfx: "block" };
  }

  if (shot.made) {
    if (shot.shooter === "player") {
      state.playerScore += shot.points;
      state.makes += 1;
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      if (shot.perfect) {
        state.perfects += 1;
        state.greenFlashSec = 0.85;
      }
      if (shot.shotKind === "meteor-jam") state.dunkImpactSeq += 1;
      const spec = KUROKO_STYLES[state.styleId];
      if (state.inZone && shot.perfect) {
        state.zoneTimeLeft = Math.min(BASKETBALL_ZONE_DURATION_SEC, state.zoneTimeLeft + 0.8);
      } else if (!state.inZone) {
        const gain = (shot.perfect ? 26 : 16) + Math.min(12, state.streak * 2);
        state.zoneGauge = Math.min(100, state.zoneGauge + Math.round(gain * spec.zoneGainMult));
      }
      const headline =
        shot.shotKind === "meteor-jam"
          ? state.styleId === "kagami"
            ? "METEOR JAM"
            : "POSTER DUNK"
          : shot.perfect || state.inZone
            ? spec.signatureCallout
            : "SWISH";
      state.bannerText = `${headline} +${shot.points}`;
      state.bannerTimer = 1.25;
      state.bannerTone = state.inZone ? "zone" : shot.perfect ? "gold" : "good";
    } else {
      state.botScore += shot.points;
      state.streak = 0;
      if (!state.botInZone) state.botZoneGauge = Math.min(100, state.botZoneGauge + 26);
      state.bannerText =
        shot.shotKind === "meteor-jam"
          ? `RIVAL SLAM +${shot.points}`
          : `RIVAL BUCKET +${shot.points}`;
      state.bannerTimer = 1.15;
      state.bannerTone = "miss";
    }

    if (state.playerScore >= BASKETBALL_TARGET_SCORE || state.botScore >= BASKETBALL_TARGET_SCORE) {
      state.done = true;
      state.winner = state.playerScore >= BASKETBALL_TARGET_SCORE ? "player" : "bot";
      return { sfx: "buzzer", finished: finishBasketballMatch(state) };
    }

    beginCheckBall(state, shot.shooter === "player" ? "bot" : "player");
    const sfx: BasketballSfxKind =
      shot.shotKind === "meteor-jam"
        ? "dunk"
        : shot.shotKind === "phantom"
          ? "phantom"
          : "swish";
    return { sfx };
  }

  if (shot.shooter === "player") state.streak = 0;
  state.possession = "loose";
  state.looseBallDx = 0;
  state.looseBallDz = COURT_RIM_DZ + 0.15;
  state.looseBallVx = (shot.reboundDx - state.looseBallDx) * 1.35;
  state.looseBallVz = (shot.reboundDz - state.looseBallDz) * 1.35;
  state.looseBallY = 2.45;
  state.looseBallVy = 1.9;
  state.bannerText = "REBOUND!";
  state.bannerTimer = 0.85;
  state.bannerTone = "neutral";
  return { sfx: "clank" };
}

function decaySimTimers(state: BasketballSimState, dt: number) {
  if (state.botStunSec > 0) state.botStunSec = Math.max(0, state.botStunSec - dt);
  if (state.botFakeBiteSec > 0) state.botFakeBiteSec = Math.max(0, state.botFakeBiteSec - dt);
  if (state.botContestFlash > 0) state.botContestFlash = Math.max(0, state.botContestFlash - dt);
  if (state.botCrossoverTimer > 0) state.botCrossoverTimer = Math.max(0, state.botCrossoverTimer - dt);
  if (state.botCrossoverCooldown > 0) state.botCrossoverCooldown = Math.max(0, state.botCrossoverCooldown - dt);
  if (state.botShotLockSec > 0) state.botShotLockSec = Math.max(0, state.botShotLockSec - dt);
  if (state.botStealCooldown > 0) state.botStealCooldown = Math.max(0, state.botStealCooldown - dt);
  if (state.botStealAnimTimer > 0) state.botStealAnimTimer = Math.max(0, state.botStealAnimTimer - dt);
  if (state.crossoverCooldown > 0) state.crossoverCooldown = Math.max(0, state.crossoverCooldown - dt);
  if (state.actionCooldown > 0) state.actionCooldown = Math.max(0, state.actionCooldown - dt);
  if (state.pumpFakeTimer > 0) state.pumpFakeTimer = Math.max(0, state.pumpFakeTimer - dt);
  if (state.playerStealTimer > 0) state.playerStealTimer = Math.max(0, state.playerStealTimer - dt);
  if (state.playerBlockTimer > 0) state.playerBlockTimer = Math.max(0, state.playerBlockTimer - dt);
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
}

export function stepBasketballMatch(
  state: BasketballSimState,
  dt: number,
  input: BasketballMoveInput = DEFAULT_INPUT,
): BasketballActionOutcome {
  if (state.done) return {};
  state.camView = input.camView;

  let outcome: BasketballActionOutcome = {};

  if (state.possession === "check-player" || state.possession === "check-bot") {
    const playerOff = state.possession === "check-player";
    const a = Math.min(1, dt * 8.5);
    state.playerDx += (0 - state.playerDx) * a;
    state.playerDz += ((playerOff ? CHECK_BALL_DZ : CHECK_BALL_DZ - 2.4) - state.playerDz) * a;
    state.botDx += (0 - state.botDx) * a;
    state.botDz += ((playerOff ? CHECK_BALL_DZ - 2.4 : CHECK_BALL_DZ) - state.botDz) * a;
    state.playerVx = 0;
    state.playerVz = 0;
    state.botVx = 0;
    state.botVz = 0;
    state.facingYaw = playerOff ? Math.PI : 0;
    state.botYaw = playerOff ? 0 : Math.PI;
    state.checkTimer = Math.max(0, state.checkTimer - dt);
    if (state.checkTimer === 0) {
      state.possession = playerOff ? "player" : "bot";
      state.botPlan = "probe";
      state.botPlanTimer = 0.45;
      state.bannerText = playerOff ? "CHECK BALL · YOUR POSSESSION" : "DEFEND! STOP RIVAL #7";
      state.bannerTimer = 0.95;
      state.bannerTone = playerOff ? "good" : "neutral";
    }
    return {};
  }

  decaySimTimers(state, dt);

  // Player 360° camera-relative movement
  const { courtX, courtZ } = projectMoveToCourt(input);
  state.lastCourtMoveX = courtX;
  state.lastCourtMoveZ = courtZ;
  const moveMag = Math.hypot(courtX, courtZ);
  const spec = KUROKO_STYLES[state.styleId];
  const canMove = !state.charging && state.shotLockSec <= 0 && state.playerBlockTimer <= 0.15;
  const onDefense = state.possession === "bot";
  const wantsSprint = canMove && input.sprint && moveMag > 0.12 && state.stamina > 3;
  state.isClamping = onDefense && input.sprint;
  state.isSprinting = !onDefense && wantsSprint;

  if (wantsSprint || (state.isClamping && moveMag > 0.15)) {
    state.stamina = Math.max(0, state.stamina - (state.inZone ? 8 : 24) * dt);
  } else {
    state.stamina = Math.min(100, state.stamina + (state.inZone ? 48 : 26) * dt);
  }

  if (canMove && moveMag > 0.06) {
    state.started = true;
    const baseSpeed = (onDefense ? 4.45 : 4.5) * spec.speedMult * (state.inZone ? 1.24 : 1);
    const maxSpeed = state.isSprinting ? baseSpeed * 1.44 : state.isClamping ? baseSpeed * 1.16 : baseSpeed;
    const accel = Math.min(1, dt * (state.inZone ? 16 : 13));
    state.playerVx += (courtX * maxSpeed - state.playerVx) * accel;
    state.playerVz += (courtZ * maxSpeed - state.playerVz) * accel;
  } else {
    const decel = Math.min(1, dt * (state.charging ? 18 : 11));
    state.playerVx += (0 - state.playerVx) * decel;
    state.playerVz += (0 - state.playerVz) * decel;
  }

  if (state.crossoverTimer > 0) {
    const burst = state.crossoverTimer / 0.36;
    state.playerDx += state.crossoverBurstVx * burst * dt;
    state.playerDz += state.crossoverBurstVz * burst * dt;
  }
  state.playerDx = clampBasketballValue(state.playerDx + state.playerVx * dt, COURT_MIN_DX, COURT_MAX_DX);
  state.playerDz = clampBasketballValue(state.playerDz + state.playerVz * dt, COURT_MIN_DZ, COURT_MAX_DZ);

  const canPhaseThrough = state.botStunSec > 0 || (state.styleId === "kuroko" && state.crossoverTimer > 0);
  if (!canPhaseThrough) {
    const sx = state.playerDx - state.botDx;
    const sz = state.playerDz - state.botDz;
    const sep = Math.hypot(sx, sz);
    if (sep > 0.001 && sep < 0.56) {
      const push = (0.56 - sep) * 0.52;
      state.playerDx = clampBasketballValue(state.playerDx + (sx / sep) * push, COURT_MIN_DX, COURT_MAX_DX);
      state.playerDz = clampBasketballValue(state.playerDz + (sz / sep) * push, COURT_MIN_DZ, COURT_MAX_DZ);
    }
  }

  const speed = Math.hypot(state.playerVx, state.playerVz);
  const targetYaw = onDefense
    ? Math.atan2(state.botDx - state.playerDx, state.botDz - state.playerDz)
    : state.possession === "loose"
      ? Math.atan2(state.looseBallDx - state.playerDx, state.looseBallDz - state.playerDz)
      : !state.charging && state.shotLockSec <= 0 && speed > 1.75
        ? Math.atan2(state.playerVx, state.playerVz)
        : Math.atan2(-state.playerDx, COURT_RIM_DZ - state.playerDz);
  let yDiff = targetYaw - state.facingYaw;
  while (yDiff > Math.PI) yDiff -= Math.PI * 2;
  while (yDiff < -Math.PI) yDiff += Math.PI * 2;
  state.facingYaw += yDiff * Math.min(1, dt * 15);

  if (state.possession === "player" && state.mustClearArc) {
    if (classifyCourtPosition(state.playerDx, state.playerDz).isThree) {
      state.mustClearArc = false;
      state.bannerText = "ARC CLEARED · ATTACK!";
      state.bannerTimer = 0.85;
      state.bannerTone = "good";
      outcome = { sfx: "clear-arc" };
    }
  }

  if (state.possession === "player" && canMove && speed > 0.65 && !state.pendingShot) {
    state.dribbleStepAcc += dt * (state.isSprinting ? 3.2 : 2.15);
    if (state.dribbleStepAcc >= 1) {
      state.dribbleStepAcc = 0;
      if (!outcome.sfx) outcome = { sfx: "dribble" };
    }
  }

  if (state.charging) {
    const zoneSlow = state.practiceMode ? 0.72 : state.inZone ? 0.78 : 1;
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
    }
  }
  if (state.botInZone) {
    state.botZoneTimeLeft = Math.max(0, state.botZoneTimeLeft - dt);
    state.botZoneGauge = Math.round((state.botZoneTimeLeft / BASKETBALL_ZONE_DURATION_SEC) * 100);
    if (state.botZoneTimeLeft <= 0) {
      state.botInZone = false;
      state.botZoneGauge = 0;
    }
  }

  if (state.pendingShot) {
    state.pendingShot.timer = Math.max(0, state.pendingShot.timer - dt);
    if (state.pendingShot.timer === 0) return resolvePendingShot(state);
  }

  if (state.possession === "player") {
    stepBotDefense(state, dt);
  } else if (state.possession === "bot") {
    const botRes = stepBotOffense(state, dt);
    if (botRes.shot || botRes.sfx || botRes.callout) outcome = { ...outcome, ...botRes };
  } else if (state.possession === "loose") {
    stepBotLooseBall(state, dt);
    state.looseBallVy -= 9.8 * dt;
    state.looseBallY += state.looseBallVy * dt;
    if (state.looseBallY <= 0.15) {
      state.looseBallY = 0.15;
      state.looseBallVy = Math.abs(state.looseBallVy) > 0.7 ? -state.looseBallVy * 0.56 : 0;
      state.looseBallVx *= 0.76;
      state.looseBallVz *= 0.76;
    }
    state.looseBallDx = clampBasketballValue(state.looseBallDx + state.looseBallVx * dt, COURT_MIN_DX + 0.1, COURT_MAX_DX - 0.1);
    state.looseBallDz = clampBasketballValue(state.looseBallDz + state.looseBallVz * dt, COURT_MIN_DZ + 0.1, COURT_MAX_DZ - 0.1);

    if (state.looseBallY <= 1.75) {
      const pDist = Math.hypot(state.playerDx - state.looseBallDx, state.playerDz - state.looseBallDz);
      const bDist = Math.hypot(state.botDx - state.looseBallDx, state.botDz - state.looseBallDz);
      const pReach = state.playerBlockTimer > 0 ? 1.18 : 0.74;
      if (pDist <= pReach && pDist <= bDist + 0.15) {
        const offensive = state.lastShooter === "player";
        state.possession = "player";
        state.shotClock = BASKETBALL_SHOT_CLOCK_SEC;
        state.lastBeepSec = 4;
        state.rebounds += 1;
        state.mustClearArc = !offensive && !classifyCourtPosition(state.playerDx, state.playerDz).isThree;
        if (!state.inZone) state.zoneGauge = Math.min(100, state.zoneGauge + 14);
        state.bannerText = offensive
          ? "OFFENSIVE REBOUND!"
          : state.mustClearArc
            ? "DEFENSIVE BOARD · CLEAR 3PT"
            : "DEFENSIVE BOARD!";
        state.bannerTimer = 1.15;
        state.bannerTone = "good";
        return { sfx: "rebound" };
      }
      if (bDist <= 0.76) {
        const offensive = state.lastShooter === "bot";
        state.possession = "bot";
        state.shotClock = BASKETBALL_SHOT_CLOCK_SEC;
        state.lastBeepSec = 4;
        state.mustClearArc = !offensive && !classifyCourtPosition(state.botDx, state.botDz).isThree;
        state.botPlan = "probe";
        state.botPlanTimer = 0.5;
        state.bannerText = offensive ? "RIVAL OFFENSIVE BOARD" : "RIVAL REBOUND";
        state.bannerTimer = 1.0;
        state.bannerTone = "miss";
        return { sfx: "rebound" };
      }
    }
  }

  if (state.started && !state.pendingShot && (state.possession === "player" || state.possession === "bot")) {
    state.shotClock = Math.max(0, state.shotClock - dt);
    const secCeil = Math.ceil(state.shotClock);
    if (secCeil <= 3 && secCeil >= 1 && secCeil < state.lastBeepSec) {
      state.lastBeepSec = secCeil;
      if (!outcome.sfx) outcome = { ...outcome, sfx: "shot-clock-beep" };
    }
    if (state.shotClock <= 0) {
      const nextOwner = state.possession === "player" ? "bot" : "player";
      state.bannerText = "SHOT CLOCK VIOLATION · TURNOVER";
      state.bannerTimer = 1.35;
      state.bannerTone = nextOwner === "player" ? "good" : "miss";
      beginCheckBall(state, nextOwner);
      return { sfx: "whistle" };
    }
  }

  return outcome;
}
