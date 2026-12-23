import { describe, expect, it } from "vitest";
import {
  classifyShotQuality,
  evaluateRealisticShot,
  rollDynamicShotWindow,
  selectDunkPackage,
} from "@/lib/world/basketball/shot-mechanics";

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe("shot-mechanics", () => {
  it("randomizes the green sweet-spot across shots and narrows it under contest", () => {
    const rng = makeRng(1337);
    const centers = new Set<number>();
    for (let i = 0; i < 12; i += 1) {
      const w = rollDynamicShotWindow({
        rng,
        category: "three",
        contest: 0,
        stamina: 90,
      });
      expect(w.greenCenter).toBeGreaterThanOrEqual(0.58);
      expect(w.greenCenter).toBeLessThanOrEqual(0.88);
      expect(w.greenMax - w.greenMin).toBeLessThan(w.goodMax - w.goodMin);
      centers.add(Math.round(w.greenCenter * 100));
    }
    expect(centers.size).toBeGreaterThanOrEqual(6);

    const openWin = rollDynamicShotWindow({ rng: () => 0.5, category: "three", contest: 0.05, stamina: 95 });
    const smotheredWin = rollDynamicShotWindow({ rng: () => 0.5, category: "three", contest: 0.9, stamina: 20, isFatigued: true });
    expect(smotheredWin.greenMax - smotheredWin.greenMin).toBeLessThan(openWin.greenMax - openWin.greenMin);
  });

  it("makes wide-open non-green shots reliably and rewards meter-off realism bonus", () => {
    const win = rollDynamicShotWindow({ rng: () => 0.5, category: "jumper", contest: 0.05, stamina: 95 });
    const nonGreenGood = win.goodMin + 0.02;
    expect(nonGreenGood).toBeLessThan(win.greenMin);

    const openEval = evaluateRealisticShot({
      rng: () => 0.4,
      category: "jumper",
      contest: 0.05,
      stamina: 95,
      meterVal: nonGreenGood,
      window: win,
      fromDx: 0,
      distToRim: 4.2,
    });
    expect(openEval.grade).toBe("GOOD");
    expect(openEval.qualityLabel).toBe("WIDE OPEN");
    expect(openEval.makeChance).toBeGreaterThanOrEqual(0.72);
    expect(openEval.made).toBe(true);

    const meterOffEval = evaluateRealisticShot({
      rng: () => 0.4,
      category: "jumper",
      contest: 0.05,
      stamina: 95,
      meterOff: true,
      meterVal: nonGreenGood,
      window: win,
      fromDx: 0,
      distToRim: 4.2,
    });
    expect(meterOffEval.makeChance).toBeGreaterThan(openEval.makeChance);

    const smotheredEval = evaluateRealisticShot({
      rng: () => 0.5,
      category: "three",
      contest: 0.88,
      stamina: 30,
      meterVal: nonGreenGood,
      window: win,
      fromDx: 0,
      distToRim: 6.4,
    });
    expect(smotheredEval.qualityLabel).toBe("SMOTHERED");
    expect(smotheredEval.makeChance).toBeLessThan(0.32);
  });

  it("classifies shot quality labels and picks contextual dunk packages", () => {
    expect(classifyShotQuality(0.08)).toBe("WIDE OPEN");
    expect(classifyShotQuality(0.25)).toBe("OPEN");
    expect(classifyShotQuality(0.45)).toBe("LIGHT CONTEST");
    expect(classifyShotQuality(0.68)).toBe("HEAVY CONTEST");
    expect(classifyShotQuality(0.92)).toBe("SMOTHERED");

    expect(selectDunkPackage(true, 0.1, 0.9, () => 0.2)).toBe("windmill");
    expect(selectDunkPackage(false, 0.5, 0.9, () => 0.2)).toBe("two-hand");
    expect(selectDunkPackage(false, 0.1, 0.9, () => 0.2)).toBe("tomahawk");
  });
});
