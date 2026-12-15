import type { GymMinigameId, GymWorkoutLiveState } from "@/lib/world/types";
import {
  buildGymMinigameResult,
  GYM_MINIGAME_SPECS,
  PUNCH_SEQUENCE,
  scoreSweetSpot,
  type GymCueSfx,
  type GymHudDisplay,
  type GymSimOutcome,
  type GymSimState,
  type PunchCue,
} from "./gym-catalog";

export function createGymSimState(minigameId: GymMinigameId): GymSimState {
  const spec = GYM_MINIGAME_SPECS[minigameId];
  return {
    minigameId,
    done: false,
    elapsed: 0,
    gauge: spec.mechanic === "balance-hold" || spec.mechanic === "pace-keep" ? 0.5 : 0,
    dir: 1,
    reps: 0,
    points: 0,
    combo: 0,
    expectedSide: -1,
    punchIndex: 0,
    holding: false,
    steerDir: 0,
    inZoneSec: 0,
    targetCenter: 0.55,
    animPhase: 0,
    animSide: 0,
    animIntensity: 0,
    impactSeq: 0,
    trackProgress: 0,
    feedback: spec.subtitle,
    feedbackTone: "neutral",
  };
}

function finalizeSim(s: GymSimState, scorePct: number, detail: string): GymSimOutcome {
  s.done = true;
  return {
    sfx: "fanfare",
    finished: buildGymMinigameResult(s.minigameId, scorePct, detail),
  };
}

export function applyGymAction(
  s: GymSimState,
  act: "left" | "right" | "space",
): GymSimOutcome {
  if (s.done) return {};
  const spec = GYM_MINIGAME_SPECS[s.minigameId];

  if (spec.mechanic === "timing-reps" && act === "space") {
    const grade = scoreSweetSpot(s.gauge, 0.5, 0.1, 0.23);
    s.reps += 1;
    s.impactSeq += 1;
    s.animPhase = grade === "miss" ? 0.45 : 1.0;
    s.animIntensity = grade === "perfect" ? 1 : 0.7;
    const sfx: GymCueSfx = grade === "perfect" ? "perfect" : grade === "good" ? "good" : "miss";
    if (grade === "perfect") {
      s.points += 100;
      s.combo += 1;
      s.feedback = spec.ui?.perfectText ?? "PERFECT LOCKOUT!";
      s.feedbackTone = "gold";
    } else if (grade === "good") {
      s.points += 75;
      s.combo += 1;
      s.feedback = spec.ui?.goodText ?? "SOLID REP!";
      s.feedbackTone = "good";
    } else {
      s.points += 35;
      s.combo = 0;
      s.feedback = spec.ui?.missText ?? "WOBBLED — STEADY!";
      s.feedbackTone = "miss";
    }
    if (s.reps >= spec.targetCount) {
      return finalizeSim(
        s,
        s.points / spec.targetCount,
        `${s.reps}/${spec.targetCount} ${spec.ui?.unitLabel ?? "reps"}`,
      );
    }
    return { sfx };
  }

  if (spec.mechanic === "alternating-rhythm" && (act === "left" || act === "right")) {
    const wanted = s.expectedSide === -1 ? "left" : "right";
    if (act === wanted) {
      s.reps += 1;
      s.combo += 1;
      s.points += 100;
      s.animSide = s.expectedSide;
      s.animPhase = 1.0;
      s.impactSeq += 1;
      s.expectedSide = s.expectedSide === -1 ? 1 : -1;
      s.feedback =
        s.combo >= 4
          ? `${spec.ui?.perfectText ?? "CURL COMBO"} x${s.combo}!`
          : (spec.ui?.goodText ?? "NICE CURL!");
      s.feedbackTone = s.combo >= 4 ? "gold" : "good";
      if (s.reps >= spec.targetCount) {
        return finalizeSim(
          s,
          s.points / spec.targetCount,
          `${s.reps} ${spec.ui?.unitLabel ?? "curls"}`,
        );
      }
      return { sfx: s.combo >= 4 ? "perfect" : "good" };
    }
    s.combo = 0;
    s.points = Math.max(0, s.points - 15);
    s.feedback = `SWITCH TO ${wanted.toUpperCase()} SIDE!`;
    s.feedbackTone = "miss";
    return { sfx: "miss" };
  }

  if (spec.mechanic === "combo-punch") {
    const expected = PUNCH_SEQUENCE[s.punchIndex % PUNCH_SEQUENCE.length]!;
    const mapped: PunchCue = act === "space" ? "power" : act;
    if (mapped === expected) {
      s.reps += 1;
      s.punchIndex += 1;
      s.combo += 1;
      s.points += expected === "power" ? 110 : 95;
      s.animSide = expected === "left" ? -1 : expected === "right" ? 1 : 0;
      s.animPhase = 1.0;
      s.animIntensity = expected === "power" ? 1.0 : 0.65;
      s.impactSeq += 1;
      s.feedback =
        expected === "power"
          ? (spec.ui?.perfectText ?? "POWER HOOK!")
          : (spec.ui?.goodText ?? `${expected.toUpperCase()} HIT!`);
      s.feedbackTone = expected === "power" ? "gold" : "good";
      if (s.reps >= spec.targetCount) {
        return finalizeSim(
          s,
          Math.min(100, s.points / spec.targetCount),
          `${s.reps} ${spec.ui?.unitLabel ?? "combo hits"}`,
        );
      }
      return { sfx: spec.shopId === "gym" ? "punch" : expected === "power" ? "perfect" : "good" };
    }
    s.combo = 0;
    const expectedLabel =
      expected === "left"
        ? (spec.ui?.leftLabel ?? "LEFT")
        : expected === "right"
          ? (spec.ui?.rightLabel ?? "RIGHT")
          : (spec.ui?.centerLabel ?? "POWER");
    s.feedback = `HIT ${expectedLabel}!`;
    s.feedbackTone = "miss";
    return { sfx: "miss" };
  }

  if (spec.mechanic === "sprint-dash" && (act === "left" || act === "right")) {
    const wanted = s.expectedSide === -1 ? "left" : "right";
    if (act === wanted) {
      s.reps += 1;
      s.combo += 1;
      s.expectedSide = s.expectedSide === -1 ? 1 : -1;
      s.trackProgress = Math.min(1, s.reps / spec.targetCount);
      s.animPhase = (s.animPhase + 0.5) % 1;
      s.animIntensity = 1.0;
      s.impactSeq += 1;
      s.feedback = `${(s.trackProgress * 5).toFixed(1)}m / 5.0m`;
      s.feedbackTone = s.trackProgress > 0.7 ? "gold" : "good";
      if (s.reps >= spec.targetCount) {
        const speedBonus = Math.max(55, 100 - Math.max(0, s.elapsed - 4.2) * 7);
        return finalizeSim(s, speedBonus, `5.0m in ${s.elapsed.toFixed(1)}s`);
      }
      return { sfx: "step" };
    }
    s.feedback = `ALTERNATE ${wanted.toUpperCase()}!`;
    s.feedbackTone = "miss";
    return {};
  }

  if (spec.mechanic === "pace-keep" && act === "space") {
    s.gauge = Math.min(1, s.gauge + 0.14);
    s.animIntensity = Math.max(0.35, s.gauge);
    return { sfx: "step" };
  }
  return {};
}

export function releaseGymHold(s: GymSimState): GymSimOutcome {
  const spec = GYM_MINIGAME_SPECS[s.minigameId];
  if (s.done || spec.mechanic !== "hold-release" || !s.holding) return {};
  s.holding = false;
  const grade = scoreSweetSpot(s.gauge, 0.79, 0.11, 0.22);
  s.reps += 1;
  s.impactSeq += 1;
  const sfx: GymCueSfx = grade === "perfect" ? "perfect" : grade === "good" ? "good" : "miss";
  if (grade === "perfect") {
    s.points += 100;
    s.combo += 1;
    s.feedback = spec.ui?.perfectText ?? "PERFECT PEAK PULL!";
    s.feedbackTone = "gold";
  } else if (grade === "good") {
    s.points += 75;
    s.combo += 1;
    s.feedback = spec.ui?.goodText ?? "GOOD CONTROL!";
    s.feedbackTone = "good";
  } else {
    s.points += 40;
    s.combo = 0;
    s.feedback =
      s.gauge > 0.9
        ? (spec.ui?.overHoldText ?? "OVER-PULLED!")
        : (spec.ui?.underHoldText ?? "HOLD LONGER!");
    s.feedbackTone = "miss";
  }
  s.gauge = 0;
  if (s.reps >= spec.targetCount) {
    return finalizeSim(
      s,
      s.points / spec.targetCount,
      `${s.reps}/${spec.targetCount} ${spec.ui?.unitLabel ?? "sets"}`,
    );
  }
  return { sfx };
}

export function stepGymSim(
  s: GymSimState,
  dt: number,
  options?: { disableTimerExpiry?: boolean },
): GymSimOutcome {
  if (s.done) return {};
  const spec = GYM_MINIGAME_SPECS[s.minigameId];
  s.elapsed += dt;
  const timeLeft = Math.max(0, spec.durationSec - s.elapsed);

  if (spec.mechanic === "timing-reps") {
    const speed = 1.05 + s.reps * 0.14;
    s.gauge += s.dir * speed * dt;
    if (s.gauge >= 1) { s.gauge = 1; s.dir = -1; }
    if (s.gauge <= 0) { s.gauge = 0; s.dir = 1; }
    s.animPhase = Math.max(0, s.animPhase - dt * 1.4);
  } else if (spec.mechanic === "alternating-rhythm" || spec.mechanic === "combo-punch") {
    s.animPhase = Math.max(0, s.animPhase - dt * 3.8);
    s.animIntensity = Math.max(0, s.animIntensity - dt * 2.2);
  } else if (spec.mechanic === "sprint-dash") {
    s.animIntensity = Math.max(0.15, s.animIntensity - dt * 1.8);
  } else if (spec.mechanic === "pace-keep") {
    s.targetCenter = 0.56 + Math.sin(s.elapsed * 0.9) * 0.16;
    s.gauge = Math.max(0, s.gauge - dt * 0.34);
    s.animPhase = (s.animPhase + dt * (1.2 + s.gauge * 2.8)) % 1;
    s.animIntensity = s.gauge;
    if (Math.abs(s.gauge - s.targetCenter) <= 0.16) {
      s.inZoneSec += dt;
      s.feedback = "PERFECT PACE!";
      s.feedbackTone = "gold";
    } else {
      s.feedback = s.gauge < s.targetCenter ? "TAP FASTER!" : "EASE UP!";
      s.feedbackTone = "neutral";
    }
  } else if (spec.mechanic === "hold-release") {
    if (s.holding) {
      s.gauge = Math.min(1, s.gauge + dt * 0.72);
      s.animPhase = s.gauge;
      s.animIntensity = s.gauge;
    } else {
      s.animPhase = Math.max(0, s.animPhase - dt * 2.6);
      s.animIntensity = Math.max(0, s.animIntensity - dt * 2.2);
    }
  } else if (spec.mechanic === "balance-hold") {
    const drift = Math.sin(s.elapsed * 1.7) * 0.34 + Math.cos(s.elapsed * 2.9) * 0.16;
    s.gauge = Math.max(0, Math.min(1, s.gauge + (drift + s.steerDir * 0.85) * dt));
    s.animPhase = (s.gauge - 0.5) * 2;
    if (Math.abs(s.gauge - 0.5) <= 0.17) {
      s.inZoneSec += dt;
      s.feedback = spec.ui?.balanceSteadyText ?? "STEADY & BALANCED";
      s.feedbackTone = "gold";
    } else {
      s.feedback = s.gauge < 0.5 ? "LEAN RIGHT →" : "← LEAN LEFT";
      s.feedbackTone = "neutral";
    }
  }

  if (!options?.disableTimerExpiry && timeLeft <= 0) {
    if (spec.mechanic === "pace-keep" || spec.mechanic === "balance-hold") {
      return finalizeSim(s, (s.inZoneSec / spec.durationSec) * 100, `${s.inZoneSec.toFixed(1)}s in zone`);
    }
    const pct = Math.min(100, (s.points / Math.max(1, spec.targetCount)) || (s.reps / spec.targetCount) * 100);
    return finalizeSim(s, pct, `${s.reps}/${spec.targetCount} done`);
  }
  return {};
}

export function snapshotGymPose(s: GymSimState): GymWorkoutLiveState {
  return {
    kind: s.minigameId,
    phase: s.animPhase,
    intensity: s.animIntensity,
    side: s.animSide,
    impactSeq: s.impactSeq,
    trackProgress: s.trackProgress,
  };
}

export function snapshotGymDisplay(s: GymSimState): GymHudDisplay {
  const spec = GYM_MINIGAME_SPECS[s.minigameId];
  const tMin = spec.mechanic === "pace-keep" ? Math.max(0, s.targetCenter - 0.16) : spec.mechanic === "hold-release" ? 0.68 : 0.34;
  const tMax = spec.mechanic === "pace-keep" ? Math.min(1, s.targetCenter + 0.16) : spec.mechanic === "hold-release" ? 0.9 : 0.66;
  const cue: GymHudDisplay["cue"] =
    spec.mechanic === "combo-punch"
      ? PUNCH_SEQUENCE[s.punchIndex % PUNCH_SEQUENCE.length]!
      : spec.mechanic === "alternating-rhythm" || spec.mechanic === "sprint-dash"
        ? (s.expectedSide === -1 ? "left" : "right")
        : spec.mechanic === "hold-release"
          ? "hold"
          : spec.mechanic === "balance-hold"
            ? "balance"
            : "press";
  return {
    gauge: s.gauge,
    targetMin: tMin,
    targetMax: tMax,
    progress:
      spec.mechanic === "pace-keep" || spec.mechanic === "balance-hold"
        ? Math.round((s.inZoneSec / spec.durationSec) * 100)
        : s.reps,
    total: spec.targetCount,
    timeLeft: Math.max(0, spec.durationSec - s.elapsed),
    combo: s.combo,
    cue,
    feedback: s.feedback,
    feedbackTone: s.feedbackTone,
    holding: s.holding,
  };
}
