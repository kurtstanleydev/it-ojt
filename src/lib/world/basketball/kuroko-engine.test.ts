import { describe, expect, it } from "vitest";
import {
  activateBasketballZone,
  computeReleaseWindow,
  createBasketballMatchState,
  jumpToBasketballSpot,
  moveBasketballSpot,
  releaseBasketballShot,
  selectBasketballStyle,
  snapshotBasketballDisplay,
  snapshotBasketballPose,
  startBasketballCharge,
  stepBasketballMatch,
  triggerBasketballCrossover,
} from "@/lib/world/basketball/kuroko-engine";
import {
  BASKETBALL_COURT_SPOTS,
  BASKETBALL_MATCH_DURATION_SEC,
  BASKETBALL_SWEET_CENTER,
  KUROKO_STYLE_ORDER,
  KUROKO_STYLES,
} from "@/lib/world/basketball/kuroko-styles";

describe("Kuroko Half-Court basketball simulation", () => {
  it("defines all 5 Generation of Miracles styles and 5 court spots cleanly", () => {
    expect(KUROKO_STYLE_ORDER).toHaveLength(5);
    expect(BASKETBALL_COURT_SPOTS).toHaveLength(5);
    for (const id of KUROKO_STYLE_ORDER) {
      const spec = KUROKO_STYLES[id];
      expect(spec.accentHex).toMatch(/^#[0-9A-F]{6}$/i);
      expect(spec.signatureName.length).toBeGreaterThan(3);
    }
  });

  it("triggers Ankle Breaker on crossover and widens the shot window", () => {
    const state = createBasketballMatchState("akashi");
    const contestedWin = computeReleaseWindow(state);
    expect(contestedWin.contestLevel).toBeGreaterThan(0.5);

    const cross = triggerBasketballCrossover(state);
    expect(cross.sfx).toBe("ankle-break");
    expect(state.ankleBreaks).toBe(1);
    expect(state.defenderStunSec).toBeGreaterThan(2);
    expect(state.zoneGauge).toBeGreaterThan(0);

    const openWin = computeReleaseWindow(state);
    expect(openWin.contestLevel).toBe(0);
    expect(openWin.sweetMax - openWin.sweetMin).toBeGreaterThan(
      contestedWin.sweetMax - contestedWin.sweetMin,
    );
  });

  it("guarantees Miracle make & Zone gauge gain on perfect release across all styles", () => {
    for (const styleId of KUROKO_STYLE_ORDER) {
      const state = createBasketballMatchState(styleId);
      // Move to 3PT wing so Midorima launches high-arc and Kagami launches meteor-jam
      jumpToBasketballSpot(state, 1);
      startBasketballCharge(state);
      state.meter = BASKETBALL_SWEET_CENTER;
      const out = releaseBasketballShot(state);
      expect(out.shot?.made).toBe(true);
      expect(out.shot?.perfect).toBe(true);
      expect(out.shot?.shotKind).toBe(KUROKO_STYLES[styleId].shotKind);
      expect(state.score).toBe(3);
      expect(state.perfects).toBe(1);
      expect(state.zoneGauge).toBeGreaterThan(0);
    }
  });

  it("activates The Zone at 100% gauge, awards +1 clutch bonus, and exposes Zone pose", () => {
    const state = createBasketballMatchState("kagami");
    expect(activateBasketballZone(state).sfx).toBeUndefined();

    state.zoneGauge = 100;
    const zoneOut = activateBasketballZone(state);
    expect(zoneOut.sfx).toBe("zone-enter");
    expect(state.inZone).toBe(true);
    expect(state.zonesEntered).toBe(1);

    const pose = snapshotBasketballPose(state);
    expect(pose.inZone).toBe(true);
    expect(pose.accentHex).toBe(KUROKO_STYLES.kagami.accentHex);

    startBasketballCharge(state);
    state.meter = BASKETBALL_SWEET_CENTER;
    const dunkOut = releaseBasketballShot(state);
    expect(dunkOut.sfx).toBe("dunk");
    expect(dunkOut.shot?.shotKind).toBe("meteor-jam");
    // Paint spot (2pt) + Zone clutch bonus (+1) = 3pt!
    expect(dunkOut.shot?.points).toBe(3);
    expect(state.score).toBe(3);
  });

  it("supports Kuroko Vanishing Drive pose, style switching, movement, and buzzer finish", () => {
    const state = createBasketballMatchState("kuroko");
    expect(moveBasketballSpot(state, -1).sfx).toBe("dribble");
    expect(state.spotIndex).toBe(1);

    triggerBasketballCrossover(state);
    const crossPose = snapshotBasketballPose(state);
    expect(crossPose.phase).toBe("crossover");
    expect(crossPose.isVanishing).toBe(true);

    selectBasketballStyle(state, "aomine");
    expect(snapshotBasketballDisplay(state).styleId).toBe("aomine");

    // Advance past full 60s match clock -> buzzer & box score result
    let finished = undefined;
    for (let i = 0; i < Math.ceil(BASKETBALL_MATCH_DURATION_SEC / 0.05) + 4; i += 1) {
      const step = stepBasketballMatch(state, 0.05);
      if (step.finished) {
        finished = step.finished;
        break;
      }
    }
    expect(state.done).toBe(true);
    expect(finished).toBeDefined();
    expect(finished?.styleId).toBe("aomine");
    expect(finished?.ankleBreaks).toBe(1);
  });
});
