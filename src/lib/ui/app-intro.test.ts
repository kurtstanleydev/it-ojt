import { describe, expect, it } from "vitest";
import {
  APP_INTRO_BOOTSTRAP_SCRIPT,
  APP_INTRO_EXIT_MS,
  APP_INTRO_FAILSAFE_MS,
  APP_INTRO_HOLD_MS,
  APP_INTRO_STORAGE_KEY,
  APP_INTRO_TOTAL_MS,
  computeRemainingIntroMs,
  shouldBlockIntroKeyEvent,
  shouldSkipAppIntro,
} from "./app-intro";

describe("app-intro", () => {
  it("keeps the unskippable intro duration strictly inside the 2-3 second window", () => {
    expect(APP_INTRO_HOLD_MS).toBeGreaterThanOrEqual(2000);
    expect(APP_INTRO_TOTAL_MS).toBeGreaterThanOrEqual(2000);
    expect(APP_INTRO_TOTAL_MS).toBeLessThanOrEqual(3000);
    expect(APP_INTRO_EXIT_MS).toBeGreaterThan(200);
    expect(APP_INTRO_FAILSAFE_MS).toBeGreaterThan(APP_INTRO_TOTAL_MS);
  });

  it("skips intro only when already seen in session or restored via back/forward", () => {
    expect(
      shouldSkipAppIntro({ seenInSession: false, navigationType: "navigate" }),
    ).toBe(false);
    expect(
      shouldSkipAppIntro({ seenInSession: false, navigationType: "reload" }),
    ).toBe(false);
    expect(
      shouldSkipAppIntro({ seenInSession: true, navigationType: "navigate" }),
    ).toBe(true);
    expect(
      shouldSkipAppIntro({
        seenInSession: false,
        navigationType: "back_forward",
      }),
    ).toBe(true);
  });

  it("syncs remaining hold time against pre-paint start timestamp without going negative", () => {
    expect(
      computeRemainingIntroMs({
        startedAtMs: null,
        nowMs: 500,
        holdMs: 2200,
      }),
    ).toBe(2200);
    expect(
      computeRemainingIntroMs({
        startedAtMs: 120,
        nowMs: 420,
        holdMs: 2200,
      }),
    ).toBe(1900);
    expect(
      computeRemainingIntroMs({
        startedAtMs: 100,
        nowMs: 3000,
        holdMs: 2200,
      }),
    ).toBe(0);
  });

  it("blocks dismissal/navigation keys while leaving browser shortcuts intact", () => {
    const base = { ctrlKey: false, metaKey: false, altKey: false };
    expect(shouldBlockIntroKeyEvent({ ...base, key: "Escape" })).toBe(true);
    expect(shouldBlockIntroKeyEvent({ ...base, key: "Enter" })).toBe(true);
    expect(shouldBlockIntroKeyEvent({ ...base, key: " " })).toBe(true);
    expect(shouldBlockIntroKeyEvent({ ...base, key: "Tab" })).toBe(true);

    expect(
      shouldBlockIntroKeyEvent({ ...base, key: "r", ctrlKey: true }),
    ).toBe(false);
    expect(
      shouldBlockIntroKeyEvent({ ...base, key: "w", metaKey: true }),
    ).toBe(false);
    expect(shouldBlockIntroKeyEvent({ ...base, key: "F12" })).toBe(false);
    expect(shouldBlockIntroKeyEvent({ ...base, key: "F5" })).toBe(false);
  });

  it("embeds the storage key and failsafe timeout in the pre-paint bootstrap script", () => {
    expect(APP_INTRO_BOOTSTRAP_SCRIPT).toContain(APP_INTRO_STORAGE_KEY);
    expect(APP_INTRO_BOOTSTRAP_SCRIPT).toContain(String(APP_INTRO_FAILSAFE_MS));
    expect(APP_INTRO_BOOTSTRAP_SCRIPT).toContain('dataset.appIntro="active"');
    expect(APP_INTRO_BOOTSTRAP_SCRIPT).toContain('dataset.appIntro="done"');
  });
});
