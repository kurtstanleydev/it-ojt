import { describe, expect, it } from "vitest";
import {
  evaluateBwfHitQuality,
  evaluateNetTapeContact,
} from "@/lib/world/games/racquet-doubles";
import {
  createRacquetMatch,
  stepRacquetMatch,
  triggerRacquetBubble,
  triggerRacquetShot,
  triggerRacquetSpirit,
} from "@/lib/world/games/racquet-sim";

describe("BWF Badminton 2v2 Doubles, Physics & Optional Skills", () => {
  it("evaluates BWF hit quality and net-tape tumble contact realistically", () => {
    expect(evaluateBwfHitQuality(0.8, 2.05, false, false)).toBe("PERFECT");
    expect(evaluateBwfHitQuality(1.5, 2.05, false, false)).toBe("GOOD");
    expect(evaluateBwfHitQuality(1.98, 2.05, false, false)).toBe("STRETCHED");
    expect(evaluateBwfHitQuality(0.6, 2.05, true, false)).toBe("STRETCHED");

    expect(evaluateNetTapeContact(1.7, 1.55, 0.5)).toBe("clear");
    expect(evaluateNetTapeContact(1.52, 1.55, 0.25)).toBe("tumble");
    expect(evaluateNetTapeContact(1.52, 1.55, 0.85)).toBe("fault");
    expect(evaluateNetTapeContact(1.1, 1.55, 0.1)).toBe("fault");
  });

  it("mounts Badminton at isolated arena origin (0,0) and gates skills when skillsEnabled=false", () => {
    const pure = createRacquetMatch("badminton", "bot", "pro", "curve", {
      format: "2v2",
      skillsEnabled: false,
      doublesRole: "auto",
    });
    expect(pure.courtCenterX).toBe(0);
    expect(pure.courtCenterZ).toBe(0);
    expect(pure.format).toBe("2v2");
    expect(pure.skillsEnabled).toBe(false);

    triggerRacquetSpirit(pure);
    triggerRacquetBubble(pure);
    expect(pure.spiritArmed).toBe(false);
    expect(pure.playerBubbleTimer).toBe(0);

    const skillsOn = createRacquetMatch("badminton", "bot", "pro", "curve", {
      format: "1v1",
      skillsEnabled: true,
    });
    triggerRacquetSpirit(skillsOn);
    expect(skillsOn.spiritArmed).toBe(true);
  });

  it("maintains non-clumping BWF 2v2 doubles spacing and computes live shuttleKph", () => {
    const sim = createRacquetMatch("badminton", "bot", "pro", "curve", {
      format: "2v2",
      skillsEnabled: false,
      doublesRole: "auto",
    });
    triggerRacquetShot(sim, "drive", 100, "player", 0.4);
    for (let i = 0; i < 40; i += 1) {
      stepRacquetMatch(sim, { moveX: 0, moveZ: 0 }, 0.033, 100 + i * 33);
    }
    const partnerDist = Math.hypot(
      (sim.allyX ?? 0) - sim.playerX,
      (sim.allyZ ?? 0) - sim.playerZ,
    );
    expect(partnerDist).toBeGreaterThan(1.8);
    expect(sim.shuttleKph).toBeGreaterThanOrEqual(0);
  });
});
