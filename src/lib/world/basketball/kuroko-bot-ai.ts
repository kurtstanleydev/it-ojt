import {
  BASKETBALL_ZONE_DURATION_SEC,
  classifyCourtPosition,
  COURT_MAX_DX,
  COURT_MAX_DZ,
  COURT_MIN_DX,
  COURT_MIN_DZ,
  COURT_RIM_DZ,
} from "@/lib/world/basketball/kuroko-styles";
import type { BasketballShotLaunch } from "@/lib/world/basketball/kuroko-types";
import type { BasketballSfxKind } from "@/lib/world/sfx-basketball";

export interface BotAiStateView {
  styleId: "kuroko" | "kagami" | "midorima" | "aomine" | "akashi";
  practiceMode?: boolean;
  possession: "player" | "bot" | "loose" | "check-player" | "check-bot";
  mustClearArc: boolean;
  shotClock: number;
  playerDx: number;
  playerDz: number;
  playerVx: number;
  playerVz: number;
  isClamping: boolean;
  dribbleHand: -1 | 1;
  charging: boolean;
  playerBlockTimer: number;
  inZone: boolean;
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
  shotSeq: number;
  blockSeq: number;
  blocks: number;
  zoneGauge: number;
  bannerText: string | null;
  bannerTimer: number;
  bannerTone: "neutral" | "good" | "gold" | "zone" | "miss";
  pendingShot: {
    shooter: "player" | "bot";
    shotKind: "standard" | "phantom" | "meteor-jam" | "high-arc" | "formless" | "emperor";
    made: boolean;
    blocked: boolean;
    perfect: boolean;
    points: number;
    timer: number;
    reboundDx: number;
    reboundDz: number;
  } | null;
  rngState: number;
}

export interface BotStepResult {
  sfx?: BasketballSfxKind;
  shot?: BasketballShotLaunch;
  callout?: string;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function nextRand(state: BotAiStateView): number {
  state.rngState = (state.rngState * 1664525 + 1013904223) >>> 0;
  return state.rngState / 4294967296;
}

/** Measures how tightly the Player is contesting the Bot's offensive shot (0..1). */
export function computePlayerDefenseContest(state: BotAiStateView): number {
  const dist = Math.hypot(state.playerDx - state.botDx, state.playerDz - state.botDz);
  if (dist >= 2.45) return 0;
  const toRimX = -state.botDx;
  const toRimZ = COURT_RIM_DZ - state.botDz;
  const rimLen = Math.hypot(toRimX, toRimZ) || 1;
  const toPlX = state.playerDx - state.botDx;
  const toPlZ = state.playerDz - state.botDz;
  const align = (toRimX * toPlX + toRimZ * toPlZ) / (rimLen * Math.max(0.01, dist));
  const frontFactor = align >= -0.1 ? 1 : 0.45;
  const clampBonus = state.isClamping ? 0.22 : 0;
  const jumpBonus = state.playerBlockTimer > 0 ? 0.35 : 0;
  return clamp((1 - dist / 2.45) * frontFactor + clampBonus + jumpBonus, 0, 1);
}

function steerBotToward(
  state: BotAiStateView,
  targetX: number,
  targetZ: number,
  maxSpeed: number,
  accelRate: number,
  dt: number,
) {
  const dx = targetX - state.botDx;
  const dz = targetZ - state.botDz;
  const dist = Math.hypot(dx, dz);
  const desiredVx = dist > 0.05 ? (dx / dist) * Math.min(maxSpeed, dist * 4.8) : 0;
  const desiredVz = dist > 0.05 ? (dz / dist) * Math.min(maxSpeed, dist * 4.8) : 0;
  const a = Math.min(1, dt * accelRate);
  state.botVx += (desiredVx - state.botVx) * a;
  state.botVz += (desiredVz - state.botVz) * a;
  state.botDx = clamp(state.botDx + state.botVx * dt, COURT_MIN_DX + 0.08, COURT_MAX_DX - 0.08);
  state.botDz = clamp(state.botDz + state.botVz * dt, COURT_MIN_DZ + 0.05, COURT_MAX_DZ - 0.1);
}

export function stepBotDefense(state: BotAiStateView, dt: number): BotStepResult {
  if (state.botStunSec > 0) {
    state.botVx *= Math.max(0, 1 - dt * 8);
    state.botVz *= Math.max(0, 1 - dt * 8);
    return {};
  }
  if (state.botFakeBiteSec > 0) {
    // Leaped early on player's Pump Fake — momentarily stuck off-balance
    state.botVx *= Math.max(0, 1 - dt * 6);
    state.botVz *= Math.max(0, 1 - dt * 6);
    state.botYaw = Math.atan2(state.playerDx - state.botDx, state.playerDz - state.botDz);
    return {};
  }

  if (state.practiceMode) {
    // Ultra-chill teaching defender: stays well back so beginners can practice moves & green timing freely
    const toRimX = -state.playerDx;
    const toRimZ = COURT_RIM_DZ - state.playerDz;
    const rimDist = Math.hypot(toRimX, toRimZ) || 1;
    const ratio = Math.min(0.85, 3.2 / rimDist);
    const guardX = clamp(state.playerDx + toRimX * ratio, COURT_MIN_DX + 1.0, COURT_MAX_DX - 1.0);
    const guardZ = clamp(state.playerDz + toRimZ * ratio, COURT_MIN_DZ + 1.2, COURT_MAX_DZ - 1.2);
    steerBotToward(state, guardX, guardZ, 1.8, 4.0, dt);
    state.botYaw = Math.atan2(state.playerDx - state.botDx, state.playerDz - state.botDz);
    return {};
  }

  const toRimX = -state.playerDx;
  const toRimZ = COURT_RIM_DZ - state.playerDz;
  const rimDist = Math.hypot(toRimX, toRimZ) || 1;
  const tightArcher = state.styleId === "midorima" && !state.mustClearArc;
  const cushion = state.charging ? 0.92 : tightArcher ? 1.22 : 1.48;
  const ratio = Math.min(0.68, cushion / rimDist);
  // Subtle shade toward player's active dribble hand
  const shadeX = state.dribbleHand * 0.22;
  const guardX = clamp(state.playerDx + toRimX * ratio + shadeX, COURT_MIN_DX + 0.6, COURT_MAX_DX - 0.6);
  const guardZ = clamp(state.playerDz + toRimZ * ratio, COURT_MIN_DZ + 0.7, COURT_MAX_DZ - 0.6);
  const maxSpeed = state.inZone
    ? 3.25
    : state.botInZone
      ? 5.15
      : state.charging
        ? 4.95
        : 4.35;
  steerBotToward(state, guardX, guardZ, maxSpeed, 7.8, dt);
  state.botYaw = Math.atan2(state.playerDx - state.botDx, state.playerDz - state.botDz);
  return {};
}

export function stepBotOffense(state: BotAiStateView, dt: number): BotStepResult {
  if (state.pendingShot) {
    state.botVx *= Math.max(0, 1 - dt * 7);
    state.botVz *= Math.max(0, 1 - dt * 7);
    state.botYaw = Math.atan2(-state.botDx, COURT_RIM_DZ - state.botDz);
    return {};
  }

  // Trigger Rival Zone if charged
  if (!state.botInZone && state.botZoneGauge >= 100) {
    state.botInZone = true;
    state.botZoneTimeLeft = BASKETBALL_ZONE_DURATION_SEC;
    state.bannerText = "RIVAL #7 · ENTERED THE ZONE";
    state.bannerTimer = 1.65;
    state.bannerTone = "miss";
    return { sfx: "zone-enter", callout: "RIVAL #7 ENTERED THE ZONE!" };
  }

  // Currently gathering for a shot -> count down then launch!
  if (state.botChargeTimer > 0) {
    state.botVx *= Math.max(0, 1 - dt * 14);
    state.botVz *= Math.max(0, 1 - dt * 14);
    state.botYaw = Math.atan2(-state.botDx, COURT_RIM_DZ - state.botDz);
    state.botChargeTimer = Math.max(0, state.botChargeTimer - dt);
    if (state.botChargeTimer === 0) {
      return launchBotShot(state);
    }
    return {};
  }

  // Rule check: Bot MUST clear the 3PT arc after defensive board / steal!
  if (state.mustClearArc) {
    const exitX = state.botDx >= 0 ? 2.4 : -2.4;
    steerBotToward(state, exitX, COURT_RIM_DZ + 7.2, state.botInZone ? 5.6 : 4.85, 9.5, dt);
    state.botYaw = Math.atan2(state.botVx, state.botVz);
    const zone = classifyCourtPosition(state.botDx, state.botDz);
    if (zone.isThree) {
      state.mustClearArc = false;
      state.botPlan = "probe";
      state.botPlanTimer = 0.55;
      return { sfx: "clear-arc" };
    }
    return {};
  }

  let sfx: BasketballSfxKind | undefined;

  // Apply crossover burst velocity
  if (state.botCrossoverTimer > 0) {
    const burst = state.botCrossoverTimer / 0.36;
    state.botDx = clamp(state.botDx + state.botCrossoverVx * burst * dt, COURT_MIN_DX + 0.15, COURT_MAX_DX - 0.15);
    state.botDz = clamp(state.botDz + state.botCrossoverVz * burst * dt, COURT_MIN_DZ + 0.15, COURT_MAX_DZ - 0.2);
  }

  const distToPlayer = Math.hypot(state.playerDx - state.botDx, state.playerDz - state.botDz);
  const zone = classifyCourtPosition(state.botDx, state.botDz);

  // Shot clock emergency — shoot immediately!
  if (state.shotClock <= 2.3) {
    return startBotGather(state, zone.distToRim <= 3.1 ? "meteor-jam" : "formless", 0.42);
  }

  // Decide tactical iso plan every ~0.8–1.2s
  state.botPlanTimer -= dt;
  if (state.botPlanTimer <= 0) {
    const playerSagging = distToPlayer > 2.25 && zone.isThree;
    if (playerSagging) {
      state.botPlan = "pullup";
      state.botPlanTimer = 0.7;
    } else if (distToPlayer < 1.8 && state.botCrossoverCooldown <= 0) {
      // Attack close defender with a crisp hesitation crossover!
      const side = state.playerDx >= state.botDx ? -1 : 1;
      state.botCrossoverVx = side * (state.botInZone ? 7.8 : 6.5);
      state.botCrossoverVz = -3.4;
      state.botCrossoverTimer = 0.36;
      state.botCrossoverCooldown = 2.0;
      state.botDribbleHand = side > 0 ? 1 : -1;
      state.botPlan = "drive";
      state.botPlanTimer = 1.15;
      sfx = "crossover";
    } else {
      state.botPlan = nextRand(state) < 0.56 ? "drive" : "stepback";
      state.botPlanTimer = 0.95;
    }
  }

  const speed = state.botInZone ? 5.6 : 4.7;
  if (state.botPlan === "drive") {
    const driveX = state.botDx >= 0 ? 0.95 : -0.95;
    steerBotToward(state, driveX, COURT_RIM_DZ + 2.1, speed * 1.12, 9.0, dt);
    if (zone.distToRim <= (state.botInZone ? 3.2 : 2.65)) {
      return startBotGather(state, "meteor-jam", 0.46);
    }
    if (distToPlayer < 1.35 && state.isClamping && zone.distToRim < 4.5) {
      // Player clamped the drive -> Bot switches to step-back jumper!
      state.botPlan = "stepback";
      state.botPlanTimer = 0.65;
    }
  } else if (state.botPlan === "stepback") {
    const stepX = state.botDx >= 0 ? 3.2 : -3.2;
    steerBotToward(state, stepX, COURT_RIM_DZ + 6.4, speed, 8.5, dt);
    if (state.botPlanTimer < 0.32 && distToPlayer > 1.45) {
      return startBotGather(state, "formless", 0.52);
    }
  } else if (state.botPlan === "pullup") {
    return startBotGather(state, "standard", 0.54);
  } else {
    const probeX = state.playerDx >= 0 ? -2.8 : 2.8;
    steerBotToward(state, probeX, COURT_RIM_DZ + 6.8, speed * 0.92, 7.5, dt);
  }

  const moveSpeed = Math.hypot(state.botVx, state.botVz);
  state.botYaw =
    moveSpeed > 1.5
      ? Math.atan2(state.botVx, state.botVz)
      : Math.atan2(-state.botDx, COURT_RIM_DZ - state.botDz);

  if (moveSpeed > 0.6) {
    state.botDribbleAcc += dt * 2.3;
    if (state.botDribbleAcc >= 1) {
      state.botDribbleAcc = 0;
      if (!sfx) sfx = "dribble";
    }
  }
  return sfx ? { sfx } : {};
}

function startBotGather(
  state: BotAiStateView,
  kind: "standard" | "meteor-jam" | "formless",
  dur: number,
): BotStepResult {
  state.botShotKind = kind;
  state.botChargeDur = dur;
  state.botChargeTimer = dur;
  return { sfx: "charge" };
}

function launchBotShot(state: BotAiStateView): BotStepResult {
  const zone = classifyCourtPosition(state.botDx, state.botDz);
  const contest = computePlayerDefenseContest(state);
  const distToPlayer = Math.hypot(state.playerDx - state.botDx, state.playerDz - state.botDz);

  // Live Player Block Check!
  const blockReach = state.inZone ? 1.65 : 1.28;
  const blocked = state.playerBlockTimer > 0.05 && distToPlayer <= blockReach;

  const baseChance =
    state.botShotKind === "meteor-jam"
      ? 0.86
      : zone.isThree
        ? 0.62
        : 0.72;
  const zoneBoost = state.botInZone ? 0.16 : 0;
  const makeChance = clamp(baseChance + zoneBoost - contest * 0.46, 0.14, 0.94);
  const made = !blocked && nextRand(state) <= makeChance;

  const flightDur =
    blocked
      ? 0.22
      : state.botShotKind === "meteor-jam"
        ? 0.56
        : 0.78;
  state.botShotLockSec = flightDur + 0.15;
  state.botShotLockDur = flightDur + 0.15;
  state.shotSeq += 1;

  const reboundDx = blocked
    ? clamp(state.botDx + (state.botDx - state.playerDx) * 1.4, -4.5, 4.5)
    : clamp((nextRand(state) - 0.5) * 5.2, -4.2, 4.2);
  const reboundDz = blocked
    ? clamp(state.botDz + 1.4, COURT_MIN_DZ + 1.0, COURT_MAX_DZ - 1.0)
    : clamp(COURT_RIM_DZ + 2.2 + nextRand(state) * 3.4, COURT_MIN_DZ + 1.0, COURT_MAX_DZ - 1.0);

  state.pendingShot = {
    shooter: "bot",
    shotKind: state.botShotKind,
    made,
    blocked,
    perfect: made && state.botInZone,
    points: made ? zone.basePoints : 0,
    timer: flightDur,
    reboundDx,
    reboundDz,
  };

  if (blocked) {
    state.blocks += 1;
    state.blockSeq += 1;
    if (!state.inZone) state.zoneGauge = Math.min(100, state.zoneGauge + 26);
    state.bannerText = "BLOCKED! GET THAT OUTTA HERE!";
    state.bannerTimer = 1.4;
    state.bannerTone = "gold";
  }

  const shot: BasketballShotLaunch = {
    seq: state.shotSeq,
    shooter: "bot",
    styleId: "akashi",
    shotKind: state.botShotKind,
    fromDx: state.botDx,
    fromDz: state.botDz,
    made,
    blocked,
    perfect: made && state.botInZone,
    inZone: state.botInZone,
    points: made ? zone.basePoints : 0,
    accentHex: "#EF4444",
    trailHex: "#F97316",
    reboundDx,
    reboundDz,
  };

  return {
    sfx: blocked ? "block" : state.botShotKind === "meteor-jam" ? "dunk" : undefined,
    shot,
    callout: blocked ? "BLOCKED!" : undefined,
  };
}

export function stepBotLooseBall(state: BotAiStateView, dt: number): void {
  if (state.botStunSec > 0) return;
  steerBotToward(
    state,
    state.looseBallDx,
    state.looseBallDz,
    state.botInZone ? 5.8 : 4.9,
    9.5,
    dt,
  );
  state.botYaw = Math.atan2(state.looseBallDx - state.botDx, state.looseBallDz - state.botDz);
}
