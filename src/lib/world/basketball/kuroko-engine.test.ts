import { describe, expect, it } from "vitest";
import {
  activateBasketballZone,
  canTriggerDunk,
  computeContestLevel,
  computeReleaseWindow,
  createBasketballMatchState,
  releaseBasketballShot,
  selectBasketballStyle,
  snapshotBasketballPose,
  startBasketballCharge,
  stepBasketballMatch,
  triggerBasketballCrossover,
} from "@/lib/world/basketball/kuroko-engine";
import {
  BASKETBALL_MATCH_DURATION_SEC,
  classifyCourtPosition,
  KUROKO_STYLE_ORDER,
  KUROKO_STYLES,
} from "@/lib/world/basketball/kuroko-styles";

describe("Kuroko no Basket fluid 2D NBA Half-Court engine", () => {
  it("defines 5 Miracle styles and classifies 3PT, Mid-Range, and Paint positions accurately", () => {
    expect(KUROKO_STYLE_ORDER).toHaveLength(5);
    for (const id of KUROKO_STYLE_ORDER) {
      expect(KUROKO_STYLES[id].signatureName.length).toBeGreaterThan(3);
      expect(KUROKO_STYLES[id].dunkRangeMeters).toBeGreaterThan(1);
    }

    expect(classifyCourtPosition(0, -1.0)).toMatchObject({
      zoneLabel: "PAINT",
      basePoints: 2,
      isPaint: true,
    });
    expect(classifyCourtPosition(0, 0.2)).toMatchObject({
      zoneLabel: "MID 2PT",
      basePoints: 2,
      isPaint: false,
    });
    expect(classifyCourtPosition(0, 1.35)).toMatchObject({
      zoneLabel: "3PT",
      basePoints: 3,
      isPaint: false,
    });
    expect(classifyCourtPosition(-2.2, -0.8)).toMatchObject({
      zoneLabel: "3PT",
      basePoints: 3,
      isPaint: false,
    });
  });

  it("supports free 360° WASD movement, sprint stamina drain, and 2D defender tracking", () => {
    const state = createBasketballMatchState("aomine", 101);
    const startDx = state.playerDx;
    const startDz = state.playerDz;

    for (let i = 0; i < 20; i += 1) {
      stepBasketballMatch(state, 0.05, { moveX: 1, moveZ: -0.6, sprint: true });
    }

    expect(state.started).toBe(true);
    expect(state.playerDx).toBeGreaterThan(startDx + 0.9);
    expect(state.playerDz).toBeLessThan(startDz - 0.5);
    expect(state.stamina).toBeLessThan(90);
    // Defender tracks laterally in 2D toward the ball handler
    expect(state.defenderDx).toBeGreaterThan(0.3);
  });

  it("triggers Akashi Emperor Eye Ankle Breaker, drops defender, and eliminates contest", () => {
    const state = createBasketballMatchState("akashi", 202);
    state.playerDx = 0.2;
    state.playerDz = 0.6;
    state.defenderDx = 0.1;
    state.defenderDz = -0.15;

    const beforeContest = computeContestLevel(state);
    expect(beforeContest).toBeGreaterThan(0.4);

    const outcome = triggerBasketballCrossover(state, { moveX: -1, moveZ: 0, sprint: false });
    expect(outcome.sfx).toBe("ankle-break");
    expect(state.ankleBreaks).toBe(1);
    expect(state.defenderStunSec).toBeGreaterThan(2.5);
    expect(computeContestLevel(state)).toBe(0);
  });

  it("executes Kagami Meteor Jam when driving into dunk range and Zone grants +1 clutch bonus", () => {
    const state = createBasketballMatchState("kagami", 303);
    state.playerDx = 0;
    state.playerDz = -0.4;
    state.playerVz = -2.4;
    state.isSprinting = true;
    state.zoneGauge = 100;

    expect(canTriggerDunk(state)).toBe(true);

    const zoneRes = activateBasketballZone(state);
    expect(zoneRes.sfx).toBe("zone-enter");
    expect(state.inZone).toBe(true);

    startBasketballCharge(state);
    const win = computeReleaseWindow(state);
    state.meter = (win.perfectMin + win.perfectMax) / 2;
    const res = releaseBasketballShot(state);

    expect(res.shot?.shotKind).toBe("meteor-jam");
    expect(res.shot?.made).toBe(true);
    expect(res.shot?.points).toBe(3); // 2pt paint dunk + 1 Zone bonus
    expect(res.sfx).toBe("dunk");
    expect(state.dunkImpactSeq).toBe(1);
  });

  it("launches Midorima High-Projectile 3PT from behind the arc and Formless fade on pullback", () => {
    const midorima = createBasketballMatchState("midorima", 404);
    midorima.playerDx = 0;
    midorima.playerDz = 1.4;
    startBasketballCharge(midorima);
    const winM = computeReleaseWindow(midorima);
    midorima.meter = (winM.perfectMin + winM.perfectMax) / 2;
    const resM = releaseBasketballShot(midorima);
    expect(resM.shot?.shotKind).toBe("high-arc");
    expect(resM.shot?.points).toBe(3);

    // Pull-back fadeaway with Kuroko triggers Formless fade pose
    const stepback = createBasketballMatchState("kuroko", 505);
    stepback.playerDx = 0.4;
    stepback.playerDz = 0.5;
    stepback.lastMoveZ = 0.8;
    startBasketballCharge(stepback);
    const winS = computeReleaseWindow(stepback);
    stepback.meter = (winS.perfectMin + winS.perfectMax) / 2;
    const resS = releaseBasketballShot(stepback);
    expect(resS.shot?.shotKind).toBe("formless");
    expect(snapshotBasketballPose(stepback).phase).toBe("fadeaway");
  });

  it("activates Kuroko Vanishing Drive pose, switches dribble hand, and finishes cleanly at buzzer", () => {
    const state = createBasketballMatchState("kuroko", 606);
    const initialHand = state.dribbleHand;
    triggerBasketballCrossover(state, { moveX: 1, moveZ: -0.5, sprint: false });
    const pose = snapshotBasketballPose(state);
    expect(pose.phase).toBe("crossover");
    expect(pose.isVanishing).toBe(true);
    expect(state.dribbleHand).toBe(-initialHand);

    selectBasketballStyle(state, "akashi");
    expect(state.styleId).toBe("akashi");

    const end = stepBasketballMatch(state, BASKETBALL_MATCH_DURATION_SEC + 1);
    expect(state.done).toBe(true);
    expect(end.sfx).toBe("buzzer");
    expect(end.finished?.styleId).toBe("akashi");
  });
});
