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
  triggerBasketballBlock,
  triggerBasketballCrossover,
  triggerBasketballPumpFake,
  triggerBasketballSteal,
} from "@/lib/world/basketball/kuroko-engine";
import {
  BASKETBALL_SHOT_CLOCK_SEC,
  BASKETBALL_TARGET_SCORE,
  CHECK_BALL_DZ,
  classifyCourtPosition,
  COURT_RIM_DZ,
  KUROKO_STYLE_ORDER,
  KUROKO_STYLES,
  projectMoveToCourt,
} from "@/lib/world/basketball/kuroko-styles";

describe("NBA 1v1 × Kuroko no Basket engine (Pro Arena Half-Court)", () => {
  it("projects WASD controls accurately for both Landscape Broadcast and 2K camera views", () => {
    expect(KUROKO_STYLE_ORDER).toHaveLength(5);
    for (const id of KUROKO_STYLE_ORDER) {
      expect(KUROKO_STYLES[id].signatureName.length).toBeGreaterThan(3);
    }

    const driveBroadcast = projectMoveToCourt({ moveX: 1, moveZ: 0, camView: "broadcast" });
    expect(driveBroadcast.courtZ).toBeLessThan(-0.9);

    const drive2k = projectMoveToCourt({ moveX: 0, moveZ: -1, camView: "2k" });
    expect(drive2k.courtZ).toBe(-1);
    expect(classifyCourtPosition(0, COURT_RIM_DZ + 1.8)).toMatchObject({ zoneLabel: "PAINT", basePoints: 2 });
    expect(classifyCourtPosition(0, CHECK_BALL_DZ)).toMatchObject({ zoneLabel: "3PT", basePoints: 3 });
  });

  it("enforces 14-second shot clock violation turnover and Clear-the-Arc rule", () => {
    const state = createBasketballMatchState("kuroko", 101);
    state.started = true;
    state.mustClearArc = true;
    state.playerDx = 0;
    state.playerDz = COURT_RIM_DZ + 2.5; // inside 3PT line

    const blockedShot = startBasketballCharge(state);
    expect(blockedShot.sfx).toBe("whistle");
    expect(state.charging).toBe(false);

    // Stepping behind the expanded Pro 3PT arc clears it
    state.playerDz = CHECK_BALL_DZ;
    const cleared = stepBasketballMatch(state, 0.05);
    expect(cleared.sfx).toBe("clear-arc");
    expect(state.mustClearArc).toBe(false);

    state.shotClock = 0.05;
    const violation = stepBasketballMatch(state, 0.1);
    expect(violation.sfx).toBe("whistle");
    expect(state.possession).toBe("check-bot");
    expect(state.shotClock).toBe(BASKETBALL_SHOT_CLOCK_SEC);
  });

  it("supports Pump Fake baiting, Akashi Ankle Breaker, and pending-shot net scoring", () => {
    const state = createBasketballMatchState("akashi", 202);
    state.playerDx = 0;
    state.playerDz = CHECK_BALL_DZ;
    state.botDx = 0;
    state.botDz = CHECK_BALL_DZ - 0.85;

    expect(computeContestLevel(state)).toBeGreaterThan(0.4);
    triggerBasketballCrossover(state, { moveX: -1, moveZ: 0, sprint: false, camView: "2k" });
    expect(state.ankleBreaks).toBe(1);
    expect(state.botStunSec).toBeGreaterThan(2.5);
    expect(computeContestLevel(state)).toBe(0);

    state.botStunSec = 0;
    state.botDx = state.playerDx;
    state.botDz = state.playerDz - 0.9;
    const fakeRes = triggerBasketballPumpFake(state);
    expect(fakeRes.sfx).toBe("pump-fake");

    startBasketballCharge(state);
    const win = computeReleaseWindow(state);
    state.meter = (win.perfectMin + win.perfectMax) / 2;
    const launch = releaseBasketballShot(state);
    expect(launch.shot?.made).toBe(true);
    expect(state.playerScore).toBe(0);

    const splash = stepBasketballMatch(state, 1.0);
    expect(splash.sfx).toBe("swish");
    expect(state.playerScore).toBe(3);
    expect(state.possession).toBe("check-bot");
  });

  it("supports live Player Defense: Steal, Vertical Block -> Loose Ball Rebound scramble", () => {
    const state = createBasketballMatchState("kuroko", 303);
    state.possession = "bot";
    state.playerDx = 0;
    state.playerDz = CHECK_BALL_DZ - 0.6;
    state.botDx = 0;
    state.botDz = CHECK_BALL_DZ;

    state.zoneGauge = 100;
    activateBasketballZone(state);
    const stealRes = triggerBasketballSteal(state);
    expect(stealRes.sfx).toBe("steal");
    expect(state.steals).toBe(1);
    expect(state.possession).toBe("player");

    state.possession = "bot";
    state.botDx = 0;
    state.botDz = CHECK_BALL_DZ;
    state.playerDx = 0;
    state.playerDz = CHECK_BALL_DZ - 0.65;
    state.botChargeTimer = 0.04;
    state.botChargeDur = 0.5;
    triggerBasketballBlock(state);
    const blkLaunch = stepBasketballMatch(state, 0.05);
    expect(blkLaunch.shot?.blocked).toBe(true);
    expect(state.blocks).toBe(1);

    stepBasketballMatch(state, 0.3);
    expect(state.possession).toBe("loose");
    state.playerDx = state.looseBallDx;
    state.playerDz = state.looseBallDz;
    state.looseBallY = 0.6;
    const reb = stepBasketballMatch(state, 0.02);
    expect(reb.sfx).toBe("rebound");
    expect(state.rebounds).toBe(1);
    expect(state.possession).toBe("player");
  });

  it("executes Kagami Meteor Jam and concludes the 1v1 match cleanly at 21 points", () => {
    const state = createBasketballMatchState("kagami", 404);
    state.playerScore = BASKETBALL_TARGET_SCORE - 2;
    state.playerDx = 0;
    state.playerDz = COURT_RIM_DZ + 2.2;
    state.playerVz = -3.4;
    state.isSprinting = true;
    expect(canTriggerDunk(state)).toBe(true);

    startBasketballCharge(state);
    const win = computeReleaseWindow(state);
    state.meter = (win.perfectMin + win.perfectMax) / 2;
    const launch = releaseBasketballShot(state);
    expect(launch.shot?.shotKind).toBe("meteor-jam");
    expect(snapshotBasketballPose(state).phase).toBe("dunk");

    const end = stepBasketballMatch(state, 0.8);
    expect(state.done).toBe(true);
    expect(state.winner).toBe("player");
    expect(end.sfx).toBe("buzzer");
    expect(end.finished?.score).toBe(BASKETBALL_TARGET_SCORE);

    selectBasketballStyle(state, "midorima");
    expect(state.styleId).toBe("kagami");
  });
});
