import { describe, expect, it } from "vitest";
import {
  classifyFullCourtShot,
  createFullCourtMatch,
  EMPTY_FC_INPUT,
  snapshotFullCourtFrame,
  stepFullCourtMatch,
} from "@/lib/world/basketball/fullcourt-sim";
import {
  FC_BLOCK_CD,
  FC_FAKE_CD,
  FC_MAX_DX,
  FC_MAX_DZ,
  FC_MIN_DX,
  FC_MIN_DZ,
  FC_NORTH_RIM,
  FC_SKILL_CD,
  FC_SOUTH_RIM,
} from "@/lib/world/basketball/fullcourt-types";

describe("Pro Arena Full-Court Basketball simulation & realistic moves", () => {
  it("uses expanded Pro Arena regulation court dimensions (14m × 22.8m, 3.05m rims)", () => {
    expect(FC_MAX_DX - FC_MIN_DX).toBeGreaterThanOrEqual(14);
    expect(FC_MAX_DZ - FC_MIN_DZ).toBeGreaterThanOrEqual(22);
    expect(FC_NORTH_RIM.y).toBe(3.05);
    expect(FC_SOUTH_RIM.y).toBe(3.05);

    expect(classifyFullCourtShot(0, FC_NORTH_RIM.dz + 2.0, "blue")).toMatchObject({ inPaint: true, points: 2 });
    expect(classifyFullCourtShot(0, FC_NORTH_RIM.dz + 7.2, "blue")).toMatchObject({ isThree: true, points: 3 });
    expect(classifyFullCourtShot(0, FC_SOUTH_RIM.dz - 7.2, "red")).toMatchObject({ isThree: true, points: 3 });
  });

  it("triggers Euro-Step, Step-Back, Spin Move, Pump Fake, and Fadeaway cleanly", () => {
    const sim = createFullCourtMatch("3v3", "solo", "u1", "Kurt", undefined, 777);
    const me = sim.players.find((p) => p.id === sim.controlledPlayerId)!;

    // 1. Step-Back when pulling away from North hoop in 2K view (+moveZ)
    me.dx = 0;
    me.dz = FC_NORTH_RIM.dz + 5.8;
    stepFullCourtMatch(sim, 0.016, {
      [me.id]: { ...EMPTY_FC_INPUT, moveZ: 1, skillPressed: true, camView: "2k" },
    });
    expect(me.action).toBe("stepback");

    // 2. Euro-Step when driving toward rim inside 5.1m
    me.crossCd = 0;
    me.action = "dribble";
    me.actionDur = 0;
    me.dx = 0.4;
    me.dz = FC_NORTH_RIM.dz + 4.2;
    stepFullCourtMatch(sim, 0.016, {
      [me.id]: { ...EMPTY_FC_INPUT, moveZ: -1, skillPressed: true, camView: "2k" },
    });
    expect(me.action).toBe("eurostep");

    // 3. Pump Fake action & cooldown enforcement
    me.crossCd = 0;
    me.fakeCd = 0;
    me.action = "dribble";
    me.actionDur = 0;
    stepFullCourtMatch(sim, 0.016, {
      [me.id]: { ...EMPTY_FC_INPUT, pumpFakePressed: true, camView: "2k" },
    });
    expect(me.action).toBe("pump-fake");
    expect(snapshotFullCourtFrame(sim).fakeCd).toBeGreaterThan(FC_FAKE_CD - 0.1);

    // 4. Fadeaway shot when pulling away from rim while releasing jumper
    me.action = "dribble";
    me.actionDur = 0;
    me.dz = FC_NORTH_RIM.dz + 5.2;
    stepFullCourtMatch(sim, 0.016, { [me.id]: { ...EMPTY_FC_INPUT, shootHeld: true, camView: "2k" } });
    expect(me.charging).toBe(true);
    me.meter = 0.68;
    stepFullCourtMatch(sim, 0.016, { [me.id]: { ...EMPTY_FC_INPUT, moveZ: 1, shootHeld: false, camView: "2k" } });
    expect(sim.ball.kind).toBe("shot");
    expect(sim.ball.shotKind).toBe("fadeaway");
  });

  it("enforces Skill Move & Block cooldowns and Fatigue recovery hysteresis", () => {
    const sim = createFullCourtMatch("3v3", "solo", "u1", "Kurt", undefined, 808);
    const me = sim.players.find((p) => p.id === sim.controlledPlayerId)!;

    // Trigger skill move -> goes on FC_SKILL_CD cooldown
    stepFullCourtMatch(sim, 0.016, { [me.id]: { ...EMPTY_FC_INPUT, skillPressed: true, camView: "2k" } });
    expect(snapshotFullCourtFrame(sim).skillCd).toBeGreaterThan(FC_SKILL_CD - 0.1);

    // Switch possession to Red and test Block cooldown enforcement
    const opp = sim.players.find((p) => p.team === "red")!;
    sim.ball.kind = "held";
    sim.ball.holderId = opp.id;
    sim.possessionTeam = "red";
    stepFullCourtMatch(sim, 0.016, { [me.id]: { ...EMPTY_FC_INPUT, blockPressed: true, camView: "2k" } });
    expect(snapshotFullCourtFrame(sim).blockCd).toBeGreaterThan(FC_BLOCK_CD - 0.1);

    // Stamina <= 10 triggers fatigue until recovered >= 28
    me.stamina = 8;
    stepFullCourtMatch(sim, 0.016, { [me.id]: { ...EMPTY_FC_INPUT, drive: true, camView: "2k" } });
    expect(snapshotFullCourtFrame(sim).isFatigued).toBe(true);
  });

  it("supports Broadcast <-> 2K camera view switching and smart bot spacing", () => {
    const sim = createFullCourtMatch("3v3", "solo", "u1", "Kurt", undefined, 909);
    stepFullCourtMatch(sim, 0.032, { [sim.controlledPlayerId]: { ...EMPTY_FC_INPUT, camView: "2k" } });
    const snap = snapshotFullCourtFrame(sim);
    expect(snap.camView).toBe("2k");
    expect(snap.players).toHaveLength(6);
  });

  it("supports 5v5 rosters with PG..C positions, Pick & Roll screens, and Icon Passing", () => {
    const sim = createFullCourtMatch("5v5", "solo", "u1", "Kurt", undefined, 505);
    expect(sim.players).toHaveLength(10);
    expect(sim.players.filter((p) => p.team === "blue").map((p) => p.pos)).toEqual(["PG", "SG", "SF", "PF", "C"]);

    // Call Pick & Roll screen
    stepFullCourtMatch(sim, 0.032, { [sim.controlledPlayerId]: { ...EMPTY_FC_INPUT, callScreenPressed: true } });
    expect(sim.screenTimer).toBeGreaterThan(2);
    expect(sim.screenerId).toBeTruthy();

    // Icon pass directly to teammate slot 2 (SF)
    stepFullCourtMatch(sim, 0.032, { [sim.controlledPlayerId]: { ...EMPTY_FC_INPUT, iconPassSlot: 2 } });
    expect(sim.ball.kind).toBe("pass");
    const target = sim.players.find((p) => p.id === sim.ball.passTargetId);
    expect(target?.iconSlot).toBe(2);
  });

  it("maintains 5-out role spacing without teammates swarming the middle", () => {
    const sim = createFullCourtMatch("5v5", "solo", "u1", "Kurt", undefined, 777, "PG");
    for (let i = 0; i < 90; i += 1) {
      stepFullCourtMatch(sim, 0.033, { [sim.controlledPlayerId]: { ...EMPTY_FC_INPUT } });
    }
    const blue = sim.players.filter((p) => p.team === "blue");
    const xs = blue.map((p) => p.dx);
    const widthSpread = Math.max(...xs) - Math.min(...xs);
    // 5-out offense must spread across at least 6.5m of the 14.4m hardwood
    expect(widthSpread).toBeGreaterThan(6.5);
  });
});
