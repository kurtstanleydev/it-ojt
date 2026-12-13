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
  classifyCourtPosition,
  KUROKO_STYLE_ORDER,
  KUROKO_STYLES,
  projectMoveToCourt,
} from "@/lib/world/basketball/kuroko-styles";

describe("NBA 1v1 × Kuroko no Basket engine", () => {
  it("projects WASD controls accurately for both Landscape Broadcast and 2K camera views", () => {
    expect(KUROKO_STYLE_ORDER).toHaveLength(5);
    for (const id of KUROKO_STYLE_ORDER) {
      expect(KUROKO_STYLES[id].signatureName.length).toBeGreaterThan(3);
    }

    // In Landscape Broadcast (hoop on right = -Z), pressing D (+moveX) drives toward the hoop (-courtZ)
    const driveBroadcast = projectMoveToCourt({ moveX: 1, moveZ: 0, camView: "broadcast" });
    expect(driveBroadcast.courtZ).toBeLessThan(-0.9);

    // In 2K view (hoop ahead = -Z), pressing W (-moveZ) drives toward the hoop (-courtZ)
    const drive2k = projectMoveToCourt({ moveX: 0, moveZ: -1, camView: "2k" });
    expect(drive2k.courtZ).toBe(-1);
    expect(classifyCourtPosition(0, -1.0)).toMatchObject({ zoneLabel: "PAINT", basePoints: 2 });
    expect(classifyCourtPosition(0, 1.35)).toMatchObject({ zoneLabel: "3PT", basePoints: 3 });
  });

  it("enforces 14-second shot clock violation turnover and Clear-the-Arc rule", () => {
    const state = createBasketballMatchState("kuroko", 101);
    state.started = true;
    state.mustClearArc = true;
    state.playerDx = 0;
    state.playerDz = -0.5; // inside 3PT line

    // Trying to shoot before clearing the 3PT arc triggers whistle & refuses shot
    const blockedShot = startBasketballCharge(state);
    expect(blockedShot.sfx).toBe("whistle");
    expect(state.charging).toBe(false);

    // Stepping behind 3PT arc clears it
    state.playerDz = 1.4;
    const cleared = stepBasketballMatch(state, 0.05);
    expect(cleared.sfx).toBe("clear-arc");
    expect(state.mustClearArc).toBe(false);

    // Running out the 14s shot clock turns the ball over to Rival #7
    state.shotClock = 0.05;
    const violation = stepBasketballMatch(state, 0.1);
    expect(violation.sfx).toBe("whistle");
    expect(state.possession).toBe("check-bot");
    expect(state.shotClock).toBe(BASKETBALL_SHOT_CLOCK_SEC);
  });

  it("supports Pump Fake baiting, Akashi Ankle Breaker, and pending-shot net scoring", () => {
    const state = createBasketballMatchState("akashi", 202);
    state.playerDx = 0;
    state.playerDz = 1.35;
    state.botDx = 0;
    state.botDz = 0.55;

    expect(computeContestLevel(state)).toBeGreaterThan(0.4);
    triggerBasketballCrossover(state, { moveX: -1, moveZ: 0, sprint: false, camView: "2k" });
    expect(state.ankleBreaks).toBe(1);
    expect(state.botStunSec).toBeGreaterThan(2.5);
    expect(computeContestLevel(state)).toBe(0);

    // Reset bot stun and test Pump Fake
    state.botStunSec = 0;
    state.botDx = state.playerDx;
    state.botDz = state.playerDz - 0.8;
    const fakeRes = triggerBasketballPumpFake(state);
    expect(fakeRes.sfx).toBe("pump-fake");

    // Perfect 3PT release resolves cleanly when ball reaches the rim and switches possession
    startBasketballCharge(state);
    const win = computeReleaseWindow(state);
    state.meter = (win.perfectMin + win.perfectMax) / 2;
    const launch = releaseBasketballShot(state);
    expect(launch.shot?.made).toBe(true);
    expect(state.playerScore).toBe(0); // waits for rim impact!

    const splash = stepBasketballMatch(state, 1.0);
    expect(splash.sfx).toBe("swish");
    expect(state.playerScore).toBe(3);
    expect(state.possession).toBe("check-bot");
  });

  it("supports live Player Defense: Steal, Vertical Block -> Loose Ball Rebound scramble", () => {
    const state = createBasketballMatchState("kuroko", 303);
    state.possession = "bot";
    state.playerDx = 0;
    state.playerDz = 0.5;
    state.botDx = 0;
    state.botDz = 1.0;

    // Zone-boosted steal flips possession cleanly
    state.zoneGauge = 100;
    activateBasketballZone(state);
    const stealRes = triggerBasketballSteal(state);
    expect(stealRes.sfx).toBe("steal");
    expect(state.steals).toBe(1);
    expect(state.possession).toBe("player");

    // Switch back to Bot shooting and time a Player vertical Block
    state.possession = "bot";
    state.botDx = 0;
    state.botDz = 0.9;
    state.playerDx = 0;
    state.playerDz = 0.35;
    state.botChargeTimer = 0.04;
    state.botChargeDur = 0.5;
    triggerBasketballBlock(state);
    const blkLaunch = stepBasketballMatch(state, 0.05);
    expect(blkLaunch.shot?.blocked).toBe(true);
    expect(state.blocks).toBe(1);

    // Resolve deflection into loose ball, then player grabs rebound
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
    state.playerDz = -0.5;
    state.playerVz = -2.2;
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

    selectBasketballStyle(state, "midorima"); // no-op once done
    expect(state.styleId).toBe("kagami");
  });
});
