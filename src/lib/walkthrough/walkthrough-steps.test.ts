import { describe, expect, it } from "vitest";
import {
  canAdvanceWalkthroughStep,
  computeDemoShiftHours,
  getFirstName,
  getStepCooldownMs,
  getWalkthroughSteps,
  MIN_ADVANCE_INTERVAL_MS,
  REVISIT_COOLDOWN_MS,
} from "@/lib/walkthrough/walkthrough-steps";

describe("walkthrough steps and anti-spam pacing", () => {
  it("builds 5 ordered steps with role-tailored photo/review copy", () => {
    const memberSteps = getWalkthroughSteps("member");
    const adminSteps = getWalkthroughSteps("admin");

    expect(memberSteps.map((s) => s.id)).toEqual([
      "welcome",
      "shifts",
      "photos",
      "feed",
      "reports",
    ]);
    expect(adminSteps.map((s) => s.id)).toEqual([
      "welcome",
      "shifts",
      "photos",
      "feed",
      "reports",
    ]);
    expect(memberSteps[2]?.eyebrow).toBe("Official Docs");
    expect(adminSteps[2]?.eyebrow).toBe("Approval Gate");
  });

  it("enforces full cooldown on first visit and shorter debounce on revisit", () => {
    const step = getWalkthroughSteps("member")[1]!;
    expect(getStepCooldownMs(step, false)).toBe(step.cooldownMs);
    expect(getStepCooldownMs(step, false)).toBeGreaterThan(1000);
    expect(getStepCooldownMs(step, true)).toBe(REVISIT_COOLDOWN_MS);
  });

  it("blocks rapid spam clicks before unlock or within the minimum advance interval", () => {
    expect(
      canAdvanceWalkthroughStep({
        nowMs: 1000,
        unlockedAtMs: 1500,
        lastAdvanceAtMs: 0,
      }),
    ).toBe(false);

    expect(
      canAdvanceWalkthroughStep({
        nowMs: 1600,
        unlockedAtMs: 1500,
        lastAdvanceAtMs: 1600 - (MIN_ADVANCE_INTERVAL_MS - 50),
      }),
    ).toBe(false);

    expect(
      canAdvanceWalkthroughStep({
        nowMs: 2000,
        unlockedAtMs: 1500,
        lastAdvanceAtMs: 1500,
      }),
    ).toBe(true);
  });

  it("extracts clean first names and calculates interactive demo shift hours", () => {
    expect(getFirstName("Kurt Stanley Talastas")).toBe("Kurt");
    expect(getFirstName("  ")).toBe("there");
    expect(computeDemoShiftHours("08:00", "17:00", 60)).toBe(8);
    expect(computeDemoShiftHours("08:00", "17:00", 30)).toBe(8.5);
  });
});
