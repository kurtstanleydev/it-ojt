import { describe, expect, it } from "vitest";
import {
  buildMemberProfileHref,
  getProfileBackTarget,
  parseProfileReturnSource,
} from "./profile-links";

describe("profile-links", () => {
  it("parses only allowlisted return sources", () => {
    expect(parseProfileReturnSource("settings")).toBe("settings");
    expect(parseProfileReturnSource("profile-settings")).toBe("profile-settings");
    expect(parseProfileReturnSource("directory")).toBe("directory");
    expect(parseProfileReturnSource("feed")).toBe("feed");
    expect(parseProfileReturnSource("review")).toBe("review");

    expect(parseProfileReturnSource(undefined)).toBeNull();
    expect(parseProfileReturnSource("")).toBeNull();
    expect(parseProfileReturnSource("https://evil.example")).toBeNull();
    expect(parseProfileReturnSource("toString")).toBeNull();
  });

  it("maps valid sources to safe internal back targets", () => {
    expect(getProfileBackTarget("settings")).toEqual({
      label: "Settings",
      href: "/settings",
    });
    expect(getProfileBackTarget("directory")).toEqual({
      label: "Team directory",
      href: "/settings?tab=directory",
    });
    expect(getProfileBackTarget(null)).toBeNull();
  });

  it("builds member profile URLs with optional tab and return source", () => {
    expect(buildMemberProfileHref("user-1")).toBe("/profile/user-1");
    expect(buildMemberProfileHref("user-1", { from: "settings" })).toBe(
      "/profile/user-1?from=settings",
    );
    expect(
      buildMemberProfileHref("user-1", { tab: "docs", from: "settings" }),
    ).toBe("/profile/user-1?tab=docs&from=settings");
    expect(buildMemberProfileHref("user-1", { from: null })).toBe(
      "/profile/user-1",
    );
  });
});
