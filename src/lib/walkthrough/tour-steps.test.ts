import { describe, expect, it } from "vitest";
import {
  canAdvanceTourStep,
  computePopoverPosition,
  expandSpotlightRect,
  FIRST_VISIT_COOLDOWN_MS,
  getEffectiveStepCooldownMs,
  getNextStepButtonLabel,
  getSpotlightSteps,
  MIN_ADVANCE_INTERVAL_MS,
  REVISIT_COOLDOWN_MS,
} from "./tour-steps";

describe("spotlight walkthrough tour engine", () => {
  it("builds role-aware multi-page stops ending at Settings replay", () => {
    const adminSteps = getSpotlightSteps("admin");
    const mentorSteps = getSpotlightSteps("mentor");
    const memberSteps = getSpotlightSteps("member");

    expect(adminSteps.map((s) => s.id)).toEqual([
      "log-today",
      "timeline-controls",
      "progress-bell",
      "upload-dropzone",
      "feed-composer",
      "review-queue",
      "reports-export",
      "settings-walkthrough",
    ]);
    expect(mentorSteps.map((s) => s.id)).toEqual(adminSteps.map((s) => s.id));
    expect(memberSteps.map((s) => s.id)).toEqual([
      "log-today",
      "timeline-controls",
      "progress-bell",
      "upload-dropzone",
      "feed-composer",
      "reports-export",
      "settings-walkthrough",
    ]);
    expect(adminSteps[adminSteps.length - 1]?.route).toBe("/settings");
  });

  it("enforces anti-spam cooldowns and shortens revisit cooldown cleanly", () => {
    const steps = getSpotlightSteps("admin");
    const first = steps[0]!;
    const visited = new Set<string>();

    expect(getEffectiveStepCooldownMs(first, visited)).toBe(
      FIRST_VISIT_COOLDOWN_MS,
    );
    visited.add(first.id);
    expect(getEffectiveStepCooldownMs(first, visited)).toBe(REVISIT_COOLDOWN_MS);

    expect(
      canAdvanceTourStep({
        nowMs: 1400,
        unlockedAtMs: 1500,
        lastAdvanceAtMs: 0,
      }),
    ).toBe(false);
    expect(
      canAdvanceTourStep({
        nowMs: 1500,
        unlockedAtMs: 1500,
        lastAdvanceAtMs: 1500 - (MIN_ADVANCE_INTERVAL_MS - 10),
      }),
    ).toBe(false);
    expect(
      canAdvanceTourStep({
        nowMs: 2000,
        unlockedAtMs: 1500,
        lastAdvanceAtMs: 1500,
      }),
    ).toBe(true);
  });

  it("labels cross-module steps with their destination module name", () => {
    const steps = getSpotlightSteps("member");
    expect(getNextStepButtonLabel(steps[0]!, steps[1]!)).toBe("Next");
    expect(getNextStepButtonLabel(steps[2]!, steps[3]!)).toBe("Next: Upload");
    expect(getNextStepButtonLabel(steps[steps.length - 1]!, null)).toBe(
      "Finish",
    );
  });

  it("clamps spotlight cutouts and flips popovers inside mobile safe bounds", () => {
    const mobileViewport = { width: 390, height: 844 };
    const safeInsets = { top: 64, right: 12, bottom: 96, left: 12 };

    const expanded = expandSpotlightRect(
      { top: 2, left: 280, width: 108, height: 32 },
      8,
      mobileViewport,
    );
    expect(expanded.left).toBeGreaterThanOrEqual(4);
    expect(expanded.left + expanded.width).toBeLessThanOrEqual(386);
    expect(expanded.top).toBeGreaterThanOrEqual(4);

    // Near bottom of mobile viewport: should flip above the target cleanly
    const bottomTarget = { top: 670, left: 16, width: 358, height: 52 };
    const pos = computePopoverPosition(
      bottomTarget,
      { width: 340, height: 180 },
      mobileViewport,
      safeInsets,
      "bottom",
    );
    expect(pos.placement).toBe("top");
    expect(pos.top + 180).toBeLessThanOrEqual(bottomTarget.top);
    expect(pos.left).toBeGreaterThanOrEqual(safeInsets.left);
    expect(pos.left + 340).toBeLessThanOrEqual(
      mobileViewport.width - safeInsets.right,
    );

    // Center fallback when target is missing
    const centered = computePopoverPosition(
      null,
      { width: 340, height: 180 },
      mobileViewport,
      safeInsets,
      "bottom",
    );
    expect(centered.placement).toBe("center");
    expect(centered.left).toBe(25);
  });

  it("places desktop sidebar targets to the right with aligned arrow offset", () => {
    const desktopViewport = { width: 1440, height: 900 };
    const safeInsets = { top: 16, right: 16, bottom: 16, left: 16 };
    const sidebarBottom = { top: 710, left: 10, width: 200, height: 160 };

    const pos = computePopoverPosition(
      sidebarBottom,
      { width: 344, height: 196 },
      desktopViewport,
      safeInsets,
      "right",
    );
    expect(pos.placement).toBe("right");
    expect(pos.left).toBeGreaterThan(sidebarBottom.left + sidebarBottom.width);
    expect(pos.top + 196).toBeLessThanOrEqual(desktopViewport.height - 16);
    expect(pos.arrowOffset).toBeGreaterThanOrEqual(22);
  });
});
